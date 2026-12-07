/*
  BeatGuider responsive-image contract — shared by ArticleImage (client,
  components.tsx) and the article-page LCP preload link (server,
  render-article.tsx) so BOTH describe the exact same responsive
  candidates. If the pipeline or the breakpoints change, change them here
  and both sides stay in sync.

  scripts/optimize-images.ts writes downscaled companions named
  `<base>-<width>.<ext>` next to every source image it processes — but
  ONLY for breakpoints strictly below the source's real pixel width
  (never upscales). ArticleImage therefore gates each breakpoint entry on
  the declared `width` prop, which matches the source width (verified:
  all 35 article image srcs). The full-resolution derivative keeps its
  unsuffixed name (`<base>.<ext>`) so existing files stay valid.
*/

export const RESPONSIVE_WIDTHS = [640, 1280] as const;

/* Article hero + body images render inside the 68ch reading column
   (max-w-[68ch] mx-auto): ~600px wide on desktop, full viewport minus
   page padding on phones. Slightly over-estimating sizes is safe — it
   only ever picks the next-larger variant. */
export const ARTICLE_IMAGE_SIZES =
  "(min-width: 768px) 600px, calc(100vw - 32px)";

export function stripImageExt(src: string): string {
  return src.replace(/\.(avif|webp|jpg|jpeg|png)$/i, "");
}

/* srcSet for one derivative format — variants first (small → large),
   full resolution last with its true width descriptor. */
export function imageVariantSrcSet(
  src: string,
  width: number,
  ext: "avif" | "webp"
): string {
  const base = stripImageExt(src);
  return [
    ...RESPONSIVE_WIDTHS.filter((w) => w < width).map(
      (w) => `${base}-${w}.${ext} ${w}w`
    ),
    `${base}.${ext} ${width}w`,
  ].join(", ");
}
