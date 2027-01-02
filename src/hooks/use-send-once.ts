import { useRef } from "react";

/**
 * Lets nothing be sent again before the answer. A disabled button is not enough:
 * a fast second tap comes before it is drawn. What went wrong is for the
 * mutation to show.
 */
export function useSendOnce<Values extends unknown[]>(
  send: (...values: Values) => Promise<unknown>
) {
  const sending = useRef(false);
  return async (...values: Values): Promise<void> => {
    if (sending.current) {
      return;
    }
    sending.current = true;
    try {
      await send(...values);
    } catch {
      // Shown by the mutation.
    } finally {
      sending.current = false;
    }
  };
}
