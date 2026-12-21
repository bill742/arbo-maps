import { describe, expect, it } from "vitest";

import { AMOUNT_EXAMPLES } from "@/lib/csv-format";

import { readAmount } from "./amount";

describe("readAmount", () => {
  it.each(AMOUNT_EXAMPLES)(
    "reads every documented format: $meaning",
    ({ value, written }) => {
      expect(readAmount(written)).toEqual(
        value === null ? { kind: "blank" } : { kind: "amount", value }
      );
    }
  );

  it.each([
    ["  1200  ", 1200],
    ["€1 200,50".replace(",", "."), 1200.5],
    ["-$1,200", -1200],
    ["$-1,200", -1200],
    ["($1,200.25)", -1200.25],
    ["1\u00a0200", 1200],
    [".5", 0.5],
    ["0", 0],
    ["(0)", 0],
  ])("reads %j as %d", (cell, value) => {
    expect(readAmount(cell)).toEqual({ kind: "amount", value });
  });

  it.each(["   ", "\t"])("treats whitespace %j as blank", (cell) => {
    expect(readAmount(cell)).toEqual({ kind: "blank" });
  });

  it.each([
    "about 5600000",
    "1.596e7.2",
    "1e6",
    "1.200,50",
    "12.",
    "--5",
    "-(5)",
    "N/A",
    "$",
    "()",
    "1-2",
    "1,2,3",
    "12,34",
    "1 2",
    "1,200.5.5",
  ])("rejects %j", (cell) => {
    expect(readAmount(cell)).toEqual({ kind: "invalid" });
  });
});
