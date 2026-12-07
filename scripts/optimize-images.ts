import sharp from "sharp";
import fs from "fs";
import path from "path";

const PUBLIC_DIR = path.resolve("public");

/* Content-image dirs that get AVIF/WebP <picture> sources (ArticleImage
   derives `${base}.webp` / `${base}.avif` for every src). public/og is
   intentionally NOT processed: og:image meta tags are fetched by crawlers
   as the exact URL (always .png), so derivatives would be dead weight. */
const IMAGE_DIRS = [
  path.join(PUBLIC_DIR, "images", "author"),
  path.join(PUBLIC_DIR, "articles"),
  path.join(PUBLIC_DIR, "gear"),
];

/* Responsive breakpoints — downscaled companions are written as
   `<base>-<width>.<ext>` for every breakpoint strictly below the source's
   real pixel width (never upscaled). MUST stay in sync with
   RESPONSIVE_WIDTHS in src/lib/content/image-variants.ts, which builds the
   srcSet/preload descriptors ArticleImage and the LCP preload consume. */
const RESPONSIVE_WIDTHS = [640, 1280];

// AVIF quality: 30 = good balance of size/quality for photos
// WebP quality: 80 = high quality fallback
const AVIF_QUALITY = 30;
const WEBP_QUALITY = 80;

async function processDirectory(dir: string) {
  if (!fs.existsSync(dir)) return 0;

  const files = fs.readdirSync(dir);
  let converted = 0;

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (ext !== ".png" && ext !== ".jpg" && ext !== ".jpeg") continue;

    const inputPath = path.join(dir, file);
    const base = inputPath.replace(/\.(png|jpg|jpeg)$/i, "");
    const srcMtime = fs.statSync(inputPath).mtimeMs;

    const meta = await sharp(inputPath).metadata();
    const srcWidth = meta.width ?? 0;

    /* One entry per output file. Freshness is per-output so adding a new
       breakpoint regenerates only what's missing — existing full-res
       derivatives are never rewritten (keeps tracked binaries diff-stable). */
    const outputs: { out: string; width?: number; format: "avif" | "webp" }[] = [];
    for (const format of ["avif", "webp"] as const) {
      outputs.push({ out: `${base}.${format}`, format });
      for (const w of RESPONSIVE_WIDTHS) {
        if (w < srcWidth) {
          outputs.push({ out: `${base}-${w}.${format}`, width: w, format });
        }
      }
    }
    const fresh = (p: string) =>
      fs.existsSync(p) && fs.statSync(p).mtimeMs > srcMtime;
    const pending = outputs.filter((o) => !fresh(o.out));
    if (pending.length === 0) continue;

    try {
      for (const o of pending) {
        let pipeline = sharp(inputPath);
        if (o.width) {
          pipeline = pipeline.resize({ width: o.width, withoutEnlargement: true });
        }
        if (o.format === "avif") {
          await pipeline.avif({ quality: AVIF_QUALITY, effort: 6 }).toFile(o.out);
        } else {
          await pipeline.webp({ quality: WEBP_QUALITY, effort: 6 }).toFile(o.out);
        }
      }
      converted++;
      const variants = pending.filter((o) => o.width).length;
      console.log(
        `  ✓ ${path.relative(PUBLIC_DIR, inputPath)} → ${pending.length} output(s)` +
          (variants ? ` (${variants} responsive)` : "")
      );
    } catch (err) {
      console.error(`  ✗ ${file}: ${err}`);
    }
  }

  return converted;
}

async function main() {
  console.log("🖼 Image optimization — converting PNG/JPG to AVIF + WebP\n");

  let total = 0;
  for (const dir of IMAGE_DIRS) {
    console.log(`Scanning: ${path.relative(PUBLIC_DIR, dir)}/`);
    const count = await processDirectory(dir);
    total += count;
    console.log(`  Converted: ${count}\n`);
  }

  console.log(`✅ Total converted: ${total}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
