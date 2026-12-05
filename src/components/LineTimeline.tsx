"use client";
import type { Stop } from "@/lib/types";
import Mascot from "./Mascot";

/** Single black line, colored station markers; tap a stop to filter. */
export default function LineTimeline({ stops, counts, active, onPick }: {
  stops: Stop[]; counts: Record<number, number>; active: number[]; onPick: (id: number) => void;
}) {
  if (!stops.length) return null;
  const activeIdx = stops.findIndex((s) => active.includes(s.id));
  const pigeonAt = activeIdx >= 0 ? activeIdx : Math.floor((stops.length - 1) / 2);
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Jump to a moment · tap a stop to see its photos</p>
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="relative min-w-[560px] pt-12">
          <div className="absolute left-4 right-4 top-[58px] h-[3px] bg-cream" />
          <div className="relative flex justify-between">
            {stops.map((s, i) => {
              const on = active.includes(s.id);
              return (
                <button key={s.id} onClick={() => onPick(s.id)} className="group relative flex w-24 flex-col items-center text-center first:items-start first:text-left last:items-end last:text-right"
                  data-pigeon={i === pigeonAt ? "1" : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {s.slug === "meals" && i !== pigeonAt && <img src="/brand/bubble-tea.svg" alt="" aria-hidden className="pointer-events-none absolute -top-11 left-1/2 h-10 w-auto -translate-x-1/2 rotate-[8deg] transition group-hover:-translate-y-1" />}
                  <span className="relative block">
                    <span className={`block rounded-full border-[3px] border-cream transition group-hover:scale-110 ${on ? "h-7 w-7 -mt-1" : "mt-[2px] h-4 w-4"}`} style={{ background: s.color }} />
                    {i === pigeonAt && (
                      // feet sit at 55.6% across and 91.5% down the SVG, so offset to land them on the dot
                      <span className="p6-perch pointer-events-none absolute bottom-[calc(100%-4px)] left-1/2 block w-max" style={{ transform: "translateX(-55.6%)" }}>
                        <Mascot className="h-12 w-auto max-w-none" />
                      </span>
                    )}
                  </span>
                  <span className={`mt-2 text-sm ${on ? "font-semibold underline decoration-sun decoration-2 underline-offset-4" : ""}`}>{s.name}</span>
                  <span className="font-mono text-[10px] text-muted">{counts[s.id] ?? 0} photos</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
