"use client";

import { useMemo, useSyncExternalStore } from "react";

import { getViewHash, pushView, subscribeViewHash } from "@/lib/explorer-url";
import { resolveView } from "@/lib/explorer-view";
import type { BudgetDataset } from "@/types/budget";

/** The server never sees the fragment, so it renders the default view. */
const getServerViewHash = () => "";

/**
 * The explorer's state, read from and written to the URL fragment. Each change
 * adds a history entry, so the back button steps back through the drill-down.
 * @param dataset - The imported dataset
 * @returns The current view (null when the dataset is empty) and `select`,
 *   which changes part of it
 */
export const useExplorerState = (dataset: BudgetDataset) => {
  const hash = useSyncExternalStore(
    subscribeViewHash,
    getViewHash,
    getServerViewHash
  );
  const view = useMemo(() => resolveView(dataset, hash), [dataset, hash]);

  return { select: pushView, view };
};
