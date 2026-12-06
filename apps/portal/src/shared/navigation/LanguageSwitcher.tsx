import { Button } from "@noldg/ui/shell";
import { useLanguageSwitcher } from "../i18n/useLanguageSwitcher";

export interface LanguageSwitcherProps {
  iconOnly?: boolean;
}

/** Switches between Arabic and English (circular globe icon on desktop topbar, or labeled pill). */
export function LanguageSwitcher({ iconOnly = false }: LanguageSwitcherProps) {
  const { label, changeLanguage, accessibleLabel } = useLanguageSwitcher();

  if (iconOnly) {
    return (
      <Button
        aria-label={accessibleLabel}
        className="h-9 w-9 rounded-full border border-border bg-surface p-0 text-foreground hover:bg-surface-muted"
        iconOnly
        iconStart="globe"
        onClick={changeLanguage}
        size="sm"
        variant="ghost"
      />
    );
  }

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
