import type { ReactNode } from 'react';
import { cn } from '@project/components/lib/utils';

export function Field({ label, error, hint, children, id, optional }: { label: string; error?: string; hint?: string; children: ReactNode; id: string; optional?: boolean }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label} {optional ? <span className="font-normal text-muted-foreground">(необов'язково)</span> : <span className="text-accent">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ChoiceGroup<T extends string>({ legend, options, value, onChange, error, name }: { legend: string; options: readonly T[]; value: T | ''; onChange: (v: T) => void; error?: string; name: string }) {
  return (
    <fieldset className="space-y-2" aria-describedby={error ? `${name}-error` : undefined}>
      {legend ? (
        <legend className="mb-2 text-sm font-semibold">
          {legend} <span className="text-accent">*</span>
        </legend>
      ) : (
        <legend className="sr-only">Додати листівку?</legend>
      )}
      <div className="grid gap-2">
        {options.map(o => (
          <button
            type="button"
            key={o}
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={cn(
              'flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left text-sm transition-colors',
              value === o ? 'border-primary bg-secondary font-semibold' : 'border-border hover:border-primary/40',
            )}
          >
            <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full border-2', value === o ? 'border-primary' : 'border-muted-foreground/40')}>
              {value === o && <span className="h-2 w-2 rounded-full bg-primary" />}
            </span>
            {o}
          </button>
        ))}
      </div>
      {error && (
        <p id={`${name}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function StepHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 space-y-2">
      <h2 tabIndex={-1} data-step-heading className="font-display text-xl font-bold tracking-tight outline-none sm:text-2xl">
        {title}
      </h2>
      {children && <div className="text-sm leading-relaxed text-muted-foreground">{children}</div>}
    </div>
  );
}
