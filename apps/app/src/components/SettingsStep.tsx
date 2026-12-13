import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { cn } from '@project/components/lib/utils';
import { GRIND_OPTIONS, POSTCARD_OPTIONS, POSTCARD_PRICE, PRODUCTS, productLabel } from '../lib/products';
import type { FormState } from '../lib/draft';
import { ChoiceGroup, Field, StepHeading } from './ui-bits';

type Props = { state: FormState; update: (p: Partial<FormState>) => void; errors: Record<string, string> };

export function SettingsStep({ state, update, errors }: Props) {
  const beans = PRODUCTS.filter(p => p.beans && (state.quantities[p.id] ?? 0) > 0 && state.grindWanted[p.id]);
  const setGrind = (id: string, g: FormState['grinds'][string]) => update({ grinds: { ...state.grinds, [id]: g } });
  return (
    <div className="space-y-8">
      <StepHeading title="Додати листівку?" />
      <div role="note" className="-mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
        Листівка коштує <b>{POSTCARD_PRICE} грн</b> — ця сума додається до мінімального донату.
      </div>
      <ChoiceGroup name="postcard" legend="" options={POSTCARD_OPTIONS} value={state.postcard} onChange={v => update({ postcard: v })} error={errors.postcard} />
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
