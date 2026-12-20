/**
 * Skip to main content link for improved keyboard navigation
 * Hidden by default and becomes visible when focused
 * @returns A skip link anchor element
 */
const SkipNav = () => (
  <a className="sr-only focus:not-sr-only" href="#main">
    Skip to main content
  </a>
);

SkipNav.displayName = "SkipNav";

export default SkipNav;
