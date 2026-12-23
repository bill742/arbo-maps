import { ChevronDown, ChevronRight } from "lucide-react";
import { useId, useState } from "react";

import { TableCell, TableRow } from "@/components/ui/table";
import type { BudgetRow } from "@/lib/budget-rows";
import type { ViewChange } from "@/lib/explorer-view";
import { cn } from "@/lib/utils";

import Amount, { Change, Share } from "./amount";
import LineItemDetails from "./line-item-details";

interface BudgetTableRowProps {
  onSelect: (_change: ViewChange) => void;
  row: BudgetRow;
  /** Whether there is an earlier period to compare with. */
  showChange: boolean;
}

/** The ::after covers the row, so all of it is clickable. */
const ROW_BUTTON =
  "focus-visible:after:ring-ring/50 inline-flex cursor-pointer items-center gap-1 text-start outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-inset";

/**
 * One item. Clicking it drills down, or on a line item, which has nothing
 * below it, opens its details underneath.
 * @returns The row, and the details row while it is open
 */
const BudgetTableRow = ({ onSelect, row, showChange }: BudgetTableRowProps) => {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const { change, node, share, value } = row;

  return (
    <>
      <TableRow className={cn("relative", open && "border-b-0")}>
        <TableCell className="min-w-48 px-4 py-3 whitespace-normal">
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
              onClick={() => setOpen((current) => !current)}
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
        <TableRow className="bg-muted/50" id={detailsId}>
          <TableCell
            className="px-4 pt-1 pb-4 whitespace-normal"
            colSpan={showChange ? 4 : 3}
          >
            <LineItemDetails node={node} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
};

BudgetTableRow.displayName = "BudgetTableRow";

export default BudgetTableRow;
