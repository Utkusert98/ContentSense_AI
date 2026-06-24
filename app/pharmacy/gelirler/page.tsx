"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import FileUploader from "../../../components/pharmacy/FileUploader";
import CurrencyInput from "../../../components/pharmacy/CurrencyInput";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";

type Transaction = {
  id: string; userId: string; type: string; category: string;
  description: string; amount: number; date: string; notes: string;
  isInstallment: number; installmentCount: number; installmentIndex: number; parentId: string;
  createdAt: string; files?: any[];
};

const INCOME_CATEGORIES = [
  "Reçete Geliri", "Serbest Satış", "SGK Ödemesi", "Özel Sigorta",
  "Ek Hizmet", "Kira Geliri", "Diğer Gelir"
];

function fmt(n: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);
}

const COLORS = ["#10b981","#3b82f6","#8b5cf6","#f59e0b","#06b6d4","#f97316","#ec4899"];

export default function GelirlerPage() {
  const [userId, setUserId] = useState("");
  const [isOpeningPharmacy, setIsOpeningPharmacy] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Transaction | null>(null);
  const [showUploader, setShowUploader] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [sortBy, setSortBy] = useState<"date"|"amount">("date");
  const [form, setForm] = useState({
    category: "Reçete Geliri", description: "", amount: "",
    date: new Date().toISOString().split("T")[0], notes: "",
    isInstallment: false, installmentCount: "3",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async (uid: string) => {
    setLoading(true);
    const res = await fetch(`/api/pharmacy/transactions?userId=${encodeURIComponent(uid)}&type=gelir`);
    const data = await res.json();
    setTransactions(data.transactions || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const uid = localStorage.getItem("pharmacyUserId") || localStorage.getItem("userEmail") || "demo@eczane.com";
    const opening = localStorage.getItem("isOpeningPharmacy") === "1";
    setUserId(uid);
    setIsOpeningPharmacy(opening);
    load(uid);
  }, [load]);

  const openEdit = (t: Transaction) => {
    setEditItem(t);
    setForm({ category: t.category, description: t.description, amount: String(t.amount), date: t.date, notes: t.notes, isInstallment: false, installmentCount: "3" });
    setShowForm(true);
  };

  const resetForm = () => {
    setForm({ category: "Reçete Geliri", description: "", amount: "", date: new Date().toISOString().split("T")[0], notes: "", isInstallment: false, installmentCount: "3" });
    setEditItem(null); setErr("");
  };

  const handleSubmit = async () => {
    if (!form.description || !form.amount || !form.date) { setErr("Lütfen zorunlu alanları doldurun"); return; }
    setSaving(true); setErr("");
    try {
      const url = editItem ? `/api/pharmacy/transactions/${editItem.id}` : "/api/pharmacy/transactions";
      const method = editItem ? "PUT" : "POST";
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId, type: "gelir",
          category: form.category, description: form.description,
          amount: parseFloat(form.amount.replace(",", ".")),
          date: form.date, notes: form.notes,
          isInstallment: form.isInstallment && !editItem,
          installmentCount: parseInt(form.installmentCount),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load(userId);
      setShowForm(false); resetForm();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu gelir kaydı silinecek. Emin misiniz?")) return;
    await fetch(`/api/pharmacy/transactions/${id}`, { method: "DELETE" });
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const filtered = transactions
    .filter((t) => !search || t.description.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase()))
    .filter((t) => !catFilter || t.category === catFilter)
    .sort((a, b) => sortBy === "date" ? new Date(b.date).getTime() - new Date(a.date).getTime() : b.amount - a.amount);

  const total = filtered.reduce((s, t) => s + t.amount, 0);

  const catData = INCOME_CATEGORIES
    .map((cat) => ({ name: cat, total: transactions.filter((t) => t.category === cat).reduce((s, t) => s + t.amount, 0) }))
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total);

  const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">💰 Gelirler</h1>
          <p className="text-gray-500 mt-1">Toplam: <span className="font-bold text-emerald-600">{fmt(total)}</span> ({filtered.length} kayıt)</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-emerald-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-600 transition-colors shadow-md flex items-center gap-2">
          <span>+</span> Gelir Ekle
        </button>
      </div>

      {catData.length > 0 && (
        <div className="glass-panel p-6">
          <h2 className="text-base font-bold text-gray-700 mb-4">Kategoriye Göre Gelir</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={catData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
              <Tooltip formatter={(v: unknown) => fmt(Number(v))} />
              <Bar dataKey="total" name="Gelir" radius={[0,4,4,0]}>
                {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ara..."
          className="flex-1 min-w-40 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-white/70" />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-emerald-300">
          <option value="">Tüm Kategoriler</option>
          {INCOME_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-emerald-300">
          <option value="date">Tarihe Göre</option>
          <option value="amount">Tutara Göre</option>
        </select>
      </div>

      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <span className="text-5xl">💰</span>
            <p className="mt-3 font-medium">Henüz gelir kaydı yok</p>
            <button onClick={() => { resetForm(); setShowForm(true); }} className="mt-4 text-emerald-600 font-semibold hover:underline text-sm">İlk geliri ekle →</button>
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
                        <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">{t.category}</span>
                        {t.isInstallment ? <span className="ml-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{t.installmentIndex}/{t.installmentCount}. Taksit</span> : null}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-800">{t.description}</p>
                        {t.notes && <p className="text-xs text-gray-400 mt-0.5">{t.notes}</p>}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-600">{fmt(t.amount)}</td>
                      <td className="px-6 py-4 text-center text-sm text-gray-500">{new Date(t.date).toLocaleDateString("tr-TR")}</td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => setShowUploader(showUploader === t.id ? null : t.id)}
                          className="text-xs text-blue-500 hover:underline font-medium mx-auto flex items-center gap-1">
                          📎 {t.files?.length || 0}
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

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{editItem ? "Gelir Düzenle" : "Yeni Gelir"}</h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="text-gray-400 hover:text-gray-700 text-2xl">&times;</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Kategori *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                  {INCOME_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Açıklama *</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Gelir açıklaması..." className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tutar (TL) *</label>
                  <CurrencyInput value={form.amount} onChange={(v) => setForm({ ...form, amount: v })}
                    className={inputCls + " pr-8"} placeholder="0,00" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tarih *</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Notlar</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2} placeholder="İsteğe bağlı not..." className={inputCls + " resize-none"} />
              </div>

              {/* Taksit seçeneği - sadece açılış eczanelerinde */}
              {isOpeningPharmacy && !editItem && (
                <div
                  onClick={() => setForm({ ...form, isInstallment: !form.isInstallment })}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${form.isInstallment ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300"}`}
                >
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${form.isInstallment ? "border-blue-500 bg-blue-500" : "border-gray-300"}`}>
                    {form.isInstallment && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-gray-800">Taksitli Ödeme Planı</p>
                    <p className="text-xs text-gray-500">Açılış eczanesi taksit seçeneği — toplam tutar aylara bölünür</p>
                    {form.isInstallment && (
                      <div className="mt-3 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                        <label className="text-xs font-semibold text-gray-600">Taksit Sayısı:</label>
                        <div className="flex gap-2">
                          {["3","4","5","6"].map((n) => (
                            <button key={n} onClick={() => setForm({ ...form, installmentCount: n })}
                              className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${form.installmentCount === n ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                              {n}
                            </button>
                          ))}
                        </div>
                        <span className="text-xs text-gray-500">ay</span>
                      </div>
                    )}
                    {form.isInstallment && form.amount && (
                      <p className="text-xs text-blue-600 mt-2 font-medium">
                        Aylık: {fmt(parseFloat(form.amount.replace(",",".") || "0") / parseInt(form.installmentCount))} × {form.installmentCount} ay
                      </p>
                    )}
                  </div>
                </div>
              )}

              {editItem && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Dosya Ekle</label>
                  <FileUploader userId={userId} transactionId={editItem.id} onUpload={() => load(userId)} />
                </div>
              )}
            </div>

            {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowForm(false); resetForm(); }}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">İptal</button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 bg-emerald-500 text-white rounded-xl py-2.5 text-sm font-bold hover:bg-emerald-600 disabled:opacity-50">
                {saving ? "Kaydediliyor..." : form.isInstallment ? `${form.installmentCount} Taksit Oluştur` : editItem ? "Güncelle" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
