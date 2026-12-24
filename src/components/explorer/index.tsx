"use client";

import { useEffect, useRef, useState } from "react";

import type { Sort } from "@/lib/budget-rows";
import { setDataset } from "@/lib/dataset-storage";
import { treeKeys } from "@/lib/explorer-view";
import { previousPeriod } from "@/lib/periods";
import type { DonutHistory } from "@/lib/use-donut-transition";
import { useExplorerState } from "@/lib/use-explorer-state";
import type { BudgetDataset, DisplayDirection } from "@/types/budget";

import Amount from "./amount";
import Breadcrumb from "./breadcrumb";
import ExplorerControls from "./explorer-controls";
import ExplorerHeader from "./explorer-header";
import ExplorerLevel from "./explorer-level";
import LineItemDetails from "./line-item-details";

interface ExplorerProps {
  dataset: BudgetDataset;
  onStartOver: () => void;
}

/**
 * Drilling down removes the button that was pressed, which would drop keyboard
 * focus to the top of the page. This moves it to the new node's heading, but
 * leaves focus alone when it is still on something, such as a control.
 */
const useHeadingFocus = (nodeId?: string) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousId = useRef(nodeId);
  useEffect(() => {
    if (previousId.current === nodeId) return;
    previousId.current = nodeId;
    if (document.activeElement === document.body) headingRef.current?.focus();
  }, [nodeId]);
  return headingRef;
};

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
  const headingRef = useHeadingFocus(view?.node.id);
  const [sort, setSort] = useState<Sort | null>(null);
  const donutHistoryRef = useRef<DonutHistory | null>(null);
  const { direction, levelNames, periods } = dataset.meta;

  const setDirection = (next: DisplayDirection) => {
    setDataset({ ...dataset, meta: { ...dataset.meta, direction: next } });
  };

  return (
    <div className="space-y-8">
      <ExplorerHeader dataset={dataset} onStartOver={onStartOver} />
      {view ? (
        <>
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
          >
            <Breadcrumb onSelect={select} trail={view.trail} />
            <div>
              <h3
                className="text-foreground text-lg font-semibold outline-none"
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
            {view.node.children.length > 0 ? (
              <ExplorerLevel
                earlier={previousPeriod(periods, view.period)}
                historyRef={donutHistoryRef}
                key={`${view.tree}:${view.node.id}`}
                levelName={levelNames[view.node.level] ?? "Name"}
                onSelect={select}
                onSortChange={setSort}
                sort={sort}
                view={view}
              />
            ) : (
              <LineItemDetails node={view.node} />
            )}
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
