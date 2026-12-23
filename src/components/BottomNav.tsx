"use client";

import { Plus, Settings, Shirt, Sparkles } from "lucide-react";

export type AppTab = "recommend" | "closet" | "settings";

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenUpload: () => void;
  closetCount: number;
}

export default function BottomNav({
  activeTab,
  onSelectTab,
  onOpenUpload,
  closetCount,
}: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-stone-200/90 bg-white/95 px-4 pt-2 pb-safe backdrop-blur-md">
      <div className="grid grid-cols-4 items-center">
        <button
          type="button"
          onClick={() => onSelectTab("recommend")}
          className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold transition ${
            activeTab === "recommend" ? "text-zinc-900" : "text-zinc-400"
          }`}
        >
          <Sparkles className="h-5 w-5" />
          <span>오늘 코디</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("closet")}
          className={`relative flex flex-col items-center gap-1 py-1 text-[11px] font-semibold transition ${
            activeTab === "closet" ? "text-zinc-900" : "text-zinc-400"
          }`}
        >
          <Shirt className="h-5 w-5" />
          <span>내 옷장 ({closetCount})</span>
        </button>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenUpload}
            className="flex h-12 w-12 -translate-y-2 items-center justify-center rounded-2xl bg-zinc-900 text-amber-300 shadow-lg transition active:scale-95"
            aria-label="새 옷 등록"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab("settings")}
          className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold transition ${
            activeTab === "settings" ? "text-zinc-900" : "text-zinc-400"
          }`}
        >
          <Settings className="h-5 w-5" />
          <span>내 설정</span>
        </button>
      </div>
    </nav>
  );
}
