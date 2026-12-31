const AMOUNT_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});
const COMPACT_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  notation: "compact",
});
const SHARE_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: "percent",
});
const CHANGE_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const CHANGE_RATIO_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  signDisplay: "exceptZero",
  style: "percent",
});
/** The smallest share that doesn't round down to 0.0%. */
const MIN_SHARE = 0.0005;

/** An amount in full, such as "1,300,000". */
export const formatAmount = (value: number) => AMOUNT_FORMAT.format(value);

/** A short amount for charts, such as "1.3M". */
export const formatCompact = (value: number) => COMPACT_FORMAT.format(value);

/** A fraction as a percentage, such as "12.5%". */
export const formatShare = (value: number) =>
  value > 0 && value < MIN_SHARE ? "<0.1%" : SHARE_FORMAT.format(value);

/** A difference with its sign, such as "+50,000". */
export const formatChange = (value: number) => CHANGE_FORMAT.format(value);

/** A difference as a percentage with its sign, such as "+4.0%". */
export const formatChangeRatio = (value: number) =>
  CHANGE_RATIO_FORMAT.format(value);
