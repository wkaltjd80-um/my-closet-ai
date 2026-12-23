"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Shirt } from "lucide-react";
import {
  DEFAULT_LOCATION,
  DEFAULT_SETTINGS,
  type ClothingItem,
  type LocationInfo,
  type SavedOutfit,
  type SystemStatus,
  type UserSettings,
  type WeatherData,
} from "@/lib/types";
import BottomNav, { type AppTab } from "./BottomNav";
import ClosetTab from "./ClosetTab";
import PinLockScreen from "./PinLockScreen";
import RecommendTab from "./RecommendTab";
import SettingsTab from "./SettingsTab";
import UploadModal from "./UploadModal";

export default function ClosetApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>("recommend");
  const [uploadOpen, setUploadOpen] = useState(false);

  const [clothes, setClothes] = useState<ClothingItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<SystemStatus>({
    storageMode: "local",
    geminiConnected: false,
    pinEnabled: false,
  });
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>([]);

  const [location, setLocation] = useState<LocationInfo>(DEFAULT_LOCATION);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const loadWeather = useCallback(async (loc: LocationInfo) => {
    setWeatherLoading(true);
    try {
      const params = new URLSearchParams({
        lat: String(loc.lat),
        lon: String(loc.lon),
        name: loc.name,
      });
      const res = await fetch(`/api/weather?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setWeather(data.weather);
      }
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const loadAppData = useCallback(async () => {
    const [clothesRes, settingsRes, outfitsRes] = await Promise.all([
      fetch("/api/clothes"),
      fetch("/api/settings"),
      fetch("/api/outfits"),
    ]);

    if (clothesRes.ok) {
      const data = await clothesRes.json();
      setClothes(data.clothes || []);
    }

    let initialLoc = DEFAULT_LOCATION;
    if (settingsRes.ok) {
      const data = await settingsRes.json();
      if (data.settings) {
        setSettings(data.settings);
        if (data.settings.default_location) {
          initialLoc = data.settings.default_location;
          setLocation(initialLoc);
        }
      }
      if (data.status) {
        setStatus(data.status);
      }
    }

    if (outfitsRes.ok) {
      const data = await outfitsRes.json();
      setSavedOutfits(data.outfits || []);
    }

    await loadWeather(initialLoc);
  }, [loadWeather]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth");
        if (res.ok) {
          const data = await res.json();
          setAuthenticated(Boolean(data.authenticated));
        }
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadAppData();
    }
  }, [authenticated, loadAppData]);

  async function handleSaveSettings(patch: Partial<UserSettings>) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      if (patch.default_location) {
        setLocation(patch.default_location);
        loadWeather(patch.default_location);
      }
    }
  }

  async function handleRestoreAllLaundry() {
    const res = await fetch("/api/clothes/restore-laundry", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setClothes((prev) =>
        prev.map((c) =>
          c.status === "laundry" ? { ...c, status: "available" } : c
        )
      );
      showToast(`세탁 중인 옷 ${data.restoredCount}벌을 착용 가능으로 복구했어요.`);
    }
  }

  async function handleDeleteSavedOutfit(id: string) {
    const res = await fetch(`/api/outfits?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSavedOutfits((prev) => prev.filter((o) => o.id !== id));
    }
  }

  async function handleRefreshSavedOutfits() {
    const res = await fetch("/api/outfits");
    if (res.ok) {
      const data = await res.json();
      setSavedOutfits(data.outfits || []);
      showToast("코디를 즐겨찾기에 저장했어요.");
    }
  }

  async function handleLockNow() {
    await fetch("/api/auth", { method: "DELETE" });
    setAuthenticated(false);
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!authenticated) {
    return <PinLockScreen onUnlocked={() => setAuthenticated(true)} />;
  }

  return (
    <div className="min-h-dvh">
      {/* Sticky Minimal Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/70 bg-[#FAF9F6]/90 px-5 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-amber-300">
            <Shirt className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-zinc-900">
              내 옷장 AI
            </h1>
            <p className="text-[10px] text-zinc-500">
              {activeTab === "recommend"
                ? "오늘 날씨·모임 맞춤 코디"
                : activeTab === "closet"
                ? "디지털 옷장 & 세탁 관리"
                : "개인 스타일 & 환경 설정"}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
            status.geminiConnected
              ? "bg-emerald-50 text-emerald-700"
              : "bg-stone-200/80 text-zinc-600"
          }`}
        >
          {status.geminiConnected ? "AI 활성" : "기본 모드"}
        </span>
      </header>

      {/* Main Content */}
      <main className="px-4 pt-4">
        {activeTab === "recommend" && (
          <RecommendTab
            clothes={clothes}
            weather={weather}
            weatherLoading={weatherLoading}
            pinnedIds={pinnedIds}
            onChangePinnedIds={setPinnedIds}
            onRefreshWeather={() => loadWeather(location)}
            onSelectLocation={(loc) => {
              setLocation(loc);
              loadWeather(loc);
            }}
            onOpenUpload={() => setUploadOpen(true)}
            onOutfitSaved={handleRefreshSavedOutfits}
          />
        )}

        {activeTab === "closet" && (
          <ClosetTab
            clothes={clothes}
            onOpenUpload={() => setUploadOpen(true)}
            onUpdated={(updated) => {
              setClothes((prev) =>
                prev.map((c) => (c.id === updated.id ? updated : c))
              );
              if (updated.status !== "available") {
                setPinnedIds((prev) => prev.filter((id) => id !== updated.id));
              }
            }}
            onDeleted={(id) => {
              setClothes((prev) => prev.filter((c) => c.id !== id));
              setPinnedIds((prev) => prev.filter((p) => p !== id));
              showToast("옷장에서 삭제했어요.");
            }}
            onRestoreAllLaundry={handleRestoreAllLaundry}
            onPinAndGoRecommend={(item) => {
              setPinnedIds([item.id]);
              setActiveTab("recommend");
              showToast(`"${item.name}"을(를) 고정했어요! 바로 코디를 받아보세요.`);
            }}
          />
        )}

        {activeTab === "settings" && (
          <SettingsTab
            settings={settings}
            status={status}
            savedOutfits={savedOutfits}
            clothes={clothes}
            onSaveSettings={handleSaveSettings}
            onDeleteSavedOutfit={handleDeleteSavedOutfit}
            onLockNow={handleLockNow}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 w-[90%] max-w-xs -translate-x-1/2 rounded-2xl bg-zinc-900 px-4 py-3 text-center text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Upload Modal */}
      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onAdded={(newItem) => {
          setClothes((prev) => [newItem, ...prev]);
          showToast(`"${newItem.name}"이(가) 옷장에 등록되었어요!`);
        }}
      />

      {/* Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenUpload={() => setUploadOpen(true)}
        closetCount={clothes.length}
      />
    </div>
  );
}
