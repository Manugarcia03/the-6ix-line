"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, publicUrl } from "@/lib/supabase";
import type { Photo } from "@/lib/types";
import { useLines } from "@/lib/useData";
import Logo from "@/components/Logo";
import Pigeon from "@/components/Pigeon";
import { EVENT_NAME } from "@/lib/config";

const ROUTE = ["#D6AD55", "#EE6A55", "#F07A2B", "#7D9B3C", "#4AA8E8", "#6E4FD8", "#7D9B3C"];
// fan layout: x offset (%), height (px at md), rotation, order from center
const FAN = [
  { x: -3, h: 0.42, r: -4 }, { x: 12, h: 0.56, r: -2 }, { x: 26, h: 0.7, r: -1 }, { x: 50, h: 0.86, r: 0 },
  { x: 74, h: 0.7, r: 1 }, { x: 88, h: 0.56, r: 2 }, { x: 103, h: 0.42, r: 4 },
];
const ORDER = [3, 2, 4, 1, 5, 0, 6];

export default function Splash() {
  const lines = useLines();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    supabase.from("photos").select("*", { count: "exact" }).order("liked", { ascending: false }).order("created_at", { ascending: false }).limit(7)
      .then(({ data, count }) => { setPhotos((data as Photo[]) ?? []); setCount(count ?? 0); });
  }, []);
  // put best photo in the center card
  const slot = (i: number) => photos[ORDER.indexOf(i)];
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <style>{`
        @keyframes p6-rise { from { transform: translate(-50%, 120%) rotate(var(--r)); opacity: 0 } to { transform: translate(-50%, 0) rotate(var(--r)); opacity: 1 } }
        @keyframes p6-land { 0% { transform: translate(260px, -220px) rotate(-14deg); opacity: 0 } 60% { opacity: 1 } 85% { transform: translate(0, -8px) rotate(4deg) } 100% { transform: translate(0, 0) rotate(0) } }
        @keyframes p6-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
        @media (prefers-reduced-motion: reduce) { .p6-anim { animation: none !important; opacity: 1 !important } }
      `}</style>
      <header className="relative z-10 flex flex-col items-center px-6 pt-8 text-center md:pt-10">
        <Logo />
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {EVENT_NAME}{count !== null ? ` · ${count.toLocaleString()} photos` : ""} · {lines.length || 5} lines
        </p>
        <h1 className="mt-5 font-display text-5xl font-semibold leading-[0.95] tracking-[-0.04em] sm:text-6xl md:text-7xl lg:text-8xl">
          Every moment,<br />one stop at a time.
        </h1>
        <p className="mt-5 max-w-lg text-base text-muted md:text-lg">The shared photo line for {EVENT_NAME.replace(/ \d{4}$/, "")}. Board your shots, ride back through the weekend.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/board" className="btn-cream !px-6 !py-3">Board your photos</Link>
          <Link href="/map" className="btn-ghost !px-6 !py-3">Explore the map</Link>
        </div>
      </header>

      <div className="relative mt-auto h-[34vh] min-h-[220px] w-full pt-16 md:h-[40vh]">
        {FAN.map((f, i) => {
          const p = slot(i);
          const delay = ORDER.indexOf(i) * 90;
          const isCenter = i === 3;
          return (
            <div key={i} className="p6-anim absolute bottom-0 w-[34%] max-w-[300px] overflow-visible rounded-t-2xl border-[7px] border-b-0 sm:w-[24%] md:w-[20%]"
              style={{ left: `${f.x}%`, height: `${f.h * 100}%`, borderColor: ROUTE[i], background: ROUTE[i], zIndex: 10 - Math.abs(i - 3),
                ["--r" as string]: `${f.r}deg`, animation: `p6-rise 700ms cubic-bezier(.2,.8,.2,1) ${delay}ms both`, transform: `translate(-50%,0) rotate(${f.r}deg)` }}>
              <div className="relative h-full overflow-hidden rounded-t-lg bg-raised">
                {p ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt={p.title ?? ""} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-[radial-gradient(circle,rgba(20,20,20,.18)_1.5px,transparent_1.6px)] [background-size:14px_14px]" />
                )}
                {p?.route && (
                  <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full font-display text-xs font-semibold text-white ring-2 ring-white"
                    style={{ background: lines.find((l) => l.letter === p.route)?.color ?? "#141414" }}>{p.route}</span>
                )}
              </div>
              {isCenter && (
                <span className="p6-anim pointer-events-none absolute -top-[52px] left-1/2 -ml-8 block" style={{ animation: `p6-land 1400ms cubic-bezier(.2,.7,.3,1) 700ms both` }}>
                  <span className="block" style={{ animation: "p6-bob 2.4s ease-in-out 2.2s infinite" }}><Pigeon className="h-14 w-[74px]" /></span>
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
