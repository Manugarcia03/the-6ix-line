"use client";
import { use, useEffect, useMemo, useState } from "react";
import { HIDDEN_PHOTO_ID } from "@/lib/config";
import Link from "next/link";
import { Download } from "lucide-react";
import { supabase, publicUrl } from "@/lib/supabase";
import type { Photo, Share } from "@/lib/types";
import Logo from "@/components/Logo";
import TicketCard from "@/components/TicketCard";
import QuietPlatform from "@/components/QuietPlatform";
import { useLines, useStops } from "@/lib/useData";
import { useAuth } from "@/lib/auth";
import { EVENT_NAME } from "@/lib/config";

export default function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const stops = useStops();
  const lines = useLines();
  const { userId, ready } = useAuth();
  const [share, setShare] = useState<Share | null | undefined>(undefined);
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    if (!ready) return;
    supabase.from("shares").select("*").eq("id", id).maybeSingle().then(async ({ data }) => {
      setShare(data as Share | null);
      if (!data) return;
      const { data: ps } = await supabase.from("photos").select("*").neq("id", HIDDEN_PHOTO_ID).in("id", (data as Share).photo_ids);
      setPhotos(((data as Share).photo_ids.map((pid) => (ps as Photo[] | null)?.find((p) => p.id === pid)).filter(Boolean) as Photo[]));
    });
  }, [id, ready, userId]);
  const mainStopId = useMemo(() => {
    const c: Record<number, number> = {};
    photos.forEach((p) => p.stop_id && (c[p.stop_id] = (c[p.stop_id] ?? 0) + 1));
    return Number(Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]) || null;
  }, [photos]);
  const line = lines.find((l) => l.letter === photos[0]?.route);
  const ratio = share?.ratio && share.ratio !== "original" ? share.ratio.replace(":", "/") : undefined;
  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-4 py-6 md:px-8">
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        <span className="font-mono text-[10px] text-muted">{EVENT_NAME}</span>
      </header>
      {share === undefined ? <p className="mt-16 text-center text-muted">Loading ticket…</p> : share === null ? (
        <div className="mt-10 text-center">
          <QuietPlatform label={userId ? "Ticket expired" : "Private ticket"} title={userId ? "This train has left" : "Riders only"} />
          {!userId && <Link href="/signin" className="btn-cream mt-6">Sign in to open it</Link>}
        </div>
      ) : (
        <>
          <div className="mx-auto mt-8 max-w-md">
            <TicketCard cover={photos[0] ? publicUrl(photos[0].thumb_path ?? photos[0].storage_path) : undefined}
              title={share.note ?? `${photos.length} photos from the ride`}
              meta={`${photos.length} photos · ${share.ratio ?? "original"} · ${share.format?.toUpperCase()}${line ? ` · Line ${line.letter}` : ""}`}
              stops={stops} activeStopId={mainStopId} lineColor={line?.color} lineLetter={line?.letter} />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
