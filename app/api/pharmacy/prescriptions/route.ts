import { NextResponse } from "next/server";
import { getPrescriptions, createPrescription } from "../../../../lib/pharmacyDb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) return NextResponse.json({ error: "userId gerekli" }, { status: 400 });
    const prescriptions = getPrescriptions(userId);
    return NextResponse.json({ prescriptions });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, patientName, tcNo, doctorName, prescDate, items, totalAmount, sgkAmount, patientPays, status, notes, prescriptionGroup, invoiceDate, dueDate } = body;

    if (!userId || !patientName || !prescDate) {
      return NextResponse.json({ error: "Zorunlu alanlar eksik" }, { status: 400 });
    }

    // Auto-calculate dueDate: invoiceDate + 3 months
    let calculatedDueDate = dueDate || "";
    if (invoiceDate && !dueDate) {
      const d = new Date(invoiceDate);
      d.setMonth(d.getMonth() + 3);
      calculatedDueDate = d.toISOString().split("T")[0];
    }

    const prescription = createPrescription({
      userId, patientName,
      tcNo: tcNo || "",
      doctorName: doctorName || "",
      prescDate,
      items: typeof items === "string" ? items : JSON.stringify(items || []),
      totalAmount: parseFloat(totalAmount) || 0,
      sgkAmount: parseFloat(sgkAmount) || 0,
      patientPays: parseFloat(patientPays) || 0,
      status: status || "beklemede",
      notes: notes || "",
      prescriptionGroup: prescriptionGroup || "B Grubu",
      invoiceDate: invoiceDate || "",
      dueDate: calculatedDueDate,
    });
    return NextResponse.json({ prescription }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
