import Link from "next/link";

import { navigationItems } from "@/components/header/navigation-items";

/**
 * Footer component for site-wide footer content
 * @returns Footer with the site name, description, app links, copyright, and
 * privacy link
 */
const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-border bg-card/50 border-t">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary flex h-8 w-8 items-center justify-center rounded-lg shadow-sm">
              <div className="border-primary-foreground/40 h-4 w-4 rounded-sm border-2" />
            </div>
            <span className="text-foreground text-lg font-bold">
              {process.env.NEXT_PUBLIC_SITE_NAME}
            </span>
          </div>
          <p className="text-muted-foreground max-w-md text-sm">
            {process.env.NEXT_PUBLIC_SITE_META_DESCRIPTION}
          </p>
        </div>

        {/* Bottom bar */}
        <div className="border-border mt-12 border-t pt-8">
          <div className="text-muted-foreground flex flex-col items-center justify-between gap-4 text-sm md:flex-row">
            <p>
              © {currentYear} {process.env.NEXT_PUBLIC_SITE_NAME}. All rights
              reserved.
            </p>
            {/*
              Article 13 of the UK GDPR wants the privacy notice reachable
              from wherever data is collected, which on this site is every
              page — so it lives in the footer rather than the header nav.
            */}
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-6">
                {navigationItems.map((navItem) => (
                  <li key={navItem.id}>
                    <Link
                      href={navItem.href}
                      className="hover:text-primary transition-colors"
                    >
                      {navItem.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/privacy"
                    className="hover:text-primary transition-colors"
                  >
                    Privacy
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
};

Footer.displayName = "Footer";

export default Footer;
