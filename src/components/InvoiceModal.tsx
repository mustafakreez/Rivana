import React from "react";
import { Invoice, Customer } from "../types";
import { X, Printer, Calendar, FileText, CheckCircle } from "lucide-react";

interface InvoiceModalProps {
  invoice: Invoice;
  customer: Customer | undefined;
  onClose: () => void;
}

export default function InvoiceModal({ invoice, customer, onClose }: InvoiceModalProps) {
  const handlePrint = () => {
    window.print();
  };

  const getPiecesCount = () => {
    return invoice.items.reduce((s, it) => s + it.quantity, 0);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
      
      {/* Modal Wrapper */}
      <div className="bg-[#121824] rounded-2xl border border-slate-800 w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header Controls */}
        <div className="px-6 py-4 bg-slate-900 border-b border-slate-850 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="p-1 px-2 rounded bg-emerald-500/10 text-emerald-400 font-bold font-mono text-[11px]">
              {invoice.id}
            </span>
            <h3 className="text-xs font-bold text-white">معاينة وطباعة الصفقات المالية</h3>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transitions"
            >
              <Printer className="h-4 w-4" />
              طباعة (PDF) الفاتورة
            </button>
            <button
              onClick={onClose}
              className="p-1 px-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable area */}
        <div className="p-8 bg-[#121824] overflow-y-auto flex-1 font-sans print:bg-white print:p-0" id="print-area">
          
          <div className="border border-slate-800/80 rounded-xl p-6 bg-slate-950/10 print:border-0 print:bg-white print:p-0">
            
            {/* Top Brand Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5 print:border-slate-350 print:pb-3">
              <div className="space-y-1">
                <h1 className="text-xl font-black text-white print:text-black">شركة ريفانا للالبسة الجاهزة</h1>
                <p className="text-xs text-slate-400 print:text-slate-600 font-bold">
                  تجارة وتصنيع بيجامات الأطفال الجاهزة بالجملة والصادر
                </p>
                <div className="text-[10px] text-slate-500 space-y-0.5 print:text-slate-700 font-medium">
                  <div>دمشق - الحريقة / حلب - خان الجمرك، سوريا</div>
                  <div className="font-mono">موبايل: +963 931 828 498</div>
                </div>
              </div>

              <div className="text-right space-y-1">
                <span className="inline-block text-[10px] font-bold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded border border-emerald-500/10 print:border-slate-400 print:text-emerald-800">
                  سند تسليم مبيعات ({invoice.paymentType === "cash" ? "كاش" : "بالذمة / آجل"})
                </span>
                <div className="text-xs font-black text-slate-300 print:text-black font-mono">
                  رقم الفاتورة: {invoice.id}
                </div>
                <div className="text-[10px] text-slate-400 print:text-slate-700 flex items-center gap-1 justify-end font-mono">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>تاريخ الفاتورة: {invoice.date}</span>
                </div>
              </div>
            </div>

            {/* Merchant / Client Info Shelf */}
            <div className="grid grid-cols-2 gap-4 py-4 bg-slate-900/10 px-4 rounded-lg mt-5 border border-slate-800/50 print:border-slate-300 print:bg-slate-50/50 print:my-3">
              <div>
                <span className="text-[10px] text-slate-500 block">الزبون المستلم للطرود</span>
                <div className="text-sm font-bold text-slate-200 mt-1 print:text-black">
                  {customer ? customer.contactName : "تاجر وموزع جملة"}
                </div>
                <div className="text-[10px] text-slate-450 mt-1 print:text-slate-800 font-mono">
                  هاتف: {customer?.phone || "-"}
                </div>
              </div>
              
              <div className="text-left border-r border-slate-800/60 pr-4 print:border-slate-300">
                <span className="text-[10px] text-slate-500 block">عنوان الشحن والتسليم</span>
                <div className="text-xs font-bold text-slate-300 mt-1 print:text-black">
                  المحافظة المستهدفة: <strong className="text-emerald-400 print:text-black">{customer ? customer.city : "-"}</strong>
                </div>
                <div className="text-[10px] text-slate-400 mt-1 font-mono">
                  {invoice.notes ? `ملحوظة: ${invoice.notes}` : "تسليم عبر القدموس"}
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-450 print:border-slate-400 print:text-black font-semibold">
                    <th className="py-2">كود الصنف</th>
                    <th className="py-2">اسم موديل البيجامة ومواصفاته</th>
                    <th className="py-2 text-center">الكمية الصادرة</th>
                    <th className="py-2 text-left">التسعير الفردي</th>
                    <th className="py-2 text-left">القيمة الكلية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30 print:divide-slate-200">
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="text-slate-300 print:text-black font-medium">
                      <td className="py-2.5 font-mono text-[11px] font-bold">{item.modelCode}</td>
                      <td className="py-2.5">
                        <span className="font-bold">{item.modelName}</span>
                      </td>
                      <td className="py-2.5 text-center font-mono font-bold">{item.quantity} قطع</td>
                      <td className="py-2.5 text-left font-mono">${item.pricePerUnit.toFixed(2)}</td>
                      <td className="py-2.5 text-left font-mono font-bold text-slate-100">${(item.quantity * item.pricePerUnit).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Invoiced Totals summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-5 border-t border-slate-800 print:border-slate-400 print:pt-3">
              
              <div className="text-[10px] text-slate-450 space-y-4 print:text-slate-800 flex flex-col justify-between font-sans">
                <div className="space-y-1">
                  <div className="font-bold text-slate-300 print:text-black text-xs">تعليمات وشروط ريفانا:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-[9px] pr-2">
                    <li>يرجى تدقيق البضائع وموافاتنا بالملاحظات خلال 48 ساعة فقط.</li>
                    <li>تسدد الدفعات الآجلة والذمم بشكل متكامل في تاريخ الاستحقاق.</li>
                    <li>نشكر ثقتكم بنا دوماً!</li>
                  </ul>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-3 text-center mt-3">
                  <div className="p-2 border border-slate-800/30 rounded bg-slate-950/20 print:bg-white print:border-slate-300">
                    <span className="text-[8px] text-slate-500 block">توقيع المستلم (التاجر)</span>
                    <div className="h-6"></div>
                  </div>
                  <div className="p-2 border border-slate-800/30 rounded bg-slate-950/20 print:bg-white print:border-slate-300">
                    <span className="text-[8px] text-slate-500 block">إدارة مستودع ريفانا</span>
                    <div className="text-[9px] text-emerald-450 mt-1 font-bold">معتمد ومثبت ✅</div>
                  </div>
                </div>
              </div>

              {/* Total calculations */}
              <div className="space-y-2.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800 print:bg-slate-50/50 print:border-slate-300 font-sans text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>إجمالي القيمة البضاعية ({getPiecesCount()} قطعة):</span>
                  <span className="font-mono font-bold text-white">${invoice.totalAmount.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between text-slate-400">
                  <span>المبلغ المسدد نقداً (كاش):</span>
                  <span className="font-mono text-emerald-450 font-bold">
                    -${invoice.paidAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between font-bold border-t border-slate-805 pt-2 text-white print:text-black">
                  <span>المستحق المتبقي بالذمة الآجلة:</span>
                  <span className={`font-mono font-black ${invoice.totalAmount - invoice.paidAmount > 0 ? "text-rose-450 animate-pulse" : "text-emerald-400"}`}>
                    ${(invoice.totalAmount - invoice.paidAmount).toFixed(2)}
                  </span>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
