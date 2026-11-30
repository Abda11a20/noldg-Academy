import { useState, type ReactNode } from "react";
import { useUiContext } from "../../providers/UiProvider";
import { Skeleton } from "../feedback/Skeleton";
import {
  CHART_HEIGHT,
  CHART_WIDTH,
  computeBarRects,
  computeScale,
  getPlotBounds,
} from "./chart-geometry";
import { ChartGrid, ChartHeader, ChartPointSelector, ChartTable } from "./chart-parts";

export interface BarChartItem {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
}

export interface BarChartProps {
  summaryLabel: string;
  legendLabel: string;
  items: readonly BarChartItem[];
  viewAsTableLabel: string;
  viewAsChartLabel: string;
  labelColumnHeader: string;
  valueColumnHeader: string;
  emptyContent: ReactNode;
  loading?: boolean;
  loadingLabel: string;
  tone?: "primary" | "accent";
}

/** Accessible responsive SVG bar chart with RTL mirroring, keyboard bar selection, and a table toggle.
 * @param props Category items with pre-formatted server values, labels, and empty/loading states.
 */
export function BarChart({
  summaryLabel,
  legendLabel,
  items,
  viewAsTableLabel,
  viewAsChartLabel,
  labelColumnHeader,
  valueColumnHeader,
  emptyContent,
  loading = false,
  loadingLabel,
  tone = "primary",
}: BarChartProps) {
  const { direction } = useUiContext();
  const isRtl = direction === "rtl";
  const [showTable, setShowTable] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  if (loading) {
    return (
      <div aria-busy="true" aria-label={loadingLabel} className="flex flex-col gap-3">
        <Skeleton className="h-60 w-full rounded-md" />
      </div>
    );
  }
  if (items.length === 0) return <>{emptyContent}</>;

  const safeIndex = activeIndex < items.length ? activeIndex : 0;
  const bounds = getPlotBounds(isRtl);
  const { max, ticks } = computeScale(items.map((item) => item.value));
  const rects = computeBarRects(
    items.map((item) => item.value),
    max,
    bounds,
    isRtl,
  );
  const fillClass = tone === "accent" ? "fill-accent" : "fill-primary";
  const swatchClass = tone === "accent" ? "bg-accent" : "bg-primary";

  return (
    <div className="flex flex-col gap-3">
      <ChartHeader
        legendLabel={legendLabel}
        onToggleTable={() => setShowTable((prev) => !prev)}
        showTable={showTable}
        swatchClass={swatchClass}
        viewAsChartLabel={viewAsChartLabel}
        viewAsTableLabel={viewAsTableLabel}
      />
      {showTable ? (
        <ChartTable
          labelColumnHeader={labelColumnHeader}
          rows={items}
          summaryLabel={summaryLabel}
          valueColumnHeader={valueColumnHeader}
        />
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <svg
              aria-label={summaryLabel}
              className="h-auto w-full min-w-[18rem]"
              data-direction={isRtl ? "rtl" : "ltr"}
              role="img"
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            >
              <ChartGrid bounds={bounds} isRtl={isRtl} max={max} ticks={ticks} />
              {items.map((item, index) => {
                const rect = rects[index]!;
                const labelText =
                  item.label.length > 10 ? `${item.label.slice(0, 9)}…` : item.label;
                return (
                  <g key={item.id}>
                    <rect
                      className={
                        index === safeIndex
                          ? `${fillClass} stroke-foreground`
                          : `${fillClass} opacity-80`
                      }
                      height={rect.height}
                      rx="3"
                      strokeWidth={index === safeIndex ? 1.5 : 0}
                      width={rect.width}
                      x={rect.x}
                      y={rect.y}
                    />
                    <text
                      className="fill-foreground-muted text-[10px]"
                      textAnchor="middle"
                      x={rect.centerX}
                      y={CHART_HEIGHT - 10}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <ChartPointSelector activeIndex={safeIndex} items={items} onSelect={setActiveIndex} />
        </>
      )}
    </div>
  );
}
