"use client";
import { useEffect, useState } from "react";
import { HIDDEN_PHOTO_ID } from "@/lib/config";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { supabase, publicUrl } from "@/lib/supabase";
import { useLines } from "@/lib/useData";
import { useAuth } from "@/lib/auth";
import type { Photo } from "@/lib/types";
import { APP_NAME, EVENT_NAME } from "@/lib/config";

export default function ProfilePage() {
  const { userId, email, profile, saveProfile, signOut, ready } = useAuth();
  const lines = useLines();
  const [mine, setMine] = useState<Photo[]>([]);
  useEffect(() => {
    if (!userId) { setMine([]); return; }
    supabase.from("photos").select("*").neq("id", HIDDEN_PHOTO_ID).eq("owner_id", userId).order("created_at", { ascending: false }).limit(60).then(({ data }) => setMine((data as Photo[]) ?? []));
  }, [userId]);
  const likes = mine.reduce((a, b) => a + b.liked, 0);
  const line = lines.find((l) => l.letter === profile.line);
  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-6 md:px-8 md:pt-9">
      <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] md:text-7xl">Profile</h1>
      <div className="mt-6 overflow-hidden rounded-xl bg-cream text-surface">
        <div className="h-2" style={{ background: line?.color ?? "#e8412c" }} />
        <div className="flex items-start justify-between gap-4 p-5">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">{APP_NAME} · rider pass</p>
            <p className="mt-1 truncate font-display text-2xl font-semibold">{profile.name || (userId ? "New rider" : "Guest rider")}</p>
            <p className="text-sm opacity-70">{line ? `Line ${line.letter} · ${line.team}` : "No team line yet"} · {EVENT_NAME}</p>
            {userId && <div className="mt-4 flex gap-6 font-mono text-xs"><span><b className="text-lg">{mine.length}</b> boarded</span><span><b className="text-lg">{likes}</b> likes</span></div>}
          </div>
          {line && <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-[3px] border-white font-display text-lg font-semibold text-white" style={{ background: line.color }}>{line.letter}</span>}
        </div>
      </div>

      {ready && !userId && (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 p-5">
          <div><p className="font-display font-semibold">You&apos;re riding as a guest</p><p className="text-sm text-muted">Sign in to keep your uploads and share team-only tickets.</p></div>
          <Link href="/signin" className="btn-cream">Sign in</Link>
        </div>
      )}

      <div className="card mt-6 space-y-4 p-5">
        <label className="block">
          <span className="label">Display name</span>
          <input value={profile.name} onChange={(e) => saveProfile({ ...profile, name: e.target.value })} className="mt-2 w-full rounded-lg border border-hair bg-ink px-3 py-2 text-sm outline-none focus:border-muted" />
        </label>
        <div>
          <span className="label">Team line</span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lines.map((l) => (
              <button key={l.id} className="chip" data-on={profile.line === l.letter} onClick={() => saveProfile({ ...profile, line: l.letter })}>
                <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />Line {l.letter} · {l.team}
              </button>
            ))}
          </div>
        </div>
        {userId && (
          <div className="flex items-center justify-between border-t border-hair pt-4 text-sm">
            <span className="truncate text-muted">{email}</span>
            <button onClick={signOut} className="btn-ghost !py-1.5 text-xs"><LogOut size={13} /> Sign out</button>
          </div>
        )}
      </div>

      {userId && (
        <section className="mt-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold">My uploads</h2>
            {mine.length > 0 && <Link href={`/transfer?ids=${mine.slice(0, 30).map((p) => p.id).join(",")}`} className="text-xs underline">Transfer all</Link>}
          </div>
          {mine.length === 0 ? (
            <p className="card p-6 text-center text-sm text-muted">Nothing boarded yet. <Link href="/board" className="underline">Board your first photos.</Link></p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {mine.map((p) => (
                <Link key={p.id} href={`/transfer?ids=${p.id}`} className="aspect-square overflow-hidden rounded-xl bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={publicUrl(p.thumb_path ?? p.storage_path)} alt={p.title ?? ""} className="h-full w-full object-cover" />
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
