import { Toaster } from "sonner";
import { useTheme } from "@/hooks/use-theme";

/**
 * The short messages after an action, in the colours the visitor chose. The
 * library's own colours of text are too pale to read, so ours are used.
 */
export function Toasts() {
  const { theme } = useTheme();
  return (
    <Toaster
      className="[--error-text:var(--danger-text)]! [--info-text:inherit]! [--success-text:inherit]! [--warning-text:inherit]!"
      position="top-right"
      richColors
      theme={theme}
    />
  );
}
