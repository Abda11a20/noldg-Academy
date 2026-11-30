import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { UiProvider } from "../../providers/UiProvider";
import { LineChart, type LineChartPoint } from "./LineChart";
import { BarChart, type BarChartItem } from "./BarChart";
import { DateRangeFields } from "../forms/DateRangeFields";
import { DetailBlock } from "../data-display/DetailBlock";
import { computeScale, getPlotBounds, mapLineX, pickAxisIndices } from "./chart-geometry";

afterEach(cleanup);

const POINTS: LineChartPoint[] = [
  { id: "p1", label: "2026-11-01", value: 1200, formattedValue: "1,200 EGP" },
  { id: "p2", label: "2026-11-02", value: 2450, formattedValue: "2,450 EGP" },
  { id: "p3", label: "2026-11-03", value: 1800, formattedValue: "1,800 EGP" },
  { id: "p4", label: "2026-11-04", value: 3100, formattedValue: "3,100 EGP" },
  { id: "p5", label: "2026-11-05", value: 4200, formattedValue: "4,200 EGP" },
  { id: "p6", label: "2026-11-06", value: 5000, formattedValue: "5,000 EGP" },
];

const BARS: BarChartItem[] = [
  { id: "t1", label: "Ahmed Hassan", value: 15000, formattedValue: "15,000 EGP" },
  { id: "t2", label: "Nadia", value: 9200, formattedValue: "9,200 EGP" },
  { id: "t3", label: "Omar", value: 0, formattedValue: "0 EGP" },
];

const LINE_BASE = {
  emptyContent: <p>Empty</p>,
  labelColumnHeader: "Date",
  legendLabel: "Daily sales",
  loadingLabel: "Loading",
  summaryLabel: "Daily sales chart",
  valueColumnHeader: "Amount",
  viewAsChartLabel: "Chart",
  viewAsTableLabel: "Table",
};

const BAR_BASE = {
  emptyContent: <p>No bars</p>,
  labelColumnHeader: "Teacher",
  legendLabel: "Top teachers",
  loadingLabel: "Loading",
  summaryLabel: "Top teachers chart",
  valueColumnHeader: "Sales",
  viewAsChartLabel: "Chart",
  viewAsTableLabel: "Table",
};

describe("chart-geometry helpers", () => {
  it("computes scales, RTL bounds, and axis tick indices", () => {
    expect(computeScale([0, 0]).max).toBe(4);
    expect(computeScale([1, 4]).max).toBe(4);
    expect(computeScale([1, 7]).max).toBe(8);
    expect(computeScale([1, 18]).max).toBe(20);
    expect(computeScale([1, 35]).max).toBe(40);
    const ltr = getPlotBounds(false);
    const rtl = getPlotBounds(true);
    expect(mapLineX(0, 1, ltr, false)).toBe(ltr.left + ltr.width / 2);
    expect(mapLineX(0, 2, rtl, true)).toBe(rtl.right);
    expect(pickAxisIndices(3)).toEqual([0, 1, 2]);
    expect(pickAxisIndices(10)).toEqual([0, 2, 5, 7, 9]);
  });
});

describe("LineChart", () => {
  it("renders accessible SVG in LTR, handles focus/hover/click, and toggles to table", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <UiProvider direction="ltr">
        <LineChart {...LINE_BASE} points={POINTS} />
      </UiProvider>,
    );
    expect(screen.getByRole("img", { name: "Daily sales chart" })).toHaveAttribute(
      "data-direction",
      "ltr",
    );
    expect(screen.getByRole("status")).toHaveTextContent("1,200 EGP");
    fireEvent.focus(screen.getByRole("button", { name: "2026-11-03" }));
    expect(screen.getByRole("status")).toHaveTextContent("1,800 EGP");
    fireEvent.mouseEnter(screen.getByRole("button", { name: "2026-11-04" }));
    expect(screen.getByRole("status")).toHaveTextContent("3,100 EGP");
    await user.click(screen.getByRole("button", { name: "2026-11-06" }));
    expect(screen.getByRole("status")).toHaveTextContent("5,000 EGP");
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Table" }));
    expect(screen.getByRole("table", { name: "Daily sales chart" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Chart" }));
    expect(screen.getByRole("img", { name: "Daily sales chart" })).toBeInTheDocument();
  });

  it("supports RTL mirroring, accent tone, single point, loading, and empty states", async () => {
    const { container, rerender } = render(
      <UiProvider direction="rtl">
        <LineChart {...LINE_BASE} loading points={POINTS} tone="accent" />
      </UiProvider>,
    );
    expect(screen.getByLabelText("Loading")).toHaveAttribute("aria-busy", "true");
    rerender(
      <UiProvider direction="rtl">
        <LineChart {...LINE_BASE} points={[]} tone="accent" />
      </UiProvider>,
    );
    expect(screen.getByText("Empty")).toBeInTheDocument();
    rerender(
      <UiProvider direction="rtl">
        <LineChart {...LINE_BASE} points={POINTS} tone="accent" />
      </UiProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "2026-11-06" }));
    rerender(
      <UiProvider direction="rtl">
        <LineChart {...LINE_BASE} points={[POINTS[0]!]} tone="accent" />
      </UiProvider>,
    );
    expect(screen.getByRole("img", { name: "Daily sales chart" })).toHaveAttribute(
      "data-direction",
      "rtl",
    );
    expect(screen.getByRole("status")).toHaveTextContent("1,200 EGP");
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("BarChart", () => {
  it("renders accessible SVG in LTR & RTL, toggles table, and covers loading/empty", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(
      <UiProvider direction="ltr">
        <BarChart {...BAR_BASE} items={BARS} />
      </UiProvider>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("15,000 EGP");
    fireEvent.focus(screen.getByRole("button", { name: "Nadia" }));
    expect(screen.getByRole("status")).toHaveTextContent("9,200 EGP");
    fireEvent.mouseEnter(screen.getByRole("button", { name: "Omar" }));
    expect(screen.getByRole("status")).toHaveTextContent("0 EGP");
    await user.click(screen.getByRole("button", { name: "Omar" }));
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Table" }));
    expect(screen.getByRole("table", { name: "Top teachers chart" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Chart" }));
    rerender(
      <UiProvider direction="rtl">
        <BarChart {...BAR_BASE} items={[BARS[0]!]} tone="accent" />
      </UiProvider>,
    );
    expect(screen.getByRole("img", { name: "Top teachers chart" })).toHaveAttribute(
      "data-direction",
      "rtl",
    );
    expect((await axe(container)).violations).toEqual([]);
    rerender(
      <UiProvider direction="rtl">
        <BarChart {...BAR_BASE} items={[]} loading />
      </UiProvider>,
    );
    expect(screen.getByLabelText("Loading")).toHaveAttribute("aria-busy", "true");
    rerender(
      <UiProvider direction="rtl">
        <BarChart {...BAR_BASE} items={[]} />
      </UiProvider>,
    );
    expect(screen.getByText("No bars")).toBeInTheDocument();
  });
});

describe("DateRangeFields", () => {
  it("forwards changes, bounds, and range-level error accessibly", async () => {
    const onFrom = vi.fn();
    const onTo = vi.fn();
    const { container, rerender } = render(
      <DateRangeFields
        error="End date must follow start date"
        fromError="Invalid start"
        fromLabel="From"
        fromValue="2026-11-01"
        idPrefix="period"
        max="2026-11-30"
        min="2026-10-01"
        onFromChange={onFrom}
        onToChange={onTo}
        toError="Invalid end"
        toLabel="To"
        toValue="2026-11-15"
      />,
    );
    expect(screen.getByLabelText("From")).toHaveAttribute("max", "2026-11-15");
    expect(screen.getByLabelText("To")).toHaveAttribute("min", "2026-11-01");
    expect(screen.getByText("End date must follow start date")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-02" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-20" } });
    expect(onFrom).toHaveBeenCalledWith("2026-11-02");
    expect(onTo).toHaveBeenCalledWith("2026-11-20");
    expect((await axe(container)).violations).toEqual([]);
    rerender(
      <DateRangeFields
        fromLabel="From"
        fromValue=""
        idPrefix="period"
        onFromChange={onFrom}
        onToChange={onTo}
        toLabel="To"
        toValue=""
      />,
    );
    expect(screen.queryByText("End date must follow start date")).not.toBeInTheDocument();
  });
});

describe("DetailBlock", () => {
  it("renders JSON as escaped plain text (never HTML) with optional copy action", async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    const { container, rerender } = render(
      <DetailBlock
        copied={false}
        copiedLabel="Copied"
        copyLabel="Copy JSON"
        emptyLabel="No value"
        label="After"
        onCopy={onCopy}
        value={{ note: "<script>alert(1)</script>", percent: 15 }}
      />,
    );
    expect(screen.getByRole("region", { name: "After" })).toBeInTheDocument();
    expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Copy JSON" }));
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect((await axe(container)).violations).toEqual([]);
    rerender(<DetailBlock emptyLabel="No value" label="Before" value={null} />);
    expect(screen.getByText("No value")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
