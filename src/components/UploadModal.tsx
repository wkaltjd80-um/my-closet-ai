"use client";

import { useRef, useState } from "react";
import {
  Camera,
  Check,
  CloudRain,
  Image as ImageIcon,
  Loader2,
  Scissors,
  Sparkles,
  X,
} from "lucide-react";
import {
  compressImageToDataUrl,
  removeBackgroundInBrowser,
} from "@/lib/image-utils";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  FORMALITY_LABELS,
  SEASON_LABELS,
  WARMTH_LABELS,
  type ClothingCategory,
  type ClothingItem,
  type Season,
} from "@/lib/types";

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onAdded: (item: ClothingItem) => void;
}

export default function UploadModal({
  open,
  onClose,
  onAdded,
}: UploadModalProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [useCutout, setUseCutout] = useState(true);
  const [cutoutLoading, setCutoutLoading] = useState(false);
  const [cutoutProgress, setCutoutProgress] = useState(0);
  const [cutoutLabel, setCutoutLabel] = useState("");
  const [cutoutError, setCutoutError] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [aiNotice, setAiNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Editable form fields
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ClothingCategory>("top");
  const [subCategory, setSubCategory] = useState("");
  const [color, setColor] = useState("");
  const [warmth, setWarmth] = useState(3);
  const [formality, setFormality] = useState(3);
  const [rainOk, setRainOk] = useState(true);
  const [seasons, setSeasons] = useState<Season[]>(["spring", "fall"]);
  const [styleNote, setStyleNote] = useState("");

  if (!open) return null;

  function resetAll() {
    setOriginalUrl(null);
    setCutoutUrl(null);
    setUseCutout(true);
    setCutoutLoading(false);
    setCutoutProgress(0);
    setCutoutLabel("");
    setCutoutError("");
    setAnalyzing(false);
    setAiNotice("");
    setSaving(false);
    setError("");
    setName("");
    setCategory("top");
    setSubCategory("");
    setColor("");
    setWarmth(3);
    setFormality(3);
    setRainOk(true);
    setSeasons(["spring", "fall"]);
    setStyleNote("");
  }

  function handleClose() {
    if (saving) return;
    resetAll();
    onClose();
  }

  async function runAiAnalysis(dataUrl: string) {
    setAnalyzing(true);
    setAiNotice("");
    try {
      const res = await fetch("/api/analyze-clothing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiNotice(data.error || "AI 분석에 실패해 기본값으로 표시합니다.");
        return;
      }
      const a = data.analysis;
      setName(a.name || "");
      setCategory(a.category || "top");
      setSubCategory(a.sub_category || "");
      setColor(a.color || "");
      setWarmth(a.warmth || 3);
      setFormality(a.formality || 3);
      setRainOk(Boolean(a.rain_ok));
      setSeasons(a.seasons?.length ? a.seasons : ["spring", "fall"]);
      setStyleNote(a.style_note || "");
      setAiNotice(
        a.usedAI
          ? "Gemini AI가 옷 정보를 자동으로 입력했습니다. 필요한 부분만 수정하세요."
          : "Gemini API 키가 아직 없어 기본값이 채워졌습니다. 직접 수정해 저장할 수 있어요."
      );
    } catch {
      setAiNotice("AI 분석 요청 중 오류가 발생했습니다. 직접 입력해 주세요.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setError("");
    setCutoutError("");
    setCutoutUrl(null);

    try {
      const compressedOriginal = await compressImageToDataUrl(file, 960, 0.86);
      setOriginalUrl(compressedOriginal);
      setUseCutout(false);

      // Run AI analysis immediately using compressed original while cutout runs in parallel
      const aiPromise = runAiAnalysis(compressedOriginal);

      // Run client-side background removal
      setCutoutLoading(true);
      setCutoutProgress(5);
      setCutoutLabel("배경 제거 준비 중...");
      try {
        const cutout = await removeBackgroundInBrowser(file, (pct, lbl) => {
          setCutoutProgress(pct);
          setCutoutLabel(lbl);
        });
        setCutoutUrl(cutout);
        setUseCutout(true);
      } catch (bgErr) {
        console.warn("Background removal fallback:", bgErr);
        setCutoutError(
          "자동 누끼를 처리하지 못해 원본 사진으로 준비했습니다."
        );
        setUseCutout(false);
      } finally {
        setCutoutLoading(false);
      }

      await aiPromise;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "사진을 불러오지 못했습니다."
      );
    }
  }

  function toggleSeason(s: Season) {
    setSeasons((prev) =>
      prev.includes(s)
        ? prev.length > 1
          ? prev.filter((item) => item !== s)
          : prev
        : [...prev, s]
    );
  }

  async function handleSave() {
    const finalImage = useCutout && cutoutUrl ? cutoutUrl : originalUrl;
    if (!finalImage) {
      setError("먼저 옷 사진을 선택해 주세요.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/clothes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: finalImage,
          name: name.trim() || `${color} ${subCategory || CATEGORY_LABELS[category]}`.trim(),
          category,
          sub_category: subCategory,
          color,
          warmth,
          formality,
          rain_ok: rainOk,
          seasons,
          style_note: styleNote,
          status: "available",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "저장에 실패했습니다.");
        return;
      }
      onAdded(data.item);
      resetAll();
      onClose();
    } catch {
      setError("저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }

  const previewUrl = useCutout && cutoutUrl ? cutoutUrl : originalUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
      <div className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-[#FAF9F6] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
          <h2 className="text-base font-bold text-zinc-900">새 옷 등록하기</h2>
          <button
            onClick={handleClose}
            className="rounded-full p-1.5 text-zinc-500 transition hover:bg-stone-100"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            handleFileSelected(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFileSelected(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {!originalUrl ? (
            <div className="space-y-3 py-6">
              <p className="text-center text-sm text-zinc-600">
                옷을 바닥이나 침대에 펼쳐놓고 찍으면
                <br />
                <span className="font-semibold text-zinc-900">
                  자동 배경 제거(누끼) + AI 자동 분류
                </span>
                가 실행됩니다.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-stone-300 bg-white py-8 text-zinc-800 transition hover:border-zinc-900 active:scale-[0.98]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-white">
                    <Camera className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-semibold">카메라로 촬영</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-stone-300 bg-white py-8 text-zinc-800 transition hover:border-zinc-900 active:scale-[0.98]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-zinc-800">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-semibold">앨범에서 선택</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Preview Card */}
              <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-[radial-gradient(#e7e5e0_1px,transparent_1px)] [background-size:12px_12px] bg-stone-100">
                <div className="flex h-56 items-center justify-center p-4">
                  {previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="옷 미리보기"
                      className="max-h-full max-w-full object-contain drop-shadow-md"
                    />
                  )}
                </div>

                {/* Cutout progress overlay */}
                {cutoutLoading && (
                  <div className="absolute inset-x-3 bottom-3 rounded-xl bg-zinc-900/85 px-3.5 py-2.5 text-white backdrop-blur-sm">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Scissors className="h-3.5 w-3.5 animate-pulse text-amber-300" />
                        {cutoutLabel}
                      </span>
                      <span>{cutoutProgress}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${cutoutProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Cutout vs Original Toggle */}
                {!cutoutLoading && (
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur-sm"
                    >
                      사진 다시 선택
                    </button>

                    {cutoutUrl && (
                      <div className="flex rounded-full bg-white/90 p-0.5 shadow-sm backdrop-blur-sm">
                        <button
                          type="button"
                          onClick={() => setUseCutout(true)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                            useCutout
                              ? "bg-zinc-900 text-white"
                              : "text-zinc-600"
                          }`}
                        >
                          누끼
                        </button>
                        <button
                          type="button"
                          onClick={() => setUseCutout(false)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                            !useCutout
                              ? "bg-zinc-900 text-white"
                              : "text-zinc-600"
                          }`}
                        >
                          원본
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {cutoutError && (
                <p className="text-xs text-amber-700">{cutoutError}</p>
              )}

              {/* AI Status Banner */}
              {analyzing ? (
                <div className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-xs font-medium text-indigo-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  AI가 옷 종류, 색상, 보온성, 격식도를 자동 분석하고 있어요...
                </div>
              ) : (
                aiNotice && (
                  <div className="flex items-start gap-2 rounded-xl bg-stone-100 px-3.5 py-2.5 text-xs text-zinc-600">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{aiNotice}</span>
                  </div>
                )
              )}

              {/* Form Fields */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    옷 이름 (별칭)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="예: 네이비 울 트렌치코트"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900"
                  />
                </div>

                {/* Category Chips */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    카테고리
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_ORDER.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          category === cat
                            ? "bg-zinc-900 text-white"
                            : "border border-stone-200 bg-white text-zinc-700"
                        }`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subcategory & Color */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                      세부 종류
                    </label>
                    <input
                      type="text"
                      value={subCategory}
                      onChange={(e) => setSubCategory(e.target.value)}
                      placeholder="예: 니트, 슬랙스"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                      메인 색상
                    </label>
                    <input
                      type="text"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="예: 아이보리, 블랙"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>

                {/* Warmth Slider */}
                <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-700">
                      보온성 / 두께감
                    </label>
                    <span className="text-xs font-semibold text-amber-700">
                      {WARMTH_LABELS[warmth]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={warmth}
                    onChange={(e) => setWarmth(Number(e.target.value))}
                    className="mt-2 w-full accent-zinc-900"
                  />
                </div>

                {/* Formality Slider */}
                <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-700">
                      격식도 (TPO)
                    </label>
                    <span className="text-xs font-semibold text-indigo-700">
                      {FORMALITY_LABELS[formality]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={formality}
                    onChange={(e) => setFormality(Number(e.target.value))}
                    className="mt-2 w-full accent-zinc-900"
                  />
                </div>

                {/* Seasons & Rain OK */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(["spring", "summer", "fall", "winter"] as Season[]).map(
                      (s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => toggleSeason(s)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                            seasons.includes(s)
                              ? "bg-zinc-900 text-white"
                              : "border border-stone-200 bg-white text-zinc-500"
                          }`}
                        >
                          {SEASON_LABELS[s]}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRainOk((v) => !v)}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      rainOk
                        ? "bg-sky-50 text-sky-700 border border-sky-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    <CloudRain className="h-3.5 w-3.5" />
                    {rainOk ? "비 오는 날 OK" : "비 오는 날 비추"}
                  </button>
                </div>

                {/* Style Note */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    스타일 메모
                  </label>
                  <textarea
                    rows={2}
                    value={styleNote}
                    onChange={(e) => setStyleNote(e.target.value)}
                    placeholder="소재, 핏, 잘 어울리는 스타일 메모"
                    className="w-full resize-none rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        {originalUrl && (
          <div className="border-t border-stone-200 bg-white px-5 py-3.5 pb-safe">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || cutoutLoading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3.5 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-45"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  옷장에 저장 중...
                </>
              ) : cutoutLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  배경 제거 마무리 중...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  내 옷장에 저장하기
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
