import { ChevronDown, ChevronRight } from "lucide-react";
import { memo, useId } from "react";

import { TableCell, TableRow } from "@/components/ui/table";
import type { BudgetRow } from "@/lib/budget-rows";
import type { ViewChange } from "@/lib/explorer-view";
import { cn } from "@/lib/utils";

import Amount, { Change, Share } from "./amount";
import LineItemDetails from "./line-item-details";
import { sliceBackground } from "./slice-colors";
import type { TrendSettings } from "./trend-chart";

interface BudgetTableRowProps {
  /** The color of its slice; undefined with a slice means "Other". */
  color?: number;
  hasSlice: boolean;
  /** Its slice is highlighted in the chart. */
  highlighted: boolean;
  onHighlight: (_id: string | null) => void;
  onSelect: (_change: ViewChange) => void;
  onToggle: (_id: string) => void;
  /** Its details are open. */
  open: boolean;
  row: BudgetRow;
  /** Whether there is an earlier period to compare with. */
  showChange: boolean;
  trend: TrendSettings;
}

/** The ::after covers the row, so all of it is clickable. */
const ROW_BUTTON =
  "focus-visible:after:ring-ring/50 inline-flex cursor-pointer items-center gap-1 text-start outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-inset";

/**
 * One item. Clicking it drills down, or on a line item, which has nothing
 * below it, opens its details underneath.
 * @returns The row, and the details row while it is open
 */
const BudgetTableRow = ({
  color,
  hasSlice,
  highlighted,
  onHighlight,
  onSelect,
  onToggle,
  open,
  row,
  showChange,
  trend,
}: BudgetTableRowProps) => {
  const detailsId = useId();
  const { change, node, share, value } = row;

  return (
    <>
      <TableRow
        className={cn(
          "focus-within:bg-muted relative scroll-mt-32 scroll-mb-4 md:scroll-mt-24",
          open && "border-b-0",
          highlighted && "bg-muted"
        )}
        data-row={node.id}
        onBlur={() => onHighlight(null)}
        onFocus={() => onHighlight(node.id)}
        onMouseEnter={() => onHighlight(node.id)}
        onMouseLeave={() => onHighlight(null)}
      >
        <TableCell className="min-w-48 px-4 py-3 whitespace-normal">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "size-2.5 shrink-0 rounded-full",
                hasSlice && sliceBackground(color)
              )}
            />
            {node.children.length > 0 ? (
              <button
                className={cn(ROW_BUTTON, "text-primary font-medium")}
                onClick={() => onSelect({ node: node.id })}
                type="button"
              >
                <span dir="auto">{node.name}</span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 rtl:rotate-180"
                />
              </button>
            ) : (
              <button
                aria-controls={open ? detailsId : undefined}
                aria-expanded={open}
                className={ROW_BUTTON}
                onClick={() => onToggle(node.id)}
                type="button"
              >
                <span dir="auto">{node.name}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "text-muted-foreground size-4 shrink-0 transition-transform",
                    open && "rotate-180"
                  )}
                />
              </button>
            )}
          </div>
        </TableCell>
        <TableCell className="px-4 py-3 text-end">
          <Amount value={value} />
        </TableCell>
        <TableCell className="px-4 py-3 text-end">
          <Share value={share} />
        </TableCell>
        {showChange && (
          <TableCell className="px-4 py-3 text-end">
            <Change value={change} />
          </TableCell>
        )}
      </TableRow>
      {open && (
        <TableRow
          className="bg-muted/50 scroll-mt-32 scroll-mb-4 md:scroll-mt-24"
          data-details-of={node.id}
          id={detailsId}
        >
          <TableCell
            className="px-4 pt-1 pb-4 whitespace-normal"
            colSpan={showChange ? 4 : 3}
          >
            <LineItemDetails node={node} trend={trend} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
};

BudgetTableRow.displayName = "BudgetTableRow";

/** Skips rows that didn't change, since hovering highlights only a few. */
export default memo(BudgetTableRow);
