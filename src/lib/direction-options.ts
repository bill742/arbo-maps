import type { DisplayDirection } from "@/types/budget";

/** The display direction choices, as shown in the review step and explorer. */
export const DIRECTION_OPTIONS: readonly {
  label: string;
  value: DisplayDirection;
}[] = [
  { label: "Left to right", value: "ltr" },
  { label: "Right to left", value: "rtl" },
];
