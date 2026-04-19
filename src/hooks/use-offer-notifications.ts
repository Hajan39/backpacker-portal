import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  getUnreadOffersCountAsBuyer,
  getUnreadOffersCountAsSeller,
} from "@/services/listings/listings-service";
import { supabase } from "@/settings/supabase";

export function useOfferNotifications() {
  const { currentUser, isSessionReady } = useAuth();

  // Count unread offers as buyer (seller accepted/rejected your offer)
  const { data: unreadAsBuyer = 0, refetch: refetchBuyerCount } = useQuery({
    queryKey: ["unreadOffersAsBuyer", currentUser?.id],
    queryFn: () =>
      currentUser
        ? getUnreadOffersCountAsBuyer(currentUser.id)
        : Promise.resolve(0),
    enabled: isSessionReady && !!currentUser,
    refetchInterval: 30_000, // Refetch every 30 seconds
  });

  // Count unread offers as seller (new offers on your listings)
  const { data: unreadAsSeller = 0, refetch: refetchSellerCount } = useQuery({
    queryKey: ["unreadOffersAsSeller", currentUser?.id],
    queryFn: () =>
      currentUser
        ? getUnreadOffersCountAsSeller(currentUser.id)
        : Promise.resolve(0),
    enabled: isSessionReady && !!currentUser,
    refetchInterval: 30_000, // Refetch every 30 seconds
  });

  // Subscribe to real-time changes
  useEffect(() => {
    if (!(isSessionReady && currentUser)) {
      return;
    }

    // Subscribe to changes in listing_offers table
    const channel = supabase
      .channel(`offers:user:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "listing_offers",
          filter: `buyer_id=eq.${currentUser.id}`,
        },
        () => {
          void refetchBuyerCount();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "listing_offers",
        },
        () => {
          // Refetch seller count for all offer changes
          // (we'll check if it's for seller's listings on backend)
          void refetchSellerCount();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentUser, isSessionReady, refetchBuyerCount, refetchSellerCount]);

  const totalUnread = unreadAsBuyer + unreadAsSeller;

  return {
    unreadAsBuyer,
    unreadAsSeller,
    totalUnread,
    refetch: () => {
      void refetchBuyerCount();
      void refetchSellerCount();
    },
  };
}
