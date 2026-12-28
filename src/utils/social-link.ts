/** Services a member can link to. The database checks the same, see
 * private.member_link_ok in 20261230100500_articles.sql. */
export const LINK_SERVICES = [
  "website",
  "instagram",
  "facebook",
  "youtube",
  "tiktok",
  "linkedin",
] as const;
export type LinkService = (typeof LINK_SERVICES)[number];
export type MemberLinks = Partial<Record<LinkService, string | null>>;

type Service = { name: string; base: string; host: RegExp; path: RegExp };
const SERVICES: Record<Exclude<LinkService, "website">, Service> = {
  instagram: {
    name: "Instagram",
    base: "https://www.instagram.com/",
    host: /^(www\.)?instagram\.com$/,
    path: /^\/[\w.]+\/?$/,
  },
  facebook: {
    name: "Facebook",
    base: "https://www.facebook.com/",
    host: /^((www|m|web)\.)?facebook\.com$/,
    path: /^\/([\w.-]+|(people|groups|pages)\/[^?#]+)\/?$/,
  },
  youtube: {
    name: "YouTube",
    base: "https://www.youtube.com/@",
    host: /^((www|m)\.)?youtube\.com$/,
    path: /^\/(c\/|user\/|channel\/)?@?[\w.-]+\/?$/,
  },
  tiktok: {
    name: "TikTok",
    base: "https://www.tiktok.com/@",
    host: /^((www|m)\.)?tiktok\.com$/,
    path: /^\/@?[\w.-]+\/?$/,
  },
  linkedin: {
    name: "LinkedIn",
    base: "https://www.linkedin.com/in/",
    host: /^([a-z]{2,3}\.)?linkedin\.com$/,
    path: /^\/(in|company)\/[^/:@]+\/?$/,
  },
};

/** Names of companies are the same in every language. */
export const serviceName = (service: Exclude<LinkService, "website">) =>
  SERVICES[service].name;

const MAX_LENGTH = 200;
const SCHEME = /^[a-z][a-z\d+.-]*:/i;
const HTTP = /^http:/i;
const HANDLE = /^@?([\w.-]{1,100})$/;
const PROFILE_NUMBER = /^\?id=\d+$/;
const DOMAIN = /^([a-z\d]([a-z\d-]*[a-z\d])?\.)+[a-z][a-z\d-]*[a-z\d]$/;

function addressOf(text: string): URL | null {
  try {
    const url = new URL(SCHEME.test(text) ? text : `https://${text}`);
    const plain = !(url.username || url.password || url.port);
    return url.protocol === "https:" && plain ? url : null;
  } catch {
    return null;
  }
}

function serviceLink(service: Service, typed: string): string | null {
  // Their own pages all moved to https; an old address leads there anyway.
  const url = addressOf(typed.replace(HTTP, "https:"));
  if (url && service.host.test(url.hostname)) {
    const number =
      service.host.test("facebook.com") &&
      url.pathname === "/profile.php" &&
      PROFILE_NUMBER.test(url.search);
    if (number) {
      return `https://${url.hostname}${url.pathname}${url.search}`;
    }
    // Without the rest, which follows visitors or sends them elsewhere.
    return service.path.test(url.pathname) && url.pathname !== "/profile.php"
      ? `https://${url.hostname}${url.pathname}`
      : null;
  }
  const handle = typed.match(HANDLE)?.[1];
  return handle ? service.base + handle : null;
}

/**
 * The address behind what a member typed: a name, an @name or an address.
 * Null for anything that does not lead to the service.
 */
export function socialLink(
  service: LinkService,
  typed: string | null | undefined
): string | null {
  const value = typed?.trim();
  if (!value) {
    return null;
  }
  let link: string | null;
  if (service === "website") {
    const url = addressOf(value);
    link = url && DOMAIN.test(url.hostname) ? url.href : null;
  } else {
    link = serviceLink(SERVICES[service], value);
  }
  return link && link.length <= MAX_LENGTH ? link : null;
}

/** What can be shown, in a fixed order. */
export const shownLinks = (links: MemberLinks | null | undefined) =>
  LINK_SERVICES.flatMap((service) => {
    const href = socialLink(service, links?.[service]);
    return href ? [{ service, href }] : [];
  });

/** Whole addresses to save, and the fields that lead nowhere. */
export function cleanLinks(typed: MemberLinks): {
  links: MemberLinks;
  wrong: LinkService[];
} {
  const links: MemberLinks = {};
  const wrong: LinkService[] = [];
  for (const service of LINK_SERVICES) {
    const link = socialLink(service, typed[service]);
    if (link) {
      links[service] = link;
    } else if (typed[service]?.trim()) {
      wrong.push(service);
    }
  }
  return { links, wrong };
}
