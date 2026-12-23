import type { ButtonHTMLAttributes, ReactNode } from 'react';

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export { cx };

/** Auswahl-Chip (Filter, Kategorien). Mindestens 44 px hoch. */
export function Chip({
  active,
  children,
  className,
  ...rest
}: { active: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx(
        'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
        active ? 'bg-ink text-bg' : 'bg-surface text-ink hover:bg-surface-2',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Button({
  variant = 'secondary',
  className,
  children,
  ...rest
}: { variant?: 'primary' | 'secondary' | 'ghost' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:opacity-40',
        variant === 'primary' && 'bg-accent text-accent-ink hover:brightness-110',
        variant === 'secondary' && 'bg-surface-2 text-ink hover:brightness-110 aria-pressed:text-accent',
        variant === 'ghost' && 'text-muted hover:bg-surface-2 hover:text-ink aria-pressed:text-accent',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Umschalter aus zwei bis vier Optionen. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: ReadonlyArray<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex rounded-lg bg-surface-2 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-11 flex-1 rounded-md px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
            o.value === value ? 'bg-ink text-bg' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Schwierigkeit 1–5 als gefüllte Kästchen. */
export function Difficulty({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Schwierigkeit ${value} von 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={cx('size-2 rounded-[2px]', n <= value ? 'bg-ink' : 'bg-line')} />
      ))}
    </span>
  );
}

/** Abschnitt einer Seite: Überschrift und Inhalt, ohne Kasten drumherum. */
export function Section({ title, aside, children, className }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg leading-6 font-medium">{title}</h2>
        {aside && <span className="text-sm text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** Aufklappbarer Bereich für alles, was man nur ab und zu braucht. */
export function Fold({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <details className="group border-t border-line last:border-b">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden="true">
          <path d="M9.500 5.500 16 12l-6.500 6.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {title}
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
