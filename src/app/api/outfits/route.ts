import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import {
  deleteSavedOutfit,
  getSavedOutfits,
  saveOutfit,
} from "@/lib/storage";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const outfits = await getSavedOutfits();
    return NextResponse.json({ outfits });
  } catch (err) {
    const message = err instanceof Error ? err.message : "조회 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      title?: string;
      tpo?: string;
      weather_summary?: string;
      item_ids?: string[];
      ai_reason?: string;
      weather_tip?: string;
    };

    const today = new Date().toISOString().slice(0, 10);
    const saved = await saveOutfit({
      date: today,
      title: body.title || "오늘의 코디",
      tpo: body.tpo || "외출",
      weather_summary: body.weather_summary || "",
      item_ids: Array.isArray(body.item_ids) ? body.item_ids : [],
      ai_reason: body.ai_reason || "",
      weather_tip: body.weather_tip || "",
    });
    return NextResponse.json({ outfit: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "코디 저장 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID가 필요합니다." }, { status: 400 });
    }
    await deleteSavedOutfit(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "삭제 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
