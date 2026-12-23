import { describe, expect, it } from "vitest";

import { redactUrls } from "./analytics-redaction";

describe("redactUrls", () => {
  it("drops the explorer's view, in a fragment or a query string", () => {
    expect(redactUrls("https://x.test/explore#type=expense&node=a/b")).toBe(
      "https://x.test/explore"
    );
    expect(redactUrls("https://x.test/explore?node=a#node=b")).toBe(
      "https://x.test/explore"
    );
  });

  it("blanks tokens and leaves other URLs alone", () => {
    expect(redactUrls("https://x.test/confirm?token=abc&ref=x")).toBe(
      "https://x.test/confirm?token=redacted&ref=x"
    );
    expect(redactUrls("https://x.test/docs/csv-format?ref=x#rules")).toBe(
      "https://x.test/docs/csv-format?ref=x#rules"
    );
  });

  it("reaches nested values and keeps other types", () => {
    expect(
      redactUrls({
        $web_vitals_LCP_event: { $current_url: "/explore#node=a", value: 12 },
        list: ["/explore#node=a", null, true],
      })
    ).toEqual({
      $web_vitals_LCP_event: { $current_url: "/explore", value: 12 },
      list: ["/explore", null, true],
    });
  });
});
