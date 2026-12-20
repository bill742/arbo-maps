import type { Metadata } from "next";

import PlaceholderPage from "@/components/placeholder-page";

export const metadata: Metadata = {
  alternates: {
    canonical: "/explore",
  },
  description:
    "Upload a budget CSV and explore it as linked tables and charts.",
  // Kept out of search results until the explorer is built (phases 3 to 5).
  robots: { follow: true, index: false },
  title: "Explore",
};

/**
 * Explorer route. Placeholder until upload and exploring are built.
 * @returns The explore page
 */
const Explore = () => {
  return (
    <PlaceholderPage title="Explore">
      <p>
        Upload a budget CSV here and explore it as a table and a chart that stay
        in sync as you drill down.
      </p>
    </PlaceholderPage>
  );
};

Explore.displayName = "Explore";

export default Explore;
