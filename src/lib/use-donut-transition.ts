"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

import {
  type Donut,
  type DonutMove,
  donutMoves,
  FULL_SPAN,
  slicePath,
  type Span,
} from "@/lib/donut";

const DURATION_MS = 450;
/** When several levels open in turn: the time for each, and for all of them. */
const PASSING_MS = 330;
const MAX_TOTAL_MS = 1000;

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

/** The time each step gets. */
const stepDuration = (steps: number) =>
  steps === 1 ? DURATION_MS : Math.min(PASSING_MS, MAX_TOTAL_MS / steps);

/**
 * Shows one donut's group and hides the rest. The new donut's group is only
 * made see-through, so screen readers and the keyboard can use it right away.
 */
const showLayer = (layers: Element[], shown: number) => {
  for (const [index, layer] of layers.entries()) {
    const hidden =
      index === layers.length - 1
        ? { opacity: "0", "pointer-events": "none" }
        : { display: "none" };
    for (const [name, value] of Object.entries(hidden)) {
      if (index === shown) layer.removeAttribute(name);
      else layer.setAttribute(name, value);
    }
  }
};

const drawLayer = (layer: Element, donut: Donut, span: Span) => {
  const paths = layer.querySelectorAll("path");
  for (const [index, slice] of donut.slices.entries()) {
    paths[index]?.setAttribute("d", slicePath(slice, span));
  }
};

/**
 * Plays the steps one after another.
 * @returns A function that skips to the end
 */
const play = (
  layers: Element[],
  donuts: Donut[],
  moves: DonutMove[],
  onEnd: () => void
) => {
  const duration = stepDuration(moves.length);
  const last = donuts.length - 1;
  let frame = 0;
  let start: number | undefined;

  const draw = (elapsed: number) => {
    const at = Math.min(moves.length - 1, Math.floor(elapsed / duration));
    const { donut, span } = moves[at];
    const layer = donuts.indexOf(donut);
    showLayer(layers, layer);
    drawLayer(
      layers[layer],
      donut,
      between(span, easeOut(Math.min(1, elapsed / duration - at)))
    );
  };
  const finish = () => {
    cancelAnimationFrame(frame);
    showLayer(layers, last);
    drawLayer(layers[last], donuts[last], FULL_SPAN);
  };
  const step = (now: number) => {
    start ??= now;
    const elapsed = now - start;
    if (elapsed < duration * moves.length) {
      draw(elapsed);
      frame = requestAnimationFrame(step);
    } else {
      finish();
      onEnd();
    }
  };
  draw(0);
  frame = requestAnimationFrame(step);
  return finish;
};

/**
 * Moves the slices when the donut goes down or up a level: the opened slice
 * spreads around the ring, or the ring shrinks back into its slice. Going down
 * several levels opens each in turn. It draws straight onto the paths, so
 * React doesn't render each frame. With reduced motion the new donut just
 * appears.
 * @param donut - The donut to show
 * @param passing - The donuts of the levels passed on the way down
 * @param historyRef - Kept by a parent that outlives this chart, since each
 *   level gets a new one
 * @returns A ref for the element that holds a group per passed donut, then
 *   one for the new donut, each with one path per slice, in order
 */
export const useDonutTransition = (
  donut: Donut,
  passing: readonly Donut[],
  historyRef: RefObject<DonutHistory | null>
) => {
  const layersRef = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    const history = historyRef.current;
    const from =
      history && isSamePlace(history.shown, donut)
        ? history.from
        : history?.shown;
    const current: DonutHistory = { from, shown: donut };
    historyRef.current = current;

    const layers = [...(layersRef.current?.children ?? [])];
    const moves = from ? donutMoves(from, passing, donut) : [];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (moves.length === 0 || layers.length === 0 || reduced) {
      current.from = undefined;
      return;
    }
    return play(layers, [...passing, donut], moves, () => {
      current.from = undefined;
    });
  }, [donut, historyRef, passing]);

  return layersRef;
};
