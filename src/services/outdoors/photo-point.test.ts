import { expect, it } from "vitest";
import { pointOfPhoto } from "./photo-point";

type Fraction = [number, number];
/** A block as a phone writes it: one entry that leads to the position. */
function photo(
  lat: Fraction[],
  lng: Fraction[],
  { sides = "NE", little = true, before = "junk Exif junk" } = {}
) {
  const view = new DataView(new ArrayBuffer(128));
  const short = (at: number, value: number) => view.setUint16(at, value, little);
  const long = (at: number, value: number) => view.setUint32(at, value, little);
  view.setUint16(0, little ? 0x4949 : 0x4d4d);
  short(2, 42);
  long(4, 8);
  short(8, 1);
  short(10, 0x8825);
  long(18, 26);
  short(26, 4);
  for (const [n, value] of [sides.charCodeAt(0), 80, sides.charCodeAt(1), 104].entries()) {
    short(28 + n * 12, n + 1);
    if (n % 2) {
      long(36 + n * 12, value);
    } else {
      view.setUint8(36 + n * 12, value);
    }
  }
  for (const [n, [top, bottom]] of [...lat, ...lng].entries()) {
    long(80 + n * 8, top);
    long(84 + n * 8, bottom);
  }
  return new Blob([before, "Exif\0\0", view.buffer, "the picture"]);
}
const LAT: Fraction[] = [[50, 1], [51, 1], [1123, 100]];
const LNG: Fraction[] = [[14, 1], [18, 1], [45, 10]];

it("reads where a photo was taken, in both orders of bytes", async () => {
  for (const little of [true, false]) {
    const point = await pointOfPhoto(photo(LAT, LNG, { little }));
    expect(point?.lat).toBeCloseTo(50.853_12, 5);
    expect(point?.lng).toBeCloseTo(14.301_25, 5);
  }
});

it("knows the south and the west", async () => {
  const point = await pointOfPhoto(photo(LAT, LNG, { sides: "SW" }));
  expect(point?.lat).toBeCloseTo(-50.853_12, 5);
  expect(point?.lng).toBeCloseTo(-14.301_25, 5);
});

it.each([
  ["zeros, which a phone writes instead", photo([[0, 1], [0, 1], [0, 1]], [[0, 1], [0, 1], [0, 1]])],
  ["fractions of nothing", photo([[0, 0], [0, 0], [0, 0]], LNG)],
  ["a place off the map", photo([[99, 1], [0, 1], [0, 1]], LNG)],
  ["a block cut in the middle", photo(LAT, LNG).slice(0, 50)],
  ["a picture without a block", new Blob(["Exif and nothing else"])],
  ["an empty file", new Blob([])],
])("finds no position in %s", async (_, file) => {
  expect(await pointOfPhoto(file)).toBeNull();
});
