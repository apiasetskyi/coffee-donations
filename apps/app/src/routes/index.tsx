import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Coffee, HeartHandshake, Loader2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Progress } from '@project/components/ui/progress';
import { effectiveGrind, useDraft, type FormState } from '../lib/draft';
import { PHONE_RE, PRODUCTS, formatUAH, minDonation, normalizePhone } from '../lib/products';
import { submitOrder } from '../lib/orders.functions';
import { ProductsStep } from '../components/ProductsStep';
import { SettingsStep } from '../components/SettingsStep';
import { DonationStep } from '../components/DonationStep';
import { DeliveryStep } from '../components/DeliveryStep';
import { ReviewStep } from '../components/ReviewStep';

export const Route = createFileRoute('/')({
  ssr: false,
  head: () => ({ meta: [{ title: '「 ПРАКТИКА 」 Кава за донат' }, { name: 'description', content: 'Отримайте спешелті каву за донат на підтримку підрозділу.' }] }),
  component: OrderForm,
});

const STEPS = ['Кава', 'Налаштування', 'Донат', 'Доставка', 'Перевірка'];

function validate(step: number, s: FormState): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0 && !PRODUCTS.some(p => (s.quantities[p.id] ?? 0) > 0)) e.products = 'Оберіть хоча б один продукт.';
  if (step === 1) {
    PRODUCTS.filter(p => p.beans && (s.quantities[p.id] ?? 0) > 0).forEach(p => {
      const g = effectiveGrind(s, p.id);
      if (!g) e[`grind-${p.id}`] = 'Оберіть варіант помелу.';
      else if (g.option === 'Інший помел' && !g.other?.trim()) e[`grind-${p.id}`] = 'Опишіть бажаний помел.';
    });
    if (!s.postcard) e.postcard = 'Оберіть варіант.';
    if (s.postcard === 'Так, з персональним підписом' && !s.postcardText.trim()) e.postcardText = 'Введіть текст для листівки.';
  }
  if (step === 2 && !s.proofUrl) e.proof = 'Завантажте підтвердження донату.';
  if (step === 3) {
    if (s.fullName.trim().length < 2) e.fullName = "Введіть ім'я та прізвище.";
    if (!PHONE_RE.test(normalizePhone(s.phone))) e.phone = 'Введіть номер у форматі +380731111111.';
    if (s.city.trim().length < 2) e.city = 'Вкажіть населений пункт.';
    if (!s.deliveryMethod) e.deliveryMethod = 'Оберіть спосіб доставки.';
    if (!s.branchNumber.trim()) e.branchNumber = 'Вкажіть номер відділення або поштомата.';
  }
  return e;
}

function OrderForm() {
  const { state, setState, step, setStep, restored, setRestored, reset } = useDraft();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const total = minDonation(state.quantities);
  const update = (p: Partial<FormState>) => setState(s => ({ ...s, ...p }));

  useEffect(() => {
    document.querySelector<HTMLElement>('[data-step-heading]')?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const submit = useMutation({
    mutationFn: () => {
      const beans = PRODUCTS.filter(p => p.beans && (state.quantities[p.id] ?? 0) > 0).map(p => p.id);
      return submitOrder({
        data: {
          ...state,
          phone: normalizePhone(state.phone),
          grinds: Object.fromEntries(beans.map(id => [id, effectiveGrind(state, id)!])),
          postcard: state.postcard as 'Ні',
          deliveryMethod: state.deliveryMethod as 'Відділення Нової Пошти',
          postcardText: state.postcard === 'Так, з персональним підписом' ? state.postcardText : '',
        },
      });
    },
    onSuccess: () => { reset(); setDone(true); },
  });

  const next = () => {
    const e = validate(step, state);
    setErrors(e);
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector<HTMLElement>('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 0);
      return;
    }
    if (step === 3) update({ phone: normalizePhone(state.phone) });
    if (step === 4) submit.mutate();
    else setStep(step + 1);
  };

  if (done) return <ThankYou onAgain={() => setDone(false)} />;

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header />
      <main className="mx-auto max-w-xl px-4">
        {restored && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary px-4 py-3 text-sm">
            <span>Ми відновили ваші попередні відповіді.</span>
            <div className="flex gap-3">
              <button className="font-semibold text-primary" onClick={() => setRestored(false)}>Продовжити</button>
              <button className="text-muted-foreground" onClick={reset}>Почати знову</button>
            </div>
          </div>
        )}
        <div className="mb-6 space-y-2">
          <div className="flex justify-between text-xs font-medium text-muted-foreground">
            <span>Крок {step + 1} з {STEPS.length}</span>
            <span>{STEPS[step]}</span>
          </div>
          <Progress value={((step + 1) / STEPS.length) * 100} className="h-1.5" />
        </div>
        <div className="rounded-3xl border border-border bg-card/60 p-5 shadow-sm sm:p-8">
          {step === 0 && <ProductsStep state={state} update={update} error={errors.products} />}
          {step === 1 && <SettingsStep state={state} update={update} errors={errors} />}
          {step === 2 && <DonationStep state={state} update={update} total={total} error={errors.proof} />}
          {step === 3 && <DeliveryStep state={state} update={update} errors={errors} />}
          {step === 4 && <ReviewStep state={state} total={total} goTo={s => { setErrors({}); setStep(s); }} />}
          <input type="text" name="website" tabIndex={-1} aria-hidden autoComplete="off" className="absolute -left-[9999px] h-0 w-0" value={state.website} onChange={e => update({ website: e.target.value })} />
          {submit.isError && <p role="alert" className="mt-4 text-sm text-destructive">Не вдалося надіслати замовлення. Перевірте з'єднання та спробуйте ще раз.</p>}
        </div>
      </main>
      <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
          {step > 0 && (
            <Button variant="ghost" size="icon" aria-label="Назад" onClick={() => { setErrors({}); setStep(step - 1); }}><ArrowLeft className="h-5 w-5" /></Button>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Мінімальний донат</p>
            <p className="font-display text-lg font-bold tabular-nums">{formatUAH(total)}</p>
          </div>
          <Button size="lg" onClick={next} disabled={submit.isPending} className="shrink-0">
            {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : step === 4 ? 'Підтвердити замовлення' : <>Далі <ArrowRight className="ml-1 h-4 w-4" /></>}
          </Button>
        </div>
      </footer>
    </div>
  );
}

function Header() {
  return (
    <header className="mx-auto max-w-xl px-4 pb-6 pt-10 text-center">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground"><Coffee className="h-6 w-6" /></div>
      <p className="text-xs font-bold tracking-[0.3em] text-accent">「 ПРАКТИКА 」</p>
      <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Кава за донат</h1>
      <p className="mt-2 text-sm text-muted-foreground">Спешелті кава в обмін на підтримку підрозділу · ~3 хв</p>
    </header>
  );
}

function ThankYou({ onAgain }: { onAgain: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="max-w-md space-y-4 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground"><HeartHandshake className="h-8 w-8" /></div>
        <h1 className="font-display text-3xl font-bold">Дякуємо за підтримку!</h1>
        <p className="leading-relaxed text-muted-foreground">
          Ваше замовлення отримано.<br />Після перевірки донату ми підготуємо каву до відправлення.
        </p>
        <p className="font-semibold">Дякуємо, що підтримуєте наших захисників!</p>
        <Button variant="outline" onClick={onAgain}>Зробити ще одне замовлення</Button>
      </div>
    </div>
  );
}
