"use client";

import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import {
  SpecPlate,
  QuickAnswer,
  SpecTable,
  VerdictCard,
  SourcesList,
  TestedBadge,
  ResearchBadge,
  LongTermBadge,
  FreshnessIndicator,
  ReadingTimeChip,
  ShareButton,
  ModuleCard,
  ArticleImage,
} from "./components";
import { ReaderBar } from "./chrome";
import type { ArticleMeta } from "@/lib/content/types";
import { categoryName } from "@/lib/content/categories";

/* ════════════════════════════════════════════════════════════════
   ArticleView — shared article page template.
   Renders any article from its ArticleMeta. Used by all article
   dynamic routes (/fix/[slug], /gear/[slug], etc.).

   The article body arrives as a pre-compiled MDX node (built at
   page-prerender time by src/lib/content/mdx.tsx from
   content/articles/<slug>.mdx) — the PANEL body components (steps,
   callouts, the interactive checklist) hydrate on the client exactly
   as before. TOC entries + reading time are computed from the same
   MDX source at build time and passed in as props.
   ════════════════════════════════════════════════════════════════ */

export function ArticleView({
  article,
  body,
  toc,
  freshness,
  relatedArticles,
  nextArticle,
}: {
  article: ArticleMeta;
  body: ReactNode;
  toc: { id: string; label: string; n: string }[];
  /* freshness / related / next are resolved on the server (see
     render-article.tsx) and passed in, so this client component never
     imports the article data module. */
  freshness: "fresh" | "recheck" | "stale";
  relatedArticles: ArticleMeta[];
  nextArticle?: ArticleMeta;
}) {
  const [active, setActive] = useState<string>("");

  // TOC entries derive from the article's real <Section> markers in its
  // MDX body — anchors always exist on the page (no dead in-page links).
  const tocItems = toc;

  // TOC active-section tracking — observes the real section ids
  useEffect(() => {
    if (tocItems.length === 0) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-112px 0px -65% 0px", threshold: [0, 0.25, 0.5, 1] }
    );
    tocItems.forEach((it) => {
      const el = document.getElementById(it.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [article.slug]);

  // reading time — computed from the MDX body's real word count at build
  // time (scripts/gen-content.ts), never hand-written per spec §8
  const readingTime = article.readingTime;

  // Spec-plate rows — only rows backed by real article data render.
  // Articles without tested/difficulty/time frontmatter show no spec
  // table at all, never an all-dash placeholder table.
  const specRows = [
    { label: "Applies to", value: article.tested?.equipment?.[0] ?? "" },
    { label: "Software", value: article.tested?.software?.join(", ") || "" },
    { label: "Platforms", value: article.tested?.platforms?.join(", ") || "" },
    { label: "Environment", value: article.tested?.environment ?? "" },
    { label: "Difficulty", value: article.difficulty ?? "" },
    { label: "Time", value: article.estimatedTime ?? "" },
  ].filter((r) => r.value !== "");

  return (
    <>
      <ReaderBar
        code={article.code}
        title={article.title}
        backHref={`/${article.category}`}
        sections={tocItems}
      />

      <article id="specimen-article" className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        {/* breadcrumb */}
        <nav className="flex items-center gap-2 mb-6 text-xs" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-amber tap" style={{ color: "var(--panel-silk-muted)" }}>HOME</Link>
          <span style={{ color: "var(--panel-silk-muted)" }}>/</span>
          <Link href={`/${article.category}`} className="hover:text-amber tap" style={{ color: "var(--panel-silk-muted)" }}>
            {categoryName(article.category).toUpperCase()}
          </Link>
          <span style={{ color: "var(--panel-silk-muted)" }}>/</span>
          <span className="mono" style={{ color: "var(--amber)" }}>{article.code}</span>
        </nav>

        {/* TOC diagnostic chips — derived from this article's body sections */}
        <TOCChips active={active} items={tocItems} />

        {/* Spec plate */}
        <SpecPlate>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="codechip">{article.code}</span>
            {article.experienceType === "hands-on" || article.experienceType === "long-term-owned" ? (
              <TestedBadge />
            ) : article.experienceType === "research-based" ? (
              <ResearchBadge />
            ) : (
              <LongTermBadge />
            )}
            {/* Freshness derives from real dates (lastVerified ?? updatedDate
                ?? publishedDate) via freshnessStatus() — see data.ts. */}
            <FreshnessIndicator status={freshness} />
          </div>
          <h1
            className="font-(family-name:--font-chakra) font-bold text-2xl sm:text-3xl lg:text-4xl leading-tight mb-3"
            style={{ color: "var(--text2)" }}
          >
            {article.title}
          </h1>
          <p className="text-base mb-4" style={{ color: "var(--body)" }}>{article.description}</p>
          {/* Meta row — each field wrapped with its separator as a single
              non-breaking unit, so flex-wrap never leaves a stray “·” at the
              start of a wrapped line on narrow phones. */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs mono mb-5" style={{ color: "var(--panel-silk-muted)" }}>
            <span className="whitespace-nowrap flex items-center gap-1.5">
              {article.author.toLowerCase().replace(/\s+/g, "-") === "dj-mondi" ? (
                /* Tiny byline avatar served from the optimized AVIF/WebP
                   companions (4.7 KB vs the 59 KB JPEG). fetchPriority="low"
                   also stops React's SSR image-preload from emitting a head
                   <link> that would compete with the LCP hero preload. */
                <picture>
                  <source srcSet="/images/author/dj-mondi.avif" type="image/avif" />
                  <source srcSet="/images/author/dj-mondi.webp" type="image/webp" />
                  <img
                    src="/images/author/dj-mondi.jpeg"
                    alt="DJ Mondi"
                    width={1080}
                    height={1080}
                    loading="eager"
                    fetchPriority="low"
                    className="w-4 h-4 rounded-full object-cover border border-(--line)"
                  />
                </picture>
              ) : null}
              By <Link href={`/author/${article.author.toLowerCase().replace(/\s+/g, "-")}`} className="hover:text-amber tap" style={{ color: "var(--text2)" }}>{article.author}</Link></span>
            <span className="whitespace-nowrap">· Published {article.publishedDate}</span>
            {article.updatedDate && (
              <span className="whitespace-nowrap">· Updated {article.updatedDate}</span>
            )}
            {article.lastVerified && (
              <span className="whitespace-nowrap">· Verified {article.lastVerified}</span>
            )}
            <ReadingTimeChip minutes={readingTime} />
          </div>
          {specRows.length > 0 && (
            <SpecTable
              caption="Spec plate"
              rows={specRows}
            />
          )}
        </SpecPlate>

        {/* Hero image — rendered above the article body when frontmatter
            provides one. Explicit width/height + fetchpriority=high
            prevent CLS. */}
        {article.hero && (
          <div className="max-w-[68ch] mx-auto mt-8">
            <ArticleImage
              src={article.hero.src}
              alt={article.hero.alt}
              width={article.hero.width}
              height={article.hero.height}
              caption={article.hero.caption}
              hero
            />
          </div>
        )}

        {/* Quick answer */}
        {article.quickAnswer && (
          <div className="max-w-[68ch] mx-auto prose-panel mt-6">
            <QuickAnswer>{article.quickAnswer}</QuickAnswer>
          </div>
        )}

        {/* Article body — MDX compiled at build time, unique per article */}
        <div className="max-w-[68ch] mx-auto prose-panel mt-6">
          {body}
        </div>

        {/* Verdict + share — anchored to the reading column (matches the
            68ch body width) with a divider. The “End of article” label
            balances the right-aligned share button so it reads as an
            intentional row, not an orphaned floating control. */}
        <div className="max-w-[68ch] mx-auto mt-8 pt-5 border-t border-(--line)">
          <div className="flex items-center justify-between gap-3 mb-4">
            <span className="silk" style={{ color: "var(--panel-silk-muted)" }}>End of article</span>
            <ShareButton label="Share article" />
          </div>
          {article.verdict && (
            <VerdictCard
              title={article.verdict.title}
              meta={[article.code, ...(article.verdict.meta ?? [])]}
              rows={article.verdict.rows}
            />
          )}
        </div>

        {/* Sources */}
        {article.sources && article.sources.length > 0 && (
          <div className="max-w-[68ch] mx-auto mt-8">
            <h2 className="font-(family-name:--font-chakra) font-semibold text-xl mb-2" style={{ color: "var(--text2)" }}>
              Sources
            </h2>
            <SourcesList sources={article.sources} />
          </div>
        )}

        {/* Affiliate disclosure */}
        {article.affiliateEligible && (
          <div className="max-w-[68ch] mx-auto mt-8 pt-4 border-t border-(--line)">
            <p className="text-xs" style={{ color: "var(--panel-silk-muted)" }}>
              Affiliate disclosure · BeatGuider may earn a commission on purchases made through
              affiliate links. Prices are set by the retailer. Affiliation does not influence
              test methodology or ratings — the Tested LED is lit only from validated frontmatter.
            </p>
          </div>
        )}

        {/* Related articles */}
        {relatedArticles.length > 0 && (
          <div className="max-w-7xl mx-auto mt-12">
            <h2 className="font-(family-name:--font-chakra) font-semibold text-xl mb-4" style={{ color: "var(--text2)" }}>
              Related modules
            </h2>
            {/* columns adapt to the card count — 2 cards never leave a
                third-column hole in the grid */}
            <div
              className={`grid grid-cols-1 gap-4 ${
                relatedArticles.length === 1
                  ? "max-w-160"
                  : relatedArticles.length === 2
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {relatedArticles.map((r) => (
                <ModuleCard
                  key={r!.code}
                  code={r!.code}
                  title={r!.title}
                  subtitle={r!.description}
                  led={r!.experienceType === "hands-on" || r!.experienceType === "long-term-owned" ? "g" : "a"}
                  accent={r!.experienceType === "hands-on" || r!.experienceType === "long-term-owned" ? "g" : "amber"}
                  href={`/${r!.category}/${r!.slug}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Next article CTA — keeps readers on the site, lowers bounce rate */}
        <NextArticleCta nextArticle={nextArticle} />
      </article>
    </>
  );
}

/* Next article CTA — suggests the next article to read. The candidate is
   resolved on the server (first other article of the same category, else
   any other article) and passed in as a prop. */
function NextArticleCta({ nextArticle }: { nextArticle?: ArticleMeta }) {
  if (!nextArticle) return null;

  return (
    <div className="max-w-[68ch] mx-auto mt-12">
      <Link
        href={`/${nextArticle.category}/${nextArticle.slug}`}
        className="modcard block p-5 group transition-colors hover:bg-(--plate)"
        style={{ borderLeftColor: "var(--acc)" }}
      >
        <div className="flex items-center gap-2 mb-2">
          <span className="led led-a led-breathe" aria-hidden="true" />
          <span className="silk" style={{ color: "var(--panel-silk-muted)" }}>Next module · keep reading</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="codechip mb-1">{nextArticle.code}</span>
            <h3
              className="font-(family-name:--font-chakra) font-semibold text-base sm:text-lg leading-tight mt-1"
              style={{ color: "var(--text2)" }}
            >
              {nextArticle.title}
            </h3>
            <p className="text-xs mt-1" style={{ color: "var(--body)" }}>
              {nextArticle.description}
            </p>
          </div>
          <span style={{ color: "var(--amber)" }} aria-hidden="true" className="shrink-0">
            <svg width="24" height="24" viewBox="0 0 16 16" fill="none">
              <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </Link>
    </div>
  );
}

/* TOC diagnostic chips — active-section tracking. Items come from the
   article's real body sections, so every #anchor resolves. */
function TOCChips({ active, items }: { active: string; items: { id: string; label: string; n: string }[] }) {
  if (items.length === 0) return null;

  return (
    <div className="mx-auto max-w-7xl mb-6 relative">
      <nav aria-label="Diagnostic map" className="scroll-x -mx-4 sm:mx-0 px-4 sm:px-0">
        <ol className="flex items-center gap-2 no-scrollbar w-max pb-1">
          {items.map((it) => {
            const isActive = active === it.id;
            return (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  className="diagchip"
                  style={isActive ? { background: "#161616", borderColor: "var(--amber)", boxShadow: "0 0 0 1px var(--amber), 0 0 8px rgba(255,176,0,0.25)" } : undefined}
                  aria-current={isActive ? "true" : undefined}
                >
                  <span style={{ color: isActive ? "var(--amber)" : "var(--vu-g)" }}>{it.n}</span>
                  {it.label}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      {/* right-edge fade — mobile only, signals more chips to the right of
          the horizontal TOC scroll. Wide enough (w-12) to read clearly
          against the page background. */}
      <div
        className="sm:hidden pointer-events-none absolute right-0 top-0 bottom-1 w-12 bg-linear-to-l from-(--bg) via-(--bg)/70 to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}
