import { NextResponse } from "next/server";
import { getStock, createStockItem } from "../../../../lib/pharmacyDb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) return NextResponse.json({ error: "userId gerekli" }, { status: 400 });
    const items = getStock(userId);
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, name, barcode, category, quantity, unit, buyPrice, sellPrice, minStock, expiryDate, notes } = body;
    if (!userId || !name) return NextResponse.json({ error: "userId ve name gerekli" }, { status: 400 });
    const item = createStockItem({
      userId, name,
      barcode: barcode || "",
      category: category || "Genel",
      quantity: parseInt(quantity) || 0,
      unit: unit || "kutu",
      buyPrice: parseFloat(buyPrice) || 0,
      sellPrice: parseFloat(sellPrice) || 0,
      minStock: parseInt(minStock) || 5,
      expiryDate: expiryDate || "",
      notes: notes || "",
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
