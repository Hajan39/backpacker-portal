import { Globe } from "lucide-react";
import type { SVGProps } from "react";
import {
  Facebook,
  Instagram,
  Linkedin,
  Youtube,
} from "@/components/common/brand-icons";
import type { LinkService } from "@/utils/social-link";

/** lucide has no sign of TikTok, so this one is drawn in its style. */
function TikTok(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
      {...props}
    >
      <title>TikTok</title>
      <path d="M9 12a4 4 0 1 0 4 4V3c.4 3 2.4 5 6 5" />
    </svg>
  );
}

const ICONS = {
  website: Globe,
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  tiktok: TikTok,
  linkedin: Linkedin,
};

export function ServiceIcon({ service }: { service: LinkService }) {
  const Icon = ICONS[service];
  return <Icon aria-hidden="true" className="size-5" />;
}
