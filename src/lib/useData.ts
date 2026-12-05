"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Line, Stop } from "./types";
import { useAuth } from "./auth";

// Palette lives in code (design tokens), DB colors are fallbacks.
const STOP_COLORS: Record<string, string> = { opening: "#F63735", workshops: "#39AEE8", hacking: "#7454EE", meals: "#388C29", demos: "#DA3286", closing: "#101010" };
const LINE_COLORS: Record<string, string> = { A: "#F63735", B: "#39AEE8", C: "#388C29", D: "#F87032", E: "#DA3286" };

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
