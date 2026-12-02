import { Button } from "@noldg/ui/shell";
import { useLanguageSwitcher } from "../i18n/useLanguageSwitcher";

/** Switches between Arabic and English using the compact editorial pill button. */
export function LanguageSwitcher() {
  const { label, changeLanguage, accessibleLabel } = useLanguageSwitcher();

  return (
    <Button
      aria-label={accessibleLabel}
      className="rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted"
      iconStart="globe"
      onClick={changeLanguage}
      size="sm"
      variant="ghost"
    >
      {label}
    </Button>
  );
}
