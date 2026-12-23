"use client";

import { useState } from "react";
import {
  Archive,
  CheckCircle2,
  CloudRain,
  Pin,
  Plus,
  RotateCcw,
  Shirt,
  Trash2,
  Waves,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  FORMALITY_LABELS,
  STATUS_LABELS,
  WARMTH_LABELS,
  type ClothingCategory,
  type ClothingItem,
  type ClothingStatus,
} from "@/lib/types";

interface ClosetTabProps {
  clothes: ClothingItem[];
  onOpenUpload: () => void;
  onUpdated: (item: ClothingItem) => void;
  onDeleted: (id: string) => void;
  onRestoreAllLaundry: () => Promise<void>;
  onPinAndGoRecommend: (item: ClothingItem) => void;
}

export default function ClosetTab({
  clothes,
  onOpenUpload,
  onUpdated,
  onDeleted,
  onRestoreAllLaundry,
  onPinAndGoRecommend,
}: ClosetTabProps) {
  const [statusFilter, setStatusFilter] = useState<ClothingStatus>("available");
  const [catFilter, setCatFilter] = useState<ClothingCategory | "all">("all");
  const [selected, setSelected] = useState<ClothingItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  // Edit fields for selected item
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState<ClothingCategory>("top");
  const [editColor, setEditColor] = useState("");
  const [editWarmth, setEditWarmth] = useState(3);
  const [editFormality, setEditFormality] = useState(3);
  const [editRainOk, setEditRainOk] = useState(true);
  const [editNote, setEditNote] = useState("");

  function openDetail(item: ClothingItem) {
    setSelected(item);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditColor(item.color);
    setEditWarmth(item.warmth);
    setEditFormality(item.formality);
    setEditRainOk(item.rain_ok);
    setEditNote(item.style_note);
  }

  async function changeStatus(item: ClothingItem, status: ClothingStatus) {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/clothes/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdated(data.item);
        if (selected?.id === item.id) {
          setSelected(data.item);
        }
      }
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdits() {
    if (!selected) return;
    setBusyId(selected.id);
    try {
      const res = await fetch(`/api/clothes/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim() || selected.name,
          category: editCategory,
          color: editColor.trim(),
          warmth: editWarmth,
          formality: editFormality,
          rain_ok: editRainOk,
          style_note: editNote.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdated(data.item);
        setSelected(null);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: ClothingItem) {
    if (!window.confirm(`"${item.name}"을(를) 옷장에서 삭제할까요?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/clothes/${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onDeleted(item.id);
        setSelected(null);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleBulkRestore() {
    setRestoring(true);
    try {
      await onRestoreAllLaundry();
      setStatusFilter("available");
    } finally {
      setRestoring(false);
    }
  }

  const countByStatus = {
    available: clothes.filter((c) => c.status === "available").length,
    laundry: clothes.filter((c) => c.status === "laundry").length,
    stored: clothes.filter((c) => c.status === "stored").length,
  };

  const visibleClothes = clothes.filter((c) => {
    if (c.status !== statusFilter) return false;
    if (catFilter !== "all" && c.category !== catFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4 pb-28">
      {/* Top Status Tabs */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            {
              key: "available" as ClothingStatus,
              label: "착용 가능",
              icon: CheckCircle2,
              activeCls: "bg-zinc-900 text-white border-zinc-900",
            },
            {
              key: "laundry" as ClothingStatus,
              label: "세탁 중",
              icon: Waves,
              activeCls: "bg-sky-600 text-white border-sky-600",
            },
            {
              key: "stored" as ClothingStatus,
              label: "시즌 오프",
              icon: Archive,
              activeCls: "bg-amber-600 text-white border-amber-600",
            },
          ] as const
        ).map(({ key, label, icon: Icon, activeCls }) => {
          const active = statusFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-semibold transition ${
                active
                  ? activeCls
                  : "border-stone-200 bg-white text-zinc-600 hover:bg-stone-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-stone-100 text-zinc-500"
                }`}
              >
                {countByStatus[key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Laundry Bulk Restore Banner */}
      {statusFilter === "laundry" && countByStatus.laundry > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3">
          <div className="text-xs text-sky-900">
            <p className="font-semibold">
              세탁 중인 옷 {countByStatus.laundry}벌은 코디 추천에서 제외됩니다.
            </p>
            <p className="mt-0.5 text-sky-700">
              빨래가 끝났다면 한 번에 복구하세요.
            </p>
          </div>
          <button
            type="button"
            disabled={restoring}
            onClick={handleBulkRestore}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {restoring ? "복구 중" : "전체 복구"}
          </button>
        </div>
      )}

      {/* Category Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCatFilter("all")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            catFilter === "all"
              ? "bg-zinc-900 text-white"
              : "border border-stone-200 bg-white text-zinc-600"
          }`}
        >
          전체
        </button>
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              catFilter === cat
                ? "bg-zinc-900 text-white"
                : "border border-stone-200 bg-white text-zinc-600"
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Clothes Grid */}
      {visibleClothes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-zinc-400">
            <Shirt className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-zinc-800">
            {statusFilter === "available"
              ? "등록된 옷이 아직 없어요"
              : `${STATUS_LABELS[statusFilter]} 상태의 옷이 없어요`}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {statusFilter === "available"
              ? "오늘 입은 옷부터 한 벌씩 찍어 올려보세요."
              : "옷장 카드에서 상태를 바로 바꿀 수 있습니다."}
          </p>
          {statusFilter === "available" && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="mt-4 flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" />첫 옷 등록하기
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {visibleClothes.map((item) => (
            <div
              key={item.id}
              onClick={() => openDetail(item)}
              className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white transition hover:border-zinc-400 active:scale-[0.98]"
            >
              {/* Cutout Image Area */}
              <div className="relative flex aspect-square items-center justify-center bg-stone-100/80 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="max-h-full max-w-full object-contain drop-shadow-sm transition group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 shadow-xs">
                  {CATEGORY_LABELS[item.category]}
                </span>

                {/* Quick Laundry Toggle Button */}
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    changeStatus(
                      item,
                      item.status === "available" ? "laundry" : "available"
                    );
                  }}
                  title={
                    item.status === "available"
                      ? "세탁 중으로 보내기"
                      : "착용 가능으로 복구"
                  }
                  className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full shadow-xs transition ${
                    item.status === "laundry"
                      ? "bg-sky-600 text-white"
                      : "bg-white/90 text-zinc-500 hover:bg-sky-50 hover:text-sky-600"
                  }`}
                >
                  <Waves className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Meta */}
              <div className="p-2.5">
                <p className="truncate text-xs font-semibold text-zinc-900">
                  {item.name}
                </p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="truncate">{item.color || item.sub_category}</span>
                  <span className="shrink-0 font-medium">보온 {item.warmth}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail & Edit Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
          <div className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-[#FAF9F6] shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
              <h3 className="text-sm font-bold text-zinc-900">옷 상세 및 관리</h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full p-1 text-zinc-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Image + Pin CTA */}
              <div className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-stone-100 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selected.image_url}
                    alt={selected.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-bold text-zinc-900">
                    {selected.name}
                  </p>
                  {selected.status === "available" && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selected;
                        setSelected(null);
                        onPinAndGoRecommend(target);
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white transition active:scale-95"
                    >
                      <Pin className="h-3.5 w-3.5" />이 옷 고정해서 코디받기
                    </button>
                  )}
                </div>
              </div>

              {/* 1-Tap Status Switch */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  보관 상태 (세탁 중·시즌 오프는 추천에서 자동 제외)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {
                        key: "available" as ClothingStatus,
                        label: "착용 가능",
                        cls: "bg-zinc-900 text-white",
                      },
                      {
                        key: "laundry" as ClothingStatus,
                        label: "🫧 세탁 중",
                        cls: "bg-sky-600 text-white",
                      },
                      {
                        key: "stored" as ClothingStatus,
                        label: "📦 시즌 오프",
                        cls: "bg-amber-600 text-white",
                      },
                    ] as const
                  ).map(({ key, label, cls }) => (
                    <button
                      key={key}
                      type="button"
                      disabled={busyId === selected.id}
                      onClick={() => changeStatus(selected, key)}
                      className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                        selected.status === key
                          ? cls
                          : "border border-stone-200 bg-white text-zinc-600"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Details */}
              <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    이름
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-zinc-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-600">
                      카테고리
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) =>
                        setEditCategory(e.target.value as ClothingCategory)
                      }
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
                    >
                      {CATEGORY_ORDER.map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-600">
                      색상
                    </label>
                    <input
                      type="text"
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-zinc-600">보온성</span>
                    <span className="font-semibold text-amber-700">
                      {WARMTH_LABELS[editWarmth]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={editWarmth}
                    onChange={(e) => setEditWarmth(Number(e.target.value))}
                    className="mt-1 w-full accent-zinc-900"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-zinc-600">격식도</span>
                    <span className="font-semibold text-indigo-700">
                      {FORMALITY_LABELS[editFormality]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={editFormality}
                    onChange={(e) => setEditFormality(Number(e.target.value))}
                    className="mt-1 w-full accent-zinc-900"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setEditRainOk((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                    editRainOk
                      ? "bg-sky-50 text-sky-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  <CloudRain className="h-3.5 w-3.5" />
                  {editRainOk ? "비 오는 날 착용 가능" : "비 오는 날 비추천"}
                </button>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    스타일 메모
                  </label>
                  <textarea
                    rows={2}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    className="w-full resize-none rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-stone-200 bg-white px-5 py-3.5 pb-safe">
              <button
                type="button"
                disabled={busyId === selected.id}
                onClick={() => handleDelete(selected)}
                className="flex items-center justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
                삭제
              </button>
              <button
                type="button"
                disabled={busyId === selected.id}
                onClick={saveEdits}
                className="flex-1 rounded-2xl bg-zinc-900 py-3 text-sm font-semibold text-white"
              >
                {busyId === selected.id ? "저장 중..." : "수정 사항 저장"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
