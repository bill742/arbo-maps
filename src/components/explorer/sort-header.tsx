import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

import { TableHead } from "@/components/ui/table";
import type { Sort, SortKey } from "@/lib/budget-rows";
import { cn } from "@/lib/utils";

interface SortHeaderProps {
  children: ReactNode;
  column: SortKey;
  /** Lines the header up with a column of numbers. */
  numeric?: boolean;
  onSort: (_column: SortKey) => void;
  sort: Sort | null;
}

/**
 * A column header that sorts the table when pressed. The arrow shows the
 * direction, and `aria-sort` tells screen readers.
 * @returns The header cell
 */
const SortHeader = ({
  children,
  column,
  numeric = false,
  onSort,
  sort,
}: SortHeaderProps) => {
  const active = sort?.key === column ? sort : null;
  const direction = active?.descending ? "descending" : "ascending";
  const Icon = active?.descending ? ArrowDown : ArrowUp;

  return (
    <TableHead
      aria-sort={active ? direction : undefined}
      className={cn("px-4", numeric && "text-end")}
      scope="col"
    >
      <button
        className="focus-visible:ring-ring/50 inline-flex cursor-pointer items-center gap-1 rounded py-1 outline-none focus-visible:ring-[3px]"
        onClick={() => onSort(column)}
        type="button"
      >
        <span dir="auto">{children}</span>
        {active ? (
          <Icon aria-hidden="true" className="size-3.5 shrink-0" />
        ) : (
          <ArrowUpDown
            aria-hidden="true"
            className="text-muted-foreground size-3.5 shrink-0"
          />
        )}
      </button>
    </TableHead>
  );
};

SortHeader.displayName = "SortHeader";

export default SortHeader;
