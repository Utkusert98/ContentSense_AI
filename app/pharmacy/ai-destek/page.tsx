"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type Message = { role: "user" | "ai"; text: string; time: string };

const QUICK_QUESTIONS = [
  "Bu ay kar etmekte miyim?",
  "Hangi kategoride en çok gider yapıyorum?",
  "Stok durumumu özetle",
  "Gelir gider dengemini analiz et",
  "Kritik stoklarım neler?",
  "Reçete gelirlerim toplam ne kadar?",
];

export default function AIDestekPage() {
  const [userId, setUserId] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "ai",
      text: "Merhaba! Ben eczanenizin AI finans danışmanıyım. Gelir/gider analizleri, stok durumu veya reçete gelirleriniz hakkında sorularınızı yanıtlayabilirim. Ne öğrenmek istersiniz?",
      time: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
    }
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const email = localStorage.getItem("pharmacyUserId") || localStorage.getItem("userEmail") || "demo@eczane.com";
    setUserId(email);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = useCallback(async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || sending) return;
    setInput("");

    const userMsg: Message = { role: "user", text: msg, time: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await fetch("/api/pharmacy/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, message: msg }),
      });
      const data = await res.json();
      const aiMsg: Message = {
        role: "ai",
        text: data.reply || data.error || "Yanıt alınamadı.",
        time: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [...prev, {
        role: "ai", text: "Bağlantı hatası oluştu. Lütfen tekrar deneyin.",
        time: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
      }]);
    }
    setSending(false);
  }, [input, sending, userId]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-3xl font-extrabold text-gray-900">🤖 AI Finans Danışmanı</h1>
        <p className="text-gray-500 mt-1 text-sm">Eczanenizin finansal verileri üzerinden analiz ve tavsiyeler alın</p>
      </div>

      {/* Quick questions */}
      <div className="flex flex-wrap gap-2 mb-4">
        {QUICK_QUESTIONS.map((q) => (
          <button key={q} onClick={() => send(q)}
            className="text-xs bg-white/70 border border-gray-200 rounded-full px-3 py-1.5 text-gray-600 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 transition-all font-medium">
            {q}
          </button>
        ))}
      </div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${msg.role === "ai" ? "bg-emerald-500 text-white" : "bg-blue-500 text-white"}`}>
              {msg.role === "ai" ? "🤖" : "👤"}
            </div>
            <div className={`max-w-[80%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "ai" ? "bg-white/80 text-gray-800 rounded-tl-none shadow-sm border border-gray-100" : "bg-blue-500 text-white rounded-tr-none"}`}>
                {msg.text}
              </div>
              <span className="text-xs text-gray-400">{msg.time}</span>
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-sm">🤖</div>
            <div className="bg-white/80 border border-gray-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="glass-panel p-3 flex gap-3 items-end">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Eczanenizin finans durumu hakkında soru sorun... (Enter ile gönder)"
          rows={2}
          className="flex-1 resize-none border-0 bg-transparent text-sm focus:outline-none text-gray-800 placeholder-gray-400"
        />
        <button
          onClick={() => send()}
          disabled={!input.trim() || sending}
          className="bg-emerald-500 text-white w-10 h-10 rounded-xl flex items-center justify-center hover:bg-emerald-600 transition-colors disabled:opacity-40 flex-shrink-0"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>

      <p className="text-xs text-gray-400 text-center mt-2">
        AI yanıtları eczane verilerinize dayalıdır · GEMINI_API_KEY .env.local dosyasında ayarlanmalıdır
      </p>
    </div>
  );
}
