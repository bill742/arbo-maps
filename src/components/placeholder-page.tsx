import Link from "next/link";

interface PlaceholderPageProps {
  /** One or two sentences on what the page will do. */
  children: React.ReactNode;
  /** The page heading. */
  title: string;
}

/**
 * Layout for a route that exists in the app shell but isn't built yet.
 * @param children - Short description of what is coming
 * @param title - The page heading
 * @returns A page with a heading, a "coming soon" note and a link home
 */
const PlaceholderPage = ({ children, title }: PlaceholderPageProps) => {
  return (
    <div className="min-h-screen pt-16">
      <main className="mx-auto max-w-3xl px-6 py-24 md:py-32" id="main">
        <h1 className="text-foreground text-3xl font-bold md:text-4xl">
          {title}
        </h1>
        <div className="text-muted-foreground mt-6 text-lg leading-relaxed">
          {children}
        </div>
        <p className="text-muted-foreground mt-6 text-sm">Coming soon.</p>
        <div className="mt-16">
          <Link
            href="/"
            className="text-muted-foreground hover:text-primary text-sm underline transition-colors"
          >
            Back to the home page
          </Link>
        </div>
      </main>
    </div>
  );
};

PlaceholderPage.displayName = "PlaceholderPage";

export default PlaceholderPage;
