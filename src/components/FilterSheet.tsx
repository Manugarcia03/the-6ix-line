"use client";
import { useState } from "react";
import { X, ChevronDown, Sun, CloudSun, Sunset, Moon, RectangleHorizontal, RectangleVertical, Square } from "lucide-react";
import type { Filters, TimeOfDay } from "@/lib/filters";
import { EMPTY_FILTERS } from "@/lib/filters";
import type { Line, Stop } from "@/lib/types";

function toggle<T>(arr: T[], v: T) { return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }

function Section({ title, sub, children, open: initial = true }: { title: string; sub: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="border-b border-hair px-5 py-4">
      <button onClick={() => setOpen(!open)} className="flex w-full items-start justify-between text-left">
        <span><span className="block font-display text-[15px] font-semibold">{title}</span><span className="text-xs text-muted">{sub}</span></span>
        <ChevronDown size={16} className={`mt-1 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="mt-3 space-y-3">{children}</div>}
    </section>
  );
}
function Sub({ children }: { children: React.ReactNode }) { return <p className="text-[11px] text-muted">{children}</p>; }
function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center justify-between text-left">
      <span><span className="block text-sm">{label}</span><span className="text-[11px] text-muted">{hint}</span></span>
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-sun" : "bg-hair"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-cream transition ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

const TIMES: { id: TimeOfDay; label: string; icon: typeof Sun }[] = [
  { id: "morning", label: "Morning", icon: Sun }, { id: "afternoon", label: "Afternoon", icon: CloudSun },
  { id: "evening", label: "Evening", icon: Sunset }, { id: "late", label: "Late night", icon: Moon },
];

export default function FilterSheet({ open, onClose, value, onChange, stops, lines, tagCounts, formatCounts, resultCount }: {
  open: boolean; onClose: () => void; value: Filters; onChange: (f: Filters) => void;
  stops: Stop[]; lines: Line[]; tagCounts: [string, number][]; formatCounts: Record<string, number>; resultCount: number;
}) {
  const [allTags, setAllTags] = useState(false);
  if (!open) return null;
  const f = value;
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch });
  const tags = allTags ? tagCounts : tagCounts.slice(0, 10);
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close filters" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative flex h-full w-full flex-col bg-ink sm:max-w-sm sm:border-l sm:border-hair">
        <header className="flex items-center justify-between border-b border-hair px-5 py-4">
          <button onClick={onClose} className="text-muted hover:text-cream"><X size={18} /></button>
          <h2 className="font-display font-semibold">Filters</h2>
          <span className="w-[18px]" />
        </header>
        <div className="flex-1 overflow-y-auto">
          <section className="border-b border-hair px-5 py-4">
            <p className="mb-3 font-display text-[15px] font-semibold">Sort by</p>
            <div className="grid grid-cols-3 rounded-full border border-hair p-1 text-xs">
              {(["newest", "oldest", "liked"] as const).map((s) => (
                <button key={s} onClick={() => set({ sort: s })} className={`rounded-full py-1.5 ${f.sort === s ? "bg-cream text-ink" : "text-muted"}`}>
                  {s === "liked" ? "Most liked" : s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </section>
          <Section title="When" sub="Stops and time of day">
            <Sub>Stop</Sub>
            <div className="flex flex-wrap gap-2">
              {stops.map((s) => <button key={s.id} className="chip" data-on={f.stops.includes(s.id)} onClick={() => set({ stops: toggle(f.stops, s.id) })}>{s.name}</button>)}
            </div>
            <Sub>Time of day</Sub>
            <div className="flex flex-wrap gap-2">
              {TIMES.map(({ id, label, icon: I }) => <button key={id} className="chip" data-on={f.times.includes(id)} onClick={() => set({ times: toggle(f.times, id) })}><I size={12} />{label}</button>)}
            </div>
          </Section>
          <Section title="Who" sub="People and team lines">
            <Toggle on={f.mine} onChange={(v) => set({ mine: v })} label="Uploaded by me" hint="Uses the name on your Profile" />
            <Sub>Team lines</Sub>
            <div className="flex flex-wrap gap-2">
              {lines.map((l) => (
                <button key={l.id} className="chip" data-on={f.lines.includes(l.letter)} onClick={() => set({ lines: toggle(f.lines, l.letter) })}>
                  <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />Line {l.letter} · {l.team}
                </button>
              ))}
            </div>
          </Section>
          <Section title="What" sub="AI keywords found in photos">
            {tagCounts.length === 0 && <Sub>No keywords yet. Board a few photos and the AI tags them.</Sub>}
            <div className="flex flex-wrap gap-2">
              {tags.map(([t, n]) => <button key={t} className="chip" data-on={f.tags.includes(t)} onClick={() => set({ tags: toggle(f.tags, t) })}>{t} <span className="opacity-50">{n}</span></button>)}
            </div>
            {tagCounts.length > 10 && <button onClick={() => setAllTags(!allTags)} className="text-xs underline">{allTags ? "Show fewer" : `Show all ${tagCounts.length} keywords`}</button>}
          </Section>
          <Section title="Shape" sub="Orientation and social ratios">
            <div className="grid grid-cols-3 gap-2">
              {([["landscape", "Landscape", RectangleHorizontal], ["portrait", "Portrait", RectangleVertical], ["square", "Square", Square]] as const).map(([id, label, I]) => (
                <button key={id} onClick={() => set({ shapes: toggle(f.shapes, id) })}
                  className={`flex flex-col items-center gap-1 rounded-xl border py-3 text-[11px] ${f.shapes.includes(id) ? "border-cream bg-raised" : "border-hair text-muted"}`}>
                  <I size={18} />{label}
                </button>
              ))}
            </div>
            <Sub>Fits a social ratio</Sub>
            <div className="flex flex-wrap gap-2">
              {["1:1", "4:5", "9:16", "16:9"].map((r) => <button key={r} className="chip font-mono" data-on={f.ratios.includes(r)} onClick={() => set({ ratios: toggle(f.ratios, r) })}>{r}</button>)}
            </div>
          </Section>
          <Section title="File" sub="Type">
            <div className="flex flex-wrap gap-2">
              {["jpeg", "png", "webp"].map((t) => <button key={t} className="chip" data-on={f.formats.includes(t)} onClick={() => set({ formats: toggle(f.formats, t) })}>{t.toUpperCase()} <span className="opacity-50">{formatCounts[t] ?? 0}</span></button>)}
            </div>
          </Section>
          <Section title="More" sub="Help the AI out" open={false}>
            <Toggle on={f.needsTags} onChange={(v) => set({ needsTags: v })} label="Needs tags" hint="Photos with no keywords yet" />
          </Section>
        </div>
        <footer className="flex items-center justify-between border-t border-hair px-5 py-4">
          <button className="text-sm underline" onClick={() => onChange(EMPTY_FILTERS)}>Clear all</button>
          <button className="btn-cream" onClick={onClose}>Show {resultCount} photos</button>
        </footer>
      </div>
    </div>
  );
}
