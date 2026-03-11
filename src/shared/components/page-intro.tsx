export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="surface-card-strong overflow-hidden px-4 py-5 sm:px-6 sm:py-6">
      <div className="inline-flex items-center gap-3 rounded-full border border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)] px-4 py-2">
        <span className="eyebrow text-[var(--tone-accent-text)]">{eyebrow}</span>
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
        <span className="text-sm text-[var(--foreground-soft)]">Visão rápida</span>
      </div>
      <h1 className="mt-4 max-w-4xl text-2xl font-semibold tracking-[-0.05em] sm:mt-5 sm:text-4xl lg:text-[2.8rem]">
        {title}
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--foreground-soft)] sm:mt-4 sm:text-base">
        {description}
      </p>
    </header>
  );
}
