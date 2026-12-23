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
import type { ViewChange } from "@/lib/explorer-view";
import type { BudgetNode } from "@/types/budget";

import BudgetTableRow from "./budget-table-row";
import SortHeader from "./sort-header";

/** Rows shown at a time, so a level with thousands of items stays fast. */
const PAGE_SIZE = 500;

interface BudgetTableProps {
  /** The period to compare with, if there is one before `period`. */
  earlier?: string;
  /** The name of the level the rows are at, such as "Department". */
  levelName: string;
  node: BudgetNode;
  onSelect: (_change: ViewChange) => void;
  onSortChange: (_sort: Sort | null) => void;
  period?: string;
  /** Kept by the parent, so it stays the same from level to level. */
  sort: Sort | null;
}

/**
 * The selected node's children: their amounts, shares of the total and change
 * from the period before. Give it a `key` of the node's id, so each node
 * starts from its first rows.
 * @returns The table, and a button for more rows on very long levels
 */
const BudgetTable = ({
  earlier,
  levelName,
  node,
  onSelect,
  onSortChange,
  period,
  sort,
}: BudgetTableProps) => {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const rows = useMemo(
    () => sortRows(budgetRows(node, period, earlier), sort),
    [earlier, node, period, sort]
  );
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
            {rows.slice(0, limit).map((row) => (
              <BudgetTableRow
                key={row.node.id}
                onSelect={onSelect}
                row={row}
                showChange={showChange}
              />
            ))}
          </TableBody>
        </table>
      </div>
      {hasNegativeChild(node, period) && (
        <p className="text-muted-foreground text-sm" dir="ltr">
          Shares aren&apos;t shown here because some amounts are negative.
        </p>
      )}
      {rows.length > limit && (
        <div className="flex flex-wrap items-center gap-3" dir="ltr">
          <p className="text-muted-foreground text-sm">
            Showing {limit} of {rows.length} rows
          </p>
          <Button
            onClick={() => setLimit((current) => current + PAGE_SIZE)}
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
