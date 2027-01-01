import {
  BadgeEuro,
  Building2,
  CircleHelp,
  ClipboardCheck,
  Download,
  Files,
  Flag,
  History,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  MailCheck,
  Megaphone,
  MessageSquare,
  Printer,
  SearchCheck,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Users,
} from "lucide-react";
import type { Overview } from "@/services/admin/admin-service";

export type AdminPageLink = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** What waits there: its number in the overview and its name in the list of work. */
  waiting?: { key: keyof Overview["waiting"]; task: string };
};

export const OVERVIEW: AdminPageLink = {
  to: "/admin",
  label: "Přehled",
  icon: LayoutDashboard,
};

/** The pages by what somebody comes to do. A new page belongs here. */
export const SECTORS: { title: string; pages: AdminPageLink[] }[] = [
  {
    title: "K vyřízení",
    pages: [
      {
        to: "/admin/approvals",
        label: "Ke schválení",
        icon: ClipboardCheck,
        waiting: { key: "posts", task: "Příspěvky ke schválení" },
      },
      {
        to: "/admin/reports",
        label: "Nahlášení",
        icon: Flag,
        waiting: { key: "reports", task: "Nahlášení k vyřízení" },
      },
      {
        to: "/admin/messages",
        label: "Zprávy z webu",
        icon: Mail,
        waiting: { key: "messages", task: "Nové zprávy z webu" },
      },
      {
        to: "/admin/feedback",
        label: "Zpětná vazba",
        icon: MessageSquare,
        waiting: { key: "feedback", task: "Nová zpětná vazba" },
      },
    ],
  },
  {
    title: "Obsah webu",
    pages: [
      { to: "/admin/content", label: "Obsah", icon: Files },
      { to: "/admin/faq", label: "Časté dotazy", icon: CircleHelp },
      { to: "/admin/emails", label: "E-maily", icon: MailCheck },
      { to: "/admin/imports", label: "Importované práce", icon: Download },
      { to: "/admin/ads", label: "Reklama", icon: Megaphone },
      { to: "/admin/print", label: "Tiskoviny", icon: Printer },
      {
        to: "/admin/boosts",
        label: "Placené inzeráty",
        icon: BadgeEuro,
        waiting: { key: "payments", task: "Platby s potížemi" },
      },
    ],
  },
  {
    title: "Lidé a firmy",
    pages: [
      { to: "/admin/members", label: "Členové", icon: Users },
      {
        to: "/admin/employer-checks",
        label: "Ověření firem",
        icon: Building2,
        waiting: { key: "employer_checks", task: "Firmy k ověření" },
      },
      {
        to: "/admin/employer-reviews",
        label: "Recenze firem",
        icon: Star,
        waiting: {
          key: "employer_reviews",
          task: "Recenze firem ke schválení",
        },
      },
    ],
  },
  {
    title: "Správa",
    pages: [
      {
        to: "/admin/seo",
        label: "Vyhledávače",
        icon: SearchCheck,
        waiting: { key: "seo", task: "Naléhavé ve vyhledávačích" },
      },
      { to: "/admin/setup", label: "Nastavení webu", icon: SlidersHorizontal },
      { to: "/admin/security", label: "Zabezpečení", icon: ShieldCheck },
      { to: "/admin/log", label: "Záznam zásahů", icon: History },
    ],
  },
];
