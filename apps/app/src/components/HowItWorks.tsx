import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function HowItWorks() {
  const [open, setOpen] = useState(true);

  return (
    <section className="mb-6 rounded-2xl border border-border bg-card/80">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="how-it-works-content"
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <span className="text-base font-semibold">
          Як це працює?
        </span>

        <ChevronDown
          className={`h-5 w-5 text-muted-foreground transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          id="how-it-works-content"
          className="px-6 pb-6 text-base leading-relaxed text-muted-foreground"
        >
          <ol className="list-decimal space-y-2 pl-5">
            <li>Обираєте каву</li>
            <li>
              Робите донат більший або рівний мінімальному
            </li>
            <li>Отримуєте посилку на вказану адресу</li>
          </ol>
        </div>
      )}
    </section>
  );
}
