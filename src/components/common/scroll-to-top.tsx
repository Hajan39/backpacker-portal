import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const FADE_MS = 160;

/**
 * Starts every new page at the top and lets it fade in. Only the opacity
 * changes, so nothing moves and the page can be used right away. The first
 * page appears at once, and so does every page for people who asked for less
 * motion.
 */
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (previous.current === pathname) {
      return;
    }
    const isFirst = previous.current === null;
    previous.current = pathname;
    window.scrollTo({ top: 0, behavior: "smooth" });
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

export default ScrollToTop;
