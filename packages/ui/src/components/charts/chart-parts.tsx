import { Button } from "../button/Button";
import { Table } from "../data-display/Table";
import { mapY, type PlotBounds } from "./chart-geometry";

export interface ChartHeaderProps {
  legendLabel: string;
  swatchClass: string;
  showTable: boolean;
  viewAsTableLabel: string;
  viewAsChartLabel: string;
  onToggleTable: () => void;
}

/** Renders the chart legend swatch and chart/table view toggle button. */
export function ChartHeader({
  legendLabel,
  swatchClass,
  showTable,
  viewAsTableLabel,
  viewAsChartLabel,
  onToggleTable,
}: ChartHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex items-center gap-2 text-sm text-foreground-muted">
        <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 rounded-sm ${swatchClass}`} />
        <span>{legendLabel}</span>
      </div>
      <Button aria-pressed={showTable} onClick={onToggleTable} size="sm" variant="secondary">
        {showTable ? viewAsChartLabel : viewAsTableLabel}
      </Button>
    </div>
  );
}

export interface ChartTableRow {
  id: string;
  label: string;
  formattedValue: string;
}

export interface ChartTableProps {
  summaryLabel: string;
  labelColumnHeader: string;
  valueColumnHeader: string;
  rows: readonly ChartTableRow[];
  latinLabel?: boolean;
}

/** Renders the accessible tabular alternative for a chart dataset. */
export function ChartTable({
  summaryLabel,
  labelColumnHeader,
  valueColumnHeader,
  rows,
  latinLabel = false,
}: ChartTableProps) {
  return (
    <Table label={summaryLabel}>
      <thead className="border-b border-border text-start">
        <tr>
          <th className="px-3 py-2 text-start font-semibold text-foreground" scope="col">
            {labelColumnHeader}
          </th>
          <th className="px-3 py-2 text-start font-semibold text-foreground" scope="col">
            {valueColumnHeader}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr className="border-b border-border" key={row.id}>
            <td className={`px-3 py-2 text-foreground ${latinLabel ? "font-latin" : ""}`.trim()}>
              {row.label}
            </td>
            <td className="px-3 py-2 font-latin text-foreground">{row.formattedValue}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export interface ChartGridProps {
  ticks: readonly number[];
  max: number;
  bounds: PlotBounds;
  isRtl: boolean;
}

/** Renders horizontal dashed reference gridlines, baseline, and Latin Y-axis labels. */
export function ChartGrid({ ticks, max, bounds, isRtl }: ChartGridProps) {
  return (
    <>
      {ticks.map((tick) => {
        const y = mapY(tick, max, bounds);
        return (
          <g key={tick}>
            <line
              className="stroke-border"
              strokeDasharray="3 3"
              strokeWidth="1"
              x1={bounds.left}
              x2={bounds.right}
              y1={y}
              y2={y}
            />
            <text
              className="fill-foreground-muted font-latin text-[11px]"
              direction="ltr"
              dominantBaseline="middle"
              textAnchor={isRtl ? "start" : "end"}
              x={isRtl ? bounds.yAxisX + 8 : bounds.yAxisX - 8}
              y={y}
            >
              {String(tick)}
            </text>
          </g>
        );
      })}
      <line
        className="stroke-border"
        strokeWidth="1"
        x1={bounds.left}
        x2={bounds.right}
        y1={bounds.bottom}
        y2={bounds.bottom}
      />
    </>
  );
}

export interface ChartPointSelectorProps {
  items: readonly ChartTableRow[];
  activeIndex: number;
  onSelect: (index: number) => void;
  latinLabel?: boolean;
}

/** Renders the live tooltip status readout and keyboard-focusable selector buttons. */
export function ChartPointSelector({
  items,
  activeIndex,
  onSelect,
  latinLabel = false,
}: ChartPointSelectorProps) {
  const active = items[activeIndex]!;
  return (
    <>
      <div
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-foreground"
        role="status"
      >
        <span className={`font-medium ${latinLabel ? "font-latin" : ""}`.trim()}>
          {active.label}
        </span>
        <span className="font-latin font-semibold">{active.formattedValue}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, index) => (
          <button
            aria-pressed={index === activeIndex}
            className={`rounded-sm border px-2 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${latinLabel ? "font-latin" : ""} ${
              index === activeIndex
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-foreground-muted hover:text-foreground"
            }`.trim()}
            key={item.id}
            onClick={() => onSelect(index)}
            onFocus={() => onSelect(index)}
            onMouseEnter={() => onSelect(index)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
