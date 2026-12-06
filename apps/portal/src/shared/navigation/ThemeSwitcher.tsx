import { useTranslation } from "react-i18next";
import { Button, getNextPortalTheme, ThemeSwatch, useTheme } from "@noldg/ui/shell";

export interface ThemeSwitcherProps {
  compact?: boolean;
}

/** Renders the dual segmented pill (`أخضر | سماوي`) on desktop or a compact swatch toggle on mobile. */
export function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
  const { t } = useTranslation("common");
  const { theme, setTheme, toggleTheme } = useTheme();
  const nextTheme = getNextPortalTheme(theme);
  const nextLabel = t(nextTheme === "sky" ? "theme.sky" : "theme.green");

  if (compact) {
    return (
      <Button
        aria-label={t("theme.switchTo", { theme: nextLabel })}
        className="h-9 w-9 rounded-full border border-border bg-surface p-0 hover:bg-surface-muted"
        onClick={toggleTheme}
        size="sm"
        variant="ghost"
      >
        <ThemeSwatch targetTheme={nextTheme} />
      </Button>
    );
  }

  const greenActive = theme === "green";
  const activeClass = "h-8 min-h-8 rounded-lg px-3 text-xs font-semibold shadow-none";
  const inactiveClass =
    "h-8 min-h-8 rounded-lg px-3 text-xs font-medium text-foreground-muted hover:bg-surface-muted hover:text-foreground";

  return (
    <div className="inline-flex items-center gap-0.5 rounded-xl border border-border bg-surface p-0.5">
      <Button
        aria-label={t("theme.switchTo", { theme: t("theme.green") })}
        aria-pressed={greenActive}
        className={greenActive ? activeClass : inactiveClass}
        onClick={() => setTheme("green")}
        size="sm"
        variant={greenActive ? "primary" : "ghost"}
      >
        {t("theme.green")}
      </Button>
      <Button
        aria-label={t("theme.switchTo", { theme: t("theme.sky") })}
        aria-pressed={!greenActive}
        className={!greenActive ? activeClass : inactiveClass}
        onClick={() => setTheme("sky")}
        size="sm"
        variant={!greenActive ? "primary" : "ghost"}
      >
        {t("theme.skyShort")}
      </Button>
    </div>
  );
}
