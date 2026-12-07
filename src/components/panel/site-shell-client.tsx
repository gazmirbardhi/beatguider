"use client";

import { useState, useEffect, type ReactNode } from "react";
import { FaceplateHeader, StickyNav } from "./chrome";
import { SiteFooter, SearchOverlay, ShortcutsHelp } from "./footer";
import { ThemeProvider, useTheme } from "./theme-toggle";
import { BootSplash, LedChase, ScrollToTopButton, PostSequence } from "./decorative";
import type { SiteStats } from "./site-stats";

/**
 * SiteShellClient — the interactive half of the shared page wrapper:
 * search overlay, shortcuts help, theme provider, boot/POST overlays.
 * Pure presentation lives in the children (server-rendered); the only
 * data it needs is the SiteStats object handed down from the server
 * SiteShell, which keeps the article/gear data modules out of this
 * client bundle.
 */
export function SiteShellClient({
  stats,
  children,
  navItems = [
    { label: "Gear", href: "/gear" },
    { label: "Software", href: "/software" },
    { label: "Fix", href: "/fix" },
    { label: "Learn", href: "/learn" },
    { label: "Tools", href: "/tools" },
    { label: "Mobile DJ", href: "/mobile-dj" },
  ],
  searchDisabled = false,
}: {
  stats: SiteStats;
  children: ReactNode;
  navItems?: { label: string; href: string }[];
  searchDisabled?: boolean;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <ThemeProvider>
      <BootSplash />
      <PostSequence />
      <LedChase />
      <GlobalKeyHandler setHelpOpen={setHelpOpen} setSearchOpen={setSearchOpen} />
      <div className="min-h-screen flex flex-col panel-surface">
        <FaceplateHeader entryCount={stats.entryCount} lastPublish={stats.lastPublish} />
        <StickyNav items={navItems} onSearchClick={searchDisabled ? undefined : () => setSearchOpen(true)} />

        <main id="main" className="flex-1">
          {children}
        </main>

        <SiteFooter stats={stats} />
        <ScrollToTopButton />

        <SearchOverlay open={searchOpen} setOpen={setSearchOpen} />
        <ShortcutsHelpRenderer
          open={helpOpen}
          setOpen={setHelpOpen}
          onOpenSearch={() => { setHelpOpen(false); setSearchOpen(true); }}
        />
      </div>
    </ThemeProvider>
  );
}

function GlobalKeyHandler({
  setHelpOpen,
  setSearchOpen,
}: {
  setHelpOpen: (v: boolean) => void;
  setSearchOpen: (v: boolean) => void;
}) {
  const { toggle } = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (inInput) return;
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "/" && !e.shiftKey) {
        e.preventDefault();
        setHelpOpen(false);
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, setHelpOpen, setSearchOpen]);

  return null;
}

function ShortcutsHelpRenderer({
  open,
  setOpen,
  onOpenSearch,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  onOpenSearch: () => void;
}) {
  const { toggle } = useTheme();
  return (
    <ShortcutsHelp
      open={open}
      setOpen={setOpen}
      onOpenSearch={onOpenSearch}
      onToggleTheme={toggle}
    />
  );
}
