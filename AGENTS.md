<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# E-Commerce Project Guidelines

## Folder Structure

```
oss-next/
├── app/                          # Next.js App Router — routes only
│   ├── (market)/                 # Public storefront route group
│   │   ├── (home)/               # Homepage
│   │   ├── products/
│   │   │   └── [slug]/           # Product detail page
│   │   ├── cart/
│   │   ├── checkout/
│   │   └── account/
│   │       └── orders/
│   ├── admin/                    # Admin dashboard — allowlisted logged-in users only
│   │   ├── layout.tsx            # Sidenav shell + the render-time half of the gate
│   │   ├── page-configurator/    # Per-page SEO overrides (title, meta, OG, scripts)
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── orders/
│   │   └── customers/
│   └── api/                      # Route Handlers
│       ├── products/
│       ├── cart/
│       ├── orders/
│       └── webhooks/             # Payment provider webhooks (e.g. Stripe)
│
├── components/                   # Shared React components (NOT route-specific)
│   ├── ui/                       # Primitive/base components: Button, Input, Badge, Modal
│   ├── layout/                   # Header, Footer, Nav, Sidebar, Breadcrumb
│   ├── product/                  # ProductCard, ProductGrid, ProductDetail, ProductImages
│   ├── cart/                     # CartDrawer, CartItem, CartSummary
│   └── checkout/                 # CheckoutForm, OrderSummary, PaymentStep
│
├── context/                      # React Context providers
│   ├── CartContext.tsx
│   ├── AuthContext.tsx
│   └── WishlistContext.tsx
│
├── hooks/                        # Custom React hooks
│   ├── useCart.ts
│   ├── useAuth.ts
│   ├── useProduct.ts
│   └── useWishlist.ts
│
├── lib/                          # Utilities and third-party wrappers
│   ├── utils.ts                  # General helpers (cn(), slugify(), etc.)
│   ├── formatters.ts             # Currency, date, number formatters
│   ├── validators.ts             # Zod schemas / form validation
│   └── constants.ts              # App-wide magic values
│
├── actions/                      # Next.js Server Actions (mutations)
│   ├── cart.ts
│   ├── order.ts
│   ├── auth.ts
│   └── product.ts
│
├── services/                     # Data-fetching / external API layer (reads)
│   ├── product.service.ts
│   ├── order.service.ts
│   └── user.service.ts
│
├── types/                        # TypeScript type & interface definitions
│   ├── product.ts
│   ├── cart.ts
│   ├── order.ts
│   ├── user.ts
│   └── index.ts                  # Re-exports everything
│
├── config/                       # Static app configuration
│   ├── site.ts                   # Site name, URL, SEO defaults
│   └── routes.ts                 # Typed route path constants
│
└── public/
    ├── images/
    └── icons/
```

### Rules
- `app/` holds **only** route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, route handlers). No shared logic.
- Route-specific components that are **not** reused elsewhere live co-located inside their route folder (e.g. `app/(market)/checkout/_components/`).
- `components/` is for components shared across two or more routes.
- Never import from `app/` into `components/`, `lib/`, `hooks/`, etc. — dependency flows inward only.
- Everything under `app/admin/` requires an **admin session**: a signed, httpOnly cookie issued by `/api/auth/login` only when the backend authenticated the credentials *and* the returned identity is an **owner** (`ADMIN_OWNERS`, `config/adminAccess.ts`, server-only) or on the **access list** owners edit in Admin → Admin Access (Redis, `lib/adminAccess.ts`). Anyone else — logged out, or logged in but not listed — gets a real 404, never a redirect or a permission message. A local `next dev` box is open (and read-only on the access list, since it shares Redis with production); preview deploys and production both require the cookie.
- The admin layout, actions and handlers re-check the person against the list on every request (`lib/adminGuard.ts`), so a removal takes effect at once; an open admin tab leaves within 30 s (`AdminSessionWatch`). Owners are the fallback when Redis is down. Never import `config/adminAccess.ts` from client code: the usernames would ship in the site's JavaScript.
- Store admins (owners and the list) can't reset or change their password through this app: the lost-password, reset-password and change-password routes refuse them with a "contact your administrator" message.
- Three layers enforce it, and all three are load-bearing: `proxy.ts` 404s the `/admin` prefix before anything renders, `app/admin/layout.tsx` refuses to render, and each admin Server Action re-checks (a form's POST target is its own endpoint — a layout gate does not cover it). Gate logic lives in `lib/admin.ts` (+ `lib/adminSession.ts` for the cookie, `lib/adminGuard.ts` for the Server Component/Action side, `lib/adminAccess.ts` for who is on the list).
- `ADMIN_SESSION_SECRET` must be set in every non-local environment or no admin session can be issued or verified there. Rotating it signs every admin out immediately.
- Never gate anything on the `isLoggedIn` cookie: it is `httpOnly: false` by design, so any visitor can set it.

---

## Naming Conventions

### Files & Folders
| Kind | Convention | Example |
|---|---|---|
| Route folders | `kebab-case` | `products/`, `order-history/` |
| Component files | `PascalCase.tsx` | `ProductCard.tsx` |
| Hook files | `camelCase.ts` prefixed `use` | `useCart.ts` |
| Utility / lib files | `camelCase.ts` | `formatters.ts` |
| Server action files | `camelCase.ts` | `cart.ts` |
| Service files | `camelCase.service.ts` | `product.service.ts` |
| Type files | `camelCase.ts` | `product.ts` |
| Context files | `PascalCase.tsx` | `CartContext.tsx` |

### Code Identifiers
| Kind | Convention | Example |
|---|---|---|
| React components | `PascalCase` named export | `export function ProductCard() {}` |
| Custom hooks | `camelCase`, `use` prefix | `export function useCart() {}` |
| Context object | `PascalCase`, `Context` suffix | `export const CartContext` |
| Context provider | `PascalCase`, `Provider` suffix | `export function CartProvider() {}` |
| Server actions | `camelCase`, verb-first | `addToCart`, `placeOrder`, `deleteProduct` |
| Service functions | `camelCase`, verb-first | `fetchProducts`, `getOrderById` |
| TypeScript types | `PascalCase` | `type Product`, `type CartItem` |
| TypeScript interfaces | `PascalCase`, no `I` prefix | `interface CheckoutFormData` |
| Constants (fixed values) | `SCREAMING_SNAKE_CASE` | `MAX_CART_ITEMS`, `FREE_SHIPPING_THRESHOLD` |
| Config objects / enums | `PascalCase` | `OrderStatus`, `SiteConfig` |
| CSS class helpers | `cn()` from `lib/utils.ts` via `clsx` + `tailwind-merge` |

### Component Rules
- One component per file. File name = component name.
- Use **named exports** only — no default exports for components (makes refactoring and auto-import reliable).
- Props types are defined inline above the component as `type Props = { ... }` or `interface Props`.
- Server Components are the default; add `'use client'` only when the component needs browser APIs, event handlers, or React state/effects.

### Import Order (enforced by ESLint)
1. React / Next.js core
2. Third-party packages
3. Internal aliases (`@/components`, `@/lib`, etc.)
4. Relative imports (`./`, `../`)
5. Types (`import type ...`)

### Path Aliases (configure in `tsconfig.json`)
```jsonc
{
  "paths": {
    "@/components/*": ["components/*"],
    "@/lib/*":        ["lib/*"],
    "@/hooks/*":      ["hooks/*"],
    "@/context/*":    ["context/*"],
    "@/actions/*":    ["actions/*"],
    "@/services/*":   ["services/*"],
    "@/types/*":      ["types/*"],
    "@/config/*":     ["config/*"]
  }
}
```

---

## State Management
- **Server state** (products, orders, user data): fetch in Server Components or via `services/`; cache with `'use cache'` + `cacheTag`.
- **UI/client state** (cart, wishlist, modals): React Context in `context/` for global; `useState`/`useReducer` locally.
- Add a dedicated state library (Zustand, Jotai) only if Context performance becomes a measurable problem.

## Data Flow
```
Server Component  →  services/  →  external API / DB  →  'use cache' + cacheTag
Client Component  →  actions/   →  server mutation    →  updateTag / revalidateTag
Client Component  →  context/   →  local UI state
```

---

## Performance, SEO & Quality Non-Negotiables

These rules apply to **every query and every file** — do not wait to be asked.

### 1. Core Web Vitals — always a priority
- LCP: `<Image priority>` on every above-the-fold image. Never use `<img>`.
- CLS: explicit `width`/`height` on all media; use `next/font` — never `<link>` for fonts.
- INP: keep Client Components small and interaction handlers lightweight.

### 2. PageSpeed / Performance
- **`cacheComponents: true` is enabled** — use `'use cache'` on every async data function and async page/component.
- Choose `cacheLife` profile based on how often data changes: `'seconds'` for inventory, `'minutes'` for prices, `'hours'` for product details, `'days'` for static content.
- Wrap uncached async sections in `<Suspense>` with skeleton fallbacks — never block the whole page on one slow fetch.
- Tree-shake all imports (`import { x } from 'pkg'`, never `import pkg from 'pkg'`).
- Third-party scripts only via `next/script` with `strategy="lazyOnload"` unless critical.
- Avoid `force-dynamic` except for pages that truly require per-request data (cart, checkout, account).

### 3. SEO — every page
- Every `page.tsx` **must** export `metadata` or `generateMetadata`. Minimum fields: `title`, `description`, `canonical` (via `alternates.canonical`), `openGraph.images`.
- Product, category, and homepage pages must include a `<script type="application/ld+json">` with appropriate JSON-LD schema (Product, BreadcrumbList, Organization).
- Always use `<Link>` from `next/link` for internal navigation — never raw `<a>`.
- Use semantic HTML: `<main>`, `<nav>`, `<header>`, `<footer>`, `<article>`, `<section>` — never `<div>` for structural landmarks.

### 4. Server Components by default
- Every component is a Server Component unless it needs browser APIs, event handlers, or React state/effects.
- Add `'use client'` only when necessary. Prefer splitting: keep the data-fetching shell as a Server Component and push `'use client'` to the smallest possible leaf.

### 5. Images
- Always `next/image`. Required props: `src`, `alt`, `width`, `height`. Add `priority` to the LCP image on each page.

### 6. Fonts
- Always `next/font/google` or `next/font/local`. Never `<link rel="stylesheet">` for fonts.

### 7. Metadata
- Every `page.tsx` exports `metadata` (static) or `generateMetadata` (dynamic).
- `generateMetadata` must not block the page — fetch metadata in parallel with page data using `Promise.all`.

### 8. Structured Data (JSON-LD)
- Homepage: `Organization` + `WebSite` with `SearchAction`.
- Product page: `Product` with `offers`, `aggregateRating`.
- Category/listing page: `BreadcrumbList`.
- Implement via a `<JsonLd>` Server Component in `components/shared/JsonLd.tsx`.

### 9. Rendering strategy
- Default: static or ISR via `'use cache'` + `cacheLife`.
- Dynamic (`force-dynamic` or no cache): only cart, checkout, account pages.
- Prefer tag-based revalidation over path-based (`revalidateTag` / `updateTag` > `revalidatePath`).

### 10. Navigation
- `<Link>` from `next/link` for all internal routes.
- Route path strings live in `config/routes.ts` as typed constants — never hard-code paths inline.
- **Public page URLs end in `/`** (`lib/trailingSlash.ts`, since 2026-12-02). `proxy.ts` 308s a page load without it; `/api/`, `/admin/`, Next internals and files are never redirected. Canonicals get the slash from Next (`trailingSlash: true`); build absolute URLs with `absoluteUrl()` (adds it) and links with the `ROUTES` builders (`PRODUCT()`, `BLOG()`, `ALL_CITY()`… return it). Plain `ROUTES` constants have no slash because code compares and prefixes them; a link to one costs a redirect, so prefer `withTrailingSlash(ROUTES.X)` in new `href`s.

### 11. Suspense
- Every async component that streams at request time must be wrapped in `<Suspense fallback={<Skeleton />}>`.
- Skeleton dimensions must match the final content to prevent CLS.

### 12. Semantic HTML
- Use structural elements (`<main>`, `<nav>`, `<header>`, `<footer>`, `<section>`, `<article>`) instead of generic `<div>` for layout landmarks.
- All interactive elements must be focusable and have `aria-label` when the visible label is insufficient.

### 13. Scripts
- `next/script` with `strategy="lazyOnload"` for analytics, chat widgets, and other non-critical third-party scripts.

### 14. Page and section width — every new page
- **Horizontal gutter: `px-[5%]`, full width.** The navbar, footer and every page use it, so content edges line up with the header at every screen size. Never a page-level `container`, `max-w-*` + `mx-auto` or `px-4 sm:px-6` wrapper.
- **Each full-width section owns its background and its gutter:** `<section className="bg-… dark:bg-… px-[5%] py-…">`. The background runs edge to edge; the content sits inside the gutter.
- **Narrower content inside the gutter is fine** where it reads better (a form, a centred heading block): put `max-w-*` on that inner element, never on the page wrapper.
- **Background in both schemes.** The site's `body` stays light in dark mode, so any section or page that uses `dark:` text colours must set its own `dark:bg-*`, or the text lands on white.
- **A page that paints one background for its whole content** puts `page-fill` on its outer wrapper (`app/globals.css`): on a short page in a tall window it then reaches the footer instead of leaving a white band above it.

---

## Caching Conventions

> **This project uses Next.js 16 Cache Components (`cacheComponents: true`).  
> Do NOT use `unstable_cache` — it is superseded by the `'use cache'` directive.**
>
> **One exception, deliberate (2026-10-20):** `getCachedOrderTotal` (services/order.service.ts) and
> `getDeliveryRates` (services/delivery.service.ts) use `unstable_cache`. Both cache backend pricing calls,
> which can each cost a paid Google lookup, and the backend's rate-limit checklist requires every such call to
> name the visitor it is made for (Bearer, or `Api-Key` + `X-Client-IP`). `'use cache'` puts everything the
> function receives — closures included — into the cache key, so naming the visitor would make the cache per
> visitor. `unstable_cache` keys on its arguments and `keyParts` only, so the question is the key while the
> visitor rides in the closure: one shared answer, and every miss still sent as a real visitor. Do not extend
> this to anything else without the same reason.

### Pattern for every async data function
```ts
import { cacheLife, cacheTag } from 'next/cache';
import { CACHE_TAGS } from '@/config/cache';

export async function getProducts() {
  'use cache';
  cacheLife('hours');
  // Always include CACHE_TAGS.ALL so revalidateAll() reaches this function
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS);
  return db.query('SELECT * FROM products');
}
```

### Cache tags — defined in `config/cache.ts`
| Tag constant | Value | Scope |
|---|---|---|
| `CACHE_TAGS.ALL` | `'store'` | **Global** — revalidating this busts everything |
| `CACHE_TAGS.PRODUCTS` | `'products'` | All product data |
| `CACHE_TAGS.CATEGORIES` | `'categories'` | Category/navigation data |
| `CACHE_TAGS.HOMEPAGE` | `'homepage'` | Homepage-specific content |
| `CACHE_TAGS.PAGES` | `'pages'` | Converted WordPress pages (Django pages API) |
| `CACHE_TAGS.SEO` | `'seo'` | Per-page SEO overrides from the admin Page Configurator |
| `CACHE_TAGS.RENTAL_PAGE` | `'rental-page'` | The rental page's template (Admin → Rental Page) |
| `CACHE_TAGS.RENTAL_TOP_BAR` | `'rental-top-bar'` | The rental page's top bar; the site layout reads it, so it is on every page (refresh in the background) |
| `CACHE_TAGS.FOR_SALE_PAGE` | `'for-sale-page'` | The for-sale page's template (Admin → For-Sale Page) |
| `CACHE_TAGS.FOR_SALE_TOP_BAR` | `'for-sale-top-bar'` | The for-sale page's top bar; the site layout reads it, so it is on every page (refresh in the background) |
| `CACHE_TAGS.PDP_MEDIA` | `'pdp-media'` | Shipping-container photos, video images and spec sheets set in Admin → Container Media |
| `CACHE_TAGS.PRICING` | `'pricing'` | Every delivery figure (product page, quote page) and cart/checkout totals; the backend sends it to `/api/revalidate` when rates or prices change |
| `CACHE_TAGS.ORDERS` | `'orders'` | Order data |
| `CACHE_TAGS.USERS` | `'users'` | User/session data |

### Revalidating caches

**From a Server Action (mutation):**
```ts
import { updateTag } from 'next/cache';   // immediate — user sees their change
import { revalidateTag } from 'next/cache'; // stale-while-revalidate — background refresh

// Bust a specific domain
updateTag(CACHE_TAGS.PRODUCTS);

// Bust everything at once
import { revalidateAll } from '@/actions/cache';
await revalidateAll();
```

**From a webhook / external trigger:**
```
POST /api/revalidate
Headers: x-revalidate-token: <REVALIDATE_SECRET>
Body: { "tag": "products" }    → busts products only
Body: { "tags": ["page:/shipping-container-faqs"] } → refreshes just those WordPress pages
Body: { "tag": "store" }       → busts everything (CACHE_TAGS.ALL), explicitly
Body: {}                        → 400 (it used to purge everything)
```

### When to use `updateTag` vs `revalidateTag`
| | `updateTag` | `revalidateTag` |
|---|---|---|
| Where | Server Actions only | Server Actions + Route Handlers |
| Behavior | Immediate expiry | Stale-while-revalidate |
| Use when | User must see their own change immediately | Background refresh is acceptable |
