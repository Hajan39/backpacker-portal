import { useAuth } from "@contexts/auth/auth-context";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/settings/supabase";
import { getSafeNextPath } from "@/utils/auth-guards";
import {
  type AuthMode,
  OPEN_AUTH_EVENT,
  type OpenAuthDetail,
  storeAuthNext,
} from "./auth-events";

/**
 * State of the sign-in dialog, including the `?login=1&next=` redirect that
 * route guards use for guests.
 */
export function useAuthDialog(
  rememberOpener: (fallback?: HTMLElement) => void
) {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const search = useRouterState({ select: (s) => s.location.searchStr });
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [next, setNext] = useState<string | null>(null);
  const nextRef = useRef<string | null>(null);

  const openAuth = useCallback(
    (
      newMode: AuthMode,
      options: { next?: string | null; opener?: HTMLElement } = {}
    ) => {
      const safeNext = getSafeNextPath(options.next);
      nextRef.current = safeNext;
      setNext(safeNext);
      storeAuthNext(safeNext);
      rememberOpener(options.opener);
      setMode(newMode);
      setOpen(true);
    },
    [rememberOpener]
  );

  const dismiss = useCallback(() => {
    nextRef.current = null;
    storeAuthNext(null);
    setOpen(false);
  }, []);

  const succeed = useCallback(async () => {
    setOpen(false);
    // OAuth reports success before leaving the page, so there is no session
    // yet; the callback page then picks up the stored path.
    const { data } = await supabase.auth.getSession();
    const target = nextRef.current;
    if (data.session && target) {
      nextRef.current = null;
      storeAuthNext(null);
      router.history.push(target);
    }
  }, [router]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get("login") !== "1" || loading) {
      return;
    }
    const requested = getSafeNextPath(params.get("next"));
    params.delete("login");
    params.delete("next");
    const rest = params.toString();
    const { pathname, hash } = router.state.location;
    router.history.replace(
      `${pathname}${rest ? `?${rest}` : ""}${hash ? `#${hash}` : ""}`
    );
    if (currentUser) {
      if (requested) {
        router.history.push(requested);
      }
      return;
    }
    openAuth("login", { next: requested });
  }, [search, loading, currentUser, router, openAuth]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const detail = (event as CustomEvent<OpenAuthDetail>).detail ?? {};
      openAuth(detail.mode ?? "login", { next: detail.next });
    };
    window.addEventListener(OPEN_AUTH_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_AUTH_EVENT, handleOpen);
  }, [openAuth]);

  return {
    open,
    mode,
    setMode,
    showNotice: next !== null,
    openAuth,
    dismiss,
    succeed,
  };
}
