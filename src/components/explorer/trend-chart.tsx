"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { ViewChange } from "@/lib/explorer-view";
import { buildTrend, labelStep, type TrendBar as Bar } from "@/lib/trend";
import { cn } from "@/lib/utils";
import type { BudgetNode, DisplayDirection } from "@/types/budget";

import Amount, { Change } from "./amount";
import TrendBar from "./trend-bar";

/** What every trend chart in a level shares. */
export interface TrendSettings {
  direction: DisplayDirection;
  onSelect: (_change: ViewChange) => void;
  /** The selected period. */
  period?: string;
  /** Every period, oldest first. */
  periods: string[];
}

interface TrendChartProps {
  node: BudgetNode;
  settings: TrendSettings;
}

/** With many periods the chart scrolls; this keeps the selected one in view. */
const useSelectedInView = (period?: string, direction?: DisplayDirection) => {
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const bar = list?.querySelector('[aria-pressed="true"]');
    if (!list || !bar) return;
    const outer = list.getBoundingClientRect();
    const inner = bar.getBoundingClientRect();
    if (inner.left >= outer.left && inner.right <= outer.right) return;
    list.scrollBy({
      left: (inner.left + inner.right - outer.left - outer.right) / 2,
    });
  }, [direction, period]);
  return listRef;
};

/** The period, amount and change of one bar. */
const Readout = ({ bar }: { bar: Bar }) => (
  <p aria-hidden="true" className="text-sm">
    <span className="text-muted-foreground" dir="auto">
      {bar.period}
    </span>
    <span className="mt-0.5 flex flex-wrap gap-x-2">
      <span className="font-medium">
        <Amount value={bar.value} />
      </span>
      {bar.change && <Change value={bar.change} />}
    </span>
  </p>
);

Readout.displayName = "Readout";

/**
 * A node's amounts across every period. Pressing a bar selects its period,
 * the same as the Period menu.
 * @param node - The level or line item
 * @param settings - The periods, the selected one and the direction
 * @returns The chart, or nothing when the file has only one period
 */
const TrendChart = ({ node, settings }: TrendChartProps) => {
  const { direction, onSelect, period, periods } = settings;
  const [activePeriod, setActivePeriod] = useState<string | null>(null);
  const listRef = useSelectedInView(period, direction);
  const { bars, zero } = useMemo(
    () => buildTrend(node.values, periods),
    [node, periods]
  );
  if (bars.length < 2) return null;

  const selected = Math.max(
    0,
    bars.findIndex((bar) => bar.period === period)
  );
  const step = labelStep(periods);
  const shown = bars.find((bar) => bar.period === activePeriod);

  return (
    <figure
      aria-label={`${node.name} over time`}
      className="w-full max-w-72 space-y-3"
    >
      <Readout bar={shown ?? bars[selected]} />
      <ol
        className={cn(
          "relative flex overflow-x-auto overflow-y-hidden pt-1",
          // Room for labels that are wider than the first and last bars.
          step > 1 && "px-5"
        )}
        ref={listRef}
      >
        {bars.map((bar, index) => (
          <TrendBar
            bar={bar}
            key={bar.period}
            // Counted from the selected bar, so that one always has its label.
            labelled={(index - selected) % step === 0}
            onActive={setActivePeriod}
            onPress={() => onSelect({ period: bar.period })}
            selected={bar.period === period}
            zero={zero}
          />
        ))}
      </ol>
    </figure>
  );
};

TrendChart.displayName = "TrendChart";

export default TrendChart;
