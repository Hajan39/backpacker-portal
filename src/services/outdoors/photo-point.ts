import type { Point } from "./outdoor-places";

/** Enough for a photo of a phone. Nothing of it leaves the browser. */
const MOST_BYTES = 40 * 1024 * 1024;
const GPS_TAG = 0x88_25;
const LITTLE_ENDIAN = 0x49_49;
const BIG_ENDIAN = 0x4d_4d;
const TIFF_MARK = 42;
const ENTRY = 12;
/** "Exif" and two zeros stand before the block in a JPEG and in a HEIC alike. */
const START = [0x45, 0x78, 0x69, 0x66, 0, 0];

/** A missing one reads as not a number, one that the phone wiped as zero. */
function gpsIn(view: DataView): Point | null {
  const order = view.getUint16(0);
  const little = order === LITTLE_ENDIAN;
  if (
    !(little || order === BIG_ENDIAN) ||
    view.getUint16(2, little) !== TIFF_MARK
  ) {
    return null;
  }
  const short = (at: number) => view.getUint16(at, little);
  const long = (at: number) => view.getUint32(at, little);
  /** Where the value of an entry stands, by its tag. */
  const entries = (at: number) =>
    new Map(
      Array.from({ length: short(at) }, (_, n) => {
        const entry = at + 2 + n * ENTRY;
        return [short(entry), entry + 8];
      })
    );
  const gpsAt = entries(long(4)).get(GPS_TAG);
  if (gpsAt === undefined) {
    return null;
  }
  const gps = entries(long(gpsAt));
  // Degrees, minutes and seconds, each a fraction; the side of the world before them.
  const degrees = (tag: number, negative: string) => {
    const side = gps.get(tag);
    const value = gps.get(tag + 1);
    if (side === undefined || value === undefined) {
      return Number.NaN;
    }
    const at = long(value);
    const part = (n: number) => long(at + n * 8) / long(at + n * 8 + 4);
    const sum = part(0) + part(1) / 60 + part(2) / 3600;
    return String.fromCharCode(view.getUint8(side)) === negative ? -sum : sum;
  };
  const point = { lat: degrees(1, "S"), lng: degrees(3, "W") };
  const real =
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180 &&
    (point.lat !== 0 || point.lng !== 0);
  return real ? point : null;
}

/** Where the photo was taken, or null when it does not say. */
export async function pointOfPhoto(file: Blob): Promise<Point | null> {
  const buffer = await file.slice(0, MOST_BYTES).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let at = bytes.indexOf(START[0]);
  while (at !== -1) {
    const from = at;
    if (START.every((byte, n) => bytes[from + n] === byte)) {
      try {
        const point = gpsIn(new DataView(buffer, at + START.length));
        if (point) {
          return point;
        }
      } catch {
        // Not a block after all, or a broken one.
      }
    }
    at = bytes.indexOf(START[0], at + 1);
  }
  return null;
}
