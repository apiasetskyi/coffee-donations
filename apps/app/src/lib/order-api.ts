import type { FormState } from './draft';

// Set this in the frontend build environment; never put Google credentials here.
const API_URL = import.meta.env.VITE_ORDER_API_URL as string | undefined;
export async function submitOrderDirect(state: FormState, proof: File, turnstileToken: string) {
  if (!API_URL) throw new Error('VITE_ORDER_API_URL is not configured');
  const form = new FormData();
  form.set('order', JSON.stringify(state));
  form.set('proof', proof);
  form.set('turnstileToken', turnstileToken);
  const res = await fetch(`${API_URL.replace(/\/$/, '')}/api/orders`, { method: 'POST', body: form });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Submission failed');
  return res.json() as Promise<{ok: true}>;
}
