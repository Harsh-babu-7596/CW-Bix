# Computer World — System design

A website, booking system and staff admin area for a computer and printer shop in Bhind, with an Epson
service centre and an HP printer service. It is built to run on one small machine (a shop PC, a cheap VPS or
an Android phone), with Cloudflare Tunnel putting it on the internet.

## 1. The whole picture

```mermaid
flowchart LR
  subgraph Internet
    C[Customer's phone or PC]
    S[Staff browser]
  end
  CF[Cloudflare edge<br/>HTTPS, DDoS protection,<br/>optional Access for /admin]
  subgraph Shop machine["Shop machine (PC, VPS or Android/Termux)"]
    T[cloudflared<br/>outbound tunnel only]
    subgraph Node["Node.js process :3000 on 127.0.0.1"]
      ST[Static files<br/>client/dist]
      API[Express /api<br/>public + admin routes]
    end
    DB[(MySQL / MariaDB<br/>127.0.0.1:3306)]
    BK[[Backups<br/>~/.computer-world/backups]]
  end
  C -->|HTTPS| CF
  S -->|HTTPS| CF
  CF <-->|tunnel| T
  T --> ST
  T --> API
  API --> DB
  DB -. npm run db:backup .-> BK
```

**Nothing on the machine listens on a public address.** `cloudflared` makes an outbound connection to Cloudflare,
the Node server binds to `127.0.0.1`, and MySQL binds to `127.0.0.1` too. So no router ports are opened, and the
database cannot be reached from the internet.

**One process serves everything.** Express serves the built website and the API on the same origin, which
removes CORS entirely and lets the admin cookie be `SameSite=Strict`.

## 2. Components

| Part | Technology | Job |
|---|---|---|
| Public pages | React 19 + TypeScript, prerendered to HTML at build time | Home, Epson centre, HP centre, booking, tracking, 404. Readable with JavaScript off; Hindi/English switch; flat design per docs/design-system/MASTER.md. |
| Admin app | Same React bundle, loaded only under `/admin` (separate chunk) | Dashboard, appointments, walk-ins, enquiries, products, services, centres and hours, holidays, settings. |
| API | Express 5, zod validation, helmet, express-rate-limit | Public: site data, availability, booking, tracking, enquiries. Admin: everything above, behind a session. |
| Database | MySQL 8 / MariaDB 10.4+, InnoDB, utf8mb4 | Source of truth. All times stored in UTC; slot dates/times are India time. |
| Scripts | Node | `setup`, `admin:create`, `db:migrate`, `db:backup`, `db:restore`. |
| Tunnel | cloudflared | HTTPS and a public hostname without opening ports. |

### Code layout

`client/` is the frontend and `server/` the backend; they share no code and talk only through `/api`. `legacy-site/` is the old demo and is not used.

```
client/
  src/styles/        global CSS: theme tokens, base, shared classes, animations, print
  src/components/    layout (header, footer), common (forms, contact), art (flat SVG illustrations), routing
  src/pages/         one folder per page; each section or step in its own .tsx + .css (see docs/FRONTEND.md)
  src/admin/         staff area: shell, dashboard, appointments, manage, shared ui and hooks
  src/config/        business.ts, services.ts — verified business facts used to prerender pages
  src/lib/           api.ts (public API contract), live.ts (/api/site), seo.ts
  scripts/prerender.mjs   writes dist/*.html, admin.html shell, robots.txt
server/
  src/app.js         Express app: headers, CSP, origin check, static files, /api
  src/auth.js        login, sessions, CSRF, brute-force limits, password change
  src/routes/        public.js, admin.js
  src/services/      availability.js, booking.js, site.js
  src/lib/           http.js (errors, validation), time.js (India time)
  migrations/        001_init.sql
  scripts/           setup, create-admin, migrate, backup, restore
  test/api.test.js   34 tests against a real database
```

## 3. Data model

```mermaid
erDiagram
  service_centers ||--o{ business_hours : "opens"
  service_centers ||--o{ blocked_dates : "closed on"
  service_centers ||--o{ appointment_slots : "has"
  service_centers }o--o{ services : "service_center_services"
  services ||--o{ service_device_types : "for devices"
  customers ||--o{ appointments : "books"
  appointment_slots ||--o{ appointments : "holds up to capacity"
  services ||--o{ appointments : "for"
  appointments ||--o{ appointment_status_history : "public updates"
  appointments ||--o{ internal_notes : "staff only"
  appointments ||--|| repair_jobs : "estimate, charge"
  product_categories ||--o{ products : "contains"
  products ||--o{ customer_enquiries : "asked about"
  customers ||--o{ orders : "places"
  orders ||--|{ order_items : "contains"
  products ||--o{ order_items : "ordered as"
  admins ||--o{ admin_sessions : "signed in"
```

Design choices:

- **`appointment_slots` is the lock.** There is one row per centre, date and time. Each booking locks that row
  (`SELECT … FOR UPDATE`) before counting how many places are taken, so bookings for the same slot queue up instead of racing.
- **Internal notes live in their own table.** The tracking query never touches it, so a staff note cannot leak to a customer through a coding mistake in one query.
- **Status history doubles as the customer's timeline.** Each status change or update writes a row with an optional public message.
- **`price` NULL means "ask".** Nothing is invented: a price shows only after staff type one in.
- **`hours_confirmed`.** Booking can use provisional hours, but the public site shows hours only when the owner has confirmed them.
- **`request_key` (UUID, unique).** The browser makes one per booking attempt, so a double tap, a retry after a timeout, or two requests at the same moment all produce one booking.

## 4. Key flows

### Booking (race-safe and idempotent)

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as Database
  B->>A: GET /api/availability?centre&date
  A->>D: hours, holidays, bookings per slot
  A-->>B: slots with available true/false
  B->>A: POST /api/appointments {requestKey, ...}
  A->>A: zod validation, rate limit, same-origin check
  A->>D: BEGIN
  A->>D: existing booking with this requestKey? → return it
  A->>D: service enabled at this centre, for this device?
  A->>D: INSERT IGNORE slot row; SELECT … FOR UPDATE
  A->>D: recount bookings under the lock; check hours, notice, window
  alt full
    A-->>B: 409 slot_full → browser returns to the time step
  else room
    A->>D: upsert customer, insert appointment (random CW-XXXXXXXX), history, repair job
    A->>D: COMMIT
    A-->>B: 201 {reference, status requested|confirmed, date, time}
  end
```

Verified by a test where 20 bookings race for one slot with 2 places: exactly 2 succeed and 18 get `slot_full`.
References use 8 characters from a 30-letter alphabet without look-alikes (no 0/O, 1/I/L), taken from `crypto.randomBytes`,
so they cannot be guessed or counted through.

### Tracking

`POST /api/appointments/track {reference, phone}`: the mobile number goes in the body, not the URL, so it stays
out of logs and browser history. An unknown reference and a wrong number give the same answer. The phone is
compared in constant time. Limits: 10 tries per visitor every 15 minutes, and 10 wrong numbers per reference per hour.
The answer contains status, time, centre, the estimate and public updates only.

### Admin sign-in and requests

```mermaid
sequenceDiagram
  participant S as Staff browser
  participant A as API
  participant D as Database
  S->>A: POST /api/admin/login {username, password}
  A->>A: limits: 10 failures per visitor, 5 per username (15 min)
  A->>D: bcrypt compare (cost 12; dummy hash when the user does not exist)
  A->>D: store SHA-256(token), CSRF token, expiry
  A-->>S: Set-Cookie cw_admin (HttpOnly, SameSite=Strict, Secure on HTTPS, Path=/api/admin) + CSRF token in body
  S->>A: POST /api/admin/... with cookie + X-CSRF-Token
  A->>D: session valid and not expired?
  A->>A: CSRF token matches (constant time)?
  A-->>S: result
```

The database stores only a hash of the session token, so a leaked backup cannot be used to sign in. Sessions end
after `SESSION_HOURS` (12 by default), on sign-out, and for all other devices when the password is changed.

### What admin changes affect

| Change in admin | Effect |
|---|---|
| Service switched off | Disappears from the booking form at once (`/api/site`); the API also refuses it. |
| Centre switched off | Not offered for booking. |
| Hours, slot length, places per slot, holidays | Change availability immediately. |
| Products | The home page shop and the Epson page update from the database. A product can be ordered online once it has a price and stock; without a price it shows "Ask on WhatsApp". Add products one by one or upload an Excel file (matched by name; all rows are saved or none). |
| Health | `/admin/health`: visitors, bookings, speed, errors, memory, disk, backup age, reachable from outside. Visitor counts live in memory only (`server/src/lib/metrics.js`), cannot be traced to a person, and restart with the server. |
| Orders | Reserved online, paid and collected at the shop. Placing an order takes the pieces out of stock under a row lock, so the last piece cannot be sold twice; cancelling puts them back. The server works out the total itself. At most 5 of one product per order. Orders do not expire: cancel the ones nobody collects. |
| Auto-confirm setting | New online bookings become *confirmed* instead of *requested*. |
| Contact details, address, hours *text* | Stored for the API, but the prerendered pages use `client/src/config/business.ts`. Change both and rebuild (a known limitation; see §8). |

## 5. Security

| Concern | Measure |
|---|---|
| Passwords | bcrypt, cost 12; minimum 10 characters; set from the terminal, never in a command line or file. |
| Sessions | Random 256-bit token in an HttpOnly, SameSite=Strict cookie scoped to `/api/admin`; only its hash stored; fixed expiry. |
| CSRF | Per-session token in a header for every admin write, *plus* an Origin check on every POST/PATCH/PUT/DELETE, *plus* JSON-only bodies (forms on other sites cannot send JSON). |
| Brute force | Login: 10 failures per IP and 5 per username in 15 minutes. Tracking, booking and enquiries also rate-limited. Real visitor IP taken from cloudflared (trusted only from loopback). |
| SQL injection | Parameterised queries everywhere (mysql2 placeholders); `LIKE` wildcards escaped in search. |
| Input | zod schemas on every route, with length limits; unknown settings keys rejected; product images limited to paths on this site; uploaded photos checked by content (JPEG or WebP, 2 MB) and stored outside the project under a generated name; map links must be https. |
| XSS | React escapes output; strict CSP: scripts only from this site plus the exact hashes of React's two inline scripts, `frame-ancestors 'none'`, `object-src 'none'`. |
| Headers | helmet: CSP, nosniff, Referrer-Policy, COOP/CORP, no X-Powered-By; HSTS once a permanent HTTPS domain is set; Permissions-Policy denies camera, mic, location, payment. |
| CORS | None: same origin only. No `Access-Control-Allow-Origin` is ever sent. |
| Secrets | `~/.computer-world/.env`, outside the project; random DB password made by setup; nothing secret in the frontend bundle. |
| Logs | Method, path, status and time only; no query strings, bodies, phone numbers or tokens. |
| Database exposure | Bound to 127.0.0.1; the app user can reach only its own database, with no user-admin or file rights. |
| CSV export | Cells starting with `= + - @` are prefixed so spreadsheets do not run them. |
| Spam | Hidden honeypot field on enquiries, plus rate limits. |
| Admin area | `noindex`, disallowed in robots.txt; optional Cloudflare Access in front. |

## 6. API summary

All responses are `{ "ok": true, "data": … }` or `{ "ok": false, "error": { "code", "message", "fields"? } }` with a matching HTTP status.

**Public:** `GET /api/health` · `GET /api/site` · `GET /api/availability?centre&date` · `POST /api/appointments` ·
`POST /api/appointments/track` · `POST /api/enquiries` ·
`POST /api/orders` · `POST /api/orders/track`

**Admin** (session + CSRF): `POST login | logout | password` · `GET session | dashboard | health` ·
`GET/POST appointments` · `GET appointments.csv` · `GET/PATCH appointments/:id` · `POST appointments/:id/status | reschedule | notes` ·
`PUT appointments/:id/job` · `GET availability` · `GET centres`, `PATCH centres/:id`, `PUT centres/:id/hours` ·
`GET/POST blocked-dates`, `DELETE blocked-dates/:id` · `GET services`, `PATCH services/:id` ·
`GET/POST products`, `PATCH/DELETE products/:id`, `POST products/import`, `POST products/photo` · `GET orders`, `PATCH orders/:id` · `GET enquiries`, `PATCH enquiries/:id` · `GET/PATCH settings`

Error codes the site understands: `invalid`, `slot_full`, `slot_unavailable`, `not_found`, `rate_limited`, `unauthorized`,
`csrf`, `forbidden_origin`, `unavailable` (database down), `generic`. The website treats anything that is not this
JSON shape (a tunnel error page, for example) as *offline* and shows the shop's phone number instead of pretending to succeed.

## 7. Performance and reliability

- Public pages are static HTML with hashed, long-cached assets (`/assets/*` cached a year; HTML revalidated).
  Measured Lighthouse after the redesign (home, Epson, booking; mobile and desktop): Performance 99–100,
  Accessibility, Best Practices and SEO 100; CLS 0. Visual rules: `docs/design-system/MASTER.md`.
- No 3D or heavy animation libraries: the hero is a flat SVG illustration, and only one or two elements per view move.
- Database pool of 6 connections; transactions retry on deadlock; the server shuts down cleanly on SIGINT/SIGTERM.
- `/api/health` reports database reachability for monitoring.
- Expected load (a few hundred visitors and a few dozen bookings a day) is far below what one Node process and MariaDB handle on a phone-class CPU.

## 8. Known limitations and next steps

- **Two sources for public contact details.** Prerendered pages read `client/src/config/business.ts`; the admin edits the database.
  Fix: make the build read the database (or `/api/site`) when prerendering.
- **No notifications yet.** New bookings appear in the dashboard, but nobody is messaged. Options: WhatsApp Business API or SMS
  (paid, needs an account), or email via SMTP.
- **Rate limits are in memory.** Fine for one process; a restart resets them. Several processes would need a shared store.
- **One admin role.** Every admin can do everything; there is no per-staff permission level or audit log beyond "who changed status/notes".
- **Android/Termux deployment is documented but untested.**
- **No online payment or delivery.** Orders are paid for and collected at the shop.
- **Photos are not cleaned up.** Uploaded product photos stay in `~/.computer-world/uploads` after a product is deleted or its photo replaced.
