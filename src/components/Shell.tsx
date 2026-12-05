"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map, Upload, ArrowLeftRight, UserRound } from "lucide-react";
import Logo from "./Logo";
import { useLines } from "@/lib/useData";
import { useAuth } from "@/lib/auth";

const NAV = [
  { href: "/", label: "Map", icon: Map },
  { href: "/board", label: "Board", icon: Upload },
  { href: "/transfer", label: "Transfer", icon: ArrowLeftRight },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const lines = useLines();
  const { userId, profile } = useAuth();
  if (path.startsWith("/t/") || path.startsWith("/signin")) return <>{children}</>;
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-hair bg-ink p-4 md:flex">
        <Link href="/" className="mb-6 px-2"><Logo /></Link>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active(href) ? "bg-raised text-cream shadow-[inset_3px_0_0_var(--color-sun)]" : "text-muted hover:text-cream"}`}>
              <Icon size={16} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 px-3">
          <p className="label mb-3">Team lines</p>
          <ul className="space-y-2.5">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center gap-2 text-sm">
                <span className="grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold text-white" style={{ background: l.color }}>{l.letter}</span>
                {l.team}
              </li>
            ))}
          </ul>
        </div>
        {userId ? (
          <Link href="/profile" className="card mt-auto flex items-center gap-2.5 p-3 text-xs hover:border-cream">
            <span className="grid h-8 w-8 place-items-center rounded-full font-display text-sm font-semibold text-white" style={{ background: lines.find((l) => l.letter === profile.line)?.color ?? "var(--color-cream)" }}>
              {(profile.name || "?")[0]?.toUpperCase()}
            </span>
            <span className="min-w-0"><span className="block truncate text-sm text-cream">{profile.name || "Rider"}</span><span className="text-muted">{profile.line ? `Line ${profile.line}` : "Pick your line"}</span></span>
          </Link>
        ) : (
          <Link href="/signin" className="card mt-auto block p-3 text-xs hover:border-cream">
            <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-sun" /> Riding as guest</p>
            <p className="mt-1 text-muted">Sign in to keep your uploads and share with your team</p>
          </Link>
        )}
      </aside>
      <main className="min-w-0 flex-1 pb-24 md:pb-0">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-hair bg-ink/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-1 text-[11px]">
            <span className={`grid h-8 w-12 place-items-center rounded-xl ${active(href) ? "bg-cream text-surface" : "text-muted"}`}><Icon size={18} /></span>
            <span className={active(href) ? "text-cream" : "text-muted"}>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
