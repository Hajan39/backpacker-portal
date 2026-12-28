/** Stories, articles and tips are published only after somebody has read them. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPage, ListState } from "@/components/admin/admin-page";
import {
  czechTime,
  problemOf,
  RETURN_REASONS,
} from "@/components/admin/admin-texts";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PostSignals, usePostSignals } from "@/components/admin/post-signals";
import { ReasonForm } from "@/components/admin/reason-form";
import { StoryText } from "@/components/travel-logs/story-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  decidePost,
  getWaitingPosts,
  type PostSignal,
  type WaitingPost,
} from "@/services/admin/admin-service";
import { languageName, versionsOf } from "@/utils/story-versions";

const KINDS: Record<string, string> = {
  story: "Příběh",
  article: "Článek",
  tip: "Tip k průvodci",
};

function Post({
  post,
  signals,
}: {
  post: WaitingPost;
  signals?: PostSignal[];
}) {
  const queryClient = useQueryClient();
  const [returning, setReturning] = useState(false);
  const decide = useMutation({
    mutationFn: (reason?: string) => decidePost(post, reason),
    onSuccess: () => {
      for (const key of ["admin-posts", "admin-overview", "admin-content"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
  return (
    <Card className="gap-4 p-4" data-testid="waiting-post">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{KINDS[post.kind]}</Badge>
        {post.language && (
          <Badge variant="outline">{languageName(post.language, "cs")}</Badge>
        )}
        <span className="text-muted-foreground text-sm">
          {czechTime(post.seen)}
          {", "}
          <Link
            className="text-primary underline underline-offset-2"
            params={{ id: post.owner_id }}
            to="/admin/members/$id"
          >
            {post.owner_name}
          </Link>
          {post.location && `, ${post.location}`}
        </span>
      </div>
      <PostSignals signals={signals} />
      <h2
        className="wrap-anywhere font-semibold text-xl"
        lang={post.language ?? undefined}
      >
        {post.title}
      </h2>
      <StoryText lang={post.language ?? undefined} text={post.body ?? ""} />
      {Object.entries(versionsOf(post)).map(([code, version]) => (
        <div className="space-y-3 border-border border-l-2 pl-4" key={code}>
          <Badge variant="outline">{languageName(code, "cs")}</Badge>
          <h3 className="wrap-anywhere font-semibold text-lg" lang={code}>
            {version.title}
          </h3>
          <StoryText lang={code} text={version.content} />
        </div>
      ))}
      {post.photos.length > 0 && (
        <PhotoPicker photos={post.photos} picked={[]} />
      )}
      {returning ? (
        <ReasonForm
          action="Vrátit autorovi"
          error={decide.error}
          onCancel={() => setReturning(false)}
          onSubmit={(reason) => decide.mutate(reason)}
          pending={decide.isPending}
          reasons={RETURN_REASONS}
        >
          {post.type === "answer" && (
            <p className="text-sm">
              Tip se skryje a autor dostane důvod. Může napsat nový.
            </p>
          )}
        </ReasonForm>
      ) : (
        <>
          {decide.isError && (
            <p className="text-danger text-sm" role="alert">
              {problemOf(decide.error)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              loading={decide.isPending}
              onClick={() => decide.mutate(undefined)}
            >
              Schválit a zveřejnit
            </Button>
            <Button
              disabled={decide.isPending}
              onClick={() => {
                decide.reset();
                setReturning(true);
              }}
              variant="outline"
            >
              Vrátit s důvodem
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

const ApprovalsPage: React.FC = () => {
  const query = useQuery({
    queryKey: ["admin-posts"],
    queryFn: getWaitingPosts,
  });
  const { shown, signalsOf, controls } = usePostSignals(query.data ?? []);
  return (
    <AdminPage
      intro="Příběhy, články a tipy k průvodcům se na webu objeví, až je schválíte. Když autor něco změní, čeká text znovu."
      title="Ke schválení"
    >
      <ListState empty={query.data?.length === 0} query={query} />
      {query.data && query.data.length > 0 && controls}
      <div className="space-y-6">
        {shown.map((post) => (
          <Post
            key={`${post.id}-${post.seen}`}
            post={post}
            signals={signalsOf(post)}
          />
        ))}
      </div>
    </AdminPage>
  );
};

export default ApprovalsPage;
