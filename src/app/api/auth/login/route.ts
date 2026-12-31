import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { findProfileByEmail } from "@/lib/db/sqlite";
import { SignInSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SignInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid email and password" }, { status: 400 });
    }

    const user = findProfileByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const sessionUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
    };
    await setSessionCookie(sessionUser);
    return NextResponse.json({ user: sessionUser });
  } catch (err) {
    console.error("POST /api/auth/login error", err);
    return NextResponse.json({ error: "Sign-in failed" }, { status: 500 });
  }
}
