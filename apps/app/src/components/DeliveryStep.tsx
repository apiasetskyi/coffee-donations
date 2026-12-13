import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { DELIVERY_OPTIONS } from '../lib/products';
import type { FormState } from '../lib/draft';
import { ChoiceGroup, Field, StepHeading } from './ui-bits';

type Props = { state: FormState; update: (p: Partial<FormState>) => void; errors: Record<string, string> };

export function DeliveryStep({ state, update, errors }: Props) {
  const err = (k: string) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${k}-error` } : {});
  return (
    <div className="space-y-6">
      <StepHeading title="Доставка">Відправляємо Новою Поштою.</StepHeading>
      <Field id="fullName" label="Ім'я та прізвище" error={errors.fullName}>
        <Input id="fullName" autoComplete="name" value={state.fullName} onChange={e => update({ fullName: e.target.value })} {...err('fullName')} />
      </Field>
      <Field id="phone" label="Номер телефону" error={errors.phone} hint="Наприклад: +380731111111">
        <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+380731111111" value={state.phone} onChange={e => update({ phone: e.target.value })} {...err('phone')} />
      </Field>
      <Field id="city" label="Населений пункт" error={errors.city}>
        <Input id="city" autoComplete="address-level2" placeholder="м. Лозова, Харківська область" value={state.city} onChange={e => update({ city: e.target.value })} {...err('city')} />
      </Field>
      <ChoiceGroup name="deliveryMethod" legend="Спосіб доставки" options={DELIVERY_OPTIONS} value={state.deliveryMethod} onChange={v => update({ deliveryMethod: v })} error={errors.deliveryMethod} />
      <Field id="branchNumber" label={state.deliveryMethod === 'Поштомат Нової Пошти' ? 'Номер поштомата' : 'Номер відділення або поштомата'} error={errors.branchNumber}>
        <Input id="branchNumber" placeholder='наприклад: "відділення 450" або "поштомат 1488"' value={state.branchNumber} onChange={e => update({ branchNumber: e.target.value })} {...err('branchNumber')} />
      </Field>
      <Field id="deliveryComment" label="Додатковий коментар" optional>
        <Textarea id="deliveryComment" rows={3} value={state.deliveryComment} onChange={e => update({ deliveryComment: e.target.value })} />
      </Field>
    </div>
  );
}
