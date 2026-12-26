import { useCallback, useState } from "react";

/**
 * How far from the top of the page an element starts. Banners under the header
 * come and go, so a screen that fills the rest of the window has to measure it.
 */
export function useTopOffset() {
  const [top, setTop] = useState(64);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) {
      return;
    }
    const measure = () =>
      setTop(Math.round(element.getBoundingClientRect().top + window.scrollY));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    for (const header of document.querySelectorAll("header, main")) {
      observer.observe(header);
    }
    return () => observer.disconnect();
  }, []);
  return { ref, top };
}
