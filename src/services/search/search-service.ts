import { supabase } from "@/settings/supabase";
import { cleanSearchTerm } from "@/utils/postgrest";

export type SearchResult = {
  id: string;
  type: "listing" | "job" | "travel_log";
  title: string;
  subtitle?: string;
  url: string;
};

export async function globalSearch(query: string): Promise<SearchResult[]> {
  const q = cleanSearchTerm(query);
  if (q.length < 2) {
    return [];
  }

  const [listingsRes, jobsRes, logsRes] = await Promise.all([
    supabase
      .from("listings")
      .select("id, title, description, category")
      .eq("status", "for_sale")
      .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
      .limit(4),

    supabase
      .from("jobs")
      .select("id, title, company, location")
      .eq("listed", true)
      .or(
        `title.ilike.%${q}%,location.ilike.%${q}%,company.ilike.%${q}%,description.ilike.%${q}%`
      )
      .order("created_at", { ascending: false })
      .limit(4),

    supabase
      .from("travel_logs")
      .select("id, title, location, visibility")
      .eq("visibility", "PUBLIC")
      .or(`title.ilike.%${q}%,location.ilike.%${q}%`)
      .limit(3),
  ]);

  const failure = listingsRes.error ?? jobsRes.error ?? logsRes.error;
  if (failure) {
    throw new Error(`Search failed: ${failure.message}`);
  }

  const results: SearchResult[] = [];

  for (const item of listingsRes.data ?? []) {
    results.push({
      id: item.id,
      type: "listing",
      title: item.title,
      subtitle: item.category ?? undefined,
      url: `/marketplace/listings/${item.id}`,
    });
  }

  for (const item of jobsRes.data ?? []) {
    results.push({
      id: item.id,
      type: "job",
      title: item.title,
      subtitle: item.company || item.location || undefined,
      url: `/marketplace/jobs/${item.id}`,
    });
  }

  for (const item of logsRes.data ?? []) {
    results.push({
      id: item.id,
      type: "travel_log",
      title: item.title,
      subtitle: item.location ?? undefined,
      url: `/travel-logs/${item.id}`,
    });
  }

  return results;
}
