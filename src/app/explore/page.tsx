import type { Metadata } from "next";

import ImportFlow from "@/components/upload";

export const metadata: Metadata = {
  alternates: {
    canonical: "/explore",
  },
  description:
    "Upload a budget CSV, check its columns and errors, and explore it in your browser.",
  robots: {
    index: false,
  },
  title: "Explore",
};

/**
 * Upload and explore. The page is a server component; the import flow inside
 * it runs in the browser, so files are never sent to a server.
 * @returns The explore page
 */
const Explore = () => (
  <div className="min-h-screen pt-16">
    <main className="mx-auto max-w-5xl px-6 py-16 md:py-24" id="main">
      <h1 className="text-foreground text-3xl font-bold md:text-4xl">
        Explore a budget
      </h1>
      <p className="text-muted-foreground mt-4 mb-10 text-lg">
        Upload a CSV file to see it as a table and chart. Your file stays in
        your browser.
      </p>
      <ImportFlow />
    </main>
  </div>
);

Explore.displayName = "Explore";

export default Explore;
