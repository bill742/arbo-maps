import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  description: process.env.NEXT_PUBLIC_SITE_META_DESCRIPTION,
};

const STEPS = [
  {
    description:
      "Export your budget from any spreadsheet as a CSV. Each row is a line item; text columns set the levels, number columns hold the amounts.",
    title: "Upload a CSV",
  },
  {
    description:
      "See every level as a table and a chart that stay in sync. Click a row or a slice to drill down.",
    title: "Explore it",
  },
  {
    description:
      "If something in the file is wrong, you get the exact row and cell, with a suggestion for fixing it.",
    title: "Fix errors fast",
  },
];

/**
 * Home page: what Arbo Maps does, with links to the explorer and CSV guide.
 * @returns The landing page
 */
const Home = () => {
  return (
    <div className="min-h-screen pt-16">
      <main className="mx-auto max-w-3xl px-6 py-24 md:py-32" id="main">
        <h1 className="text-foreground text-4xl font-bold md:text-5xl">
          {process.env.NEXT_PUBLIC_SITE_NAME}
        </h1>
        <p className="text-muted-foreground mt-6 text-lg leading-relaxed">
          Turn a budget spreadsheet into an interactive map you can drill into,
          from the top-level total down to a single line item.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            href="/explore"
            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-5 py-3 text-sm font-semibold shadow-sm transition-colors"
          >
            Try it
          </Link>
          <Link
            href="/docs/csv-format"
            className="text-muted-foreground hover:text-primary text-sm font-medium underline underline-offset-4 transition-colors"
          >
            How to format your CSV
          </Link>
        </div>

        <section aria-labelledby="how-it-works" className="mt-20">
          <h2 id="how-it-works" className="text-foreground text-2xl font-bold">
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="border-border rounded-xl border p-5 transition-shadow hover:shadow-md"
              >
                <p className="text-primary text-sm font-semibold">
                  {index + 1}.
                </p>
                <h3 className="text-foreground mt-2 font-semibold">
                  {step.title}
                </h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
};

Home.displayName = "Home";

export default Home;
