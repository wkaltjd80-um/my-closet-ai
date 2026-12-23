import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { DEFAULT_LOCATION } from "@/lib/types";
import { fetchWeather, searchLocations } from "@/lib/weather";

export async function GET(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");
    if (query) {
      const locations = await searchLocations(query);
      return NextResponse.json({ locations });
    }

    const lat = Number(searchParams.get("lat")) || DEFAULT_LOCATION.lat;
    const lon = Number(searchParams.get("lon")) || DEFAULT_LOCATION.lon;
    const name = searchParams.get("name") || DEFAULT_LOCATION.name;

    const weather = await fetchWeather(lat, lon, name);
    return NextResponse.json({ weather });
  } catch (err) {
    const message = err instanceof Error ? err.message : "날씨 조회 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
