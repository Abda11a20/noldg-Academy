import * as Primitive from "radix-ui/tabs";
import type { ReactNode } from "react";
import { useUiContext } from "../../providers/UiProvider";

export interface TabItem {
  value: string;
  label: string;
  content: ReactNode;
}
export interface TabsProps {
  items: readonly TabItem[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  label: string;
}

/** Renders accessible, keyboard-navigable tabs.
 * @param props Tab labels and panels with optional controlled selection.
 */
export function Tabs({ items, defaultValue, value, onValueChange, label }: TabsProps) {
  const { direction } = useUiContext();
  return (
    <Primitive.Root
      defaultValue={defaultValue ?? items[0]?.value}
      value={value}
      onValueChange={onValueChange}
      dir={direction === "rtl" ? "rtl" : "ltr"}
    >
      <Primitive.List
        aria-label={label}
        className="flex gap-5 overflow-x-auto border-b border-border"
      >
        {items.map((item) => (
          <Primitive.Trigger
            className="whitespace-nowrap border-b-[3px] border-transparent px-1 py-2.5 text-sm font-medium text-foreground-muted transition-colors duration-(--duration-fast) hover:text-foreground data-[state=active]:border-accent data-[state=active]:font-bold data-[state=active]:text-foreground"
            key={item.value}
            value={item.value}
          >
            {item.label}
          </Primitive.Trigger>
        ))}
      </Primitive.List>
      {items.map((item) => (
        <Primitive.Content className="pt-4" key={item.value} value={item.value}>
          {item.content}
        </Primitive.Content>
      ))}
    </Primitive.Root>
  );
}
