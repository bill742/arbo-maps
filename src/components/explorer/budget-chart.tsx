"use client";

import { type RefObject, useEffect, useRef } from "react";

import { hasNegativeChild } from "@/lib/budget-rows";
import {
  type Donut,
  type DonutSlice as Slice,
  OTHER_ID,
  slicePath,
} from "@/lib/donut";
import { formatShare } from "@/lib/format-amount";
import {
  type DonutHistory,
  useDonutTransition,
} from "@/lib/use-donut-transition";
import type { BudgetNode } from "@/types/budget";

import DonutCenter from "./donut-center";
import DonutSlice from "./donut-slice";
import { sliceFill } from "./slice-colors";

interface BudgetChartProps {
  donut: Donut;
  /** The highlighted slice's id. */
  highlightedId: string | null;
  historyRef: RefObject<DonutHistory | null>;
  node: BudgetNode;
  /** Goes up one level, or closes "Other". Left out at the top. */
  onBack?: () => void;
  onHighlight: (_id: string | null) => void;
  onPress: (_slice: Slice) => void;
  /** Line items with their details open in the table. */
  openIds: ReadonlySet<string>;
  /** The name of the level above, if there is one. */
  parentName?: string;
  /** The donuts of the levels passed on the way down, shown only in motion. */
  passing: readonly Donut[];
  period?: string;
}

/** A donut passed on the way to a deeper level. It can't be used. */
const PassingDonut = ({ slices }: { slices: Slice[] }) => (
  <g aria-hidden="true" display="none" pointerEvents="none">
    {slices.map((slice) => (
      <path
        className={`stroke-background stroke-[1.5] ${sliceFill(slice.color)}`}
        d={slicePath(slice)}
        key={slice.id}
      />
    ))}
  </g>
);

PassingDonut.displayName = "PassingDonut";

const nameOf = (slice: Slice) =>
  slice.id === OTHER_ID ? "Other" : slice.nodes[0].name;

/** Opening or closing "Other" removes what was pressed; keep focus here. */
const useKeepFocus = (otherDepth: number) => {
  const ref = useRef<HTMLElement>(null);
  const previous = useRef(otherDepth);
  useEffect(() => {
    if (previous.current === otherDepth) return;
    previous.current = otherDepth;
    if (document.activeElement === document.body) {
      ref.current?.focus({ preventScroll: true });
    }
  }, [otherDepth]);
  return ref;
};

/**
 * A donut of the selected node's children. Pressing a slice does the same as
 * pressing its table row, and pressing the middle goes up. The table next to
 * it has the same data, so nothing is only in the chart.
 * @returns The chart, or a short message when there is nothing to draw
 */
const BudgetChart = ({
  donut,
  highlightedId,
  historyRef,
  node,
  onBack,
  onHighlight,
  onPress,
  openIds,
  parentName,
  passing,
  period,
}: BudgetChartProps) => {
  const layersRef = useDonutTransition(donut, passing, historyRef);
  const figureRef = useKeepFocus(donut.otherDepth);
  const { otherDepth, slices, total } = donut;
  const hasNegative = hasNegativeChild(node, period);
  const levelTotal = period === undefined ? undefined : node.values[period];
  const shareOf = (value: number) =>
    hasNegative || !levelTotal ? undefined : value / levelTotal;
  const highlighted = slices.find(({ id }) => id === highlightedId);
  const name = otherDepth > 0 ? "Other" : node.name;

  if (slices.length === 0) {
    return (
      <p className="text-muted-foreground text-sm" dir="ltr">
        There&apos;s no chart here because no amount is above 0.
      </p>
    );
  }

  return (
    <figure
      aria-label="Budget chart"
      className="w-full space-y-3 outline-none"
      ref={figureRef}
      tabIndex={-1}
    >
      <p className="sr-only" dir="ltr">
        Donut chart of {name}
        {period ? `, ${period}` : ""}, with {slices.length}{" "}
        {slices.length === 1 ? "slice" : "slices"}. The largest is{" "}
        {nameOf(slices[0])}, {formatShare(slices[0].value / total)} of the
        chart. The table has the same data.
      </p>
      <div className="relative mx-auto aspect-square w-full max-w-72">
        <svg className="size-full" viewBox="-100 -100 200 200">
          <g ref={layersRef}>
            {passing.map(({ nodeId, slices: passed }) => (
              <PassingDonut key={nodeId} slices={passed} />
            ))}
            <g>
              {slices.map((slice) => (
                <DonutSlice
                  dimmed={highlighted !== undefined && highlighted !== slice}
                  expanded={
                    slice.id !== OTHER_ID &&
                    slice.nodes[0].children.length === 0
                      ? openIds.has(slice.id)
                      : undefined
                  }
                  key={slice.id}
                  onHighlight={onHighlight}
                  onPress={onPress}
                  share={shareOf(slice.value)}
                  slice={slice}
                />
              ))}
            </g>
          </g>
        </svg>
        <DonutCenter
          back={
            onBack && {
              onPress: onBack,
              target: otherDepth > 0 ? "the larger items" : `${parentName}`,
            }
          }
          highlighted={
            highlighted && {
              name: nameOf(highlighted),
              share: shareOf(highlighted.value),
              value: highlighted.value,
            }
          }
          name={name}
          total={total}
        />
      </div>
      {hasNegative && (
        <p className="text-muted-foreground text-center text-sm" dir="ltr">
          Negative amounts are only in the table.
        </p>
      )}
    </figure>
  );
};

BudgetChart.displayName = "BudgetChart";

export default BudgetChart;
