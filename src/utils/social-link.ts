const BASE = {
  instagram: "https://www.instagram.com/",
  facebook: "https://www.facebook.com/",
  linkedin: "https://www.linkedin.com/in/",
} as const;

const PROTOCOL = /^https?:\/\//i;
const LEADING_AT = /^@/;

/** Members type a name, an @name or a whole address; all lead to the profile. */
export function socialLink(network: keyof typeof BASE, typed: string): string {
  const value = typed.trim().replace(LEADING_AT, "");
  if (PROTOCOL.test(value)) {
    return value;
  }
  const isAddress = value.toLowerCase().includes(`${network}.com/`);
  return isAddress ? `https://${value}` : BASE[network] + encodeURI(value);
}
