import type { ReactNode } from 'react';
import { PRODUCTS, formatUAH, productLabel } from '../lib/products';
import { effectiveGrind, type FormState } from '../lib/draft';
import { StepHeading } from './ui-bits';

type Props = { state: FormState; total: number; goTo: (step: number) => void };

function Section({ title, step, goTo, children }: { title: string; step: number; goTo: (s: number) => void; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{title}</h3>
        <button type="button" onClick={() => goTo(step)} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">Змінити</button>
      </div>
      <div className="space-y-1.5 text-sm">{children}</div>
    </section>
  );
}

const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-x-4"><span className="text-muted-foreground">{k}</span><span className="min-w-0 break-words text-right font-medium">{v}</span></div>
);

export function ReviewStep({ state, total, goTo }: Props) {
  const selected = PRODUCTS.filter(p => (state.quantities[p.id] ?? 0) > 0);
  const beans = selected.filter(p => p.beans);
  return (
    <div className="space-y-4">
      <StepHeading title="Перевірка замовлення">Перевірте дані перед підтвердженням.</StepHeading>
      <Section title="Кава" step={0} goTo={goTo}>
        {selected.map(p => <Row key={p.id} k={productLabel(p)} v={`× ${state.quantities[p.id]}`} />)}
      </Section>
      <Section title="Налаштування" step={1} goTo={goTo}>
        {beans.map(p => {
          const g = effectiveGrind(state, p.id);
          return <Row key={p.id} k={`Помел: ${productLabel(p)}`} v={g ? `${g.option}${g.option === 'Інший помел' && g.other ? ` (${g.other})` : ''}` : '—'} />;
        })}
        <Row k="Листівка" v={state.postcard} />
        {state.postcard === 'Так, з персональним підписом' && <Row k="Текст" v={state.postcardText} />}
        {state.orderComment && <Row k="Коментар" v={state.orderComment} />}
      </Section>
      <Section title="Донат" step={2} goTo={goTo}>
        <Row k="Мінімальний донат" v={formatUAH(total)} />
        <Row k="Підтвердження" v={state.proofName} />
      </Section>
      <Section title="Доставка" step={3} goTo={goTo}>
        <Row k="Отримувач" v={state.fullName} />
        <Row k="Телефон" v={state.phone} />
        <Row k="Населений пункт" v={state.city} />
        <Row k="Спосіб" v={state.deliveryMethod} />
        <Row k="№" v={state.branchNumber} />
        {state.deliveryComment && <Row k="Коментар" v={state.deliveryComment} />}
      </Section>
    </div>
  );
}
