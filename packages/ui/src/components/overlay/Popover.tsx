import { Popover as Primitive } from "radix-ui";
import type { ReactNode } from "react";
import { useUiContext } from "../../providers/UiProvider";

export interface PopoverProps {
  trigger: ReactNode;
  contentLabel: string;
  children: ReactNode;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
}

/** Renders an accessible Radix popover panel aligned to the active reading direction. */
export function Popover({
  trigger,
  contentLabel,
  children,
  open,
  onOpenChange,
  align = "end",
  sideOffset = 8,
  className = "",
}: PopoverProps) {
  const { direction } = useUiContext();
  const dir = direction === "rtl" ? "rtl" : "ltr";
  return (
    <Primitive.Root
      {...(open === undefined ? {} : { open })}
      {...(onOpenChange ? { onOpenChange } : {})}
    >
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          align={align}
          aria-label={contentLabel}
          className={`z-dropdown w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-3 text-foreground shadow-md outline-none ${className}`.trim()}
          dir={dir}
          sideOffset={sideOffset}
        >
          {children}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
