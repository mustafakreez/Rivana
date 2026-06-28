import React, { useState } from "react";
import { Expense } from "../types";
import CustomConfirmModal from "./CustomConfirmModal";
import { PlusCircle, Search, DollarSign, Calendar, Tag, FileText, Trash2, PieChart } from "lucide-react";

interface ExpensesManagerProps {
  expenses: Expense[];
  onAddExpense: (newExpense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

const EXPENSE_CATEGORIES = [
  "شحن لوجستي",
  "رواتب ومصاريف عمال",
  "مواد أولية وأقمشة",
  "إيجار وفواتير",
  "صيانة ورشات كوي ولف",
  "أخرى"
];

export default function ExpensesManager({
  expenses,
  onAddExpense,
  onDeleteExpense
}: ExpensesManagerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [filterMonth, setFilterMonth] = useState("2026-06");
  const [filterTableByMonth, setFilterTableByMonth] = useState(false);

  // Custom confirm modal state
  const [deleteConfirmExp, setDeleteConfirmExp] = useState<Expense | null>(null);

  // Form states
  const [category, setCategory] = useState("شحن لوجستي");
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !description.trim()) {
      alert("الرجاء إدخال تفاصيل صحيحة للمصروف مع تحديد المبلغ!");
      return;
    }

    const dateObj = new Date(date);
    const targetMonth = dateObj.toLocaleString("en-US", { month: "long", year: "numeric" });

    const newExpense: Expense = {
      id: "EXP-" + Date.now(),
      date,
      targetMonth,
      category,
      amount,
      description: description.trim()
    };

    onAddExpense(newExpense);

    // Reset Form
    setAmount(0);
    setDescription("");
    setShowAddForm(false);
  };

  const filteredExpenses = expenses.filter((exp) => {
    const matchesSearch = exp.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          exp.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || exp.category === selectedCategory;
    const matchesMonth = !filterTableByMonth || exp.date.startsWith(filterMonth);
    return matchesSearch && matchesCategory && matchesMonth;
  });

  const totalExpensesSum = expenses.reduce((acc, exp) => acc + exp.amount, 0);

  return (
    <div className="space-y-6" id="expenses-manager-view">
      {/* Top Banner & Summary Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <PieChart className="h-6 w-6 text-emerald-400" />
            إدارة المصاريف التشغيلية واللوجستية
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            تسجيل تكاليف الأقمشة، رواتب عمال الورشة وأجور الشحن عبر القدموس لمطابقة هوامش الأرباح الحقيقية.
          </p>
        </div>

        {/* Total Expenses Stat */}
        <div className="bg-rose-950/20 border border-rose-900/40 px-5 py-3 rounded-xl flex items-center gap-4">
          <div className="p-2.5 bg-rose-500/10 rounded-lg">
            <DollarSign className="h-6 w-6 text-rose-400" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-sans">إجمالي المصاريف التشغيلية</div>
            <div className="text-xl font-bold text-rose-400 font-mono">
              ${totalExpensesSum.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        
        {/* Sidebar Controls and Adding Expense Form */}
        <div className="xl:col-span-1 space-y-4">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transitioning shadow-lg font-sans"
            id="toggle-add-expense-btn"
          >
            <PlusCircle className="h-5 w-5" />
            {showAddForm ? "إلغاء الإدخال" : "تسجيل مصروف جديد"}
          </button>

          {showAddForm && (
            <form onSubmit={handleAddSubmit} className="bg-slate-900/40 p-5 rounded-2xl border border-slate-800 space-y-4" id="add-expense-form">
              <h3 className="text-md font-bold text-white mb-2 pb-2 border-b border-slate-800">تفاصيل المصروف المحاسبي</h3>

              <div>
                <label className="block text-xs text-slate-400 mb-1">فئة ومجال الصرف *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-white"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">المبلغ المصروف ($) *</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount === 0 ? "" : amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">تاريخ وقوع المصروف *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">لوجستيات وتفاصيل البيان *</label>
                <textarea
                  required
                  placeholder="مثال: أجور نقل قماش قطن حلبي ممشط من معمل الغزل..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transitions"
                id="submit-expense-btn"
              >
                تخزين وترحيل المصروف
              </button>
            </form>
          )}

          {/* Monthly Expense Calculator Widget */}
          <div className="bg-[#121824] p-5 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-white pb-2 border-b border-slate-800/60 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-400" />
              حاسبة ومستخرج إجمالي مصاريف شهر محدد
            </h3>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              اختر الشهر والسنة لتصفية وعرض إجمالي المصاريف المسجلة فقط خلال هذا الشهر المحدد:
            </p>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">الشهر المستهدف</label>
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 bg-slate-950/40 p-2 rounded-lg border border-slate-850">
              <input
                id="filter-table-by-month-chk"
                type="checkbox"
                checked={filterTableByMonth}
                onChange={(e) => setFilterTableByMonth(e.target.checked)}
                className="rounded border-slate-800 text-emerald-600 focus:ring-emerald-500 bg-slate-950 h-3.5 w-3.5"
              />
              <label htmlFor="filter-table-by-month-chk" className="text-[10px] text-slate-350 cursor-pointer select-none font-bold">
                تطبيق فلترة هذا الشهر على الجدول المقابل أيضاً
              </label>
            </div>

            {/* Calculate and show total for selected month */}
            {(() => {
              const monthExpenses = expenses.filter((exp) => exp.date.startsWith(filterMonth));
              const monthTotal = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

              return (
                <div className="pt-2 border-t border-slate-800/40 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-bold">إجمالي مصاريف هذا الشهر:</span>
                    <span className="font-mono text-rose-400 font-bold text-sm bg-rose-500/10 px-2 py-0.5 rounded">
                      ${monthTotal.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500">عدد بنود الصرف:</span>
                    <span className="font-mono text-white font-bold">{monthExpenses.length} بند</span>
                  </div>
                  {monthExpenses.length > 0 ? (
                    <div className="text-[9px] bg-slate-950/40 p-2 rounded border border-slate-850 space-y-1 max-h-48 overflow-y-auto">
                      <span className="text-slate-450 block font-bold mb-1">تفاصيل المصاريف:</span>
                      {monthExpenses.map(exp => (
                        <div key={exp.id} className="flex justify-between text-slate-400 border-b border-slate-900/40 pb-1">
                          <span className="truncate max-w-[120px] font-sans" title={exp.description}>{exp.description}</span>
                          <span className="font-mono text-rose-450 shrink-0 font-bold">${exp.amount}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-500 text-center py-2">لا توجد مصاريف مدونة لهذا الشهر.</div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Expenses Table & Filter Section */}
        <div className="xl:col-span-3 space-y-4">
          
          {/* Filters shelf */}
          <div className="flex flex-col sm:flex-row gap-4 bg-slate-900/25 p-4 rounded-xl border border-slate-800">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="ابحث بالوصف أو تفاصيل الصرف..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-4 py-2 text-sm rounded-xl bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 whitespace-nowrap">الفرز حسب الفئة:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl bg-slate-950 border border-slate-800 focus:outline-none text-white font-sans"
              >
                <option value="all">كل المصاريف</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Expenses Card/List Container */}
          <div className="bg-[#121824] p-5 rounded-2xl border border-slate-800">
            {filteredExpenses.length === 0 ? (
              <div className="text-center py-10 bg-slate-950/20 rounded-xl">
                <p className="text-xs text-slate-500">لا توجد مصاريف مدونة حالياً ضمن خيارات التصفية هذه.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-800/80 pb-3 text-slate-400">
                      <th className="pb-3 pt-1 font-semibold pr-2 text-right">فئة المصروف</th>
                      <th className="pb-3 pt-1 font-semibold text-right">البيان والتفاصيل اللوجستية</th>
                      <th className="pb-3 pt-1 font-semibold text-right">تاريخ المعاملة</th>
                      <th className="pb-3 pt-1 font-semibold text-left">قيمة الدفعة</th>
                      <th className="pb-3 pt-1 font-semibold text-center w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-950/40 text-slate-350 transition-colors">
                        <td className="py-3 pr-2">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-950 border border-slate-800 text-slate-300 font-sans font-medium">
                            {exp.category}
                          </span>
                        </td>
                        <td className="py-3 font-medium text-white">{exp.description}</td>
                        <td className="py-3 font-mono text-slate-400 font-medium">{exp.date}</td>
                        <td className="py-3 text-left font-mono font-bold text-rose-400">${exp.amount.toFixed(1)}</td>
                        <td className="py-3 text-center">
                          <button
                            onClick={() => setDeleteConfirmExp(exp)}
                            className="text-rose-500 hover:text-rose-400 p-1 rounded transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Custom Deletion Confirmation Modal */}
      <CustomConfirmModal
        isOpen={deleteConfirmExp !== null}
        title="شطب مصروف من النظام"
        message={`هل أنت متأكد من شطب وحذف هذا المصروف (${deleteConfirmExp?.description}) بقيمة $${deleteConfirmExp?.amount} نهائياً؟`}
        confirmLabel="تأكيد الشطب"
        cancelLabel="إلغاء"
        onConfirm={() => {
          if (deleteConfirmExp) {
            onDeleteExpense(deleteConfirmExp.id);
            setDeleteConfirmExp(null);
          }
        }}
        onCancel={() => setDeleteConfirmExp(null)}
        variant="danger"
      />

    </div>
  );
}
