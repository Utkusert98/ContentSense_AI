import { NextResponse } from "next/server";
import { getDashboardSummary } from "../../../../lib/pharmacyDb";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, message } = body;
    if (!userId || !message) return NextResponse.json({ error: "userId ve message gerekli" }, { status: 400 });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        reply: "AI özelliği için GEMINI_API_KEY gereklidir. Lütfen .env.local dosyanıza anahtarınızı ekleyin."
      });
    }

    const summary = getDashboardSummary(userId);
    const contextText = `
Eczane Finans Özeti:
- Toplam Gelir: ${summary.totalIncome.toFixed(2)} TL
- Toplam Gider: ${summary.totalExpense.toFixed(2)} TL
- Net Bakiye: ${summary.netBalance.toFixed(2)} TL
- Stok Değeri: ${summary.totalStockValue.toFixed(2)} TL
- Reçete Sayısı: ${summary.prescriptionCount}
- Kritik Stok Kalemleri: ${summary.lowStockItems.map(i => i.name).join(", ") || "Yok"}
- Son Aylık Veriler: ${JSON.stringify(summary.monthlyData)}
`.trim();

    const prompt = `Sen bir eczane finans danışmanısın. Aşağıdaki eczane verilerine dayanarak kullanıcının sorusunu yanıtla.

${contextText}

Kullanıcı Sorusu: ${message}

Kısa, net ve pratik bir Türkçe yanıt ver. Gerekirse tavsiyelerde bulun.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Yanıt alınamadı. Lütfen tekrar deneyin.";

    return NextResponse.json({ reply });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
