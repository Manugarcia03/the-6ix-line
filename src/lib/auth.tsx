"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Profile = { name: string; line: string };
type Ctx = {
  session: Session | null;
  userId: string | null;
  email: string | null;
  ready: boolean;
  profile: Profile;
  saveProfile: (p: Profile) => void;
  signOut: () => Promise<void>;
};
const AuthCtx = createContext<Ctx | null>(null);
const LOCAL = "p6-profile";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile>({ name: "", line: "" });

  useEffect(() => {
    try { const raw = localStorage.getItem(LOCAL); if (raw) setProfile(JSON.parse(raw)); } catch {}
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (!userId) return;
    supabase.from("profiles").select("display_name,line").eq("id", userId).maybeSingle().then(async ({ data }) => {
      if (data) {
        const p = { name: data.display_name ?? "", line: data.line ?? "" };
        setProfile(p);
        localStorage.setItem(LOCAL, JSON.stringify(p));
      } else {
        // first sign-in: carry over the guest name/line
        const local = JSON.parse(localStorage.getItem(LOCAL) || "{}") as Partial<Profile>;
        const name = local.name || session?.user.email?.split("@")[0] || "";
        await supabase.from("profiles").insert({ id: userId, display_name: name, line: local.line || null });
        setProfile({ name, line: local.line ?? "" });
      }
    });
  }, [userId, session?.user.email]);

  const saveProfile = useCallback((p: Profile) => {
    setProfile(p);
    localStorage.setItem(LOCAL, JSON.stringify(p));
    if (userId) supabase.from("profiles").upsert({ id: userId, display_name: p.name || null, line: p.line || null }).then(() => {});
  }, [userId]);

  const signOut = useCallback(async () => { await supabase.auth.signOut(); }, []);

  return (
    <AuthCtx.Provider value={{ session, userId, email: session?.user.email ?? null, ready, profile, saveProfile, signOut }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
