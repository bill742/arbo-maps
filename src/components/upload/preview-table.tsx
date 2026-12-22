"use client";

import { useMemo } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DetectedColumn } from "@/lib/csv/detect-columns";
import { choiceOf, ROLE_OPTIONS, type RoleChoice } from "@/lib/csv/mapping";
import type { CsvRow, ParsedCsv } from "@/lib/csv/parse";
import { columnLabel } from "@/lib/csv/validate";
import { cn } from "@/lib/utils";
import type { DisplayDirection, ValidationIssue } from "@/types/budget";

/** Rows shown from the top of the file, plus the same number with problems. */
const PREVIEW_ROWS = 8;

interface PreviewTableProps {
  columns: DetectedColumn[];
  direction: DisplayDirection;
  issues: ValidationIssue[];
  onRoleChange: (_index: number, _choice: RoleChoice) => void;
  parsed: ParsedCsv;
}

const cellKey = (row: number, column: string) => `${row}\u0000${column}`;

/** The first rows, then rows further down that have a problem, in file order. */
const pickRows = (rows: CsvRow[], issues: ValidationIssue[]) => {
  const shown = new Set(rows.slice(0, PREVIEW_ROWS).map((row) => row.row));
  const withIssues = new Set(
    issues.flatMap((issue) => (issue.row === undefined ? [] : [issue.row]))
  );
  let extra = 0;
  for (const row of rows) {
    if (extra >= PREVIEW_ROWS) break;
    if (withIssues.has(row.row) && !shown.has(row.row)) {
      shown.add(row.row);
      extra += 1;
    }
  }
  return rows.filter((row) => shown.has(row.row));
};

/**
 * A preview of the file with a role menu above each column. Cells with a
 * problem are highlighted. File content is shown as text only.
 * @param columns - The column roles
 * @param direction - The dataset's display direction, applied to the table
 * @param issues - The validation issues, to highlight cells
 * @param onRoleChange - Called when the user picks a role for a column
 * @param parsed - The parsed file
 * @returns The preview table
 */
const PreviewTable = ({
  columns,
  direction,
  issues,
  onRoleChange,
  parsed,
}: PreviewTableProps) => {
  const rows = useMemo(() => pickRows(parsed.rows, issues), [parsed, issues]);
  const badCells = useMemo(
    () =>
      new Set(
        issues.flatMap((issue) =>
          issue.row !== undefined && issue.column
            ? [cellKey(issue.row, issue.column)]
            : []
        )
      ),
    [issues]
  );

  return (
    <div
      aria-label="File preview"
      className="border-border focus-visible:ring-ring/50 relative overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px]"
      dir={direction}
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-sm">
        <caption className="sr-only">
          The first rows of the file and any rows with problems. Choose each
          column&apos;s role from the menu above it.
        </caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-muted-foreground w-12" scope="col">
              Row
            </TableHead>
            {columns.map((column) => (
              <TableHead
                className="h-auto py-2 align-top"
                key={column.index}
                scope="col"
              >
                <Select
                  onValueChange={(value) =>
                    onRoleChange(column.index, value as RoleChoice)
                  }
                  value={choiceOf(column)}
                >
                  <SelectTrigger
                    aria-label={`Role of ${columnLabel(column)}`}
                    className="min-w-36"
                    size="sm"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-foreground mt-2 block font-semibold">
                  {columnLabel(column)}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.row}>
              <TableCell className="text-muted-foreground tabular-nums">
                {row.row}
              </TableCell>
              {columns.map((column) => {
                const bad = badCells.has(cellKey(row.row, columnLabel(column)));
                const value = row.cells[column.index] ?? "";
                return (
                  <TableCell
                    className={cn(
                      "max-w-56 truncate",
                      column.role === "ignored" && "text-muted-foreground",
                      bad &&
                        "bg-destructive/15 text-foreground outline-destructive font-medium outline-2 -outline-offset-2"
                    )}
                    key={column.index}
                    title={value}
                  >
                    {value}
                    {bad && <span className="sr-only"> (has a problem)</span>}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  );
};

PreviewTable.displayName = "PreviewTable";

export default PreviewTable;
