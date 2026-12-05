"use client";
import type { Stop } from "@/lib/types";
import { APP_NAME } from "@/lib/config";

const abbr = (s: string) => s.slice(0, 3).toUpperCase();

export default function TicketCard({ cover, title, meta, stops, activeStopId, url, qr, lineColor, lineLetter, wide }: {
  cover?: string; title: string; meta: string; stops: Stop[]; activeStopId?: number | null; url?: string; qr?: string;
  lineColor?: string; lineLetter?: string; wide?: boolean;
}) {
  const line = stops.filter((s) => s.position < 99);
  const activeIdx = line.findIndex((s) => s.id === activeStopId);
  return (
    <div className={`overflow-hidden rounded-xl border border-hair bg-surface ${wide ? "flex" : ""}`}>
      <div className={`relative bg-raised ${wide ? "w-44 shrink-0" : "aspect-[16/10]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cover && <img src={cover} alt="" className="h-full w-full object-cover" />}
        {lineLetter && !wide && (
          <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border-2 border-white font-display text-sm font-semibold" style={{ background: lineColor }}>{lineLetter}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-4 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-sunink">{wide ? "Link preview · Transfer" : `${APP_NAME} · Transfer`}</p>
          <p className="mt-1 truncate font-display text-xl font-semibold">{title}</p>
          <p className="text-xs text-muted">{meta}</p>
          {line.length > 0 && (
            <div className="mt-3">
              <div className="relative flex items-center justify-between">
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full" style={{ background: lineColor ?? "var(--color-cobalt)" }} />
                {line.map((s, i) => (
                  <span key={s.id} className={`relative rounded-full border-2 ${i === activeIdx ? "h-4 w-4 border-ink bg-sun" : "h-2.5 w-2.5 border-ink bg-cream"}`} />
                ))}
              </div>
              {!wide && (
                <div className="mt-1.5 flex justify-between font-mono text-[9px] text-muted">
                  {line.map((s, i) => <span key={s.id} className={i === activeIdx ? "text-sunink" : ""}>{abbr(s.name)}</span>)}
                </div>
              )}
            </div>
          )}
          {url && !wide && (
            <div className="mt-4 border-t border-dashed border-hair pt-3">
              <p className="truncate font-mono text-xs">{url.replace(/^https?:\/\//, "")}</p>
            </div>
          )}
        </div>
        {qr && <div className="shrink-0 rounded-lg border border-hair bg-surface p-1.5">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={qr} alt="QR code" className="h-16 w-16" /></div>}
      </div>
    </div>
  );
}
