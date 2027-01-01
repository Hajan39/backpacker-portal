import { useEffect } from "react";

const TOP = "--visible-top";
const HEIGHT = "--visible-height";

/**
 * While `active`, tells CSS which part of the screen the keyboard of a phone
 * leaves free. No unit of CSS knows it: the keyboard lies over the page.
 */
export function useVisibleArea(active: boolean): void {
  useEffect(() => {
    const area = window.visualViewport;
    if (!(active && area)) {
      return;
    }
    const { style } = document.documentElement;
    const forget = () => {
      style.removeProperty(TOP);
      style.removeProperty(HEIGHT);
    };
    const measure = () => {
      // Zoomed in by two fingers, it says nothing about a keyboard.
      if (area.scale > 1.01) {
        forget();
        return;
      }
      style.setProperty(TOP, `${Math.round(area.offsetTop)}px`);
      style.setProperty(HEIGHT, `${Math.round(area.height)}px`);
    };
    measure();
    area.addEventListener("resize", measure);
    area.addEventListener("scroll", measure);
    return () => {
      area.removeEventListener("resize", measure);
      area.removeEventListener("scroll", measure);
      forget();
    };
  }, [active]);
}
