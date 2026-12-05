import type { Photo } from "./types";

export type Sort = "newest" | "oldest" | "liked";
export type TimeOfDay = "morning" | "afternoon" | "evening" | "late";
export type Filters = {
  sort: Sort;
  stops: number[];
  times: TimeOfDay[];
  lines: string[];
  mine: boolean;
  tags: string[];
  shapes: ("landscape" | "portrait" | "square")[];
  ratios: string[];
  formats: string[];
  needsTags: boolean;
};
export const EMPTY_FILTERS: Filters = {
  sort: "newest", stops: [], times: [], lines: [], mine: false, tags: [], shapes: [], ratios: [], formats: [], needsTags: false,
};

export function countActive(f: Filters) {
  return f.stops.length + f.times.length + f.lines.length + f.tags.length + f.shapes.length + f.ratios.length + f.formats.length + (f.mine ? 1 : 0) + (f.needsTags ? 1 : 0) + (f.sort !== "newest" ? 1 : 0);
}

export function timeOfDay(iso: string | null): TimeOfDay {
  const h = iso ? new Date(iso).getHours() : 12;
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 22) return "evening";
  return "late";
}

const RATIO_VAL: Record<string, number> = { "1:1": 1, "4:5": 0.8, "9:16": 0.5625, "16:9": 1.7778 };
/** A photo "fits" a social ratio if cropping loses less than 20% of it. */
export function fitsRatio(p: Photo, r: string) {
  if (!p.width || !p.height) return false;
  const a = p.width / p.height;
  const t = RATIO_VAL[r];
  return Math.min(a, t) / Math.max(a, t) >= 0.8;
}

export function clientFilter(photos: Photo[], f: Filters, me: { userId: string | null; name: string }) {
  return photos.filter((p) => {
    if (f.times.length && !f.times.includes(timeOfDay(p.taken_at ?? p.created_at))) return false;
    if (f.ratios.length && !f.ratios.some((r) => fitsRatio(p, r))) return false;
    if (f.mine && !(me.userId ? p.owner_id === me.userId : me.name && p.uploader_name === me.name)) return false;
    if (f.needsTags && p.tags.length > 0) return false;
    return true;
  });
}

export function toTsQuery(q: string) {
  const words = q.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
  return words.map((w) => `${w}:*`).join(" & ");
}
