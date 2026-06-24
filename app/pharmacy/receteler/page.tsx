"use client";

import { useState, useEffect, useCallback } from "react";
import { Fragment } from "react";
import CurrencyInput from "../../../components/pharmacy/CurrencyInput";

type PrescItem = { name: string; quantity: number; price: number };

type Prescription = {
  id: string; userId: string; patientName: string; tcNo: string; doctorName: string;
  prescDate: string; items: string; totalAmount: number; sgkAmount: number;
  patientPays: number; status: string; notes: string; createdAt: string;
  prescriptionGroup?: string; invoiceDate?: string; dueDate?: string;
};

const SGK_GROUPS = [
  "A Grubu",
  "B Grubu",
  "C Grubu",
  "Mor Reçeteli",
  "Turuncu Reçeteli",
  "Diyaliz Solüsyonları",
  "Enzim (Talasemi)",
  "İkatibant Etken Maddeli",
  "Majistral Formül",
];

function fmt(n: number) {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);
}

function calcDueDate(invoiceDate: string): string {
  if (!invoiceDate) return "";
  const d = new Date(invoiceDate);
  d.setMonth(d.getMonth() + 3);
  return d.toISOString().split("T")[0];
}

function dueDateStatus(dueDate?: string): "overdue" | "soon" | "ok" | "none" {
  if (!dueDate) return "none";
  const diff = (new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (diff < 0) return "overdue";
  if (diff <= 30) return "soon";
  return "ok";
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  "beklemede": { label: "Beklemede", color: "bg-yellow-100 text-yellow-700" },
  "tamamlandı": { label: "Tamamlandı", color: "bg-emerald-100 text-emerald-700" },
  "iptal": { label: "İptal", color: "bg-red-100 text-red-700" },
};

const emptyForm = {
  patientName: "", tcNo: "", doctorName: "",
  prescDate: new Date().toISOString().split("T")[0],
  prescriptionGroup: "A Grubu",
  invoiceDate: "",
  sgkAmount: "", patientPays: "", status: "beklemede", notes: ""
};

export default function RecetelerPage() {
  const [userId, setUserId] = useState("");
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Prescription | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [prescItems, setPrescItems] = useState<PrescItem[]>([{ name: "", quantity: 1, price: 0 }]);

  const load = useCallback(async (uid: string) => {
    setLoading(true);
    const res = await fetch(`/api/pharmacy/prescriptions?userId=${encodeURIComponent(uid)}`);
    const data = await res.json();
    setPrescriptions(data.prescriptions || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const uid = localStorage.getItem("pharmacyUserId") || localStorage.getItem("userEmail") || "demo@eczane.com";
    setUserId(uid);
    load(uid);
  }, [load]);

  const totalAmount = prescItems.reduce((s, i) => s + i.quantity * i.price, 0);
  const sgkA = parseFloat(form.sgkAmount) || 0;

  const derivedDueDate = calcDueDate(form.invoiceDate);

  const openEdit = (p: Prescription) => {
    setEditItem(p);
    const items = JSON.parse(p.items || "[]");
    setPrescItems(items.length > 0 ? items : [{ name: "", quantity: 1, price: 0 }]);
    setForm({
      patientName: p.patientName, tcNo: p.tcNo, doctorName: p.doctorName,
      prescDate: p.prescDate,
      prescriptionGroup: p.prescriptionGroup || "A Grubu",
      invoiceDate: p.invoiceDate || "",
      sgkAmount: String(p.sgkAmount), patientPays: String(p.patientPays),
      status: p.status, notes: p.notes
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setPrescItems([{ name: "", quantity: 1, price: 0 }]);
    setEditItem(null); setErr("");
  };

  const handleSubmit = async () => {
    if (!form.patientName || !form.prescDate) { setErr("Hasta adı ve tarih zorunludur"); return; }
    setSaving(true); setErr("");
    try {
      const url = editItem ? `/api/pharmacy/prescriptions/${editItem.id}` : "/api/pharmacy/prescriptions";
      const method = editItem ? "PUT" : "POST";
      const total = prescItems.reduce((s, i) => s + i.quantity * i.price, 0);
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId, ...form,
          items: JSON.stringify(prescItems.filter((i) => i.name)),
          totalAmount: total,
          sgkAmount: parseFloat(form.sgkAmount) || 0,
          patientPays: parseFloat(form.patientPays) || (total - (parseFloat(form.sgkAmount) || 0)),
          dueDate: derivedDueDate || undefined,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load(userId);
      setShowForm(false); resetForm();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu reçete silinecek. Emin misiniz?")) return;
    await fetch(`/api/pharmacy/prescriptions/${id}`, { method: "DELETE" });
    setPrescriptions((prev) => prev.filter((p) => p.id !== id));
  };

  const updateStatus = async (p: Prescription, status: string) => {
    const res = await fetch(`/api/pharmacy/prescriptions/${p.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if (res.ok) setPrescriptions((prev) => prev.map((x) => x.id === p.id ? { ...x, status } : x));
  };

  const filtered = prescriptions
    .filter((p) => !search || p.patientName.toLowerCase().includes(search.toLowerCase()) || p.tcNo.includes(search))
    .filter((p) => !statusFilter || p.status === statusFilter)
    .filter((p) => !groupFilter || p.prescriptionGroup === groupFilter);

  const totals = {
    total: filtered.reduce((s, p) => s + p.totalAmount, 0),
    sgk: filtered.reduce((s, p) => s + p.sgkAmount, 0),
    patient: filtered.reduce((s, p) => s + p.patientPays, 0),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">📋 Reçeteler</h1>
          <p className="text-gray-500 mt-1">{filtered.length} reçete · Toplam: <span className="font-bold text-gray-800">{fmt(totals.total)}</span></p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-purple-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-purple-600 transition-colors shadow-md flex items-center gap-2">
          <span className="text-lg">+</span> Reçete Gir
        </button>
      </div>

      {/* Totals row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Toplam Reçete Tutarı", value: totals.total, color: "gray" },
          { label: "SGK Ödemesi", value: totals.sgk, color: "blue" },
          { label: "Hasta Ödemesi", value: totals.patient, color: "emerald" },
        ].map((s) => (
          <div key={s.label} className="glass-panel p-4 text-center">
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-lg font-extrabold mt-1 ${s.color === "blue" ? "text-blue-600" : s.color === "emerald" ? "text-emerald-600" : "text-gray-800"}`}>
              {fmt(s.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Hasta adı veya TC ara..."
          className="flex-1 min-w-40 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 bg-white/70" />
        <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-purple-300">
          <option value="">Tüm Gruplar</option>
          {SGK_GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm bg-white/70 focus:outline-none focus:ring-2 focus:ring-purple-300">
          <option value="">Tüm Durumlar</option>
          <option value="beklemede">Beklemede</option>
          <option value="tamamlandı">Tamamlandı</option>
          <option value="iptal">İptal</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-purple-500 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <span className="text-5xl">📋</span>
            <p className="mt-3 font-medium">Henüz reçete kaydı yok</p>
            <button onClick={() => { resetForm(); setShowForm(true); }}
              className="mt-4 text-purple-600 font-semibold hover:underline text-sm">İlk reçeteyi gir →</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/70">
                <tr className="text-xs text-gray-500">
                  <th className="text-left px-4 py-4 font-semibold">Hasta</th>
                  <th className="text-left px-4 py-4 font-semibold hidden md:table-cell">Grup</th>
                  <th className="text-right px-4 py-4 font-semibold">Toplam</th>
                  <th className="text-right px-4 py-4 font-semibold hidden sm:table-cell">SGK</th>
                  <th className="text-right px-4 py-4 font-semibold hidden sm:table-cell">Hasta Payı</th>
                  <th className="text-center px-4 py-4 font-semibold hidden lg:table-cell">Vade</th>
                  <th className="text-center px-4 py-4 font-semibold">Durum</th>
                  <th className="text-center px-4 py-4 font-semibold">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const st = STATUS_LABELS[p.status] || STATUS_LABELS["beklemede"];
                  const ds = dueDateStatus(p.dueDate);
                  return (
                    <Fragment key={p.id}>
                      <tr className="border-t border-gray-100 hover:bg-white/60 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-gray-800">{p.patientName}</p>
                          {p.tcNo && <p className="text-xs text-gray-400">TC: {p.tcNo}</p>}
                          {p.doctorName && <p className="text-xs text-gray-400">{p.doctorName}</p>}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          {p.prescriptionGroup && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-medium whitespace-nowrap">
                              {p.prescriptionGroup}
                            </span>
                          )}
                          <p className="text-xs text-gray-400 mt-1">{new Date(p.prescDate).toLocaleDateString("tr-TR")}</p>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-gray-800">{fmt(p.totalAmount)}</td>
                        <td className="px-4 py-3 text-right text-sm text-blue-600 hidden sm:table-cell">{fmt(p.sgkAmount)}</td>
                        <td className="px-4 py-3 text-right text-sm text-emerald-600 hidden sm:table-cell">{fmt(p.patientPays)}</td>
                        <td className="px-4 py-3 text-center hidden lg:table-cell">
                          {p.dueDate ? (
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                              ds === "overdue" ? "bg-red-100 text-red-700" :
                              ds === "soon" ? "bg-yellow-100 text-yellow-700" :
                              "bg-gray-100 text-gray-600"
                            }`}>
                              {ds === "overdue" ? "⚠️ " : ds === "soon" ? "⏰ " : ""}
                              {new Date(p.dueDate).toLocaleDateString("tr-TR")}
                            </span>
                          ) : <span className="text-gray-300 text-xs">-</span>}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <select value={p.status}
                            onChange={(e) => updateStatus(p, e.target.value)}
                            className={`text-xs font-bold px-2 py-1 rounded-full border-0 cursor-pointer ${st.color}`}>
                            <option value="beklemede">Beklemede</option>
                            <option value="tamamlandı">Tamamlandı</option>
                            <option value="iptal">İptal</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2 justify-center">
                            <button onClick={() => openEdit(p)} className="text-xs text-blue-600 hover:underline font-medium">Düzenle</button>
                            <button onClick={() => handleDelete(p.id)} className="text-xs text-red-500 hover:underline font-medium">Sil</button>
                          </div>
                        </td>
                      </tr>
                    </Fragment>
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
              <h2 className="text-xl font-bold text-gray-900">{editItem ? "Reçete Düzenle" : "Yeni Reçete"}</h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>
            </div>

            {/* Patient info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Hasta Adı *</label>
                <input value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                  placeholder="Ad Soyad"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">TC Kimlik No</label>
                <input value={form.tcNo} onChange={(e) => setForm({ ...form, tcNo: e.target.value })}
                  placeholder="11 hane"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Doktor Adı</label>
                <input value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                  placeholder="Dr. Ad Soyad"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Reçete Tarihi *</label>
                <input type="date" value={form.prescDate} onChange={(e) => setForm({ ...form, prescDate: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
              </div>
            </div>

            {/* SGK Group */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">SGK Reçete Grubu</label>
              <select value={form.prescriptionGroup} onChange={(e) => setForm({ ...form, prescriptionGroup: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300">
                {SGK_GROUPS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>

            {/* Invoice dates */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Fatura Tarihi</label>
                <input type="date" value={form.invoiceDate} onChange={(e) => setForm({ ...form, invoiceDate: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Vade Tarihi (oto. +3 ay)</label>
                <div className={`w-full border rounded-xl px-4 py-2.5 text-sm ${derivedDueDate ? "border-purple-200 bg-purple-50 text-purple-700 font-semibold" : "border-gray-100 bg-gray-50 text-gray-400"}`}>
                  {derivedDueDate ? new Date(derivedDueDate).toLocaleDateString("tr-TR") : "Fatura tarihi girilmedi"}
                </div>
              </div>
            </div>

            {/* Prescription items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-gray-600">İlaç Listesi</label>
                <button onClick={() => setPrescItems([...prescItems, { name: "", quantity: 1, price: 0 }])}
                  className="text-xs text-purple-600 font-semibold hover:underline">+ İlaç Ekle</button>
              </div>
              <div className="space-y-2">
                {prescItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input value={item.name}
                      onChange={(e) => { const n = [...prescItems]; n[idx] = { ...n[idx], name: e.target.value }; setPrescItems(n); }}
                      placeholder="İlaç adı"
                      className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
                    <input type="number" min="1" value={item.quantity}
                      onChange={(e) => { const n = [...prescItems]; n[idx] = { ...n[idx], quantity: parseInt(e.target.value) || 1 }; setPrescItems(n); }}
                      className="w-16 border border-gray-200 rounded-lg px-2 py-2 text-sm bg-white focus:outline-none text-center"
                      placeholder="Adet" />
                    <input type="number" step="0.01" min="0" value={item.price}
                      onChange={(e) => { const n = [...prescItems]; n[idx] = { ...n[idx], price: parseFloat(e.target.value) || 0 }; setPrescItems(n); }}
                      className="w-24 border border-gray-200 rounded-lg px-2 py-2 text-sm bg-white focus:outline-none"
                      placeholder="Fiyat" />
                    {prescItems.length > 1 && (
                      <button onClick={() => setPrescItems(prescItems.filter((_, i) => i !== idx))}
                        className="text-red-400 hover:text-red-600 text-lg leading-none">&times;</button>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-2 text-right text-sm font-bold text-gray-700">
                Toplam: {fmt(totalAmount)}
              </div>
            </div>

            {/* Payment split */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">SGK Ödemesi (TL)</label>
                <CurrencyInput
                  value={form.sgkAmount}
                  onChange={(raw) => setForm({ ...form, sgkAmount: raw })}
                  placeholder="0"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 pr-8"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Hasta Payı (TL)</label>
                <CurrencyInput
                  value={form.patientPays}
                  onChange={(raw) => setForm({ ...form, patientPays: raw })}
                  placeholder={String(Math.max(0, totalAmount - sgkA).toFixed(2))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 pr-8"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Durum</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300">
                  <option value="beklemede">Beklemede</option>
                  <option value="tamamlandı">Tamamlandı</option>
                  <option value="iptal">İptal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Notlar</label>
                <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Opsiyonel not"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
              </div>
            </div>

            {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowForm(false); resetForm(); }}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">
                İptal
              </button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 bg-purple-500 text-white rounded-xl py-2.5 text-sm font-bold hover:bg-purple-600 disabled:opacity-50">
                {saving ? "Kaydediliyor..." : editItem ? "Güncelle" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
