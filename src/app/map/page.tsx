"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { HIDDEN_PHOTO_ID } from "@/lib/config";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Star, X, CheckSquare, ArrowLeftRight, Upload } from "lucide-react";
import { supabase, publicUrl } from "@/lib/supabase";
import type { Photo } from "@/lib/types";
import { useLines, useProfile, useStops } from "@/lib/useData";
import { useAuth } from "@/lib/auth";
import { EMPTY_FILTERS, Filters, clientFilter, countActive, toTsQuery } from "@/lib/filters";
import FilterSheet from "@/components/FilterSheet";
import LineTimeline from "@/components/LineTimeline";
import PhotoViewer from "@/components/PhotoViewer";
import Logo from "@/components/Logo";
import QuietPlatform from "@/components/QuietPlatform";
import { EVENT_NAME } from "@/lib/config";

export default function MapPage() {
  return <Suspense><MapInner /></Suspense>;
}

function MapInner() {
  const router = useRouter();
  const params = useSearchParams();
  const stops = useStops();
  const lines = useLines();
  const [profile] = useProfile();
  const { userId } = useAuth();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [f, setF] = useState<Filters>(EMPTY_FILTERS);
  const [raw, setRaw] = useState<Photo[]>([]);
  const [all, setAll] = useState<Pick<Photo, "stop_id" | "tags" | "format">[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState<Photo | null>(null);

  useEffect(() => { const t = setTimeout(() => setQuery(q), 250); return () => clearTimeout(t); }, [q]);

  const loadAll = useCallback(() => {
    supabase.from("photos").select("stop_id,tags,format").neq("id", HIDDEN_PHOTO_ID).limit(5000).then(({ data }) => setAll((data as typeof all) ?? []));
  }, []);
  useEffect(loadAll, [loadAll]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    let req = supabase.from("photos").select("*").neq("id", HIDDEN_PHOTO_ID).limit(500);
    const ts = toTsQuery(query);
    if (ts) req = req.textSearch("search", ts, { config: "simple" });
    if (f.stops.length) req = req.in("stop_id", f.stops);
    if (f.lines.length) req = req.in("route", f.lines);
    if (f.shapes.length) req = req.in("orientation", f.shapes);
    if (f.formats.length) req = req.in("format", f.formats);
    if (f.tags.length) req = req.contains("tags", f.tags);
    req = f.sort === "liked" ? req.order("liked", { ascending: false }) : req.order("created_at", { ascending: f.sort === "oldest" });
    req.then(({ data }) => { if (!cancelled) { setRaw((data as Photo[]) ?? []); setLoading(false); } });
    return () => { cancelled = true; };
  }, [query, f]);

  const photos = useMemo(() => clientFilter(raw, f, { userId, name: profile.name }), [raw, f, userId, profile.name]);
  const counts = useMemo(() => {
    const c: Record<number, number> = {};
    all.forEach((p) => { if (p.stop_id) c[p.stop_id] = (c[p.stop_id] ?? 0) + 1; });
    return c;
  }, [all]);
  const tagCounts = useMemo(() => {
    const c: Record<string, number> = {};
    all.forEach((p) => p.tags.forEach((t) => (c[t] = (c[t] ?? 0) + 1)));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [all]);
  const formatCounts = useMemo(() => {
    const c: Record<string, number> = {};
    all.forEach((p) => { if (p.format) c[p.format] = (c[p.format] ?? 0) + 1; });
    return c;
  }, [all]);

  const groups = useMemo(() => {
    if (f.sort !== "newest" && f.sort !== "oldest") return [{ key: "all", title: "Most liked", color: "#F2B705", items: photos }];
    const order = [...stops].sort((a, b) => a.position - b.position);
    if (f.sort === "newest") order.reverse();
    const out = order.map((s) => ({ key: String(s.id), title: s.name, color: s.color, items: photos.filter((p) => p.stop_id === s.id) }));
    out.push({ key: "none", title: "Unsorted", color: "#A39789", items: photos.filter((p) => !p.stop_id || !stops.some((s) => s.id === p.stop_id)) });
    return out.filter((g) => g.items.length);
  }, [photos, stops, f.sort]);

  const applied: { label: string; clear: () => void }[] = [
    ...f.stops.map((id) => ({ label: stops.find((s) => s.id === id)?.name ?? "Stop", clear: () => setF({ ...f, stops: f.stops.filter((x) => x !== id) }) })),
    ...f.lines.map((l) => ({ label: `Line ${l}`, clear: () => setF({ ...f, lines: f.lines.filter((x) => x !== l) }) })),
    ...f.tags.map((t) => ({ label: t, clear: () => setF({ ...f, tags: f.tags.filter((x) => x !== t) }) })),
    ...f.shapes.map((s) => ({ label: s, clear: () => setF({ ...f, shapes: f.shapes.filter((x) => x !== s) }) })),
    ...f.ratios.map((r) => ({ label: `Fits ${r}`, clear: () => setF({ ...f, ratios: f.ratios.filter((x) => x !== r) }) })),
    ...f.formats.map((r) => ({ label: r.toUpperCase(), clear: () => setF({ ...f, formats: f.formats.filter((x) => x !== r) }) })),
    ...f.times.map((r) => ({ label: r === "late" ? "Late night" : r, clear: () => setF({ ...f, times: f.times.filter((x) => x !== r) }) })),
    ...(f.mine ? [{ label: "Mine", clear: () => setF({ ...f, mine: false }) }] : []),
    ...(f.needsTags ? [{ label: "Needs tags", clear: () => setF({ ...f, needsTags: false }) }] : []),
  ];
  const nFilters = countActive(f);
  const toggleSel = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-4 md:px-8 md:pt-8">
      <div className="mb-4 flex items-center justify-between md:hidden">
        <Logo small />
        <span className="font-mono text-[10px] text-muted">{EVENT_NAME}</span>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] md:text-7xl">The Map</h1>
          <p className="mt-1 text-sm text-muted">{all.length} photos · showing {photos.length}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setSelecting(!selecting); setSel([]); }} className="btn-ghost !px-3" aria-pressed={selecting}>
            <CheckSquare size={15} /><span className="hidden sm:inline">{selecting ? "Cancel" : "Select"}</span>
          </button>
          <Link href="/board" className="btn-cream hidden md:inline-flex"><Upload size={15} /> Board photos</Link>
        </div>
      </div>

      <label className="mt-5 flex items-center gap-2 rounded-lg bg-surface px-4 py-3 focus-within:border-muted">
        <Search size={16} className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search photos, people, places… try "demo stage" or "pizza"'
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted" />
        {q && <button onClick={() => setQ("")}><X size={14} /></button>}
      </label>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        <button className="chip" onClick={() => setSheet(true)} data-on={nFilters > 0}>
          <SlidersHorizontal size={12} /> Filters {nFilters > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-sun px-1 text-[10px] text-white">{nFilters}</span>}
        </button>
        <button className="chip" data-on={f.sort === "liked"} onClick={() => setF({ ...f, sort: f.sort === "liked" ? "newest" : "liked" })}><Star size={12} /> Top moments</button>
        <button className="chip" data-on={f.mine} onClick={() => setF({ ...f, mine: !f.mine })}>Uploaded by me</button>
        {profile.line && <button className="chip" data-on={f.lines.includes(profile.line)} onClick={() => setF({ ...f, lines: f.lines.includes(profile.line) ? f.lines.filter((l) => l !== profile.line) : [...f.lines, profile.line] })}>My team</button>}
        {tagCounts.slice(0, 5).map(([t]) => (
          <button key={t} className="chip" data-on={f.tags.includes(t)} onClick={() => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] })}>{t}</button>
        ))}
      </div>

      {applied.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="label">Applied</span>
          {applied.map((a) => (
            <button key={a.label} onClick={a.clear} className="inline-flex items-center gap-1 rounded-md bg-cobalt px-2.5 py-1 text-[11px] capitalize text-white">{a.label} <X size={10} /></button>
          ))}
          <button onClick={() => setF(EMPTY_FILTERS)} className="text-[11px] underline">Clear all</button>
        </div>
      )}

      <div className="mt-5">
        <LineTimeline stops={stops.filter((s) => s.position < 99)} counts={counts} active={f.stops}
          onPick={(id) => setF({ ...f, stops: f.stops.includes(id) ? f.stops.filter((x) => x !== id) : [id] })} />
      </div>

      {loading && raw.length === 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-2 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-xl bg-surface" />)}</div>
      ) : photos.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <QuietPlatform title={all.length === 0 ? "Nothing on this line yet" : "No photos at this stop"} label={all.length === 0 ? "Next stop · your first photo" : "Nothing matches"} />
          <p className="mt-2 max-w-xs text-sm text-muted">{all.length === 0 ? "Board your first photos and they show up here, sorted by stop." : "Try fewer filters or another search."}</p>
          {all.length === 0 ? <Link href="/board" className="btn-cream">Board photos</Link> : <button onClick={() => { setF(EMPTY_FILTERS); setQ(""); }} className="btn-ghost">Clear filters</button>}
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.key} className="mt-7">
            <h2 className="mb-3 flex items-baseline gap-2">
              <span className="h-2.5 w-2.5 self-center rounded-full" style={{ background: g.color }} />
              <span className="font-display text-lg font-semibold">{g.title}</span>
              <span className="text-xs text-muted">{g.items.length} photos</span>
            </h2>
            <div className="columns-2 gap-2 sm:columns-3 lg:columns-4">
              {g.items.map((p) => {
                const on = sel.includes(p.id);
                return (
                  <button key={p.id} onClick={() => (selecting ? toggleSel(p.id) : setOpen(p))}
                    className={`group relative mb-2 block w-full overflow-hidden rounded-xl bg-surface ${on ? "ring-2 ring-sun" : ""}`}
                    style={{ aspectRatio: p.width && p.height ? `${p.width}/${p.height}` : "1" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt={p.title ?? p.tags.join(", ")} loading="lazy"
                      className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${on ? "opacity-70" : ""}`} />
                    {p.tags[0] && <span className="absolute bottom-2 left-2 rounded-md bg-surface/90 px-2 py-0.5 text-[10px] opacity-0 transition group-hover:opacity-100">{p.tags.slice(0, 2).join(" · ")}</span>}
                    {selecting && <span className={`absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full border-2 text-xs ${on ? "border-sun bg-sun text-white" : "border-cream bg-ink/40"}`}>{on ? sel.indexOf(p.id) + 1 : ""}</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))
      )}

      {selecting && sel.length > 0 && (
        <div className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center justify-between rounded-full border border-hair bg-raised py-2 pl-5 pr-2 shadow-2xl md:bottom-6">
          <span className="text-sm">{sel.length} selected</span>
          <button onClick={() => router.push(`/transfer?ids=${sel.join(",")}`)} className="btn-cream"><ArrowLeftRight size={14} /> Transfer</button>
        </div>
      )}

      <FilterSheet open={sheet} onClose={() => setSheet(false)} value={f} onChange={setF} stops={stops.filter((s) => s.position < 99)} lines={lines}
        tagCounts={tagCounts} formatCounts={formatCounts} resultCount={photos.length} />
      {open && <PhotoViewer photo={open} stops={stops} lines={lines} onClose={() => setOpen(null)}
        onUpdate={(p) => { setOpen(p); setRaw((r) => r.map((x) => (x.id === p.id ? p : x))); loadAll(); }} />}
    </div>
  );
}
