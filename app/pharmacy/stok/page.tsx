"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "../../../components/pharmacy/CurrencyInput";

type StockItem = {
  id: string; userId: string; name: string; barcode: string; category: string;
  quantity: number; unit: string; buyPrice: number; sellPrice: number;
  minStock: number; expiryDate: string; notes: string; createdAt: string;
};

const STOCK_CATEGORIES = [
  "Antibiyotik", "Ağrı Kesici", "Vitamin/Takviye", "Antidepresan", "Kardiyoloji",
  "Diyabet", "Göz Damlası", "Dermatoloji", "Solunum", "Sindirim",
  "Bebek/Çocuk", "Kozmetik", "Tıbbi Malzeme", "Genel"
];

const UNITS = ["kutu", "şişe", "ampul", "tüp", "blister", "tablet", "kapsül", "saşe", "flakon", "adet"];

function fmt(n: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);
}

export default function StokPage() {
  const [userId, setUserId] = useState("");
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<StockItem | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [showLowStock, setShowLowStock] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    name: "", barcode: "", category: "Genel", quantity: "0", unit: "kutu",
    buyPrice: "", sellPrice: "", minStock: "5", expiryDate: "", notes: ""
  });

  const load = useCallback(async (uid: string) => {
    setLoading(true);
    const res = await fetch(`/api/pharmacy/stock?userId=${encodeURIComponent(uid)}`);
    const data = await res.json();
    setItems(data.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const email = localStorage.getItem("pharmacyUserId") || localStorage.getItem("userEmail") || "demo@eczane.com";
    setUserId(email);
    load(email);
  }, [load]);

  const openEdit = (item: StockItem) => {
    setEditItem(item);
    setForm({
      name: item.name, barcode: item.barcode, category: item.category,
      quantity: String(item.quantity), unit: item.unit,
      buyPrice: String(item.buyPrice), sellPrice: String(item.sellPrice),
      minStock: String(item.minStock), expiryDate: item.expiryDate, notes: item.notes
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setForm({ name: "", barcode: "", category: "Genel", quantity: "0", unit: "kutu", buyPrice: "", sellPrice: "", minStock: "5", expiryDate: "", notes: "" });
    setEditItem(null); setErr("");
  };

  const handleSubmit = async () => {
    if (!form.name) { setErr("İlaç adı zorunludur"); return; }
    setSaving(true); setErr("");
    try {
      const url = editItem ? `/api/pharmacy/stock/${editItem.id}` : "/api/pharmacy/stock";
      const method = editItem ? "PUT" : "POST";
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...form, quantity: parseInt(form.quantity) || 0, buyPrice: parseFloat(form.buyPrice) || 0, sellPrice: parseFloat(form.sellPrice) || 0, minStock: parseInt(form.minStock) || 5 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load(userId);
      setShowForm(false); resetForm();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu stok kalemi silinecek. Emin misiniz?")) return;
    await fetch(`/api/pharmacy/stock/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const adjustQty = async (item: StockItem, delta: number) => {
    const newQty = Math.max(0, item.quantity + delta);
    const res = await fetch(`/api/pharmacy/stock/${item.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: newQty })
    });
    if (res.ok) {
      setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, quantity: newQty } : i));
    }
  };

  const filtered = items
    .filter((i) => !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.barcode.includes(search))
    .filter((i) => !catFilter || i.category === catFilter)
    .filter((i) => !showLowStock || i.quantity <= i.minStock)
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));

  const totalValue = items.reduce((s, i) => s + i.quantity * i.sellPrice, 0);
  const lowStockCount = items.filter((i) => i.quantity <= i.minStock).length;
  const outOfStock = items.filter((i) => i.quantity === 0).length;

  const isExpiringSoon = (expiryDate: string) => {
    if (!expiryDate) return false;
    const diff = (new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return diff <= 30 && diff >= 0;
  };
  const isExpired = (expiryDate: string) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">📦 Stok Yönetimi</h1>
          <p className="text-gray-500 mt-1">Toplam {items.length} kalem · Stok Değeri: <span className="font-bold text-blue-600">{fmt(totalValue)}</span></p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-blue-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-blue-600 transition-colors shadow-md flex items-center gap-2">
          <span className="text-lg">+</span> Stok Ekle
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Toplam Kalem", value: items.length, icon: "📦", color: "blue" },
          { label: "Kritik Stok", value: lowStockCount, icon: "⚠️", color: "orange" },
          { label: "Tükenen", value: outOfStock, icon: "🚫", color: "red" },
          { label: "Stok Değeri", value: fmt(totalValue), icon: "💎", color: "purple" },
        ].map((s) => (
          <div key={s.label} className="glass-panel p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">{s.icon}</span>
            </div>
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-lg font-extrabold mt-0.5 ${s.color === "blue" ? "text-blue-600" : s.color === "orange" ? "text-orange-500" : s.color === "red" ? "text-red-600" : "text-purple-600"}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="İlaç adı veya barkod ara..."
          className="flex-1 min-w-40 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white/70" />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-blue-300">
          <option value="">Tüm Kategoriler</option>
          {STOCK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button onClick={() => setShowLowStock(!showLowStock)}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${showLowStock ? "bg-orange-500 text-white" : "border border-gray-200 bg-white/70 text-gray-600 hover:bg-gray-50"}`}>
          ⚠️ Kritik Stok
        </button>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-blue-500 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <span className="text-5xl">📦</span>
            <p className="mt-3 font-medium">Stok kaydı bulunamadı</p>
            <button onClick={() => { resetForm(); setShowForm(true); }}
              className="mt-4 text-blue-600 font-semibold hover:underline text-sm">İlk ilacı ekle →</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/70">
                <tr className="text-xs text-gray-500">
                  <th className="text-left px-4 py-4 font-semibold">İlaç Adı</th>
                  <th className="text-left px-4 py-4 font-semibold hidden md:table-cell">Kategori</th>
                  <th className="text-center px-4 py-4 font-semibold">Stok</th>
                  <th className="text-right px-4 py-4 font-semibold hidden sm:table-cell">Alış</th>
                  <th className="text-right px-4 py-4 font-semibold hidden sm:table-cell">Satış</th>
                  <th className="text-center px-4 py-4 font-semibold hidden lg:table-cell">SKT</th>
                  <th className="text-center px-4 py-4 font-semibold">Miktar</th>
                  <th className="text-center px-4 py-4 font-semibold">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const low = item.quantity <= item.minStock && item.quantity > 0;
                  const out = item.quantity === 0;
                  const expired = isExpired(item.expiryDate);
                  const expiringSoon = isExpiringSoon(item.expiryDate);
                  return (
                    <tr key={item.id} className={`border-t border-gray-100 hover:bg-white/60 transition-colors ${out ? "bg-red-50/30" : low ? "bg-orange-50/30" : ""}`}>
                      <td className="px-4 py-3">
                        <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                        {item.barcode && <p className="text-xs text-gray-400">{item.barcode}</p>}
                        {item.notes && <p className="text-xs text-gray-400 italic">{item.notes}</p>}
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">{item.category}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-sm font-bold px-2 py-1 rounded-full ${out ? "bg-red-100 text-red-700" : low ? "bg-orange-100 text-orange-700" : "bg-emerald-100 text-emerald-700"}`}>
                          {item.quantity} {item.unit}
                        </span>
                        {out && <p className="text-xs text-red-500 mt-0.5">Tükendi!</p>}
                        {low && !out && <p className="text-xs text-orange-500 mt-0.5">Kritik!</p>}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-600 hidden sm:table-cell">{fmt(item.buyPrice)}</td>
                      <td className="px-4 py-3 text-right text-sm font-medium text-gray-800 hidden sm:table-cell">{fmt(item.sellPrice)}</td>
                      <td className="px-4 py-3 text-center text-xs hidden lg:table-cell">
                        {item.expiryDate ? (
                          <span className={`px-2 py-1 rounded-full font-medium ${expired ? "bg-red-100 text-red-700" : expiringSoon ? "bg-yellow-100 text-yellow-700" : "text-gray-500"}`}>
                            {expired ? "⚠️ Süresi Geçmiş" : expiringSoon ? "⏰ Yakında" : new Date(item.expiryDate).toLocaleDateString("tr-TR")}
                          </span>
                        ) : <span className="text-gray-300">-</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => adjustQty(item, -1)}
                            className="w-7 h-7 rounded-full bg-red-100 text-red-600 font-bold hover:bg-red-200 transition-colors text-sm flex items-center justify-center">-</button>
                          <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                          <button onClick={() => adjustQty(item, 1)}
                            className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-600 font-bold hover:bg-emerald-200 transition-colors text-sm flex items-center justify-center">+</button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => openEdit(item)} className="text-xs text-blue-600 hover:underline font-medium">Düzenle</button>
                          <button onClick={() => handleDelete(item.id)} className="text-xs text-red-500 hover:underline font-medium">Sil</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{editItem ? "Stok Düzenle" : "Yeni İlaç/Stok"}</h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">İlaç / Ürün Adı *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Örn: Augmentin 1000mg"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Barkod</label>
                <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  placeholder="Opsiyonel"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Kategori</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {STOCK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Stok Miktarı</label>
                <input type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Birim</label>
                <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Alış Fiyatı (TL)</label>
                <CurrencyInput
                  value={form.buyPrice}
                  onChange={(raw) => setForm({ ...form, buyPrice: raw })}
                  placeholder="0"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300 pr-8"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Satış Fiyatı (TL)</label>
                <CurrencyInput
                  value={form.sellPrice}
                  onChange={(raw) => setForm({ ...form, sellPrice: raw })}
                  placeholder="0"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300 pr-8"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Min. Stok Uyarısı</label>
                <input type="number" min="0" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Son Kullanma Tarihi</label>
                <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Notlar</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2} placeholder="İsteğe bağlı not..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none" />
              </div>
            </div>
            {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowForm(false); resetForm(); }}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                İptal
              </button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 bg-blue-500 text-white rounded-xl py-2.5 text-sm font-bold hover:bg-blue-600 transition-colors disabled:opacity-50">
                {saving ? "Kaydediliyor..." : editItem ? "Güncelle" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
