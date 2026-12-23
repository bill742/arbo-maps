"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/csv/build-tree";
import type { BudgetDataset } from "@/types/budget";

interface ExplorerHeaderProps {
  dataset: BudgetDataset;
  onStartOver: () => void;
}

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

const count = (total: number, noun: string) =>
  `${total} ${noun}${total === 1 ? "" : "s"}`;

/**
 * The dataset's title and size, with the actions for the whole dataset.
 * @returns The explorer's heading row
 */
const ExplorerHeader = ({ dataset, onStartOver }: ExplorerHeaderProps) => {
  const { levelNames, periods, title } = dataset.meta;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-foreground text-2xl font-semibold" dir="auto">
          {title}
        </h2>
        <p className="text-muted-foreground text-sm">
          {count(levelNames.length, "level")} ·{" "}
          {count(periods.length, "period")}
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
  );
};

ExplorerHeader.displayName = "ExplorerHeader";

export default ExplorerHeader;
