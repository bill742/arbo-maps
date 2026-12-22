import { CircleAlert, CircleCheck } from "lucide-react";

import type { ValidationResult } from "@/lib/csv/validate";

import IssueList from "./issue-list";

interface ReviewStatusProps {
  rowCount: number;
  validation: ValidationResult;
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * Says whether the file is ready: a confirmation when there are no errors,
 * or the list of problems to fix. Warnings are listed either way.
 * @param rowCount - The number of data rows in the file
 * @param validation - The validation result
 * @returns A status panel
 */
const ReviewStatus = ({ rowCount, validation }: ReviewStatusProps) => {
  const { errorCount, issues, omitted, warningCount } = validation;
  const ready = errorCount === 0;

  return (
    <section
      aria-labelledby="review-status-heading"
      className={
        ready
          ? "border-primary/40 bg-accent rounded-lg border p-4"
          : "border-destructive/50 rounded-lg border p-4"
      }
    >
      <div aria-live="polite" className="flex items-start gap-3">
        {ready ? (
          <CircleCheck
            aria-hidden
            className="text-primary mt-0.5 size-5 shrink-0"
          />
        ) : (
          <CircleAlert
            aria-hidden
            className="text-destructive mt-0.5 size-5 shrink-0"
          />
        )}
        <div>
          <h2
            className="text-foreground font-semibold"
            id="review-status-heading"
          >
            {ready
              ? "Everything looks good"
              : `${plural(errorCount, "error")} to fix before importing`}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {ready
              ? `All ${plural(rowCount, "row")} checked with no errors${
                  warningCount > 0
                    ? `, and ${plural(warningCount, "warning")} you may want to look at`
                    : ""
                }. Import the file when the title, direction and columns are right.`
              : "Fix these in your spreadsheet and upload the file again, or change a column's role above if it was read wrongly."}
          </p>
        </div>
      </div>
      {issues.length > 0 && (
        <div className="mt-4">
          <IssueList issues={issues} omitted={omitted} />
        </div>
      )}
    </section>
  );
};

ReviewStatus.displayName = "ReviewStatus";

export default ReviewStatus;
