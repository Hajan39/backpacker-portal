import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Checkout } from "@/components/boost/checkout";
import { JobsService } from "@/services/jobs/jobs-service";
import { isJobExpired } from "@/utils/job-expiry";

const route = getRouteApi("/me/boost/job/$id");

/** An employer pays for the highlighted place of their job, see docs/boost.md. */
export function JobBoostPage() {
  const { id } = route.useParams();
  const { back } = route.useSearch();
  const [payment, setPayment] = useState<string>();
  const job = useQuery({
    queryKey: ["boost-job", id, payment],
    queryFn: async () => {
      const [found, until] = await Promise.all([
        JobsService.getJobById(id),
        JobsService.getPromotionEnd(id),
      ]);
      return { found, until };
    },
    placeholderData: (before) => before,
  });
  const found = job.data?.found;
  return (
    <Checkout
      back={back}
      id={id}
      item={{
        title: found?.title,
        until: job.data?.until,
        // The server checks the rest, such as whose job it is.
        forSale: !!found && !isJobExpired(found),
      }}
      kind="job"
      loading={job.isLoading}
      onPayment={setPayment}
    />
  );
}
