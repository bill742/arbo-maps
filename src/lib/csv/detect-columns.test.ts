import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { detectColumns } from "./detect-columns";
import { parseCsvText } from "./parse";

const detectText = (text: string) => detectColumns(parseCsvText(text));

const detectSample = (file: string) =>
  detectText(
    readFileSync(new URL(`../../../public/samples/${file}`, import.meta.url), {
      encoding: "utf-8",
    })
  );

/** A compact summary: "L1 Fund", "P FY2026", "R:type Type", "- Extra". */
const summarize = (text: ReturnType<typeof detectColumns>) =>
  text.map((column) => {
    if (column.role === "level") return `L${column.level} ${column.name}`;
    if (column.role === "period") return `P ${column.name}`;
    if (column.role === "reserved")
      return `R:${column.reserved} ${column.name}`;
    return `- ${column.name}`;
  });

describe("detectColumns on the samples", () => {
  it("reads the town budget", () => {
    expect(summarize(detectSample("town-budget.csv"))).toEqual([
      "R:type Type",
      "L1 Fund",
      "L2 Department",
      "L3 Program",
      "R:description Description",
      "P FY2024",
      "P FY2025",
      "P FY2026",
    ]);
  });

  it("reads the national budget's 5 levels and codes", () => {
    expect(summarize(detectSample("national-budget.csv"))).toEqual([
      "R:type Type",
      "R:code Code",
      "L1 Ministry",
      "L2 Department",
      "L3 Program",
      "L4 Subprogram",
      "L5 Activity",
      "P 2024-25",
      "P 2025-26",
    ]);
  });

  it("reads the research grant's $ amounts as periods", () => {
    expect(summarize(detectSample("research-grant.csv"))).toEqual([
      "L1 Category",
      "L2 Item",
      "R:notes Notes",
      "P Year 1",
      "P Year 2",
      "P Year 3",
    ]);
  });

  it("reads the Arabic budget's headers", () => {
    expect(summarize(detectSample("rtl-town-budget-arabic.csv"))).toEqual([
      "R:type Type",
      "L1 الصندوق",
      "L2 الإدارة",
      "L3 البرنامج",
      "P 2024",
      "P 2025",
      "P 2026",
    ]);
  });

  it("keeps the broken budget's periods despite one bad cell in each", () => {
    expect(summarize(detectSample("broken-budget.csv"))).toEqual([
      "R:type Type",
      "L1 Fund",
      "L2 Department",
      "L3 Program",
      "P FY2025",
      "P FY2026",
    ]);
  });
});

describe("detectColumns rules", () => {
  it("matches reserved names in any case, with spaces", () => {
    expect(summarize(detectText(" NOTES ,Fund,FY2026\nx,Roads,1\n"))).toEqual([
      "R:notes NOTES",
      "L1 Fund",
      "P FY2026",
    ]);
  });

  it("ignores empty columns, named or not", () => {
    expect(
      summarize(detectText("Fund,Spare,FY2026,\nRoads,,1,\nParks,,2,\n"))
    ).toEqual(["L1 Fund", "- Spare", "P FY2026", "- "]);
  });

  it("ignores text columns after the periods", () => {
    expect(
      summarize(detectText("Fund,FY2026,Comment\nRoads,1,ok\nParks,2,ok\n"))
    ).toEqual(["L1 Fund", "P FY2026", "- Comment"]);
  });

  it("treats a mostly-text column as a level", () => {
    expect(
      summarize(detectText("Fund,FY2026\nRoads,n/a\nParks,n/a\nPools,3\n"))
    ).toEqual(["L1 Fund", "L2 FY2026"]);
  });

  it("returns nothing without a header", () => {
    expect(detectText("")).toEqual([]);
  });
});
