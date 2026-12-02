import { forwardRef } from "react";
import * as RadixRadioGroup from "radix-ui/radio-group";
import { Icon } from "../icon/Icon";
import type { SelectOption } from "./Select";
export interface RadioGroupProps {
  id: string;
  label: string;
  options: readonly SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  orientation?: "horizontal" | "vertical";
}
/** Renders an editorial keyboard-navigable Radix radio group with bordered vertical option rows. */
export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  {
    id,
    label,
    options,
    value,
    defaultValue,
    onValueChange,
    disabled,
    required,
    orientation = "vertical",
  }: RadioGroupProps,
  ref,
) {
  const isVertical = orientation === "vertical";
  const optionClass = isVertical
    ? "flex cursor-pointer items-start gap-3 rounded-sm border border-border px-4 py-3 text-foreground transition-colors hover:border-border-strong has-[[data-state=checked]]:border-border-strong has-[[data-state=checked]]:bg-surface-muted"
    : "inline-flex cursor-pointer items-center gap-2 text-foreground";
  return (
    <fieldset className="flex flex-col gap-2.5" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium text-foreground-muted">{label}</legend>
      <RadixRadioGroup.Root
        aria-label={label}
        className={`flex ${isVertical ? "flex-col gap-2.5" : "flex-row flex-wrap gap-3"}`}
        defaultValue={defaultValue}
        disabled={disabled}
        name={id}
        onValueChange={onValueChange}
        ref={ref}
        required={required}
        value={value}
      >
        {options.map((option) => (
          <label className={optionClass} key={option.value}>
            <RadixRadioGroup.Item
              className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border-strong bg-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
              disabled={option.disabled}
              value={option.value}
            >
              <RadixRadioGroup.Indicator>
                <Icon name="check" size="sm" />
              </RadixRadioGroup.Indicator>
            </RadixRadioGroup.Item>
            <span className="flex-1 leading-relaxed">{option.label}</span>
          </label>
        ))}
      </RadixRadioGroup.Root>
    </fieldset>
  );
});
