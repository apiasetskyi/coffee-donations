# Praktyka Coffee Donations: frontend preparation

This is a **supplement** to the earlier migration patch, not a complete standalone website. The complete repository source was not available in this session.

1. Replace bracketed placeholders in `privacy.html` with truthful details and save as `apps/app/public/privacy.html` (or the equivalent public-assets folder in the final frontend build).
2. Keep the privacy URL publicly reachable at `https://YOUR-SITE.pages.dev/privacy.html`; use the same domain's root URL as the Google OAuth homepage.
3. Add a visible link to `/privacy.html` from the form footer and a short data-processing notice beside final submission.
4. Migrate header assets from images.fillout.com into your own `public/assets` directory and update references in `index.tsx`.
5. Preserve original UI components, styles, and product logic from the GitHub repository. The earlier patch replaces the Zite upload and order submission paths, but the Zite-specific Vite config and packages still need adaptation and a real build test.
6. Deploy a staging frontend to Cloudflare Pages, then configure OAuth branding URLs. Do not accept real customer submissions until the Google token, Turnstile, and server-side validation are tested.
7. The backend patch is not yet production-hardened: implement strict idempotency and rate limits, confirm folder permissions, and verify OAuth scopes.

Privacy text is a working draft, not a legal compliance determination. Confirm the responsible organization, contact, and retention period before publication.
