interface DocSectionProps {
  children: React.ReactNode;
  /** Anchor id, so each section can be linked to directly. */
  id: string;
  title: string;
}

/**
 * A titled section of the CSV format guide.
 * @param children - The section body
 * @param id - Anchor id for the section
 * @param title - The section heading
 * @returns A section with a heading and consistent spacing
 */
const DocSection = ({ children, id, title }: DocSectionProps) => (
  <section aria-labelledby={`${id}-heading`} className="space-y-4" id={id}>
    <h2
      className="text-foreground scroll-mt-24 text-2xl font-bold"
      id={`${id}-heading`}
    >
      {title}
    </h2>
    <div className="text-muted-foreground space-y-4 leading-relaxed">
      {children}
    </div>
  </section>
);

DocSection.displayName = "DocSection";

export default DocSection;
