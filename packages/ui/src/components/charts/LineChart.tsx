import { useState, type ReactNode } from "react";
import { useUiContext } from "../../providers/UiProvider";
import { Skeleton } from "../feedback/Skeleton";
import {
  CHART_HEIGHT,
  CHART_WIDTH,
  computeScale,
  getPlotBounds,
  mapLineX,
  mapY,
  pickAxisIndices,
} from "./chart-geometry";
import { ChartGrid, ChartHeader, ChartPointSelector, ChartTable } from "./chart-parts";

export interface LineChartPoint {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
}

export interface LineChartProps {
  summaryLabel: string;
  legendLabel: string;
  points: readonly LineChartPoint[];
  viewAsTableLabel: string;
  viewAsChartLabel: string;
  labelColumnHeader: string;
  valueColumnHeader: string;
  emptyContent: ReactNode;
  loading?: boolean;
  loadingLabel: string;
  tone?: "primary" | "accent";
}

function getLineToneClasses(tone: "primary" | "accent") {
  return tone === "accent"
    ? { strokeClass: "stroke-accent", fillClass: "fill-accent", swatchClass: "bg-accent" }
    : { strokeClass: "stroke-primary", fillClass: "fill-primary", swatchClass: "bg-primary" };
}

/** Accessible responsive SVG line chart with RTL mirroring, keyboard point selection, and a table toggle.
 * @param props Data points with pre-formatted server values, labels, and empty/loading states.
 */
export function LineChart({
  summaryLabel,
  legendLabel,
  points,
  viewAsTableLabel,
  viewAsChartLabel,
  labelColumnHeader,
  valueColumnHeader,
  emptyContent,
  loading = false,
  loadingLabel,
  tone = "primary",
}: LineChartProps) {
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
  if (points.length === 0) return <>{emptyContent}</>;

  const safeIndex = activeIndex < points.length ? activeIndex : 0;
  const bounds = getPlotBounds(isRtl);
  const { max, ticks } = computeScale(points.map((p) => p.value));
  const coords = points.map((point, index) => ({
    point,
    index,
    x: mapLineX(index, points.length, bounds, isRtl),
    y: mapY(point.value, max, bounds),
  }));
  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const xTickIndices = pickAxisIndices(points.length);
  const { strokeClass, fillClass, swatchClass } = getLineToneClasses(tone);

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
          latinLabel
          rows={points}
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
              {coords.length > 1 ? (
                <polyline
                  className={`fill-none ${strokeClass}`}
                  points={polylinePoints}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
              ) : null}
              {coords.map(({ point, index, x, y }) => (
                <circle
                  className={
                    index === safeIndex ? `${fillClass} stroke-surface` : `${fillClass} opacity-80`
                  }
                  cx={x}
                  cy={y}
                  key={point.id}
                  r={index === safeIndex ? 5.5 : 3.5}
                  strokeWidth={index === safeIndex ? 2 : 0}
                />
              ))}
              {xTickIndices.map((index) => {
                const coord = coords[index]!;
                return (
                  <text
                    className="fill-foreground-muted font-latin text-[10px]"
                    direction="ltr"
                    key={coord.point.id}
                    textAnchor="middle"
                    x={coord.x}
                    y={CHART_HEIGHT - 10}
                  >
                    {coord.point.label}
                  </text>
                );
              })}
            </svg>
          </div>
          <ChartPointSelector
            activeIndex={safeIndex}
            items={points}
            latinLabel
            onSelect={setActiveIndex}
          />
        </>
      )}
    </div>
  );
}
