"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { Download, Link2, Check, QrCode, X, Share2, Loader2, ChevronLeft } from "lucide-react";
import { supabase, publicUrl } from "@/lib/supabase";
import type { Photo } from "@/lib/types";
import { SOCIAL_RATIOS, RatioId, APP_NAME } from "@/lib/config";
import { cropToRatio, downloadBlob, extFor, loadImage, OutFormat, formatBytes } from "@/lib/image";
import { useLines, useStops } from "@/lib/useData";
import TicketCard from "@/components/TicketCard";
import { useAuth } from "@/lib/auth";

const PRESETS: { label: string; ratio: RatioId }[] = [
  { label: "Instagram post", ratio: "4:5" }, { label: "Story", ratio: "9:16" }, { label: "Reel cover", ratio: "9:16" },
  { label: "LinkedIn", ratio: "16:9" }, { label: "X post", ratio: "16:9" }, { label: "Devpost", ratio: "16:9" },
];
type Fmt = OutFormat | "original";
const EXPIRY = [{ id: "never", label: "Never" }, { id: "24h", label: "24 hours" }, { id: "7d", label: "7 days" }] as const;

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} aria-pressed={on} className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-sun" : "bg-hair"}`}>
      <span className={`absolute top-1 h-4 w-4 rounded-full transition ${on ? "left-6 bg-ink" : "left-1 bg-cream"}`} />
    </button>
  );
}
function Seg<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-lg bg-ink p-1 text-xs">
      {options.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)} className={`flex-1 rounded-md px-2 py-1.5 ${value === o.id ? "bg-cream font-semibold text-surface" : "text-muted hover:text-cream"}`}>{o.label}</button>
      ))}
    </div>
  );
}

export default function TransferPage() {
  return <Suspense><TransferInner /></Suspense>;
}

function TransferInner() {
  const params = useSearchParams();
  const stops = useStops();
  const lines = useLines();
  const { userId, profile } = useAuth();
  const [visibility, setVisibility] = useState<"public" | "hackers" | "team">("public");
  const [ids, setIds] = useState<string[]>(() => (params.get("ids") ?? "").split(",").filter(Boolean));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [recent, setRecent] = useState<Photo[]>([]);
  const [active, setActive] = useState(0);
  const [ratio, setRatio] = useState<RatioId>("4:5");
  const [preset, setPreset] = useState("Instagram post");
  const [fmt, setFmt] = useState<Fmt>("image/jpeg");
  const [quality, setQuality] = useState(0.82);
  const [compress, setCompress] = useState(true);
  const [frame, setFrame] = useState(false);
  const [expiry, setExpiry] = useState<(typeof EXPIRY)[number]["id"]>("never");
  const [focus, setFocus] = useState<Record<string, { x: number; y: number }>>({});
  const [busy, setBusy] = useState<"" | "zip" | "link">("");
  const [estimate, setEstimate] = useState<{ before: number; after: number } | null>(null);
  const [share, setShare] = useState<{ url: string; qr: string } | null>(null);
  const [toast, setToast] = useState("");
  const [showQr, setShowQr] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);

  useEffect(() => {
    setShare(null);
    if (!ids.length) {
      supabase.from("photos").select("*").order("created_at", { ascending: false }).limit(36).then(({ data }) => setRecent((data as Photo[]) ?? []));
      setPhotos([]);
      return;
    }
    supabase.from("photos").select("*").in("id", ids).then(({ data }) => {
      const list = (data as Photo[]) ?? [];
      setPhotos(ids.map((id) => list.find((p) => p.id === id)).filter(Boolean) as Photo[]);
    });
  }, [ids]);
  useEffect(() => { if (active >= photos.length) setActive(0); }, [photos, active]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);

  const r = SOCIAL_RATIOS.find((x) => x.id === ratio) ?? null;
  const cur = photos[active];
  const f = (cur && focus[cur.id]) || { x: 0.5, y: 0.5 };
  const outType: OutFormat = fmt === "original" ? ((cur?.format === "png" ? "image/png" : cur?.format === "webp" ? "image/webp" : "image/jpeg") as OutFormat) : fmt;
  const maxEdge = compress ? 1600 : 4096;
  const line = lines.find((l) => l.letter === cur?.route);
  const stopCounts = useMemo(() => {
    const c: Record<number, number> = {};
    photos.forEach((p) => p.stop_id && (c[p.stop_id] = (c[p.stop_id] ?? 0) + 1));
    return c;
  }, [photos]);
  const mainStopId = Number(Object.entries(stopCounts).sort((a, b) => b[1] - a[1])[0]?.[0]) || null;
  const mainStop = stops.find((s) => s.id === mainStopId);
  const ticketTitle = `${mainStop?.name ?? "The ride"} · ${photos.length} photo${photos.length === 1 ? "" : "s"}`;

  // crop geometry for overlay
  const crop = useMemo(() => {
    if (!cur?.width || !cur?.height || !r) return null;
    const a = cur.width / cur.height, t = r.w / r.h;
    if (a > t) { const w = t / a; return { left: (1 - w) * f.x, top: 0, width: w, height: 1 }; }
    const h = a / t; return { left: 0, top: (1 - h) * f.y, width: 1, height: h };
  }, [cur, r, f.x, f.y]);
  const outDims = useMemo(() => {
    if (!cur?.width || !cur?.height) return "";
    let w = cur.width, h = cur.height;
    if (r) { const t = r.w / r.h; if (w / h > t) w = Math.round(h * t); else h = Math.round(w / t); }
    const s = Math.min(1, maxEdge / Math.max(w, h));
    return `${Math.round(w * s)} × ${Math.round(h * s)}`;
  }, [cur, r, maxEdge]);

  useEffect(() => {
    if (!cur) return;
    let off = false;
    const t = setTimeout(async () => {
      try {
        const img = await loadImage(publicUrl(cur.storage_path));
        const b = await cropToRatio(img, r, outType, quality, f, maxEdge);
        if (!off) setEstimate({ before: cur.size_bytes ?? 0, after: b.size });
      } catch { if (!off) setEstimate(null); }
    }, 350);
    return () => { off = true; clearTimeout(t); };
  }, [cur, r, outType, quality, f, maxEdge]);

  const render = async (p: Photo) => {
    const img = await loadImage(publicUrl(p.storage_path));
    const l = lines.find((x) => x.letter === p.route);
    const st = stops.find((s) => s.id === p.stop_id);
    return cropToRatio(img, r, outType, quality, focus[p.id] ?? { x: 0.5, y: 0.5 }, maxEdge,
      frame ? { color: l?.color ?? "#F2B705", label: `${APP_NAME} · ${st?.name ?? "On the line"}` } : undefined);
  };

  const downloadZip = async () => {
    setBusy("zip");
    try {
      if (photos.length === 1) {
        downloadBlob(await render(photos[0]), `6ixline-${ratio.replace(":", "x")}.${extFor(outType)}`);
      } else {
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        for (const [i, p] of photos.entries()) zip.file(`6ixline-${String(i + 1).padStart(2, "0")}.${extFor(outType)}`, await render(p));
        downloadBlob(await zip.generateAsync({ type: "blob" }), `the-6ix-line-${ratio.replace(":", "x")}.zip`);
      }
    } finally { setBusy(""); }
  };

  const ensureShare = async () => {
    if (share) return share;
    if (visibility !== "public" && !userId) { setToast("Sign in to share privately"); return null; }
    if (visibility === "team" && !profile.line) { setToast("Pick your team line on Profile first"); return null; }
    setBusy("link");
    const expires_at = expiry === "never" ? null : new Date(Date.now() + (expiry === "24h" ? 864e5 : 7 * 864e5)).toISOString();
    const { data, error } = await supabase.from("shares").insert({ photo_ids: photos.map((p) => p.id), ratio, format: extFor(outType), note: ticketTitle, expires_at, visibility, line: visibility === "team" ? profile.line || null : null }).select("id").single();
    setBusy("");
    if (error || !data) { setToast(error?.message ?? "Could not create link"); return null; }
    const url = `${window.location.origin}/t/${data.id}`;
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#17120f", light: "#faf7f2" } });
    const s = { url, qr };
    setShare(s);
    return s;
  };
  const copyLink = async () => {
    const s = await ensureShare();
    if (!s) return;
    try { await navigator.clipboard.writeText(s.url); setToast("Link copied, ticket sent"); } catch { setToast("Ticket ready"); }
  };
  const nativeShare = async () => {
    const s = await ensureShare();
    if (s && navigator.share) await navigator.share({ title: APP_NAME, text: ticketTitle, url: s.url }).catch(() => {});
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!cur || !crop) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, fx: f.x, fy: f.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !cur || !crop || !previewRef.current) return;
    const box = previewRef.current.getBoundingClientRect();
    const freeX = 1 - crop.width, freeY = 1 - crop.height;
    const nx = freeX > 0 ? drag.current.fx + (e.clientX - drag.current.x) / box.width / freeX : 0.5;
    const ny = freeY > 0 ? drag.current.fy + (e.clientY - drag.current.y) / box.height / freeY : 0.5;
    setFocus((m) => ({ ...m, [cur.id]: { x: Math.min(1, Math.max(0, nx)), y: Math.min(1, Math.max(0, ny)) } }));
  };

  if (!ids.length) {
    return (
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 md:px-8 md:pt-9">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/ticket-bw.svg" alt="" aria-hidden className="pointer-events-none float-right hidden h-24 w-auto rotate-[4deg] md:block" />
        <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] md:text-7xl">Transfer</h1>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Pick photos to crop, convert and share</p>
        {recent.length === 0 ? (
          <div className="card mt-8 p-10 text-center text-sm text-muted">No photos yet. <Link href="/board" className="underline">Board some first.</Link></div>
        ) : (
          <SelectGrid photos={recent} onDone={(sel) => setIds(sel)} />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:px-8 md:pt-9">
      {toast && (
        <div className="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-go/50 bg-surface px-4 py-2.5 text-sm shadow-2xl">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-go text-white"><Check size={12} /></span>{toast}
        </div>
      )}
      <div className="relative flex items-start justify-between gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/ticket-bw.svg" alt="" aria-hidden className="pointer-events-none absolute left-[340px] top-[-6px] hidden h-24 w-auto rotate-[-5deg] opacity-90 xl:block" />
        <div className="flex items-start gap-2">
          <Link href="/map" className="mt-1.5 md:hidden"><ChevronLeft size={22} /></Link>
          <div>
            <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] md:text-7xl">Transfer</h1>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              {mainStop ? `Stop ${mainStop.position} · ${mainStop.name} · ` : ""}{photos.length} photo{photos.length === 1 ? "" : "s"} selected
            </p>
          </div>
        </div>
        <button onClick={() => setIds([])} className="btn-ghost !py-1.5 text-xs">Clear selection</button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {cur && (
            <div ref={previewRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => (drag.current = null)}
              className={`relative mx-auto touch-none select-none overflow-hidden rounded-xl bg-surface ${crop ? "cursor-grab active:cursor-grabbing" : ""}`}
              style={{ aspectRatio: cur.width && cur.height ? `${cur.width}/${cur.height}` : "4/3", maxHeight: "62vh" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={publicUrl(cur.storage_path)} alt={cur.title ?? ""} draggable={false} className="h-full w-full object-contain" />
              {crop && (
                <div className="pointer-events-none absolute border-2 border-sun shadow-[0_0_0_9999px_rgba(10,8,6,0.55)]"
                  style={{ left: `${crop.left * 100}%`, top: `${crop.top * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%` }}>
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">{Array.from({ length: 9 }).map((_, i) => <span key={i} className="border border-white/15" />)}</div>
                  <span className="absolute -left-1 -top-1 h-4 w-4 border-l-4 border-t-4 border-sun" />
                  <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-4 border-r-4 border-sun" />
                </div>
              )}
              <span className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-surface/90 px-3 py-1.5 font-mono text-[11px]">
                {ratio === "original" ? "Original" : ratio} · {outDims}{crop ? " · drag to reframe" : ""}
              </span>
            </div>
          )}

          <p className="label mt-5 mb-2">Selected · {photos.length}</p>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {photos.map((p, i) => (
              <button key={p.id} onClick={() => setActive(i)} className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 md:h-20 md:w-24 ${i === active ? "border-sun" : "border-transparent opacity-80 hover:opacity-100"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
            <Link href="/map" className="grid h-16 w-20 shrink-0 place-items-center rounded-lg bg-surface text-xs text-muted hover:text-cream md:h-20 md:w-24">+ Add</Link>
          </div>

          <div className="mt-5 hidden md:block">
            <TicketCard wide cover={cur ? publicUrl(cur.thumb_path ?? cur.storage_path) : undefined} title={ticketTitle}
              meta={`${line ? `Line ${line.letter} · ${line.team}` : APP_NAME}`} stops={stops} activeStopId={mainStopId}
              lineColor={line?.color} lineLetter={line?.letter} qr={share?.qr} url={share?.url} />
          </div>
        </div>

        <aside className="card h-fit space-y-5 overflow-hidden p-5 lg:sticky lg:top-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ribbon.webp" alt="" aria-hidden className="-mx-5 -mt-5 mb-1 h-12 w-[calc(100%+2.5rem)] object-cover object-[0%_70%]" />
          <h2 className="font-display text-xl font-semibold">Format &amp; share</h2>
          <div>
            <p className="label mb-2">Format for</p>
            <Seg value={ratio} onChange={(v) => { setRatio(v); setPreset(""); setShare(null); }}
              options={[...SOCIAL_RATIOS.map((x) => ({ id: x.id as RatioId, label: x.id })), { id: "original" as RatioId, label: "Orig." }]} />
          </div>
          <div>
            <p className="label mb-2">Presets</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => <button key={p.label} className="chip" data-on={preset === p.label} onClick={() => { setPreset(p.label); setRatio(p.ratio); setShare(null); }}>{p.label}</button>)}
            </div>
          </div>
          <div>
            <p className="label mb-2">Export</p>
            <Seg value={fmt} onChange={setFmt} options={[{ id: "image/jpeg", label: "JPEG" }, { id: "image/png", label: "PNG" }, { id: "image/webp", label: "WebP" }, { id: "original", label: "Original" }]} />
          </div>
          {outType !== "image/png" && (
            <div>
              <p className="mb-2 flex justify-between text-sm"><span>Quality</span><span className="font-mono text-xs text-sunink">{Math.round(quality * 100)}%</span></p>
              <input type="range" min={0.4} max={1} step={0.01} value={quality} onChange={(e) => setQuality(+e.target.value)} className="w-full accent-[var(--color-sun)]" />
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Compress</p>
              <p className="text-xs text-go">
                {estimate && estimate.before ? `${estimate.after < estimate.before ? `Saves ${Math.round((1 - estimate.after / estimate.before) * 100)}% · ` : ""}${formatBytes(estimate.before)} → ${formatBytes(estimate.after)}` : "Resizes to 1600px for fast sharing"}
              </p>
            </div>
            <Toggle on={compress} onChange={setCompress} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm font-medium">Strip location data</p><p className="text-xs text-muted">Exports are re-encoded, so GPS and camera data are removed</p></div>
            <span className="font-mono text-[10px] text-go">ALWAYS ON</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm font-medium">Add ticket frame</p><p className="text-xs text-muted">Wraps each photo in your line color</p></div>
            <Toggle on={frame} onChange={setFrame} />
          </div>
          <div>
            <p className="label mb-2">Who can open it</p>
            <Seg value={visibility} onChange={(v) => { setVisibility(v); setShare(null); }}
              options={[{ id: "public", label: "Public" }, { id: "hackers", label: "Signed-in riders" }, { id: "team", label: profile.line ? `Line ${profile.line}` : "My team" }]} />
            {visibility !== "public" && !userId && <p className="mt-1.5 text-[11px] text-signal"><Link href="/signin" className="underline">Sign in</Link> to share privately.</p>}
            {visibility === "team" && userId && !profile.line && <p className="mt-1.5 text-[11px] text-signal">Pick your team line on <Link href="/profile" className="underline">Profile</Link> first.</p>}
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Link expires</span>
            <select value={expiry} onChange={(e) => { setExpiry(e.target.value as typeof expiry); setShare(null); }} className="rounded-md border border-hair bg-ink px-3 py-1.5 text-xs outline-none">
              {EXPIRY.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </div>
          <div className="space-y-2 pt-1">
            <button onClick={copyLink} disabled={!!busy || !photos.length} className="btn-cream w-full !py-3">
              {busy === "link" ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />} Copy transfer link
            </button>
            <div className="grid grid-cols-[1fr_auto_auto] gap-2">
              <button onClick={downloadZip} disabled={!!busy || !photos.length} className="btn-ghost !py-3">
                {busy === "zip" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {photos.length > 1 ? "Download .zip" : "Download"}
              </button>
              <button onClick={async () => { if (await ensureShare()) setShowQr(true); }} disabled={!!busy} className="btn-ghost !py-3"><QrCode size={16} /> QR</button>
              <button onClick={nativeShare} disabled={!!busy} className="btn-ghost !px-3 !py-3 md:hidden" aria-label="Share"><Share2 size={16} /></button>
            </div>
          </div>
          <div className="md:hidden">
            <TicketCard cover={cur ? publicUrl(cur.thumb_path ?? cur.storage_path) : undefined} title={ticketTitle}
              meta={`${photos.length} photos${line ? ` · Line ${line.letter}` : ""}`} stops={stops} activeStopId={mainStopId}
              lineColor={line?.color} lineLetter={line?.letter} qr={share?.qr} url={share?.url} />
          </div>
        </aside>
      </div>

      {showQr && share && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-6" onClick={() => setShowQr(false)}>
          <div className="w-full max-w-xs" onClick={(e) => e.stopPropagation()}>
            <TicketCard cover={cur ? publicUrl(cur.thumb_path ?? cur.storage_path) : undefined} title={ticketTitle}
              meta={`${photos.length} photos${line ? ` · Line ${line.letter} · ${line.team}` : ""}`} stops={stops} activeStopId={mainStopId}
              lineColor={line?.color} lineLetter={line?.letter} url={share.url} />
            <div className="mt-3 rounded-xl bg-surface p-5">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={share.qr} alt="QR code" className="mx-auto w-48" /></div>
            <button onClick={() => setShowQr(false)} className="btn-ghost mx-auto mt-3 flex"><X size={14} /> Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function SelectGrid({ photos, onDone }: { photos: Photo[]; onDone: (ids: string[]) => void }) {
  const [sel, setSel] = useState<string[]>([]);
  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {photos.map((p) => {
          const on = sel.includes(p.id);
          return (
            <button key={p.id} onClick={() => setSel((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id]))}
              className={`relative aspect-square overflow-hidden rounded-xl bg-surface ${on ? "ring-2 ring-sun" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt="" className={`h-full w-full object-cover ${on ? "opacity-75" : ""}`} />
              {on && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-sun text-xs font-semibold text-white">{sel.indexOf(p.id) + 1}</span>}
            </button>
          );
        })}
      </div>
      {sel.length > 0 && (
        <div className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center justify-between rounded-full border border-hair bg-raised py-2 pl-5 pr-2 shadow-2xl md:bottom-6">
          <span className="text-sm">{sel.length} selected</span>
          <button onClick={() => onDone(sel)} className="btn-cream">Transfer</button>
        </div>
      )}
    </>
  );
}
