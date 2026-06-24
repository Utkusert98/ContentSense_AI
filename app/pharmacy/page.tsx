"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

type Summary = {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  totalStockValue: number;
  prescriptionCount: number;
  lowStockItems: any[];
  recentTransactions: any[];
  monthlyData: { month: string; gelir: number; gider: number }[];
  expenseByCategory: { category: string; total: number }[];
  incomeByCategory: { category: string; total: number }[];
};

const PIE_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#f97316", "#ec4899"];

function fmt(n: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
}

export default function PharmacyDashboard() {
  const [userId, setUserId] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const email = localStorage.getItem("pharmacyUserId") || localStorage.getItem("userEmail") || "demo@eczane.com";
    setUserId(email);
    fetch(`/api/pharmacy/dashboard?userId=${encodeURIComponent(email)}`)
      .then((r) => r.json())
      .then((d) => { setSummary(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  const s = summary || {
    totalIncome: 0, totalExpense: 0, netBalance: 0, totalStockValue: 0,
    prescriptionCount: 0, lowStockItems: [], recentTransactions: [],
    monthlyData: [], expenseByCategory: [], incomeByCategory: [],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">

      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">Genel Bakış</h1>
        <p className="text-gray-500 mt-1">Eczanenizin finansal durumuna genel bakış</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Toplam Gelir", value: fmt(s.totalIncome), icon: "💰", color: "emerald", sub: "Tüm zamanlar" },
          { label: "Toplam Gider", value: fmt(s.totalExpense), icon: "💸", color: "red", sub: "Tüm zamanlar" },
          { label: "Net Bakiye", value: fmt(s.netBalance), icon: "🏦", color: s.netBalance >= 0 ? "blue" : "red", sub: "Gelir - Gider" },
          { label: "Stok Değeri", value: fmt(s.totalStockValue), icon: "📦", color: "purple", sub: "Satış fiyatına göre" },
        ].map((card) => (
          <div key={card.label} className="glass-panel p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{card.icon}</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                card.color === "emerald" ? "bg-emerald-100 text-emerald-700" :
                card.color === "red" ? "bg-red-100 text-red-700" :
                card.color === "blue" ? "bg-blue-100 text-blue-700" :
                "bg-purple-100 text-purple-700"
              }`}>
                {card.sub}
              </span>
            </div>
            <p className="text-sm text-gray-500 font-medium">{card.label}</p>
            <p className={`text-xl font-extrabold mt-1 ${
              card.color === "emerald" ? "text-emerald-600" :
              card.color === "red" ? "text-red-600" :
              card.color === "blue" ? (s.netBalance >= 0 ? "text-blue-600" : "text-red-600") :
              "text-purple-600"
            }`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/pharmacy/gelirler", label: "Gelir Ekle", icon: "➕💰", color: "bg-emerald-500" },
          { href: "/pharmacy/giderler", label: "Gider Ekle", icon: "➕💸", color: "bg-red-500" },
          { href: "/pharmacy/stok", label: "Stok Güncelle", icon: "📦", color: "bg-blue-500" },
          { href: "/pharmacy/receteler", label: "Reçete Gir", icon: "📋", color: "bg-purple-500" },
        ].map((action) => (
          <Link key={action.href} href={action.href}
            className={`${action.color} text-white rounded-xl p-4 flex flex-col items-center gap-2 hover:opacity-90 transition-all hover:scale-105 shadow-md`}>
            <span className="text-2xl">{action.icon}</span>
            <span className="text-sm font-bold">{action.label}</span>
          </Link>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Income vs Expense */}
        <div className="glass-panel p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Aylık Gelir / Gider Karşılaştırması</h2>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={s.monthlyData}>
              <defs>
                <linearGradient id="gelirGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="giderGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: unknown) => fmt(Number(value))} />
              <Legend />
              <Area type="monotone" dataKey="gelir" name="Gelir" stroke="#10b981" strokeWidth={2} fill="url(#gelirGrad)" />
              <Area type="monotone" dataKey="gider" name="Gider" stroke="#ef4444" strokeWidth={2} fill="url(#giderGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Expense by Category Pie */}
        <div className="glass-panel p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Gider Dağılımı (Kategoriye Göre)</h2>
          {s.expenseByCategory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-400">
              <span className="text-4xl mb-2">📊</span>
              <p className="text-sm">Henüz gider verisi yok</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={s.expenseByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="total"
                  nameKey="category"
                  label={({ name, percent }) => `${name} %${((percent ?? 0) * 100).toFixed(0)}`}
                  labelLine={false}
                >
                  {s.expenseByCategory.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: unknown) => fmt(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly bar */}
        <div className="lg:col-span-2 glass-panel p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Aylık Net Kar/Zarar</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={s.monthlyData.map((m) => ({ ...m, net: m.gelir - m.gider }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: unknown) => fmt(Number(value))} />
              <Bar dataKey="net" name="Net" radius={[4, 4, 0, 0]}>
                {s.monthlyData.map((m, i) => (
                  <Cell key={i} fill={(m.gelir - m.gider) >= 0 ? "#10b981" : "#ef4444"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Low stock alert */}
        <div className="glass-panel p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">⚠️ Kritik Stok</h2>
          {s.lowStockItems.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <span className="text-3xl">✅</span>
              <p className="text-sm mt-2">Tüm stoklar yeterli</p>
            </div>
          ) : (
            <div className="space-y-3">
              {s.lowStockItems.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                    <p className="text-xs text-gray-400">Min: {item.minStock} {item.unit}</p>
                  </div>
                  <span className={`text-sm font-bold px-2 py-1 rounded-full ${
                    item.quantity === 0 ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                  }`}>
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
          <Link href="/pharmacy/stok" className="mt-4 block text-center text-sm text-emerald-600 font-semibold hover:underline">
            Tüm Stoğu Görüntüle →
          </Link>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">Son İşlemler</h2>
          <div className="flex gap-2">
            <Link href="/pharmacy/gelirler" className="text-xs text-emerald-600 font-semibold hover:underline">Gelirler →</Link>
            <span className="text-gray-300">|</span>
            <Link href="/pharmacy/giderler" className="text-xs text-red-500 font-semibold hover:underline">Giderler →</Link>
          </div>
        </div>
        {s.recentTransactions.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <span className="text-4xl">📭</span>
            <p className="text-sm mt-2">Henüz işlem yok</p>
            <div className="flex gap-3 justify-center mt-4">
              <Link href="/pharmacy/gelirler" className="text-sm text-emerald-600 font-semibold hover:underline">Gelir ekle</Link>
              <Link href="/pharmacy/giderler" className="text-sm text-red-500 font-semibold hover:underline">Gider ekle</Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-200">
                  <th className="text-left pb-3 font-semibold">Tür</th>
                  <th className="text-left pb-3 font-semibold">Kategori</th>
                  <th className="text-left pb-3 font-semibold">Açıklama</th>
                  <th className="text-right pb-3 font-semibold">Tutar</th>
                  <th className="text-right pb-3 font-semibold">Tarih</th>
                </tr>
              </thead>
              <tbody>
                {s.recentTransactions.map((t: any) => (
                  <tr key={t.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                        t.type === "gelir" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                      }`}>
                        {t.type === "gelir" ? "💰 Gelir" : "💸 Gider"}
                      </span>
                    </td>
                    <td className="py-3 text-sm text-gray-600">{t.category}</td>
                    <td className="py-3 text-sm text-gray-800 font-medium">{t.description}</td>
                    <td className={`py-3 text-sm font-bold text-right ${t.type === "gelir" ? "text-emerald-600" : "text-red-500"}`}>
                      {t.type === "gelir" ? "+" : "-"}{fmt(t.amount)}
                    </td>
                    <td className="py-3 text-xs text-gray-400 text-right">
                      {new Date(t.date).toLocaleDateString("tr-TR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* AI shortcut */}
      <Link href="/pharmacy/ai-destek" className="glass-panel p-6 flex items-center gap-4 hover:border-emerald-400 transition-all cursor-pointer group block">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-2xl shadow-md group-hover:scale-110 transition-transform">
          🤖
        </div>
        <div>
          <h3 className="font-bold text-gray-800">AI Finans Danışmanı</h3>
          <p className="text-sm text-gray-500">Eczanenizin finansal durumu hakkında sorular sorun, tavsiyeler alın</p>
        </div>
        <span className="ml-auto text-gray-400 group-hover:text-emerald-500 transition-colors text-xl">→</span>
      </Link>

    </div>
  );
}
