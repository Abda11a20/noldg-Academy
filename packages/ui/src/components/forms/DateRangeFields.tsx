import { DateTimeField } from "./DateTimeField";

export interface DateRangeFieldsProps {
  idPrefix: string;
  fromLabel: string;
  toLabel: string;
  fromValue: string;
  toValue: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  min?: string;
  max?: string;
  fromError?: string;
  toError?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

function optionalDateProps(error?: string, min?: string, max?: string) {
  return {
    ...(error !== undefined ? { error } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
  };
}

/** Renders a paired start/end date range selector with min/max bounds and accessible range error messaging.
 * @param props Date values, labels, bounds, change callbacks, and optional errors.
 */
export function DateRangeFields({
  idPrefix,
  fromLabel,
  toLabel,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  min,
  max,
  fromError,
  toError,
  error,
  disabled = false,
  required = false,
}: DateRangeFieldsProps) {
  const fromMax = toValue || max;
  const toMin = fromValue || min;
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DateTimeField
          disabled={disabled}
          id={`${idPrefix}-from`}
          label={fromLabel}
          mode="date"
          onChange={(event) => onFromChange(event.target.value)}
          required={required}
          value={fromValue}
          {...optionalDateProps(fromError, min, fromMax)}
        />
        <DateTimeField
          disabled={disabled}
          id={`${idPrefix}-to`}
          label={toLabel}
          mode="date"
          onChange={(event) => onToChange(event.target.value)}
          required={required}
          value={toValue}
          {...optionalDateProps(toError, toMin, max)}
        />
      </div>
      {error ? (
        <p className="text-sm text-danger" id={`${idPrefix}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
