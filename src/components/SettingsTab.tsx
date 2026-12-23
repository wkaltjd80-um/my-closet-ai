"use client";

import { useState } from "react";
import {
  Bookmark,
  Check,
  Cloud,
  HardDrive,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  KOREA_MAJOR_CITIES,
  type ClothingItem,
  type SavedOutfit,
  type SystemStatus,
  type TempSensitivity,
  type UserSettings,
} from "@/lib/types";

interface SettingsTabProps {
  settings: UserSettings;
  status: SystemStatus;
  savedOutfits: SavedOutfit[];
  clothes: ClothingItem[];
  onSaveSettings: (next: Partial<UserSettings>) => Promise<void>;
  onDeleteSavedOutfit: (id: string) => Promise<void>;
  onLockNow: () => Promise<void>;
}

export default function SettingsTab({
  settings,
  status,
  savedOutfits,
  clothes,
  onSaveSettings,
  onDeleteSavedOutfit,
  onLockNow,
}: SettingsTabProps) {
  const [gender, setGender] = useState(settings.gender);
  const [tempSensitivity, setTempSensitivity] = useState<TempSensitivity>(
    settings.temp_sensitivity
  );
  const [preferredStyle, setPreferredStyle] = useState(
    settings.preferred_style
  );
  const [cityName, setCityName] = useState(settings.default_location.name);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const clothesMap = new Map(clothes.map((c) => [c.id, c]));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const matchedCity =
        KOREA_MAJOR_CITIES.find((c) => c.name === cityName) ||
        settings.default_location;
      await onSaveSettings({
        gender,
        temp_sensitivity: tempSensitivity,
        preferred_style: preferredStyle.trim(),
        default_location: matchedCity,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 pb-28">
      {/* Personal Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs"
      >
        <h2 className="text-sm font-bold text-zinc-900">내 스타일 & 체질 설정</h2>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-600">
            성별 스타일 기준
          </label>
          <div className="grid grid-cols-3 gap-2">
            {["남성", "여성", "무관"].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  gender === g
                    ? "bg-zinc-900 text-white"
                    : "border border-stone-200 bg-[#FAF9F6] text-zinc-600"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-600">
            추위 / 더위 체질
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: "cold_sensitive", label: "추위 많이 탐" },
                { key: "normal", label: "보통" },
                { key: "heat_sensitive", label: "더위 많이 탐" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setTempSensitivity(opt.key)}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  tempSensitivity === opt.key
                    ? "bg-zinc-900 text-white"
                    : "border border-stone-200 bg-[#FAF9F6] text-zinc-600"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-600">
            기본 날씨 지역
          </label>
          <select
            value={cityName}
            onChange={(e) => setCityName(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-sm outline-none focus:border-zinc-900"
          >
            {KOREA_MAJOR_CITIES.map((city) => (
              <option key={city.name} value={city.name}>
                {city.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-zinc-600">
            평소 선호하는 스타일 메모 (AI 코디에 반영)
          </label>
          <textarea
            rows={2}
            value={preferredStyle}
            onChange={(e) => setPreferredStyle(e.target.value)}
            placeholder="예: 깔끔한 미니멀, 무채색 위주에 포인트 1개, 너무 딱 붙는 핏은 싫어함"
            className="w-full resize-none rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-zinc-900"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-zinc-900 py-3 text-sm font-semibold text-white transition active:scale-[0.98]"
        >
          {savedToast ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              설정이 저장되었습니다
            </>
          ) : saving ? (
            "저장 중..."
          ) : (
            "내 설정 저장하기"
          )}
        </button>
      </form>

      {/* Saved Outfits Bookmarks */}
      <div className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-zinc-900">
            <Bookmark className="h-4 w-4 text-amber-500" />
            저장한 코디 ({savedOutfits.length})
          </h2>
        </div>

        {savedOutfits.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-400">
            마음에 드는 추천 코디에서 [저장]을 누르면 여기에 보관됩니다.
          </p>
        ) : (
          <div className="space-y-3">
            {savedOutfits.map((outfit) => {
              const items = outfit.item_ids
                .map((id) => clothesMap.get(id))
                .filter((c): c is ClothingItem => Boolean(c));
              return (
                <div
                  key={outfit.id}
                  className="rounded-2xl border border-stone-200/80 bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-zinc-900">
                        {outfit.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {outfit.date} · {outfit.tpo}
                      </p>
                      {outfit.weather_summary && (
                        <p className="text-[11px] text-sky-700">
                          {outfit.weather_summary}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedOutfit(outfit.id)}
                      className="rounded-full p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="저장 코디 삭제"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {items.length > 0 && (
                    <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 ring-1 ring-stone-200"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* System Connection Status */}
      <div className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-bold text-zinc-900">연동 상태 (유지비 0원)</h2>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-2 font-medium text-zinc-700">
              {status.storageMode === "supabase" ? (
                <Cloud className="h-4 w-4 text-emerald-600" />
              ) : (
                <HardDrive className="h-4 w-4 text-amber-600" />
              )}
              옷장 데이터 저장소
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                status.storageMode === "supabase"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {status.storageMode === "supabase"
                ? "Supabase 클라우드"
                : "로컬 테스트 모드"}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-2 font-medium text-zinc-700">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Gemini AI 스타일리스트
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                status.geminiConnected
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-stone-200 text-zinc-700"
              }`}
            >
              {status.geminiConnected ? "연결됨" : "키 미설정 (규칙 모드)"}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] px-3.5 py-2.5">
            <span className="flex items-center gap-2 font-medium text-zinc-700">
              {status.pinEnabled ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-zinc-400" />
              )}
              개인 PIN 잠금
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                status.pinEnabled
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-stone-200 text-zinc-700"
              }`}
            >
              {status.pinEnabled ? "활성화됨" : "꺼짐"}
            </span>
          </div>
        </div>

        {status.pinEnabled && (
          <button
            type="button"
            onClick={onLockNow}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-stone-200 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-stone-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            지금 앱 잠그기
          </button>
        )}
      </div>
    </div>
  );
}
