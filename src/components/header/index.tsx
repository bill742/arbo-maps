"use client";

import { useEffect, useState } from "react";

import Cta from "./cta";
import Logo from "./logo";
import MobileMenu from "./mobile-menu";
import ModeToggle from "./mode-toggle";
import Navigation from "./navigation";
import { headerCta } from "./navigation-items";

/**
 * Header component for site-wide navigation and branding
 * Features glassmorphic design with smooth scroll effects
 * @returns Dynamic header component with navigation and theme toggle
 */
const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    // Sync once on mount. A deep link like /pro#authentication loads already
    // scrolled down, and no scroll event ever fires for it — without this the
    // header stays transparent over page content until the reader nudges it.
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "border-border/50 bg-background/80 border-b shadow-sm backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
        {/* Logo/Brand */}
        <div className="flex items-center gap-8">
          <Logo />
          <Navigation />
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-3">
          {headerCta ? <Cta item={headerCta} /> : null}

          <ModeToggle />

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="border-border hover:bg-accent flex h-10 w-10 items-center justify-center rounded-lg border transition-colors md:hidden"
            aria-label="Open menu"
            aria-expanded={isMobileMenuOpen}
          >
            <svg
              className="text-muted-foreground h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <title>Menu icon</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Animated border accent */}
      <div
        className={`via-highlight absolute bottom-0 left-0 h-px bg-linear-to-r from-transparent to-transparent transition-opacity duration-300 ${
          isScrolled ? "w-full opacity-100" : "w-0 opacity-0"
        }`}
      />

      {/* Mobile menu */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </header>
  );
};

Header.displayName = "Header";

export default Header;
