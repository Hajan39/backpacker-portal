import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const FADE_MS = 160;

/**
 * Lets a new page fade in; the router takes care of the scrolling. Only the
 * opacity changes, so nothing moves and the page can be used right away. The
 * first page appears at once, and so does every page for people who asked for
 * less motion.
 */
const PageFade: React.FC = () => {
  const { pathname } = useLocation();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (previous.current === pathname) {
      return;
    }
    const isFirst = previous.current === null;
    previous.current = pathname;
    if (
      !(
        isFirst || window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
    ) {
      document
        .getElementById("main-content")
        ?.animate?.([{ opacity: 0.3 }, { opacity: 1 }], {
          duration: FADE_MS,
          easing: "ease-out",
        });
    }
  }, [pathname]);

  return null;
};

export default PageFade;
