import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Analysis route proxying Gemini API and keeping it secure!
app.post("/api/gemini/analyze", async (req: express.Request, res: express.Response) => {
  try {
    const { sales, purchases, expenses, inventory } = req.body;
    
    // Create a precise, professional prompt to Gemini representing the Rivana Accountant assistant
    const prompt = `أنت المستشار المحاسبي الذكي الخاص بشركة ريفانا (Rivana) للألبسة الجاهزة بالجملة في سوريا.
    قم بتحليل البيانات المالية والمخزنية التالية بدقة، وقدم تقريراً مفصلاً ومنظماً باللغة العربية بأسلوب محاسبي ومظهري احترافي واثق، يتضمن توصيات لوجستية وتسويقية ذكية ومحددة للتاجر.

    معطيات النظام الحالية:
    - المبيعات الإجمالية المدونة: ${JSON.stringify(sales)}
    - المشتريات / الواردات: ${JSON.stringify(purchases)}
    - المصاريف الإدارية والتشغيلية: ${JSON.stringify(expenses)}
    - جرد حالة المخزون الحالي: ${JSON.stringify(inventory)}

    المطلوب استخراجه في تقريرك المالي:
    1. **تحليل الأداء المالي العام**: إجمالي المبيعات، الربح الإجمالي للأصناف، المصاريف الإدارية والتشغيلية، وصافي الربح الصافي الفعلي لشركائنا.
    2. **تحليل جرد وكفاءة المستودعات**: ما هي الأصناف الأكثر طلباً ومبيعاً بالتحديد، وما هي الكودات الحرجة التي أوشكت على النفاد (التي يجب تزويدها بطلبيات توريد عاجلة من الورشات)، وما هي الأصناف الراكدة التي تحتاج لحملات تصفية وعروض ترويجية.
    3. **تحليل حركة المحافظات والشحن**: حدد المحافظة والمركز اللوجستي الأكثر طلباً لتوجيه إمدادات الشحن بالشراكة مع القدموس أو شركات الشحن السريع، ونبه حول أي زبائن جملة خاملين لم يدون لهم طلب مستحق مؤخراً.
    4. **توصيات المحاسب الذكية**: تقديم 3 توصيات مالية وتجارية قابلة للتطبيق مباشرة لتقليل الهدر، تحسين دورة رأس المال، واغتنام المواسم (الربيعي/الصيفي/الشتوي حسب جرد المخازن).

    اكتب التقرير في قالب محاسبي منسق وجميل جداً بأسلوب Markdown، واستخدم نقاطاً بارزة ولا ترد بلغة غير العربية، واجعله جديراً بلقب مستشار ريفانا الذكي.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({
      success: true,
      report: response.text,
      result: response.text
    });
  } catch (error: any) {
    console.error("Gemini Analyze Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "حدث خطأ غير متوقع أثناء معالجة البيانات بواسطة الذكاء الاصطناعي."
    });
  }
});

// Vite middleware for development or production serving
async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} (isProduction: ${isProduction})`);
  });
}

startServer();
