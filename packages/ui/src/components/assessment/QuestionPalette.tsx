import { useRef, type KeyboardEvent } from "react";
import { useUiContext } from "../../providers/UiProvider";

export interface QuestionPaletteItem {
  id: string;
  index: number;
  answered: boolean;
  current: boolean;
  flagged?: boolean;
}

export interface QuestionPaletteProps {
  label: string;
  items: readonly QuestionPaletteItem[];
  itemLabel: (item: QuestionPaletteItem) => string;
  onSelect: (index: number) => void;
}

function itemClasses(item: QuestionPaletteItem): string {
  const base =
    "relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2";
  const flagRing = item.flagged ? " ring-2 ring-warning" : "";
  if (item.current) return `${base} border-primary bg-primary text-primary-foreground${flagRing}`;
  if (item.answered) return `${base} border-success bg-success-soft text-success${flagRing}`;
  return `${base} border-border-strong bg-surface text-foreground hover:bg-surface-muted${flagRing}`;
}

/** Displays a keyboard-accessible grid of numbered question navigation buttons.
 * @param props Accessible region label, item states, label builder, and selection callback.
 */
export function QuestionPalette({ label, items, itemLabel, onSelect }: QuestionPaletteProps) {
  const { direction } = useUiContext();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, position: number) => {
    const forward = direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const backward = direction === "rtl" ? "ArrowRight" : "ArrowLeft";
    let next = position;
    if (event.key === forward) next = Math.min(items.length - 1, position + 1);
    else if (event.key === backward) next = Math.max(0, position - 1);
    else return;
    event.preventDefault();
    buttonRefs.current[next]?.focus();
  };

  return (
    <nav aria-label={label}>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
        {items.map((item, position) => (
          <button
            key={item.id}
            ref={(element) => {
              buttonRefs.current[position] = element;
            }}
            type="button"
            aria-label={itemLabel(item)}
            aria-current={item.current ? "step" : undefined}
            data-answered={item.answered ? "true" : "false"}
            data-flagged={item.flagged ? "true" : "false"}
            className={itemClasses(item)}
            onClick={() => onSelect(item.index)}
            onKeyDown={(event) => handleKeyDown(event, position)}
          >
            <span>{item.index + 1}</span>
            {item.flagged ? (
              <span
                aria-hidden="true"
                className="absolute end-1 top-1 size-1.5 rounded-full bg-warning"
              />
            ) : null}
          </button>
        ))}
      </div>
    </nav>
  );
}
