import { describe, expect, it } from "vitest";

import { oldestFirst, previousPeriod } from "./periods";

describe("oldestFirst", () => {
  it("reverses files that list the newest year first", () => {
    expect(oldestFirst(["FY2026", "FY2025", "FY2024"])).toEqual([
      "FY2024",
      "FY2025",
      "FY2026",
    ]);
    expect(oldestFirst(["Q1 2026", "Q4 2025", "Q3 2025"])[0]).toBe("Q3 2025");
  });

  it("keeps the file's order otherwise", () => {
    for (const periods of [
      ["2024-25", "2025-26"],
      ["Q1 2026", "Q2 2026"],
      ["Year 3", "Year 2"],
      ["FY2026", "Notes", "FY2025"],
      ["2026", "2024", "2025"],
      ["Amount"],
      [],
    ]) {
      expect(oldestFirst(periods)).toEqual(periods);
    }
  });
});

describe("previousPeriod", () => {
  it("finds the period before, whichever way the file lists them", () => {
    expect(previousPeriod(["FY2025", "FY2026"], "FY2026")).toBe("FY2025");
    expect(previousPeriod(["FY2026", "FY2025"], "FY2026")).toBe("FY2025");
  });

  it("has none before the oldest, or without a period", () => {
    expect(previousPeriod(["FY2025", "FY2026"], "FY2025")).toBeUndefined();
    expect(previousPeriod([], undefined)).toBeUndefined();
  });
});
