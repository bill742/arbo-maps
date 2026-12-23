import {
  hashWith,
  hashWithoutView,
  isViewHash,
  type ViewChange,
} from "@/lib/explorer-view";

/** `pushState` and `replaceState` fire no event, so changes are announced here. */
const listeners = new Set<() => void>();
/** The last view seen, kept while the URL points at a section instead. */
let viewHash = "";

const write = (method: "pushState" | "replaceState", hash: string) => {
  const { pathname, search } = window.location;
  window.history[method](null, "", pathname + search + hash);
  for (const listener of listeners) listener();
};

/**
 * The explorer's view in the URL. A link to a section, such as the skip
 * link's `#main`, doesn't count as a new view.
 * @returns The fragment, with its "#", or "" for the default view
 */
export const getViewHash = () => {
  const { hash } = window.location;
  if (!hash || isViewHash(hash)) viewHash = hash;
  return viewHash;
};

/** A section link replaces the view in the URL. This puts the view back. */
const restoreView = () => {
  const view = getViewHash();
  if (window.location.hash !== view) write("replaceState", view);
};

/**
 * Listens for changes to the view: clicks, back and forward, and links.
 * @param listener - Called after each change
 * @returns A function that stops listening
 */
export const subscribeViewHash = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  window.addEventListener("hashchange", listener);
  window.addEventListener("hashchange", restoreView);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("hashchange", restoreView);
  };
};

/**
 * Changes part of the view and adds a history entry.
 * @param change - What to change
 */
export const pushView = (change: ViewChange) => {
  const current = getViewHash();
  const next = hashWith(current, change);
  if (next !== current) write("pushState", next);
};

/** Drops the last dataset's view from the URL, without a history entry. */
export const clearView = () => {
  const { hash } = window.location;
  const next = hashWithoutView(hash);
  if (isViewHash(hash)) write("replaceState", next);
};
