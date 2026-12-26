import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { MessagesService } from "@/services/messages/messages-service";
import type { Conversation } from "@/types/messages";

const NONE: Record<string, string> = {};

/** Titles of the adverts and jobs that conversations are about, by their id. */
export function useConversationTopics(
  conversations: Pick<Conversation, "topic_ref_type" | "topic_ref_id">[]
): Record<string, string> {
  const idsOf = (type: string) =>
    [
      ...new Set(
        conversations.flatMap(({ topic_ref_type, topic_ref_id }) =>
          topic_ref_type === type && topic_ref_id ? [topic_ref_id] : []
        )
      ),
    ].sort();
  const listings = idsOf("LISTING");
  const jobs = idsOf("JOB");

  const { data } = useQuery({
    queryKey: ["conversation-topics", listings, jobs],
    queryFn: () => MessagesService.loadTopicTitles(listings, jobs),
    enabled: listings.length + jobs.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
  return data ?? NONE;
}
