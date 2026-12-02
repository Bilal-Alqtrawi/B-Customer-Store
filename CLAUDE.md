# dashboard-admin (Next.js 16): admin dashboard + customer store in ONE app

Run everything from this folder: `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` (Vitest). Deploy steps: `DEPLOY.md`.

Phase plan and working rules: `DESIGN.md`. Read it at the start of each phase, and mark the phase done when it's finished.

## Layout
- `src/app/(admin)/[locale]/dashboard|login`: admin UI. Own root layout, `globals.css` (shadcn tokens), next-intl messages in `messages/*.json`.
- `src/app/(store)/[locale]/...`: public storefront. Own root layout and CSS (`src/storefront/styles/store.css`). Only locales en/ar.
  - `(shop)/`: pages with navbar/footer. `(shop)/(private)/`: cart, checkout, wishlist, profile, orders (client-side ProtectedRoute, noindex).
  - `(bare)/`: auth, auth/callback, email-confirm (no navbar).
  - `products/[productId]`: server-rendered, metadata + JSON-LD, query prefetched into React Query.
- `src/storefront/`: all store code (components, features, hooks, services, ui, i18n/locales). Old Vite code ported as is.
  - `lib/router.tsx`: react-router-compatible shim over next/navigation. Adds the `/{locale}` prefix. Keep using `Link`, `useNavigate` from here.
  - `lib/store-i18n.ts` + `providers/StoreProviders.tsx`: i18next provider, language comes from the URL locale.
  - `lib/supabase.ts`: store clients use their own `storageKey` (never share a session with the admin).
- `src/app/robots.ts`, `src/app/sitemap.ts`: SEO.
- `src/proxy.ts` (Next 16 name for middleware; must live in `src/` because the app is in `src/app`): next-intl routing + guard for `/{locale}/dashboard` (needs a logged-in admin/staff) and `/{locale}/login`.

## Rules
- Never read `.env*`, `node_modules`, `.next`, `package-lock.json`.
- Store and admin styles must stay separate: do not import `store.css` in admin or `globals.css` in store.
- Store text lives in `src/storefront/i18n/locales/{en,ar}.json`. Admin text lives in `messages/`.
- Admin Supabase client is cookie-based (`@supabase/ssr`) so the middleware can see the session. Security is enforced by RLS (`public.is_admin()`), not only by UI.
- New files in TypeScript. Small components. Prefer server components unless hooks are needed.
- Env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SITE_URL.
