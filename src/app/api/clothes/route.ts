import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { addClothing, getClothes, uploadClothingImage } from "@/lib/storage";
import type { ClothingCategory, ClothingStatus, Season } from "@/lib/types";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const clothes = await getClothes();
    return NextResponse.json({ clothes });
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
      imageDataUrl?: string;
      name?: string;
      category?: ClothingCategory;
      sub_category?: string;
      color?: string;
      warmth?: number;
      formality?: number;
      rain_ok?: boolean;
      seasons?: Season[];
      style_note?: string;
      status?: ClothingStatus;
    };

    if (!body.imageDataUrl) {
      return NextResponse.json(
        { error: "의류 이미지가 필요합니다." },
        { status: 400 }
      );
    }

    const match = body.imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        { error: "올바른 이미지 데이터 형식이 아닙니다." },
        { status: 400 }
      );
    }

    const mimeType = match[1];
    const buffer = Buffer.from(match[2], "base64");
    const imageUrl = await uploadClothingImage(buffer, mimeType);

    const item = await addClothing({
      name: body.name?.trim() || "새 의류",
      image_url: imageUrl,
      category: body.category || "top",
      sub_category: body.sub_category?.trim() || "",
      color: body.color?.trim() || "",
      warmth: Math.min(5, Math.max(1, Math.round(Number(body.warmth) || 3))),
      formality: Math.min(
        5,
        Math.max(1, Math.round(Number(body.formality) || 3))
      ),
      rain_ok: typeof body.rain_ok === "boolean" ? body.rain_ok : true,
      seasons:
        Array.isArray(body.seasons) && body.seasons.length > 0
          ? body.seasons
          : ["spring", "fall"],
      style_note: body.style_note?.trim() || "",
      status: body.status || "available",
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "옷 등록 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
