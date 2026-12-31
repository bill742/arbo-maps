"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

import {
  type Arrival,
  arrivalAt,
  type ExplorerView,
  isSamePlace,
} from "@/lib/explorer-view";

/**
 * How the explorer got to the level it shows. It stays the same while only
 * the period or direction changes.
 * @param view - The current view
 * @returns Where to land, and the levels passed on the way
 */
export const useArrival = (view: ExplorerView | null): Arrival => {
  const [last, setLast] = useState(() => ({
    arrival: arrivalAt(null, view),
    view,
  }));
  if (last.view !== view) {
    setLast({
      arrival: isSamePlace(last.view, view)
        ? last.arrival
        : arrivalAt(last.view, view),
      view,
    });
  }
  return last.arrival;
};

const findRow = (area: HTMLElement | null, id: string) => {
  const escaped = CSS.escape(id);
  return {
    details: area?.querySelector(`[data-details-of="${escaped}"]`),
    row: area?.querySelector(`[data-row="${escaped}"]`),
  };
};

/**
 * Changing level removes the button that was pressed, which would drop
 * keyboard focus to the top of the page. This moves it to where the reader
 * should carry on, and scrolls there only when it is off screen. Focus is left
 * alone while it is on something else, such as a control.
 * @param arrival - From `useArrival`
 * @param areaRef - The element that holds the heading and the table
 * @param visit - Goes up to land again on the level already shown
 * @returns A ref for the heading, and `stayPut`, called before a change that
 *   shouldn't scroll
 */
export const useLanding = (
  arrival: Arrival,
  areaRef: RefObject<HTMLElement | null>,
  visit: number
) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const staying = useRef(false);

  useEffect(() => {
    const stays = staying.current;
    staying.current = false;
    const { activeElement } = document;
    const heading = headingRef.current;
    const isFree = activeElement === document.body || activeElement === heading;

    if (arrival.rowId !== undefined && !stays) {
      const { details, row } = findRow(areaRef.current, arrival.rowId);
      if (isFree) row?.querySelector("button")?.focus({ preventScroll: true });
      details?.scrollIntoView({ block: "nearest" });
      row?.scrollIntoView({ block: "nearest" });
    } else if ((arrival.moved || visit > 0) && isFree) {
      heading?.focus({ preventScroll: true });
      if (!stays) heading?.scrollIntoView({ block: "nearest" });
    }
  }, [areaRef, arrival, visit]);

  const stayPut = () => {
    staying.current = true;
  };
  return { headingRef, stayPut };
};
