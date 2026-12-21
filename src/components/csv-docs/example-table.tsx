import { cn } from "@/lib/utils";

import { type ColumnRole, EXAMPLE_COLUMNS, EXAMPLE_ROWS } from "./example-data";

const ROLE_STYLES: Record<ColumnRole, string> = {
  level: "bg-primary/10 text-primary",
  period: "bg-accent text-accent-foreground",
  reserved: "bg-muted text-muted-foreground",
};

/**
 * The example CSV as a table, with each column labeled by its role.
 * @returns A scrollable, annotated table
 */
const ExampleTable = () => (
  <div
    aria-label="Example CSV"
    className="border-border focus-visible:ring-ring/50 overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px]"
    role="region"
    tabIndex={0}
  >
    <table className="w-full text-sm">
      <caption className="sr-only">
        Example CSV: a Type column, three level columns and three period columns
      </caption>
      <thead>
        <tr className="border-border border-b">
          {EXAMPLE_COLUMNS.map((column) => (
            <th
              className="px-3 py-2 text-start align-bottom font-semibold"
              key={column.name}
              scope="col"
            >
              <span
                className={cn(
                  "mb-1 block w-fit rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
                  ROLE_STYLES[column.role]
                )}
              >
                {column.label}
              </span>
              <span className="text-foreground">{column.name}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="text-foreground font-mono">
        {EXAMPLE_ROWS.map((row) => (
          <tr className="border-border border-b last:border-0" key={row.join()}>
            {row.map((cell, index) => (
              <td
                className={cn(
                  "px-3 py-2 whitespace-nowrap",
                  EXAMPLE_COLUMNS[index].role === "period" && "text-end"
                )}
                key={EXAMPLE_COLUMNS[index].name}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

ExampleTable.displayName = "ExampleTable";

export default ExampleTable;
