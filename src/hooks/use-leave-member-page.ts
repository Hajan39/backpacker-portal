import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";

const MEMBER_PAGE = /^\/(me|user|admin)(\/|$)/;

export const isMemberPage = (path: string): boolean => MEMBER_PAGE.test(path);

/** After signing out: a page for members has nothing left to show. */
export function useLeaveMemberPage() {
  const router = useRouter();
  const navigate = useNavigate();
  return useCallback(() => {
    if (isMemberPage(router.state.location.pathname)) {
      void navigate({ to: "/" });
    }
  }, [router, navigate]);
}
