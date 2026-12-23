# CI/CD: test every push, deploy main automatically

```mermaid
flowchart LR
  P[git push] --> CI
  subgraph CI["GitHub Actions: CI (GitHub's machines, free)"]
    A[Type check, lint,<br/>website + server unit tests,<br/>build] --> E[Browser tests<br/>phone + desktop]
    D[API tests on<br/>MariaDB 10.11 and MySQL 8.4]
  end
  CI -->|all green, branch main| DEP
  subgraph DEP["Deploy (runs on the shop machine)"]
    F[fetch + reset to commit] --> B[install + build site<br/>into releases/&lt;commit&gt;]
    B --> K[database backup] --> M[migrate] --> R[pm2 restart] --> H{health check<br/>shows new commit?}
    H -->|yes| L[live]
    H -->|no| RB[automatic rollback<br/>to previous release]
  end
```

## Which free service?

**GitHub Actions** for both halves. The code is already on GitHub, and Actions is free and unlimited for
public repositories (2,000 minutes a month for private ones; one CI run here takes about 8 minutes of runner time).

The site runs on your own machine behind Cloudflare Tunnel, not on a cloud host. So deployment works one of two
ways. Both are free, and both only make **outgoing** connections, so no router ports are opened.

| | **A. Self-hosted runner** (recommended for a Windows or Linux PC) | **B. Watch mode** (for Android/Termux, or if you prefer no runner) |
|---|---|---|
| How | GitHub's runner program on the shop PC picks up the Deploy job | `node deploy/deploy.mjs --watch` checks GitHub every 3 minutes and deploys new commits whose CI passed |
| See deploys in GitHub | Yes, in the Actions tab | No; see `~/.computer-world/deploy.log` |
| Manual deploy or rollback | Actions → Deploy → Run workflow (optional commit) | `node deploy/deploy.mjs --sha <commit>` |
| Works on Android | No (the runner does not support Android) | Yes |

Cloud hosts with free tiers (Render, Railway, Fly.io) would also work with this CI, but none includes a free MySQL
that lasts, and they would replace your tunnel setup. Cloudflare Pages can host only static pages, not the booking API.

## One-time setup on GitHub

1. **Make the repository private, or protect it.** It is public now. A public repository with a self-hosted runner
   is safe only with the protections below. Simplest: Settings → General → Danger zone → Change visibility → Private.
   If it stays public: Settings → Actions → General → "Fork pull request workflows from outside collaborators" →
   **Require approval for all outside collaborators**. (The workflows never run fork pull requests on your machine,
   but this setting adds a second lock.)
2. **Protect `main`** (Settings → Branches → Add rule): require the status checks *Lint, unit tests, build*,
   *API tests…* and *Browser tests* to pass before merging. Then a broken change cannot reach `main`, and so cannot be deployed.
3. **Optional approval step.** Settings → Environments → `production` → Required reviewers: each deploy then
   waits for your click. Without it, deploys are fully automatic.

## One-time setup on the shop machine

1. Install Node.js 22.18 or newer, git, MySQL/MariaDB, and pm2 (`npm install -g pm2`).
2. Make a **separate clone just for running the site** (the deploy resets it to each commit; it refuses to touch a folder with uncommitted changes):
   ```powershell
   git clone https://github.com/Harsh-babu-7596/CW-Bix.git C:\computer-world
   cd C:\computer-world
   npm --prefix server ci --omit=dev
   npm run setup            # database and ~/.computer-world/.env (once)
   npm run admin:create     # first admin (once)
   ```
3. If `mysqldump` is not on PATH (XAMPP), add `MYSQLDUMP=C:/xampp/mysql/bin/mysqldump.exe` to `~/.computer-world/.env`,
   so every deploy backs up the database first.
4. First deploy by hand: `node deploy/deploy.mjs`. Then make pm2 start at boot:
   Windows `npm i -g pm2-windows-startup` then `pm2-startup install`; Linux `pm2 startup`.
5. Point cloudflared at `http://127.0.0.1:3000` (README section 4).

### Option A: self-hosted runner

1. GitHub → Settings → Actions → Runners → **New self-hosted runner**. Pick Windows or Linux and run the commands it
   shows on the shop machine. When asked for labels, add **`computer-world`**.
2. Keep it running, as the same user that ran `npm run setup`, so that it finds `~/.computer-world/.env` and pm2:
   - **Windows:** answer *no* to "run as service" (a service would run as another user) and start it at sign-in, like pm2:
     `schtasks /create /tn "CW GitHub runner" /tr "C:\actions-runner\run.cmd" /sc onlogon`
   - **Linux:** `sudo ./svc.sh install $USER && sudo ./svc.sh start`
3. GitHub → Settings → Secrets and variables → Actions → **Variables** → New variable: `CW_APP_DIR` = `C:\computer-world`
   (the clone from step 2).

From now on, every push to `main` that passes CI is deployed. Watch it under Actions → Deploy.

### Option B: watch mode (Android/Termux or no runner)

```bash
pm2 start deploy/deploy.mjs --name cw-deploy -- --watch 3
pm2 save
```

For a private repository, give it a read-only token: create a fine-grained GitHub token with *Checks: read* and
*Contents: read* for this one repository, and put `GITHUB_TOKEN=...` in `~/.computer-world/.env`.

## What a deploy does

1. Refuses if the clone has uncommitted changes, or if another deploy is running.
2. `git fetch`, then reset to the commit that passed CI.
3. `npm ci` for the server; builds the website into `~/.computer-world/releases/<commit>` (kept separately, so the
   running site is untouched while it builds; the last 5 builds are kept, and files of the last two weeks stay available to
   visitors who opened the site before the deploy).
4. Backs up the database (`~/.computer-world/backups`), then applies new migrations.
5. Points `releases/CURRENT` at the new build, takes over if pm2 was running the site from another folder, and restarts the server with pm2 (a few seconds of downtime).
6. Waits for `/api/health` to report the database up **and** the new commit, and the home page to load.
7. If any step fails: resets to the previous commit, points back to the previous build, restarts, and the Deploy job fails, so you see it in GitHub.
   Database migrations are not undone; a backup from just before is in the backup folder.

Log: `~/.computer-world/deploy.log`. Server logs: `pm2 logs computer-world`.

## Why CI does not use your own database

CI starts its own empty MariaDB and MySQL inside GitHub's machine for every run and throws it away afterwards.
Exposing the shop database to the internet (for example through a Cloudflare TCP tunnel) so CI could use it is
possible but would be a bad trade:

- the API tests **empty the tables** they use, so they must never touch real bookings;
- every push would depend on the shop PC being on and reachable;
- it would open the customer database to the internet, which the project rules forbid (it stays on `127.0.0.1`).

If you ever need to reach the real database remotely (for example from a laptop at home), use
`cloudflared access tcp` behind Cloudflare Access with your own login, or simply an SSH tunnel; never a public port.

## Running the same checks on your PC

```bash
npm --prefix client test                 # website unit tests (Vitest)
npm --prefix server run test:unit        # server unit tests, no database
CW_ENV_FILE=path/to/test.env npm --prefix server run test:db   # API tests: database name must contain "test"
npm --prefix client run build
cd e2e && npm ci && CW_ENV_FILE=path/to/test.env npx playwright test   # browser tests (uses your installed Chrome)
```

| Suite | Where | Count | What it covers |
|---|---|---|---|
| Website unit | `client/test` | 48 | Phone and form rules, Hindi/English completeness, SEO tags, API error handling, catalogue consistency, no false HP/Epson claims |
| Server unit | `server/test/unit` | 34 | Time and date rules, references, CSV safety, security headers, CSP, origin and JSON checks, database-down behaviour, website/server data agreement |
| API + database | `server/test/db` | 35 | Booking, double submission, 20-way race for one slot, tracking, admin sign-in, CSRF, rate limits, walk-ins, holidays, settings |
| Browser | `e2e/tests` | 33 (phone + desktop) | Real customer booking and tracking, staff handling a booking, no-JavaScript pages, accessibility (axe) on every page, no horizontal scrolling, no console or security-policy errors |
