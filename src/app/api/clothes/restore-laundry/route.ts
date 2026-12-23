import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { restoreAllLaundry } from "@/lib/storage";

export async function POST() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const restoredCount = await restoreAllLaundry();
    return NextResponse.json({ restoredCount });
  } catch (err) {
    const message = err instanceof Error ? err.message : "복구 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
