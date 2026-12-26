import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";

const MEMBER_PAGE = /^\/(me|user|admin)(\/|$)/;

/** After signing out: a page for members has nothing left to show. */
export function useLeaveMemberPage() {
  const router = useRouter();
  const navigate = useNavigate();
  return useCallback(() => {
    if (MEMBER_PAGE.test(router.state.location.pathname)) {
      void navigate({ to: "/" });
    }
  }, [router, navigate]);
}
