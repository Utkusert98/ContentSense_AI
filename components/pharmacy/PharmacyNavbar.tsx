"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const navItems = [
  { href: "/pharmacy", label: "Genel Bakış", icon: "📊" },
  { href: "/pharmacy/gelirler", label: "Gelirler", icon: "💰" },
  { href: "/pharmacy/giderler", label: "Giderler", icon: "💸" },
  { href: "/pharmacy/stok", label: "Stok", icon: "📦" },
  { href: "/pharmacy/receteler", label: "Reçeteler", icon: "📋" },
  { href: "/pharmacy/ai-destek", label: "AI Destek", icon: "🤖" },
];

export default function PharmacyNavbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pharmacyName, setPharmacyName] = useState("EczaneFinans");
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const name = localStorage.getItem("pharmacyName");
    if (name) setPharmacyName(name);
  }, []);

  const handleLogout = () => {
    ["pharmacyUserId","pharmacyUserEmail","pharmacyName","pharmacistName","isOpeningPharmacy"].forEach((k) => localStorage.removeItem(k));
    window.location.href = "/pharmacy/auth/login";
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-2xl border-b border-white/50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/pharmacy" className="flex items-center gap-2 font-extrabold text-lg text-gray-900 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white text-sm font-bold">E</div>
          <span className="hidden sm:block truncate max-w-[160px]">{pharmacyName}</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-0.5">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                  active ? "bg-emerald-500 text-white shadow-md" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <span>{item.icon}</span>
                <span className="hidden lg:block">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center hover:bg-emerald-200 transition-colors"
            >
              {pharmacyName.charAt(0).toUpperCase()}
            </button>
            {userMenuOpen && <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />}
            {userMenuOpen && (
              <div className="absolute right-0 top-12 w-52 bg-white/95 backdrop-blur-xl rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-xs text-gray-400">Giriş yapılan eczane</p>
                  <p className="text-sm font-bold text-gray-800 truncate">{pharmacyName}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  🚪 Çıkış Yap
                </button>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            aria-label="Menü"
          >
            <div className="w-5 h-0.5 bg-gray-700 mb-1 transition-all" />
            <div className="w-5 h-0.5 bg-gray-700 mb-1 transition-all" />
            <div className="w-5 h-0.5 bg-gray-700 transition-all" />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white/95 px-4 py-3 flex flex-col gap-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  active ? "bg-emerald-500 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 mt-1"
          >
            🚪 Çıkış Yap
          </button>
        </div>
      )}
    </nav>
  );
}
