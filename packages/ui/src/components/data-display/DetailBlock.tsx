import { CopyButton } from "../button/CopyButton";

export interface DetailBlockProps {
  label: string;
  value: unknown;
  emptyLabel: string;
  copyLabel?: string;
  copiedLabel?: string;
  copied?: boolean;
  onCopy?: (value: string) => void;
}

function formatDetailValue(
  value: unknown,
  emptyLabel: string,
): { text: string; hasValue: boolean } {
  if (value === null || value === undefined) {
    return { text: emptyLabel, hasValue: false };
  }
  return { text: JSON.stringify(value, null, 2), hasValue: true };
}

/** Renders arbitrary structured values as plain monospace JSON text (never HTML) with an optional copy action.
 * @param props Section label, raw value, empty fallback, and optional copy action props.
 */
export function DetailBlock({
  label,
  value,
  emptyLabel,
  copyLabel,
  copiedLabel,
  copied = false,
  onCopy,
}: DetailBlockProps) {
  const { text, hasValue } = formatDetailValue(value, emptyLabel);
  const showCopy = Boolean(hasValue && copyLabel && copiedLabel && onCopy);

  return (
    <section
      aria-label={label}
      className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{label}</h3>
        {showCopy ? (
          <CopyButton
            copied={copied}
            copiedLabel={copiedLabel!}
            label={copyLabel!}
            onCopy={onCopy!}
            value={text}
          />
        ) : null}
      </div>
      <pre
        className="max-h-72 overflow-auto rounded-sm bg-surface-muted p-3 font-mono text-xs text-foreground whitespace-pre-wrap break-words"
        dir="ltr"
      >
        {text}
      </pre>
    </section>
  );
}
