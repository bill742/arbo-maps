"use client";

import { X } from "lucide-react";
import { useEffect, useEffectEvent } from "react";

import NavLink from "@/components/nav-link";

import Cta from "./cta";
import { headerCta, navigationItems } from "./navigation-items";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Mobile navigation menu with slide-in animation
 * @param isOpen - Whether the menu is open
 * @param onClose - Function to close the menu
 * @returns Mobile menu overlay with navigation links
 */
const MobileMenu = ({ isOpen, onClose }: MobileMenuProps) => {
  // Effect Event: always sees the latest onClose without being an effect
  // dependency, so the keydown subscription below doesn't re-run every time
  // the parent re-renders (e.g. on every scroll).
  const onCloseEvent = useEffectEvent(onClose);

  // Close menu on escape key + lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseEvent();
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Mobile menu panel */}
      <div
        className={`border-border/50 bg-background/95 fixed inset-e-0 top-0 z-50 flex h-screen w-70 flex-col border-s shadow-2xl backdrop-blur-md transition-transform duration-300 ease-out md:hidden ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Close button */}
        <div className="border-border/50 flex shrink-0 items-center justify-between border-b p-6">
          <span className="text-foreground text-lg font-bold">Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="border-border hover:bg-accent flex h-10 w-10 items-center justify-center rounded-lg border transition-colors"
            aria-label="Close menu"
          >
            <X className="text-muted-foreground h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav aria-label="Menu" className="flex-1 overflow-y-auto p-6">
          <ul className="space-y-2">
            {navigationItems.map((navItem) => (
              <li key={navItem.id}>
                <NavLink
                  href={navItem.href}
                  onNavigate={onClose}
                  className="text-foreground hover:bg-accent hover:text-primary flex w-full items-center justify-between rounded-lg px-4 py-3 text-start text-base font-medium transition-colors"
                >
                  <span>{navItem.label}</span>
                  <span className="text-muted-foreground transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobile CTA */}
        {headerCta ? (
          <div className="border-border/50 shrink-0 border-t p-6">
            <Cta item={headerCta} onNavigate={onClose} />
          </div>
        ) : null}
      </div>
    </>
  );
};

MobileMenu.displayName = "MobileMenu";

export default MobileMenu;
