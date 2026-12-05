"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Line, Stop } from "./types";
import { useAuth } from "./auth";

// Palette lives in code (design tokens), DB colors are fallbacks.
const STOP_COLORS: Record<string, string> = { opening: "#4AA8E8", workshops: "#D6AD55", hacking: "#7D9B3C", meals: "#F07A2B", demos: "#6E4FD8", closing: "#EE6A55" };
const LINE_COLORS: Record<string, string> = { A: "#4AA8E8", B: "#6E4FD8", C: "#7D9B3C", D: "#EE6A55", E: "#D6AD55" };

let stopsCache: Stop[] | null = null;
let linesCache: Line[] | null = null;

export function useStops() {
  const [stops, setStops] = useState<Stop[]>(stopsCache ?? []);
  useEffect(() => {
    if (stopsCache) return;
    supabase.from("stops").select("*").order("position").then(({ data }) => {
      stopsCache = ((data as Stop[]) ?? []).map((x) => ({ ...x, color: STOP_COLORS[x.slug] ?? x.color }));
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
      linesCache = ((data as Line[]) ?? []).map((x) => ({ ...x, color: LINE_COLORS[x.letter] ?? x.color }));
      setLines(linesCache);
    });
  }, []);
  return lines;
}

export function useProfile() {
  const { profile, saveProfile } = useAuth();
  return [profile, saveProfile] as const;
}
