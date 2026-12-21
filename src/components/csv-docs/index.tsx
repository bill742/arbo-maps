import Link from "next/link";

import {
  BUDGET_TYPES,
  CURRENCY_SYMBOLS,
  MAX_LEVELS,
  RESERVED_COLUMNS,
} from "@/lib/csv-format";

import AmountFormats from "./amount-formats";
import DocSection from "./doc-section";
import ExampleTable from "./example-table";
import ExampleTree from "./example-tree";
import RulesList from "./rules-list";
import SampleList from "./sample-list";

const RESERVED_MEANINGS: Record<keyof typeof RESERVED_COLUMNS, string> = {
  code: "An account or line-item code, shown next to the name.",
  description: "A longer explanation of the line item.",
  notes: "Anything else worth knowing, such as a source or a caveat.",
  type: `Either ${BUDGET_TYPES.join(" or ")}. Expenses and revenue each get their own chart. Leave the column out for data that isn't a budget.`,
};

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="bg-muted text-foreground rounded px-1 py-0.5 font-mono text-sm">
    {children}
  </code>
);

Code.displayName = "Code";

/**
 * Sections on what a file looks like and how it is read.
 * @returns The layout, tree and optional column sections
 */
const LayoutSections = () => (
  <>
    <DocSection id="layout" title="Lay out your file">
      <p>
        Each row is one line item. Text columns on the left are the levels you
        drill into, broadest first, up to {MAX_LEVELS}. Number columns on the
        right are periods: years, quarters, or anything else you want to
        compare. Name the columns whatever suits your data.
      </p>
      <ExampleTable />
      <p>
        A row can stop early when it has no lower level, like{" "}
        <Code>Property Tax</Code> above.
      </p>
    </DocSection>
    <DocSection id="tree" title="How rows become a chart">
      <p>
        Rows that share names are grouped. List only the line items: every total
        above them is added up for you, so you can&apos;t get the arithmetic
        wrong.
      </p>
      <ExampleTree />
    </DocSection>
    <DocSection id="optional-columns" title="Optional columns">
      <p>
        These column names have a fixed meaning, in any mix of capitals.
        They&apos;re never treated as levels or periods.
      </p>
      <dl className="space-y-3">
        {Object.entries(RESERVED_COLUMNS).map(([key, name]) => (
          <div key={key}>
            <dt className="text-foreground font-semibold">{name}</dt>
            <dd>{RESERVED_MEANINGS[key as keyof typeof RESERVED_COLUMNS]}</dd>
          </div>
        ))}
      </dl>
    </DocSection>
  </>
);

LayoutSections.displayName = "LayoutSections";

/**
 * The CSV format guide: layout, amounts, rules, samples and file details.
 * @returns The guide's content
 */
const CsvFormatGuide = () => (
  <div className="space-y-16">
    <div className="space-y-4">
      <h1 className="text-foreground text-3xl font-bold md:text-4xl">
        CSV format
      </h1>
      <p className="text-muted-foreground text-lg leading-relaxed">
        Export your budget from any spreadsheet as a CSV. If something
        doesn&apos;t fit these rules, the import tells you the row and column to
        fix.
      </p>
    </div>
    <LayoutSections />
    <DocSection id="amounts" title="Write amounts">
      <p>
        Use a period for decimals. Leave a cell blank when there&apos;s no data
        for that period; it&apos;s shown as a gap, not as 0.
      </p>
      <AmountFormats />
    </DocSection>
    <DocSection id="rules" title="Rules and how to fix them">
      <RulesList />
    </DocSection>
    <DocSection id="samples" title="Sample files">
      <p>Download a sample to see a working file, or start from one.</p>
      <SampleList />
    </DocSection>
    <DocSection id="details" title="File details">
      <ul className="list-disc space-y-2 ps-6">
        <li>Save as UTF-8, with or without a byte order mark.</li>
        <li>Separate columns with commas, semicolons or tabs.</li>
        <li>
          Currency symbols ({CURRENCY_SYMBOLS.join(" ")}) are removed. Amounts
          are used as written, with no conversion.
        </li>
      </ul>
      <p>
        Ready?{" "}
        <Link
          className="text-primary underline underline-offset-4"
          href="/explore"
        >
          Upload your CSV
        </Link>
        .
      </p>
    </DocSection>
  </div>
);

CsvFormatGuide.displayName = "CsvFormatGuide";

export default CsvFormatGuide;
