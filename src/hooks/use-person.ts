import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { UserService } from "@/services/user/user-service";
import { shownName } from "@/utils/user-utils";

/**
 * Another member, as far as the visitor may see them: a hidden profile gives its
 * name and photo to whoever the member deals with.
 */
export function usePerson(id: string | null) {
  const { t } = useTranslation();
  const { data: person, isPending } = useQuery({
    queryKey: ["participant", id],
    queryFn: () => UserService.getProfile(id as string),
    enabled: id !== null,
  });
  return { name: shownName(t, person, isPending), person };
}
