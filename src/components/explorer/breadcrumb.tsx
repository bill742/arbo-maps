import { ChevronRight } from "lucide-react";

import type { ViewChange } from "@/lib/explorer-view";
import type { BudgetNode } from "@/types/budget";

interface BreadcrumbProps {
  onSelect: (_change: ViewChange) => void;
  /** From the root to the selected node. */
  trail: BudgetNode[];
}

/**
 * Where the selected node sits, from the top of the tree. Every step above it
 * goes back up to that level.
 * @returns The breadcrumb navigation
 */
const Breadcrumb = ({ onSelect, trail }: BreadcrumbProps) => (
  <nav aria-label="Breadcrumb">
    <ol className="-ms-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
      {trail.map((node, index) => {
        const isCurrent = index === trail.length - 1;
        return (
          <li className="flex items-center gap-1" key={node.id}>
            {index > 0 && (
              <ChevronRight
                aria-hidden="true"
                className="text-muted-foreground size-4 shrink-0 rtl:rotate-180"
              />
            )}
            {isCurrent ? (
              <span aria-current="page" className="px-1 py-0.5" dir="auto">
                {node.name}
              </span>
            ) : (
              <button
                className="text-primary focus-visible:ring-ring/50 cursor-pointer rounded px-1 py-0.5 text-start underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
                dir="auto"
                onClick={() => onSelect({ node: node.id })}
                type="button"
              >
                {node.name}
              </button>
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);

Breadcrumb.displayName = "Breadcrumb";

export default Breadcrumb;
