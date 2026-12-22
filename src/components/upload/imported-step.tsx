"use client";

import { Download } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/csv/build-tree";
import { summarizeDataset } from "@/lib/csv/mapping";
import type { BudgetDataset } from "@/types/budget";

interface ImportedStepProps {
  dataset: BudgetDataset;
  onStartOver: () => void;
}

const NUMBER_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

/** Saves the dataset as a JSON file, built in the browser. */
const downloadJson = (dataset: BudgetDataset) => {
  const blob = new Blob([JSON.stringify(dataset, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slugify(dataset.meta.title)}.json`;
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * The last step for now: a summary of the imported dataset. The explorer's
 * table and chart replace it in phase 4.
 * @param dataset - The imported dataset
 * @param onStartOver - Called to upload another file
 * @returns Totals, the line item count and the actions
 */
const ImportedStep = ({ dataset, onStartOver }: ImportedStepProps) => {
  const summary = useMemo(() => summarizeDataset(dataset), [dataset]);
  const { levelNames, periods, title } = dataset.meta;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-foreground text-2xl font-semibold" dir="auto">
            {title}
          </h2>
          <p className="text-muted-foreground text-sm">
            {levelNames.length} levels · {periods.length} periods
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => downloadJson(dataset)} variant="outline">
            <Download aria-hidden />
            Download JSON
          </Button>
          <Button onClick={onStartOver} variant="outline">
            Upload another file
          </Button>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summary.trees.map((tree) => (
          <div
            className="bg-card border-border rounded-lg border p-4"
            key={tree.key}
          >
            <dt className="text-muted-foreground text-sm">
              {tree.name}
              {tree.period ? `, ${tree.period}` : ""}
            </dt>
            <dd className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
              {tree.total === undefined
                ? "No data"
                : NUMBER_FORMAT.format(tree.total)}
            </dd>
          </div>
        ))}
        <div className="bg-card border-border rounded-lg border p-4">
          <dt className="text-muted-foreground text-sm">Line items</dt>
          <dd className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
            {NUMBER_FORMAT.format(summary.lineItems)}
          </dd>
        </div>
      </dl>

      <p className="text-muted-foreground text-sm">
        The drill-down table and chart for this dataset are coming next. It
        stays in this browser tab until you close it.
      </p>
    </div>
  );
};

ImportedStep.displayName = "ImportedStep";

export default ImportedStep;
