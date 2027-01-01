import { describe, expect, it } from "vitest";
import { toScrapedJob } from "../job-scrapers/api/remoteok.ts";
import { type CuratedJob, curate } from "../job-scrapers/curate-jobs.ts";
import { readableText } from "../shared/readable-text.ts";

/** UTF-8 that somebody read as Latin-1, as the feed sends it. */
const broken = (text: string) => Buffer.from(text, "utf8").toString("latin1");

const HTML = `<p style="min-height:1.5em"><strong>ABOUT</strong></p><p style="min-height:1.5em">${broken(
  "You’ll lead 🔱 design"
)} &amp; code.</p><ul style="min-height:1.5em"><li><p>Own the <em>Git</em>-based flow.</p></li><li><p>5&nbsp;years&mdash;or more</p></li></ul><p></p><p>Bye<br>now</p>`;
const TEXT =
  "ABOUT\n\nYou’ll lead 🔱 design & code.\n• Own the Git-based flow.\n• 5 years—or more\n\nBye\nnow";

const advert = (description: string) =>
  toScrapedJob({
    id: "1",
    date: "2026-12-31T00:00:00Z",
    company: broken("Café"),
    position: "Dev &amp; Ops",
    tags: ["remote"],
    description,
    location: broken("Zürich"),
    url: "https://remoteok.com/1",
  });

describe("readableText", () => {
  it("turns the HTML of an advert into paragraphs and lists", () => {
    expect(readableText(HTML)).toBe(TEXT);
    // The clean-up runs every night over what it has cleaned before.
    expect(readableText(TEXT)).toBe(TEXT);
  });

  it("leaves ordinary text as it is", () => {
    for (const text of [
      "Line one\nLine two\n\n- a\n- b",
      "Pay < 30 and > 20, R&D",
      "«CAFÉ» à Zürich, naïve",
      "&unknown; &#xffffffff;",
    ]) {
      expect(readableText(text)).toBe(text);
    }
  });

  it("drops scripts and a tag that was cut off", () => {
    expect(
      readableText("<p>Sick leave</p><script>steal()</script><p>Pay</p></l")
    ).toBe("Sick leave\n\nPay");
  });
});

it("leaves no tag that is put together from the rest of others", () => {
  for (const html of [
    "<p>a</p><scr<script>x</script>ipt>b</p>",
    "<p>a</p><im<b>g src=x>b",
    "<<b>script>a<<b>/script>b",
  ]) {
    expect(readableText(html)).not.toMatch(/<\/?[a-z][^>]*>/i);
  }
});

it("leaves no HTML that was written with entities, and nothing for the next night", () => {
  for (const [html, text] of [
    ["&lt;p&gt;Pick &lt;b&gt;apples&lt;/b&gt;&lt;/p&gt;", "Pick apples"],
    ["<p>Pay</p>&lt;img src=x onerror=steal()&gt;", "Pay"],
    ["&amp;lt;script&amp;gt;steal()&amp;lt;/script&amp;gt;Farm", "Farm"],
    ["&#60;b&#x3e;Work", "Work"],
    ["R&amp;amp;D", "R&D"],
  ]) {
    expect(readableText(html)).toBe(text);
    expect(readableText(text)).toBe(text);
  }
});

it("reads HTML that is not closed or closed badly", () => {
  for (const [html, text] of [
    ["<p>Pick <b>apples<p>Every day", "Pick apples\n\nEvery day"],
    ["<ul><li>One<li>Two</ol>", "• One\n• Two"],
    ["<p>One</b></p></div><br/>Two", "One\n\nTwo"],
  ]) {
    expect(readableText(html)).toBe(text);
    expect(readableText(text)).toBe(text);
  }
});

describe("adverts of Remote OK", () => {
  it("are stored as text", () => {
    expect(advert(HTML)).toMatchObject({
      title: "Dev & Ops",
      company: "Café",
      location: "Zürich",
      description: TEXT,
    });
  });

  it("say when they are cut, so that the page links to the rest", () => {
    const { description } = advert(`<p>${"word ".repeat(3000)}</p>`) ?? {};
    expect(description).toHaveLength(10_000);
    expect(description?.endsWith("…")).toBe(true);
  });

  it("are repaired when they were stored as HTML", () => {
    const job = {
      id: "1",
      title: "Developer",
      company: "Fundingo",
      location: "Remote",
      description: HTML,
      category: "remote",
      duration: "",
      country: null,
      source: "remoteok",
      salary_frequency: null,
      listed: true,
    } satisfies CuratedJob;
    expect(curate([job])).toEqual([{ id: "1", patch: { description: TEXT } }]);
    expect(curate([{ ...job, description: TEXT }])).toEqual([]);
    const cut = `${HTML}<p>`.padEnd(10_000, "x");
    expect(curate([{ ...job, description: cut }])[0].patch.description).toMatch(
      /x…$/
    );
    expect(curate([{ ...job, source: "adzuna", title: "Fruit Picker" }])[0]?.patch)
      .not.toHaveProperty("description");
  });
});
