# Backpacker Portal — Launch & Promotion Kit

> **Jak to použít (CZ):** Níže jsou hotové texty pro launch. Cílové publikum je
> anglicky mluvící (backpackeři, sezónní pracovníci, digitální nomádi), proto
> jsou texty anglicky. Odkazy vždy taguj UTM parametry (viz sekce _Tracking_),
> ať v GA4 uvidíš, který kanál funguje. Nevydávej všechno najednou — rozlož to
> podle _Cadence_ na konci.

Product in one line: **Travel jobs, a gear & vehicle marketplace, and a global
community — in one place.**

---

## 1. Product Hunt

**Name:** Backpacker Portal
**Tagline (≤60 chars):** Travel jobs, gear marketplace & community for nomads
**Topics:** Travel, Jobs, Marketplace, Community

**Description:**
> Backpacker Portal is the home base for people who work while they travel.
> Find seasonal and remote travel jobs, buy or sell campervans and gear in a
> traveler-to-traveler marketplace, and connect with a global community — all
> in one app. Built by backpackers, for backpackers.

**First comment (maker):**
> Hey PH 👋 I built Backpacker Portal after losing too many good campervan and
> job leads across scattered Facebook groups and WhatsApp chats. It brings three
> things travelers actually need into one place: (1) a jobs board for seasonal &
> remote work, (2) a marketplace for vehicles and gear with a safe two-sided
> ownership-transfer flow, and (3) a community to find companions and swap tips.
> Would love your feedback — especially what would make you switch from the
> Facebook-group chaos. 🎒

---

## 2. Reddit

Reddit hates ads — lead with value, mention the product once, be a real person.
Read each sub's self-promo rules first.

**r/backpacking / r/backpackingtravel** (story angle):
> **Title:** Got tired of hunting for seasonal work across 15 Facebook groups —
> so we put travel jobs + a gear marketplace in one place
> **Body:** After a season of van life I kept losing job and campervan leads in
> scattered groups. We built a small site that aggregates travel jobs and lets
> travelers buy/sell gear and vehicles directly, plus a community section. It's
> free. Happy to hear what's missing — what do you use today to find seasonal
> work? (link in comments to respect the rules)

**r/digitalnomad** (remote-work angle):
> **Title:** A jobs + marketplace + community app aimed at people who work while
> traveling — feedback wanted
> **Body:** Focused on seasonal/remote travel jobs and a traveler-to-traveler
> marketplace (vehicles, gear). Curious whether the remote-job side is useful to
> this crowd or if you'd only use the community/marketplace.

**Other subs to consider:** r/WorkOnline, r/vandwellers (marketplace angle),
r/solotravel (community angle), country-specific working-holiday subs
(r/backpackingaustralia, r/IWantOut).

---

## 3. Social captions

**X / Twitter:**
> Work. Travel. Repeat. 🎒
> Backpacker Portal puts travel jobs, a gear & vehicle marketplace, and a global
> community in one app. Find your next season 👉 backpackerportal.com

**Instagram / Facebook:**
> ✈️ Turn "I wish I could travel more" into your actual life.
> Backpacker Portal = travel jobs + a marketplace for campervans & gear + a
> community of travelers who get it. Free to join. Link in bio. 🌍
> #backpacking #vanlife #workandtravel #digitalnomad #seasonalwork

**LinkedIn (founder voice):**
> Most "work and travel" advice ends at inspiration. We built the logistics
> layer: a jobs board for seasonal & remote roles, a traveler-to-traveler
> marketplace for vehicles and gear, and a community to find people going the
> same way. Launching Backpacker Portal today. 🎒

---

## 4. Launch email

**Subject:** Your next adventure has a home base 🎒
**Preview:** Travel jobs, a gear marketplace, and a community — in one place.

> Hi {{first_name}},
>
> Finding seasonal work, a reliable campervan, or travel companions usually
> means digging through a dozen Facebook groups. We fixed that.
>
> **Backpacker Portal** brings it together:
> • 💼 **Jobs** — seasonal & remote roles for travelers
> • 🚐 **Marketplace** — buy/sell vehicles and gear, traveler to traveler
> • 🌍 **Community** — find companions and swap tips
>
> It's free to join. Come see what's live near your next stop.
>
> [Explore Backpacker Portal →]
>
> Safe travels,
> The Backpacker Portal team

---

## 5. Tracking (do this for every link you post)

Tag outbound links so GA4 shows what works. Pattern:

```
https://www.backpackerportal.com/?utm_source=<where>&utm_medium=<type>&utm_campaign=launch
```

| Channel | utm_source | utm_medium |
| --- | --- | --- |
| Product Hunt | producthunt | referral |
| Reddit | reddit | social |
| X/Twitter | twitter | social |
| Instagram bio | instagram | social |
| LinkedIn | linkedin | social |
| Launch email | newsletter | email |

In-app **Share** buttons already auto-tag shared links
(`utm_source=share&utm_medium=web_share|copy_link&utm_campaign=share_<type>`)
and fire a GA4 `share` event, so organic user shares are attributed too.

Deep-link to the strongest content instead of the homepage where it fits —
e.g. a specific jobs page: `…/marketplace/jobs?utm_source=reddit&utm_medium=social&utm_campaign=launch`.

---

## 6. Cadence (don't dump everything on day one)

1. **Week -1:** warm up — post the OG-card teaser on socials, seed a few real
   jobs/listings so the site isn't empty on launch day.
2. **Launch day:** Product Hunt (post 00:01 PT) → announce on X/IG/LinkedIn →
   launch email.
3. **Day +1–3:** Reddit story posts (one sub/day, value-first).
4. **Ongoing:** share standout jobs/listings weekly; encourage in-app sharing.

**Before launch, verify the social preview** at
https://www.opengraph.xyz or Facebook's Sharing Debugger — paste a job URL and
confirm the title, description and the 1200×630 card render correctly.
