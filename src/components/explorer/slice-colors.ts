/** Fill classes for slices, in the order of `DonutSlice.color`. */
const FILLS = [
  "fill-chart-1",
  "fill-chart-2",
  "fill-chart-3",
  "fill-chart-4",
  "fill-chart-5",
  "fill-chart-6",
  "fill-chart-7",
  "fill-chart-8",
];
const BACKGROUNDS = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-6",
  "bg-chart-7",
  "bg-chart-8",
];

/** The class that colors a slice; gray for "Other", which has no color. */
export const sliceFill = (color?: number) =>
  color === undefined ? "fill-chart-other" : FILLS[color];

/** The matching class for the dot in the slice's table row. */
export const sliceBackground = (color?: number) =>
  color === undefined ? "bg-chart-other" : BACKGROUNDS[color];
