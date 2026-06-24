import PharmacyNavbar from "../../components/pharmacy/PharmacyNavbar";

export const metadata = { title: "EczaneFinans - Eczane Finans Takip Sistemi" };

export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <PharmacyNavbar />
      <main className="pt-16">{children}</main>
    </div>
  );
}
