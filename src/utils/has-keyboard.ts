/** Whether typing needs no keyboard on the screen, as with a mouse at hand. */
export const hasKeyboard = (): boolean =>
  window.matchMedia("(pointer: fine)").matches;
