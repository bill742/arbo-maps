import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { SAMPLE_FILES } from "@/lib/sample-files";

import { parseCsvText } from "./parse";

const readSample = (file: string) =>
  readFileSync(new URL(`../../../public/samples/${file}`, import.meta.url), {
    encoding: "utf-8",
  });

describe("parseCsvText", () => {
  it.each([
    [",", "Fund,FY2026\nRoads,100\n"],
    [";", "Fund;FY2026\nRoads;100\n"],
    ["\t", "Fund\tFY2026\nRoads\t100\n"],
  ])("detects the %j delimiter", (delimiter, text) => {
    const parsed = parseCsvText(text);
    expect(parsed.delimiter).toBe(delimiter);
    expect(parsed.header?.cells).toEqual(["Fund", "FY2026"]);
    expect(parsed.rows).toEqual([{ cells: ["Roads", "100"], row: 2 }]);
  });

  it("keeps commas inside quoted cells", () => {
    const parsed = parseCsvText('Item,Year 1\nTravel,"$4,500"\n');
    expect(parsed.delimiter).toBe(",");
    expect(parsed.rows[0].cells).toEqual(["Travel", "$4,500"]);
  });

  it("strips a byte order mark from the first header", () => {
    const parsed = parseCsvText("\uFEFFType,Fund,FY2026\nexpense,Roads,1\n");
    expect(parsed.header?.cells[0]).toBe("Type");
  });

  it("handles Windows line endings and trims cells", () => {
    const parsed = parseCsvText("Fund , FY2026\r\n Roads ,100 \r\n");
    expect(parsed.header?.cells).toEqual(["Fund", "FY2026"]);
    expect(parsed.rows[0].cells).toEqual(["Roads", "100"]);
  });

  it("numbers rows the way a spreadsheet does, skipping empty rows", () => {
    const text = "\n,,\nFund,FY2026\nRoads,1\n\n,\nParks,2\n";
    const parsed = parseCsvText(text);
    expect(parsed.header).toEqual({ cells: ["Fund", "FY2026"], row: 3 });
    expect(parsed.rows.map((row) => row.row)).toEqual([4, 7]);
  });

  it("counts a quoted line break as one spreadsheet row", () => {
    const text = 'Fund,Notes,FY2026\nRoads,"Line one\nline two",1\nParks,,2\n';
    const parsed = parseCsvText(text);
    expect(parsed.rows.map((row) => row.row)).toEqual([2, 3]);
    expect(parsed.rows[0].cells[1]).toBe("Line one\nline two");
  });

  it("returns no header for an empty file", () => {
    for (const text of ["", "\n\n", ",,\n,,\n"]) {
      const parsed = parseCsvText(text);
      expect(parsed.header).toBeNull();
      expect(parsed.rows).toEqual([]);
    }
  });

  it("reports an unclosed quote with its row", () => {
    const parsed = parseCsvText('Fund,FY2026\nRoads,1\n"Parks,2\n');
    expect(parsed.issues).toEqual([
      expect.objectContaining({ row: 3, severity: "error" }),
    ]);
  });

  it.each(SAMPLE_FILES.map((sample) => sample.file))(
    "reads the %s sample without problems",
    (file) => {
      const text = readSample(file);
      const parsed = parseCsvText(text);
      const lines = text.trim().split("\n");

      expect(parsed.issues).toEqual([]);
      expect(parsed.header?.cells.join(",")).toBe(lines[0]);
      expect(parsed.rows).toHaveLength(lines.length - 1);
      for (const row of parsed.rows) {
        expect(row.cells).toHaveLength(parsed.header?.cells.length ?? 0);
      }
    }
  );
});
