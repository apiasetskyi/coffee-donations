import { z } from 'zod';

export const PRODUCTS = [
  { id: 'ethiopiaDripsQty', name: 'Дріпи Ефіопія', pack: '10 дріп-пакетів по 12 г', price: 500, flavor: 'чорний чай, яблуко, слива, цитрусовий льодяник', beans: false },
  { id: 'colombiaDecafDripsQty', name: 'Дріпи Колумбія без кофеїну', pack: '10 дріп-пакетів по 12 г', price: 500, flavor: 'темний шоколад, какао, смородина', beans: false },
  { id: 'ethiopiaFilter250gQty', name: 'Ефіопія під фільтр', pack: '250 г', price: 500, beans: true },
  { id: 'ethiopiaFilter1000gQty', name: 'Ефіопія під фільтр', pack: '1000 г', price: 2000, beans: true },
  { id: 'colombiaFilter250gQty', name: 'Колумбія під фільтр', pack: '250 г', price: 500, beans: true },
  { id: 'colombiaFilter1000gQty', name: 'Колумбія під фільтр', pack: '1000 г', price: 2000, beans: true },
  { id: 'burundiEspresso250gQty', name: 'Бурунді під еспресо', pack: '250 г', price: 375, beans: true },
  { id: 'burundiEspresso1000gQty', name: 'Бурунді під еспресо', pack: '1000 г', price: 1500, beans: true },
] as const satisfies readonly { id: string; name: string; pack: string; price: number; flavor?: string; beans: boolean }[];

export type ProductId = (typeof PRODUCTS)[number]['id'];
export const productLabel = (p: (typeof PRODUCTS)[number]) => `${p.name}, ${p.pack}`;

export const GRIND_OPTIONS = ['Ні, залишити в зернах', 'Так, змолоти'] as const;
export const POSTCARD_OPTIONS = ['Ні', 'Так, універсальну', 'Так, з персональним підписом'] as const;
export const DELIVERY_OPTIONS = ['Відділення Нової Пошти', 'Поштомат Нової Пошти'] as const;
export const DONATION_URL = 'https://send.monobank.ua/jar/9ECWbymu3B';

export const PHONE_RE = /^\+380\d{9}$/;
export const normalizePhone = (v: string) => {
  const d = v.replace(/[^\d+]/g, '');
  if (/^0\d{9}$/.test(d)) return '+38' + d;
  if (/^380\d{9}$/.test(d)) return '+' + d;
  return d;
};

export const quantitiesSchema = z.record(z.string(), z.number().int().min(0).max(100));

export const minDonation = (q: Record<string, number>) =>
  PRODUCTS.reduce((sum, p) => sum + (q[p.id] ?? 0) * p.price, 0);

export const orderSchema = z.object({
  submissionId: z.string().min(1).max(100),
  quantities: quantitiesSchema,
  grinds: z.record(z.string(), z.object({ option: z.enum(GRIND_OPTIONS), other: z.string().max(300).optional() })),
  postcard: z.enum(POSTCARD_OPTIONS),
  postcardText: z.string().max(1000).optional(),
  orderComment: z.string().max(2000).optional(),
  proofUrl: z.string().url(),
  proofName: z.string().max(300),
  fullName: z.string().trim().min(2).max(200),
  phone: z.string().regex(PHONE_RE),
  city: z.string().trim().min(2).max(200),
  deliveryMethod: z.enum(DELIVERY_OPTIONS),
  branchNumber: z.string().trim().min(1).max(50),
  deliveryComment: z.string().max(2000).optional(),
  website: z.string().optional(),
});
export type OrderInput = z.infer<typeof orderSchema>;

export const POSTCARD_PRICE = 50;
export const orderTotal = (q: Record<string, number>, postcard: string) =>
  minDonation(q) + (postcard && postcard !== 'Ні' ? POSTCARD_PRICE : 0);

export const formatUAH = (n: number) => `${n.toLocaleString('uk-UA')} грн`;
