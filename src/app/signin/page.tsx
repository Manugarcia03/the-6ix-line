"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import Logo from "@/components/Logo";
import { APP_TAGLINE, EVENT_NAME } from "@/lib/config";

export default function SignInPage() {
  const router = useRouter();
  const { userId, ready } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { if (ready && userId) router.replace("/profile"); }, [ready, userId, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const res = mode === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/profile` } });
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error.message });
    if (!res.data.session) setMsg({ ok: true, text: "Check your email to confirm, then come back and sign in." });
  };
  const magic = async () => {
    if (!email) return setMsg({ ok: false, text: "Enter your email first." });
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/profile` } });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: `Link sent to ${email}. Open it on this device.` });
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute left-[-10%] top-[30%] h-6 w-[80%] rounded-full bg-signal" />
        <div className="absolute left-[-10%] top-[36%] h-6 w-[70%] rounded-full bg-sun" />
        <div className="absolute right-[18%] top-[20%] h-[60%] w-6 rounded-full bg-cobalt" />
        <div className="absolute bottom-[16%] left-[-10%] h-6 w-[55%] rounded-full bg-pink" />
        <div className="absolute bottom-[24%] right-[-5%] h-6 w-[45%] rounded-full bg-go" />
        {[["30%", "32%"], ["52%", "38%"], ["79%", "45%"]].map(([l, t]) => <span key={l} className="absolute h-7 w-7 -translate-y-1/2 rounded-full border-[5px] border-ink bg-cream" style={{ left: l, top: t }} />)}
        <div className="absolute left-12 top-12"><Logo /></div>
        <div className="absolute bottom-12 left-12 max-w-sm">
          <p className="font-display text-4xl font-bold leading-tight">{APP_TAGLINE}</p>
          <p className="mt-2 font-mono text-xs uppercase tracking-widest text-muted">{EVENT_NAME}</p>
        </div>
      </div>
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sun">Rider pass</p>
          <h1 className="mt-1 font-display text-3xl font-bold">{mode === "signin" ? "Welcome back" : "Get your pass"}</h1>
          <p className="mt-1 text-sm text-muted">Keep your uploads, find photos of your team, share team-only tickets.</p>
          <div className="mt-6 flex rounded-full border border-hair p-1 text-sm">
            {(["signin", "signup"] as const).map((m) => (
              <button key={m} onClick={() => { setMode(m); setMsg(null); }} className={`flex-1 rounded-full py-2 ${mode === m ? "bg-cream font-semibold text-ink" : "text-muted"}`}>{m === "signin" ? "Sign in" : "Create account"}</button>
            ))}
          </div>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email"
              className="w-full rounded-xl border border-hair bg-surface px-4 py-3 text-sm outline-none focus:border-muted" />
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (6+ characters)"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className="w-full rounded-xl border border-hair bg-surface px-4 py-3 text-sm outline-none focus:border-muted" />
            <button disabled={busy} className="btn-cream w-full !py-3">{busy ? <Loader2 size={16} className="animate-spin" /> : null}{mode === "signin" ? "Sign in" : "Create account"}</button>
          </form>
          <button onClick={magic} disabled={busy} className="btn-ghost mt-2 w-full !py-3"><Mail size={15} /> Email me a sign-in link instead</button>
          {msg && <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-go/15 text-go" : "bg-signal/15 text-signal"}`}>{msg.text}</p>}
          <Link href="/" className="mt-6 block text-center text-sm text-muted underline">Continue as guest</Link>
        </div>
      </div>
    </div>
  );
}
