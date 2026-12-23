"use client";

import { useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Info,
  Loader2,
  Pin,
  Plus,
  RefreshCw,
  Shirt,
  Sparkles,
  Umbrella,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  TPO_PRESETS,
  type ClothingItem,
  type LocationInfo,
  type OutfitOption,
  type RecommendResponse,
  type WeatherData,
} from "@/lib/types";
import WeatherCard from "./WeatherCard";

interface RecommendTabProps {
  clothes: ClothingItem[];
  weather: WeatherData | null;
  weatherLoading: boolean;
  pinnedIds: string[];
  onChangePinnedIds: (ids: string[]) => void;
  onRefreshWeather: () => void;
  onSelectLocation: (loc: LocationInfo) => void;
  onOpenUpload: () => void;
  onOutfitSaved: () => void;
}

export default function RecommendTab({
  clothes,
  weather,
  weatherLoading,
  pinnedIds,
  onChangePinnedIds,
  onRefreshWeather,
  onSelectLocation,
  onOpenUpload,
  onOutfitSaved,
}: RecommendTabProps) {
  const [selectedTpo, setSelectedTpo] = useState<string>(TPO_PRESETS[0].label);
  const [customNote, setCustomNote] = useState("");
  const [pinModalOpen, setPinModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [activeOutfitIdx, setActiveOutfitIdx] = useState(0);
  const [savedIndices, setSavedIndices] = useState<Record<number, boolean>>({});
  const [savingIdx, setSavingIdx] = useState<number | null>(null);

  // Swap modal state (replace a single item in current recommended outfit)
  const [swapTarget, setSwapTarget] = useState<{
    outfitIdx: number;
    item: ClothingItem;
  } | null>(null);

  const availableClothes = clothes.filter((c) => c.status === "available");
  const laundryCount = clothes.filter((c) => c.status === "laundry").length;
  const clothesMap = new Map(clothes.map((c) => [c.id, c]));
  const pinnedItems = pinnedIds
    .map((id) => clothesMap.get(id))
    .filter((c): c is ClothingItem => Boolean(c && c.status === "available"));

  function togglePin(id: string) {
    if (pinnedIds.includes(id)) {
      onChangePinnedIds(pinnedIds.filter((p) => p !== id));
    } else {
      if (pinnedIds.length >= 2) {
        onChangePinnedIds([pinnedIds[1], id]);
      } else {
        onChangePinnedIds([...pinnedIds, id]);
      }
    }
  }

  async function handleRecommend() {
    if (availableClothes.length === 0) {
      setError("먼저 옷장에 옷을 등록해 주세요!");
      return;
    }
    setLoading(true);
    setError("");
    setSavedIndices({});
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tpo: selectedTpo,
          customNote,
          pinnedIds: pinnedItems.map((p) => p.id),
          weather,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "코디 추천에 실패했습니다.");
        return;
      }
      setResult(data);
      setActiveOutfitIdx(0);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  function handleSwapItem(newItem: ClothingItem) {
    if (!swapTarget || !result) return;
    const { outfitIdx, item: oldItem } = swapTarget;
    const updatedOutfits = result.outfits.map((o, idx) => {
      if (idx !== outfitIdx) return o;
      const nextIds = o.item_ids.map((id) =>
        id === oldItem.id ? newItem.id : id
      );
      return { ...o, item_ids: Array.from(new Set(nextIds)) };
    });
    setResult({ ...result, outfits: updatedOutfits });
    setSwapTarget(null);
  }

  async function handleSaveOutfit(outfit: OutfitOption, idx: number) {
    setSavingIdx(idx);
    try {
      const weatherSummary = weather
        ? `${weather.locationName} · ${weather.conditionText} ${weather.minTemp}°/${weather.maxTemp}° (강수 ${weather.rainProb}%)`
        : "";
      const res = await fetch("/api/outfits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: outfit.title,
          tpo: customNote ? `${selectedTpo} (${customNote})` : selectedTpo,
          weather_summary: weatherSummary,
          item_ids: outfit.item_ids,
          ai_reason: outfit.reason,
          weather_tip: outfit.weather_tip,
        }),
      });
      if (res.ok) {
        setSavedIndices((prev) => ({ ...prev, [idx]: true }));
        onOutfitSaved();
      }
    } finally {
      setSavingIdx(null);
    }
  }

  const activeOutfit = result?.outfits[activeOutfitIdx];
  const activeOutfitItems = (activeOutfit?.item_ids || [])
    .map((id) => clothesMap.get(id))
    .filter((c): c is ClothingItem => Boolean(c))
    .sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
    );

  return (
    <div className="space-y-5 pb-28">
      {/* Live Weather Card */}
      <WeatherCard
        weather={weather}
        loading={weatherLoading}
        onRefresh={onRefreshWeather}
        onSelectLocation={onSelectLocation}
      />

      {/* Empty Closet Quick Onboarding */}
      {availableClothes.length === 0 && (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Shirt className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-zinc-900">
            먼저 옷장에 옷을 등록해 보세요!
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            상의·하의·아우터 몇 벌만 찍어 올려도
            <br />
            자동 누끼 + 날씨·모임 맞춤 코디를 바로 받을 수 있어요.
          </p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />첫 옷 사진 찍기
          </button>
        </div>
      )}

      {/* TPO + Pin Controls */}
      <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs">
        {/* TPO Presets */}
        <div>
          <label className="mb-2 block text-xs font-bold text-zinc-800">
            오늘 어디 가시나요? (모임 장소 / TPO)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {TPO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedTpo(preset.label)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  selectedTpo === preset.label
                    ? "bg-zinc-900 text-white shadow-xs"
                    : "bg-stone-100 text-zinc-700 hover:bg-stone-200"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Natural Language Note */}
        <div>
          <input
            type="text"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="추가 요청 (예: 저녁에 강남역 동창회, 너무 꾸민 느낌은 싫어)"
            className="w-full rounded-2xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 focus:bg-white"
          />
        </div>

        {/* Pin Specific Clothing Item */}
        <div className="rounded-2xl border border-stone-200/90 bg-[#FAF9F6] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
              <Pin className="h-3.5 w-3.5 text-amber-600" />꼭 입고 싶은 옷
              고정 (선택)
            </span>
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-800 shadow-2xs ring-1 ring-stone-200 transition hover:bg-stone-50"
            >
              {pinnedItems.length > 0 ? "변경" : "+ 옷 고르기"}
            </button>
          </div>

          {pinnedItems.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {pinnedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/70 py-1 pl-1.5 pr-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white p-0.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <span className="max-w-[140px] truncate text-xs font-semibold text-zinc-900">
                    {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePin(item.id)}
                    className="rounded-full p-0.5 text-zinc-500 hover:bg-amber-200/60"
                    aria-label="고정 해제"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-zinc-500">
              특정 옷 1~2벌을 고정하면 그 옷에 딱 어울리는 나머지를 추천해
              드려요.
            </p>
          )}
        </div>

        {/* Main CTA */}
        <button
          type="button"
          onClick={handleRecommend}
          disabled={loading || availableClothes.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-40"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              오늘 날씨와 옷장 분석 중...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-300" />
              맞춤 코디 추천받기
            </>
          )}
        </button>

        {laundryCount > 0 && (
          <p className="text-center text-[11px] text-zinc-400">
            착용 가능 {availableClothes.length}벌 기준 · 세탁 중 {laundryCount}
            벌 자동 제외됨
          </p>
        )}
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Recommendation Lookbook Results */}
      {result && result.outfits.length > 0 && activeOutfit && (
        <div className="space-y-3">
          {result.notice && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{result.notice}</span>
            </div>
          )}

          {/* Outfit Switcher Tabs */}
          {result.outfits.length > 1 && (
            <div className="flex gap-2">
              {result.outfits.map((opt, idx) => (
                <button
                  key={`${opt.title}-${idx}`}
                  type="button"
                  onClick={() => setActiveOutfitIdx(idx)}
                  className={`flex-1 rounded-2xl py-2.5 text-xs font-bold transition ${
                    activeOutfitIdx === idx
                      ? "bg-zinc-900 text-white shadow-xs"
                      : "border border-stone-200 bg-white text-zinc-600"
                  }`}
                >
                  코디 {idx + 1} · {opt.style_tag}
                </button>
              ))}
            </div>
          )}

          {/* Lookbook Card */}
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            {/* Lookbook Header */}
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  {result.usedAI ? "Gemini AI 추천" : "규칙 기반 추천"} ·{" "}
                  {activeOutfit.style_tag}
                </span>
                <h3 className="mt-1 text-base font-bold text-zinc-900">
                  {activeOutfit.title}
                </h3>
              </div>

              <button
                type="button"
                disabled={
                  savingIdx === activeOutfitIdx || savedIndices[activeOutfitIdx]
                }
                onClick={() => handleSaveOutfit(activeOutfit, activeOutfitIdx)}
                className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  savedIndices[activeOutfitIdx]
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-stone-100 text-zinc-700 hover:bg-stone-200"
                }`}
              >
                {savedIndices[activeOutfitIdx] ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    저장됨
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    저장
                  </>
                )}
              </button>
            </div>

            {/* Cutout Collage Board */}
            <div className="bg-[#F6F5F0] p-4">
              <div className="grid grid-cols-2 gap-2.5">
                {activeOutfitItems.map((item) => {
                  const isPinned = pinnedIds.includes(item.id);
                  const sameCatCount = availableClothes.filter(
                    (c) => c.category === item.category
                  ).length;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setSwapTarget({ outfitIdx: activeOutfitIdx, item })
                      }
                      className="group relative flex flex-col items-center rounded-2xl bg-white p-3 text-left shadow-2xs ring-1 ring-stone-200/70 transition hover:ring-zinc-900"
                    >
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      {isPinned ? (
                        <span className="absolute right-2.5 top-2.5 flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Pin className="h-2.5 w-2.5" />
                          고정
                        </span>
                      ) : (
                        sameCatCount > 1 && (
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-stone-100 p-1 text-zinc-400 transition group-hover:bg-zinc-900 group-hover:text-white">
                            <RefreshCw className="h-3 w-3" />
                          </span>
                        )
                      )}

                      <div className="mt-4 flex h-28 w-full items-center justify-center p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain drop-shadow-sm"
                        />
                      </div>
                      <p className="mt-2 w-full truncate text-center text-xs font-semibold text-zinc-900">
                        {item.name}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-center text-[11px] text-zinc-400">
                마음에 안 드는 옷을 탭하면 같은 카테고리의 다른 옷으로 바로
                바꿀 수 있어요.
              </p>
            </div>

            {/* AI Styling Reason & Weather Tip */}
            <div className="space-y-3 p-5">
              <div>
                <p className="text-xs font-bold text-zinc-900">코디 포인트</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  {activeOutfit.reason}
                </p>
              </div>

              {activeOutfit.weather_tip && (
                <div className="flex items-start gap-2 rounded-2xl bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
                  <Umbrella className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>{activeOutfit.weather_tip}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pin Picker Bottom Sheet */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
          <div className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-[#FAF9F6] shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  고정할 옷 선택 (최대 2벌)
                </h3>
                <p className="text-[11px] text-zinc-500">
                  선택한 옷을 중심으로 나머지 코디를 완성합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="rounded-full p-1 text-zinc-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {availableClothes.length === 0 ? (
                <p className="py-10 text-center text-xs text-zinc-500">
                  착용 가능한 옷이 없습니다.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {availableClothes.map((item) => {
                    const isPinned = pinnedIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => togglePin(item.id)}
                        className={`relative flex flex-col items-center rounded-2xl border p-2 transition ${
                          isPinned
                            ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/40"
                            : "border-stone-200 bg-white"
                        }`}
                      >
                        {isPinned && (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                        <div className="flex h-20 w-full items-center justify-center p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <p className="mt-1 w-full truncate text-center text-[11px] font-semibold text-zinc-800">
                          {item.name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-stone-200 bg-white px-5 py-3 pb-safe">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="w-full rounded-2xl bg-zinc-900 py-3 text-sm font-semibold text-white"
              >
                선택 완료 ({pinnedItems.length}벌 고정)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single Item Swap Modal */}
      {swapTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
          <div className="flex max-h-[75dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-[#FAF9F6] shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
              <h3 className="text-sm font-bold text-zinc-900">
                다른 {CATEGORY_LABELS[swapTarget.item.category]}(으)로 교체
              </h3>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="rounded-full p-1 text-zinc-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-3 gap-2.5">
                {availableClothes
                  .filter((c) => c.category === swapTarget.item.category)
                  .map((candidate) => {
                    const isCurrent = candidate.id === swapTarget.item.id;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => handleSwapItem(candidate)}
                        className={`flex flex-col items-center rounded-2xl border p-2 ${
                          isCurrent
                            ? "border-zinc-900 bg-stone-100"
                            : "border-stone-200 bg-white hover:border-zinc-900"
                        }`}
                      >
                        <div className="flex h-20 w-full items-center justify-center p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={candidate.image_url}
                            alt={candidate.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <p className="mt-1 w-full truncate text-center text-[11px] font-semibold text-zinc-800">
                          {candidate.name}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
