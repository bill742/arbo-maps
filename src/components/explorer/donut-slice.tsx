import type { KeyboardEvent } from "react";

import { type DonutSlice as Slice, OTHER_ID, slicePath } from "@/lib/donut";
import { formatAmount, formatShare } from "@/lib/format-amount";
import { cn } from "@/lib/utils";

import { sliceFill } from "./slice-colors";

interface DonutSliceProps {
  /** Another slice is highlighted, so this one steps back. */
  dimmed: boolean;
  /** For a line item: whether its details are open in the table. */
  expanded?: boolean;
  onHighlight: (_id: string | null) => void;
  onPress: (_slice: Slice) => void;
  /** The fraction of the level's total, when that means something. */
  share?: number;
  slice: Slice;
}

const labelOf = (slice: Slice, share?: number) =>
  [
    slice.id === OTHER_ID
      ? `Other, ${slice.nodes.length} smaller items`
      : slice.nodes[0].name,
    formatAmount(slice.value),
    share !== undefined && formatShare(share),
  ]
    .filter(Boolean)
    .join(", ");

/**
 * One slice of the donut, which works as a button. SVG has no button element,
 * so the role and keys are set here.
 * @returns The slice's path
 */
const DonutSlice = ({
  dimmed,
  expanded,
  onHighlight,
  onPress,
  share,
  slice,
}: DonutSliceProps) => {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onPress(slice);
  };

  return (
    <path
      aria-expanded={expanded}
      aria-label={labelOf(slice, share)}
      className={cn(
        "stroke-background focus-visible:stroke-foreground cursor-pointer stroke-[1.5] transition-opacity outline-none",
        sliceFill(slice.color),
        dimmed && "opacity-35"
      )}
      d={slicePath(slice)}
      onBlur={() => onHighlight(null)}
      onClick={() => onPress(slice)}
      onFocus={() => onHighlight(slice.id)}
      onKeyDown={onKeyDown}
      onMouseEnter={() => onHighlight(slice.id)}
      onMouseLeave={() => onHighlight(null)}
      role="button"
      tabIndex={0}
    />
  );
};

DonutSlice.displayName = "DonutSlice";

export default DonutSlice;
