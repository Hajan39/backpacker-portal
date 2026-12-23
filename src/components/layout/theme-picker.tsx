import { Monitor, Moon, Sun } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { THEMES, type Theme, useTheme } from "@/hooks/use-theme";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

/** Light, dark, or whatever the device uses. */
export function ThemePicker({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const name = useId();
  const labels: Record<Theme, string> = {
    light: t("theme.light", "Light"),
    dark: t("theme.dark", "Dark"),
    system: t("theme.system", "Automatic"),
  };

  return (
    <fieldset className={className}>
      <legend className="mb-2 font-medium text-sm">
        {t("theme.label", "Appearance")}
      </legend>
      <div className="flex w-full max-w-sm gap-1 rounded-xl border border-slate-300 bg-white p-1">
        {THEMES.map((option) => {
          const Icon = ICONS[option];
          return (
            <label
              className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-sm focus-within:ring-2 focus-within:ring-primary-500 ${
                theme === option
                  ? "bg-primary-900 font-semibold text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
              key={option}
            >
              <input
                checked={theme === option}
                className="sr-only"
                name={name}
                onChange={() => setTheme(option)}
                type="radio"
                value={option}
              />
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              {labels[option]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
