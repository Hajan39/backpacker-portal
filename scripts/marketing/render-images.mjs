/**
 * Draws the pictures for the posts in docs/marketing/launch-kit.md.
 *
 *   node scripts/marketing/render-images.mjs
 *   node scripts/marketing/render-images.mjs ads   (only those without a phone)
 *
 * The phone shows the public site as it is now, so run it again when the site
 * changes (SITE_URL=http://127.0.0.1:4173 for a local preview). Texts are below; every claim has to be true on the day of posting.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const OUT = fileURLToPath(
  new URL("../../docs/marketing/images/", import.meta.url)
);
const PUBLIC = fileURLToPath(new URL("../../public/images/", import.meta.url));
const REFUSE = /^(Essential Only|Pouze nezbytné)$/;
const SITE = process.env.SITE_URL || "https://www.backpackerportal.com";
const data = (type, bytes) =>
  `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
const font = (name) =>
  data(
    "font/woff2",
    readFileSync(
      require.resolve(`@fontsource-variable/inter/files/inter-${name}.woff2`)
    )
  );
const logo = data(
  "image/svg+xml",
  readFileSync(new URL("../../public/icons/icon.svg", import.meta.url))
);

// By the owner of the site; the number plate is painted over.
const motorbike = data(
  "image/webp",
  readFileSync(new URL("./photos/motorbike.webp", import.meta.url))
);

const fjord = data("image/webp", readFileSync(`${PUBLIC}fjord.webp`));

const PHONES = {
  cs: { path: "/", locale: "cs-CZ" },
  en: { path: "/", locale: "en-GB" },
};

const COPY = {
  cs: {
    intro: {
      title: "Práce na cestách a\u00a0bazar pro cestovatele",
      list: [
        "Sezónní práce z\u00a0několika zdrojů",
        "Průvodce k\u00a0vízům",
        "Prodej aut a vybavení",
      ],
      note: "Zdarma",
    },
    sell: {
      title: "Letíte domů a\u00a0auto zůstává?",
      text: "Prodejte ho dalšímu cestovateli. Stan a\u00a0vařič taky.",
      tags: ["Auto", "Stan", "Vařič"],
      note: "Vložení inzerátu je zdarma",
    },
    cover: "Práce, víza a bazar pro lidi na cestách",
  },
  en: {
    intro: {
      title: "Jobs on the road and a marketplace for travellers",
      list: [
        "Seasonal jobs from several sources",
        "Visa guides",
        "Cars and gear for sale",
      ],
      note: "Free to use",
    },
    sell: {
      title: "Flying home and the car stays?",
      text: "Sell it to the next traveller. The tent and the stove too.",
      tags: ["Car", "Tent", "Stove"],
      note: "Adverts are free",
    },
    cover: "Jobs, visas and a marketplace for people on the road",
  },
};

// Posts that work as adverts: 4:5 for the feed and 9:16 for stories.
const ADS = {
  cs: {
    write: {
      title: "Co byste příště udělali jinak?",
      text: "Napište to lidem, kteří teprve jedou. Příběh, rada nebo pár řádků v\u00a0jakémkoli jazyce.",
      note: "Každý text před zveřejněním čteme.",
    },
    jobs: {
      title: "Kde budete pracovat příští sezónu?",
      text: "Sezónní práce z\u00a0několika zdrojů. Vybrat jde podle země nebo jen nabídky s\u00a0ubytováním.",
      note: "Hledání je zdarma a bez registrace.",
    },
    scam: {
      title: "Za získání práce se neplatí",
      label: "Takhle vypadá podvod",
      message:
        "Práce je vaše! Pošlete 300 dolarů za vyřízení víza a\u00a0zítra můžete nastoupit.",
      list: [
        "Najděte firmu v úředním rejstříku.",
        "Zavolejte na číslo, které jste si sami našli.",
        "Chtějte podmínky písemně.",
      ],
      note: "Celý návod a kde podvod nahlásit",
    },
  },
  en: {
    write: {
      title: "What would you do differently next time?",
      text: "Tell the people who are about to go. A story, some advice or a few lines, in any language.",
      note: "We read every text before it goes online.",
    },
    jobs: {
      title: "Where will you work next season?",
      text: "Seasonal jobs from several sources. Pick a country, or only jobs with accommodation.",
      note: "Free to search, no account needed.",
    },
    scam: {
      title: "Never pay to get a job",
      label: "This is what a scam looks like",
      message:
        "The job is yours! Send $300 for the visa paperwork and you can start tomorrow.",
      list: [
        "Find the business in the official register.",
        "Call a number you found yourself.",
        "Ask for the terms in writing.",
      ],
      note: "Full guide and where to report it",
    },
  },
};

const ICONS = [
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.700 10.600 16 10 16 10s-1.300-1.400-2.200-2.300c-.5-.4-1.100-.7-1.800-.7H5c-.6 0-1.100.4-1.400.9l-1.400 2.900A3.700 3.700 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  '<path d="M3.500 21 14 3"/><path d="M20.500 21 10 3"/><path d="M15.500 21 12 15l-3.500 6"/><path d="M2 21h20"/>',
  '<path d="M8.500 14.500A2.500 2.500 0 0 0 11 12c0-1.380-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.500 2 4.900 4 6.500 2 1.600 3 3.500 3 5.500a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.500 2.500 0 0 0 2.500 2.500z"/>',
];

const page = (
  width,
  height,
  css,
  body
) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${font("latin-ext-wght-normal")});font-weight:100 900;unicode-range:U+0100-02BA,U+1E00-1E9F}
@font-face{font-family:Inter;src:url(${font("latin-wght-normal")});font-weight:100 900;unicode-range:U+0000-00FF,U+2000-206F}
*{box-sizing:border-box;margin:0}
body{width:${width}px;height:${height}px;overflow:hidden;position:relative;font:400 38px/1.35 Inter,Arial,sans-serif;color:#17231f;background:#faf9f7}
h1{font:600 92px/1.08 Inter;letter-spacing:-.03em;text-wrap:balance}
.brand{display:flex;align-items:center;gap:20px;font:600 38px/1 Inter}
.brand img{width:68px;height:68px;border-radius:16px}
.dark{background:#0f766e;color:#fff}
.phone{position:absolute;overflow:hidden;border:14px solid #17231f;border-radius:62px;background:#fff}
.phone img{display:block;width:100%}
.foot{position:absolute;left:80px;right:80px;bottom:70px;display:flex;justify-content:space-between;align-items:center;font-size:34px;font-weight:700}
${css}</style>${body}`;
const brand = `<div class="brand"><img src="${logo}" alt="">Backpacker Portal</div>`;

const intro = ({ title, list, note }, shot) =>
  page(
    1080,
    1350,
    `body{padding:72px 80px}h1{margin-top:58px;font-size:86px}
     ul{list-style:none;padding:0;margin-top:56px;width:400px}li{padding:22px 0;border-top:2px solid #ffffff55}
     .phone{width:470px;height:900px;right:60px;top:560px;transform:rotate(3deg)}
     .foot{right:auto;flex-direction:column;align-items:flex-start;gap:8px}`,
    `<body class="dark">${brand}<h1>${title}</h1><ul>${list
      .map((x) => `<li>${x}</li>`)
      .join("")}</ul><div class="phone"><img src="${shot}" alt=""></div>
     <div class="foot"><span>${note}</span><span>backpackerportal.com</span></div>`
  );

const sell = ({ title, text, tags, note }) =>
  page(
    1080,
    1350,
    `body{padding:72px 80px;background:#fdeee4}h1{margin-top:70px;font-size:104px}
     p{margin-top:34px;font-size:42px;max-width:820px}
     .tags{position:absolute;left:80px;right:80px;top:770px;display:flex;justify-content:space-between}
     .tag{position:relative;width:280px;height:350px;background:#c2410c;color:#fff;border-radius:26px;clip-path:polygon(24% 0,76% 0,100% 20%,100% 100%,0 100%,0 20%);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:26px;padding-bottom:36px;font:600 50px/1 Inter}
     .tag:before{content:"";position:absolute;top:30px;width:34px;height:34px;border-radius:50%;background:#fdeee4}
     .tag:nth-child(1){transform:rotate(-5deg)}.tag:nth-child(2){transform:translateY(34px) rotate(2deg);background:#0f766e}.tag:nth-child(3){transform:rotate(6deg);background:#17231f}
     svg{width:140px;height:140px;fill:none;stroke:#fff;stroke-width:1.500;stroke-linecap:round;stroke-linejoin:round}`,
    `<body>${brand}<h1>${title}</h1><p>${text}</p><div class="tags">${tags
      .map(
        (x, i) =>
          `<div class="tag"><svg viewBox="0 0 24 24">${ICONS[i]}</svg>${x}</div>`
      )
      .join(
        ""
      )}</div><div class="foot"><span>${note}</span><span>backpackerportal.com</span></div>`
  );

// Facebook covers the top and the lower third of a story with its own buttons,
// so everything to read is between them.
const FEED = { height: 1350, top: 72, panel: 830 };
const STORY = { height: 1920, top: 270, panel: 1230 };

const photoAd = ({ title, text, note }, photo, { height, top, panel }) =>
  page(
    1080,
    height,
    `.panel{position:absolute;inset:0 0 auto;height:${panel}px;padding:${top}px 80px 0}
     h1{margin-top:60px;font-size:92px}p{margin-top:34px;font-size:40px;max-width:900px}
     .photo{position:absolute;left:0;right:0;top:${panel}px;bottom:0;background:url(${photo}) 50% 60%/cover}
     .end{position:absolute;left:80px;right:80px;bottom:44px;font-size:32px;font-weight:600;line-height:1.4}`,
    `<body><div class="photo"></div><div class="panel dark">${brand}<h1>${title}</h1><p>${text}</p>
     <div class="end">${note}<br>backpackerportal.com</div></div>`
  );

const scamAd = (
  { title, label, message, list, note },
  { height, top, panel }
) =>
  page(
    1080,
    height,
    `body{background:#17231f;color:#fff;padding:${top}px 80px 0}h1{margin-top:52px;font-size:88px}
     .label{margin-top:44px;font-size:30px;font-weight:600;color:#f9b48f}
     .message{margin-top:16px;width:800px;padding:32px 38px;border-radius:36px 36px 36px 8px;background:#fdeee4;color:#17231f;font-size:40px}
     ol{list-style:none;padding:0;margin-top:44px}li{padding:20px 0;border-top:2px solid #ffffff40;font-size:38px}
     .end{position:absolute;left:80px;right:80px;top:${panel + (height === 1350 ? 370 : 20)}px;font-size:32px;font-weight:600;line-height:1.4}`,
    `<body>${brand}<h1>${title}</h1><div class="label">${label}</div><div class="message">${message}</div>
     <ol>${list.map((x) => `<li>${x}</li>`).join("")}</ol>
     <div class="end">${note}<br>backpackerportal.com/guides</div>`
  );

const RULES = [
  [
    "New South Wales",
    "Transfer within 14 days",
    "Notice of disposal within 14 days",
  ],
  [
    "Queensland",
    "Transfer within 14 days",
    "Hand over a current safety certificate",
  ],
  [
    "Western Australia",
    "Notify within 14 days",
    "Send your copy of the form within 7 days",
  ],
];
const guide = () =>
  page(
    1080,
    1350,
    `body{padding:72px 80px}h1{margin-top:56px;font-size:64px;white-space:nowrap}
     .first{margin-top:34px;font-size:38px}
     dl{margin-top:44px;border-bottom:3px solid #17231f}div.row{border-top:3px solid #17231f;padding:24px 0;display:grid;grid-template-columns:1fr 1fr;gap:12px 40px}dt{grid-column:1/-1}dd b{display:block;font-size:28px;color:#4a5a54}
     dt{font:600 42px/1.150 Inter;color:#115e59}dd{font-size:34px;line-height:1.25}
     .src{margin-top:28px;font-size:28px;color:#4a5a54}`,
    `<body>${brand}<h1>Buying a used car in Australia</h1>
     <p class="first">Search the PPSR before you pay. It costs AUD 2.</p><dl>${RULES.map(
       ([state, buyer, seller]) =>
         `<div class="row"><dt>${state}</dt><dd><b>Buyer</b>${buyer}</dd><dd><b>Seller</b>${seller}</dd></div>`
     ).join(
       ""
     )}</dl><p class="src">From the state websites, read on 25 December 2026. Check again before you buy.</p>
     <div class="foot"><span>Full guide with sources</span><span>backpackerportal.com/guides</span></div>`
  );

// Facebook cuts the sides on a phone and the edges on a computer: the text
// stays in the middle.
const cover = (text) =>
  page(
    1640,
    624,
    `body.dark{background:linear-gradient(#17231fa6,#17231fa6),url(${motorbike}) 50% 62%/cover}
     body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;text-align:center}h1{font-size:76px;max-width:1060px}.brand{font-size:44px}`,
    `<body class="dark">${brand}<h1>${text}</h1>`
  );

// What people see when somebody shares a link to the site.
const card = () =>
  page(
    1200,
    630,
    `body{background:#17231f;color:#fff;padding:64px 0 0 72px}
     h1{margin-top:76px;font-size:78px;width:560px}p{margin-top:32px;font-size:31px;color:#b5c6be;width:500px}
     .photo{position:absolute;right:0;top:0;width:560px;height:630px;background:url(${motorbike}) 68% 50%/cover;clip-path:polygon(14% 0,100% 0,100% 100%,0 100%)}`,
    `<body><div class="photo"></div>${brand}<h1>Work, travel and life on the road</h1><p>Jobs, gear, rides, trips and people who have been there.</p>`
  );

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});

async function shoot({ path, locale }) {
  const context = await browser.newContext({
    locale,
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 2,
  });
  const tab = await context.newPage();
  await tab.goto(SITE + path, { waitUntil: "load" });
  const refuse = tab.getByRole("button", {
    name: REFUSE,
  });
  await refuse.click({ timeout: 15_000 });
  await tab.waitForTimeout(2500);
  const image = await tab.screenshot();
  await context.close();
  return data("image/png", image);
}

async function draw(name, width, height, html, folder = OUT) {
  const tab = await browser.newPage({ viewport: { width, height } });
  await tab.setContent(html, { waitUntil: "load" });
  await tab.evaluate(() => document.fonts.ready);
  // A palette makes the photos a third of the size.
  await sharp(await tab.screenshot())
    .png({ palette: true, quality: 92, effort: 8 })
    .toFile(`${folder}${name}.png`);
  await tab.close();
}

await Promise.all(
  Object.entries(ADS).flatMap(([lang, { write, jobs, scam }]) =>
    [
      ["", FEED],
      ["-story", STORY],
    ].flatMap(([kind, size]) => [
      draw(
        `write-${lang}${kind}`,
        1080,
        size.height,
        photoAd(write, motorbike, size)
      ),
      draw(
        `jobs-${lang}${kind}`,
        1080,
        size.height,
        photoAd(jobs, fjord, size)
      ),
      draw(`scam-${lang}${kind}`, 1080, size.height, scamAd(scam, size)),
    ])
  )
);

if (process.argv[2] !== "ads") {
  const [cs, en] = await Promise.all([PHONES.cs, PHONES.en].map(shoot));
  await Promise.all([
    draw("intro-cs", 1080, 1350, intro(COPY.cs.intro, cs)),
    draw("intro-en", 1080, 1350, intro(COPY.en.intro, en)),
    draw("sell-cs", 1080, 1350, sell(COPY.cs.sell)),
    draw("sell-en", 1080, 1350, sell(COPY.en.sell)),
    draw("car-guide-en", 1080, 1350, guide()),
    draw("cover-cs", 1640, 624, cover(COPY.cs.cover)),
    draw("og-card", 1200, 630, card(), PUBLIC),
    draw("cover-en", 1640, 624, cover(COPY.en.cover)),
  ]);
}
await browser.close();
