import { useEffect, useRef } from 'react';

declare global { interface Window { turnstile?: { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void; reset: (id: string) => void } } }
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
export function TurnstileBox({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SITE_KEY) return;
    let active = true;
    let widget: string | undefined;
    const render = () => {
      if (active && ref.current && window.turnstile && !widget) widget = window.turnstile.render(ref.current, { sitekey: SITE_KEY, callback: onToken, 'expired-callback': () => onToken(''), 'error-callback': () => onToken('') });
    };
    if (!document.querySelector('script[data-turnstile]')) {
      const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.defer = true; s.dataset.turnstile = 'true'; document.head.appendChild(s);
    }
    const interval = window.setInterval(render, 150);
    render();
    return () => { active = false; clearInterval(interval); if (widget && window.turnstile) window.turnstile.remove(widget); };
  }, [onToken]);
  return <div><div ref={ref} />{!SITE_KEY && <p role="alert" className="text-sm text-destructive">Не налаштовано VITE_TURNSTILE_SITE_KEY.</p>}</div>;
}
