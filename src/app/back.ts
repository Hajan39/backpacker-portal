export type BackStep = "close" | "back" | "home" | "leave";

/** What the back button of the phone does, in the order people expect. */
export function backStep(state: {
  somethingOpen: boolean;
  canGoBack: boolean;
  path: string;
}): BackStep {
  if (state.somethingOpen) {
    return "close";
  }
  if (state.path === "/") {
    // Android keeps the app, so it opens again where it was.
    return "leave";
  }
  return state.canGoBack ? "back" : "home";
}

const OPEN =
  '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]';

export const isSomethingOpen = (): boolean =>
  document.querySelector(OPEN) !== null;

/** Every dialog and menu of the site already closes with Escape. */
export function closeWhatIsOpen(): void {
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  );
}
