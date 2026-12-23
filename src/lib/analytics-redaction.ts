/** Everything after the path of an `/explore` URL. */
const EXPLORE_VIEW = /(\/explore\/?)[?#]\S*/g;
const TOKEN_VALUE = /([?&#]token=)[^&#]*/g;

/**
 * Removes private values from the URLs in an analytics event, in every string
 * at any depth: the value of each `token` parameter, and everything after the
 * path on `/explore`, where the URL holds names from the visitor's file.
 * @param value - A property value: string, array, object, or anything else
 * @returns The same shape with those values removed
 */
export const redactUrls = <T>(value: T): T => {
  if (typeof value === "string") {
    return value
      .replace(EXPLORE_VIEW, "$1")
      .replace(TOKEN_VALUE, "$1redacted") as T;
  }
  if (Array.isArray(value)) return value.map(redactUrls) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, redactUrls(inner)])
    ) as T;
  }
  return value;
};
