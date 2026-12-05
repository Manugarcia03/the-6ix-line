"use client";
import { useState } from "react";
import Link from "next/link";
import { X, Heart, ArrowLeftRight, Plus, Download } from "lucide-react";
import type { Line, Photo, Stop } from "@/lib/types";
import { publicUrl, supabase } from "@/lib/supabase";
import { formatBytes } from "@/lib/image";

export default function PhotoViewer({ photo, stops, lines, onClose, onUpdate }: {
  photo: Photo; stops: Stop[]; lines: Line[]; onClose: () => void; onUpdate: (p: Photo) => void;
}) {
  const [tag, setTag] = useState("");
  const stop = stops.find((s) => s.id === photo.stop_id);
  const line = lines.find((l) => l.letter === photo.route);
  const saveTags = async (tags: string[]) => {
    onUpdate({ ...photo, tags });
    await supabase.rpc("set_photo_tags", { pid: photo.id, new_tags: tags });
  };
  const like = async () => {
    onUpdate({ ...photo, liked: photo.liked + 1 });
    await supabase.rpc("like_photo", { pid: photo.id });
  };
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 md:flex-row">
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-4">
        <button onClick={onClose} className="absolute left-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-ink/80"><X size={18} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={publicUrl(photo.storage_path)} alt={photo.title ?? ""} className="max-h-full max-w-full rounded-lg object-contain" />
      </div>
      <aside className="max-h-[45dvh] w-full shrink-0 overflow-y-auto border-t border-hair bg-ink p-5 md:max-h-none md:w-80 md:border-l md:border-t-0">
        <div className="flex items-center gap-2 text-xs text-muted">
          {stop && <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: stop.color }} />{stop.name}</span>}
          {line && <span>· Line {line.letter} {line.team}</span>}
        </div>
        <h3 className="mt-2 font-display text-lg font-semibold">{photo.title || "Untitled"}</h3>
        <p className="text-xs text-muted">by {photo.uploader_name || "anonymous"} · {new Date(photo.taken_at ?? photo.created_at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}</p>
        <div className="mt-4 flex gap-2">
          <button onClick={like} className="btn-ghost"><Heart size={14} /> {photo.liked}</button>
          <Link href={`/transfer?ids=${photo.id}`} className="btn-cream flex-1"><ArrowLeftRight size={14} /> Transfer</Link>
          <a href={publicUrl(photo.storage_path)} download className="btn-ghost" aria-label="Download original"><Download size={14} /></a>
        </div>
        <p className="label mt-6 mb-2">AI keywords</p>
        <div className="flex flex-wrap gap-1.5">
          {photo.tags.map((t) => (
            <button key={t} className="chip" onClick={() => saveTags(photo.tags.filter((x) => x !== t))} title="Remove">{t} <X size={10} /></button>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); const v = tag.trim().toLowerCase(); if (v && !photo.tags.includes(v)) saveTags([...photo.tags, v]); setTag(""); }} className="chip !pr-1">
            <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="add tag" className="w-16 bg-transparent outline-none placeholder:text-muted" />
            <button><Plus size={12} /></button>
          </form>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-y-2 font-mono text-[11px]">
          <dt className="text-muted">Size</dt><dd>{photo.width}×{photo.height}</dd>
          <dt className="text-muted">Shape</dt><dd className="capitalize">{photo.orientation}</dd>
          <dt className="text-muted">Type</dt><dd className="uppercase">{photo.format}</dd>
          <dt className="text-muted">File</dt><dd>{formatBytes(photo.size_bytes)}</dd>
        </dl>
      </aside>
    </div>
  );
}
