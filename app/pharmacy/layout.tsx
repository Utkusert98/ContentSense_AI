"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import PharmacyNavbar from "../../components/pharmacy/PharmacyNavbar";

export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  const isAuthPage = pathname.startsWith("/pharmacy/auth");

  useEffect(() => {
    const userId = localStorage.getItem("pharmacyUserId");
    if (!userId && !isAuthPage) {
      router.replace("/pharmacy/auth/login");
    } else {
      setReady(true);
    }
  }, [isAuthPage, router]);

  if (isAuthPage) {
    return <div className="min-h-screen">{children}</div>;
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <PharmacyNavbar />
      <main className="pt-16">{children}</main>
    </div>
  );
}
