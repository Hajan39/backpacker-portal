type SectionHeadingProps = {
  title: string;
  accent: string;
  id: string;
};

/** Section title with one serif-italic accented phrase. */
export function SectionHeading({ title, accent, id }: SectionHeadingProps) {
  return (
    <h2
      className="mb-6 text-center font-bold text-2xl text-slate-900 tracking-tight sm:mb-8 sm:text-3xl"
      id={id}
    >
      {title} <span className="font-accent text-primary-700">{accent}</span>
    </h2>
  );
}
