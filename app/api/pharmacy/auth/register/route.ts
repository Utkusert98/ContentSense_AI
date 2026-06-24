import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { findUserByEmail, createUser } from "../../../../../lib/pharmacyDb";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { pharmacyName, pharmacistName, email, password, isOpeningPharmacy } = body;

    if (!pharmacyName || !pharmacistName || !email || !password) {
      return NextResponse.json({ error: "Tüm alanları doldurun" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Şifre en az 6 karakter olmalıdır" }, { status: 400 });
    }

    const existing = findUserByEmail(email);
    if (existing) {
      return NextResponse.json({ error: "Bu e-posta adresi zaten kayıtlı" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = createUser({
      pharmacyName, pharmacistName, email,
      password: hashedPassword,
      isOpeningPharmacy: isOpeningPharmacy ? 1 : 0,
    });

    return NextResponse.json({
      message: "Kayıt başarılı!",
      user: { id: user.id, pharmacyName: user.pharmacyName, pharmacistName: user.pharmacistName, email: user.email, isOpeningPharmacy: user.isOpeningPharmacy },
    }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
