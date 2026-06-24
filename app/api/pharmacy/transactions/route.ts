import { NextResponse } from "next/server";
import { getTransactions, createTransaction } from "../../../../lib/pharmacyDb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const type = searchParams.get("type");
    if (!userId) return NextResponse.json({ error: "userId gerekli" }, { status: 400 });
    let transactions = getTransactions(userId);
    if (type) transactions = transactions.filter((t) => t.type === type);
    return NextResponse.json({ transactions });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, type, category, description, amount, date, notes } = body;
    if (!userId || !type || !category || !description || !amount || !date) {
      return NextResponse.json({ error: "Zorunlu alanlar eksik" }, { status: 400 });
    }
    const transaction = createTransaction({ userId, type, category, description, amount: parseFloat(amount), date, notes: notes || "" });
    return NextResponse.json({ transaction }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
