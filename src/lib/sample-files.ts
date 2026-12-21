/**
 * Sample CSVs in `public/samples/`, listed on the CSV format guide. All names
 * and figures are fictional.
 */
export const SAMPLE_FILES: readonly {
  description: string;
  file: string;
  title: string;
}[] = [
  {
    description:
      "A small town's expenses and revenue over 3 fiscal years, with 3 levels and a Description column.",
    file: "town-budget.csv",
    title: "Town budget",
  },
  {
    description:
      "A national budget with 5 levels, account codes in a Code column, and rows that stop at different depths.",
    file: "national-budget.csv",
    title: "National budget",
  },
  {
    description:
      "A 3-year research grant with no Type column, notes, and amounts written with $ and commas.",
    file: "research-grant.csv",
    title: "Research grant",
  },
  {
    description:
      "A town budget with Arabic column and level names, for viewing right to left.",
    file: "rtl-town-budget-arabic.csv",
    title: "Town budget in Arabic",
  },
  {
    description:
      "A file with a mistake on every row, to see how errors are reported.",
    file: "broken-budget.csv",
    title: "Broken budget",
  },
];
