/**
 * Titles and descriptions of public pages in English, for search engines. The
 * page uses them, and the build writes them into the HTML of the address, so
 * that a link shared in a chat shows the right preview.
 */
export const PAGE_TITLES = {
  "/marketplace/jobs": {
    title: "Jobs for travellers",
    description:
      "Seasonal and working holiday jobs, with filters for country, type of work and accommodation. Reading and applying is free.",
  },
  "/marketplace/listings": {
    title: "Marketplace for travellers",
    description:
      "Second-hand vans, cars, camping gear and clothes from other travellers. Write to the seller directly.",
  },
  "/community": {
    title: "Community of travellers",
    description:
      "Travellers who show their profile, with the place where they are and the languages they speak.",
  },
  "/travel": {
    title: "Trip plans",
    description:
      "Public trip plans of other travellers. Make your own with stops, dates and costs, and invite friends.",
  },
  "/travel-logs": {
    title: "Stories and articles from travellers",
    description:
      "Stories from the road and practical articles, written by members and read by us before they are published.",
  },
  "/info/about": {
    title: "About us",
    description: "What Backpacker Portal is for and what you find here.",
  },
  "/info/contact": {
    title: "Contact us",
    description:
      "Write to us about the site, your account, an advert or a problem with another member.",
  },
  "/faq": {
    title: "Frequently asked questions",
    description:
      "How the site works, safety, languages and the app for your phone.",
  },
  "/info/help": {
    title: "Help",
    description:
      "How to find a job, sell gear, plan a trip and set up your account.",
  },
  "/legal/privacy-policy": {
    title: "Privacy policy",
    description:
      "Which personal data we keep, why, for how long, and how to get it deleted.",
  },
  "/legal/terms-of-service": {
    title: "Terms of use",
    description:
      "The rules for using Backpacker Portal, for adverts and for deals between members.",
  },
  "/legal/cookies": {
    title: "Cookies",
    description:
      "What the site stores in your browser, why, and how to change your choice.",
  },
  "/feedback": {
    title: "Feedback",
    description: "Send us an idea or report a bug. You need a free account.",
  },
} as const;
