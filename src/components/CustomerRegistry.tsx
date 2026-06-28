import React, { useState } from "react";
import { Customer, Invoice } from "../types";
import CustomConfirmModal from "./CustomConfirmModal";
import { PlusCircle, Search, MapPin, Phone, Building, DollarSign, Wallet, Trash2, User } from "lucide-react";

interface CustomerRegistryProps {
  customers: Customer[];
  invoices: Invoice[];
  onAddCustomer: (newCust: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onRecordPayment: (customerId: string, amount: number) => void;
}

const SYRIAN_PROVINCZ = [
  "حلب",
  "دمشق",
  "ريف دمشق",
  "حمص",
  "حماه",
  "اللاذقية",
  "طرطوس",
  "السويداء",
  "درعا",
  "دير الزور",
  "الحسكة",
  "الرقة",
  "إدلب",
  "منبج",
  "سرمدا"
];

export default function CustomerRegistry({
  customers,
  invoices,
  onAddCustomer,
  onDeleteCustomer,
  onRecordPayment
}: CustomerRegistryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedCust, setExpandedCust] = useState<string | null>(null);

  // Form states
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("سرمدا");
  const [notes, setNotes] = useState("");
  const [initialDebt, setInitialDebt] = useState(0);

  // Payment states
  const [selectedCustForPay, setSelectedCustForPay] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  // States for custom confirm modal
  const [deleteConfirmCust, setDeleteConfirmCust] = useState<Customer | null>(null);

  // Calculate live current debt for a customer
  const getCustomerLiveDebt = (customer: Customer) => {
    const custInvoices = invoices.filter((inv) => inv.customerId === customer.id);
    const invoiceOutstanding = custInvoices.reduce((acc, inv) => {
      const remaining = inv.totalAmount - inv.paidAmount;
      return acc + (remaining > 0 ? remaining : 0);
    }, 0);
    return customer.initialDebt + invoiceOutstanding;
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) return;

    const newCustomer: Customer = {
      id: "CUST-" + Date.now(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      city,
      notes: notes.trim() || undefined,
      initialDebt: Number(initialDebt) || 0
    };

    onAddCustomer(newCustomer);
    
    // Reset form
    setContactName("");
    setPhone("");
    setNotes("");
    setInitialDebt(0);
    setShowAddForm(false);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustForPay || payAmount <= 0) return;

    onRecordPayment(selectedCustForPay, payAmount);
    setPayAmount(0);
    setSelectedCustForPay(null);
  };

  const filteredCustomers = customers.filter((cust) => {
    const matchesSearch =
      cust.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cust.phone.includes(searchTerm) ||
      (cust.notes && cust.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCity = selectedCity === "all" || cust.city === selectedCity;
    return matchesSearch && matchesCity;
  });

  const totalOutstandingDebts = customers.reduce((acc, c) => acc + getCustomerLiveDebt(c), 0);

  return (
    <div className="space-y-6" id="customer-registry-main-view">
      
      {/* Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Building className="h-6 w-6 text-emerald-400" />
            سجل الزبائن والمحافظات
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            متابعة حسابات تجار الجملة في المحافظات، تسجيل سداد الدفعات وتحديث سجلات الذمة الآجلة.
          </p>
        </div>

        {/* Aggregate statistics stats */}
        <div className="bg-rose-950/20 border border-rose-900/40 px-5 py-3 rounded-xl flex items-center gap-4">
          <div className="p-2.5 bg-rose-500/10 rounded-lg">
            <DollarSign className="h-6 w-6 text-rose-400" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 block leading-none">إجمالي الديون المعلقة على الزبائن</div>
            <div className="text-lg font-extrabold text-rose-450 font-mono mt-1.5 animate-pulse">
              ${totalOutstandingDebts.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        
        {/* Form controls */}
        <div className="xl:col-span-1 space-y-6">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transitions shadow-lg text-xs"
            id="toggle-add-customer-btn"
          >
            <PlusCircle className="h-4.5 w-4.5" />
            {showAddForm ? "إغلاق نافذة التسجيل" : "تسجيل زبون جملة جديد"}
          </button>

          {showAddForm && (
            <form onSubmit={handleAddSubmit} className="bg-[#121824] p-5 rounded-2xl border border-slate-850 space-y-4" id="add-customer-form">
              <h3 className="text-xs font-bold text-white border-b border-slate-800 pb-2">بيانات الزبون والوكالة</h3>
              
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">اسم الزبون / التاجر المسؤول *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: عمر مروان حاصباني"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-800 text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">رقم الهاتف الشاحن (موبايل)</label>
                <input
                  type="text"
                  placeholder="0955 998 877"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">المحور أو المحافظة</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-800 text-white focus:outline-none"
                >
                  {SYRIAN_PROVINCZ.map((prov) => (
                    <option key={prov} value={prov}>{prov}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">رصيد دائن سابق / رصيد افتتاحي ($)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  value={initialDebt === 0 ? "" : initialDebt}
                  onChange={(e) => setInitialDebt(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">توجيهات شركة الشحن والنقل</label>
                <textarea
                  placeholder="مثال: الشحن حصرياً عبر طرود القدموس أو شركة ريحانة لحمص..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-800 text-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded transitioning"
              >
                تأكيد وتسجيل التاجر
              </button>
            </form>
          )}

          {/* Record Debt payment mini model panel */}
          {selectedCustForPay && (
            <div className="bg-[#121824] p-5 rounded-2xl border border-emerald-500/20 space-y-4 animate-fadeIn">
              <h3 className="font-bold text-emerald-400 text-xs flex items-center justify-between">
                <span>قبول وتنفيذ تسديد مالي</span>
                <button
                  type="button"
                  onClick={() => setSelectedCustForPay(null)}
                  className="text-[10px] text-slate-400 hover:text-white"
                >
                  إلغاء ✕
                </button>
              </h3>
              
              <p className="text-[11px] text-slate-350">
                الزبون المسدد له:{" "}
                <strong className="text-white">
                  {customers.find((c) => c.id === selectedCustForPay)?.contactName}
                </strong>
              </p>

              <form onSubmit={handlePaymentSubmit} className="space-y-3">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">المبلغ المالي المودع كاش ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={payAmount === 0 ? "" : payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none"
                    placeholder="قيمة الدفعة"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded"
                >
                  حفظ الدفعة وتصفية الرصيد الآجل
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Customer Listing Section */}
        <div className="xl:col-span-3 space-y-4">
          
          <div className="flex flex-col sm:flex-row gap-4 bg-slate-900/25 p-4 rounded-xl border border-slate-800">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="البحث باسم الزبون، المحافظة، التوجيهات اللوجستية..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-4 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-405 whitespace-nowrap">المحافظة:</span>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 focus:outline-none"
              >
                <option value="all">كل المحافظات</option>
                {SYRIAN_PROVINCZ.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="text-center py-12 bg-slate-900/10 rounded-2xl border border-slate-800">
              <p className="text-xs text-slate-500">لا يوجد زبائن مخزنين يوافقون معايير التصفية الحالية.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCustomers.map((cust) => {
                const liveDebt = getCustomerLiveDebt(cust);
                const hasDebt = liveDebt > 0;
                
                const custInvoices = invoices.filter((inv) => inv.customerId === cust.id);
                const ordersCount = custInvoices.length;
                const totalPurchased = custInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
                const lastInvoiceDate = custInvoices.length > 0 
                  ? custInvoices.map(inv => inv.date).sort().reverse()[0] 
                  : "لا يوجد";
                const isExpanded = expandedCust === cust.id;

                return (
                  <div
                    key={cust.id}
                    className="p-5 bg-[#121824] rounded-2xl border border-slate-800 hover:border-slate-700 transitions flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h4 className="text-md font-bold text-white flex items-center gap-1.5">
                            <User className="h-4 w-4 text-emerald-450 shrink-0" />
                            {cust.contactName}
                          </h4>
                          <div className="text-[10px] text-slate-450 flex items-center gap-1 font-mono">
                            <Phone className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            <span>{cust.phone || "بدون رقم اتصال"}</span>
                          </div>
                        </div>
                        
                        <span className="flex items-center gap-0.5 text-[9px] bg-slate-950 px-2 py-1 rounded border border-slate-800 text-slate-350 font-bold font-sans">
                          <MapPin className="h-3 w-3 text-emerald-450 shrink-0" />
                          {cust.city}
                        </span>
                      </div>

                      {cust.notes && (
                        <div className="mt-3.5 text-[10px] text-slate-450 italic bg-slate-950/40 p-2 rounded-lg border border-slate-800/20 leading-relaxed font-sans">
                          {cust.notes}
                        </div>
                      )}

                      {/* Customer Stats Panel */}
                      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800/60 text-center text-[10px] text-slate-400">
                        <div className="bg-slate-950/40 p-2 rounded border border-slate-850">
                          <span className="block text-slate-500 font-bold mb-1">عدد الطلبيات</span>
                          <span className="font-mono text-white text-xs font-bold">{ordersCount}</span>
                        </div>
                        <div className="bg-slate-950/40 p-2 rounded border border-slate-850">
                          <span className="block text-slate-500 font-bold mb-1">قيمة المشتريات</span>
                          <span className="font-mono text-emerald-400 text-xs font-bold">${totalPurchased.toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>
                        </div>
                        <div className="bg-slate-950/40 p-2 rounded border border-slate-850">
                          <span className="block text-slate-500 font-bold mb-1">آخر فاتورة</span>
                          <span className="font-mono text-white font-bold block truncate" title={lastInvoiceDate}>{lastInvoiceDate}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => setExpandedCust(isExpanded ? null : cust.id)}
                        className="w-full text-center mt-3 text-[10px] text-slate-400 hover:text-white font-bold flex items-center justify-center gap-1.5 p-1.5 bg-slate-950/30 rounded border border-slate-850 transitions"
                      >
                        <span>{isExpanded ? "إخفاء الفواتير المذكورة ▴" : "عرض الفواتير والتفاصيل ▾"}</span>
                      </button>

                      {isExpanded && (
                        <div className="mt-3 p-3 bg-slate-950/50 rounded-xl border border-slate-850 space-y-2 animate-fadeIn max-h-[180px] overflow-y-auto">
                          <h5 className="text-[10px] text-emerald-400 font-bold mb-2">الفواتير المستلمة:</h5>
                          {custInvoices.length === 0 ? (
                            <div className="text-[9px] text-slate-550 italic text-center py-2">لم يقم بسحب أي طرود بعد.</div>
                          ) : (
                            custInvoices.map((inv) => (
                              <div key={inv.id} className="flex items-center justify-between text-[10px] bg-slate-950/80 p-2 rounded border border-slate-900">
                                <div>
                                  <span className="font-mono text-white font-bold">{inv.id}</span>
                                  <span className="text-[8px] text-slate-500 block">{inv.date}</span>
                                </div>
                                <div className="text-right">
                                  <span className="font-mono text-slate-200 block">${inv.totalAmount.toLocaleString()}</span>
                                  <span className={`text-[8px] px-1 rounded font-bold ${inv.status === "paid" ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"}`}>
                                    {inv.status === "paid" ? "مسددة" : "آجلة"}
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-800/40 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[9px] text-slate-500 block leading-none">مستحق الذمة الحالية</span>
                        <div className={`text-md font-black font-mono mt-1.5 ${hasDebt ? "text-rose-450" : "text-emerald-400"}`}>
                          ${liveDebt.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                        </div>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedCustForPay(cust.id);
                            setPayAmount(0);
                          }}
                          className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-305 font-bold text-[10px] rounded flex items-center gap-1 border border-emerald-500/10"
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          تنزيل ربط مالي
                        </button>

                        <button
                          onClick={() => setDeleteConfirmCust(cust)}
                          className="p-1 px-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-405 rounded"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Custom Deletion Confirmation Modal */}
      <CustomConfirmModal
        isOpen={deleteConfirmCust !== null}
        title="حذف حساب الزبون"
        message={`هل أنت متأكد من حذف حساب الزبون "${deleteConfirmCust?.contactName}" وكل ديونه الافتتاحية نهائياً من ريفانا؟`}
        confirmLabel="تأكيد الحذف"
        cancelLabel="إلغاء"
        onConfirm={() => {
          if (deleteConfirmCust) {
            onDeleteCustomer(deleteConfirmCust.id);
            setDeleteConfirmCust(null);
          }
        }}
        onCancel={() => setDeleteConfirmCust(null)}
        variant="danger"
      />

    </div>
  );
}
