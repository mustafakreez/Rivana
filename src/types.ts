export interface PajamaModel {
  code: string; // e.g. C100, B200, C110
  name: string; // e.g. بيجاما ولادي
  fabric: string; // e.g. قطن صيفي, مخمل شتوي
  gender: "boys" | "girls"; // صبياني / بناتي
  season: "spring" | "summer" | "winter" | "autumn";
  registeredQty: number; // الكمية المسجلة المستوردة
  availablePieces: number; // الكمية المتبقية حالياً بالمستودع
  pricePerPiece: number; // سعر مبيع القطعة الواحدة ($)
  costPerPiece: number; // سعر تكلفة القطعة الواحدة ($)
  supplier: string; // المورد / المصنع مثل الهجان أو الناصر
  lastSupplyDate: string; // تاريخ آخر توريد
  minStockLevel: number; // الحد الأدنى الحرج للتنبيه
  reservedQty?: number; // الكمية المحجوزة للزبائن
  history?: Array<{
    date: string;
    supplier: string;
    quantity: number;
    cost: number;
    detail: string;
  }>;
}

export interface Customer {
  id: string;
  contactName: string; // اسم الزبون، مثلاً: عمران صافي
  phone: string;
  city: string; // المحافظة، مثلاً: سرمدا، حمص، دمشق، حلب، منبج
  notes?: string;
  initialDebt: number; // الدين الابتدائي المستحق
}

export interface InvoiceItem {
  modelCode: string; // كود موديل البيجامة
  modelName: string;
  gender: "boys" | "girls";
  quantity: number; // كمية القطع المباعة
  pricePerUnit: number; // سعر القطعة الواحدة
  costPerUnit: number; // تكلفة القطعة لعام الربح
}

export interface Invoice {
  id: string; // رقم الفاتورة التسلسلي، مثلاً: #42132
  customerId: string; // معرف العميل
  date: string; // تاريخ الفاتورة
  status: "paid" | "partial" | "unpaid";
  paymentType: "cash" | "deferred";
  items: InvoiceItem[];
  totalAmount: number; // الإجمالي المالي للفاتورة
  paidAmount: number; // المدفوع بالفعل
  notes?: string; // ملاحظات وشركة النقل (مثال: تسليم شركة القدموس)
}

export interface Expense {
  id: string;
  date: string; // تاريخ وقوع المصروف للشهر المحدد
  targetMonth: string; // الشهر المستهدف، مثلاً: June 2026
  description: string; // بيان البند أو الغرض
  amount: number; // القيمة الإجمالية للمبلغ ($)
  category?: string; // فئة المصروف للتحليل
}
