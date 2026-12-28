/** Shared section shell: heading in a left rail on wide screens, content on the right. */
export function Section({
  id,
  title,
  intro,
  ownHeading = false,
  children,
}: {
  id: string;
  title?: string;
  intro?: string;
  /** The children render their own h2; the shared heading block is left out. */
  ownHeading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section id={id}>
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 md:py-28">
        {!ownHeading && (
          <div className="mb-12 max-w-2xl">
            <h2 data-reveal="words" className="heading text-[clamp(1.9rem,4vw,2.8rem)] text-fg">{title}</h2>
            {intro && <p data-reveal="lines" className="mt-4 text-lg leading-relaxed text-muted">{intro}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
