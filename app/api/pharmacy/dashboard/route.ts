import { NextResponse } from "next/server";
import { getDashboardSummary } from "../../../../lib/pharmacyDb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) return NextResponse.json({ error: "userId gerekli" }, { status: 400 });
    const summary = getDashboardSummary(userId);
    return NextResponse.json(summary);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
