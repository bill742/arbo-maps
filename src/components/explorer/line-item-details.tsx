import type { BudgetNode } from "@/types/budget";

import TrendChart, { type TrendSettings } from "./trend-chart";

interface LineItemDetailsProps {
  node: BudgetNode;
  trend: TrendSettings;
}

/**
 * What the file says about a line item: its code, description and notes, and
 * the row it came from. Fields the file leaves blank are left out. Below them
 * are its amounts across every period.
 * @param node - The line item
 * @param trend - Settings for its trend chart
 * @returns A list of labelled details, and the trend chart
 */
const LineItemDetails = ({ node, trend }: LineItemDetailsProps) => {
  const details = [
    { label: "Code", text: node.code },
    { label: "Description", text: node.description },
    { label: "Notes", text: node.notes },
    { label: "Row in your file", text: node.source?.row.toString() },
  ].filter(({ text }) => text);

  return (
    <div className="space-y-4">
      <dl className="grid gap-x-10 gap-y-3 text-sm sm:flex sm:flex-wrap">
        {details.map(({ label, text }) => (
          <div className="max-w-prose" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words whitespace-pre-line">
              <span dir="auto">{text}</span>
            </dd>
          </div>
        ))}
      </dl>
      <TrendChart node={node} settings={trend} />
    </div>
  );
};

LineItemDetails.displayName = "LineItemDetails";

export default LineItemDetails;
