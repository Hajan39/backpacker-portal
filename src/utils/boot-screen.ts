/** Counterpart of scripts/build/boot-screen.ts. */
const find = () => document.getElementById("boot-screen");

/** What the visitor typed before the app was ready. */
export function bootQuery(): string {
  return find()?.querySelector("input")?.value ?? "";
}

/** Hand over to the real page; says whether the search box had the focus. */
export function removeBootScreen(): boolean {
  const boot = find();
  const hadFocus = Boolean(boot?.contains(document.activeElement));
  boot?.remove();
  return hadFocus;
}
