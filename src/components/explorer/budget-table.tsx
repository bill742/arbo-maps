"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { TableBody, TableHeader, TableRow } from "@/components/ui/table";
import {
  budgetRows,
  hasNegativeChild,
  nextSort,
  type Sort,
  type SortKey,
  sortRows,
} from "@/lib/budget-rows";
import type { DonutSlice } from "@/lib/donut";
import type { ViewChange } from "@/lib/explorer-view";
import type { BudgetNode } from "@/types/budget";

import BudgetTableRow from "./budget-table-row";
import SortHeader from "./sort-header";
import type { TrendSettings } from "./trend-chart";

/** Rows shown at a time, so a level with thousands of items stays fast. */
const PAGE_SIZE = 500;

interface BudgetTableProps {
  /** The period to compare with, if there is one before `period`. */
  earlier?: string;
  /** The slice highlighted in the chart, whose rows are marked. */
  highlightedSliceId: string | null;
  /** The name of the level the rows are at, such as "Department". */
  levelName: string;
  node: BudgetNode;
  onHighlight: (_id: string | null) => void;
  onSelect: (_change: ViewChange) => void;
  onSortChange: (_sort: Sort | null) => void;
  onToggle: (_id: string) => void;
  /** Line items with their details open. */
  openIds: ReadonlySet<string>;
  period?: string;
  /** A row to show even when it's past the rows shown at first. */
  revealId?: string;
  /** The chart slice each item belongs to, for its color. */
  slicesByNode: ReadonlyMap<string, DonutSlice>;
  /** Kept by the parent, so it stays the same from level to level. */
  sort: Sort | null;
  trend: TrendSettings;
}

/**
 * The selected node's children: their amounts, shares of the total and change
 * from the period before. The dots match the chart's slices, so the table is
 * also its legend.
 * @returns The table, and a button for more rows on very long levels
 */
const BudgetTable = ({
  earlier,
  highlightedSliceId,
  levelName,
  node,
  onHighlight,
  onSelect,
  onSortChange,
  onToggle,
  openIds,
  period,
  revealId,
  slicesByNode,
  sort,
  trend,
}: BudgetTableProps) => {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const rows = useMemo(
    () => sortRows(budgetRows(node, period, earlier), sort),
    [earlier, node, period, sort]
  );
  // The row to land on, or an item opened from the chart, can be further down.
  const lastNeeded = rows.findLastIndex(
    ({ node: { id } }) => id === revealId || openIds.has(id)
  );
  const shown = Math.max(limit, lastNeeded + 1);
  const showChange = earlier !== undefined;
  const header = {
    onSort: (column: SortKey) => onSortChange(nextSort(sort, column)),
    sort,
  };

  return (
    <div className="space-y-3">
      <div
        aria-label="Budget table"
        className="border-border focus-visible:ring-ring/50 relative overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px]"
        role="region"
        tabIndex={0}
      >
        <table className="w-full text-sm">
          <caption className="sr-only">
            What makes up {node.name}
            {period ? `, ${period}` : ""}
          </caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHeader column="name" {...header}>
                {levelName}
              </SortHeader>
              <SortHeader column="value" numeric {...header}>
                {period ?? "Amount"}
              </SortHeader>
              <SortHeader column="share" numeric {...header}>
                Share
              </SortHeader>
              {showChange && (
                <SortHeader column="change" numeric {...header}>
                  Change from {earlier}
                </SortHeader>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, shown).map((row) => {
              const slice = slicesByNode.get(row.node.id);
              return (
                <BudgetTableRow
                  color={slice?.color}
                  hasSlice={slice !== undefined}
                  highlighted={
                    slice !== undefined && slice.id === highlightedSliceId
                  }
                  key={row.node.id}
                  onHighlight={onHighlight}
                  onSelect={onSelect}
                  onToggle={onToggle}
                  open={openIds.has(row.node.id)}
                  row={row}
                  showChange={showChange}
                  trend={trend}
                />
              );
            })}
          </TableBody>
        </table>
      </div>
      {hasNegativeChild(node, period) && (
        <p className="text-muted-foreground text-sm" dir="ltr">
          Shares aren&apos;t shown here because some amounts are negative.
        </p>
      )}
      {rows.length > shown && (
        <div className="flex flex-wrap items-center gap-3" dir="ltr">
          <p className="text-muted-foreground text-sm">
            Showing {shown} of {rows.length} rows
          </p>
          <Button
            onClick={() => setLimit(shown + PAGE_SIZE)}
            size="sm"
            variant="outline"
          >
            Show more
          </Button>
        </div>
      )}
    </div>
  );
};

BudgetTable.displayName = "BudgetTable";

export default BudgetTable;
