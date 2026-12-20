import Link from "next/link";

/**
 * Site logo component
 * Displays the site branding with an animated geometric icon and site name
 * @returns Clickable logo that links to homepage with hover effects
 */
const Logo = () => {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2 transition-transform hover:scale-[1.02]"
    >
      {/* Logo mark - geometric accent */}
      <div className="bg-primary relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg shadow-sm transition-transform group-hover:rotate-12 group-hover:shadow-md">
        <div className="border-primary-foreground/40 h-4 w-4 rounded-sm border-2" />
      </div>

      {/* Brand name */}
      <div className="text-foreground text-xl font-bold tracking-tight">
        {process.env.NEXT_PUBLIC_SITE_NAME}
      </div>
    </Link>
  );
};

Logo.displayName = "Logo";

export default Logo;
