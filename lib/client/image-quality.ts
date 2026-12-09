export function isHeicFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return (
    type === "image/heic" ||
    type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

/** Converts mobile HEIC/HEIF photos into browser-standard JPEG files before upload. */
export async function normalizeUploadFile(file: File): Promise<File> {
  if (!isHeicFile(file)) {
    return file;
  }

  const heic2anyModule = await import("heic2any");
  const convert = heic2anyModule.default;
  const result = await convert({
    blob: file,
    toType: "image/jpeg",
    quality: 0.9,
  });

  const blob = Array.isArray(result) ? result[0] : result;
  if (!blob) {
    return file;
  }

  const nextName = file.name.replace(/\.(heic|heif)$/i, ".jpg");
  return new File([blob], nextName, { type: "image/jpeg" });
}

/** Checks basic brightness and edge contrast on a small canvas to flag dark or blurry photos. */
export async function assessImageReadability(file: File): Promise<boolean> {
  if (!file.type.startsWith("image/")) {
    return false;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const targetWidth = 160;
    const scale = targetWidth / Math.max(1, img.width);
    const width = Math.max(32, Math.round(img.width * scale));
    const height = Math.max(32, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    ctx.drawImage(img, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);

    let luminanceSum = 0;
    let laplacianSum = 0;
    let laplacianSqSum = 0;
    let samples = 0;

    const lumaAt = (x: number, y: number): number => {
      const idx = (y * width + x) * 4;
      const r = data[idx] ?? 0;
      const g = data[idx + 1] ?? 0;
      const b = data[idx + 2] ?? 0;
      return 0.299 * r + 0.587 * g + 0.114 * b;
    };

    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const center = lumaAt(x, y);
        luminanceSum += center;
        const lap =
          lumaAt(x - 1, y) +
          lumaAt(x + 1, y) +
          lumaAt(x, y - 1) +
          lumaAt(x, y + 1) -
          4 * center;
        laplacianSum += lap;
        laplacianSqSum += lap * lap;
        samples += 1;
      }
    }

    if (samples === 0) return false;
    const meanBrightness = luminanceSum / samples;
    const meanLap = laplacianSum / samples;
    const lapVariance = laplacianSqSum / samples - meanLap * meanLap;

    const tooDark = meanBrightness < 55;
    const tooBlurry = lapVariance < 45;
    return tooDark || tooBlurry;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
