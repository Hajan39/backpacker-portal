import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Checkout } from "@/components/boost/checkout";
import { FreePromotion } from "@/components/boost/free-promotion";
import { usePromotionCredits } from "@/components/boost/use-promotion-credits";
import { getListingWithDetails } from "@/services/listings/listings-service";

const route = getRouteApi("/me/boost/$id");

const BoostPage: React.FC = () => {
  const { id } = route.useParams();
  const { back } = route.useSearch();
  const [payment, setPayment] = useState<string>();
  const { credits, isLoading } = usePromotionCredits();
  const [credit] = credits;
  const listing = useQuery({
    queryKey: ["boost-listing", id, payment],
    queryFn: () => getListingWithDetails(id),
    // The page must not blink when the payment changes.
    placeholderData: (before) => before,
  });
  return (
    <Checkout
      back={back}
      free={
        credit && (
          <FreePromotion
            credit={credit}
            listing={id}
            onDone={() => listing.refetch()}
          />
        )
      }
      id={id}
      item={{
        title: listing.data?.title,
        until: listing.data?.promoted_until,
        forSale: listing.data?.status === "for_sale",
      }}
      kind="listing"
      loading={isLoading || listing.isLoading}
      onPayment={setPayment}
    />
  );
};

export default BoostPage;
