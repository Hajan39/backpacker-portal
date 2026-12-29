/**
 * Redraws the icons and opening screens of the apps from the drawings in public/.
 *
 *   node scripts/marketing/render-app-icons.mjs
 */
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const RES = "android/app/src/main/res";
const ASSETS = "ios/App/App/Assets.xcassets";
const TEAL = "#0f766e";
const NIGHT = "#181b1a";
const DENSE = 600;
/** Pixels for one unit of Android. */
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const APPLE = 1024;

/** The logo in the colours it has on teal, without the square under it. */
const ON_TEAL = "on-teal";
const SQUARE = /<rect[^>]*>/;
const VIEW = 'viewBox="0 0 512 512"';
const MARK_VIEW = 'viewBox="79 87.25 354 337.5"';

function drawing(file) {
  if (file !== ON_TEAL) {
    return readFileSync(`${ROOT}public/${file}`);
  }
  const icon = readFileSync(`${ROOT}public/icons/icon.svg`, "utf8");
  return Buffer.from(icon.replace(SQUARE, "").replace(VIEW, MARK_VIEW));
}
const draw = (file, size) =>
  sharp(drawing(file), { density: DENSE })
    .resize(size, size, { fit: "contain", background: "#0000" })
    .png()
    .toBuffer();

/** A drawing in the middle of a square, over the given share of it. */
async function centred(file, size, share, background = "#0000") {
  return sharp({
    create: { width: size, height: size, channels: 4, background },
  }).composite([{ input: await draw(file, Math.round(size * share)) }]);
}
async function save(image, file, opaque = false) {
  mkdirSync(dirname(ROOT + file), { recursive: true });
  // A store refuses an icon with an alpha channel.
  const flat = opaque
    ? sharp(await image.png().toBuffer()).removeAlpha()
    : image;
  await flat.png({ compressionLevel: 9 }).toFile(ROOT + file);
}

const jobs = [];
for (const [name, scale] of Object.entries(DENSITIES)) {
  const px = (units) => Math.round(units * scale);
  const mipmap = `${RES}/mipmap-${name}`;
  const circle = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><circle cx="1" cy="1" r="1"/></svg>`
  );
  jobs.push(
    // Before Android 8, without a shape of its own.
    save(
      sharp(await draw("icons/icon.svg", px(48))),
      `${mipmap}/ic_launcher.png`
    ),
    save(
      sharp(
        await (await centred(ON_TEAL, px(48), 0.62, TEAL)).png().toBuffer()
      ).composite([
        {
          input: await sharp(circle, { density: DENSE })
            .resize(px(48))
            .png()
            .toBuffer(),
          blend: "dest-in",
        },
      ]),
      `${mipmap}/ic_launcher_round.png`
    ),
    // 108 units, of which a phone shows at least the middle 66.
    save(
      await centred(ON_TEAL, px(108), 0.46),
      `${mipmap}/ic_launcher_foreground.png`
    ),
    save(
      await centred("brand/mark-white.svg", px(108), 0.46),
      `${mipmap}/ic_launcher_monochrome.png`
    ),
    save(
      await centred("brand/mark-white.svg", px(24), 0.92),
      `${RES}/drawable-${name}/ic_stat_notify.png`
    )
  );
}
jobs.push(
  // 288 units, of which the circle in the middle has 192.
  save(
    await centred("brand/mark.svg", 864, 0.42),
    `${RES}/drawable-xxhdpi/splash_icon.png`
  ),
  save(
    await centred("brand/mark-dark.svg", 864, 0.42),
    `${RES}/drawable-night-xxhdpi/splash_icon.png`
  ),
  save(
    await centred("brand/mark.svg", 480, 0.8),
    `${ASSETS}/Splash.imageset/splash.png`
  ),
  save(
    await centred("brand/mark-dark.svg", 480, 0.8),
    `${ASSETS}/Splash.imageset/splash-dark.png`
  ),
  save(
    await centred(ON_TEAL, APPLE, 0.66, TEAL),
    `${ASSETS}/AppIcon.appiconset/AppIcon.png`,
    true
  ),
  save(
    await centred("brand/mark-dark.svg", APPLE, 0.66, NIGHT),
    `${ASSETS}/AppIcon.appiconset/AppIcon-dark.png`,
    true
  ),
  // The phone colours it by how light it is.
  save(
    await centred("brand/mark-white.svg", APPLE, 0.66, "#000"),
    `${ASSETS}/AppIcon.appiconset/AppIcon-tinted.png`,
    true
  ),
  save(
    await centred(ON_TEAL, 512, 0.66, TEAL),
    "store/google-play/icon.png",
    true
  )
);
await Promise.all(jobs);
