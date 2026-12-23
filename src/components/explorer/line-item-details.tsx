import type { BudgetNode } from "@/types/budget";

/**
 * What the file says about a line item: its code, description and notes, and
 * the row it came from. Fields the file leaves blank are left out.
 * @param node - The line item
 * @returns A list of labelled details
 */
const LineItemDetails = ({ node }: { node: BudgetNode }) => {
  const details = [
    { label: "Code", text: node.code },
    { label: "Description", text: node.description },
    { label: "Notes", text: node.notes },
    { label: "Row in your file", text: node.source?.row.toString() },
  ].filter(({ text }) => text);

  return (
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
  );
};

LineItemDetails.displayName = "LineItemDetails";

export default LineItemDetails;
