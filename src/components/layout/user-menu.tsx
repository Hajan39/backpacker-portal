import { useAuth } from "@contexts/auth/auth-context";
import { useUser } from "@contexts/user/user-context";
import { Link } from "@tanstack/react-router";
import { ChevronDown, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MemberAvatar } from "@/components/user/member-avatar";
import { getUserDisplayName } from "@/utils/user-utils";
import { useMemberLinks } from "./use-member-links";

export function UserMenu({ onLogout }: { onLogout: () => void }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const links = useMemberLinks();
  if (!currentUser) {
    return null;
  }
  const name = getUserDisplayName(currentUser);
  return (
    // Without "modal" the page behind keeps its scroll bar and does not jump.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("ui.userMenu", "User menu")}
          className="group gap-2 rounded-full px-1.5"
          data-testid="user-menu"
          variant="ghost"
        >
          <MemberAvatar
            className="size-8"
            name={name || currentUser.email}
            photo={
              profile?.profile_picture || currentUser.user_metadata?.avatar_url
            }
          />
          <ChevronDown
            aria-hidden="true"
            className="size-4 transition-transform group-data-[state=open]:rotate-180"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <p className="truncate font-medium text-foreground">
            {name || t("user.profile")}
          </p>
          <p className="truncate font-normal text-muted-foreground">
            {currentUser.email}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {links.map(({ to, Icon, label }) => (
          <DropdownMenuItem asChild key={to}>
            <Link to={to}>
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-testid="logout-button"
          onSelect={onLogout}
          variant="destructive"
        >
          <LogOut aria-hidden="true" />
          {t("auth.signOut", "Sign out")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
