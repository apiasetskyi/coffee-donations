import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, HeartHandshake, Truck, Loader2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Progress } from '@project/components/ui/progress';
import { effectiveGrind, useDraft, type FormState } from '../lib/draft';
import { PHONE_RE, PRODUCTS, formatUAH, normalizePhone, orderTotal } from '../lib/products';
import { submitOrderDirect } from '../lib/order-api';
import { ProductsStep } from '../components/ProductsStep';
import { SettingsStep } from '../components/SettingsStep';
import { DonationStep } from '../components/DonationStep';
import { DeliveryStep } from '../components/DeliveryStep';
import { ReviewStep } from '../components/ReviewStep';
import { TurnstileBox } from '../components/TurnstileBox';
import { HowItWorks } from '../components/HowItWorks';
export const Route = createFileRoute('/')({ ssr: false, head: () => ({ meta: [{ title: '「 ПРАКТИКА 」 Кава за донат' }, { name: 'description', content: 'Отримайте спешелті каву за донат на підтримку підрозділу.' }] }), component: OrderForm });
const STEPS = ['Кава', 'Листівка', 'Донат', 'Доставка', 'Перевірка'];
function validate(step: number, s: FormState, proof: File | null): Record<string,string> {
  const e: Record<string,string> = {};
  if (step === 0 && !PRODUCTS.some(p => (s.quantities[p.id] ?? 0) > 0)) e.products = 'Оберіть хоча б один продукт.';
  if (step === 1 && !s.postcard) e.postcard = 'Оберіть варіант.';
  if (step === 2 && !proof) e.proof = 'Оберіть підтвердження донату.';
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
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const onToken = useCallback((value: string) => setTurnstileToken(value), []);
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [done, setDone] = useState(false);
  const total = orderTotal(state.quantities, state.postcard);
  const update = (p: Partial<FormState>) => setState(s => ({ ...s, ...p }));
  useEffect(() => { document.querySelector<HTMLElement>('[data-step-heading]')?.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);
  const submit = useMutation({
    mutationFn: () => {
      if (!proofFile || !turnstileToken) throw new Error('Оберіть файл та пройдіть перевірку.');
      const beans = PRODUCTS.filter(p => p.beans && (state.quantities[p.id] ?? 0) > 0).map(p => p.id);
      const payload = { ...state, phone: normalizePhone(state.phone), grinds: Object.fromEntries(beans.map(id => [id, effectiveGrind(state, id)])), postcardText: state.postcard === 'Так, з персональним підписом' ? state.postcardText : '' };
      return submitOrderDirect(payload, proofFile, turnstileToken);
    },
    onSuccess: () => { reset(); setProofFile(null); setDone(true); },
  });
  const next = () => {
    const e = validate(step, state, proofFile);
    setErrors(e);
    if (Object.keys(e).length) { setTimeout(() => document.querySelector<HTMLElement>('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 0); return; }
    if (step === 3) update({ phone: normalizePhone(state.phone) });
    if (step === 4) submit.mutate(); else setStep(step + 1);
  };
  if (done) return <ThankYou onAgain={() => setDone(false)} />;
  return <div className="min-h-screen bg-background pb-48">
    <Header />
    <main className="mx-auto max-w-xl px-4">
      {restored && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary px-4 py-3 text-sm"><span>Ми відновили ваші попередні відповіді. Файл підтвердження потрібно обрати знову.</span><div className="flex gap-3"><button className="font-semibold text-primary" onClick={() => setRestored(false)}>Продовжити</button><button className="text-muted-foreground" onClick={() => { reset(); setProofFile(null); }}>Почати знову</button></div></div>}
      {step === 0 && <HowItWorks />}<div className="mb-6 space-y-2"><div className="flex justify-between text-xs font-medium text-muted-foreground"><span>Крок {step + 1} з {STEPS.length}</span><span>{STEPS[step]}</span></div><Progress value={((step + 1) / STEPS.length) * 100} className="h-1.5" /><p className="pt-1 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><Truck className="h-4 w-4 shrink-0 text-accent" />Відправка посилки протягом 5 днів</p></div>
      <div className="rounded-2xl border border-border bg-card/80 p-5 backdrop-blur sm:p-8">
        {step === 0 && <ProductsStep state={state} update={update} error={errors.products} />}
        {step === 1 && <SettingsStep state={state} update={update} errors={errors} />}
        {step === 2 && <DonationStep state={state} update={update} total={total} error={errors.proof} proofFile={proofFile} onProofChange={setProofFile} />}
        {step === 3 && <DeliveryStep state={state} update={update} errors={errors} />}
        {step === 4 && <><ReviewStep state={state} total={total} goTo={s => { setErrors({}); setStep(s); }} /><div className="mt-5 space-y-2"><p className="text-sm font-semibold">Перевірка безпеки</p><TurnstileBox onToken={onToken} />{!turnstileToken && <p className="text-xs text-muted-foreground">Пройдіть перевірку перед підтвердженням.</p>}</div></>}
        <input type="text" name="website" tabIndex={-1} aria-hidden autoComplete="off" className="absolute -left-[9999px] h-0 w-0" value={state.website} onChange={e => update({ website: e.target.value })} />
        {submit.isError && <p role="alert" className="mt-4 text-sm text-destructive">{submit.error instanceof Error ? submit.error.message : 'Не вдалося надіслати інформацію.'}</p>}
      </div>
    </main>
    <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-3 px-4 pb-14 pt-3">
        {step > 0 && <Button variant="ghost" size="icon" aria-label="Назад" onClick={() => { setErrors({}); setStep(step - 1); }}><ArrowLeft className="h-5 w-5" /></Button>}
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Мінімальний донат</p>
        <p className="font-display text-lg font-bold tabular-nums">{formatUAH(total)}</p>
        <a href="/privacy.html" className="text-xs text-muted-foreground underline hover:text-foreground">
          Політика конфіденційності
        </a>
      </div>
      <Button size="lg" onClick={next} disabled={submit.isPending || (step === 4 && !turnstileToken)} className="shrink-0">
        {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : step === 4 ? 'Підnвердити' : <>Далі <ArrowRight className="ml-1 h-4 w-4" /></>}
      </Button>
      </div>
    </footer>
  </div>;
}
function Header() {
  return (
    <header className="relative mb-3 overflow-hidden">

      {/* Background image */}
      <img
        src="https://images.fillout.com/orgid-954521/flowpublicid-9pmqghzjjt/widgetid-default/tWrTuXvPJUFAZTGgbqrYy7/pasted-image-1797174918887-pyjdoyig.jpeg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[center_65%] opacity-60"
      />

      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/50 to-background" />

      {/* Content container: same width as form */}
      <div className="relative mx-auto flex ax-w-xl flex-col justify-center px-4 py-8">

        {/* Logo and description */}
        <div className="flex ax-w-xl flex-col justify-center">
          <div className="flex max-w-full items-center justify-center gap-3">

            <img
              src="https://images.fillout.com/orgid-954521/flowpublicid-9pmqghzjjt/widgetid-default/2P52sY7rSJvGvfEPL1XLVa/pasted-image-1797241717195-ro634j03.png"
              alt="ПРАКТИКА"
              className="h-10 w-auto max-w-[40%] shrink-0 object-contain mix-blend-screen"
            />

            <p className="min-w-0 text-[13px] leading-snug text-white">
              — досвідчена рота ударних БпЛА, яка працює на Запорізькому напрямку.
            </p>

        </div>
      </div>

        {/* Main heading */}
        <h1 className="font-display mt-8 text-center text-3xl font-medium uppercase tracking-[0.25em] sm:text-4xl">
          Донат = Кава
        </h1>

        {/* Subtitle */}
        <p className="mt-3 text-center text-xs uppercase tracking-[0.3em] text-muted-foreground">
          Спешелті кава за підтримку підрозділу
        </p>

      </div>
    </header>
  );
}
function ThankYou({ onAgain }: { onAgain: () => void }) { return <div className="grid min-h-screen place-items-center bg-background px-4"><div className="max-w-md space-y-4 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground"><HeartHandshake className="h-8 w-8" /></div><h1 className="font-display text-3xl font-bold">Дякуємо за підтримку!</h1><p className="leading-relaxed text-muted-foreground">Ми отримали ваші побажання.<br />Після перевірки донату ми відправимо каву.</p><p className="font-semibold">Дякуємо, що підтримуєте нас!</p><p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><Truck className="h-4 w-4 shrink-0 text-accent" />Відправка посилок протягом 5 днів</p><Button variant="outline" onClick={onAgain}>Зробити ще один донат</Button></div></div>; }
