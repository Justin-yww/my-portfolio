#!/usr/bin/env node
/**
 * One-shot image optimization for the static portfolio.
 * Generates WebP variants + JPEG fallbacks next to each photo master.
 */
import { readdir, unlink } from "node:fs/promises";
import { join, parse, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const IMG_DIR = join(__dirname, "..", "assets", "img");
const PHOTO_DIRS = [
  join(IMG_DIR, "profile"),
  join(IMG_DIR, "gallery", "milestones"),
  join(IMG_DIR, "gallery", "professional"),
  join(IMG_DIR, "gallery", "university"),
  join(IMG_DIR, "gallery", "side-projects"),
];

const PHOTO_WIDTHS = [400, 800, 1200];
const WEBP_QUALITY = 78;
const JPEG_QUALITY = 80;
const PROFILE_WIDTH = 560;

function baseName(filename) {
  return parse(filename).name;
}

async function optimizePhoto(srcPath, name, isProfile) {
  const outDir = dirname(srcPath);
  const widths = isProfile ? [PROFILE_WIDTH] : PHOTO_WIDTHS;
  const jpegW = isProfile ? PROFILE_WIDTH : 1200;

  for (const w of widths) {
    const out = join(outDir, `${name}-${w}.webp`);
    await sharp(srcPath)
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY, effort: 6 })
      .toFile(out);
    console.log(`  webp  ${name}-${w}.webp`);
  }

  // Write JPEG fallback to a distinct temp name first (macOS is
  // case-insensitive: Foo.JPG and Foo.jpg are the same path).
  const jpegName = `${name}.jpg`;
  const jpegOut = join(outDir, jpegName);
  const tmpOut = join(outDir, `${name}.opt.tmp.jpg`);
  await sharp(srcPath)
    .rotate()
    .resize({ width: jpegW, withoutEnlargement: true })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toFile(tmpOut);

  const { rename } = await import("node:fs/promises");
  // If source collides with destination on case-insensitive FS, remove
  // the source path only after the temp file exists, then rename temp.
  try {
    await unlink(jpegOut);
  } catch {
    /* may not exist under that exact casing */
  }
  await rename(tmpOut, jpegOut);
  console.log(`  jpeg  ${jpegName}`);
}

async function collectPhotoSources() {
  const sources = [];
  for (const dir of PHOTO_DIRS) {
    const files = await readdir(dir);
    for (const file of files) {
      if (/-\d+\.(webp|jpg|jpeg|png)$/i.test(file)) continue;
      if (/\.webp$/i.test(file)) continue;
      if (
        /^profile\.(jpe?g|png)$/i.test(file) ||
        /^img_.+\.(jpe?g|png)$/i.test(file)
      ) {
        sources.push(join(dir, file));
      }
    }
  }
  return sources;
}

async function main() {
  const photoSources = await collectPhotoSources();
  console.log(`Optimizing ${photoSources.length} photos…`);
  const toRemove = [];

  for (const srcPath of photoSources) {
    const file = srcPath.split("/").pop();
    const clean = baseName(file);
    const isProfile = clean === "profile";

    console.log(`\n${file}`);
    try {
      await optimizePhoto(srcPath, clean, isProfile);
      // On case-insensitive FS, Foo.JPG and Foo.jpg are the same path —
      // do not delete the source after writing the .jpg fallback.
      const outJpg = `${clean}.jpg`;
      if (file.toLowerCase() !== outJpg.toLowerCase()) {
        toRemove.push(srcPath);
      }
    } catch (err) {
      console.error(`  FAILED: ${err.message}`);
    }
  }

  console.log("\nCleaning original masters…");
  for (const srcPath of toRemove) {
    try {
      await unlink(srcPath);
      console.log(`  removed ${srcPath}`);
    } catch {
      /* already gone */
    }
  }

  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
