import { publicFn, ZiteError } from 'zitejs/start';
import { integrations } from 'zitejs/integrations';
import { GRIND_OPTIONS, PRODUCTS, orderTotal, orderSchema, productLabel } from './products';

const SPREADSHEET_ID = '1QIaFUbPcPyO5G3zPSRRw62eeLtmHBRh2I9e9R3PmnW4';
const RANGE = "'Замовлення через форму'!A:Z";

export const submitOrder = publicFn({
  method: 'POST',
  description: 'Додає замовлення кави за донат у Google-таблицю «Практика покупці»',
})
  .validator(orderSchema)
  .handler(async ({ data }) => {
    if (data.website) return { ok: true };
    const selected = PRODUCTS.filter(p => (data.quantities[p.id] ?? 0) > 0);
    if (selected.length === 0) throw new ZiteError('BAD_REQUEST', 'Оберіть хоча б один продукт');

    const grinding = selected
      .filter(p => p.beans)
      .map(p => {
        const g = data.grinds[p.id] ?? { option: GRIND_OPTIONS[0] };
        const extra = '';
        return `${productLabel(p)} — ${g.option}${extra}`;
      })
      .join('\n');

    const date = new Intl.DateTimeFormat('uk-UA', { timeZone: 'Europe/Kyiv', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
    const row = [
      date,
      ...PRODUCTS.flatMap(p => {
        const q = data.quantities[p.id] ?? 0;
        if (!p.beans) return [q];
        const grind = q > 0 ? (data.grinds[p.id]?.option === 'Так, змолоти' ? 'Змолоти' : 'В зернах') : '';
        return [q, grind];
      }),
      selected
        .map(p => {
          const base = `${productLabel(p)} × ${data.quantities[p.id]}`;
          if (!p.beans) return base;
          return `${base} (${data.grinds[p.id]?.option === 'Так, змолоти' ? 'змолоти' : 'в зернах'})`;
        })
        .join('\n'),
      orderTotal(data.quantities, data.postcard),
      grinding,
      data.postcard,
      data.postcard === 'Так, з персональним підписом' ? data.postcardText ?? '' : '',
      data.fullName,
      data.phone,
      data.city,
      data.deliveryMethod,
      data.branchNumber,
      data.proofUrl,
    ];

    const { accessToken } = await integrations.get('googlesheets');
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(RANGE)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [row] }),
      },
    );
    if (!res.ok) {
      console.error('Sheets append failed', res.status, await res.text());
      throw new Error('Не вдалося зберегти замовлення. Спробуйте ще раз.');
    }
    return { ok: true };
  });
