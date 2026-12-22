import type { BudgetDataset } from "@/types/budget";

/**
 * The imported dataset, as a tiny external store for `useSyncExternalStore`.
 * It lives in memory and is copied to `sessionStorage`, so a page reload
 * doesn't lose it. It lasts until the tab is closed; saved datasets are phase 6.
 */
const STORAGE_KEY = "arbo-maps:dataset";

/** `undefined` until storage has been read once. */
let current: BudgetDataset | null | undefined;
const listeners = new Set<() => void>();

/** A light shape check, so a stale or hand-edited value isn't trusted blindly. */
const isDataset = (value: unknown): value is BudgetDataset => {
  if (typeof value !== "object" || value === null) return false;
  const { meta, trees } = value as Partial<BudgetDataset>;
  return (
    typeof meta?.title === "string" &&
    Array.isArray(meta.periods) &&
    Array.isArray(meta.levelNames) &&
    (meta.direction === "ltr" || meta.direction === "rtl") &&
    typeof trees === "object" &&
    trees !== null
  );
};

const readStored = (): BudgetDataset | null => {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const value: unknown = JSON.parse(stored);
    return isDataset(value) ? value : null;
  } catch {
    return null;
  }
};

/** Writes to storage; false when the browser refuses, usually for size. */
const writeStored = (dataset: BudgetDataset | null) => {
  try {
    if (dataset) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    return true;
  } catch {
    // Too large, or storage is blocked. Drop any older copy so a reload
    // doesn't bring back a different dataset.
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage is unavailable: nothing to remove.
    }
    return false;
  }
};

/**
 * The current dataset in the browser.
 * @returns The dataset, or null when there's none
 */
export const getDataset = () => {
  if (current === undefined) current = readStored();
  return current;
};

/**
 * The server has no dataset: files are only read in the browser.
 * @returns Always null
 */
export const getServerDataset = (): BudgetDataset | null => null;

/**
 * Subscribes to changes, for `useSyncExternalStore`.
 * @param listener - Called when the dataset changes
 * @returns A function that unsubscribes
 */
export const subscribeDataset = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Replaces the dataset, or clears it with null.
 * @param dataset - The imported dataset, or null
 * @returns False when it couldn't be kept for a reload, usually because it is
 *   too large. It is still kept in memory.
 */
export const setDataset = (dataset: BudgetDataset | null) => {
  current = dataset;
  const stored = writeStored(dataset);
  for (const listener of listeners) listener();
  return stored;
};
