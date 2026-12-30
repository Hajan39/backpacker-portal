import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { MessageButton } from "@/components/meet/meet-ui";
import { MemberAvatar } from "@/components/user/member-avatar";
import { MemberLinks } from "@/components/user/member-links";
import { useAuth } from "@/contexts/auth/auth-context";
import { UserService } from "@/services/user/user-service";

/**
 * Who wrote it and a way to write to them. The name of a member with a hidden
 * profile is not told, but they published this, so they can be asked about it.
 */
export function AuthorBox({
  userId,
  title,
  withLinks = false,
}: {
  userId: string;
  title: ReactNode;
  /** The links the author chose to show under stories. */
  withLinks?: boolean;
}) {
  const { currentUser } = useAuth();
  const { data: author, isPending } = useQuery({
    queryKey: ["author", userId],
    queryFn: () => UserService.getPublicProfileByUserId(userId),
  });
  const mine = currentUser?.id === userId;
  if (isPending || (mine && !author)) {
    return null;
  }
  const name = author?.display_name || author?.name;
  return (
    <section data-testid="author-box">
      <h2 className="mb-2 font-semibold text-lg">{title}</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {author && (
          <Link
            className="wrap-anywhere inline-flex min-h-11 min-w-0 items-center gap-3 text-primary hover:underline"
            params={{ uid: userId }}
            to="/users/$uid"
          >
            <MemberAvatar name={name} photo={author.profile_picture} />
            {name}
          </Link>
        )}
        {!mine && <MessageButton memberId={userId} />}
      </div>
      {withLinks && author?.profile_data?.links_under_stories && (
        <MemberLinks
          className="-ml-3 mt-1 flex flex-wrap"
          links={author.profile_data.social_media}
        />
      )}
    </section>
  );
}
