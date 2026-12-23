const AMOUNT_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

/**
 * A formatted amount. It is always laid out left to right, or a minus sign
 * would move to the wrong side in a right-to-left table.
 * @param value - The amount, or undefined when the period has no data
 * @returns The amount, or "No data"
 */
const Amount = ({ value }: { value?: number }) =>
  value === undefined ? (
    <span className="text-muted-foreground font-normal">No data</span>
  ) : (
    <span className="tabular-nums" dir="ltr">
      {AMOUNT_FORMAT.format(value)}
    </span>
  );

Amount.displayName = "Amount";

export default Amount;
