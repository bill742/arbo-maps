import type { Metadata } from "next";

import CsvFormatGuide from "@/components/csv-docs";

export const metadata: Metadata = {
  alternates: {
    canonical: "/docs/csv-format",
  },
  description:
    "How to lay out a budget CSV for Arbo Maps: levels, periods, amounts, the rules a file follows and how to fix errors, with sample files to download.",
  title: "CSV format",
};

/**
 * CSV format guide. A static server component: the rules it shows come from
 * `src/lib/csv-format.ts`, the same module the importer uses.
 * @returns The CSV format page
 */
const CsvFormat = () => (
  <div className="min-h-screen pt-16">
    <main className="mx-auto max-w-3xl px-6 py-24 md:py-32" id="main">
      <CsvFormatGuide />
    </main>
  </div>
);

CsvFormat.displayName = "CsvFormat";

export default CsvFormat;
