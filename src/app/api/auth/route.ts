import { NextResponse } from "next/server";
import {
  clearAuthCookie,
  isAuthenticated,
  isPinEnabled,
  setAuthCookie,
  verifyPinInput,
} from "@/lib/auth";

export async function GET() {
  const pinEnabled = isPinEnabled();
  const authenticated = await isAuthenticated();
  return NextResponse.json({ pinEnabled, authenticated });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { pin?: string };
    const pin = String(body.pin ?? "");
    if (!verifyPinInput(pin)) {
      return NextResponse.json(
        { error: "PIN이 일치하지 않습니다." },
        { status: 401 }
      );
    }
    await setAuthCookie();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }
}

export async function DELETE() {
  await clearAuthCookie();
  return NextResponse.json({ ok: true });
}
