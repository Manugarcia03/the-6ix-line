"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLines, useProfile } from "@/lib/useData";
import { APP_NAME, EVENT_NAME } from "@/lib/config";

export default function ProfilePage() {
  const [profile, save] = useProfile();
  const lines = useLines();
  const [stats, setStats] = useState({ mine: 0, likes: 0 });
  useEffect(() => {
    if (!profile.name) return;
    supabase.from("photos").select("liked").eq("uploader_name", profile.name).then(({ data }) => {
      const d = (data as { liked: number }[]) ?? [];
      setStats({ mine: d.length, likes: d.reduce((a, b) => a + b.liked, 0) });
    });
  }, [profile.name]);
  const line = lines.find((l) => l.letter === profile.line);
  return (
    <div className="mx-auto max-w-xl px-4 pb-10 pt-6 md:px-8 md:pt-8">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Profile</h1>
      <div className="mt-6 overflow-hidden rounded-2xl bg-cream text-ink">
        <div className="h-2" style={{ background: line?.color ?? "#e8412c" }} />
        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">{APP_NAME} · rider pass</p>
          <p className="mt-1 font-display text-2xl font-bold">{profile.name || "Unnamed rider"}</p>
          <p className="text-sm opacity-70">{line ? `Line ${line.letter} · ${line.team}` : "No team line yet"} · {EVENT_NAME}</p>
          <div className="mt-4 flex gap-6 font-mono text-xs"><span><b className="text-lg">{stats.mine}</b> boarded</span><span><b className="text-lg">{stats.likes}</b> likes</span></div>
        </div>
      </div>
      <div className="card mt-6 space-y-4 p-5">
        <label className="block">
          <span className="label">Name</span>
          <input value={profile.name} onChange={(e) => save({ ...profile, name: e.target.value })} className="mt-2 w-full rounded-lg border border-hair bg-ink px-3 py-2 text-sm outline-none focus:border-muted" />
        </label>
        <div>
          <span className="label">Team line</span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lines.map((l) => (
              <button key={l.id} className="chip" data-on={profile.line === l.letter} onClick={() => save({ ...profile, line: l.letter })}>
                <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />Line {l.letter} · {l.team}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
