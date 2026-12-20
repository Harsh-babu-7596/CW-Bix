# Computer World — Design System (Master)

Source of truth for how the website and admin area look. Derived from the rules and data of
[UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (`ui-ux-pro-max` skill, read December 2026).
The tokens live in `client/src/styles/theme.css`; how to apply them in code is in `docs/FRONTEND.md`.

## 1. Product profile (from the dataset)

| | |
|---|---|
| Closest product type | **#55 Home Services** (repair, maintenance, emergency, licensed), with #31 Hyperlocal Services for the local angle |
| Landing pattern | **Trust & Authority + Conversion**: hero with credibility → proof → services → clear call to action |
| Style | **Flat Design + Accessible & Ethical**, secondary Minimalism & Swiss Style |
| Must have | Visible emergency contact (phone), certifications display |
| Anti-patterns | Hidden contact information, no certifications, complex 3D, decorative motion, shadows and gradients |

How the site meets the must-haves, using only verified facts (`client/src/config/business.ts`):

- **Phone** in the header on every page (icon on phones, full number where there is room), in the trust strip under the
  home hero, on each centre page's hero, and in the footer.
- **Certification**: the documented Epson listing ("Listed as an Epson Authorised Service Centre in Epson India's
  partner directory") as a badge on the home trust strip and the Epson hero. No other claims are made: the HP centre's
  authorisation stays empty until confirmed.

## 2. Colour

Palette from the dataset's Home Services row (trust blue, safety orange, slate), darkened where needed to reach the
Accessible & Ethical target of **7:1** for text. Verified with axe's enhanced-contrast (AAA) rule on every page.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `primary` | `#1E40AF` | buttons, links, selected states | white on it 8.7:1 |
| `primary-hover` / `deep` | `#1E3A8A` | dark sections, headings | 10.4:1 on white |
| `primary-soft` | `#DBEAFE` | pale fills; text on `deep` | 8.5:1 on `deep` |
| `accent` | `#9A3412` | **only** the main call to action ("Book…") | white on it 7.3:1 |
| `ink` | `#0F172A` | body text | 17.9:1 |
| `muted` | `#415166` | secondary text | 8.1:1 white, 7.4:1 `subtle` |
| `subtle` | `#EFF6FF` | tinted sections | |
| `line` | `#BFDBFE` | borders, dividers | |
| `field-border` | `#64748B` | form controls | 4.8:1 (controls need 3:1) |
| `danger` / `success` | `#B91C1C` / `#15803D` | errors / done | 6.5:1 / 5.0:1 |
| `epson` / `graphite` | `#1E3A8A` / `#1E293B` | centre identities | white 10.4:1 / 14.6:1 |

Deviation from the dataset: its accent is `#EA580C` with black text (5.9:1). We use the darker `#9A3412` with white
text to reach 7:1 and keep white button labels consistent.

### Dark mode

Same roles, lighter and softer tones (not an inverted palette), checked separately with the axe AAA rule on every page.
Switched by the moon/sun button in the header (inside the menu on phones, as a labelled switch) and in the admin sidebar;
remembered in the browser; with no choice made, the device setting is followed. Dark sections (heroes, footer) stay dark in both modes.

| Token | Dark value | Contrast |
|---|---|---|
| `surface` / `subtle` | `#0F172A` / `#131C31` | |
| `ink` | `#E2E8F0` | 14.5:1 |
| `muted` | `#A8B3C4` | 8.4:1 (8.0 on `subtle`) |
| `heading` | `#DBEAFE` | 14.6:1 |
| `primary` (links, buttons) | `#93C5FD` with `on-primary` `#0F172A` | 9.9:1 both ways |
| `danger` / `success` | `#FCA5A5` / `#86EFAC` | 9.4:1 / 12.7:1 |
| `deep` / `epson` (dark sections) | `#172554` | white 14.7:1 |
| `accent` | unchanged `#9A3412` | white 7.3:1 |

Role tokens that exist so both modes work: `heading` (heading text), `on-primary` (text on `primary`),
`tint` (pale fills without text). Never pair `bg-primary` with `text-white`; use `text-on-primary`.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Headings, buttons | **Figtree** (variable) | from the dataset pairing "Medical Clean": clean, accessible, trustworthy |
| Body | **Noto Sans** (variable) | same pairing |
| Hindi | **Noto Sans Devanagari** (variable) | the dataset has no Hindi pairing; following its multilingual rows (Noto fallback), this is our own choice |

Body 17px (≥16px rule), line height 1.65; headings 600–700 weight, balanced wrapping; Hindi headings get line height 1.4.
Self-hosted (no Google Fonts requests); only the Latin heading and body files are preloaded, Devanagari loads when used.
Prices, references, slot times and dashboard figures use tabular figures.

## 4. Shape, elevation, spacing

- Flat: **no shadows, no gradients**. Separation comes from 1px `line` borders, tinted sections and solid colour blocks.
- Radius: 6px controls (`--radius-control`), 8px panels (`--radius-panel`). Round only for the WhatsApp button and step numbers.
- Spacing on a 4px scale; sections 64px (phone) / 96px (desktop); content width 76rem.
- Touch targets at least 44×44px (buttons 48px), at least 8px apart.

## 5. Motion

Rule: one or two meaningful movements per view, 150–200ms, and nothing when the visitor asks for reduced motion.

Kept: printer paper feeding out in the home and centre heroes (inside `.art-live`); menu and WhatsApp panel fade;
product panel cross-fade; booking step slide (forward direction); progress bar fill; colour changes on hover.
Removed in the redesign: the 3D hero scene (three.js), tilting cards, scroll-linked line, rising sections,
moving circuit lines, and all other looping illustration animations.

## 6. Components

- **Buttons**: `.btn-accent` (one per screen, the booking action) · `.btn-primary` · `.btn-line` (outlined) ·
  `.btn-light` / `.btn-line-dark` on dark sections.
- **Cards**: white, 1px border, border turns `primary` on hover. No lift.
- **Forms**: visible labels, helper text below, errors below the field in red **with a "!" marker** (not colour alone),
  2px red border, connected with `aria-describedby`. Read-only fields are tinted and dashed (distinct from disabled).
- **Selection** (devices, dates, times, centres): filled `primary` plus a thicker border, and `aria-pressed`.
- **Header**: sticky, phone + dark-mode toggle + language + one orange "Book Appointment" (from 768px); links collapse into a full-screen menu below 1280px, where the dark-mode switch also sits on phones.

## 7. Pre-delivery checklist (from the skill, all checked for this redesign)

- [x] Contrast ≥ 4.5:1 everywhere, ≥ 7:1 for text, in light **and dark** mode (axe AAA rule: no violations on all public pages and admin, phone and desktop)
- [x] Visible 3px focus ring; skip link; keyboard flows unchanged
- [x] Touch targets ≥ 44px; no horizontal scroll from 320 to 1920px
- [x] SVG icons from one set (Lucide), decorative ones `aria-hidden`
- [x] Reduced motion respected; no layout shift (CLS 0)
- [x] Lighthouse on mobile and desktop: Performance 99–100, Accessibility 100, Best Practices 100, SEO 100
- [x] Same functionality: all 160 automated tests pass (website unit, server unit, API, browser incl. dark mode)

## 8. Page overrides

- [All public pages](pages/public.md): the tokens, fonts and shapes below now apply to the admin area only

If another page needs to differ, add `docs/design-system/pages/<page>.md`; its rules override this file for that page.
