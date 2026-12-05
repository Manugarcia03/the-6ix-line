"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { Download, Link2, Copy, Check, Share2, Loader2 } from "lucide-react";
import { supabase, publicUrl } from "@/lib/supabase";
import type { Photo } from "@/lib/types";
import { SOCIAL_RATIOS, RatioId, APP_NAME } from "@/lib/config";
import { cropToRatio, downloadBlob, extFor, loadImage, OutFormat, formatBytes } from "@/lib/image";

export default function TransferPage() {
  return <Suspense><TransferInner /></Suspense>;
}

function TransferInner() {
  const params = useSearchParams();
  const [ids, setIds] = useState<string[]>(() => (params.get("ids") ?? "").split(",").filter(Boolean));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [recent, setRecent] = useState<Photo[]>([]);
  const [ratio, setRatio] = useState<RatioId>("4:5");
  const [fmt, setFmt] = useState<OutFormat>("image/jpeg");
  const [quality, setQuality] = useState(0.85);
  const [focus, setFocus] = useState(0.5);
  const [busy, setBusy] = useState(false);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [share, setShare] = useState<{ url: string; qr: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!ids.length) {
      supabase.from("photos").select("*").order("created_at", { ascending: false }).limit(24).then(({ data }) => setRecent((data as Photo[]) ?? []));
      setPhotos([]);
      return;
    }
    supabase.from("photos").select("*").in("id", ids).then(({ data }) => {
      const list = (data as Photo[]) ?? [];
      setPhotos(ids.map((id) => list.find((p) => p.id === id)).filter(Boolean) as Photo[]);
    });
  }, [ids]);

  const r = SOCIAL_RATIOS.find((x) => x.id === ratio) ?? null;

  // live size estimate for the first photo
  useEffect(() => {
    if (!photos[0]) return;
    let off = false;
    const t = setTimeout(async () => {
      try {
        const img = await loadImage(publicUrl(photos[0].storage_path));
        const b = await cropToRatio(img, r, fmt, quality, focus);
        if (!off) setEstimate(b.size);
      } catch { if (!off) setEstimate(null); }
    }, 300);
    return () => { off = true; clearTimeout(t); };
  }, [photos, r, fmt, quality, focus]);

  const downloadAll = async () => {
    setBusy(true);
    for (const [i, p] of photos.entries()) {
      try {
        const img = await loadImage(publicUrl(p.storage_path));
        const blob = await cropToRatio(img, r, fmt, quality, focus);
        downloadBlob(blob, `6ixline-${ratio.replace(":", "x")}-${i + 1}.${extFor(fmt)}`);
        await new Promise((res) => setTimeout(res, 350));
      } catch {}
    }
    setBusy(false);
  };

  const makeTicket = async () => {
    setBusy(true);
    const { data, error } = await supabase.from("shares").insert({ photo_ids: photos.map((p) => p.id), ratio, format: extFor(fmt) }).select("id").single();
    setBusy(false);
    if (error || !data) return alert(error?.message ?? "Could not create link");
    const url = `${window.location.origin}/t/${data.id}`;
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#17120f", light: "#faf7f2" } });
    setShare({ url, qr });
  };

  const nativeShare = async () => {
    if (!share) return;
    if (navigator.share) await navigator.share({ title: APP_NAME, text: "Photos from the ride", url: share.url }).catch(() => {});
    else { await navigator.clipboard.writeText(share.url); setCopied(true); }
  };

  const aspect = r ? `${r.w}/${r.h}` : undefined;
  const selected = useMemo(() => new Set(ids), [ids]);

  if (!ids.length) {
    return (
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 md:px-8 md:pt-8">
        <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Transfer</h1>
        <p className="mt-1 text-sm text-muted">Pick photos to crop for socials, convert, or share as a link.</p>
        {recent.length === 0 ? (
          <div className="card mt-8 p-10 text-center text-sm text-muted">No photos yet. <Link href="/board" className="underline">Board some first.</Link></div>
        ) : (
          <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {recent.map((p) => (
              <button key={p.id} onClick={() => setIds([p.id])} className="aspect-square overflow-hidden rounded-xl bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 md:px-8 md:pt-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Transfer</h1>
          <p className="mt-1 text-sm text-muted">{photos.length} photo{photos.length === 1 ? "" : "s"} · crop, convert, share</p>
        </div>
        <Link href="/" className="text-xs underline">Add more from the Map</Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <div key={p.id} className="relative overflow-hidden rounded-xl bg-surface" style={{ aspectRatio: aspect ?? (p.width && p.height ? `${p.width}/${p.height}` : "1") }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt="" className="h-full w-full object-cover" style={{ objectPosition: `50% ${focus * 100}%` }} />
              <button onClick={() => setIds(ids.filter((x) => x !== p.id && selected.has(x)))} className="absolute right-1.5 top-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[10px]">Remove</button>
            </div>
          ))}
        </div>

        <aside className="card h-fit space-y-5 p-5">
          <div>
            <p className="label mb-2">Social ratio</p>
            <div className="grid grid-cols-5 gap-1.5">
              {[...SOCIAL_RATIOS, { id: "original" as const, w: 0, h: 0, label: "Original", hint: "No crop" }].map((x) => (
                <button key={x.id} onClick={() => setRatio(x.id)} title={x.hint}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-[10px] ${ratio === x.id ? "border-cream bg-raised" : "border-hair text-muted"}`}>
                  <span className="block border-2 border-current" style={x.w ? { width: 18 * Math.min(1, x.w / x.h), height: 18 * Math.min(1, x.h / x.w) } : { width: 14, height: 14, borderStyle: "dashed" }} />
                  <span className="font-mono">{x.id === "original" ? "Orig" : x.id}</span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">{SOCIAL_RATIOS.find((x) => x.id === ratio)?.hint ?? "Keeps the full frame"}</p>
          </div>
          {r && (
            <div>
              <p className="label mb-2">Crop position</p>
              <input type="range" min={0} max={1} step={0.05} value={focus} onChange={(e) => setFocus(+e.target.value)} className="w-full accent-[var(--color-sun)]" />
            </div>
          )}
          <div>
            <p className="label mb-2">Format</p>
            <div className="grid grid-cols-3 rounded-full border border-hair p-1 text-xs">
              {(["image/jpeg", "image/png", "image/webp"] as OutFormat[]).map((t) => (
                <button key={t} onClick={() => setFmt(t)} className={`rounded-full py-1.5 ${fmt === t ? "bg-cream text-ink" : "text-muted"}`}>{extFor(t).toUpperCase()}</button>
              ))}
            </div>
          </div>
          {fmt !== "image/png" && (
            <div>
              <p className="label mb-2 flex justify-between"><span>Compression</span><span className="font-mono normal-case">{Math.round(quality * 100)}%</span></p>
              <input type="range" min={0.4} max={1} step={0.05} value={quality} onChange={(e) => setQuality(+e.target.value)} className="w-full accent-[var(--color-sun)]" />
            </div>
          )}
          <p className="font-mono text-[11px] text-muted">≈ {formatBytes(estimate)} per photo</p>
          <div className="space-y-2 border-t border-hair pt-4">
            <button onClick={downloadAll} disabled={busy || !photos.length} className="btn-cream w-full">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Download {photos.length}
            </button>
            <button onClick={makeTicket} disabled={busy || !photos.length} className="btn-red w-full"><Link2 size={15} /> Make a transfer ticket</button>
          </div>
          {share && (
            <div className="rounded-xl bg-cream p-4 text-ink">
              <div className="flex items-center justify-between"><span className="font-display font-bold">Transfer ticket</span><span className="font-mono text-[10px]">{share.url.split("/t/")[1]}</span></div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={share.qr} alt="QR code" className="mx-auto my-3 w-40" />
              <div className="flex gap-2">
                <button onClick={async () => { await navigator.clipboard.writeText(share.url); setCopied(true); }} className="btn flex-1 border border-ink/20 !py-1.5 text-xs">
                  {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copied" : "Copy link"}
                </button>
                <button onClick={nativeShare} className="btn flex-1 bg-ink !py-1.5 text-xs text-cream"><Share2 size={13} /> Share</button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
