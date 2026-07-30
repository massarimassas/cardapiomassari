import type { PropsWithChildren } from 'react';

type SectionProps = PropsWithChildren<{
  description?: string | null;
  id: string;
  title: string;
}>;

export function Section({ children, description, id, title }: SectionProps) {
  return (
    <section className="section" id={id}>
      <header className="section__header">
        <div>
          <p className="eyebrow">Nosso cardápio</p>
          <h2>{title}</h2>
        </div>
        {description ? <p>{description}</p> : null}
      </header>
      {children}
    </section>
  );
}
