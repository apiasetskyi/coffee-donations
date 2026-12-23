import { useState, useEffect } from 'react';
import { Minus, Plus } from 'lucide-react';

type Props = {
  value: number;
  onChange: (value: number) => void;
};

export function QuantitySelector({ value, onChange }: Props) {
  const [input, setInput] = useState(String(value));

  useEffect(() => {
    setInput(String(value));
  }, [value]);

  const update = (next: number) => {
    const quantity = Math.max(0, Math.min(100, next));
    onChange(quantity);
    setInput(String(quantity));
  };

  return (
    <div className="flex h-10 w-[132px] shrink-0 items-center justify-between rounded-full border border-border bg-background px-0.5">
      <button
        type="button"
        onClick={() => update(value - 1)}
        disabled={value <= 0}
        aria-label="Зменшити кількість"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-30"
      >
        <Minus className="h-4 w-4" />
      </button>

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label="Кількість"
        value={input}
        onChange={(e) => {
          const raw = e.target.value;

          if (!/^\d{0,3}$/.test(raw)) return;

          setInput(raw);

          if (raw !== '') {
            update(Number(raw));
          }
        }}
        onBlur={() => update(Number(input) || 0)}
        className="w-12 min-w-0 bg-transparent text-center text-base font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />

      <button
        type="button"
        onClick={() => update(value + 1)}
        disabled={value >= 100}
        aria-label="Збільшити кількість"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-secondary/80 disabled:opacity-30"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
