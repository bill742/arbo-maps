import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { buildDataset } from "./build-tree";
import { detectColumns } from "./detect-columns";
import {
  applyChoice,
  choiceOf,
  ROLE_OPTIONS,
  suggestDirection,
  summarizeDataset,
  titleFromFileName,
} from "./mapping";
import { parseCsvText } from "./parse";

const readSample = (file: string) =>
  readFileSync(new URL(`../../../public/samples/${file}`, import.meta.url), {
    encoding: "utf-8",
  });

const detect = (text: string) => {
  const parsed = parseCsvText(text);
  return { columns: detectColumns(parsed), parsed };
};

const choices = (columns: ReturnType<typeof detectColumns>) =>
  columns.map(choiceOf);

describe("ROLE_OPTIONS", () => {
  it("lists 6 levels, period, the 4 reserved columns and ignore", () => {
    expect(ROLE_OPTIONS.map((option) => option.value)).toEqual([
      "level-1",
      "level-2",
      "level-3",
      "level-4",
      "level-5",
      "level-6",
      "period",
      "reserved-code",
      "reserved-description",
      "reserved-notes",
      "reserved-type",
      "ignored",
    ]);
  });
});

describe("applyChoice", () => {
  const { columns } = detect(
    "Type,Fund,Dept,Program,FY2026\nexpense,A,B,C,1\n"
  );

  it("starts from the detected roles", () => {
    expect(choices(columns)).toEqual([
      "reserved-type",
      "level-1",
      "level-2",
      "level-3",
      "period",
    ]);
  });

  it("swaps level numbers when one is taken", () => {
    expect(choices(applyChoice(columns, 3, "level-1"))).toEqual([
      "reserved-type",
      "level-3",
      "level-2",
      "level-1",
      "period",
    ]);
  });

  it("swaps a reserved role with the column that had it", () => {
    expect(choices(applyChoice(columns, 1, "reserved-type"))).toEqual([
      "level-1",
      "reserved-type",
      "level-2",
      "level-3",
      "period",
    ]);
  });

  it("renumbers levels when one is removed", () => {
    expect(choices(applyChoice(columns, 2, "ignored"))).toEqual([
      "reserved-type",
      "level-1",
      "ignored",
      "level-2",
      "period",
    ]);
  });

  it("lets several columns be periods", () => {
    const result = applyChoice(columns, 3, "period");
    expect(
      choices(result).filter((choice) => choice === "period")
    ).toHaveLength(2);
  });

  it("leaves the input unchanged", () => {
    applyChoice(columns, 3, "level-1");
    expect(choiceOf(columns[3])).toBe("level-3");
  });
});

describe("suggestDirection", () => {
  it("suggests right to left for the Arabic sample", () => {
    const { columns, parsed } = detect(
      readSample("rtl-town-budget-arabic.csv")
    );
    expect(suggestDirection(parsed, columns)).toBe("rtl");
  });

  it("suggests left to right for the town budget", () => {
    const { columns, parsed } = detect(readSample("town-budget.csv"));
    expect(suggestDirection(parsed, columns)).toBe("ltr");
  });

  it("suggests left to right when there are no names", () => {
    const { columns, parsed } = detect("FY2026\n1\n");
    expect(suggestDirection(parsed, columns)).toBe("ltr");
  });
});

describe("titleFromFileName", () => {
  it.each([
    ["town-budget.csv", "Town budget"],
    ["FY2026_final.csv", "FY2026 final"],
    ["budget", "Budget"],
    [".csv", "Untitled dataset"],
  ])("turns %j into %j", (fileName, title) => {
    expect(titleFromFileName(fileName)).toBe(title);
  });
});

describe("summarizeDataset", () => {
  it("totals each tree for its latest period and counts line items", () => {
    const { columns, parsed } = detect(readSample("town-budget.csv"));
    const summary = summarizeDataset(
      buildDataset(parsed, columns, { title: "Town" })
    );
    expect(summary.lineItems).toBe(parsed.rows.length);
    expect(summary.trees.map(({ key, period }) => ({ key, period }))).toEqual([
      { key: "expense", period: "FY2026" },
      { key: "revenue", period: "FY2026" },
    ]);
    expect(summary.trees[1].total).toBe(22187000);
  });

  it("uses the latest period that has data", () => {
    const { columns, parsed } = detect("Fund,FY2025,FY2026\nA,5,\n");
    const summary = summarizeDataset(
      buildDataset(parsed, columns, { title: "x" })
    );
    expect(summary.trees[0]).toMatchObject({ period: "FY2025", total: 5 });
  });
});
