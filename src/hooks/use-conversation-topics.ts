import { useEffect, useState } from "react";
import type { Conversation } from "@/types/messages";

/**
 * Hook for loading conversation topics (listing titles, job titles)
 */
export function useConversationTopics(conversations: Conversation[]) {
  const [topics, setTopics] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadAllTopics = async () => {
      const newTopics: Record<string, string> = {};

      for (const conv of conversations) {
        if (!conv.topic_ref_type) {
          continue;
        }
        if (!conv.topic_ref_id) {
          continue;
        }

        try {
          if (conv.topic_ref_type === "LISTING") {
            const { getListingWithOwner } = await import(
              "@/services/listings/listings-service"
            );
            const listing = await getListingWithOwner(conv.topic_ref_id);
            if (listing?.title) {
              newTopics[conv.id] = listing.title;
            }
          } else if (conv.topic_ref_type === "JOB") {
            const { JobsService } = await import(
              "@/services/jobs/jobs-service"
            );
            const job = await JobsService.getJobById(conv.topic_ref_id);
            if (job?.title) {
              newTopics[conv.id] = job.title;
            }
          }
        } catch (err) {
          console.error("Failed to load topic for conversation:", conv.id, err);
        }
      }

      setTopics(newTopics);
    };

    void loadAllTopics();
  }, [conversations]);

  return topics;
}
