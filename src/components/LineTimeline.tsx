"use client";
import type { Stop } from "@/lib/types";

export default function LineTimeline({ stops, counts, active, onPick }: {
  stops: Stop[]; counts: Record<number, number>; active: number[]; onPick: (id: number) => void;
}) {
  if (!stops.length) return null;
  return (
    <div className="no-scrollbar overflow-x-auto">
      <div className="relative min-w-[520px] px-3 pb-1 pt-3">
        <div className="absolute left-3 right-3 top-[19px] h-1.5 rounded-full bg-signal" />
        <div className="absolute left-3 right-[45%] top-[27px] h-1.5 rounded-full bg-cobalt" />
        <div className="relative flex justify-between">
          {stops.map((s) => {
            const on = active.includes(s.id);
            return (
              <button key={s.id} onClick={() => onPick(s.id)} className="group flex flex-col items-center gap-2">
                <span className={`block rounded-full border-[3px] transition ${on ? "h-6 w-6 -mt-1 border-cream bg-ink ring-4 ring-ink" : "h-4 w-4 border-ink bg-cream group-hover:scale-125"}`} />
                <span className={`font-mono text-[10px] ${on ? "text-cream" : "text-muted"}`}>
                  {s.name} · {counts[s.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
