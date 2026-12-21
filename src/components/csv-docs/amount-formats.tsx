import { AMOUNT_EXAMPLES } from "@/lib/csv-format";

import { formatAmount } from "./example-data";

/**
 * The accepted ways of writing an amount, and what each is read as.
 * @returns A table of examples
 */
const AmountFormats = () => (
  <div
    aria-label="Amount formats"
    className="border-border focus-visible:ring-ring/50 overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px]"
    role="region"
    tabIndex={0}
  >
    <table className="w-full text-sm">
      <caption className="sr-only">Accepted ways to write amounts</caption>
      <thead>
        <tr className="border-border text-foreground border-b">
          <th className="px-3 py-2 text-start font-semibold" scope="col">
            Written as
          </th>
          <th className="px-3 py-2 text-start font-semibold" scope="col">
            Read as
          </th>
          <th className="px-3 py-2 text-start font-semibold" scope="col">
            Use it for
          </th>
        </tr>
      </thead>
      <tbody>
        {AMOUNT_EXAMPLES.map((example) => (
          <tr
            className="border-border border-b last:border-0"
            key={example.meaning}
          >
            <td className="text-foreground px-3 py-2 font-mono whitespace-nowrap">
              {example.written || <em className="font-sans">(blank)</em>}
            </td>
            <td className="text-foreground px-3 py-2 font-mono whitespace-nowrap">
              {example.value === null ? (
                <em className="font-sans">No data</em>
              ) : (
                formatAmount(example.value)
              )}
            </td>
            <td className="px-3 py-2">{example.meaning}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

AmountFormats.displayName = "AmountFormats";

export default AmountFormats;
