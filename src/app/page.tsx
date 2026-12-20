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
        <h1 className="font-serif text-4xl font-bold text-stone-900 md:text-5xl dark:text-stone-50">
          {process.env.NEXT_PUBLIC_SITE_NAME}
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-stone-600 dark:text-stone-300">
          Turn a budget spreadsheet into an interactive map you can drill into,
          from the top-level total down to a single line item.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            href="/explore"
            className="rounded-lg bg-orange-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-800 dark:bg-orange-600 dark:text-stone-950 dark:hover:bg-orange-500"
          >
            Try it
          </Link>
          <Link
            href="/docs/csv-format"
            className="text-sm font-medium text-stone-700 underline underline-offset-4 transition-colors hover:text-orange-800 dark:text-stone-300 dark:hover:text-orange-400"
          >
            How to format your CSV
          </Link>
        </div>

        <section aria-labelledby="how-it-works" className="mt-20">
          <h2
            id="how-it-works"
            className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-50"
          >
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="rounded-xl border border-stone-200 p-5 transition-shadow hover:shadow-md dark:border-stone-800"
              >
                <p className="text-sm font-semibold text-orange-800 dark:text-orange-400">
                  {index + 1}.
                </p>
                <h3 className="mt-2 font-semibold text-stone-900 dark:text-stone-50">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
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
