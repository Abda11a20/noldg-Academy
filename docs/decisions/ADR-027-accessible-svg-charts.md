# ADR-027: Accessible SVG Charts Without a Charting Dependency

## Status

Accepted (Step F11)

## Context

The super-admin finance dashboard requires two time-series line charts (daily sales and daily registrations) and two categorical bar charts (top teachers and sales by education system). Project rules prohibit adding a third-party chart library or new runtime dependencies, require strict bundle budgets (`<= 80 kB` gzip per lazy route, `<= 250 kB` initial JS), mandate RTL mirroring with Latin numerals, and forbid frontend money arithmetic.

## Decision

Implement lightweight, zero-dependency SVG chart primitives (`LineChart` and `BarChart`) directly in `packages/ui/src/components/charts/` backed by pure geometry helpers (`chart-geometry.ts`) and shared layout pieces (`chart-parts.tsx`):

1. **Server-supplied display values only:** Callers pass pre-formatted `formattedValue` strings produced from server amounts via the shared `formatMoney` / `formatNumber` formatters. Numeric `value` is used solely to compute SVG geometry (Y-axis scale ticks and point/bar heights).
2. **Accessible SVG + keyboard interaction:** The `<svg>` uses `role="img"` and an `aria-label` summary with no interactive descendants inside `role="img"`. Paired keyboard-focusable buttons below the plot update an `aria-live="polite"` status readout (`role="status"`) on focus, hover, or click.
3. **Built-in tabular alternative:** Every chart ships with an `aria-pressed` toggle button that switches between the SVG chart and an accessible `<Table>` displaying the exact same data.
4. **RTL & token compliance:** Both charts read `useUiContext().direction` to mirror the Y-axis gutter and X-axis direction in Arabic RTL while keeping numeric axis ticks in `direction="ltr"` with `.font-latin`. All strokes and fills use semantic Tailwind/CSS tokens only.

## Consequences

- Zero new runtime dependencies and negligible lazy-chunk overhead.
- Full 100/100/100/100 coverage and `jest-axe` compliance in both LTR and RTL.
- All business figures remain strictly server-authored with an accessible table view for screen-reader and keyboard users.
