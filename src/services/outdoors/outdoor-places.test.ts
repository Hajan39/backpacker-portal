import { describe, expect, it } from "vitest";
import {
  choosePlaces,
  distanceKm,
  pinsFor,
  squaresIn,
  viewFrom,
  viewText,
} from "./outdoor-places";
import type { OutdoorPlace } from "@/types/outdoors";

const PRAGUE = { lat: 50.0755, lng: 14.4378 };
const BOX = { south: 50, west: 14, north: 50.5, east: 15 };
const place = (id: string, more: Partial<OutdoorPlace> = {}): OutdoorPlace => ({
  id,
  kind: "tent",
  lat: 50.1,
  lng: 14.5,
  ...more,
});

describe("the squares of a view", () => {
  it("are all it touches", () => {
    expect(
      squaresIn({ south: 50.2, west: 13.9, north: 50.6, east: 14.2 }, "sleep")
    ).toEqual([
      { what: "sleep", lat: 50, lng: 13 },
      { what: "sleep", lat: 50, lng: 14 },
    ]);
  });
  it("are smaller for water", () => {
    expect(
      squaresIn({ south: 50.3, west: 14.3, north: 50.4, east: 14.4 }, "water")
    ).toEqual([{ what: "water", lat: 50.25, lng: 14.25 }]);
  });
  it("go on behind the 180th meridian", () => {
    expect(
      squaresIn(
        { south: -17.5, west: 179.5, north: -17.2, east: 180.5 },
        "sleep"
      )?.map(({ lng }) => lng)
    ).toEqual([179, -180]);
  });
  it("are none when half a continent is in view", () => {
    expect(
      squaresIn({ south: 45, west: 5, north: 55, east: 25 }, "sleep")
    ).toBeNull();
  });
});

describe("what is shown", () => {
  const near = PRAGUE;
  it("is in view, once each, the nearest first", () => {
    const far = place("n2", { lat: 50.4 });
    const shown = choosePlaces(
      [far, place("n1"), place("n1"), place("n3", { lat: 51.2 })],
      { box: BOX, kinds: [], near }
    );
    expect(shown.map(({ id }) => id)).toEqual(["n1", "n2"]);
  });
  it("counts a campsite that takes vans among places for a car", () => {
    const shown = choosePlaces(
      [
        place("n1"),
        place("n2", { vehicle: true }),
        place("n3", { kind: "vehicle" }),
      ],
      { box: BOX, kinds: ["vehicle"], near }
    );
    expect(shown.map(({ id }) => id).sort()).toEqual(["n2", "n3"]);
  });
  it("keeps water whatever way of sleeping is chosen", () => {
    expect(
      choosePlaces([place("n1", { kind: "water" })], {
        box: BOX,
        kinds: ["hut"],
        near,
      })
    ).toHaveLength(1);
  });
});

it("measures how far a place is", () => {
  expect(distanceKm(PRAGUE, { lat: 49.1951, lng: 16.6068 })).toBeCloseTo(
    185,
    -1
  );
});

describe("a view in the address", () => {
  it("comes back as it was", () => {
    expect(viewFrom(viewText({ ...PRAGUE, zoom: 12 }))).toEqual({
      ...PRAGUE,
      zoom: 12,
    });
  });
  it.each([undefined, "", "50,14", "95,14,10", "50,14,99", "a,b,c", "1,2,3,4"])(
    "is refused when it is %s",
    (text) => {
      expect(viewFrom(text)).toBeNull();
    }
  );
});

describe("pins that would cover each other", () => {
  const TOWN = 12;
  const STREET = 19;
  it("leave one in a town and all in a street", () => {
    const close = [place("n1"), place("n2", { lat: 50.1001 })];
    expect(pinsFor(close, TOWN)).toEqual([close[0]]);
    expect(pinsFor(close, STREET)).toEqual(close);
  });
  it("keep those that are far enough from each other", () => {
    const far = [place("n1"), place("n2", { lat: 50.2 })];
    expect(pinsFor(far, TOWN)).toEqual(far);
  });
  it("keep a bed before a roof and a roof before a tap", () => {
    const pile = [
      place("n1", { kind: "toilets" }),
      place("n2", { kind: "shelter" }),
      place("n3", { kind: "hostel" }),
    ];
    expect(pinsFor(pile, TOWN).map(({ id }) => id)).toEqual(["n3"]);
    expect(pinsFor(pile.slice(0, 2), TOWN).map(({ id }) => id)).toEqual([
      "n2",
    ]);
  });
  it("keep the place somebody chose", () => {
    const pile = [place("n1"), place("n2", { kind: "water" })];
    expect(pinsFor(pile, TOWN, "n2").map(({ id }) => id)).toEqual(["n2"]);
  });
  it("keep what a member wrote about before the rest", () => {
    const pile = [place("n1"), { ...place("z9", { kind: "water" }), spot: {} }];
    expect(pinsFor(pile, TOWN).map(({ id }) => id)).toEqual(["z9"]);
    expect(pinsFor(pile, TOWN, "n1").map(({ id }) => id)).toEqual(["n1"]);
  });
  it("do not depend on the order they came in", () => {
    const pile = [place("n2"), place("n1")];
    expect(pinsFor(pile, TOWN)).toEqual(pinsFor([...pile].reverse(), TOWN));
  });
});
