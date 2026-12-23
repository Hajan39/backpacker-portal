import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BlockButton } from "@/components/user/block-button";
import { useBlockedMembers } from "@/hooks/use-blocked-members";

/** The only way back to a member whose profile is hidden. */
export function BlockedMembers() {
  const { t } = useTranslation();
  const members = useBlockedMembers();
  if (members.length === 0) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t("blocking.list")}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {members.map(({ id, name }) => (
            <li className="flex items-center justify-between gap-3" key={id}>
              <span className="min-w-0 break-words">{name}</span>
              <BlockButton memberId={id} name={name} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
