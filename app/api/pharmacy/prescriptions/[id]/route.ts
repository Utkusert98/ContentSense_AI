import { NextResponse } from "next/server";
import { updatePrescription, deletePrescription } from "../../../../../lib/pharmacyDb";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    let dueDate = body.dueDate;
    if (body.invoiceDate && !dueDate) {
      const d = new Date(body.invoiceDate);
      d.setMonth(d.getMonth() + 3);
      dueDate = d.toISOString().split("T")[0];
    }

    const updated = updatePrescription(id, {
      ...(body.patientName && { patientName: body.patientName }),
      ...(body.tcNo !== undefined && { tcNo: body.tcNo }),
      ...(body.doctorName !== undefined && { doctorName: body.doctorName }),
      ...(body.prescDate && { prescDate: body.prescDate }),
      ...(body.items !== undefined && { items: typeof body.items === "string" ? body.items : JSON.stringify(body.items) }),
      ...(body.totalAmount !== undefined && { totalAmount: parseFloat(body.totalAmount) }),
      ...(body.sgkAmount !== undefined && { sgkAmount: parseFloat(body.sgkAmount) }),
      ...(body.patientPays !== undefined && { patientPays: parseFloat(body.patientPays) }),
      ...(body.status && { status: body.status }),
      ...(body.notes !== undefined && { notes: body.notes }),
      ...(body.prescriptionGroup && { prescriptionGroup: body.prescriptionGroup }),
      ...(body.invoiceDate !== undefined && { invoiceDate: body.invoiceDate }),
      ...(dueDate !== undefined && { dueDate }),
    });
    if (!updated) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ prescription: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const deleted = deletePrescription(id);
    if (!deleted) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
