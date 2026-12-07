import { articles, gearDb, GENERATED_AT } from "@/lib/content/data";
import { updatedAt } from "@/lib/content/validate";
import { SiteShellClient } from "./site-shell-client";
import type { SiteStats } from "./site-stats";

/**
 * SiteShell — the shared page wrapper for ALL routes. SERVER COMPONENT:
 * computes the build-time statistics the chrome displays (faceplate LCD,
 * footer counters, build manifest) and hands them to SiteShellClient.
 * Every route renders <SiteShell>{page content}</SiteShell>.
 */

/* Build-time site statistics, computed once per page render on the server
   so no client component has to import the article/gear data modules. */
export function siteStats(): SiteStats {
  // Canonical published/updated dates via the updatedAt() helper — reading
  // the raw legacy .updatedAt field made this read "2025-01-12" even
  // though newer articles exist.
  const lastPublish = articles.reduce(
    (max, a) => (updatedAt(a) > max ? updatedAt(a) : max),
    "0000-00-00"
  );
  return {
    entryCount: articles.length + gearDb.length,
    lastPublish,
    articleCount: articles.length,
    gearCount: gearDb.length,
    generatedAt: GENERATED_AT,
    codes: [
      ...articles.map((a) => a.code),
      ...gearDb.map((g) => g.code),
      "TOOL-01", "TOOL-02", "TOOL-03", "TOOL-04", "TOOL-05",
      "TOOL-06", "TOOL-07", "TOOL-08", "TOOL-09",
    ],
  };
}

export function SiteShell({
  children,
  navItems,
  searchDisabled = false,
}: {
  children: React.ReactNode;
  navItems?: { label: string; href: string }[];
  searchDisabled?: boolean;
}) {
  return (
    <SiteShellClient stats={siteStats()} navItems={navItems} searchDisabled={searchDisabled}>
      {children}
    </SiteShellClient>
  );
}
