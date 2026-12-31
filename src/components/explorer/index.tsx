"use client";

import { useMemo, useRef, useState } from "react";

import type { Sort } from "@/lib/budget-rows";
import { setDataset } from "@/lib/dataset-storage";
import { treeKeys, type ViewChange } from "@/lib/explorer-view";
import { oldestFirst, previousPeriod } from "@/lib/periods";
import type { SearchResult } from "@/lib/search";
import { useArrival, useLanding } from "@/lib/use-arrival";
import type { DonutHistory } from "@/lib/use-donut-transition";
import { useExplorerState } from "@/lib/use-explorer-state";
import type { BudgetDataset, DisplayDirection } from "@/types/budget";

import Amount from "./amount";
import Breadcrumb from "./breadcrumb";
import ExplorerControls from "./explorer-controls";
import ExplorerHeader from "./explorer-header";
import ExplorerLevel from "./explorer-level";
import ExplorerSearch from "./explorer-search";

interface ExplorerProps {
  dataset: BudgetDataset;
  onStartOver: () => void;
}

/**
 * The explorer: one dataset, drilled down level by level. The site around it
 * stays left to right; only the breadcrumb, chart and table follow the dataset's
 * direction.
 * @param dataset - The imported dataset
 * @param onStartOver - Called to upload another file
 * @returns The controls, breadcrumb, chart and table
 */
const Explorer = ({ dataset, onStartOver }: ExplorerProps) => {
  const { select, view } = useExplorerState(dataset);
  const arrival = useArrival(view);
  // Counts searches for what is already shown, to go back to it.
  const [visit, setVisit] = useState(0);
  const areaRef = useRef<HTMLElement>(null);
  const { headingRef, stayPut } = useLanding(arrival, areaRef, visit);
  const [sort, setSort] = useState<Sort | null>(null);
  const donutHistoryRef = useRef<DonutHistory | null>(null);
  const { direction, levelNames, periods } = dataset.meta;
  const timeline = useMemo(() => oldestFirst(periods), [periods]);

  const setDirection = (next: DisplayDirection) => {
    setDataset({ ...dataset, meta: { ...dataset.meta, direction: next } });
  };

  // The chart's middle was pressed, so the chart should stay in view.
  const goUp = (change: ViewChange) => {
    stayPut();
    select(change);
  };

  const openResult = ({ node, tree }: SearchResult) => {
    const isShown =
      tree === view?.tree && node.id === (view.item ?? view.node).id;
    if (isShown) setVisit(visit + 1);
    else select({ node: node.id, ...(tree !== view?.tree && { tree }) });
  };

  return (
    <div className="space-y-8">
      <ExplorerHeader dataset={dataset} onStartOver={onStartOver} />
      {view ? (
        <>
          <ExplorerSearch
            dataset={dataset}
            onChoose={openResult}
            period={view.period}
          />
          <ExplorerControls
            direction={direction}
            onDirectionChange={setDirection}
            onSelect={select}
            period={view.period}
            periods={periods}
            tree={view.tree}
            trees={treeKeys(dataset)}
          />
          <section
            aria-labelledby="explorer-node"
            className="space-y-6"
            dir={direction}
            ref={areaRef}
          >
            <Breadcrumb
              direction={direction}
              onSelect={select}
              trail={view.trail}
            />
            <div>
              <h3
                className="text-foreground scroll-mt-32 text-lg font-semibold outline-none md:scroll-mt-24"
                id="explorer-node"
                ref={headingRef}
                tabIndex={-1}
              >
                <span dir="auto">{view.node.name}</span>
              </h3>
              <p
                aria-live="polite"
                className="text-foreground text-3xl font-semibold"
              >
                <Amount
                  value={
                    view.period ? view.node.values[view.period] : undefined
                  }
                />
              </p>
            </div>
            <ExplorerLevel
              arrival={arrival}
              direction={direction}
              earlier={previousPeriod(periods, view.period)}
              historyRef={donutHistoryRef}
              key={`${view.tree}:${view.node.id}:${view.item?.id}:${visit}`}
              levelName={levelNames[view.node.level] ?? "Name"}
              onSelect={select}
              onSortChange={setSort}
              onUp={goUp}
              periods={timeline}
              sort={sort}
              view={view}
            />
          </section>
        </>
      ) : (
        <p className="text-muted-foreground text-sm">
          This dataset has no rows to show. Upload another file.
        </p>
      )}
    </div>
  );
};

Explorer.displayName = "Explorer";

export default Explorer;
