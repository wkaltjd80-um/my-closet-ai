"use client";

import { useState } from "react";
import { Lock, Shirt, ArrowRight } from "lucide-react";

interface PinLockScreenProps {
  onUnlocked: () => void;
}

export default function PinLockScreen({ onUnlocked }: PinLockScreenProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pin.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "PIN이 일치하지 않습니다.");
        setPin("");
        return;
      }
      onUnlocked();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 text-amber-300 shadow-lg">
          <Shirt className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          내 옷장 AI
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500">
          개인 전용 공간입니다. 설정한 PIN을 입력해 주세요.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-xs space-y-4">
        <div className="relative">
          <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN 입력"
            className="w-full rounded-2xl border border-stone-200 bg-white py-3.5 pl-11 pr-4 text-center text-lg font-semibold tracking-[0.3em] text-zinc-900 outline-none transition focus:border-zinc-900"
          />
        </div>

        {error && (
          <p className="text-center text-xs font-medium text-rose-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !pin.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3.5 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
        >
          {loading ? "확인 중..." : "옷장 열기"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
