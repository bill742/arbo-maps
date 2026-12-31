import type { BudgetChange } from "@/lib/budget-rows";
import {
  formatAmount,
  formatChange,
  formatChangeRatio,
  formatShare,
} from "@/lib/format-amount";

/** Stands in for a value that can't be worked out. */
const NotAvailable = () => (
  <span className="text-muted-foreground">
    <span aria-hidden="true">–</span>
    <span className="sr-only">Not available</span>
  </span>
);

NotAvailable.displayName = "NotAvailable";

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
      {formatAmount(value)}
    </span>
  );

Amount.displayName = "Amount";

/**
 * A row's share of its parent's total, such as "12.5%".
 * @param value - The share as a fraction, or undefined when there is none
 * @returns The percentage, or a dash
 */
export const Share = ({ value }: { value?: number }) =>
  value === undefined ? (
    <NotAvailable />
  ) : (
    <span className="tabular-nums" dir="ltr">
      {formatShare(value)}
    </span>
  );

Share.displayName = "Share";

/**
 * The difference from the period before, such as "+50,000 (+4.0%)".
 * @param value - The change, or undefined when either period has no data
 * @returns The amount and, when it means something, the percentage; or a dash
 */
export const Change = ({ value }: { value?: BudgetChange }) =>
  value === undefined ? (
    <NotAvailable />
  ) : (
    <span className="tabular-nums" dir="ltr">
      {formatChange(value.amount)}
      {value.ratio !== undefined && (
        <span className="text-muted-foreground">
          {` (${formatChangeRatio(value.ratio)})`}
        </span>
      )}
    </span>
  );

Change.displayName = "Change";

export default Amount;
