import {
  PRODUCTS,
  GRIND_OPTIONS,
  orderSchema,
  orderTotal,
  productLabel
} from '../../apps/app/src/lib/products';

interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REFRESH_TOKEN: string;
  TURNSTILE_SECRET: string;
  ALLOWED_ORIGIN: string;
  SPREADSHEET_ID: string;
  DRIVE_FOLDER_ID: string;
}
const MAX_BYTES = 10 * 1024 * 1024;
const json = (value: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
const validType = (b: Uint8Array) => {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && [137,80,78,71,13,10,26,10].every((x,i) => b[i] === x)) return 'image/png';
  if (b.length >= 12 && new TextDecoder().decode(b.slice(0,4)) === 'RIFF' && new TextDecoder().decode(b.slice(8,12)) === 'WEBP') return 'image/webp';
  if (b.length >= 5 && new TextDecoder().decode(b.slice(0,5)) === '%PDF-') return 'application/pdf';
  return null;
};
async function token(env: Env) {
  const body = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.GOOGLE_REFRESH_TOKEN, grant_type: 'refresh_token' });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body });
  if (!r.ok) throw new Error('Google authentication failed');
  const result = await r.json() as { access_token: string };
  if (!result.access_token) throw new Error('Google token missing');
  return result.access_token;
}
async function googleJson(url: string, bearer: string, init: RequestInit) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${bearer}`, ...(init.headers || {}) } });
  if (!r.ok) {
    const errorBody = await r.text();

    console.error('Google API error', {
      status: r.status,
      endpoint: new URL(url).pathname,
      details: errorBody.slice(0, 1500),
    });

    throw new Error(`Google API failed (${r.status})`);
  }
  return r.json();
}
async function verifyTurnstile(secret: string, response: string, ip: string | null) {
  const body = new URLSearchParams({ secret, response });
  if (ip) body.set('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  if (!r.ok) return false;
  const v = await r.json() as { success: boolean };
  return v.success === true;
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin');
    const cors: Record<string, string> = { Vary: 'Origin' };
    if (origin === env.ALLOWED_ORIGIN) cors['Access-Control-Allow-Origin'] = origin;
    if (request.method === 'OPTIONS') return new Response(null, { status: origin === env.ALLOWED_ORIGIN ? 204 : 403, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
    if (new URL(request.url).pathname !== '/api/orders' || request.method !== 'POST') return json({ error: 'Not found' }, 404, cors);
    if (origin !== env.ALLOWED_ORIGIN) return json({ error: 'Origin not allowed' }, 403, cors);
    if (Number(request.headers.get('Content-Length') || 0) > MAX_BYTES + 100_000) return json({ error: 'File too large' }, 413, cors);
    try {
      const form = await request.formData();
      const file = form.get('proof');
      const raw = form.get('order');
      const captcha = form.get('turnstileToken');
      if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES || typeof raw !== 'string' || typeof captcha !== 'string') return json({ error: 'Invalid request or file exceeds 10 MB' }, 400, cors);
      if (!(await verifyTurnstile(env.TURNSTILE_SECRET, captcha, request.headers.get('CF-Connecting-IP')))) return json({ error: 'Verification failed' }, 403, cors);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const mime = validType(bytes);
      if (!mime) return json({ error: 'Only JPEG, PNG, WebP or PDF are accepted' }, 400, cors);
      const incoming = JSON.parse(raw);
      const parsed = orderSchema.safeParse({ ...incoming, proofUrl: 'https://drive.google.com/', proofName: file.name.slice(0,300) });
      if (!parsed.success) return json({ error: 'Invalid order details' }, 400, cors);
      const data = parsed.data;
      if (data.website) return json({ ok: true }, 200, cors);
      if (!PRODUCTS.some(p => (data.quantities[p.id] ?? 0) > 0)) return json({ error: 'Choose a product' }, 400, cors);
      if (Object.keys(data.quantities).some(id => !PRODUCTS.some(p => p.id === id))) return json({ error: 'Unknown product' }, 400, cors);
      const bearer = await token(env);
      const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' } as Record<string,string>)[mime];
      const metadata = { name: `donation_${new Date().toISOString().slice(0,10)}_${crypto.randomUUID()}.${extension}`, parents: [env.DRIVE_FOLDER_ID], description: `Submission ${data.submissionId}` };
      const boundary = `donation_${crypto.randomUUID()}`;
      const enc = new TextEncoder();
      const prefix = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`);
      const suffix = enc.encode(`\r\n--${boundary}--`);
      const uploadBody = new Uint8Array(prefix.length + bytes.length + suffix.length);
      uploadBody.set(prefix); uploadBody.set(bytes, prefix.length); uploadBody.set(suffix, prefix.length + bytes.length);
      const uploaded = await googleJson('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', bearer, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: uploadBody });
      const fileId = (uploaded as { id: string }).id;
      const proofUrl = `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;
      const selected = PRODUCTS.filter(p => (data.quantities[p.id] ?? 0) > 0);
      const grinding = selected.filter(p => p.beans).map(p => `${productLabel(p)} — ${data.grinds[p.id]?.option ?? GRIND_OPTIONS[0]}`).join('\n');
      const date = new Intl.DateTimeFormat('uk-UA', { timeZone: 'Europe/Kyiv', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
      const row = [date, ...PRODUCTS.flatMap(p => { const q = data.quantities[p.id] ?? 0; return p.beans ? [q, q > 0 ? (data.grinds[p.id]?.option === 'Так, змолоти' ? 'Змолоти' : 'В зернах') : ''] : [q]; }), selected.map(p => `${productLabel(p)} × ${data.quantities[p.id]}${p.beans ? ` (${data.grinds[p.id]?.option === 'Так, змолоти' ? 'змолоти' : 'в зернах'})` : ''}`).join('\n'), orderTotal(data.quantities, data.postcard), proofUrl, grinding, data.postcard, data.postcard === 'Так, з персональним підписом' ? data.postcardText ?? '' : '', data.fullName, data.phone, data.city, data.deliveryMethod, data.branchNumber];
      // Keep the original order columns. submissionId is appended for manual duplicate detection.
      row.push(data.submissionId);
      try {
        const appendResult = await googleJson(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(env.SPREADSHEET_ID)}/values/${encodeURIComponent("'Замовлення через форму'!A:AZ")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, bearer, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ values: [row] }) });
        try {
          const updatedRange = appendResult.updates.updatedRange;

          const match = updatedRange.match(/![A-Z]+(\d+):/);

          if (!match) {
            throw new Error('Cannot determine appended row');
          }

          const rowIndex = Number(match[1]) - 1;

          const spreadsheet = await googleJson(
            `https://sheets.googleapis.com/v4/spreadsheets/${env.SPREADSHEET_ID}?fields=sheets(properties(sheetId,title))`,
            bearer,
            { method: 'GET' }
          );

          const sheet = spreadsheet.sheets.find(
            (s: any) =>
              s.properties.title === 'Замовлення через форму'
          );

          if (!sheet) {
            throw new Error('Worksheet not found');
          }

          await googleJson(
            `https://sheets.googleapis.com/v4/spreadsheets/${env.SPREADSHEET_ID}:batchUpdate`,
            bearer,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                requests: [
                  {
                    repeatCell: {
                      range: {
                        sheetId: sheet.properties.sheetId,
                        startRowIndex: rowIndex,
                        endRowIndex: rowIndex + 1,
                        startColumnIndex: 0,
                        endColumnIndex: 26,
                      },
                      cell: {
                        userEnteredFormat: {
                          backgroundColor: {
                            red: 1,
                            green: 1,
                            blue: 1,
                          },
                        },
                      },
                      fields: 'userEnteredFormat.backgroundColor',
                    },
                  },
                ],
              }),
            }
          );
          } catch (error) {
            console.error('Failed to set row background', error);
      }
      } catch (err) {
        // Roll back the newly uploaded file if the sheet write fails.
        await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${bearer}` } }).catch(() => {});
        throw err;
      }
      return json({ ok: true }, 200, cors);
    } catch (err) {
      console.error('Order processing failed', err instanceof Error ? err.message : 'unknown');
      return json({ error: 'Не вдалося зберегти замовлення. Спробуйте ще раз.' }, 500, cors);
    }
  }
};
