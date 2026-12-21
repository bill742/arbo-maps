import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { MAX_FILE_BYTES } from "@/lib/csv-format";
import { SAMPLE_FILES } from "@/lib/sample-files";

import { detectColumns, type DetectedColumn } from "./detect-columns";
import { parseCsvText } from "./parse";
import { checkFileSize, MAX_ISSUES, validateCsv } from "./validate";

const validateText = (
  text: string,
  remap?: (_columns: DetectedColumn[]) => DetectedColumn[]
) => {
  const parsed = parseCsvText(text);
  const columns = detectColumns(parsed);
  return validateCsv(parsed, remap ? remap(columns) : columns);
};

const readSample = (file: string) =>
  readFileSync(new URL(`../../../public/samples/${file}`, import.meta.url), {
    encoding: "utf-8",
  });

/** Where each issue points, for compact comparisons. */
const locate = (result: ReturnType<typeof validateCsv>) =>
  result.issues.map(({ column, row, severity, value }) => ({
    column,
    row,
    severity,
    value,
  }));

describe("validateCsv on the samples", () => {
  it.each(
    SAMPLE_FILES.filter((sample) => !sample.file.includes("broken")).map(
      (sample) => sample.file
    )
  )("finds no issues in %s", (file) => {
    expect(validateText(readSample(file)).issues).toEqual([]);
  });

  it("reports each mistake in the broken budget on its row and column", () => {
    const result = validateText(readSample("broken-budget.csv"));
    expect(locate(result)).toEqual([
      { column: "Department", row: 3, severity: "error", value: undefined },
      { column: "FY2025", row: 4, severity: "error", value: "about 5600000" },
      { column: "Type", row: 5, severity: "error", value: "spending" },
      { column: "Program", row: 6, severity: "error", value: undefined },
      { column: "Fund", row: 7, severity: "error", value: undefined },
      { column: "FY2026", row: 8, severity: "error", value: "1.596e7.2" },
    ]);
    expect(result.errorCount).toBe(6);
    expect(result.issues[3].message).toContain("row 2");
  });

  it("suggests a fix in every message", () => {
    const result = validateText(readSample("broken-budget.csv"));
    for (const issue of result.issues) {
      expect(issue.message.split(". ").length).toBeGreaterThan(1);
    }
  });
});

describe("validateCsv file checks", () => {
  it("reports an empty file", () => {
    const result = validateText("");
    expect(result.errorCount).toBe(1);
    expect(result.issues[0].message).toMatch(/empty/);
  });

  it("reports a header with no rows", () => {
    expect(locate(validateText("Fund,FY2026\n"))).toContainEqual(
      expect.objectContaining({ row: 1, severity: "error" })
    );
  });

  it("reports missing levels and periods", () => {
    const messages = validateText("A,B\nx,y\n", (columns) =>
      columns.map((column) => ({ ...column, role: "ignored" }))
    ).issues.map((issue) => issue.message);
    expect(messages.some((message) => /levels/.test(message))).toBe(true);
    expect(messages.some((message) => /periods/.test(message))).toBe(true);
  });

  it("reports more than 6 levels", () => {
    const header = "A,B,C,D,E,F,G,FY2026";
    const result = validateText(`${header}\na,b,c,d,e,f,g,1\n`);
    expect(result.issues.map((issue) => issue.message).join()).toMatch(
      /7 level columns/
    );
  });

  it("reports an unnamed column with data, and a repeated name", () => {
    expect(locate(validateText("Fund,,FY2026,fy2026\nRoads,x,1,2\n"))).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ column: "Column B", row: 1 }),
        expect.objectContaining({ column: "fy2026", row: 1 }),
      ])
    );
  });

  it("warns about ignored columns without blocking the import", () => {
    const result = validateText("Fund,FY2026,\nRoads,1,\n");
    expect(result.errorCount).toBe(0);
    expect(locate(result)).toEqual([
      {
        column: "Column C",
        row: undefined,
        severity: "warning",
        value: undefined,
      },
    ]);
  });

  it("includes read problems from parsing", () => {
    expect(validateText('Fund,FY2026\n"Roads,1\n').errorCount).toBeGreaterThan(
      0
    );
  });
});

describe("validateCsv row checks", () => {
  it("accepts a row that stops early", () => {
    expect(
      validateText("Fund,Dept,FY2026\nParks,,1\nRoads,Paving,2\n").issues
    ).toEqual([]);
  });

  it("reports a blank Type", () => {
    expect(locate(validateText("Type,Fund,FY2026\n,Roads,1\n"))).toEqual([
      { column: "Type", row: 2, severity: "error", value: "" },
    ]);
  });

  it("accepts Type in any case", () => {
    expect(validateText("Type,Fund,FY2026\nRevenue,Taxes,1\n").issues).toEqual(
      []
    );
  });

  it("treats the same names in different types as different items", () => {
    const text = "Type,Fund,FY2026\nexpense,Parks,1\nrevenue,Parks,2\n";
    expect(validateText(text).issues).toEqual([]);
  });

  it("matches duplicates without regard to case", () => {
    expect(
      locate(validateText("Fund,FY2026\nParks,1\nPARKS,2\n"))
    ).toContainEqual(expect.objectContaining({ column: "Fund", row: 3 }));
  });
});

describe("validateCsv subtotals", () => {
  const SUBTOTAL_FILE = [
    "Fund,Dept,FY2025,FY2026",
    "Parks,,30,99",
    "Parks,Trails,10,20",
    "Parks,Pools,20,",
  ].join("\n");

  it("warns when a subtotal doesn't match the rows below it", () => {
    const result = validateText(SUBTOTAL_FILE);
    expect(result.errorCount).toBe(0);
    expect(locate(result)).toEqual([
      { column: "FY2026", row: 2, severity: "warning", value: "99" },
    ]);
    expect(result.issues[0].message).toContain("add up to 20");
  });

  it("checks nested subtotals against line items", () => {
    const text = [
      "Fund,Dept,Program,FY2026",
      "Parks,,,30",
      "Parks,Trails,,10",
      "Parks,Trails,North,10",
      "Parks,Pools,Indoor,20",
    ].join("\n");
    expect(validateText(text).issues).toEqual([]);
  });

  it("doesn't check a subtotal when a row below it can't be read", () => {
    const text =
      "Fund,Dept,FY2026\nParks,,30\nParks,Trails,x\nParks,Pools,20\n";
    expect(locate(validateText(text))).toEqual([
      { column: "FY2026", row: 3, severity: "error", value: "x" },
    ]);
  });
});

describe("validateCsv cap", () => {
  it(`returns at most ${MAX_ISSUES} issues and counts the rest`, () => {
    const rows = Array.from({ length: 250 }, (_, index) => `Item ${index},x`);
    // Mostly text, so detection would call FY2026 a level; map it as the user would.
    const result = validateText(
      ["Fund,FY2026", ...rows].join("\n"),
      (columns) =>
        columns.map((column) =>
          column.name === "FY2026"
            ? { ...column, level: undefined, role: "period" }
            : column
        )
    );
    expect(result.issues).toHaveLength(MAX_ISSUES);
    expect(result.omitted).toBe(50);
    expect(result.errorCount).toBe(250);
  });
});

describe("checkFileSize", () => {
  it("accepts a file at the limit", () => {
    expect(checkFileSize(MAX_FILE_BYTES)).toBeNull();
  });

  it("rejects a larger file and names both sizes", () => {
    expect(checkFileSize(MAX_FILE_BYTES + 1024 * 1024)?.message).toMatch(
      /6 MB.*5 MB/
    );
  });
});
