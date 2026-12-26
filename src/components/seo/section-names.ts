import type { TFunction } from "i18next";

/**
 * Pages name their sections in English, which is also what search engines get.
 * People see the section in their language; undefined for a title of a job, a
 * listing or a person, which is shown as it is.
 */
export const sectionName = (t: TFunction, name: string): string | undefined =>
  ({
    Jobs: t("nav.jobs", "Jobs"),
    Marketplace: t("navigation.marketplace", "Marketplace"),
    Community: t("navigation.community", "Community"),
    Travel: t("commandPalette.travel", "Travel plans"),
    "Travel Logs": t("commandPalette.travelLogs", "Travel logs"),
    "My Travel Plans": t("navigation.myTravelPlans", "My Travel Plans"),
    "My Jobs": t("commandPalette.myJobs", "My job offers"),
    "My Listings": t("navigation.myListings", "My Listings"),
    "Create Job Offer": t("jobs.create.title", "Create Job Offer"),
    "Edit Job Offer": t("jobs.edit.title", "Edit Job Offer"),
    "Create Travel Plan": t(
      "travel.create.pageTitle",
      "Create New Travel Plan"
    ),
    Messages: t("navigation.messages", "Messages"),
    Profile: t("navigation.profile", "Profile"),
    Settings: t("navigation.settings", "Settings"),
    Feedback: t("navigation.feedback", "Feedback"),
    About: t("footer.about.aboutUs", "About Us"),
    Contact: t("footer.about.contact", "Contact"),
    Help: t("footer.about.help", "Help"),
    FAQ: t("faq.page.heading", "FAQ"),
    "Terms of Service": t("footer.legal.terms", "Terms of Service"),
    "Privacy Policy": t("footer.legal.privacy", "Privacy Policy"),
    "Cookie Policy": t("footer.legal.cookies", "Cookies"),
  })[name];
