import Link from "next/link";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ValidationIssue } from "@/types/budget";

interface IssueListProps {
  issues: ValidationIssue[];
  /** Issues past the cap, not in `issues`. */
  omitted: number;
}

const SEVERITY_STYLES: Record<ValidationIssue["severity"], string> = {
  error: "bg-destructive text-destructive-foreground",
  warning: "bg-muted text-foreground border-border border",
};

/**
 * Pairs each issue with a key made from its content, since issues have no id.
 * Exact repeats, such as three columns with one name, are numbered.
 */
const withKeys = (issues: ValidationIssue[]) => {
  const seen = new Map<string, number>();
  return issues.map((issue) => {
    const content = JSON.stringify([issue.row, issue.column, issue.message]);
    const repeat = seen.get(content) ?? 0;
    seen.set(content, repeat + 1);
    return { issue, key: `${content}#${repeat}` };
  });
};

/**
 * Every problem found, with the row, column and cell it points to.
 * @param issues - The issues to list, in report order
 * @param omitted - How many more there are past the cap
 * @returns A table of issues and a link to the format guide
 */
const IssueList = ({ issues, omitted }: IssueListProps) => (
  <div className="space-y-3">
    <div
      aria-label="Problems found"
      className="border-border focus-visible:ring-ring/50 relative overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px]"
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-sm">
        <caption className="sr-only">
          Problems found in the file, by row
        </caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col">Row</TableHead>
            <TableHead scope="col">Column</TableHead>
            <TableHead scope="col">Value</TableHead>
            <TableHead scope="col">Problem</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {withKeys(issues).map(({ issue, key }) => (
            <TableRow key={key}>
              <TableCell className="tabular-nums">{issue.row ?? "—"}</TableCell>
              <TableCell>{issue.column ?? "—"}</TableCell>
              <TableCell
                className="max-w-40 truncate font-mono text-xs"
                title={issue.value}
              >
                {issue.value || "—"}
              </TableCell>
              <TableCell className="min-w-72 whitespace-normal">
                <span
                  className={cn(
                    "me-2 inline-block rounded px-1.5 py-0.5 text-xs font-medium",
                    SEVERITY_STYLES[issue.severity]
                  )}
                >
                  {issue.severity === "error" ? "Error" : "Warning"}
                </span>
                {issue.message}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
    {omitted > 0 && (
      <p className="text-muted-foreground text-sm">
        {omitted} more {omitted === 1 ? "problem isn't" : "problems aren't"}{" "}
        listed. Fix these first, then check the file again.
      </p>
    )}
    <p className="text-muted-foreground text-sm">
      The{" "}
      <Link className="text-primary underline" href="/docs/csv-format#rules">
        CSV format guide
      </Link>{" "}
      explains each rule.
    </p>
  </div>
);

IssueList.displayName = "IssueList";

export default IssueList;
