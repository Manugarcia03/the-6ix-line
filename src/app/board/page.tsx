"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, X, Check, Loader2, Sparkles, Ticket, Camera, Plus } from "lucide-react";
import { supabase, publicUrl, BUCKET } from "@/lib/supabase";
import { useLines, useProfile, useStops } from "@/lib/useData";
import { fileToImage, resizeImage, formatBytes, OutFormat } from "@/lib/image";
import { EVENT_NAME } from "@/lib/config";
import { tagLocally } from "@/lib/localTagger";

type Item = { id: string; file: File; preview: string; status: "ready" | "uploading" | "tagging" | "done" | "error"; tags?: string[]; title?: string; err?: string; outSize?: number };
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} aria-pressed={on} className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-sun" : "bg-hair"}`}>
      <span className={`absolute top-1 h-4 w-4 rounded-full transition ${on ? "left-6 bg-ink" : "left-1 bg-cream"}`} />
    </button>
  );
}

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
  const [compress, setCompress] = useState(true);
  const [strip, setStrip] = useState(true);
  const [format, setFormat] = useState<"keep" | "jpeg" | "png">("keep");
  const [extraTags, setExtraTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [outBytes, setOutBytes] = useState(0);
  const camera = useRef<HTMLInputElement>(null);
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
        const q = compress ? { edge: 2048, q: 0.8 } : { edge: 99999, q: 0.92 };
        const main = !compress && !strip && format === "keep" && ["image/jpeg", "image/png", "image/webp"].includes(srcType)
          ? { blob: it.file as Blob, width: img.naturalWidth, height: img.naturalHeight }
          : await resizeImage(img, q.edge, outType, q.q);
        const thumb = await resizeImage(img, 640, "image/webp", 0.75);
        const ext = outType.split("/")[1].replace("jpeg", "jpg");
        const base = `${new Date().toISOString().slice(0, 10)}/${it.id}`;
        const up1 = await supabase.storage.from(BUCKET).upload(`${base}.${ext}`, main.blob, { contentType: main.blob.type || outType });
        if (up1.error) throw up1.error;
        const up2 = await supabase.storage.from(BUCKET).upload(`${base}_thumb.webp`, thumb.blob, { contentType: "image/webp" });
        const taken = new Date(it.file.lastModified || Date.now());
        const autoTags = [...extraTags, ...(stop ? [stop.name.toLowerCase()] : []), ...(line ? [line.team.toLowerCase()] : []), ...timeTags(taken)];
        patch(it.id, { status: "tagging", outSize: main.blob.size });
        setOutBytes((b) => b + main.blob.size);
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

  const nextStop = stops.find((s) => s.id === stopId);
  const boardedPct = items.length ? done / items.length : 0;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 md:px-8 md:pt-9">
      <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] md:text-7xl">Board photos</h1>
      <p className="mt-1 text-sm text-muted">Drop your shots on the line. We tag, sort and file them by stop.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-6">
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
            className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition md:py-14 ${drag ? "border-sun bg-sun/10" : "border-hair"}`}>
            <ImagePlus size={30} className="text-sunink" />
            <p className="font-display text-xl font-semibold">Drag photos here</p>
            <p className="text-xs text-muted">JPEG, PNG or WebP · up to 15 MB each</p>
            <div className="mt-1 flex gap-2">
              <button onClick={() => input.current?.click()} className="btn-cream">Browse files</button>
              <button onClick={() => camera.current?.click()} className="btn-ghost"><Camera size={15} /> Use camera</button>
            </div>
          </div>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />

          {items.length > 0 && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-lg font-semibold">{items.length} selected</p>
                {!busy && <button onClick={() => setItems([])} className="text-xs underline">Clear</button>}
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                {items.map((it) => (
                  <div key={it.id} className="relative aspect-square overflow-hidden rounded-xl bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.preview} alt="" className={`h-full w-full object-cover ${it.status === "done" ? "" : "opacity-80"}`} />
                    {it.status === "ready" && <button onClick={() => setItems((x) => x.filter((y) => y.id !== it.id))} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/80"><X size={12} /></button>}
                    {it.status === "done" && <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-sun text-white"><Check size={13} /></span>}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 p-2 text-[10px]">
                      {it.status === "uploading" && <span className="flex items-center gap-1"><Loader2 size={11} className="animate-spin" /> Boarding…</span>}
                      {it.status === "tagging" && <span className="flex items-center gap-1 text-sunink"><Sparkles size={11} /> AI tagging…</span>}
                      {it.status === "done" && <span className="line-clamp-2">{it.tags?.slice(0, 3).map((t) => `#${t.replace(/\s+/g, "-")}`).join(" ")}</span>}
                      {it.status === "error" && <span className="line-clamp-2 text-signal">{it.err}</span>}
                      {it.status === "ready" && <span className="text-muted">{formatBytes(it.file.size)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(busy || done > 0) && (
            <div className="card relative p-5">
              {!busy && done > 0 && pending === 0 && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/brand/ticket-olive.webp" alt="Your Line6ix ticket" className="pointer-events-none mx-auto mb-4 w-full max-w-[320px] rotate-[-4deg] sm:absolute sm:-top-10 sm:right-4 sm:mb-0 sm:w-40 sm:rotate-[8deg]" />
              )}
              <div className="flex flex-wrap items-baseline justify-between gap-2 sm:pr-40">
                <p className="font-display font-semibold">{busy ? "Boarding now" : "Arrived"} · {done} of {items.length} boarded</p>
                <p className="font-mono text-[11px] uppercase tracking-widest text-sunink">Next stop: {nextStop ? `${nextStop.name} album` : "The Map"}</p>
              </div>
              <div className="relative mt-4 h-4">
                <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-hair" />
                <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sun transition-all" style={{ width: `${boardedPct * 100}%` }} />
                {[0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => (
                  <span key={x} className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${x <= boardedPct ? "border-sun bg-sun" : "border-muted bg-ink"}`} style={{ left: `${x * 100}%` }} />
                ))}
                <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-sun bg-ink transition-all" style={{ left: `${boardedPct * 100}%` }} />
              </div>
              <p className="mt-4 text-xs text-muted">{busy ? "Keep this tab open while photos board. Failed ones can be retried." : `${formatBytes(outBytes)} boarded. They're on the Map now.`}</p>
              {!busy && done > 0 && pending === 0 && <Link href="/map" className="btn-cream mt-4"><Ticket size={15} /> See them on the Map</Link>}
            </div>
          )}
        </div>

        <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sunink">Boarding pass · {items.length} photos</p>
          <div>
            <p className="label mb-2">Your name</p>
            <input value={profile.name} onChange={(e) => saveProfile({ ...profile, name: e.target.value })} placeholder="So friends can find your shots"
              className="w-full rounded-lg border border-hair bg-ink px-3 py-2 text-sm outline-none focus:border-muted" />
          </div>
          <div>
            <p className="label mb-2">Get off at</p>
            <div className="flex flex-wrap gap-1.5">
              {stops.map((s) => <button key={s.id} className="chip !py-2 !text-[13px]" data-on={stopId === s.id} onClick={() => setStopId(stopId === s.id ? null : s.id)}>{stopId === s.id && <Sparkles size={12} />}{s.name}</button>)}
            </div>
          </div>
          <div>
            <p className="label mb-2">Team line</p>
            <div className="flex flex-wrap gap-1.5">
              {lines.map((l) => (
                <button key={l.id} className={`chip !py-2 !text-[13px] ${profile.line === l.letter ? "!border-cream !bg-raised" : ""}`} onClick={() => saveProfile({ ...profile, line: profile.line === l.letter ? "" : l.letter })}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />Line {l.letter}
                </button>
              ))}
            </div>
            {profile.line && <p className="mt-1.5 text-[11px] text-muted">{lines.find((l) => l.letter === profile.line)?.team}</p>}
          </div>
          <div>
            <p className="label mb-2">AI keywords</p>
            <div className="flex flex-wrap gap-1.5">
              {extraTags.map((t) => (
                <button key={t} className="chip" onClick={() => setExtraTags(extraTags.filter((x) => x !== t))}><Sparkles size={11} className="text-sunink" />#{t} <X size={10} /></button>
              ))}
              <form onSubmit={(e) => { e.preventDefault(); const v = tagDraft.trim().toLowerCase().replace(/^#/, ""); if (v && !extraTags.includes(v)) setExtraTags([...extraTags, v]); setTagDraft(""); }}
                className="chip border-dashed !pr-1.5">
                <Plus size={12} /><input value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} placeholder="Add" className="w-16 bg-transparent outline-none placeholder:text-cream" />
              </form>
            </div>
            <p className="mt-1.5 text-[11px] text-muted">AI adds its own keywords per photo while boarding.</p>
          </div>
          <div>
            <p className="label mb-2">File</p>
            <div className="flex rounded-lg bg-ink p-1 text-xs">
              {([["keep", "Keep format"], ["jpeg", "JPEG"], ["png", "PNG"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setFormat(k)} className={`flex-1 rounded-md py-1.5 ${format === k ? "bg-cream font-semibold text-surface" : "text-muted"}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm">Compress</p><p className="text-xs text-sunink">{compress ? `Up to 2048px · ${formatBytes(totalIn)} in` : "Full size"}</p></div>
            <Toggle on={compress} onChange={setCompress} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm">Strip location data</p><p className="text-xs text-sunink">Recommended for public photos</p></div>
            <Toggle on={strip} onChange={setStrip} />
          </div>
          <button disabled={!pending || busy} onClick={board} className="btn-cream w-full !py-3 text-base">
            {busy ? <><Loader2 size={16} className="animate-spin" /> Boarding {done}/{items.length}</> : <>Board {pending || ""} photos</>}
          </button>
        </aside>
      </div>
    </div>
  );
}
