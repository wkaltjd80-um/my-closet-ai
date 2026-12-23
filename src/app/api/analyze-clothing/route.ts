import { NextResponse } from "next/server";
import { analyzeClothingImage } from "@/lib/ai";
import { isAuthenticated } from "@/lib/auth";

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { imageDataUrl?: string };
    if (!body.imageDataUrl) {
      return NextResponse.json(
        { error: "분석할 이미지가 필요합니다." },
        { status: 400 }
      );
    }

    const match = body.imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        { error: "올바른 이미지 데이터 URL이 아닙니다." },
        { status: 400 }
      );
    }

    const mimeType = match[1];
    const base64Data = match[2];
    const analysis = await analyzeClothingImage(base64Data, mimeType);
    return NextResponse.json({ analysis });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI 의류 분석 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
