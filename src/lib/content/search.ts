/*
  BeatGuider unified search index — articles + gear + tools in a single
  searchable collection so the ⌘K search overlay can return matches
  across all content types. No fabrication — every entry references real
  content.

  Split out of data.ts so the search overlay can import() this module on
  first open instead of the index being bundled eagerly into the shared
  client chunk on every route.
*/

import { articles, gearDb } from "./data";
import type { SearchEntry } from "./types";

export function buildSearchIndex(): SearchEntry[] {
  const fromArticles: SearchEntry[] = articles.map((a) => ({
    code: a.code,
    title: a.title,
    description: a.description,
    href: `/${a.category}/${a.slug}`,
    led:
      a.experienceType === "hands-on" || a.experienceType === "long-term-owned"
        ? "g"
        : a.experienceType === "research-based"
        ? "data"
        : "a",
    kind: "article",
  }));

  const fromGear: SearchEntry[] = gearDb.map((g) => ({
    code: g.code,
    title: `${g.manufacturer} ${g.model}`,
    description: `${g.category} · ${g.status === "active" ? "active" : "discontinued"} · ${g.tested ? "tested" : "spec-only"}`,
    href: "/tools",
    led: g.tested ? "g" : "off",
    kind: "gear",
  }));

  const fromTools: SearchEntry[] = [
    {
      code: "TOOL-01",
      title: "BPM & Timing Calculator",
      description: "ms from BPM, note timing, bars/beats, common delay timings",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-02",
      title: "Camelot / Harmonic Mixing Calculator",
      description: "compatible keys from a known key — reference only, no audio key detection",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-03",
      title: "Mobile DJ Power Calculator",
      description: "continuous load, peak allowance, suggested generator range, safety margin",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-04",
      title: "Gear Dueler",
      description: "interactive side-by-side comparison of two supported products",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-05",
      title: "Key / BPM Matcher",
      description: "find compatible tracks by BPM + Camelot key — reference only, no audio key detection",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-06",
      title: "Set Length Planner",
      description: "calculate total set duration from track count + average BPM",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-07",
      title: "BPM Tap Detector",
      description: "tap to the beat and get BPM — the #1 most-used DJ tool",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-08",
      title: "DJ Fee Calculator",
      description: "calculate your gig fee based on hours, equipment, and travel",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
    {
      code: "TOOL-09",
      title: "Cue Point Calculator",
      description: "calculate phrase-locked cue point positions from BPM",
      href: "/tools",
      led: "a",
      kind: "tool",
    },
  ];

  return [...fromArticles, ...fromGear, ...fromTools];
}
