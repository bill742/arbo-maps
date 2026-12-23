"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import { resolveView, searchWith, type ViewChange } from "@/lib/explorer-view";
import type { BudgetDataset } from "@/types/budget";

/**
 * The explorer's state, read from and written to the URL. Each change adds a
 * history entry, so the back button steps back through the drill-down. It uses
 * the native History API, which Next.js syncs with `useSearchParams`, so
 * nothing is requested from the server.
 * @param dataset - The imported dataset
 * @returns The current view (null when the dataset is empty) and `select`,
 *   which changes part of it
 */
export const useExplorerState = (dataset: BudgetDataset) => {
  const searchParams = useSearchParams();
  const view = useMemo(
    () => resolveView(dataset, searchParams),
    [dataset, searchParams]
  );

  const select = useCallback((change: ViewChange) => {
    const { pathname, search } = window.location;
    const next = searchWith(search, change);
    if (next !== search) window.history.pushState(null, "", pathname + next);
  }, []);

  return { select, view };
};
