import { useUser } from "@contexts/user/user-context";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { MemberLinksFields } from "@/components/forms/user/member-links-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberLinks } from "@/components/user/member-links";
import type { UserProfile } from "@/types/user";
import {
  cleanLinks,
  type LinkService,
  type MemberLinks as Links,
} from "@/utils/social-link";

function LinksDialog({
  profile,
  onClose,
}: {
  profile: UserProfile;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { updateProfile } = useUser();
  const [value, setValue] = useState<Links>(
    profile.profile_data?.social_media ?? {}
  );
  const [wrong, setWrong] = useState<LinkService[]>([]);
  const save = useMutation({
    mutationFn: ({ links, show }: { links: Links; show: boolean }) =>
      updateProfile({
        profile_data: {
          ...(profile.profile_data as object),
          social_media: links,
          links_under_stories: show,
        },
      }),
    onSuccess: onClose,
  });
  const submit = (show: boolean) => {
    const checked = cleanLinks(value);
    setWrong(checked.wrong);
    if (checked.wrong.length === 0) {
      save.mutate({ links: checked.links, show });
    }
  };
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t("memberLinks.title")}</DialogTitle>
        <DialogDescription>
          {t(
            profile.is_visible_in_community
              ? "memberLinks.hint"
              : "memberLinks.hidden"
          )}
        </DialogDescription>
      </DialogHeader>
      <MemberLinksFields onChange={setValue} value={value} wrong={wrong} />
      {save.isError && <ErrorMessage message={t("profile.saveFailed")} />}
      {/* No form of its own: it would also send the story around it. */}
      <DialogFooter>
        <Button
          loading={save.isPending}
          onClick={() => submit(true)}
          type="button"
        >
          {t("memberLinks.show")}
        </Button>
        {profile.profile_data?.links_under_stories && (
          <Button
            disabled={save.isPending}
            onClick={() => submit(false)}
            type="button"
            variant="outline"
          >
            {t("memberLinks.hide")}
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  );
}

/** What readers will see under the story, with a way to change it here. */
export function AuthorLinks() {
  const { t } = useTranslation();
  const { profile } = useUser();
  const [open, setOpen] = useState(false);
  if (!profile) {
    return null;
  }
  const data = profile.profile_data;
  return (
    <div className="space-y-1.5">
      <p className="font-medium text-sm">{t("memberLinks.title")}</p>
      <div className="flex flex-wrap items-center gap-2">
        {data?.links_under_stories && (
          <MemberLinks className="flex flex-wrap" links={data.social_media} />
        )}
        <Button onClick={() => setOpen(true)} type="button" variant="outline">
          {t("memberLinks.edit")}
        </Button>
      </div>
      <Dialog onOpenChange={setOpen} open={open}>
        {open && (
          <LinksDialog onClose={() => setOpen(false)} profile={profile} />
        )}
      </Dialog>
    </div>
  );
}
