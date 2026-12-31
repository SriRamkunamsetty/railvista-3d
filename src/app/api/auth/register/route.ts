import { NextRequest, NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { createProfile, findProfileByEmail } from "@/lib/db/sqlite";
import { RegisterSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please check your registration details" }, { status: 400 });
    }

    if (findProfileByEmail(parsed.data.email)) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const user = createProfile({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash: hashPassword(parsed.data.password),
    });

    await setSessionCookie(user);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("POST /api/auth/register error", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
