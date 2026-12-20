import type { Metadata } from "next";

import PlaceholderPage from "@/components/placeholder-page";

export const metadata: Metadata = {
  alternates: {
    canonical: "/docs/csv-format",
  },
  description: "How to format a budget CSV for Arbo Maps, with sample files.",
  // Kept out of search results until the guide is written (phase 2).
  robots: { follow: true, index: false },
  title: "CSV format",
};

/**
 * CSV format guide. Placeholder until the format is documented.
 * @returns The CSV format page
 */
const CsvFormat = () => {
  return (
    <PlaceholderPage title="CSV format">
      <p>
        This guide will explain how to lay out your budget CSV, how rows become
        levels, and how to fix common errors, with sample files to download.
      </p>
    </PlaceholderPage>
  );
};

CsvFormat.displayName = "CsvFormat";

export default CsvFormat;
