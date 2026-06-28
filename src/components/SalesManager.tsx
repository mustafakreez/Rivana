import React, { useState } from "react";
import { Invoice, InvoiceItem, Customer, PajamaModel } from "../types";
import CustomConfirmModal from "./CustomConfirmModal";
import { PlusCircle, Trash2, ShoppingBag, Eye, User, DollarSign, List, ShieldAlert, Award, FileText } from "lucide-react";

interface SalesManagerProps {
  invoices: Invoice[];
  customers: Customer[];
  inventory: PajamaModel[];
  onAddInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (id: string) => void;
  onOpenPreview: (invoice: Invoice) => void;
}

export default function SalesManager({
  invoices,
  customers,
  inventory,
  onAddInvoice,
  onDeleteInvoice,
  onOpenPreview
}: SalesManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  // New Invoice Form state
  const [customerId, setCustomerId] = useState("");
  const [paymentType, setPaymentType] = useState<"cash" | "deferred">("cash");
  const [paidAmount, setPaidAmount] = useState(0);
  const [notes, setNotes] = useState("");

  // New Item addition to temp invoice list
  const [itemsList, setItemsList] = useState<InvoiceItem[]>([]);
  const [selectedProductCode, setSelectedProductCode] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customPrice, setCustomPrice] = useState(0);

  // Custom modal states
  const [deleteConfirmInv, setDeleteConfirmInv] = useState<Invoice | null>(null);
  const [showOverdrawConfirm, setShowOverdrawConfirm] = useState(false);
  const [pendingInvoice, setPendingInvoice] = useState<Invoice | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  // When model is selected, auto set default price per piece
  const handleProductSelect = (code: string) => {
    setSelectedProductCode(code);
    const prod = inventory.find((p) => p.code === code);
    if (prod) {
      setCustomPrice(prod.pricePerPiece);
    }
  };

  const handleAddItemToInvoice = () => {
    const prod = inventory.find((p) => p.code === selectedProductCode);
    if (!prod) return;

    // Check if item already exists in temp list
    const existingIndex = itemsList.findIndex((it) => it.modelCode === selectedProductCode);

    if (existingIndex > -1) {
      const updatedList = [...itemsList];
      updatedList[existingIndex].quantity += quantity;
      setItemsList(updatedList);
    } else {
      const newItem: InvoiceItem = {
        modelCode: prod.code,
        modelName: prod.name,
        gender: prod.gender,
        quantity,
        pricePerUnit: customPrice,
        costPerUnit: prod.costPerPiece
      };
      setItemsList([...itemsList, newItem]);
    }

    // Reset temporary inputs
    setSelectedProductCode("");
    setQuantity(1);
    setCustomPrice(0);
  };

  const removeItemFromTempList = (idx: number) => {
    setItemsList(itemsList.filter((_, i) => i !== idx));
  };

  // Calculate invoice live total
  const invoiceTotalSum = itemsList.reduce((acc, it) => acc + it.quantity * it.pricePerUnit, 0);

  const saveInvoiceDirectly = (inv: Invoice) => {
    onAddInvoice(inv);
    // Reset all states
    setCustomerId("");
    setPaymentType("cash");
    setPaidAmount(0);
    setNotes("");
    setItemsList([]);
    setShowAddForm(false);
    setPendingInvoice(null);
    setShowOverdrawConfirm(false);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || itemsList.length === 0) {
      setAlertMessage("الرجاء تحديد العميل وإضافة عنصر واحد على الأقل للمستند!");
      return;
    }

    const finalPaidAmount = paymentType === "cash" ? invoiceTotalSum : paidAmount;

    // Verify stock availability
    let stockAlert = false;
    itemsList.forEach((it) => {
      const prod = inventory.find((p) => p.code === it.modelCode);
      if (prod && prod.availablePieces < it.quantity) {
        stockAlert = true;
      }
    });

    // Determine Status
    let status: "paid" | "partial" | "unpaid" = "unpaid";
    if (finalPaidAmount >= invoiceTotalSum) {
      status = "paid";
    } else if (finalPaidAmount > 0) {
      status = "partial";
    }

    // Generate random id with screenshot matching pattern #42132 index-like
    const customId = "#" + Math.floor(10000 + Math.random() * 90000);

    const newInvoice: Invoice = {
      id: customId,
      customerId,
      date: new Date().toLocaleDateString("en-CA"), // YYYY-MM-DD
      status,
      paymentType,
      items: itemsList,
      totalAmount: invoiceTotalSum,
      paidAmount: finalPaidAmount,
      notes: notes.trim() || undefined
    };

    if (stockAlert) {
      setPendingInvoice(newInvoice);
      setShowOverdrawConfirm(true);
    } else {
      saveInvoiceDirectly(newInvoice);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (statusFilter === "all") return true;
    return inv.status === statusFilter;
  });

  return (
    <div className="space-y-6" id="sales-manager-main-view">
      
      {/* Banner view */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-emerald-400" />
            المبيعات وفواتير الزبائن
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            صياغة حركة بيع بالجملة للزبائن ومراكز الشحن، سحب الفواتير والمدفوعات آلياً.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transitions shadow-lg text-xs"
          id="toggle-invoice-form"
        >
          <PlusCircle className="h-4 w-4" />
          {showAddForm ? "إلغاء وتراجع ✕" : "إنشاء فاتورة بيع جديدة"}
        </button>
      </div>

      {showAddForm ? (
        <div className="bg-[#121824] p-6 rounded-2xl border border-slate-800 space-y-6 animate-fadeIn" id="sales-creation-panel">
          
          <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-emerald-450" />
            تحرير فاتورة جملة صالحة للترحيل
          </h3>
          
          <form onSubmit={handleSaveInvoice} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">الزبون المستحق له الفاتورة *</label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none"
                >
                  <option value="">-- اختر زبون من السجل --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contactName} (المحافظة: {c.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">ذمة السهولة والائتمان</label>
                <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentType("cash");
                      setPaidAmount(0);
                    }}
                    className={`py-1 rounded text-[11px] font-bold ${paymentType === "cash" ? "bg-emerald-600 text-white" : "text-slate-400"}`}
                  >
                    نقدي (كاش)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentType("deferred")}
                    className={`py-1 rounded text-[11px] font-bold ${paymentType === "deferred" ? "bg-rose-600 text-white" : "text-slate-400"}`}
                  >
                    آجل وذمة آمنة
                  </button>
                </div>
              </div>

              {paymentType === "deferred" && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">المقبوض سلفاً ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={paidAmount === 0 ? "" : paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">ملاحظات الفاتورة والتسليم</label>
                <input
                  type="text"
                  placeholder="مثال: تسليم طرد شركة القدموس لحمص"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none"
                />
              </div>

            </div>

            {/* Model addition panel */}
            <div className="bg-slate-950/40 p-5 rounded-xl border border-slate-850 space-y-4">
              <h4 className="text-[11px] font-bold text-emerald-450 tracking-wider">سحب عينات البيجامة من الرفوف</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                
                <div>
                  <label className="block text-xs text-slate-400 mb-1">الموديل المراد صرفه</label>
                  <select
                    value={selectedProductCode}
                    onChange={(e) => handleProductSelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none"
                  >
                    <option value="">-- اختر بيجامة من المخزن --</option>
                    {inventory.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.code} | {p.name} (متوفر {p.availablePieces} قطعة)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1 font-semibold text-slate-300">الكمية المصروفة (بالقطع)</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">التسعير الفردي للقطعة ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={customPrice === 0 ? "" : customPrice}
                    onChange={(e) => setCustomPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddItemToInvoice}
                  disabled={!selectedProductCode}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-750 text-white rounded-lg text-xs font-bold disabled:opacity-40 transitions"
                >
                  إدراج بالفاتورة
                </button>

              </div>
            </div>

            {/* Current temp list table */}
            <div className="border border-slate-850 rounded-xl overflow-hidden p-1 bg-slate-950/20">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-450 border-b border-slate-850">
                    <th className="p-3">الكود</th>
                    <th className="p-3">اسم الصنف المعني</th>
                    <th className="p-3 text-center">الكمية الفردية</th>
                    <th className="p-3 text-left">التسعير</th>
                    <th className="p-3 text-left">إجمالي القيمة الكلية</th>
                    <th className="p-3 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/20 text-slate-350">
                  {itemsList.map((item, index) => (
                    <tr key={index} className="hover:bg-slate-950/30">
                      <td className="p-3 font-mono font-bold">{item.modelCode}</td>
                      <td className="p-3 font-bold text-slate-100">{item.modelName}</td>
                      <td className="p-3 text-center font-mono">{item.quantity} قطع</td>
                      <td className="p-3 text-left font-mono">${item.pricePerUnit.toFixed(2)}</td>
                      <td className="p-3 text-left font-mono font-bold text-emerald-450">${(item.quantity * item.pricePerUnit).toFixed(2)}</td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeItemFromTempList(index)}
                          className="text-rose-500 hover:text-rose-450 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {itemsList.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-slate-550 italic">
                        لا يوجد أي بضائع مدونة في المسودة الحالية. اختر الصنف والكمية وقم بترحيلهما.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Calculations shelf */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-950 p-5 rounded-xl border border-slate-850">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500">مجموع قيم الصادر للفاتورة:</span>
                <div className="text-xl font-bold font-mono text-emerald-450">${invoiceTotalSum.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</div>
              </div>

              {paymentType === "deferred" && (
                <div className="space-y-1">
                  <span className="text-[10px] text-rose-400">القيمة المذكورة في حساب الذمة المؤجل:</span>
                  <div className="text-md font-extrabold font-mono text-white">${(invoiceTotalSum - paidAmount).toLocaleString()}</div>
                </div>
              )}

              <button
                type="submit"
                disabled={itemsList.length === 0 || !customerId}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-colors disabled:opacity-45"
              >
                حفظ وترحيل الفاتورة للذم الماليّة ✅
              </button>
            </div>

          </form>

        </div>
      ) : (
        /* History list invoices */
        <div className="space-y-4">
          
          {/* Filters cards */}
          <div className="flex justify-between items-center bg-slate-900/25 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400">حالات سداد الصفقات:</span>
            <div className="flex gap-2">
              {[
                { val: "all", l: "كل الفواتير" },
                { val: "paid", l: "مدفوعة ومسددة" },
                { val: "partial", l: "جزئية وآجلة" }
              ].map((f) => (
                <button
                  key={f.val}
                  onClick={() => setStatusFilter(f.val)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transitions ${statusFilter === f.val ? "bg-slate-800 text-white border border-slate-750" : "text-slate-500 hover:text-slate-300"}`}
                >
                  {f.l}
                </button>
              ))}
            </div>
          </div>

          {/* Invoices main listing table */}
          <div className="bg-[#121824] border border-slate-800 rounded-2xl overflow-hidden p-2">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-450 border-b border-slate-850">
                    <th className="p-4">رقم الفاتورة</th>
                    <th className="p-4">المحل والعميل المستلم</th>
                    <th className="p-4">التاريخ</th>
                    <th className="p-4 text-center">النوع</th>
                    <th className="p-4 text-left">إجمالي المستحق</th>
                    <th className="p-4 text-left">المسدد لليوم</th>
                    <th className="p-4 text-left">المستحق بالذمة</th>
                    <th className="p-4 text-center">حالة السند</th>
                    <th className="p-4 text-center">الخيارات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30 text-slate-350 font-sans">
                  {filteredInvoices.map((inv) => {
                    const cust = customers.find((c) => c.id === inv.customerId);
                    const piecesCount = inv.items.reduce((s, it) => s + it.quantity, 0);

                    return (
                      <tr key={inv.id} className="hover:bg-slate-950/20">
                        <td className="p-4 font-mono font-bold text-slate-200 text-xs">{inv.id}</td>
                        <td className="p-4">
                          <div>
                            <div className="font-bold text-slate-100">{cust?.contactName || "زبون جملة"}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">المحافظة: {cust?.city || "سرمدا"} | {piecesCount} قطع</div>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-[11px] text-slate-450">{inv.date}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${inv.paymentType === "cash" ? "bg-emerald-500/10 text-emerald-405" : "bg-rose-500/15 text-rose-400"}`}>
                            {inv.paymentType === "cash" ? "كاش" : "آجل"}
                          </span>
                        </td>
                        <td className="p-4 text-left font-mono font-bold text-white">${inv.totalAmount.toFixed(2)}</td>
                        <td className="p-4 text-left font-mono text-emerald-450 font-bold">${inv.paidAmount.toFixed(2)}</td>
                        <td className="p-4 text-left font-mono text-rose-405 font-bold">
                          ${(inv.totalAmount - inv.paidAmount).toFixed(2)}
                        </td>
                        <td className="p-4 text-center">
                          {inv.status === "paid" ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 text-[10px] font-bold">مكتمل</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/15 text-amber-400 text-[10px] font-bold">ذمة ومطابقة</span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => onOpenPreview(inv)}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-750 text-slate-205 rounded font-bold text-[10px] flex items-center gap-0.5"
                            >
                              <Eye className="h-3 w-3" />
                              معاينة
                            </button>
                            <button
                              onClick={() => setDeleteConfirmInv(inv)}
                              className="p-1 text-rose-450 hover:bg-rose-500/10 rounded"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* 1. Custom Deletion Confirmation */}
      <CustomConfirmModal
        isOpen={deleteConfirmInv !== null}
        title="حذف فاتورة المبيعات"
        message={`هل أنت متأكد من حذف وإلغاء الفاتورة ${deleteConfirmInv?.id} نهائياً؟ سيتم إعادة الكميات المباعة تلقائياً إلى جرد المستودع.`}
        confirmLabel="تأكيد الحذف"
        cancelLabel="إلغاء"
        onConfirm={() => {
          if (deleteConfirmInv) {
            onDeleteInvoice(deleteConfirmInv.id);
            setDeleteConfirmInv(null);
          }
        }}
        onCancel={() => setDeleteConfirmInv(null)}
        variant="danger"
      />

      {/* 2. Custom Stock Overdraw Confirmation */}
      <CustomConfirmModal
        isOpen={showOverdrawConfirm && pendingInvoice !== null}
        title="تنبيه تجاوز الجرد المتاح"
        message="تنبيه: الكميات المطلوبة في الفاتورة تتجاوز الجرد المتاح في المستودع حالياً! هل تود غض النظر ومتابعة حفظ الفاتورة على أية حال؟"
        confirmLabel="متابعة وحفظ"
        cancelLabel="تراجع"
        onConfirm={() => {
          if (pendingInvoice) {
            saveInvoiceDirectly(pendingInvoice);
          }
        }}
        onCancel={() => {
          setPendingInvoice(null);
          setShowOverdrawConfirm(false);
        }}
        variant="warning"
      />

      {/* 3. Custom Alert Toast / Modal */}
      {alertMessage && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" dir="rtl">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs" onClick={() => setAlertMessage(null)} />
          <div className="relative w-full max-w-sm bg-[#121824] border border-slate-800 rounded-2xl p-5 shadow-2xl shadow-black/90 text-center space-y-4 animate-scaleUp">
            <div className="text-xs text-slate-300 font-bold leading-relaxed">{alertMessage}</div>
            <button
              onClick={() => setAlertMessage(null)}
              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all"
            >
              موافق
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
