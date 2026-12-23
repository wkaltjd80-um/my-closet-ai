import { NextResponse } from "next/server";
import { recommendOutfits } from "@/lib/ai";
import { isAuthenticated } from "@/lib/auth";
import { getClothes, getSettings } from "@/lib/storage";
import type { WeatherData } from "@/lib/types";
import { fetchWeather } from "@/lib/weather";

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      tpo?: string;
      customNote?: string;
      pinnedIds?: string[];
      weather?: WeatherData;
    };

    const [clothes, settings] = await Promise.all([
      getClothes(),
      getSettings(),
    ]);

    const weather =
      body.weather ||
      (await fetchWeather(
        settings.default_location.lat,
        settings.default_location.lon,
        settings.default_location.name
      ));

    const result = await recommendOutfits({
      clothes,
      weather,
      tpo: body.tpo?.trim() || "가벼운 외출",
      customNote: body.customNote?.trim() || "",
      pinnedIds: Array.isArray(body.pinnedIds) ? body.pinnedIds : [],
      settings,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "코디 추천 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
