import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { amIAdmin } from "@/services/admin/setup-service";

type AdminLinkProps = {
  className: string;
  iconClassName: string;
  onClick: () => void;
};

/** In the menu of moderators. The pages themselves check again. */
export function AdminLink({
  className,
  iconClassName,
  onClick,
}: AdminLinkProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { data: admin } = useQuery({
    queryKey: ["am-i-admin", currentUser?.id],
    queryFn: () => amIAdmin(currentUser?.id ?? ""),
    enabled: Boolean(currentUser),
    staleTime: Number.POSITIVE_INFINITY,
  });
  return admin ? (
    <Link className={className} onClick={onClick} to="/admin/setup">
      <ShieldCheck aria-hidden="true" className={iconClassName} />
      <span>{t("user.administration")}</span>
    </Link>
  ) : null;
}
