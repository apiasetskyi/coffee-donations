import { Minus, Plus } from 'lucide-react';
import { Checkbox } from '@project/components/ui/checkbox';
import { PRODUCTS, formatUAH } from '../lib/products';
import type { FormState } from '../lib/draft';
import { StepHeading } from './ui-bits';

type Props = { state: FormState; update: (p: Partial<FormState>) => void; error?: string };

export function ProductsStep({ state, update, error }: Props) {
  const setQty = (id: string, q: number) => update({ quantities: { ...state.quantities, [id]: Math.max(0, Math.min(10, q)) } });
  return (
    <div>
      <StepHeading title="Оберіть каву">
        Оберіть каву, яку бажаєте отримати за донат.
        <br />
        Усі кошти спрямовуються на підтримку підрозділу.
      </StepHeading>
      <div className="space-y-3">
        {PRODUCTS.map(p => {
          const q = state.quantities[p.id] ?? 0;
          return (
            <div key={p.id} className={`flex items-center gap-3 rounded-2xl border bg-card p-4 transition-colors ${q > 0 ? 'border-primary/60 bg-secondary/50' : 'border-border'}`}>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{p.name}</p>
                <p className="text-sm text-muted-foreground">{p.pack}</p>
                {'flavor' in p && <p className="mt-1 text-xs italic text-muted-foreground">Смак: {p.flavor}</p>}
                <p className="mt-1 text-sm font-semibold text-accent">від {formatUAH(p.price)}</p>
                {p.beans && q > 0 && (
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                    <Checkbox checked={!!state.grindWanted[p.id]} onCheckedChange={v => update({ grindWanted: { ...state.grindWanted, [p.id]: v === true } })} />
                    Змолоти
                  </label>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-background p-1">
                <button type="button" aria-label={`Зменшити: ${p.name} ${p.pack}`} disabled={q === 0} onClick={() => setQty(p.id, q - 1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-muted disabled:opacity-30">
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{q}</span>
                <button type="button" aria-label={`Збільшити: ${p.name} ${p.pack}`} disabled={q === 10} onClick={() => setQty(p.id, q + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-30">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    </div>
  );
}
