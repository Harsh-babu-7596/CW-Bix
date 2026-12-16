# Frontend guide (client/)

How the website and admin area are organised, and the rules to follow when changing them.

## Folder layout

```
client/src/
  main.tsx                 starts the app in the browser (imports styles/index.css first)
  entry-server.tsx         renders pages to HTML at build time (scripts/prerender.mjs)
  App.tsx                  the list of pages (routes)

  styles/                  global CSS only
    index.css              entry: fonts, Tailwind, then the files below
    theme.css              colours, font, radius (design tokens)
    base.css               element defaults: body, headings, focus ring
    components.css         shared classes: .wrap .band .btn .btn-* .field .link .skeleton
    animations.css         .a-* movement classes for the SVG illustrations
    print.css              print rules (.no-print)

  components/
    layout/                Header, Footer, WhatsAppButton, Logo, LangSwitch, Layout
    common/                Field, EnquiryForm, Location, ReachUs, Reveal, Tilt
    art/                   SVG illustrations (DeskArt, PrinterArt, ServiceArt, Circuit), HeroVisual, palette.ts
    routing/               ErrorBoundary, PageSkeleton, ScrollManager

  pages/                   one folder per page
    home/                  HomePage + one file per section (HeroSection, ServicesSection, ...)
    brand/                 BrandPage (Epson and HP) + its sections
    booking/               BookingPage, schema.ts, StepProgress, Choices, Slots, Confirmation, steps/*
    track/                 TrackPage, TrackResult
    not-found/             NotFoundPage

  admin/                   staff area at /admin (loaded only when opened)
    AdminApp.tsx           session check + admin routes
    admin.css              shared admin look: .admin-page .admin-input .admin-btn .admin-form ...
    api.ts                 admin API calls (cookie session + CSRF header)
    lib/                   format.ts (labels, dates, money), hooks.ts (useLoad, useAction)
    ui/                    Badge, Card, LabeledField, Loading, Message
    shell/                 Login, AdminShell (menu), useAdminHead
    dashboard/  appointments/  manage/

  config/                  verified business facts and the service catalogue (also used by server tests)
  i18n/                    English and Hindi text (en.ts, hi.ts must have the same keys; a test checks)
  lib/                     public API client, live site data, SEO tags, small helpers
  three/                   the optional 3D hero scene
```

**One component per file.** A component's styles live next to it with the same name: `Header.tsx` + `Header.css`.
A small group of tiny components may share one CSS file (`admin/ui/ui.css`, `components/routing/routing.css`).

## Styling rules

### 1. No Tailwind utilities in JSX: use named classes

```tsx
// Header.tsx
import './Header.css';
<header className="site-header on-dark">
  <div className="site-header__bar">…</div>
</header>
```

```css
/* Header.css */
@reference "../../styles/index.css";

.site-header { @apply sticky top-0 z-40 bg-navy text-white; }
.site-header__bar { @apply mx-auto flex h-18 max-w-[88rem] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8; }
```

- Every component CSS file starts with `@reference "<path>/styles/index.css";`. That gives it the theme and Tailwind's
  `@apply` without copying any CSS into the file.
- Inside `@apply` use Tailwind as usual, including breakpoints (`sm:`, `lg:`) and states (`hover:`).
  Plain CSS is fine too (`.faq-item__question::-webkit-details-marker { display: none; }`).
- Shared classes from `styles/components.css` (`btn`, `btn-primary`, `wrap`, `band`, `link`, `field`, `skeleton`)
  and the global helpers `on-dark` and `no-print` are used directly in JSX, next to the component's own class:
  `className="btn btn-primary site-header__book"`.

### 2. Naming: block, element, modifier

| Kind | Pattern | Example |
|---|---|---|
| Block (the component) | `name` | `.service-card` |
| Element (a part of it) | `name__part` | `.service-card__title` |
| Variant | `name--variant` | `.service-card--wide`, `.brand-hero--epson` |
| State set by code | `is-state` | `.is-active`, `.is-hidden`, `.is-full` |

Prefer ARIA attributes over state classes where they exist. They already describe the state and screen readers use them:
`.choice[aria-pressed="true"]`, `.slot-picker__slot[aria-checked="true"]`.

### 3. Variants that touch responsive values must restate the breakpoints

A variant selector (`.brand-hero--epson .brand-hero__art`) is more specific than the base rule. So a plain `h-72`
in it would also beat the base rule's `sm:h-96 lg:h-[28rem]`. Repeat the breakpoints in the variant:

```css
.brand-hero__art { @apply h-80 w-full sm:h-96 lg:h-[28rem]; }
.brand-hero--epson .brand-hero__art { @apply h-72 sm:h-96 lg:h-[28rem]; }   /* not just h-72 */
```

When two variants of the same specificity set the same property, the one written **later** in the file wins.
Comments mark the places where that order matters (`ServicesSection.css`, `TrackResult.css`).

### 4. Colours come from the theme

Add or change colours in `styles/theme.css`, then use them by name: `bg-sky`, `text-electric`, `border-field-border`.
Do not write hex values in component CSS, except one-off decorative ones (ink colours live in `components/art/palette.ts`).

### 5. One stylesheet in the build

`vite.config.ts` sets `cssCodeSplit: false`, so all component CSS is bundled into one file linked from every prerendered page.
Pages therefore render styled before any JavaScript runs, and still render styled with JavaScript off. Keep it that way.

## Common tasks

**Change some text:** edit `src/i18n/en.ts` and the same key in `src/i18n/hi.ts`.

**Change a colour or font:** `src/styles/theme.css`.

**Add a section to the home page:** create `pages/home/MySection.tsx` + `MySection.css`, then add `<MySection />` in `HomePage.tsx`.

**Add a public page:**
1. Create `pages/my-page/MyPage.tsx` (default export) + `MyPage.css`.
2. Add a lazy import and a `<Route>` in `App.tsx`.
3. Add its title and description to `seo` in `i18n/en.ts` and `i18n/hi.ts`, and the path to `publicRoutes` in `lib/seo.ts`,
   so it is prerendered and appears in the sitemap.

**Add an admin screen:**
1. Create it under `admin/<area>/` using `Card`, `LabeledField`, `Message`, `useLoad`, `useAction` and the
   `.admin-*` classes from `admin.css`.
2. Add a `<Route>` in `admin/AdminApp.tsx` and a menu entry in `admin/shell/AdminShell.tsx`.

**Add a booking step or field:** the fields and their validation are in `pages/booking/schema.ts`
(`bookingSchema` and `stepFields`); each step's form is in `pages/booking/steps/`.

## Checking a change

```bash
npm --prefix client run dev          # http://127.0.0.1:5173 (needs the server), or run dev:mock for fake data
npm run check                        # type check, lint, unit tests
cd e2e && npx playwright test        # browser tests (see docs/CI-CD.md)
```

To build somewhere other than `client/dist` (for example while the live site serves `dist`):
`CW_OUT_DIR=/some/folder npm --prefix client run build`, then start the server with `CLIENT_DIR=/some/folder`.
