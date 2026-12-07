import { existsSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/panel/site-shell";
import { ArticleView } from "@/components/panel/article-view";
import {
  getAllArticles,
  getArticle,
  getArticleBody,
  getArticleToc,
} from "@/lib/content/loader";
import { renderMdxBody } from "@/lib/content/mdx";
import { articles, freshnessStatus } from "@/lib/content/data";
import {
  absoluteUrl,
  techArticleJsonLd,
  reviewJsonLd,
  breadcrumbJsonLd,
  SITE_NAME,
} from "@/lib/seo";
import { publishedAt, updatedAt } from "@/lib/content/validate";
import { ARTICLE_IMAGE_SIZES, imageVariantSrcSet, stripImageExt } from "@/lib/content/image-variants";
import type { ArticleMeta } from "@/lib/content/types";
import { categoryName, type CategoryId } from "@/lib/content/categories";

type Category = CategoryId;

/* Shared article-page logic for all dynamic routes.
   Each route file calls renderArticlePage(category, params.slug).
   The MDX body is compiled here — at build time under static export —
   and handed to ArticleView as a pre-rendered node. */

export async function renderArticlePage(category: Category, slug: string) {
  const article = getArticle(category, slug);
  if (!article) notFound();

  const body = await renderMdxBody(getArticleBody(slug));
  const toc = getArticleToc(slug).map((t, i) => ({
    id: t.id,
    label: t.title.replace(/^Step \d+ — /, ""),
    n: String(i + 1).padStart(2, "0"),
  }));

  /* Freshness + related + next-article are resolved here (server) and
     passed into the client ArticleView, so the article data module never
     ships to the browser on article pages. */
  const freshness = freshnessStatus(article);
  const relatedArticles = (article.relatedArticles ?? [])
    .map((slug_) => articles.find((a) => a.slug === slug_))
    .filter((a): a is ArticleMeta => a !== undefined);
  const sameCategory = articles.filter(
    (a) => a.category === article.category && a.slug !== article.slug
  );
  const nextArticle =
    sameCategory[0] ?? articles.find((a) => a.slug !== article.slug);

  const articleLd = techArticleJsonLd(article);
  // Review node only for genuine hands-on gear reviews with real ratings —
  // null otherwise (see reviewJsonLd gating).
  const reviewLd = reviewJsonLd(article);
  const breadcrumbLd = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: categoryName(category), path: `/${category}` },
    { name: article.title, path: `/${category}/${slug}` },
  ]);

  return {
    article,
    element: (
      <SiteShell>
        {article.hero && (
          /* LCP preload — mirrors the AVIF <source> that ArticleImage emits
             for the hero (same srcSet + sizes via lib/content/image-variants)
             so the browser preloads exactly the candidate the <picture> will
             pick. React hoists this link into <head> at prerender; `type`
             lets AVIF-less browsers skip it instead of wasting a fetch. */
          <link
            rel="preload"
            as="image"
            href={`${stripImageExt(article.hero.src)}.avif`}
            imageSrcSet={imageVariantSrcSet(article.hero.src, article.hero.width, "avif")}
            imageSizes={ARTICLE_IMAGE_SIZES}
            type="image/avif"
            fetchPriority="high"
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
        />
        {reviewLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(reviewLd) }}
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
        <ArticleView
          article={article}
          body={body}
          toc={toc}
          freshness={freshness}
          relatedArticles={relatedArticles}
          nextArticle={nextArticle}
        />
      </SiteShell>
    ),
  };
}

export function generateArticleMetadata(category: Category, slug: string) {
  const article = getArticle(category, slug);
  if (!article) return { title: "Not found" };

  return metadataFor(article);
}

function metadataFor(article: ArticleMeta) {
  const path = `/${article.category}/${article.slug}`;
  /* Social card: prefer the generated /og/<slug>.png (1200×630 brand plate —
     scripts/gen-og.ts emits one per slug and prunes stale ones). og:image is
     fetched by crawlers as the exact URL with no content negotiation, and
     raw hero photos run up to ~1 MB at 1920px with a 3:2-ish aspect — a
     worse card than the purpose-built plate. hero.src is only the fallback
     while a brand-new slug's card hasn't been generated yet; the brand card
     is the last resort. */
  const ogCard = `/og/${article.slug}.png`;
  const hasOgCard = existsSync(join(process.cwd(), "public", ogCard));
  const ogImage = hasOgCard ? ogCard : article.hero?.src ?? "/og/brand.png";

  return {
    /* Long titles drop the " · BeatGuider" suffix instead of getting
       truncated — the full accurate title beats a cut-off one, and the
       site name adds 13 chars that push long titles past display
       length. Titles that fit keep the branded template. */
    title:
      article.title.length > 57
        ? { absolute: article.title }
        : article.title,
    description: article.description,
    keywords: article.tags,
    alternates: {
      canonical: path,
    },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
    openGraph: {
      title: article.title,
      description: article.description,
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      type: "article",
      locale: "en_US",
      publishedTime: publishedAt(article),
      modifiedTime: updatedAt(article),
      authors: [
        absoluteUrl(
          `/author/${article.author.toLowerCase().replace(/\s+/g, "-")}`
        ),
      ],
      section: categoryName(article.category),
      tags: article.tags,
      images: [
        {
          url: ogImage,
          /* Real hero dims only when the hero photo is the fallback card;
             the og/brand cards are always 1200×630. */
          ...(hasOgCard || !article.hero
            ? { width: 1200, height: 630, alt: `${article.title} — ${SITE_NAME}` }
            : { width: article.hero.width, height: article.hero.height, alt: article.hero.alt }),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.description,
      images: [ogImage],
    },
  };
}

export function articleStaticParams(category: Category) {
  return getAllArticles()
    .filter((a) => a.category === category)
    .map((a) => ({ slug: a.slug }));
}
