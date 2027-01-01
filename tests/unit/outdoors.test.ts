import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { placeOf, queryFor } from "../../api/_outdoors";
import handler from "../../api/newsletter";

/* Places outdoors from OpenStreetMap. Its server is replaced. */

let asked: { url: string; body: string; agent: string | null }[];
let reply: () => Response | Promise<Response>;
let visitor = 0;

const HUT = {
  type: "way",
  id: 7,
  center: { lat: 50.812_345_678, lon: 14.3 },
  tags: { tourism: "wilderness_hut", name: "Kamenice", drinking_water: "no" },
};
const question = (query: string, init: RequestInit = {}) =>
  handler(
    new Request(
      `https://www.backpackerportal.com/api/newsletter?do=outdoors&${query}`,
      { headers: { "x-forwarded-for": `10.0.0.${visitor}` }, ...init }
    )
  );

beforeEach(() => {
  visitor += 1;
  asked = [];
  reply = () => Response.json({ elements: [HUT] });
  vi.spyOn(console, "error").mockReturnValue();
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
    asked.push({
      url,
      body: String(init.body),
      agent: new Headers(init.headers).get("user-agent"),
    });
    return Promise.resolve(reply());
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a question for a square", () => {
  it("is answered and kept for everybody", async () => {
    const response = await question("what=sleep&lat=50&lng=14");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("s-maxage=604800");
    // Kept apart from what the apps get, or they could not read it.
    expect(response.headers.get("vary")).toBe("Origin");
    expect(await response.json()).toEqual({
      places: [
        {
          id: "w7",
          kind: "hut",
          lat: 50.812_346,
          lng: 14.3,
          name: "Kamenice",
          water: false,
        },
      ],
      more: false,
    });
    expect(asked).toHaveLength(1);
    expect(asked[0].agent).toContain("backpackerportal.com");
    expect(asked[0].body).not.toContain("10.0.0.");
  });

  it.each([
    "what=sleep&lat=50.5&lng=14",
    "what=sleep&lat=90&lng=14",
    "what=sleep&lat=50&lng=180",
    "what=sleep&lat=&lng=14",
    "what=sleep&lat=50",
    "what=water&lat=50.1&lng=14",
    "what=all&lat=50&lng=14",
    "what=sleep&lat=50);out;&lng=14",
  ])("is refused as %s without asking anybody", async (query) => {
    expect((await question(query)).status).toBe(400);
    expect(asked).toEqual([]);
  });

  it("changes nothing", async () => {
    const response = await question("what=sleep&lat=50&lng=14", {
      method: "POST",
    });
    expect(response.status).toBe(405);
    expect(asked).toEqual([]);
  });

  it.each([
    ["an error", () => new Response("busy", { status: 429 })],
    [
      "half an answer",
      () => Response.json({ elements: [HUT], remark: "runtime error" }),
    ],
    ["no connection", () => Promise.reject(new Error("offline"))],
  ])("is not kept after %s", async (_name, answer) => {
    reply = answer;
    const response = await question("what=sleep&lat=50&lng=14");
    expect(response.status).toBe(502);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("waits for the one before, and the same one is asked once", async () => {
    let running = 0;
    let most = 0;
    reply = async () => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((done) => setTimeout(done, 5));
      running -= 1;
      return Response.json({ elements: [] });
    };
    const answers = await Promise.all(
      [50, 51, 50, 52].map((lat) => question(`what=sleep&lat=${lat}&lng=14`))
    );
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200, 200]);
    expect(most).toBe(1);
    expect(asked).toHaveLength(3);
  });

  it("is refused when one visitor asks for too many", async () => {
    reply = () => Response.json({ elements: [] });
    const states: number[] = [];
    for (let lng = 0; lng < 45; lng += 1) {
      states.push((await question(`what=sleep&lat=0&lng=${lng}`)).status);
    }
    expect(states).toContain(429);
    expect(states.slice(0, 40)).toEqual(new Array(40).fill(200));
  });

  it("says when there is more than it sends", async () => {
    const node = { type: "node", lat: 50, lon: 14, tags: { tourism: "hostel" } };
    reply = () =>
      Response.json({
        elements: Array.from({ length: 3001 }, (_, id) => ({ ...node, id })),
      });
    const { places, more } = await (
      await question("what=sleep&lat=50&lng=14")
    ).json();
    expect(places).toHaveLength(3000);
    expect(more).toBe(true);
  });
});

describe("what is written in OpenStreetMap", () => {
  const node = (tags: Record<string, string>) =>
    placeOf({ type: "node", id: 1, lat: 50, lon: 14, tags });
  it("says only what somebody wrote down", () => {
    expect(node({ amenity: "shelter" })).toEqual({
      id: "n1",
      kind: "shelter",
      lat: 50,
      lng: 14,
    });
    expect(
      node({ tourism: "camp_site", fee: "no", toilets: "yes", shower: "hot" })
    ).toMatchObject({ fee: false, toilets: true, shower: true });
  });
  it("does not send a tent where only vans may stay", () => {
    expect(node({ tourism: "camp_site", tents: "no" })?.kind).toBe("vehicle");
    expect(node({ tourism: "camp_site", caravans: "yes" })).toMatchObject({
      kind: "tent",
      vehicle: true,
    });
  });
  it("passes on a web address and nothing that only looks like one", () => {
    const web = (tags: Record<string, string>) =>
      node({ tourism: "hostel", ...tags })?.website;
    expect(web({ website: "https://hostel.example/rooms" })).toBe(
      "https://hostel.example/rooms"
    );
    expect(web({ "contact:website": "http://camp.example" })).toBe(
      "http://camp.example/"
    );
    expect(web({ website: "javascript:alert(1)" })).toBeUndefined();
    expect(web({ website: "www.hostel.example" })).toBeUndefined();
    expect(web({ website: `https://a.example/${"x".repeat(200)}` })).toBeUndefined();
  });
  it("leaves out what is something else or nowhere", () => {
    expect(node({ tourism: "museum" })).toBeNull();
    expect(
      placeOf({ type: "way", id: 1, tags: { tourism: "hostel" } })
    ).toBeNull();
  });
});

it("asks for no bus stops and nothing private", () => {
  const query = queryFor("sleep", 50, 14);
  expect(query).toContain("public_transport");
  expect(query).toContain('["access"!~"^(private|no)$"]');
  expect(query).toContain("(50,14,51,15)");
});
