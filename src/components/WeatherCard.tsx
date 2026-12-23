"use client";

import { useState } from "react";
import {
  Cloud,
  CloudRain,
  CloudSnow,
  Droplets,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  Sun,
  Thermometer,
  X,
} from "lucide-react";
import {
  KOREA_MAJOR_CITIES,
  type LocationInfo,
  type WeatherData,
} from "@/lib/types";

interface WeatherCardProps {
  weather: WeatherData | null;
  loading: boolean;
  onRefresh: () => void;
  onSelectLocation: (loc: LocationInfo) => void;
}

export default function WeatherCard({
  weather,
  loading,
  onRefresh,
  onSelectLocation,
}: WeatherCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationInfo[]>([]);
  const [searching, setSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/weather?q=${encodeURIComponent(query.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.locations || []);
      }
    } finally {
      setSearching(false);
    }
  }

  function handleUseGPS() {
    if (!navigator.geolocation) {
      alert("이 브라우저는 위치 정보를 지원하지 않습니다.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setPickerOpen(false);
        onSelectLocation({
          name: "현재 위치",
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      () => {
        setGpsLoading(false);
        alert("위치 권한을 허용하거나 아래에서 도시를 직접 선택해 주세요.");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  function WeatherIcon() {
    if (!weather) return <Sun className="h-8 w-8 text-amber-400" />;
    if (weather.isSnowy) return <CloudSnow className="h-8 w-8 text-sky-300" />;
    if (weather.isRainy) return <CloudRain className="h-8 w-8 text-sky-400" />;
    if (weather.conditionText.includes("흐림"))
      return <Cloud className="h-8 w-8 text-stone-300" />;
    return <Sun className="h-8 w-8 text-amber-300" />;
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-zinc-900 p-5 text-white shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-400/10 blur-2xl" />

        <div className="flex items-start justify-between">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-100 transition hover:bg-white/20"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-300" />
            <span>{weather?.locationName || "위치 불러오는 중..."}</span>
            <span className="text-[10px] text-zinc-400">변경</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            aria-label="날씨 새로고침"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {weather ? (
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2.5">
                <span className="text-4xl font-bold tracking-tight">
                  {weather.currentTemp}°
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-100">
                    {weather.conditionText}
                  </p>
                  <p className="text-xs text-zinc-400">
                    체감 {weather.feelsLike}° · 최저 {weather.minTemp}° / 최고{" "}
                    {weather.maxTemp}°
                  </p>
                </div>
              </div>
              <WeatherIcon />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-200">
                <Droplets className="h-3 w-3 text-sky-300" />
                강수확률 {weather.rainProb}%
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  weather.tempDiff >= 9
                    ? "bg-amber-400/20 text-amber-200"
                    : "bg-white/10 text-zinc-200"
                }`}
              >
                <Thermometer className="h-3 w-3" />
                일교차 {weather.tempDiff}°{weather.tempDiff >= 9 ? " (큼)" : ""}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-5 h-16 animate-pulse rounded-2xl bg-white/10" />
        )}
      </div>

      {/* Location Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
          <div className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-[#FAF9F6] shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
              <h3 className="text-sm font-bold text-zinc-900">
                모임 지역 / 날씨 위치 선택
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-full p-1 text-zinc-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <button
                type="button"
                onClick={handleUseGPS}
                disabled={gpsLoading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3 text-xs font-semibold text-white"
              >
                <LocateFixed className="h-4 w-4 text-amber-300" />
                {gpsLoading ? "GPS 위치 확인 중..." : "현재 내 위치 (GPS) 사용"}
              </button>

              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="도시 이름 검색 (예: 강릉, 여수, 도쿄)"
                    className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="rounded-xl bg-stone-200 px-4 text-xs font-semibold text-zinc-800"
                >
                  검색
                </button>
              </form>

              {searchResults.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-500">검색 결과</p>
                  {searchResults.map((loc, idx) => (
                    <button
                      key={`${loc.name}-${idx}`}
                      type="button"
                      onClick={() => {
                        onSelectLocation(loc);
                        setPickerOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-zinc-800 hover:border-zinc-900"
                    >
                      <span>{loc.name}</span>
                      <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                    </button>
                  ))}
                </div>
              )}

              <div>
                <p className="mb-2 text-xs font-semibold text-zinc-500">
                  국내 주요 지역 빠른 선택
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {KOREA_MAJOR_CITIES.map((city) => (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => {
                        onSelectLocation(city);
                        setPickerOpen(false);
                      }}
                      className="rounded-xl border border-stone-200 bg-white py-2.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-900 hover:text-zinc-900"
                    >
                      {city.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
