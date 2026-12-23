import type { LocationInfo, WeatherData } from "./types";

function mapWeatherCode(code: number): {
  text: string;
  isRainy: boolean;
  isSnowy: boolean;
} {
  if (code === 0) return { text: "맑음", isRainy: false, isSnowy: false };
  if (code === 1 || code === 2)
    return { text: "구름 조금", isRainy: false, isSnowy: false };
  if (code === 3) return { text: "흐림", isRainy: false, isSnowy: false };
  if (code === 45 || code === 48)
    return { text: "안개", isRainy: false, isSnowy: false };
  if ([51, 53, 55, 56, 57].includes(code))
    return { text: "이슬비", isRainy: true, isSnowy: false };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { text: "비", isRainy: true, isSnowy: false };
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { text: "눈", isRainy: false, isSnowy: true };
  if ([95, 96, 99].includes(code))
    return { text: "천둥번개·비", isRainy: true, isSnowy: false };
  return { text: "흐림", isRainy: false, isSnowy: false };
}

export async function fetchWeather(
  lat: number,
  lon: number,
  locationName: string
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current:
      "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation",
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
    timezone: "Asia/Seoul",
    forecast_days: "1",
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url, { next: { revalidate: 600 } });
  if (!res.ok) {
    throw new Error(`날씨 정보를 가져오지 못했습니다 (${res.status})`);
  }

  const data = await res.json();
  const currentTemp = Math.round(data.current?.temperature_2m ?? 15);
  const feelsLike = Math.round(data.current?.apparent_temperature ?? currentTemp);
  const minTemp = Math.round(data.daily?.temperature_2m_min?.[0] ?? currentTemp - 3);
  const maxTemp = Math.round(data.daily?.temperature_2m_max?.[0] ?? currentTemp + 3);
  const rainProb = Math.round(
    data.daily?.precipitation_probability_max?.[0] ?? 0
  );
  const currentCode = Number(data.current?.weather_code ?? 0);
  const dailyCode = Number(data.daily?.weather_code ?? currentCode);
  const mappedCurrent = mapWeatherCode(currentCode);
  const mappedDaily = mapWeatherCode(dailyCode);

  const isRainy =
    mappedCurrent.isRainy || mappedDaily.isRainy || rainProb >= 50;
  const isSnowy = mappedCurrent.isSnowy || mappedDaily.isSnowy;

  return {
    locationName,
    lat,
    lon,
    currentTemp,
    feelsLike,
    minTemp,
    maxTemp,
    tempDiff: Math.max(0, maxTemp - minTemp),
    rainProb,
    weatherCode: currentCode,
    conditionText: mappedCurrent.text,
    isRainy,
    isSnowy,
    windSpeed: Math.round(data.current?.wind_speed_10m ?? 0),
    updatedAt: new Date().toISOString(),
  };
}

export async function searchLocations(query: string): Promise<LocationInfo[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: "6",
    language: "ko",
    format: "json",
  });
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const results = Array.isArray(data.results) ? data.results : [];

  return results.map(
    (r: {
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }) => ({
      name: [r.name, r.admin1].filter(Boolean).join(", "),
      lat: r.latitude,
      lon: r.longitude,
    })
  );
}
