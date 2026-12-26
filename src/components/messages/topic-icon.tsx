import { Briefcase, ShoppingBag } from "lucide-react";
import type { Conversation } from "@/types/messages";

const ICONS = { LISTING: ShoppingBag, JOB: Briefcase };

/** What a conversation is about: the icons of the main menu. */
export function TopicIcon({ type }: { type: Conversation["topic_ref_type"] }) {
  const Icon = type && ICONS[type as keyof typeof ICONS];
  return Icon ? (
    <Icon aria-hidden="true" className="size-3.5 shrink-0" />
  ) : null;
}
