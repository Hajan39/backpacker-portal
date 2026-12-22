import { useCallback, useRef } from "react";

const isFocusable = (element: HTMLElement | null): element is HTMLElement =>
  !!element?.isConnected && element.getClientRects().length > 0;

/**
 * Dialogs opened from state have no Radix trigger, so remember what opened
 * them. `fallbackRef` is used when the opener is gone (e.g. a closed menu).
 */
export function useReturnFocus(
  fallbackRef: React.RefObject<HTMLElement | null>
) {
  const openerRef = useRef<HTMLElement | null>(null);

  const rememberOpener = useCallback((fallback?: HTMLElement) => {
    const active = document.activeElement;
    openerRef.current =
      active instanceof HTMLElement && active !== document.body
        ? active
        : (fallback ?? null);
  }, []);

  const restoreFocus = useCallback(
    (event: Event) => {
      event.preventDefault();
      const target = [openerRef.current, fallbackRef.current].find(isFocusable);
      target?.focus();
    },
    [fallbackRef]
  );

  return { rememberOpener, restoreFocus };
}
