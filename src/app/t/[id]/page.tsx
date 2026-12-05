"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { supabase, publicUrl } from "@/lib/supabase";
import type { Photo, Share } from "@/lib/types";
import Logo from "@/components/Logo";
import { EVENT_NAME } from "@/lib/config";

export default function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [share, setShare] = useState<Share | null | undefined>(undefined);
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    supabase.from("shares").select("*").eq("id", id).maybeSingle().then(async ({ data }) => {
      setShare(data as Share | null);
      if (!data) return;
      const { data: ps } = await supabase.from("photos").select("*").in("id", (data as Share).photo_ids);
      setPhotos(((data as Share).photo_ids.map((pid) => (ps as Photo[] | null)?.find((p) => p.id === pid)).filter(Boolean) as Photo[]));
    });
  }, [id]);
  const ratio = share?.ratio && share.ratio !== "original" ? share.ratio.replace(":", "/") : undefined;
  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-4 py-6 md:px-8">
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        <span className="font-mono text-[10px] text-muted">{EVENT_NAME}</span>
      </header>
      {share === undefined ? <p className="mt-16 text-center text-muted">Loading ticket…</p> : share === null ? (
        <p className="mt-16 text-center text-muted">This transfer ticket expired or doesn&apos;t exist.</p>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-cream p-5 text-ink">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">Transfer ticket · {share.id}</p>
              <h1 className="font-display text-2xl font-bold">{photos.length} photos from the ride</h1>
            </div>
            <span className="rounded-full bg-signal px-3 py-1 font-mono text-[11px] text-white">{share.ratio ?? "original"} · {share.format?.toUpperCase()}</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {photos.map((p) => (
              <a key={p.id} href={publicUrl(p.storage_path)} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-xl bg-surface"
                style={{ aspectRatio: ratio ?? (p.width && p.height ? `${p.width}/${p.height}` : "1") }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt={p.title ?? ""} className="h-full w-full object-cover" />
                <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-ink/80 opacity-0 transition group-hover:opacity-100"><Download size={14} /></span>
              </a>
            ))}
          </div>
          <div className="mt-8 text-center"><Link href="/" className="btn-cream">Ride The 6ix Line</Link></div>
        </>
      )}
    </div>
  );
}
