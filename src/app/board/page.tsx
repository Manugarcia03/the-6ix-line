"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, X, Check, Loader2, Sparkles, Ticket } from "lucide-react";
import { supabase, publicUrl, BUCKET } from "@/lib/supabase";
import { useLines, useProfile, useStops } from "@/lib/useData";
import { fileToImage, resizeImage, formatBytes, OutFormat } from "@/lib/image";
import { EVENT_NAME } from "@/lib/config";
import { tagLocally } from "@/lib/localTagger";

type Item = { id: string; file: File; preview: string; status: "ready" | "uploading" | "tagging" | "done" | "error"; tags?: string[]; title?: string; err?: string; outSize?: number };
type Quality = "original" | "high" | "compressed";
const QUALITY: Record<Quality, { edge: number; q: number; label: string; hint: string }> = {
  original: { edge: 99999, q: 0.95, label: "Original", hint: "Full size" },
  high: { edge: 3000, q: 0.88, label: "High", hint: "Up to 3000px" },
  compressed: { edge: 1600, q: 0.72, label: "Compressed", hint: "Saves data" },
};

function timeTags(d: Date) {
  const h = d.getHours();
  return [h >= 22 || h < 5 ? "late night" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"];
}

export default function BoardPage() {
  const stops = useStops().filter((s) => s.position < 99);
  const lines = useLines();
  const [profile, saveProfile] = useProfile();
  const [items, setItems] = useState<Item[]>([]);
  const [stopId, setStopId] = useState<number | null>(null);
  const [quality, setQuality] = useState<Quality>("high");
  const [format, setFormat] = useState<"keep" | "jpeg" | "png" | "webp">("jpeg");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const add = (files: FileList | null) => {
    if (!files) return;
    const next = Array.from(files).filter((f) => f.type.startsWith("image/")).map((file) => ({
      id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), status: "ready" as const,
    }));
    setItems((it) => [...it, ...next]);
  };
  const patch = (id: string, p: Partial<Item>) => setItems((it) => it.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const board = async () => {
    setBusy(true);
    const stop = stops.find((s) => s.id === stopId);
    const line = lines.find((l) => l.letter === profile.line);
    for (const it of items.filter((x) => x.status === "ready" || x.status === "error")) {
      try {
        patch(it.id, { status: "uploading" });
        const { img } = await fileToImage(it.file);
        const srcType = it.file.type as OutFormat;
        const outType: OutFormat = format === "keep"
          ? (["image/jpeg", "image/png", "image/webp"].includes(srcType) ? srcType : "image/jpeg")
          : (`image/${format}` as OutFormat);
        const q = QUALITY[quality];
        const main = quality === "original" && format === "keep" && ["image/jpeg", "image/png", "image/webp"].includes(srcType)
          ? { blob: it.file as Blob, width: img.naturalWidth, height: img.naturalHeight }
          : await resizeImage(img, q.edge, outType, q.q);
        const thumb = await resizeImage(img, 640, "image/webp", 0.75);
        const ext = outType.split("/")[1].replace("jpeg", "jpg");
        const base = `${new Date().toISOString().slice(0, 10)}/${it.id}`;
        const up1 = await supabase.storage.from(BUCKET).upload(`${base}.${ext}`, main.blob, { contentType: main.blob.type || outType });
        if (up1.error) throw up1.error;
        const up2 = await supabase.storage.from(BUCKET).upload(`${base}_thumb.webp`, thumb.blob, { contentType: "image/webp" });
        const taken = new Date(it.file.lastModified || Date.now());
        const autoTags = [...(stop ? [stop.name.toLowerCase()] : []), ...(line ? [line.team.toLowerCase()] : []), ...timeTags(taken)];
        patch(it.id, { status: "tagging", outSize: main.blob.size });
        let ai: { tags: string[]; title: string | null } = { tags: [], title: null };
        try {
          const r = await fetch("/api/tag", { method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ imageUrl: publicUrl(up2.error ? `${base}.${ext}` : `${base}_thumb.webp`), context: `${EVENT_NAME}${stop ? `, ${stop.name}` : ""}` }) });
          ai = await r.json();
        } catch {}
        if (!ai.tags?.length) ai.tags = await tagLocally(img);
        const tags = [...new Set([...(ai.tags ?? []), ...autoTags])].slice(0, 30);
        const { error } = await supabase.from("photos").insert({
          storage_path: `${base}.${ext}`, thumb_path: up2.error ? null : `${base}_thumb.webp`,
          title: ai.title ?? it.file.name.replace(/\.[^.]+$/, "").slice(0, 120), tags,
          stop_id: stopId, route: profile.line || null, uploader_name: profile.name || null,
          width: main.width, height: main.height, format: outType.split("/")[1], size_bytes: main.blob.size,
          taken_at: taken.toISOString(),
        });
        if (error) throw error;
        patch(it.id, { status: "done", tags, title: ai.title ?? undefined });
      } catch (e) {
        patch(it.id, { status: "error", err: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e) });
      }
    }
    setBusy(false);
  };

  const pending = items.filter((x) => x.status === "ready" || x.status === "error").length;
  const done = items.filter((x) => x.status === "done").length;
  const totalIn = items.reduce((a, b) => a + b.file.size, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 md:px-8 md:pt-8">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Board</h1>
      <p className="mt-1 text-sm text-muted">Drop your photos. AI tags them, then they show up on the Map.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <button onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
            className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${drag ? "border-sun bg-sun/10" : "border-hair hover:border-muted"}`}>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-sun text-ink"><ImagePlus size={22} /></span>
            <span className="font-display text-lg font-semibold">Tap to choose photos</span>
            <span className="text-xs text-muted">or drag them here · JPEG, PNG, WebP · up to 15 MB each</span>
          </button>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />

          {items.length > 0 && (
            <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((it) => (
                <div key={it.id} className="relative aspect-square overflow-hidden rounded-xl bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.preview} alt="" className={`h-full w-full object-cover ${it.status === "done" ? "" : "opacity-80"}`} />
                  {it.status === "ready" && <button onClick={() => setItems((x) => x.filter((y) => y.id !== it.id))} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/80"><X size={12} /></button>}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 p-2 text-[10px]">
                    {it.status === "uploading" && <span className="flex items-center gap-1"><Loader2 size={11} className="animate-spin" /> Boarding…</span>}
                    {it.status === "tagging" && <span className="flex items-center gap-1 text-sun"><Sparkles size={11} /> AI tagging…</span>}
                    {it.status === "done" && <span className="line-clamp-2"><Check size={11} className="mr-1 inline text-go" />{it.tags?.slice(0, 4).join(" · ")}</span>}
                    {it.status === "error" && <span className="line-clamp-2 text-signal">{it.err}</span>}
                    {it.status === "ready" && <span className="text-muted">{formatBytes(it.file.size)}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="card h-fit space-y-5 p-5">
          <div>
            <p className="label mb-2">Your ticket</p>
            <input value={profile.name} onChange={(e) => saveProfile({ ...profile, name: e.target.value })} placeholder="Your name"
              className="w-full rounded-lg border border-hair bg-ink px-3 py-2 text-sm outline-none focus:border-muted" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lines.map((l) => (
                <button key={l.id} className="chip" data-on={profile.line === l.letter} onClick={() => saveProfile({ ...profile, line: profile.line === l.letter ? "" : l.letter })}>
                  <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />{l.team}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label mb-2">Which stop?</p>
            <div className="flex flex-wrap gap-1.5">
              {stops.map((s) => <button key={s.id} className="chip" data-on={stopId === s.id} onClick={() => setStopId(stopId === s.id ? null : s.id)}>{s.name}</button>)}
            </div>
          </div>
          <div>
            <p className="label mb-2">Quality</p>
            <div className="grid grid-cols-3 rounded-full border border-hair p-1 text-xs">
              {(Object.keys(QUALITY) as Quality[]).map((k) => (
                <button key={k} onClick={() => setQuality(k)} className={`rounded-full py-1.5 ${quality === k ? "bg-cream text-ink" : "text-muted"}`}>{QUALITY[k].label}</button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">{QUALITY[quality].hint}</p>
          </div>
          <div>
            <p className="label mb-2">Save as</p>
            <div className="flex flex-wrap gap-1.5">
              {(["keep", "jpeg", "png", "webp"] as const).map((k) => <button key={k} className="chip" data-on={format === k} onClick={() => setFormat(k)}>{k === "keep" ? "Keep original" : k.toUpperCase()}</button>)}
            </div>
          </div>
          <div className="border-t border-hair pt-4">
            {items.length > 0 && <p className="mb-3 font-mono text-[11px] text-muted">{items.length} photos · {formatBytes(totalIn)} in</p>}
            {done > 0 && pending === 0 && !busy ? (
              <Link href="/" className="btn-cream w-full"><Ticket size={15} /> See {done} on the Map</Link>
            ) : (
              <button disabled={!pending || busy} onClick={board} className="btn-red w-full">
                {busy ? <><Loader2 size={15} className="animate-spin" /> Boarding {done}/{items.length}</> : <>Board {pending || ""} photos</>}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
