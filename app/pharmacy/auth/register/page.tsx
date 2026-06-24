"use client";

import { useState } from "react";
import Link from "next/link";

export default function PharmacyRegisterPage() {
  const [form, setForm] = useState({
    pharmacyName: "", pharmacistName: "", email: "", password: "", confirmPassword: "", isOpeningPharmacy: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { setError("Şifreler eşleşmiyor"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/pharmacy/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pharmacyName: form.pharmacyName,
          pharmacistName: form.pharmacistName,
          email: form.email,
          password: form.password,
          isOpeningPharmacy: form.isOpeningPharmacy,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // Auto-login after register
      localStorage.setItem("pharmacyUserId", data.user.id);
      localStorage.setItem("pharmacyUserEmail", data.user.email);
      localStorage.setItem("pharmacyName", data.user.pharmacyName);
      localStorage.setItem("pharmacistName", data.user.pharmacistName);
      localStorage.setItem("isOpeningPharmacy", String(data.user.isOpeningPharmacy));
      window.location.href = "/pharmacy";
    } catch (e: any) {
      setError(e.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="glass-panel w-full max-w-md p-8 space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-lg">E</div>
          <h1 className="text-2xl font-extrabold text-gray-900">EczaneFinans Kaydı</h1>
          <p className="text-gray-500 text-sm mt-1">Eczanenizi sisteme kaydedin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Eczane Adı *</label>
            <input
              value={form.pharmacyName}
              onChange={(e) => setForm({ ...form, pharmacyName: e.target.value })}
              placeholder="Örn: Güven Eczanesi"
              required
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Eczacı Adı Soyadı *</label>
            <input
              value={form.pharmacistName}
              onChange={(e) => setForm({ ...form, pharmacistName: e.target.value })}
              placeholder="Ad Soyad"
              required
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">E-posta *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="eczane@ornek.com"
              required
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Şifre *</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min. 6 karakter"
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Şifre Tekrar *</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="••••••"
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
              />
            </div>
          </div>

          {/* Açılış Eczanesi seçeneği */}
          <div
            onClick={() => setForm({ ...form, isOpeningPharmacy: !form.isOpeningPharmacy })}
            className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${form.isOpeningPharmacy ? "border-emerald-500 bg-emerald-50" : "border-gray-200 bg-white hover:border-gray-300"}`}
          >
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${form.isOpeningPharmacy ? "border-emerald-500 bg-emerald-500" : "border-gray-300"}`}>
              {form.isOpeningPharmacy && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">Açılış Eczanesi</p>
              <p className="text-xs text-gray-500 mt-0.5">SGK ödemelerini taksit seçeneği ile yapıyorsanız işaretleyin (3 ay ve üstü taksit imkânı)</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-colors disabled:opacity-50 shadow-md"
          >
            {loading ? "Kayıt yapılıyor..." : "Kayıt Ol"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500">
          Zaten hesabınız var mı?{" "}
          <Link href="/pharmacy/auth/login" className="text-emerald-600 font-bold hover:underline">
            Giriş Yap
          </Link>
        </p>
      </div>
    </div>
  );
}
