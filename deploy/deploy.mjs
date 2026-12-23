#!/usr/bin/env node
// Deploys a commit on the machine that runs the website (Windows, Linux or Android/Termux).
//
//   node deploy/deploy.mjs                  deploy the newest commit on origin/main
//   node deploy/deploy.mjs --sha <commit>   deploy (or roll back to) a specific commit
//   node deploy/deploy.mjs --watch [min]    check every few minutes and deploy new commits that passed CI
//
// Run it inside a clone that is used ONLY for running the site (not your development folder):
// it resets that clone to the chosen commit. Steps: fetch, reset, install, build the site into
// ~/.computer-world/releases/<commit>, back up the database, migrate, restart with pm2, health check.
// If the new version does not come up healthy, it goes back to the previous one automatically.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback; };

const branch = option('--branch', process.env.DEPLOY_BRANCH || 'main');
const APP = process.env.PM2_APP || 'computer-world';
const KEEP = 5;
const win = process.platform === 'win32';

const { config, dataDir, releasesDir } = await import('../server/src/config.js');
fs.mkdirSync(releasesDir, { recursive: true });
const logFile = path.join(dataDir, 'deploy.log');

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  fs.appendFileSync(logFile, `${line}\n`);
}

// GitHub's runner stops every program that carries its RUNNER_TRACKING_ID when a job ends, and pm2 hands our environment
// on to the website. Without this the site would be stopped seconds after each deploy. The other names are only clutter.
for (const name of Object.keys(process.env)) if (/^(RUNNER_|GITHUB_(?!TOKEN$)|ACTIONS_)/.test(name)) delete process.env[name];

/** Runs a command in the app folder; throws with its output on failure. */
function run(cmd, cmdArgs, { quiet = false, allowFail = false, env } = {}) {
  // Windows needs a shell to run npm.cmd and pm2.cmd; the arguments here are our own fixed words, paths and
  // commit ids that git has already verified, quoted as one command line.
  const q = (x) => (/[\s"&|<>^]/.test(x) ? `"${x.replace(/"/g, '\\"')}"` : x);
  const r = win
    ? spawnSync([cmd, ...cmdArgs].map(q).join(' '), { cwd: root, encoding: 'utf8', shell: true, env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024 })
    : spawnSync(cmd, cmdArgs, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024 });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
  if (r.error || r.status !== 0) {
    if (allowFail) return null;
    throw new Error(`${cmd} ${cmdArgs.join(' ')} failed${r.error ? `: ${r.error.message}` : ` (exit ${r.status})`}\n${out.split('\n').slice(-25).join('\n')}`);
  }
  if (!quiet && out) fs.appendFileSync(logFile, `${out}\n`);
  return (r.stdout ?? '').trim();
}
const git = (...a) => run('git', a, { quiet: true });

async function healthy(expectRelease, seconds = 45) {
  const base = `http://127.0.0.1:${config.port}`;
  for (let i = 0; i < seconds; i++) {
    try {
      const h = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(3000) }).then((r) => r.json());
      const page = await fetch(`${base}/`, { signal: AbortSignal.timeout(3000) });
      const admin = await fetch(`${base}/admin`, { signal: AbortSignal.timeout(3000) });
      if (h?.data?.db && h.data.release === expectRelease && page.ok && admin.ok) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

function pm2Entry() {
  const out = run('pm2', ['jlist'], { quiet: true, allowFail: true });
  try { return JSON.parse(out.slice(out.indexOf('[{'))).find((p) => p.name === APP); } catch { return undefined; }
}

function restart() {
  if (run('pm2', ['--version'], { quiet: true, allowFail: true }) === null) {
    throw new Error('pm2 was not found. Install it once with: npm install -g pm2');
  }
  // pm2 remembers the folder an app was first started from. If that was another folder (the site was run by hand there),
  // remove that entry, or pm2 would keep running the old copy.
  const entry = pm2Entry();
  if (entry && path.resolve(entry.pm2_env.pm_cwd) !== root) {
    log(`Taking over from the copy in ${entry.pm2_env.pm_cwd}`);
    run('pm2', ['delete', APP], { quiet: true });
  }
  run('pm2', ['startOrReload', path.join('deploy', 'ecosystem.config.cjs'), '--update-env']);
  run('pm2', ['save'], { quiet: true, allowFail: true });
}

const releaseOf = (sha) => sha.slice(0, 12);
const setCurrent = (rel) => fs.writeFileSync(path.join(releasesDir, 'CURRENT'), rel);
const readCurrent = () => { try { return fs.readFileSync(path.join(releasesDir, 'CURRENT'), 'utf8').trim(); } catch { return null; } };

/** Installs, builds and stores the site for the commit that is checked out now. */
function buildRelease(rel) {
  run('npm', ['ci', '--prefix', 'server', '--omit=dev', '--no-audit', '--no-fund']);
  const dir = path.join(releasesDir, rel);
  if (fs.existsSync(path.join(dir, 'index.html'))) { log(`Site ${rel} already built`); return; }
  // The live settings say NODE_ENV=production, which makes npm leave out the build tools unless told otherwise.
  run('npm', ['ci', '--prefix', 'client', '--include=dev', '--no-audit', '--no-fund']);
  run('npm', ['--prefix', 'client', 'run', 'build']);
  fs.rmSync(`${dir}.tmp`, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'client', 'dist'), `${dir}.tmp`, { recursive: true });
  // Visitors who opened the site before this deploy still ask for its files: keep those of the last two weeks.
  const before = readCurrent() && path.join(releasesDir, readCurrent(), 'assets');
  if (before && fs.existsSync(before)) {
    for (const name of fs.readdirSync(before)) {
      const from = path.join(before, name), to = path.join(`${dir}.tmp`, 'assets', name), age = Date.now() - fs.statSync(from).mtimeMs;
      if (!fs.existsSync(to) && age < 14 * 864e5) fs.cpSync(from, to, { preserveTimestamps: true });
    }
  }
  fs.renameSync(`${dir}.tmp`, dir);
}

function pruneReleases(keep) {
  const current = readCurrent();
  const dirs = fs.readdirSync(releasesDir, { withFileTypes: true }).filter((d) => d.isDirectory() && /^[0-9a-f]{12}$/.test(d.name))
    .map((d) => ({ name: d.name, t: fs.statSync(path.join(releasesDir, d.name)).mtimeMs })).sort((a, b) => b.t - a.t);
  for (const d of dirs.slice(keep)) if (d.name !== current) fs.rmSync(path.join(releasesDir, d.name), { recursive: true, force: true });
}

/** One deploy. Returns true when the target is live. */
async function deploy({ sha, force = false } = {}) {
  const lock = path.join(dataDir, 'deploy.lock');
  try {
    if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs > 30 * 60_000) fs.rmSync(lock); // left by a crash
    fs.writeFileSync(lock, String(process.pid), { flag: 'wx' });
  } catch {
    log('Another deploy is running; skipping.');
    return false;
  }
  try {
    // Never throw away someone's uncommitted work.
    const dirty = git('status', '--porcelain', '--untracked-files=no');
    if (dirty && !force) throw new Error(`This folder has uncommitted changes, so it was not touched:\n${dirty}\nDeploy from a separate clone used only for running the site (or pass --force).`);

    git('fetch', '--prune', 'origin');
    const target = sha ? git('rev-parse', '--verify', `${sha}^{commit}`) : git('rev-parse', `origin/${branch}`);
    const previous = git('rev-parse', 'HEAD');
    const rel = releaseOf(target), prevRel = readCurrent();
    if (target === previous && prevRel === rel && !force && await healthy(rel, 3)) {
      log(`Already running ${rel}; nothing to do.`);
      return true;
    }
    log(`Deploying ${rel} (${git('log', '-1', '--format=%s', target)}) — previous ${prevRel ?? 'none'}`);

    try {
      git('reset', '--hard', target);
      buildRelease(rel);
      // A backup before every migration. Without mysqldump the deploy still goes on, with a warning.
      if (run('npm', ['--prefix', 'server', 'run', 'db:backup'], { allowFail: true }) === null) log('WARNING: database backup failed (is mysqldump installed? set MYSQLDUMP). Continuing.');
      run('npm', ['--prefix', 'server', 'run', 'db:migrate']);
      setCurrent(rel);
      restart();
      if (!(await healthy(rel))) throw new Error('The new version did not pass the health check (see `pm2 logs computer-world`).');
    } catch (err) {
      log(`FAILED: ${err.message}`);
      if (prevRel && fs.existsSync(path.join(releasesDir, prevRel))) {
        log(`Rolling back to ${prevRel}`);
        git('reset', '--hard', previous);
        run('npm', ['ci', '--prefix', 'server', '--omit=dev', '--no-audit', '--no-fund'], { allowFail: true });
        setCurrent(prevRel);
        restart();
        log((await healthy(prevRel)) ? `Rolled back; ${prevRel} is running again.` : 'Rollback did not come up healthy either. Check `pm2 logs computer-world`.');
        log('Note: database migrations are not undone; backups are in the backup folder.');
      }
      return false;
    }
    pruneReleases(KEEP);
    log(`Live: ${rel}`);
    return true;
  } finally {
    fs.rmSync(lock, { force: true });
  }
}

/** True when every GitHub check on the commit finished and none failed. */
async function ciPassed(sha) {
  const url = git('remote', 'get-url', 'origin');
  const m = url.match(/github\.com[:/]([^/]+\/[^/.]+)(\.git)?$/);
  if (!m) throw new Error(`--watch needs a GitHub remote, found ${url}`);
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'computer-world-deploy' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`; // needed for a private repository
  const r = await fetch(`https://api.github.com/repos/${m[1]}/commits/${sha}/check-runs?per_page=100`, { headers });
  if (!r.ok) throw new Error(`GitHub API answered ${r.status}`);
  const runs = (await r.json()).check_runs ?? [];
  if (!runs.length || runs.some((c) => c.status !== 'completed')) return null; // not finished yet
  return runs.every((c) => ['success', 'skipped', 'neutral'].includes(c.conclusion));
}

if (flag('--watch')) {
  const minutes = Math.max(1, Number(option('--watch', 3)) || 3);
  const failed = new Set();
  log(`Watching origin/${branch} every ${minutes} min`);
  for (;;) {
    try {
      git('fetch', '--prune', 'origin');
      const head = git('rev-parse', `origin/${branch}`);
      if (releaseOf(head) !== readCurrent() && !failed.has(head)) {
        const passed = await ciPassed(head);
        if (passed === true) { if (!(await deploy({ sha: head }))) failed.add(head); }
        else if (passed === false) { log(`CI failed for ${releaseOf(head)}; not deploying it.`); failed.add(head); }
      }
    } catch (err) { log(`Watch error: ${err.message}`); }
    await new Promise((r) => setTimeout(r, minutes * 60_000));
  }
} else {
  // --sha, or $DEPLOY_SHA (how the GitHub workflow passes it, so nothing is pasted into a shell command).
  try {
    const ok = await deploy({ sha: option('--sha', process.env.DEPLOY_SHA || undefined), force: flag('--force') });
    process.exit(ok ? 0 : 1);
  } catch (err) {
    log(`NOT DEPLOYED: ${err.message}`);
    process.exit(1);
  }
}
