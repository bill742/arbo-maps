import { describe, expect, it } from "vitest";

import { buildTrend, labelStep } from "./trend";

const PERIODS = ["A", "B", "C"];

describe("buildTrend", () => {
  it("starts every bar at 0, with the largest at full height", () => {
    const { bars, zero } = buildTrend({ A: 50, B: 100, C: 75 }, PERIODS);
    expect(zero).toBe(1);
    expect(bars.map(({ height }) => height)).toEqual([0.5, 1, 0.75]);
    expect(bars.map(({ top }) => top)).toEqual([0.5, 0, 0.25]);
    expect(bars[0].change).toBeUndefined();
    expect(bars[1].change).toEqual({ amount: 50, ratio: 1 });
  });

  it("puts negative amounts below the line", () => {
    const { bars, zero } = buildTrend({ A: 30, B: -10, C: 0 }, PERIODS);
    expect(zero).toBe(0.75);
    expect(bars[1]).toMatchObject({ height: 0.25, top: 0.75 });
    expect(bars[2].height).toBe(0);
    expect(buildTrend({ A: -5 }, ["A"])).toMatchObject({
      bars: [{ height: 1, top: 0 }],
      zero: 0,
    });
  });

  it("tells a period with no data from one with 0", () => {
    const { bars } = buildTrend({ A: 10, C: 0 }, PERIODS);
    expect(bars.map(({ value }) => value)).toEqual([10, undefined, 0]);
    // Nothing to compare with after a gap.
    expect(bars[2].change).toBeUndefined();
  });

  it("keeps tiny amounts visible and inside the chart", () => {
    const { bars } = buildTrend({ A: 1, B: 1e9, C: -1 }, PERIODS);
    for (const { height, top } of bars) {
      expect(height).toBeGreaterThanOrEqual(0.02);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + height).toBeLessThanOrEqual(1);
    }
  });

  it("handles only zeros, and no data at all", () => {
    expect(buildTrend({ A: 0 }, PERIODS).zero).toBe(1);
    expect(buildTrend({}, PERIODS).bars.every((bar) => !bar.height)).toBe(true);
  });
});

describe("labelStep", () => {
  const years = (count: number) =>
    Array.from({ length: count }, (_, index) => `FY${2000 + index}`);

  it("labels every bar when there is room", () => {
    expect(labelStep(years(2))).toBe(1);
    expect(labelStep(years(5))).toBe(1);
    expect(labelStep(["A very long period name", "Another"])).toBe(1);
  });

  it("leaves labels out when they would overlap", () => {
    expect(labelStep(years(10))).toBe(2);
    expect(labelStep(years(40))).toBe(2);
    expect(labelStep(years(12).map((year) => `${year} 四半期報告`))).toBe(3);
  });
});
