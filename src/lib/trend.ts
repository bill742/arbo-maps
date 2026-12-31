import { type BudgetChange, changeOf } from "@/lib/budget-rows";

/** The shortest a bar can be, so a tiny amount still shows. */
const MIN_HEIGHT = 0.02;

/** One period of a trend chart. Sizes are fractions of the chart's height. */
export interface TrendBar {
  /** The difference from the period before. */
  change?: BudgetChange;
  height: number;
  period: string;
  /** From the top of the chart to the top of the bar. */
  top: number;
  /** Left out when the period has no data. */
  value?: number;
}

export interface Trend {
  bars: TrendBar[];
  /** Where 0 is, from the top of the chart. */
  zero: number;
}

/**
 * Lays out amounts as bars that all start at 0, so their heights compare
 * fairly. Negative amounts go below the line.
 * @param values - The amounts, by period
 * @param periods - Every period, oldest first
 * @returns A bar for each period, and where the line at 0 goes
 */
export const buildTrend = (
  values: Record<string, number>,
  periods: string[]
): Trend => {
  const amounts = periods.map((period) => values[period] ?? 0);
  const highest = Math.max(0, ...amounts);
  const lowest = Math.min(0, ...amounts);
  const range = highest - lowest;
  const zero = range === 0 ? 1 : highest / range;

  const bars = periods.map((period, index) => {
    const value: number | undefined = values[period];
    const height = value ? Math.max(MIN_HEIGHT, Math.abs(value) / range) : 0;
    return {
      change: changeOf(
        value,
        index > 0 ? values[periods[index - 1]] : undefined
      ),
      height,
      period,
      top:
        value && value < 0
          ? Math.min(zero, 1 - height)
          : Math.max(0, zero - height),
      value,
    };
  });
  return { bars, zero };
};

/** Sizes in pixels, matching the classes in `trend-chart.tsx`. */
const CHART_WIDTH = 248;
const MIN_BAR = 24;
const MAX_BAR = 64;
const CHARACTER = 7;
const WIDE_CHARACTER = 12;
const LABEL_GAP = 6;
/** Chinese, Japanese, Korean and other full-width characters. */
const FIRST_WIDE = 0x2e80;

const labelWidth = (label: string) => {
  const width = [...label].reduce(
    (total, character) =>
      total +
      ((character.codePointAt(0) ?? 0) >= FIRST_WIDE
        ? WIDE_CHARACTER
        : CHARACTER),
    0
  );
  return Math.min(MAX_BAR, width) + LABEL_GAP;
};

/**
 * How many bars share one label, so that labels don't overlap. The sizes are
 * estimates, since nothing is on screen to measure yet.
 * @param periods - Every period
 * @returns 1 to label every bar, 2 for every other bar, and so on
 */
export const labelStep = (periods: string[]) => {
  const bar = Math.min(
    MAX_BAR,
    Math.max(MIN_BAR, CHART_WIDTH / periods.length)
  );
  // A label cut to the width of a full-size bar needs no more room than it.
  if (bar === MAX_BAR) return 1;
  return Math.ceil(Math.max(...periods.map(labelWidth)) / bar);
};
