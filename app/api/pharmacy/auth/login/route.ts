import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { findUserByEmail } from "../../../../../lib/pharmacyDb";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "E-posta ve şifre gerekli" }, { status: 400 });
    }

    const user = findUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: "E-posta veya şifre hatalı" }, { status: 401 });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return NextResponse.json({ error: "E-posta veya şifre hatalı" }, { status: 401 });
    }

    return NextResponse.json({
      message: "Giriş başarılı!",
      user: {
        id: user.id,
        pharmacyName: user.pharmacyName,
        pharmacistName: user.pharmacistName,
        email: user.email,
        isOpeningPharmacy: user.isOpeningPharmacy,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
