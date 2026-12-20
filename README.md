# Computer World Bhind — website, booking and admin

Public website, online appointment booking, repair tracking and a staff admin area for Computer World
(Bhind), its Epson service centre and its HP printer service.

- **Frontend** (`client/`): React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, React Three Fiber. Public pages are
  prerendered to HTML, so they load fast and are readable by search engines without JavaScript.
- **Backend** (`server/`): Node.js and Express 5, MySQL 8 or MariaDB 10.4+. It serves the website and the `/api` routes from one port.
- **No Docker needed.** It runs on Windows, Linux, macOS and (in principle) Android through Termux.

How the parts fit together: [docs/SYSTEM-DESIGN.md](docs/SYSTEM-DESIGN.md).
Tests, CI and automatic deployment: [docs/CI-CD.md](docs/CI-CD.md).
Frontend folder layout and styling rules: [docs/FRONTEND.md](docs/FRONTEND.md).

---

## 1. First-time setup

You need Node.js 22.18 or newer, plus MySQL 8 or MariaDB 10.4+ running on the same machine.

```bash
npm run install:all      # installs server and client packages
npm run setup            # writes ~/.computer-world/.env, creates the database, its user and the tables
npm run admin:create     # asks for an admin username and password (10+ characters)
npm run build            # builds the website into client/dist
npm start                # http://127.0.0.1:3000   (admin: http://127.0.0.1:3000/admin)
```

`npm run setup` asks once for the database **root** password. It uses it to create a database
user that can reach only the `computer_world` database, then forgets it. The random password for that
user is written to `~/.computer-world/.env`: your home folder, **outside the project**, so a file server or a
git push of the project can never expose it. Running setup again is safe.

If your root account cannot log in with a password (Termux, some Linux installs), create the database by hand
(section 6), put the password in `~/.computer-world/.env`, and run `npm run setup`: it will only create the tables.

### Settings (`~/.computer-world/.env`)

| Name | Default | Meaning |
|---|---|---|
| `PORT` / `HOST` | `3000` / `127.0.0.1` | Where the server listens. Keep `127.0.0.1`: the tunnel connects locally and nothing else can reach it. |
| `NODE_ENV` | `production` | `production` refuses to start without a database password. |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | `127.0.0.1` `3306` `cw_app` — `computer_world` | Database connection. MySQL must not be reachable from the internet; keep it on `127.0.0.1`. |
| `DB_SSL` / `DB_SSL_CA` | off | Only for a database on another machine: use TLS, verified against the given CA file. Not needed on 127.0.0.1. |
| `PUBLIC_URL` | empty | Your permanent address, e.g. `https://www.example.in`. Turns on HSTS and `/sitemap.xml`. Leave empty while using temporary trycloudflare links. |
| `SESSION_HOURS` | `12` | How long an admin stays signed in. |
| `UPLOAD_DIR` | `~/.computer-world/uploads` | Product photos added in the admin area. |
| `BACKUP_DIR` | `~/.computer-world/backups` | Where `npm run db:backup` writes. |
| `MYSQLDUMP` / `MYSQL` | `mysqldump` / `mysql` | Full paths if they are not on PATH (XAMPP: `C:/xampp/mysql/bin/mysqldump.exe`). |

The lookup order is `$CW_ENV_FILE`, then `~/.computer-world/.env`, then `server/.env`. Real environment variables always win.

For canonical links and `sitemap.xml` inside the built pages, also create `client/.env.production` with
`VITE_SITE_URL=https://www.example.in` before `npm run build`.

---

## 2. Development

```bash
npm run dev:server        # API on :3000, restarts on change (needs the database)
npm run dev:client        # site on http://127.0.0.1:5173, /api is forwarded to :3000
npm --prefix client run dev:mock   # site only, with a fake in-memory API (shows a "Preview" banner; never part of a build)
```

## 3. Tests

```bash
npm run check            # type check, lint, website and server unit tests (no database needed)
# API tests: a separate database whose name contains "test". They EMPTY its tables.
CW_ENV_FILE=/path/to/test.env npm --prefix server run test:db
```

Browser tests, the CI pipeline and automatic deploys are described in [docs/CI-CD.md](docs/CI-CD.md).

---

## 4. Going public with Cloudflare Tunnel

The server listens only on `127.0.0.1`; `cloudflared` connects out to Cloudflare, so no router port needs opening.

**Quick test link** (changes every time; good for showing someone):

```bash
npm run build && npm start
cloudflared tunnel --url http://127.0.0.1:3000
```

**Permanent address** (needs a domain on a free Cloudflare account):

```bash
cloudflared tunnel login
cloudflared tunnel create computer-world
cloudflared tunnel route dns computer-world www.example.in
# copy deploy/cloudflared-config.example.yml to ~/.cloudflared/config.yml and fill in the tunnel id
cloudflared tunnel run computer-world
```

Then set `PUBLIC_URL=https://www.example.in` in `~/.computer-world/.env` and `VITE_SITE_URL` in `client/.env.production`,
rebuild and restart.

**Recommended:** in Cloudflare Zero Trust → Access, add an application for `www.example.in/admin*` and
`www.example.in/api/admin/*` that only lets in the owners' email addresses. Admins then pass Cloudflare's
check *and* the site's own password.

Only `client/dist` is published. Never serve the project folder itself with `python -m http.server` again:
that shares source code and anything else in the folder.

### Keeping it running

- **Windows:** `npm i -g pm2 pm2-windows-startup`, then `pm2 start server/src/index.js --name computer-world && pm2 save && pm2-startup install`.
  Install cloudflared as a service: `cloudflared service install`.
- **Linux:** a systemd unit for `node server/src/index.js` with `Restart=always`, and `cloudflared service install`.
- **Termux:** see `deploy/termux-start.sh` (Termux:Boot starts it when the phone boots).

---

## 5. Backups

```bash
npm run db:backup                         # compressed dump in ~/.computer-world/backups, newest 14 kept, plus product photos
npm run db:restore -- <file.sql.gz>       # asks you to type RESTORE first; stop the site while restoring
```

Schedule `npm run db:backup` daily (Windows Task Scheduler, cron, or Termux `crond`) and copy the backup
folder off the machine now and then (Google Drive, a USB stick). A backup on the same phone does not survive losing the phone.

---

## 6. Android (Termux): untested notes

> These steps have **not** been tested on a phone yet. Nothing in the app depends on native modules
> (bcryptjs and mysql2 are pure JavaScript), so it should run, but treat this as a plan until someone tries it.

```bash
pkg update && pkg install nodejs-lts mariadb git cloudflared
mariadbd-safe &                           # start MariaDB (first time: mariadb-install-db)
mariadb -u $(whoami)                      # Termux's user can sign in without a password
```

In that MariaDB prompt (use your own long random password):

```sql
CREATE DATABASE computer_world CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'cw_app'@'localhost' IDENTIFIED BY 'a-long-random-password';
CREATE USER 'cw_app'@'127.0.0.1' IDENTIFIED BY 'a-long-random-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES, LOCK TABLES ON computer_world.* TO 'cw_app'@'localhost', 'cw_app'@'127.0.0.1';
```

Copy `.env.example` to `~/.computer-world/.env` and put that password in `DB_PASSWORD`. Then run
`npm --prefix server install --omit=dev`, `npm run setup` and `npm run admin:create`.

**Build the website on a PC** and copy `client/dist` to the phone; building on the phone is slow and may not be
supported by every Vite binary. Turn off battery optimisation for Termux and run `termux-wake-lock`, or Android will stop it.

---

## 7. Content that still needs the owner

The site shows only verified details. Where something was not known, it says so instead of guessing:

- **HP Care:** address, phone, opening hours, and the exact wording of your authorisation with HP.
- **Epson centre (Gwalior Road):** opening hours (booking uses Tue–Sun 10:30–20:30 until you confirm in Admin → Centres).
- Whether **+91 99070 70513** is on WhatsApp (all WhatsApp buttons use it).
- **Product prices and stock:** products can be ordered online only after both are entered in Admin → Products, one by one or with **Upload Excel**.
- A Hindi-speaking proofreader for the Hindi text.

Public contact details are in `client/src/config/business.ts` (baked into the pages for search engines)
and in Admin → Centres/Settings (used by booking). After changing them in one place, change the other too.
