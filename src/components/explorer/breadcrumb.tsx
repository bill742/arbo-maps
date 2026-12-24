"use client";

import { ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";

import type { ViewChange } from "@/lib/explorer-view";
import type { BudgetNode, DisplayDirection } from "@/types/budget";

interface BreadcrumbProps {
  direction: DisplayDirection;
  onSelect: (_change: ViewChange) => void;
  /** From the root to the selected node. */
  trail: BudgetNode[];
}

/**
 * Where the selected node sits, from the top of the tree. Every step above it
 * goes back up to that level. On phones it stays below the site header, on one
 * line that scrolls sideways.
 * @returns The breadcrumb navigation
 */
const Breadcrumb = ({ direction, onSelect, trail }: BreadcrumbProps) => {
  const listRef = useRef<HTMLOListElement>(null);
  // Keeps the current level in view. Right to left, scrolling goes below 0.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const end = list.scrollWidth;
    list.scrollTo({ left: direction === "rtl" ? -end : end });
  }, [direction, trail]);

  return (
    <nav
      aria-label="Breadcrumb"
      className="bg-background sticky top-18 z-10 -mx-6 px-6 md:static md:mx-0 md:px-0"
    >
      <ol
        className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 py-2 text-sm whitespace-nowrap md:flex-wrap md:overflow-visible md:py-0 md:whitespace-normal"
        ref={listRef}
      >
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
};

Breadcrumb.displayName = "Breadcrumb";

export default Breadcrumb;
