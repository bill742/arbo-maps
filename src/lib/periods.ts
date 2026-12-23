const YEAR = /\d{4}/;

/**
 * The periods from oldest to newest. Files usually list them that way, but
 * some put the newest first, which the years in the names give away. Without
 * a year in every name, the file's order is kept.
 * @param periods - Period names, in file order
 * @returns The same names, oldest first
 */
export const oldestFirst = (periods: string[]) => {
  const years = periods.map((period) => Number(YEAR.exec(period)?.[0]));
  const newestFirst =
    years.length > 1 &&
    years[0] > years[years.length - 1] &&
    years.every((year, index) => index === 0 || year <= years[index - 1]);
  return newestFirst ? [...periods].reverse() : periods;
};

/**
 * The period before this one in time.
 * @param periods - Period names, in file order
 * @param period - The selected period
 * @returns Its name, or undefined for the oldest period
 */
export const previousPeriod = (periods: string[], period?: string) => {
  const ordered = oldestFirst(periods);
  return period === undefined
    ? undefined
    : ordered[ordered.indexOf(period) - 1];
};
