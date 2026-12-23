import { NextResponse } from "next/server";
import { isGeminiConnected } from "@/lib/ai";
import { isAuthenticated, isPinEnabled } from "@/lib/auth";
import { getSettings, getStorageMode, updateSettings } from "@/lib/storage";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const settings = await getSettings();
    return NextResponse.json({
      settings,
      status: {
        storageMode: getStorageMode(),
        geminiConnected: isGeminiConnected(),
        pinEnabled: isPinEnabled(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "설정 조회 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const patch = await req.json();
    const settings = await updateSettings(patch);
    return NextResponse.json({ settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : "설정 저장 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
