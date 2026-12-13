import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { cn } from '@project/components/lib/utils';
import { GRIND_OPTIONS, POSTCARD_OPTIONS, PRODUCTS, productLabel } from '../lib/products';
import type { FormState } from '../lib/draft';
import { ChoiceGroup, Field, StepHeading } from './ui-bits';

type Props = { state: FormState; update: (p: Partial<FormState>) => void; errors: Record<string, string> };

export function SettingsStep({ state, update, errors }: Props) {
  const beans = PRODUCTS.filter(p => p.beans && (state.quantities[p.id] ?? 0) > 0 && state.grindWanted[p.id]);
  const setGrind = (id: string, g: FormState['grinds'][string]) => update({ grinds: { ...state.grinds, [id]: g } });
  return (
    <div className="space-y-8">
      <StepHeading title="Налаштування замовлення">Вкажіть побажання щодо помелу та листівки.</StepHeading>
      {beans.length > 0 && (
        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Який помел потрібен? <span className="text-accent">*</span></h3>
          {beans.map(p => {
            const g = state.grinds[p.id];
            return (
              <div key={p.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <p className="text-sm font-semibold">{productLabel(p)}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Помел: ${productLabel(p)}`}>
                  {GRIND_OPTIONS.filter(o => o !== 'Ні, залишити в зернах').map(o => (
                    <button key={o} type="button" role="radio" aria-checked={g?.option === o} onClick={() => setGrind(p.id, { option: o, other: g?.other })}
                      className={cn('rounded-full border px-3 py-1.5 text-sm transition-colors', g?.option === o ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary/40')}>
                      {o}
                    </button>
                  ))}
                </div>
                {g?.option === 'Інший помел' && (
                  <Input aria-label="Опишіть помел" placeholder="Наприклад: для гейзерної кавоварки" value={g.other ?? ''} onChange={e => setGrind(p.id, { ...g, other: e.target.value })} />
                )}
                {errors[`grind-${p.id}`] && <p role="alert" className="text-sm text-destructive">{errors[`grind-${p.id}`]}</p>}
              </div>
            );
          })}
        </section>
      )}
      <ChoiceGroup name="postcard" legend="Бажаєте додати листівку?" options={POSTCARD_OPTIONS} value={state.postcard} onChange={v => update({ postcard: v })} error={errors.postcard} />
      {state.postcard === 'Так, з персональним підписом' && (
        <Field id="postcardText" label="Текст для листівки" error={errors.postcardText}>
          <Textarea id="postcardText" rows={3} value={state.postcardText} onChange={e => update({ postcardText: e.target.value })} placeholder="Наприклад: Дякуємо за вашу службу!" />
        </Field>
      )}
      <Field id="orderComment" label="Коментар до замовлення" optional>
        <Textarea id="orderComment" rows={3} value={state.orderComment} onChange={e => update({ orderComment: e.target.value })} />
      </Field>
    </div>
  );
}
