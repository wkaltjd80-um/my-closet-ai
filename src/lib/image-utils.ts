"use client";

/**
 * Resize an image Blob/File in the browser and convert to lightweight WebP data URL.
 * Keeps alpha transparency intact for background-removed cutouts.
 */
export async function compressImageToDataUrl(
  input: Blob | File,
  maxDimension = 900,
  quality = 0.84
): Promise<string> {
  const bitmapUrl = URL.createObjectURL(input);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("이미지를 불러올 수 없습니다."));
      el.src = bitmapUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 초기화 실패");

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const webp = canvas.toDataURL("image/webp", quality);
    if (webp.startsWith("data:image/webp")) {
      return webp;
    }
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

/**
 * Runs on-device background removal in the browser using @imgly/background-removal.
 * Completely free with zero server/API cost.
 */
export async function removeBackgroundInBrowser(
  file: Blob | File,
  onProgress?: (percent: number, label: string) => void
): Promise<string> {
  onProgress?.(10, "누끼 모델 불러오는 중...");
  const { removeBackground } = await import("@imgly/background-removal");

  const resultBlob = await removeBackground(file, {
    progress: (key: string, current: number, total: number) => {
      if (!total) return;
      const ratio = Math.min(1, Math.max(0, current / total));
      if (key.includes("fetch")) {
        onProgress?.(
          Math.round(10 + ratio * 45),
          "AI 누끼 모델 준비 중 (최초 1회)..."
        );
      } else {
        onProgress?.(Math.round(55 + ratio * 38), "옷 배경 깔끔하게 제거 중...");
      }
    },
  });

  onProgress?.(95, "이미지 최적화 중...");
  const dataUrl = await compressImageToDataUrl(resultBlob, 900, 0.88);
  onProgress?.(100, "누끼 완료!");
  return dataUrl;
}
