export type OutFormat = "image/jpeg" | "image/png" | "image/webp";

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

export async function fileToImage(file: File) {
  const url = URL.createObjectURL(file);
  const img = await loadImage(url);
  return { img, url };
}

function canvasBlob(c: HTMLCanvasElement, type: OutFormat, quality: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), type, quality));
}

/** Resize so the long edge is <= maxEdge, re-encode. */
export async function resizeImage(img: HTMLImageElement, maxEdge: number, type: OutFormat, quality: number) {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return { blob: await canvasBlob(c, type, quality), width: w, height: h };
}

/** Crop to ratio around a focal point (0..1 each axis), export. Re-encoding drops EXIF/GPS. */
export async function cropToRatio(
  img: HTMLImageElement,
  ratio: { w: number; h: number } | null,
  type: OutFormat,
  quality: number,
  focus: { x: number; y: number } | number = 0.5,
  maxEdge = 2160,
  frame?: { color: string; label: string },
) {
  const f = typeof focus === "number" ? { x: 0.5, y: focus } : focus;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (ratio) {
    const target = ratio.w / ratio.h;
    if (iw / ih > target) {
      sw = Math.round(ih * target);
      sx = Math.round((iw - sw) * f.x);
    } else {
      sh = Math.round(iw / target);
      sy = Math.round((ih - sh) * f.y);
    }
  }
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const c = document.createElement("canvas");
  c.width = Math.round(sw * scale);
  c.height = Math.round(sh * scale);
  const ctx = c.getContext("2d")!;
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
  }
  if (frame) {
    const b = Math.round(c.width * 0.035);
    const bottom = Math.round(b * 2.6);
    ctx.fillStyle = frame.color;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, sx, sy, sw, sh, b, b, c.width - 2 * b, c.height - b - bottom);
    ctx.fillStyle = "#17120f";
    ctx.font = `bold ${Math.round(bottom * 0.42)}px "Space Grotesk", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(frame.label, b, c.height - bottom / 2);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  }
  return canvasBlob(c, type, quality);
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function formatBytes(n?: number | null) {
  if (!n) return "–";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function extFor(type: OutFormat) {
  return type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
}
