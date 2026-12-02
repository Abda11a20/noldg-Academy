import { useTranslation } from "react-i18next";
import { Button, getNextPortalTheme, ThemeSwatch, useTheme } from "@noldg/ui/shell";

/** Switches between the default Green paper mode and the Baby Blue cool-gray mode. */
export function ThemeSwitcher() {
  const { t } = useTranslation("common");
  const { theme, toggleTheme } = useTheme();
  const nextTheme = getNextPortalTheme(theme);
  const nextLabel = t(nextTheme === "sky" ? "theme.sky" : "theme.green");

  return (
    <Button
      aria-label={t("theme.switchTo", { theme: nextLabel })}
      className="rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted"
      onClick={toggleTheme}
      size="sm"
      variant="ghost"
    >
      <ThemeSwatch targetTheme={nextTheme} />
      <span className="hidden sm:inline">{nextLabel}</span>
    </Button>
  );
}
