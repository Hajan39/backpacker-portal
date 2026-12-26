type SectionHeadingProps = {
  title: string;
  accent: string;
  id: string;
};

/** Section title with one phrase in the colour of the brand. */
export function SectionHeading({ title, accent, id }: SectionHeadingProps) {
  return (
    <h2
      className="mb-4 font-semibold text-foreground text-xl tracking-tight sm:mb-5 sm:text-2xl"
      id={id}
    >
      {title} <span className="text-primary">{accent}</span>
    </h2>
  );
}
