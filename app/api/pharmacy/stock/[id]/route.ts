import { NextResponse } from "next/server";
import { updateStockItem, deleteStockItem, getStockById } from "../../../../../lib/pharmacyDb";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const updated = updateStockItem(id, {
      ...(body.name && { name: body.name }),
      ...(body.barcode !== undefined && { barcode: body.barcode }),
      ...(body.category && { category: body.category }),
      ...(body.quantity !== undefined && { quantity: parseInt(body.quantity) }),
      ...(body.unit && { unit: body.unit }),
      ...(body.buyPrice !== undefined && { buyPrice: parseFloat(body.buyPrice) }),
      ...(body.sellPrice !== undefined && { sellPrice: parseFloat(body.sellPrice) }),
      ...(body.minStock !== undefined && { minStock: parseInt(body.minStock) }),
      ...(body.expiryDate !== undefined && { expiryDate: body.expiryDate }),
      ...(body.notes !== undefined && { notes: body.notes }),
    });
    if (!updated) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ item: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const deleted = deleteStockItem(id);
    if (!deleted) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
