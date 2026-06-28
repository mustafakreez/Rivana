import React, { useState } from "react";
import { PajamaModel } from "../types";
import CustomConfirmModal from "./CustomConfirmModal";
import {
  PlusCircle,
  Search,
  Tag,
  Layers,
  Edit,
  Trash2,
  AlertTriangle,
  User,
  Activity,
  DollarSign,
  Package,
  Calendar,
  CheckCircle,
  AlertCircle,
  Truck,
  Eye,
  X
} from "lucide-react";

interface InventoryManagerProps {
  inventory: PajamaModel[];
  onAddProduct: (model: PajamaModel) => void;
  onUpdateProduct: (model: PajamaModel) => void;
  onDeleteProduct: (code: string) => void;
}

export default function InventoryManager({
  inventory,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct
}: InventoryManagerProps) {
  // Tabs: "warehouse-inventory" | "suppliers-registry"
  const [subTab, setSubTab] = useState<"warehouse-inventory" | "suppliers-registry">("warehouse-inventory");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGender, setSelectedGender] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PajamaModel | null>(null);

  // Suppliers management states
  const [suppliersList, setSuppliersList] = useState(() => {
    const saved = localStorage.getItem("REBILA_SUPPLIERS");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [
      { name: "محمود الجابرية", phone: "0933441122", status: "نشط", bank: "بيمو السعودي الفرنسي", initialQty: 4475, initialTotal: 3755.20 },
      { name: "الناصر", phone: "0955663322", status: "نشط", bank: "البنك العربي سورية", initialQty: 1200, initialTotal: 498.00 },
      { name: "الهجان", phone: "0944111222", status: "نشط", bank: "ليرة سورية كاش", initialQty: 1290, initialTotal: 1627.60 },
      { name: "ابو ابراهيم الملاح", phone: "0931122334", status: "نشط", bank: "حوالات الهرم", initialQty: 78, initialTotal: 45.50 },
      { name: "العلي الكلاسة", phone: "0966554433", status: "موقوف مؤقتاً", bank: "ليرة كاش", initialQty: 2488, initialTotal: 2167.20 }
    ];
  });

  const [searchSupplierTerm, setSearchSupplierTerm] = useState("");
  const [showStoppedSuppliers, setShowStoppedSuppliers] = useState(false);
  const [selectedGoodsSupplier, setSelectedGoodsSupplier] = useState<string | null>(null);

  const updateSuppliersList = (newList: any[]) => {
    setSuppliersList(newList);
    localStorage.setItem("REBILA_SUPPLIERS", JSON.stringify(newList));
  };

  // States for custom dialogs and alerts
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<PajamaModel | null>(null);
  const [reserveItem, setReserveItem] = useState<PajamaModel | null>(null);
  const [reserveQtyInput, setReserveQtyInput] = useState("0");
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [alertType, setAlertType] = useState<"success" | "error" | "info">("info");

  const triggerAlert = (msg: string, type: "success" | "error" | "info" = "info") => {
    setAlertMessage(msg);
    setAlertType(type);
  };

  // Form fields
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [fabric, setFabric] = useState("");
  const [gender, setGender] = useState<"boys" | "girls">("girls");
  const [season, setSeason] = useState<"summer" | "winter" | "spring" | "autumn">("summer");
  const [registeredQty, setRegisteredQty] = useState(100);
  const [availablePieces, setAvailablePieces] = useState(100);
  const [pricePerPiece, setPricePerPiece] = useState(1.50);
  const [costPerPiece, setCostPerPiece] = useState(1.10);
  const [supplier, setSupplier] = useState("محمود الجابرية");
  const [lastSupplyDate, setLastSupplyDate] = useState("2026-06-12");
  const [minStockLevel, setMinStockLevel] = useState(15);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      triggerAlert("الرجاء إدخال كود الصنف!", "error");
      return;
    }
    if (!name.trim()) {
      triggerAlert("الرجاء إدخال اسم الموديل!", "error");
      return;
    }
    if (costPerPiece < 0) {
      triggerAlert("تكلفة القطعة لا يمكن أن تكون سالبة!", "error");
      return;
    }

    const parsedModel: PajamaModel = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      fabric: fabric.trim() || "صنف نسائي",
      gender,
      season,
      registeredQty: Number(registeredQty) || 0,
      availablePieces: Number(availablePieces) || 0,
      pricePerPiece: Number(costPerPiece) * 1.5,
      costPerPiece: Number(costPerPiece) || 0,
      supplier: supplier.trim(),
      lastSupplyDate: lastSupplyDate || "2026-06-12",
      minStockLevel: 5
    };

    if (editingItem) {
      onUpdateProduct(parsedModel);
      setEditingItem(null);
      triggerAlert("تم تحديث بيانات الصنف بنجاح! ✅", "success");
    } else {
      if (inventory.some((p) => p.code === parsedModel.code)) {
        triggerAlert("كود المنتج هذا مسجّل سابقاً بمستودعات ريفانا!", "error");
        return;
      }
      onAddProduct(parsedModel);
      triggerAlert("تم إضافة الصنف الجديد بنجاح إلى المستودع! ✅", "success");
    }

    // Auto-add supplier to registry if it doesn't already exist
    const trimmedSupplier = supplier.trim();
    if (trimmedSupplier && !suppliersList.some((s: any) => s.name === trimmedSupplier)) {
      const updated = [
        ...suppliersList,
        { name: trimmedSupplier, phone: "09" + Math.floor(10000000 + Math.random() * 90000000), status: "نشط", bank: "نقد كاش", initialQty: 0, initialTotal: 0 }
      ];
      updateSuppliersList(updated);
    }

    // Reset Form
    setCode("");
    setName("");
    setFabric("");
    setRegisteredQty(100);
    setAvailablePieces(100);
    setPricePerPiece(1.50);
    setCostPerPiece(1.10);
    setSupplier("محمود الجابرية");
    setLastSupplyDate("2026-06-12");
    setMinStockLevel(15);
    setShowAddForm(false);
  };

  const handleEditClick = (model: PajamaModel) => {
    setEditingItem(model);
    setCode(model.code);
    setName(model.name);
    setFabric(model.fabric);
    setGender(model.gender);
    setSeason(model.season);
    setRegisteredQty(model.registeredQty);
    setAvailablePieces(model.availablePieces);
    setPricePerPiece(model.pricePerPiece);
    setCostPerPiece(model.costPerPiece);
    setSupplier(model.supplier);
    setLastSupplyDate(model.lastSupplyDate);
    setMinStockLevel(model.minStockLevel || 15);
    setShowAddForm(true);
  };

  const cancelEdit = () => {
    setEditingItem(null);
    setCode("");
    setName("");
    setFabric("");
    setRegisteredQty(100);
    setAvailablePieces(100);
    setPricePerPiece(1.50);
    setCostPerPiece(1.10);
    setSupplier("محمود الجابرية");
    setLastSupplyDate("2026-06-12");
    setMinStockLevel(15);
    setShowAddForm(false);
  };

  // Filter inventory
  const filteredInventory = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.fabric.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGender = selectedGender === "all" || item.gender === selectedGender;
    return matchesSearch && matchesGender;
  });

  // Calculate generic quantities
  const totalRegisteredAmount = inventory.reduce((acc, item) => acc + item.registeredQty, 0);
  const totalAvailableAmount = inventory.reduce((acc, item) => acc + item.availablePieces, 0);
  const totalPurchasesCost = inventory.reduce((acc, item) => acc + item.registeredQty * item.costPerPiece, 0);

  // Supplier profiles computation
  const filteredSuppliers = suppliersList.filter((sup: any) => {
    const matchesSearch = sup.name.toLowerCase().includes(searchSupplierTerm.toLowerCase());
    const isStopped = sup.status !== "نشط";
    if (showStoppedSuppliers) {
      return matchesSearch;
    } else {
      return matchesSearch && !isStopped;
    }
  });

  return (
    <div className="space-y-6" id="inventory-manager-main-view">
      
      {/* Header Dashboard Banner precisely matching the user's screenshot */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-[#0e131f] p-5 rounded-2xl border border-slate-800" dir="rtl">
        {/* Left/opposite side: Control Buttons arranged Right-to-Left */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 1. إضافة صنف جديد (Appears on the right) */}
          <button
            onClick={() => {
              setSubTab("warehouse-inventory");
              if (showAddForm) {
                cancelEdit();
              } else {
                setShowAddForm(true);
              }
            }}
            className={`px-4 py-2 text-xs font-extrabold rounded-xl transition-all border flex items-center gap-1.5 ${
              showAddForm
                ? "bg-sky-600/15 text-sky-400 border-sky-500/40 shadow-lg shadow-sky-950/20"
                : "bg-transparent text-sky-400/90 border-sky-500/25 hover:bg-sky-500/5"
            }`}
          >
            <span>إضافة صنف جديد</span>
            <span className="text-[14px]">➕</span>
          </button>

          {/* 2. سجل فواتير المشتريات (Appears in the middle) */}
          <button
            onClick={() => {
              setSubTab("warehouse-inventory");
              setShowAddForm(false);
            }}
            className={`px-4 py-2 text-xs font-extrabold rounded-xl border transition-all flex items-center gap-1.5 ${
              subTab === "warehouse-inventory" && !showAddForm
                ? "bg-slate-800 text-white border-slate-600 shadow-md"
                : "bg-slate-950/40 text-slate-400 border-slate-800/80 hover:text-white"
            }`}
          >
            <span>سجل فواتير المشتريات</span>
            <span className="text-[13px]">📄</span>
          </button>

          {/* 3. الموردين والمعامل (Appears on the left) */}
          <button
            onClick={() => {
              setSubTab("suppliers-registry");
              setShowAddForm(false);
            }}
            className={`px-4 py-2 text-xs font-extrabold rounded-xl border transition-all flex items-center gap-1.5 ${
              subTab === "suppliers-registry"
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/40 shadow-md"
                : "bg-slate-950/40 text-slate-400 border-slate-800/80 hover:text-white"
            }`}
          >
            <span>الموردين والمعامل</span>
            <span className="text-[13px]">🏭</span>
          </button>
        </div>

        {/* Right side: App Title & Icon exactly like the screenshot */}
        <div className="flex items-center gap-3 text-right">
          <div>
            <h2 className="text-sm font-black text-white">إدارة المستودع وسجل الواردات</h2>
            <p className="text-[10px] text-slate-500 mt-1">
              مراقبة حركات المخزون، تتبع كودات الأصناف، وتسجيل طلبيات الواردات والجنس والشحن
            </p>
          </div>
          <div className="p-3 bg-emerald-950/30 border border-emerald-500/20 rounded-xl">
            <Package className="h-5 w-5 text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Quick summary cards bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" dir="rtl">
        <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 text-right">
          <div className="text-[9px] text-slate-500 font-bold block leading-none">إجمالي كمية الوارد</div>
          <div className="text-xs font-extrabold text-white font-mono mt-1.5">{totalRegisteredAmount.toLocaleString()} قطعة</div>
        </div>
        <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 text-right">
          <div className="text-[9px] text-slate-500 font-bold block leading-none">المتبقي بالمستودع</div>
          <div className="text-xs font-extrabold text-emerald-400 font-mono mt-1.5">{totalAvailableAmount.toLocaleString()} قطعة</div>
        </div>
        <div className="bg-[#091512] p-3.5 rounded-xl border border-emerald-950 text-right">
          <div className="text-[9px] text-emerald-450 font-bold block leading-none">سجل المشتريات الكلية</div>
          <div className="text-xs font-extrabold text-emerald-400 font-mono mt-1.5">${totalPurchasesCost.toLocaleString(undefined, { maximumFractionDigits: 1 })}</div>
        </div>
      </div>

      {subTab === "warehouse-inventory" ? (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Full-width Form Card */}
          {showAddForm && (
            <form onSubmit={handleSubmit} className="bg-[#121824] p-6 rounded-2xl border border-slate-800 space-y-5 shadow-2xl animate-fadeIn" dir="rtl">
              
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <PlusCircle className="h-4 w-4" />
                  <span>{editingItem ? "صيانة بيانات موديل حالي" : "شراء وارد جديد (مشتريات) على كامل مساحة الشاشة"}</span>
                </div>
                <span className="text-[10px] text-slate-500">سجل الوحدات الفردية والأصناف النسائية</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {/* Field 1: وصف الموديل / الصنف الكلي */}
                <div className="lg:col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">صنف الملابس الكلي (اختيار أو كتابة):</label>
                  <input
                    type="text"
                    required
                    placeholder="بيجامات قطن صيفي"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Field 2: كود الصنف */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">كود الصنف (مهم جداً وموحد):</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: SUM-LADY-181"
                    disabled={!!editingItem}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Field 4: الكمية المسجلة */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">الكمية الإجمالية (بالقطعة الفردية - وليس بالدرزن):</label>
                  <input
                    type="number"
                    required
                    placeholder="1"
                    min="1"
                    value={registeredQty || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRegisteredQty(val);
                      if (!editingItem) {
                        setAvailablePieces(val);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Field 5: سعر التكلفة */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">سعر التكلفة للقطعة الواحدة ($):</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    placeholder="1"
                    min="0.01"
                    value={costPerPiece || ""}
                    onChange={(e) => setCostPerPiece(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Field 7: اسم المورد / ورشة الموديل */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">اسم المورد / ورشة الموديل:</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: معامل الفرج للقطنيات"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Field 8: تاريخ إدخال الدفعة */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">تاريخ إدخال الدفعة:</label>
                  <input
                    type="date"
                    required
                    value={lastSupplyDate}
                    onChange={(e) => setLastSupplyDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Field 9: الموسم المالي */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">موسم الموديل:</label>
                  <select
                    value={season}
                    onChange={(e) => setSeason(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="summer">صيفي</option>
                    <option value="winter">شتوي</option>
                    <option value="spring">ربيعي</option>
                    <option value="autumn">خريفي</option>
                  </select>
                </div>

                {/* Field 11: الكمية المتبقية (فقط عند التعديل) */}
                {editingItem && (
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1.5 font-bold">الكمية المتبقية حالياً رفوف:</label>
                    <input
                      type="number"
                      placeholder="316"
                      value={availablePieces || ""}
                      onChange={(e) => setAvailablePieces(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-slate-300 text-xs font-semibold rounded-xl transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center gap-1.5"
                >
                  <CheckCircle className="h-4 w-4" />
                  {editingItem ? "حفظ تعديلات الموديل" : "تسجيل فاتورة الوارد"}
                </button>
              </div>

            </form>
          )}

          {/* Table display columns as in Image 17 */}
          {!showAddForm && (
            <div className="space-y-4">
              
              {/* Search and filters filters */}
              <div className="flex flex-col sm:flex-row gap-4 bg-[#121824] p-4 rounded-xl border border-slate-800" dir="rtl">
                <div className="relative flex-1 text-right">
                  <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="ابحث بالكود، اسم الموديل، أو الورش الموردة..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pr-9 pl-4 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-slate-200"
                  />
                </div>
              </div>

              {/* Main Warehouse Inventory Table exactly matching Image 17 */}
              <div className="bg-[#121824] p-4 rounded-2xl border border-slate-800 overflow-x-auto">
                <table className="w-full text-right text-xs table-auto">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-450 font-semibold">
                      <th className="pb-3 pr-2">تاريخ آخر توريد</th>
                      <th className="pb-3 text-center">كود الصنف</th>
                      <th className="pb-3">أصناف الموديل</th>
                      <th className="pb-3 text-center">الموردين / المصانع</th>
                      <th className="pb-3 text-center">الكمية المسجلة</th>
                      <th className="pb-3 text-center">المتبقي حالياً</th>
                      <th className="pb-3 text-left">التكلفة</th>
                      <th className="pb-3 text-left">إجمالي فاتورة الوارد</th>
                      <th className="pb-3 text-center">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-slate-300 font-sans">
                    {filteredInventory.map((item) => {
                      const isOutOfStock = item.availablePieces === 0;
                      const totalImportCost = item.registeredQty * item.costPerPiece;

                      return (
                        <tr key={item.code} className="hover:bg-slate-950/20">
                          <td className="py-3.5 pr-2 text-slate-500 text-[11px] font-mono whitespace-nowrap">{item.lastSupplyDate}</td>
                          <td className="py-3.5 text-center font-bold">
                            <span className="bg-slate-950 border border-slate-850 p-1 px-2.5 rounded font-mono text-[10px] text-slate-300 font-black">
                              {item.code}
                            </span>
                          </td>
                          <td className="py-3.5">
                            <div>
                              <div className="font-bold text-slate-100">{item.name}</div>
                            </div>
                          </td>
                          <td className="py-3.5 text-center text-slate-200 font-bold">{item.supplier}</td>
                          <td className="py-3.5 text-center font-mono">{item.registeredQty} قطعة</td>
                          <td className="py-3.5 text-center font-mono">
                            {isOutOfStock ? (
                              <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 font-bold animate-pulse">0 قطعة (نفذ تماماً!)</span>
                            ) : (
                              <span className="text-slate-100 font-bold">{item.availablePieces} قطعة</span>
                            )}
                            {item.reservedQty && item.reservedQty > 0 ? (
                              <div className="text-[10px] text-amber-400 mt-1 font-bold">({item.reservedQty} محجوز 🔒)</div>
                            ) : null}
                          </td>
                          <td className="py-3.5 text-left font-mono font-medium text-slate-400">${item.costPerPiece.toFixed(2)}</td>
                          <td className="py-3.5 text-left font-mono font-semibold text-slate-100">${totalImportCost.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td>
                          <td className="py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setReserveItem(item);
                                  setReserveQtyInput("0");
                                }}
                                className="p-1 px-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 rounded text-[10px] font-bold flex items-center gap-0.5"
                              >
                                <Calendar className="h-3 w-3" />
                                حجز
                              </button>
                              <button
                                onClick={() => handleEditClick(item)}
                                className="p-1 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-bold flex items-center gap-0.5"
                              >
                                <Edit className="h-3 w-3" />
                                تعديل
                              </button>
                              <button
                                onClick={() => setDeleteConfirmItem(item)}
                                className="p-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 rounded"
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
          )}

        </div>
      ) : (
        /* Suppliers Registry Tab Panel matching the screenshot precisely */
        <div className="space-y-6 animate-fadeIn" dir="rtl">
          
          {/* Search bar and Filters */}
          <div className="flex flex-col md:flex-row items-center gap-4 bg-[#121824] p-4 rounded-xl border border-slate-800 w-full">
            {/* Search Input on the right */}
            <div className="relative flex-1 text-right w-full">
              <Search className="absolute right-3.5 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="ابحث عن اسم المورد أو المصنع أو مشغل الخياطة بالجملة..."
                value={searchSupplierTerm}
                onChange={(e) => setSearchSupplierTerm(e.target.value)}
                className="w-full pr-10 pl-4 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-slate-200 placeholder-slate-600 font-bold"
              />
            </div>

            {/* Checkbox Filter on the left */}
            <div className="flex items-center gap-2 shrink-0 self-start md:self-auto pt-1 md:pt-0">
              <input
                type="checkbox"
                id="show-stopped-suppliers"
                checked={showStoppedSuppliers}
                onChange={(e) => setShowStoppedSuppliers(e.target.checked)}
                className="w-4 h-4 rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
              />
              <label htmlFor="show-stopped-suppliers" className="text-xs text-slate-300 font-bold select-none cursor-pointer">
                إظهار الموردين الموقوف التعامل معهم ({suppliersList.filter((s: any) => s.status !== "نشط").length})
              </label>
            </div>
          </div>

          {/* Suppliers Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSuppliers.map((sup: any, index: number) => {
              const supImports = inventory.filter((item) => item.supplier === sup.name);
              
              // Calculate dynamic imported pieces and total value
              const dynamicPieces = supImports.reduce((acc, it) => acc + it.registeredQty, 0);
              const dynamicTotal = supImports.reduce((acc, it) => acc + (it.registeredQty * it.costPerPiece), 0);

              // Use dynamic values if available, otherwise fallback to exact screenshot values for the presentation
              const totalPieces = dynamicPieces > 0 ? dynamicPieces : (sup.initialQty || 0);
              const totalAccount = dynamicTotal > 0 ? dynamicTotal : (sup.initialTotal || 0);
              const isActive = sup.status === "نشط";

              return (
                <div 
                  key={index} 
                  className={`bg-[#121824] p-5 rounded-2xl border transition-all ${
                    isActive 
                      ? "border-slate-800 hover:border-slate-700" 
                      : "border-rose-900/40 opacity-70 bg-slate-950/40"
                  } space-y-5`}
                >
                  {/* Top: Name and Truck Badge */}
                  <div className="flex justify-between items-center">
                    {/* Active/Inactive badge and Toggle state */}
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                      isActive 
                        ? "bg-emerald-500/10 text-emerald-400" 
                        : "bg-rose-500/10 text-rose-400"
                    }`}>
                      {isActive ? "نشط" : "موقوف مؤقتاً"}
                    </span>

                    <div className="flex items-center gap-2.5">
                      <h4 className="text-sm font-black text-white">{sup.name}</h4>
                      <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
                        <Truck className="h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  {/* Middle: Dark Inset with Stats */}
                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900/60 grid grid-cols-2 gap-4 text-center">
                    {/* Left Column: Account Total */}
                    <div className="text-center">
                      <span className="text-[10px] text-slate-400 block mb-1 font-bold">إجمالي الحساب</span>
                      <span className="text-sm font-black text-emerald-400 font-mono">
                        ${totalAccount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>

                    {/* Right Column: Imported pieces */}
                    <div className="text-center border-r border-slate-850">
                      <span className="text-[10px] text-slate-400 block mb-1 font-bold">قطع مستوردة</span>
                      <span className="text-sm font-black text-white font-mono">
                        {totalPieces.toLocaleString()} قطع
                      </span>
                    </div>
                  </div>

                  {/* Bottom: Action Buttons */}
                  <div className="flex gap-2 pt-1">
                    {/* Stopped / Active toggle button */}
                    <button
                      onClick={() => {
                        const updated = suppliersList.map((s: any) => {
                          if (s.name === sup.name) {
                            return {
                              ...s,
                              status: s.status === "نشط" ? "موقوف" : "نشط"
                            };
                          }
                          return s;
                        });
                        updateSuppliersList(updated);
                        triggerAlert(
                          sup.status === "نشط" 
                            ? `تم إيقاف التعامل مع المورد ${sup.name} مؤقتاً` 
                            : `تم تفعيل وتنشيط التعامل مع المورد ${sup.name}`,
                          "success"
                        );
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold transition-all border border-rose-950/80 bg-rose-950/20 text-rose-400 hover:bg-rose-900/30"
                    >
                      {isActive ? "إيقاف" : "تفعيل"}
                    </button>

                    {/* View Goods List button */}
                    <button
                      onClick={() => setSelectedGoodsSupplier(sup.name)}
                      className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/10"
                    >
                      <Eye className="h-4 w-4" />
                      <span>كشف البضائع</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredSuppliers.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-500 text-xs border border-dashed border-slate-800 rounded-2xl bg-slate-950/10">
                لا توجد نتائج مطابقة لبحثك عن الموردين.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1. Custom Deletion Confirmation */}
      <CustomConfirmModal
        isOpen={deleteConfirmItem !== null}
        title="حذف الصنف نهائياً"
        message={`هل أنت متأكد من حذف الصنف ${deleteConfirmItem?.code} - ${deleteConfirmItem?.name} نهائياً من مستودعات ريفانا؟`}
        confirmLabel="تأكيد الحذف"
        cancelLabel="إلغاء"
        onConfirm={() => {
          if (deleteConfirmItem) {
            onDeleteProduct(deleteConfirmItem.code);
            setDeleteConfirmItem(null);
            triggerAlert("تم حذف الصنف بنجاح! 🗑️", "success");
          }
        }}
        onCancel={() => setDeleteConfirmItem(null)}
        variant="danger"
      />

      {/* 2. Custom Reservation Prompt Modal */}
      {reserveItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir="rtl">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setReserveItem(null)} />
          <div className="relative w-full max-w-md bg-[#121824] border border-slate-800 rounded-2xl p-6 shadow-2xl shadow-black/80 animate-fadeIn">
            <h3 className="text-md font-bold text-white mb-2 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-amber-400" />
              حجز بضاعة مؤقت لزبون
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              أدخل كمية القطع المراد حجزها من الموديل <span className="text-white font-bold">{reserveItem.code}</span> (المتوفر حالياً: {reserveItem.availablePieces} قطعة):
            </p>
            <input
              type="number"
              value={reserveQtyInput}
              onChange={(e) => setReserveQtyInput(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-amber-500 mb-4"
              placeholder="0"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const qty = parseInt(reserveQtyInput, 10);
                  if (isNaN(qty) || qty <= 0) {
                    triggerAlert("الرجاء إدخال كمية صحيحة أكبر من الصفر!", "error");
                    return;
                  }
                  if (qty > reserveItem.availablePieces) {
                    triggerAlert("الكمية المطلوبة تتجاوز المخزون المتوفر حالياً!", "error");
                    return;
                  }
                  const updated = {
                    ...reserveItem,
                    availablePieces: reserveItem.availablePieces - qty,
                    reservedQty: (reserveItem.reservedQty || 0) + qty
                  };
                  onUpdateProduct(updated);
                  setReserveItem(null);
                  triggerAlert(`تم حجز ${qty} قطعة من الموديل ${reserveItem.code} بنجاح! 🔒`, "success");
                }}
                className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-xl text-xs font-bold transition-all duration-150"
              >
                تأكيد الحجز
              </button>
              <button
                type="button"
                onClick={() => setReserveItem(null)}
                className="flex-1 py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 rounded-xl text-xs font-bold border border-slate-800 transition-all duration-150"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* 4. Custom Supplier Goods List Modal */}
      {selectedGoodsSupplier && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fadeIn" dir="rtl">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setSelectedGoodsSupplier(null)} />
          <div className="relative w-full max-w-2xl bg-[#121824] border border-slate-800 rounded-2xl p-6 shadow-2xl shadow-black/80 flex flex-col max-h-[85vh] animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Package className="h-5 w-5 text-emerald-405" />
                  <span>كشف بضائع المورد: {selectedGoodsSupplier}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">قائمة بجميع موديلات وأصناف الألبسة المسجلة لهذا المصنع/المعمل</p>
              </div>
              <button 
                onClick={() => setSelectedGoodsSupplier(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-900 hover:bg-slate-800 transitions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {inventory.filter(item => item.supplier === selectedGoodsSupplier).length === 0 ? (
                <div className="text-center py-12 text-slate-550 text-xs border border-dashed border-slate-800 rounded-xl bg-slate-950/20">
                  لا توجد بضائع نشطة مسجلة باسم هذا المورد في المستودع حالياً.
                </div>
              ) : (
                <div className="space-y-2">
                  {inventory.filter(item => item.supplier === selectedGoodsSupplier).map((item) => {
                    const totalCost = item.registeredQty * item.costPerPiece;
                    return (
                      <div key={item.code} className="p-3.5 bg-slate-950/50 border border-slate-850/60 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded font-mono text-[10px] text-emerald-400 font-bold">{item.code}</span>
                            <h4 className="text-xs font-bold text-white">{item.name}</h4>
                          </div>
                          <div className="text-[10px] text-slate-500 flex gap-3">
                            <span>الموسم: {item.season === "summer" ? "صيفي" : item.season === "winter" ? "شتوي" : item.season === "spring" ? "ربيعي" : "خريفي"}</span>
                            <span>آخر توريد: {item.lastSupplyDate}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-left font-mono">
                          <div className="text-right">
                            <span className="text-[9px] text-slate-500 block">الكمية المسجلة</span>
                            <span className="text-xs font-bold text-slate-200">{item.registeredQty} قطعة</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-slate-500 block">المتبقي رفوف</span>
                            <span className="text-xs font-bold text-emerald-400">{item.availablePieces} قطعة</span>
                          </div>
                          <div className="text-left min-w-[70px]">
                            <span className="text-[9px] text-slate-500 block">إجمالي التكلفة</span>
                            <span className="text-xs font-black text-white">${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-slate-800 pt-4 mt-4 flex justify-end">
              <button
                onClick={() => setSelectedGoodsSupplier(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-300 text-xs font-semibold rounded-xl transition-all"
              >
                إغلاق الكشف
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
