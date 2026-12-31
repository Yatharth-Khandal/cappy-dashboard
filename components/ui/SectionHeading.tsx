interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  className?: string;
}

export function SectionHeading({ title, subtitle, className = '' }: SectionHeadingProps) {
  return (
    <div className={className}>
      <h2 className="font-serif text-xl font-medium tracking-tight text-ink sm:text-2xl">{title}</h2>
      {subtitle ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone">{subtitle}</p> : null}
    </div>
  );
}
