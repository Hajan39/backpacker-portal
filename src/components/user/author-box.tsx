import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { MessageButton } from "@/components/meet/meet-ui";
import { MemberAvatar } from "@/components/user/member-avatar";
import { MemberLinks } from "@/components/user/member-links";
import { useAuth } from "@/contexts/auth/auth-context";
import { UserService } from "@/services/user/user-service";

/** Who wrote it and a way to write to them; nobody when the profile is hidden. */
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
  const { data: author } = useQuery({
    queryKey: ["author", userId],
    queryFn: () => UserService.getPublicProfileByUserId(userId),
  });
  if (!author) {
    return null;
  }
  return (
    <section data-testid="author-box">
      <h2 className="mb-2 font-semibold text-lg">{title}</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          className="wrap-anywhere inline-flex min-h-11 min-w-0 items-center gap-3 text-primary hover:underline"
          params={{ uid: userId }}
          to="/users/$uid"
        >
          <MemberAvatar name={author.name} photo={author.profile_picture} />
          {author.name}
        </Link>
        {currentUser?.id !== userId && <MessageButton memberId={userId} />}
      </div>
      {withLinks && author.profile_data?.links_under_stories && (
        <MemberLinks
          className="-ml-3 mt-1 flex flex-wrap"
          links={author.profile_data.social_media}
        />
      )}
    </section>
  );
}
