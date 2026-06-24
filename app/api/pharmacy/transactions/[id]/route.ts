import { NextResponse } from "next/server";
import { updateTransaction, deleteTransaction, getTransactionById } from "../../../../../lib/pharmacyDb";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const transaction = getTransactionById(id);
    if (!transaction) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ transaction });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { type, category, description, amount, date, notes } = body;
    const updated = updateTransaction(id, {
      ...(type && { type }),
      ...(category && { category }),
      ...(description && { description }),
      ...(amount !== undefined && { amount: parseFloat(amount) }),
      ...(date && { date }),
      ...(notes !== undefined && { notes }),
    });
    if (!updated) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ transaction: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const deleted = deleteTransaction(id);
    if (!deleted) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
