import React, { useState, useEffect } from "react";
import { PajamaModel, Customer, Invoice, Expense } from "../types";
import { 
  Database, 
  Download, 
  UploadCloud, 
  RefreshCw, 
  CheckCircle, 
  Cloud, 
  HelpCircle, 
  Key, 
  Link, 
  Trash2, 
  History, 
  Plus, 
  AlertTriangle, 
  Copy, 
  Check, 
  Eye,
  Server
} from "lucide-react";
import { 
  getSupabaseClient, 
  testConnection, 
  saveActiveStateToCloud, 
  fetchActiveStateFromCloud, 
  createCloudBackup, 
  fetchCloudBackupsList, 
  deleteCloudBackup,
  CloudBackupItem,
  resetSupabaseClient,
  DEFAULT_SUPABASE_URL,
  DEFAULT_SUPABASE_KEY
} from "../supabaseClient";

interface BackupManagerProps {
  inventory: PajamaModel[];
  customers: Customer[];
  invoices: Invoice[];
  expenses: Expense[];
  onRestoreData: (data: { inventory: PajamaModel[]; customers: Customer[]; invoices: Invoice[]; expenses: Expense[] }) => void;
}

export default function BackupManager({
  inventory,
  customers,
  invoices,
  expenses,
  onRestoreData
}: BackupManagerProps) {
  const [supabaseUrl, setSupabaseUrl] = useState(() => localStorage.getItem("REBILA_SUPABASE_URL") || DEFAULT_SUPABASE_URL);
  const [supabaseKey, setSupabaseKey] = useState(() => localStorage.getItem("REBILA_SUPABASE_KEY") || DEFAULT_SUPABASE_KEY);
  const [syncStatus, setSyncStatus] = useState<"idle" | "testing" | "success" | "failed">("idle");
  const [hasStateTable, setHasStateTable] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  
  // Backups lists state
  const [cloudBackups, setCloudBackups] = useState<CloudBackupItem[]>([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);
  const [isSyncingLiveState, setIsSyncingLiveState] = useState(false);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupNotes, setBackupNotes] = useState("");
  const [copiedSql, setCopiedSql] = useState(false);

  const sqlSetupScript = `-- إنشاء جدول الحالة النشطة للمزامنة الفورية
create table if not exists rivana_state (
  id text primary key,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  inventory jsonb not null,
  customers jsonb not null,
  invoices jsonb not null,
  expenses jsonb not null
);

-- إنشاء جدول النسخ الاحتياطية التاريخية
create table if not exists rivana_backups (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  inventory jsonb not null,
  customers jsonb not null,
  invoices jsonb not null,
  expenses jsonb not null,
  notes text
);

-- إيقاف الحماية العامة لتمكين الوصول المباشر من النظام عبر مفتاح anon
alter table rivana_state disable row level security;
alter table rivana_backups disable row level security;`;

  // Auto-test connection on component mount
  useEffect(() => {
    checkCloudConnection();
  }, []);

  const checkCloudConnection = async () => {
    setSyncStatus("testing");
    try {
      const res = await testConnection();
      if (res.success) {
        setSyncStatus("success");
        setHasStateTable(res.hasStateTable);
        if (res.hasStateTable) {
          loadCloudBackups();
        }
      } else {
        setSyncStatus("failed");
        setErrorMessage(res.error || "فشل الاتصال بقاعدة بيانات سوبابيس");
      }
    } catch (err: any) {
      setSyncStatus("failed");
      setErrorMessage(err.message || "حدث خطأ غير متوقع");
    }
  };

  const loadCloudBackups = async () => {
    setIsLoadingBackups(true);
    try {
      const res = await fetchCloudBackupsList();
      if (res.success && res.list) {
        setCloudBackups(res.list);
      }
    } catch (e) {
      console.error("Error loading backups:", e);
    } finally {
      setIsLoadingBackups(false);
    }
  };

  const handleExportLocalBackup = () => {
    const dataToExport = {
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      inventory,
      customers,
      invoices,
      expenses
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataToExport, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Rivana_ERP_Backup_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportLocalBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    fileReader.readAsText(files[0], "UTF-8");
    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.inventory && parsed.customers && parsed.invoices) {
          onRestoreData({
            inventory: parsed.inventory,
            customers: parsed.customers,
            invoices: parsed.invoices,
            expenses: parsed.expenses || []
          });
          alert("تم استعادة وإصلاح بيانات ريفانا بنجاح من النسخة الاحتياطية المحلية!");
        } else {
          alert("الملف المرفوع لا يحتوي على نسق بيانات متوافق لنظام ريفانا!");
        }
      } catch (err: any) {
        alert("فشل قراءة ملف النسخة الاحتياطية: " + err.message);
      }
    };
  };

  const handleSaveSupabaseConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncStatus("testing");
    setErrorMessage("");

    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      localStorage.removeItem("REBILA_SUPABASE_URL");
      localStorage.removeItem("REBILA_SUPABASE_KEY");
      resetSupabaseClient();
      setSyncStatus("failed");
      setErrorMessage("الرجاء تعبئة بيانات الرابط والمفتاح أولاً.");
      return;
    }

    if (!supabaseUrl.startsWith("https://")) {
      setSyncStatus("failed");
      setErrorMessage("الرابط يجب أن يبدأ بـ https:// بشكل صحيح.");
      return;
    }

    localStorage.setItem("REBILA_SUPABASE_URL", supabaseUrl.trim());
    localStorage.setItem("REBILA_SUPABASE_KEY", supabaseKey.trim());
    
    // Force re-create client
    resetSupabaseClient();

    // Re-check connection
    await checkCloudConnection();
  };

  // Upload current live state to Supabase as active state row
  const triggerLiveSyncUpload = async () => {
    if (syncStatus !== "success" || !hasStateTable) {
      alert("الرجاء التحقق من ربط سوبابيس وتجهيز الجداول السحابية أولاً!");
      return;
    }

    setIsSyncingLiveState(true);
    try {
      const res = await saveActiveStateToCloud({
        inventory,
        customers,
        invoices,
        expenses
      });

      if (res.success) {
        alert("⚡ تم مزامنة ورفع الحالة الحالية للنظام كحالة نشطة سحابية بنجاح!");
      } else {
        alert("فشلت المزامنة: " + res.error);
      }
    } catch (err: any) {
      alert("حدث خطأ غير متوقع: " + err.message);
    } finally {
      setIsSyncingLiveState(false);
    }
  };

  // Pull latest active state from Supabase to local client
  const triggerLiveSyncDownload = async () => {
    if (syncStatus !== "success" || !hasStateTable) {
      alert("الرجاء التحقق من ربط سوبابيس وتجهيز الجداول السحابية أولاً!");
      return;
    }

    if (!window.confirm("هل أنت متأكد من جلب وتحميل البيانات النشطة من السحاب؟ هذا سيقوم باستبدال البيانات المحلية الحالية!")) {
      return;
    }

    setIsSyncingLiveState(true);
    try {
      const res = await fetchActiveStateFromCloud();
      if (res.success && res.data) {
        onRestoreData(res.data);
        alert("📥 تم تحميل ومزامنة البيانات النشطة من السحاب بنجاح!");
      } else if (res.success && !res.data) {
        alert("لا توجد بيانات نشطة مخزنة في السحاب بعد. يمكنك رفع حالتك المحلية الحالية أولاً.");
      } else {
        alert("فشل جلب البيانات: " + res.error);
      }
    } catch (err: any) {
      alert("حدث خطأ غير متوقع: " + err.message);
    } finally {
      setIsSyncingLiveState(false);
    }
  };

  // Create manual backup in cloud history
  const handleCreateCloudBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (syncStatus !== "success" || !hasStateTable) {
      alert("الرجاء التحقق من ربط سوبابيس وتجهيز الجداول السحابية أولاً!");
      return;
    }

    setIsCreatingBackup(true);
    try {
      const notesToUse = backupNotes.trim() || `نسخة سحابية - ${new Date().toLocaleString("ar-SY")}`;
      const res = await createCloudBackup({
        inventory,
        customers,
        invoices,
        expenses
      }, notesToUse);

      if (res.success) {
        setBackupNotes("");
        alert("💚 تم رفع وحفظ النسخة الاحتياطية السحابية بنجاح في السجل التاريخي!");
        loadCloudBackups();
      } else {
        alert("فشل رفع النسخة: " + res.error);
      }
    } catch (err: any) {
      alert("حدث خطأ: " + err.message);
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const handleRestoreFromBackup = (b: CloudBackupItem) => {
    if (window.confirm(`هل أنت متأكد من استعادة النسخة الاحتياطية بتاريخ ${new Date(b.created_at).toLocaleString("ar-SY")}؟\nملاحظة: هذا الإجراء سيستبدل جميع البيانات المحلية الحالية في النظام.`)) {
      onRestoreData({
        inventory: b.inventory || [],
        customers: b.customers || [],
        invoices: b.invoices || [],
        expenses: b.expenses || []
      });
      alert("✅ تم استعادة الجرد ومبيعات ريفانا والذمم بنجاح من النسخة السحابية المحددة!");
    }
  };

  const handleDeleteBackup = async (id: string) => {
    if (window.confirm("هل أنت متأكد من رغبتك في حذف هذه النسخة السحابية نهائياً من سيرفر سوبابيس؟")) {
      try {
        const res = await deleteCloudBackup(id);
        if (res.success) {
          alert("تم حذف النسخة السحابية بنجاح.");
          loadCloudBackups();
        } else {
          alert("فشل الحذف: " + res.error);
        }
      } catch (err: any) {
        alert("حدث خطأ: " + err.message);
      }
    }
  };

  const copySqlToClipboard = () => {
    navigator.clipboard.writeText(sqlSetupScript);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="space-y-6" id="backup-manager-view">
      
      {/* Banner view */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Database className="h-6 w-6 text-emerald-400" />
            إدارة البيانات والربط السحابي (Supabase)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            صيانة قواعد البيانات، الاستيراد المحلّي ومزامنة جرد المستودع، مبيعات الجملة والذمم سحابياً.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Row 1, Col 1: Supabase Configuration */}
        <div className="xl:col-span-1 bg-[#121824] p-6 rounded-2xl border border-slate-800 space-y-6 h-fit">
          <div className="space-y-2 border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Cloud className="h-5 w-5 text-emerald-400" />
              إعدادات الاتصال بسوبابيس
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              اربط نظام "ريفانا" مع خادم سحابي بقاعدة بيانات سوبابيس لمزامنة الفواتير، المصاريف، الجرد، والزبائن فورا وتثبيتها بشكل مستدام.
            </p>
          </div>

          <form onSubmit={handleSaveSupabaseConfig} className="space-y-4">
            
            <div className="space-y-1">
              <label className="text-xs text-slate-400 flex items-center gap-1">
                <Link className="h-3 w-3 text-slate-500" />
                <span>رابط المشروع (Project URL)</span>
              </label>
              <input
                type="text"
                placeholder="https://your-project.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 flex items-center gap-1">
                <Key className="h-3 w-3 text-slate-500" />
                <span>مفتاح الوصول العام (Anon Key)</span>
              </label>
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={supabaseKey}
                onChange={(e) => setSupabaseKey(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={syncStatus === "testing"}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-550 text-white text-xs font-bold rounded-lg transitions flex items-center justify-center gap-2"
              id="save-supabase-config"
            >
              {syncStatus === "testing" ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  جاري اختبار الاتصال بالخادم...
                </>
              ) : (
                <>
                  <Server className="h-3.5 w-3.5" />
                  حفظ واختبار الربط والاتصال
                </>
              )}
            </button>

            {/* Status indicators */}
            {syncStatus === "success" && (
              <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-xs text-emerald-400 space-y-1">
                <p className="flex items-center gap-1 font-bold">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                  منصة سوبابيس متصلة بنجاح!
                </p>
                {hasStateTable ? (
                  <p className="text-[10px] text-slate-400 leading-normal">
                    الجداول المطلوبة جاهزة للعمل والمزامنة التلقائية والنسخ التاريخي السحابي نشطة الآن.
                  </p>
                ) : (
                  <p className="text-[10px] text-amber-400 leading-normal font-medium">
                    ⚠️ الجداول غير موجودة بعد! يرجى تهيئة جداول البيانات في لوحة التحكم الخاصة بسوبابيس عبر كود SQL الموضح بالأسفل.
                  </p>
                )}
              </div>
            )}

            {syncStatus === "failed" && (
              <div className="p-3 bg-rose-500/10 rounded-lg border border-rose-500/20 text-xs text-rose-400 leading-relaxed">
                <div className="font-bold flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                  فشل الربط بالخادم السحابي
                </div>
                <p className="mt-1 text-[11px] text-rose-350">{errorMessage}</p>
              </div>
            )}

          </form>

          {/* Local JSON Backup Section */}
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <h4 className="text-xs font-bold text-slate-300">النسخ الاحتياطي المحلّي التقليدي (JSON)</h4>
            
            <button
              onClick={handleExportLocalBackup}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-950 font-bold hover:bg-slate-900 text-emerald-400 hover:text-emerald-350 rounded-lg transitions border border-slate-800 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              تصدير وحفظ ملف JSON محلي
            </button>

            <div className="p-4 border-2 border-dashed border-slate-800 rounded-lg text-center space-y-2 bg-slate-950/20">
              <UploadCloud className="h-6 w-6 text-slate-500 mx-auto" />
              <div className="text-[11px] text-slate-400">استرداد البيانات محلياً من ملف سابق</div>
              
              <label className="inline-block cursor-pointer px-3 py-1.5 bg-slate-850 hover:bg-slate-750 text-slate-200 text-[11px] font-semibold rounded-md transitions">
                <span>اختر الملف (.json)</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportLocalBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Row 1, Col 2: Live Sync Controls & Cloud Backups List */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Active State Live Sync */}
          <div className="bg-[#121824] p-6 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-emerald-400" />
              مزامنة البيانات النشطة الآن (Live State Sync)
            </h3>
            <p className="text-xs text-slate-400 leading-normal">
              يتيح لك هذا القسم مشاركة الحالة النشطة للنظام (الجرد المتبقي، فواتير الذمم، وحسابات الزبائن) مع الأجهزة الأخرى المتصلة بنفس الحساب سحابياً في سوبابيس.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={triggerLiveSyncUpload}
                disabled={syncStatus !== "success" || !hasStateTable || isSyncingLiveState}
                className="flex-1 py-3 px-4 bg-emerald-600/10 hover:bg-emerald-600/20 disabled:bg-slate-900 disabled:text-slate-600 border border-emerald-500/20 rounded-xl text-emerald-400 disabled:border-slate-800 text-xs font-bold transitions flex items-center justify-center gap-2"
              >
                <UploadCloud className="h-4 w-4 shrink-0" />
                {isSyncingLiveState ? "جاري الرفع..." : "رفع حالتي الحالية إلى السحاب ⬆️"}
              </button>

              <button
                onClick={triggerLiveSyncDownload}
                disabled={syncStatus !== "success" || !hasStateTable || isSyncingLiveState}
                className="flex-1 py-3 px-4 bg-teal-600/10 hover:bg-teal-600/20 disabled:bg-slate-900 disabled:text-slate-600 border border-teal-500/20 rounded-xl text-teal-400 disabled:border-slate-800 text-xs font-bold transitions flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4 shrink-0" />
                {isSyncingLiveState ? "جاري التحميل..." : "جلب وتنزيل الحالة السحابية للبرنامج 📥"}
              </button>
            </div>
          </div>

          {/* Cloud Backups Management */}
          <div className="bg-[#121824] p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <History className="h-5 w-5 text-emerald-400" />
                  سجل النسخ السحابية التاريخية
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  أخذ لقطات ثابتة ومؤرشفة لحالة المستودع والمبيعات للرجوع إليها في أي وقت.
                </p>
              </div>

              <button
                onClick={loadCloudBackups}
                disabled={syncStatus !== "success" || !hasStateTable || isLoadingBackups}
                className="px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-bold transitions flex items-center gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingBackups ? 'animate-spin' : ''}`} />
                تحديث السجل
              </button>
            </div>

            {/* Create new snapshot */}
            <form onSubmit={handleCreateCloudBackup} className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 space-y-1 w-full">
                <label className="text-xs text-slate-400 font-bold">إنشاء نقطة تراجع سحابية جديدة:</label>
                <input
                  type="text"
                  placeholder="مثال: نسخة جرد نهاية الموسم، قبل تدشين البضاعة الشتوية..."
                  value={backupNotes}
                  onChange={(e) => setBackupNotes(e.target.value)}
                  disabled={syncStatus !== "success" || !hasStateTable || isCreatingBackup}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-850 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={syncStatus !== "success" || !hasStateTable || isCreatingBackup}
                className="w-full sm:w-auto py-2 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-550 text-white text-xs font-bold rounded-lg transitions flex items-center justify-center gap-1.5 h-[36px]"
              >
                <Plus className="h-4 w-4" />
                {isCreatingBackup ? "جاري الرفع..." : "حفظ لقطة سحابية"}
              </button>
            </form>

            {/* Backups List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {isLoadingBackups ? (
                <div className="text-center py-8 text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="h-6 w-6 text-emerald-400 animate-spin" />
                  <span>جاري تحميل قائمة النسخ السحابية المتوفرة...</span>
                </div>
              ) : cloudBackups.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl bg-slate-950/10">
                  لا توجد لقطات تاريخية محفوظة في السيرفر حالياً.
                </div>
              ) : (
                cloudBackups.map((item) => (
                  <div 
                    key={item.id} 
                    className="p-4 rounded-xl bg-slate-950/40 border border-slate-850 flex items-center justify-between gap-4 hover:border-slate-750 transitions"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs text-slate-200 font-bold truncate leading-tight">
                        {item.notes}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-450 font-mono">
                        <span>🕒 {new Date(item.created_at).toLocaleString("ar-SY")}</span>
                        <span>📦 {item.inventory?.length || 0} صنف جرد</span>
                        <span>👥 {item.customers?.length || 0} عميل</span>
                        <span>📄 {item.invoices?.length || 0} فاتورة</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleRestoreFromBackup(item)}
                        className="px-2.5 py-1.5 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white rounded-lg text-[10px] font-bold transitions flex items-center gap-1"
                        title="استعادة هذه النسخة"
                      >
                        <RefreshCw className="h-3 w-3" />
                        استعادة البيانات
                      </button>
                      
                      <button
                        onClick={() => handleDeleteBackup(item.id)}
                        className="p-1.5 bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 rounded-lg transitions"
                        title="حذف نهائي"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>

        </div>

      </div>

      {/* SQL Script installation instructions (shown only if connection is successful but tables don't exist yet) */}
      {syncStatus === "success" && !hasStateTable && (
        <div className="bg-[#121824] p-6 rounded-2xl border border-amber-500/20 space-y-4 animate-fadeIn">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400 shrink-0">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-md font-bold text-amber-400">تنبيه: الجداول غير موجودة في قاعدة بياناتك السحابية</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                الاتصال بمشروعك في سوبابيس يعمل، ولكن لم نجد الجداول الهيكلية المطلوبة للبرنامج (<code className="font-mono bg-slate-950 px-1 py-0.5 rounded text-rose-400">rivana_state</code> و <code className="font-mono bg-slate-950 px-1 py-0.5 rounded text-rose-400">rivana_backups</code>).
                <br />
                يرجى اتباع الخطوات البسيطة التالية لتجهيز قاعدة البيانات للعمل الفوري:
              </p>
            </div>
          </div>

          <div className="space-y-3.5 pr-2">
            <div className="text-xs text-slate-350 space-y-1.5 leading-normal">
              <p className="font-bold text-white">⚙️ طريقة تفعيل الجداول في دقيقة واحدة:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>افتح لوحة تحكم مشروعك في <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">Supabase Dashboard</a>.</li>
                <li>من القائمة الجانبية اليسرى، انقر على خيار <strong className="text-slate-200">SQL Editor</strong>.</li>
                <li>اضغط على زر <strong className="text-slate-200">New Query</strong> لإنشاء استعلام فارغ جديد.</li>
                <li>قم بنسخ كود SQL البرمجي الموضح في الأسفل بالكامل، والصقه في محرر الاستعلامات السحابي.</li>
                <li>اضغط على زر <strong className="text-emerald-400 font-bold">Run</strong> (أو اختصاراً Ctrl + Enter) لتشغيل الكود.</li>
                <li>بعد تشغيل الكود بنجاح، عُد إلى هنا واضغط على زر <strong className="text-emerald-400 font-bold">تحديث الاتصال</strong> في الأعلى لتفعيل المزامنة الفورية!</li>
              </ol>
            </div>

            {/* SQL Box with Copy Button */}
            <div className="relative border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
              <div className="flex justify-between items-center px-4 py-2 bg-slate-900 border-b border-slate-800">
                <span className="text-[10px] text-slate-400 font-mono">SUPABASE_SETUP.SQL</span>
                <button
                  type="button"
                  onClick={copySqlToClipboard}
                  className="flex items-center gap-1 px-2.5 py-1 bg-slate-950 border border-slate-800 hover:bg-slate-800 text-emerald-400 rounded text-[10px] font-semibold transitions"
                >
                  {copiedSql ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      تم نسخ الكود!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      نسخ الكود البرمجي بالكامل
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 text-[10px] text-slate-300 font-mono overflow-x-auto max-h-[220px] leading-relaxed">
                {sqlSetupScript}
              </pre>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
