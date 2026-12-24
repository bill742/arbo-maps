"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

import {
  type Donut,
  FULL_SPAN,
  slicePath,
  type Span,
  startSpan,
} from "@/lib/donut";

const DURATION_MS = 450;

/** The donut on screen, and the one it is replacing while it moves. */
export interface DonutHistory {
  from?: Donut;
  shown: Donut;
}

const isSamePlace = (a: Donut, b: Donut) =>
  a.tree === b.tree && a.nodeId === b.nodeId && a.otherDepth === b.otherDepth;

const easeOut = (time: number) => 1 - (1 - time) ** 3;

const between = (from: Span, time: number): Span => [
  from[0] + (FULL_SPAN[0] - from[0]) * time,
  from[1] + (FULL_SPAN[1] - from[1]) * time,
];

/**
 * Moves the slices when the donut goes down or up a level: the opened slice
 * spreads around the ring, or the ring shrinks back into its slice. It draws
 * straight onto the paths, so React doesn't render each frame. With reduced
 * motion the new donut just appears.
 * @param donut - The donut to show
 * @param historyRef - Kept by a parent that outlives this chart, since each
 *   level gets a new one
 * @returns A ref for the element that holds one path per slice, in order
 */
export const useDonutTransition = (
  donut: Donut,
  historyRef: RefObject<DonutHistory | null>
) => {
  const groupRef = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    const history = historyRef.current;
    const from =
      history && isSamePlace(history.shown, donut)
        ? history.from
        : history?.shown;
    const current: DonutHistory = { from, shown: donut };
    historyRef.current = current;

    const span = from ? startSpan(from, donut) : null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!span || reduced) {
      current.from = undefined;
      return;
    }

    const paths = [...(groupRef.current?.querySelectorAll("path") ?? [])];
    const draw = (time: number) => {
      const at = time === 1 ? FULL_SPAN : between(span, easeOut(time));
      for (const [index, slice] of donut.slices.entries()) {
        paths[index]?.setAttribute("d", slicePath(slice, at));
      }
    };
    let frame = 0;
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const time = Math.min(1, (now - start) / DURATION_MS);
      draw(time);
      if (time < 1) frame = requestAnimationFrame(step);
      else current.from = undefined;
    };
    draw(0);
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      draw(1);
    };
  }, [donut, historyRef]);

  return groupRef;
};
