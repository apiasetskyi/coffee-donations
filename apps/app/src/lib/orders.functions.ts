import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { GRIND_OPTIONS, PRODUCTS, minDonation, orderSchema, productLabel } from './products';

export const submitOrder = publicFn({
  method: 'POST',
  description: 'Зберігає замовлення кави за донат',
})
  .validator(orderSchema)
  .handler(async ({ data }) => {
    if (data.website) return { ok: true };
    const selected = PRODUCTS.filter(p => (data.quantities[p.id] ?? 0) > 0);
    if (selected.length === 0) throw new ZiteError('BAD_REQUEST', 'Оберіть хоча б один продукт');
    const total = minDonation(data.quantities);

    const grinding = selected
      .filter(p => p.beans)
      .map(p => {
        const g = data.grinds[p.id] ?? { option: GRIND_OPTIONS[0] };
        const extra = g.option === 'Інший помел' && g.other ? `: ${g.other}` : '';
        return `${productLabel(p)} — ${g.option}${extra}`;
      })
      .join('\n');

    const qty = Object.fromEntries(PRODUCTS.map(p => [p.id, data.quantities[p.id] ?? 0]));
    await zite.coffeeOrders.bulkCreate({
      matchOn: ['submissionId'],
      records: [
        {
          submissionId: data.submissionId,
          status: 'Нове',
          fullName: data.fullName,
          ...qty,
          orderSummary: selected.map(p => `${productLabel(p)} × ${data.quantities[p.id]}`).join('\n'),
          minimumDonation: total,
          grindingPreferences: grinding,
          postcard: data.postcard,
          postcardText: data.postcard === 'Так, з персональним підписом' ? data.postcardText ?? '' : '',
          orderComment: data.orderComment ?? '',
          donationProof: [{ url: data.proofUrl, filename: data.proofName }],
          phone: data.phone,
          city: data.city,
          deliveryMethod: data.deliveryMethod,
          branchNumber: data.branchNumber,
          deliveryComment: data.deliveryComment ?? '',
        },
      ],
    });
    return { ok: true };
  });
