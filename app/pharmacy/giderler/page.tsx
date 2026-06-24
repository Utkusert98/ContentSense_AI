"use client";

import { useState, useEffect, useCallback } from "react";
import { Fragment } from "react";
import FileUploader from "../../../components/pharmacy/FileUploader";
import CurrencyInput from "../../../components/pharmacy/CurrencyInput";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from "recharts";

type Transaction = {
  id: string; userId: string; type: string; category: string;
  description: string; amount: number; date: string; notes: string;
  createdAt: string; files?: any[];
};

const EXPENSE_CATEGORIES = [
  "İlaç Alımı", "Kira", "Elektrik/Su/Doğalgaz", "Personel Maaşı",
  "SGK Primi", "Vergi", "Fatura Ödemesi", "Bakım/Onarım",
  "Kırtasiye", "Temizlik", "Araç Gideri", "Diğer Gider"
];

function fmt(n: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);
}

const COLORS = ["#ef4444", "#f97316", "#f59e0b", "#8b5cf6", "#3b82f6", "#06b6d4", "#10b981", "#ec4899", "#6366f1", "#84cc16", "#14b8a6", "#a855f7"];

export default function GiderlerPage() {
  const [userId, setUserId] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Transaction | null>(null);
  const [showUploader, setShowUploader] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "amount">("date");
  const [form, setForm] = useState({
    category: "İlaç Alımı", description: "", amount: "", date: new Date().toISOString().split("T")[0], notes: ""
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async (uid: string) => {
    setLoading(true);
    const res = await fetch(`/api/pharmacy/transactions?userId=${encodeURIComponent(uid)}&type=gider`);
    const data = await res.json();
    setTransactions(data.transactions || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const email = localStorage.getItem("pharmacyUserId") || localStorage.getItem("userEmail") || "demo@eczane.com";
    setUserId(email);
    load(email);
  }, [load]);

  const openEdit = (t: Transaction) => {
    setEditItem(t);
    setForm({ category: t.category, description: t.description, amount: String(t.amount), date: t.date, notes: t.notes });
    setShowForm(true);
  };

  const resetForm = () => {
    setForm({ category: "İlaç Alımı", description: "", amount: "", date: new Date().toISOString().split("T")[0], notes: "" });
    setEditItem(null);
    setErr("");
  };

  const handleSubmit = async () => {
    if (!form.description || !form.amount || !form.date) { setErr("Lütfen zorunlu alanları doldurun"); return; }
    setSaving(true); setErr("");
    try {
      const url = editItem ? `/api/pharmacy/transactions/${editItem.id}` : "/api/pharmacy/transactions";
      const method = editItem ? "PUT" : "POST";
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, type: "gider", ...form, amount: parseFloat(form.amount) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load(userId);
      setShowForm(false);
      resetForm();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu gider kaydı silinecek. Emin misiniz?")) return;
    await fetch(`/api/pharmacy/transactions/${id}`, { method: "DELETE" });
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const filtered = transactions
    .filter((t) => (!search || t.description.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase())))
    .filter((t) => !catFilter || t.category === catFilter)
    .sort((a, b) => sortBy === "date" ? new Date(b.date).getTime() - new Date(a.date).getTime() : b.amount - a.amount);

  const total = filtered.reduce((s, t) => s + t.amount, 0);

  const catData = EXPENSE_CATEGORIES
    .map((cat) => ({ name: cat, total: transactions.filter((t) => t.category === cat).reduce((s, t) => s + t.amount, 0) }))
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">💸 Giderler</h1>
          <p className="text-gray-500 mt-1">Toplam: <span className="font-bold text-red-600">{fmt(total)}</span> ({filtered.length} kayıt)</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-red-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-red-600 transition-colors shadow-md flex items-center gap-2">
          <span className="text-lg">+</span> Gider Ekle
        </button>
      </div>

      {/* Charts */}
      {catData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel p-6">
            <h2 className="text-base font-bold text-gray-700 mb-4">Kategoriye Göre Gider</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={catData.slice(0, 6)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={100} />
                <Tooltip formatter={(v: unknown) => fmt(Number(v))} />
                <Bar dataKey="total" name="Gider" radius={[0, 4, 4, 0]}>
                  {catData.slice(0, 6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-panel p-6">
            <h2 className="text-base font-bold text-gray-700 mb-4">Gider Dağılımı (%)</h2>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={catData} dataKey="total" nameKey="name" cx="50%" cy="50%"
                  outerRadius={70} label={({ percent }: { percent?: number }) => `${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                  {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: unknown) => fmt(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ara..."
          className="flex-1 min-w-40 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 bg-white/70" />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-red-300">
          <option value="">Tüm Kategoriler</option>
          {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-red-300">
          <option value="date">Tarihe Göre</option>
          <option value="amount">Tutara Göre</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-red-500 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <span className="text-5xl">💸</span>
            <p className="mt-3 font-medium">Henüz gider kaydı yok</p>
            <button onClick={() => { resetForm(); setShowForm(true); }}
              className="mt-4 text-red-500 font-semibold hover:underline text-sm">İlk gideri ekle →</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/70">
                <tr className="text-xs text-gray-500">
                  <th className="text-left px-6 py-4 font-semibold">Kategori</th>
                  <th className="text-left px-6 py-4 font-semibold">Açıklama</th>
                  <th className="text-right px-6 py-4 font-semibold">Tutar</th>
                  <th className="text-center px-6 py-4 font-semibold">Tarih</th>
                  <th className="text-center px-6 py-4 font-semibold">Dosyalar</th>
                  <th className="text-center px-6 py-4 font-semibold">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <Fragment key={t.id}>
                    <tr className="border-t border-gray-100 hover:bg-white/60 transition-colors">
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold bg-red-100 text-red-700 px-2 py-1 rounded-full">{t.category}</span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-800">{t.description}</p>
                        {t.notes && <p className="text-xs text-gray-400 mt-0.5">{t.notes}</p>}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-red-500">{fmt(t.amount)}</td>
                      <td className="px-6 py-4 text-center text-sm text-gray-500">
                        {new Date(t.date).toLocaleDateString("tr-TR")}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => setShowUploader(showUploader === t.id ? null : t.id)}
                          className="text-xs text-blue-500 hover:underline font-medium flex items-center gap-1 mx-auto">
                          📎 {t.files?.length || 0} Dosya
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => openEdit(t)} className="text-xs text-blue-600 hover:underline font-medium">Düzenle</button>
                          <button onClick={() => handleDelete(t.id)} className="text-xs text-red-500 hover:underline font-medium">Sil</button>
                        </div>
                      </td>
                    </tr>
                    {showUploader === t.id && (
                      <tr>
                        <td colSpan={6} className="px-6 pb-4 bg-gray-50/50">
                          <FileUploader userId={userId} transactionId={t.id} onUpload={() => load(userId)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{editItem ? "Gider Düzenle" : "Yeni Gider"}</h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Kategori *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-300">
                  {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Açıklama *</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Gider açıklaması..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-300" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tutar (TL) *</label>
                  <CurrencyInput
                    value={form.amount}
                    onChange={(raw) => setForm({ ...form, amount: raw })}
                    placeholder="0"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-300 pr-8"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tarih *</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-300" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Notlar</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2} placeholder="İsteğe bağlı not..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-300 resize-none" />
              </div>
              {editItem && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Dosya Ekle (Fatura vb.)</label>
                  <FileUploader userId={userId} transactionId={editItem.id} onUpload={() => load(userId)} />
                </div>
              )}
            </div>
            {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowForm(false); resetForm(); }}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                İptal
              </button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 bg-red-500 text-white rounded-xl py-2.5 text-sm font-bold hover:bg-red-600 transition-colors disabled:opacity-50">
                {saving ? "Kaydediliyor..." : editItem ? "Güncelle" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
