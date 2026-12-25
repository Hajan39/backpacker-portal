/**
 * Redraws every icon file from the two drawings in public/icons.
 *
 *   node scripts/marketing/render-icons.mjs
 *
 * icon.svg is the logo; icon-small.svg has a plain pin and one road, so that
 * it can still be read at 16 pixels.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const PUBLIC = fileURLToPath(new URL("../../public/", import.meta.url));
const TEAL = "#0f766e";
const ICO_HEADER = 6;
const ICO_ENTRY = 16;
const DENSE = 300;
const read = (file) => readFileSync(PUBLIC + file);

const draw = (svg, size) =>
  sharp(svg, { density: DENSE }).resize(size, size, {
    fit: "contain",
    background: "#0000",
  });
/** No transparent corners: the phone cuts its own shape. */
const full = async (size, share) => {
  const inner = Math.round(size * share);
  return sharp({
    create: { width: size, height: size, channels: 3, background: TEAL },
  }).composite([
    { input: await draw(read("icons/icon.svg"), inner).png().toBuffer() },
  ]);
};
const save = (image, file) =>
  image.png({ compressionLevel: 9 }).toFile(PUBLIC + file);

function ico(images) {
  const head = Buffer.alloc(ICO_HEADER + ICO_ENTRY * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = ICO_HEADER + ICO_ENTRY * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(({ png }) => png)]);
}

const logo = read("icons/icon.svg");
const small = read("icons/icon-small.svg");
await Promise.all([
  save(draw(logo, 192), "icons/icon-192.png"),
  save(draw(logo, 512), "icons/icon-512.png"),
  save(await full(180, 1), "icons/apple-touch-icon.png"),
  // Android may cut off a fifth on every side.
  save(await full(512, 0.82), "icons/icon-maskable-512.png"),
  save(draw(small, 32), "favicon.png"),
  save(draw(read("brand/mark-white.svg"), 32), "favicon-white.png"),
]);
writeFileSync(
  `${PUBLIC}favicon.ico`,
  ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({
        size,
        png: await draw(small, size).png().toBuffer(),
      }))
    )
  )
);
