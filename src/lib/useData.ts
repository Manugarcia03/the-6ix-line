"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Line, Stop } from "./types";

let stopsCache: Stop[] | null = null;
let linesCache: Line[] | null = null;

export function useStops() {
  const [stops, setStops] = useState<Stop[]>(stopsCache ?? []);
  useEffect(() => {
    if (stopsCache) return;
    supabase.from("stops").select("*").order("position").then(({ data }) => {
      stopsCache = (data as Stop[]) ?? [];
      setStops(stopsCache);
    });
  }, []);
  return stops;
}

export function useLines() {
  const [lines, setLines] = useState<Line[]>(linesCache ?? []);
  useEffect(() => {
    if (linesCache) return;
    supabase.from("lines").select("*").order("letter").then(({ data, error }) => {
      if (error) return;
      linesCache = (data as Line[]) ?? [];
      setLines(linesCache);
    });
  }, []);
  return lines;
}

export function useProfile() {
  const [profile, setProfile] = useState<{ name: string; line: string }>({ name: "", line: "" });
  useEffect(() => {
    try {
      const raw = localStorage.getItem("p6-profile");
      if (raw) setProfile(JSON.parse(raw));
    } catch {}
  }, []);
  const save = (p: { name: string; line: string }) => {
    setProfile(p);
    localStorage.setItem("p6-profile", JSON.stringify(p));
  };
  return [profile, save] as const;
}
