"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ViewChange } from "@/lib/explorer-view";
import type { BudgetNode } from "@/types/budget";

import Amount from "./amount";

/** Rows shown at a time, so a level with thousands of items stays fast. */
const PAGE_SIZE = 500;

interface BudgetTableProps {
  /** The name of the level the rows are at, such as "Department". */
  levelName: string;
  node: BudgetNode;
  onSelect: (_change: ViewChange) => void;
  period?: string;
}

/**
 * The selected node's children and their amounts. A row with items below it
 * drills down when clicked. Give it a `key` of the node's id, so each node
 * starts from its first rows.
 * @returns The table, and a button for more rows on very long levels
 */
const BudgetTable = ({
  levelName,
  node,
  onSelect,
  period,
}: BudgetTableProps) => {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { children } = node;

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
              <TableHead className="px-4" scope="col">
                <span dir="auto">{levelName}</span>
              </TableHead>
              <TableHead className="px-4 text-end" scope="col">
                {period ?? "Amount"}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {children.slice(0, limit).map((child) => (
              <TableRow className="relative" key={child.id}>
                <TableCell className="min-w-48 px-4 py-3 whitespace-normal">
                  {child.children.length > 0 ? (
                    // The ::after covers the row, so all of it is clickable.
                    <button
                      className="text-primary focus-visible:after:ring-ring/50 inline-flex cursor-pointer items-center gap-1 text-start font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-inset"
                      onClick={() => onSelect({ node: child.id })}
                      type="button"
                    >
                      <span dir="auto">{child.name}</span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 rtl:rotate-180"
                      />
                    </button>
                  ) : (
                    <span dir="auto">{child.name}</span>
                  )}
                </TableCell>
                <TableCell className="px-4 py-3 text-end">
                  <Amount value={period ? child.values[period] : undefined} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </table>
      </div>
      {children.length > limit && (
        <div className="flex flex-wrap items-center gap-3" dir="ltr">
          <p className="text-muted-foreground text-sm">
            Showing {limit} of {children.length} rows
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
