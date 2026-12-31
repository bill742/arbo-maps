"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { Sort } from "@/lib/budget-rows";
import { buildDonut, type DonutSlice, OTHER_ID } from "@/lib/donut";
import type { Arrival, ExplorerView, ViewChange } from "@/lib/explorer-view";
import type { DonutHistory } from "@/lib/use-donut-transition";
import type { BudgetNode, DisplayDirection } from "@/types/budget";

import BudgetChart from "./budget-chart";
import BudgetTable from "./budget-table";
import TrendChart from "./trend-chart";

interface ExplorerLevelProps {
  /** How the explorer got to this level. */
  arrival: Arrival;
  direction: DisplayDirection;
  /** The period to compare with, if there is one before the selected one. */
  earlier?: string;
  historyRef: RefObject<DonutHistory | null>;
  levelName: string;
  onSelect: (_change: ViewChange) => void;
  onSortChange: (_sort: Sort | null) => void;
  /** Goes to the level above from the chart. */
  onUp: (_change: ViewChange) => void;
  /** Every period, oldest first. */
  periods: string[];
  sort: Sort | null;
  view: ExplorerView;
}

/** A highlighted slice, and which side the pointer or focus is on. */
interface Highlight {
  from: "chart" | "table";
  sliceId: string;
}

/** Which line items are open. One opened from the chart is scrolled to. */
const useOpenItems = (item?: BudgetNode) => {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(
    () => new Set(item ? [item.id] : [])
  );
  const areaRef = useRef<HTMLDivElement>(null);
  const scrollTo = useRef<string | null>(null);

  const toggle = useCallback((id: string) => {
    setOpenIds((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const toggleFromChart = (id: string) => {
    if (!openIds.has(id)) scrollTo.current = id;
    toggle(id);
  };
  useEffect(() => {
    const id = scrollTo.current;
    if (id === null) return;
    scrollTo.current = null;
    areaRef.current
      ?.querySelector(`[data-details-of="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [openIds]);

  return { areaRef, openIds, toggle, toggleFromChart };
};

/**
 * One level of the budget as a chart and a table that work together. Give it a
 * `key` of the tree, node and line item, so each level starts fresh.
 * @returns The chart and table, side by side when there's room
 */
const ExplorerLevel = ({
  arrival,
  direction,
  earlier,
  historyRef,
  levelName,
  onSelect,
  onSortChange,
  onUp,
  periods,
  sort,
  view,
}: ExplorerLevelProps) => {
  const { item, node, period, trail, tree } = view;
  const [otherDepth, setOtherDepth] = useState(0);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const { areaRef, openIds, toggle, toggleFromChart } = useOpenItems(item);
  const donut = useMemo(
    () => buildDonut({ node, otherDepth, period, tree }),
    [node, otherDepth, period, tree]
  );
  const passing = useMemo(
    () =>
      arrival.passing.map((passed) =>
        buildDonut({ node: passed, otherDepth: 0, period, tree })
      ),
    [arrival, period, tree]
  );
  const slicesByNode = useMemo(
    () =>
      new Map(
        donut.slices.flatMap((slice) =>
          slice.nodes.map(({ id }) => [id, slice] as const)
        )
      ),
    [donut]
  );
  const trend = useMemo(
    () => ({ direction, onSelect, period, periods }),
    [direction, onSelect, period, periods]
  );
  const parent = trail.at(-2);

  const openOther = (depth: number) => {
    setHighlight(null);
    setOtherDepth(depth);
  };
  const pressSlice = (slice: DonutSlice) => {
    if (slice.id === OTHER_ID) openOther(donut.otherDepth + 1);
    else if (slice.nodes[0].children.length > 0) onSelect({ node: slice.id });
    else toggleFromChart(slice.id);
  };
  const goUp = parent && (() => onUp({ node: parent.id }));
  const onHighlightRow = useCallback(
    (id: string | null) => {
      const slice = id === null ? undefined : slicesByNode.get(id);
      setHighlight(slice ? { from: "table", sliceId: slice.id } : null);
    },
    [slicesByNode]
  );

  return (
    <div
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]"
      ref={areaRef}
    >
      <div className="flex flex-col items-center gap-8">
        <BudgetChart
          donut={donut}
          highlightedId={highlight?.sliceId ?? null}
          historyRef={historyRef}
          node={node}
          onBack={
            donut.otherDepth > 0 ? () => openOther(donut.otherDepth - 1) : goUp
          }
          onHighlight={(sliceId) =>
            setHighlight(sliceId === null ? null : { from: "chart", sliceId })
          }
          onPress={pressSlice}
          openIds={openIds}
          parentName={parent?.name}
          passing={passing}
          period={period}
        />
        <TrendChart node={node} settings={trend} />
      </div>
      <BudgetTable
        earlier={earlier}
        highlightedSliceId={
          highlight?.from === "chart" ? highlight.sliceId : null
        }
        levelName={levelName}
        node={node}
        onHighlight={onHighlightRow}
        onSelect={onSelect}
        onSortChange={onSortChange}
        onToggle={toggle}
        openIds={openIds}
        period={period}
        revealId={arrival.rowId}
        slicesByNode={slicesByNode}
        sort={sort}
        trend={trend}
      />
    </div>
  );
};

ExplorerLevel.displayName = "ExplorerLevel";

export default ExplorerLevel;
