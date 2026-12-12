#!/usr/bin/env node
// Agents Wrapped. Reads the history your coding agents keep on this computer and writes one HTML page.
// It opens history for reading only, makes no network requests, and writes only to the output folders.
// The one exception: if you say yes, it sets how long Claude Code keeps its sessions (scripts/keep.mjs), after a backup.
// It never opens your code, .env files or keys. Every file it writes is readable only by you. See SECURITY.md.
import { chmodSync, existsSync, lstatSync, statSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { Days, joinAgents, mergeDays, dayKey } from './days.mjs';
import { readChatExport, readGit, readHistory, readSessions, readStatsCache } from './sources.mjs';
import { AGENTS, readImport } from './agents.mjs';
import { tell, yearsBefore } from './story.mjs';
import { demoDays } from './demo.mjs';
import { page } from './page.mjs';
import { browsers, film } from './export.mjs';
import { makeCode, readCode } from './duet.mjs';
import { card } from './card.mjs';
import { commandText, period } from './locale.mjs';
import { setLanguage, banner, dim, info, live, ok, pick, select, step, summary, text, tty, year as drawYear } from './ui.mjs';
import { LONG, keep, retention } from './keep.mjs';

const HELP = `Agents Wrapped: your year with your coding agents, as an interactive page, a video and pictures.

  node wrapped.mjs --look        See what was found, and build nothing yet.
  node wrapped.mjs --again       Build the page from that look, without reading again.
  node wrapped.mjs [options]     Do both at once.

  --lang en            Use English (default: zh-CN).
  --year 2026          The year to show. The default is this year, or last year in January.
  --days 90            Show the last 90 days instead of a year.
  --month 2026-11      One month's story, a postcard of it. Works from the diary too.
  --from 2026-03-01 --to 2026-05-31
                       Show any dates instead, up to a year. A sprint, a quarter, a launch.
  --name "Nilu"        Your first name, for the cover and the share card.
  --only "Codex,Cursor"  Use only these agents. Or --skip to leave some out.
  --chat <file>        Add a claude.ai or ChatGPT data export (zip, folder or conversations.json).
  --import <file>      Add history from any other agent (see references/import-format.md).
  --also <folder>      Add a .claude folder copied from another computer or a backup.
  --git                Count commits that credit Claude, in folders where you used it.
  --note <file>        A short note to show near the end (plain text).
  --duet <code>        Compare your year with a friend's. Swap the duet code saved next to your page.
                       Give it up to 8 times for a team: everyone's clocks in one picture.
  --capsule "a | b"    Seal up to three guesses for next year. Next year's story opens them.
  --project <folder>   The making of one project: only messages and replies from inside that folder.
                       Its name is never shown; the page says "project".
  --shapes             Also make square and wide pictures of every chapter, for feeds and slides.
  --music calm         Your music: bright (the default), calm, or none.
  --colours 7          Pick your story's colours, 0 to 29. The default comes from who you are.
  --hide note,typos    Leave chapters out of the page, video and pictures before you share.
                       Names: first count guess year words typos talk curious echo longest pictures oops
                       weather clock squares rest kinds crew models hands book receipt langs helpers stop
                       plan juggler cowrote peak travel seasons workplay yoy then age bond you duet team
                       capsule note next
  --keep-sessions      Have Claude Code keep its sessions for 400 days instead of 30. Changes that one setting, after a copy.
  --no-auto-diary      Stop the plugin from filling the diary in after each Claude Code session.
  --out <folder>       Where to save. The default is ~/agents-wrapped.
  --no-diary           Don't keep the diary of daily numbers.
  --no-video           Make the page only, without the video and the pictures.
  --no-open            Don't open the page.
  --demo               Use a made-up year.

--chat, --import and --also can be repeated. Nothing leaves your computer.`;

const list = { type: 'string', multiple: true, default: [] };
let o;
try {
  o = parseArgs({ options: { lang: { type: 'string', default: 'zh-CN' }, year: { type: 'string' }, days: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, month: { type: 'string' }, hide: { type: 'string' }, duet: list, colours: { type: 'string' }, music: { type: 'string' }, capsule: { type: 'string' }, shapes: { type: 'boolean' }, project: { type: 'string' }, name: { type: 'string', default: '' }, only: { type: 'string' }, skip: { type: 'string' }, chat: list, import: list, also: list, git: { type: 'boolean' }, note: { type: 'string' }, again: { type: 'boolean' }, look: { type: 'boolean' }, out: { type: 'string' }, 'keep-sessions': { type: 'boolean' }, 'diary-only': { type: 'boolean' }, 'no-auto-diary': { type: 'boolean' }, 'if-enabled': { type: 'boolean' }, 'no-diary': { type: 'boolean' }, 'no-open': { type: 'boolean' }, 'no-video': { type: 'boolean' }, demo: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } }).values;
} catch (e) {
  if (process.argv.includes('en') || process.argv.includes('--lang=en')) stop(`${e.message}\n\n${HELP}`);
  stop(`参数有误（${e.message}）\n\n${readFileSync(new URL('../assets/help-zh-CN.txt', import.meta.url), 'utf8')}`);
}
if (!['zh-CN', 'zh', 'en'].includes(o.lang)) stop('--lang 请选择 zh-CN 或 en / Choose zh-CN or en.');
const lang = o.lang === 'en' ? 'en' : 'zh-CN', tr = commandText(lang);
setLanguage(lang);
if (o.help) { console.log(lang === 'en' ? HELP : readFileSync(new URL('../assets/help-zh-CN.txt', import.meta.url), 'utf8')); process.exit(0); }

const say = (s) => process.stderr.write(s + '\n');
function stop(s) { process.stderr.write(s + '\n'); process.exit(1); }
const path = (p) => resolve(p.replace(/^~(?=$|[\\/])/, homedir()));
const home = homedir(), root = path(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude')), out = path(o.out || join(home, 'agents-wrapped'));
// The story, video and pictures go to the Desktop unless --out says otherwise. The diary and other numbers stay in out.
const desk = join(home, 'Desktop'); let files = o.out ? out : existsSync(desk) ? desk : out;

// The output must never land inside a folder an agent keeps its history in.
const real = (p) => { let q = p; const tail = []; while (!existsSync(q)) { tail.unshift(q.split(/[\\/]/).pop()); q = resolve(q, '..'); } return join(realpathSync(q), ...tail); };
// The making of a project: one folder only, even one that has since been moved or deleted. The diary and the daily totals cover every project, so they are left out.
const P = o.project ? real(path(o.project)) : null;
if (P && (o.again || o.demo)) stop(tr('--project reads your history again, so leave out --again and --demo.'));
const inside = (child, parent) => { const r = relative(real(parent), real(child)); return !r || (!r.startsWith('..') && !isAbsolute(r)); };
for (const d of [root, ...o.also.map(path), ...['.claude', '.codex', '.gemini', '.cursor', '.qwen', '.factory', '.copilot', '.pi', '.local/share/opencode'].map((x) => join(home, x))]) if (existsSync(d) && inside(out, d)) stop(tr`The output folder is inside ${d}. Choose another one with --out, so your history stays untouched.`);
mkdirSync(out, { recursive: true });
if (inside(home, out)) stop(tr('Choose a folder for --out, not your home folder itself.'));

function save(name, text, where = out) {
  const f = join(where, name), tmp = f + '.tmp';
  if (existsSync(f) && lstatSync(f).isSymbolicLink()) stop(tr`${f} is a link to somewhere else, so I left it alone.`);
  writeFileSync(tmp, text, { mode: 0o600 }); try { chmodSync(tmp, 0o600); } catch {}
  renameSync(tmp, f); return f;
}
const load = (name) => { try { return JSON.parse(readFileSync(join(out, name), 'utf8')); } catch { return null; } };

// Setting it up, when a person is at the terminal. Each answer starts from the flags, so a flag skips its question.
// The plugin's hook: after a Claude Code session, keep the diary of numbers up to date. Only if the person said yes, at most once a day.
if (o['no-auto-diary']) { const c = load('choices.json') || {}; delete c.diary; save('choices.json', JSON.stringify(c)); say(tr('The diary no longer fills itself in. Run this now and then to keep it going.')); process.exit(0); }
if (o['if-enabled']) { const c = load('choices.json'); let fresh = false; try { fresh = Date.now() - statSync(join(out, 'diary.json')).mtimeMs < 20 * 36e5; } catch {} if (c?.diary !== 'auto' || fresh) process.exit(0); }
const setup = live() && !o.look && !o.demo && !P && !o['diary-only'];
if (!o['diary-only']) banner();
if (setup) {
  let guess = o.name; if (!guess) try { guess = execFileSync('git', ['config', '--get', 'user.name'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(/\s+/)[0] || ''; } catch {}
  o.name = (await text(tr('Your first name, for the cover'), guess)).slice(0, 24);
  // Older history, from places only the person can point to. Nothing is ticked unless they tick it.
  const more = await pick(tr('Add older history? (optional)'), [{ label: tr('Commits made with Claude'), hint: tr('from your git projects, as far back as they go'), on: !!o.git }, { label: tr('A claude.ai or ChatGPT export'), hint: tr('the zip from Settings, Privacy, Export data'), on: false }, { label: tr('A .claude folder from a backup or another computer'), hint: tr('nothing is counted twice'), on: false }], { none: true });
  if (more[0]) o.git = true;
  const where = async (q, example) => { for (;;) { const p = await text(q, '', { example }); if (!p) return null; if (existsSync(path(p))) return p; info(tr`I can't find ${p}. Try again, or press Enter to skip it.`); } };
  if (more[1]) { const p = await where(tr('Where is your claude.ai or ChatGPT export? (a zip, a folder or conversations.json)'), '~/Downloads/data-export.zip'); if (p) o.chat.push(p); }
  if (more[2]) { const p = await where(tr('Where is the .claude folder from your backup or other computer?'), '~/Backups/.claude'); if (p) o.also.push(p); }
  if (o.music === undefined) o.music = ['bright', 'calm', 'none'][await select(tr('Music'), [{ label: lang === 'en' ? 'Bright' : '轻快', hint: tr('the default') }, { label: tr('Calm'), hint: tr('slower and softer') }, { label: tr('None'), hint: tr('a quiet page and a silent video') }])];
}

// Chapters to leave out. The opening and the share card always stay.
const hide = [...new Set((o.hide || '').split(',').map((x) => x.trim().toLowerCase()).filter((x) => x && x !== 'open'))];

const names = (x) => new Set((x || '').split(',').map((n) => n.trim().toLowerCase()).filter(Boolean));
const only = names(o.only), skip = names(o.skip), use = (n) => (!only.size || only.has(n.toLowerCase())) && !skip.has(n.toLowerCase());
const diary = o.demo ? null : load('diary.json'), was = P ? {} : diary?.agents || {};
for (const n of [...only, ...skip]) if (![...Object.keys(AGENTS), ...Object.keys(was), 'Claude Code', 'Claude app', 'ChatGPT'].some((x) => x.toLowerCase() === n)) stop(tr`I don't know an agent called "${n}". I know: ${['Claude Code', ...Object.keys(AGENTS)].join(', ')}. For others, see --import.`);

let byAgent = {}; const notes = [];
if (o.again) {
  if (!diary) stop(tr('There is nothing to build from yet. Run it once with --look first.'));
  byAgent = Object.fromEntries(Object.entries(was).filter(([n]) => use(n)));
} else if (!o.demo) {
  const salt = diary?.salt || randomBytes(8).toString('hex'), live = {}, make = (name) => (live[name] ||= new Days(salt, P));
  const found = { sessions: new Set(), projects: new Set() };

  if (use('Claude Code')) {
    const days = make('Claude Code'); let cache = {};
    for (const r of [root, ...o.also.map(path)]) {
      if (!existsSync(r)) { if (r !== root) notes.push(tr`${r} isn't there, so it was skipped.`); continue; }
      await readHistory(r, days, found);
    }
    for (const r of [root, ...o.also.map(path)]) {
      let last = 0;
      if (existsSync(r)) { const bar = step(tr`Reading Claude Code (${r === root ? tr('this computer') : tr('a copy')})`); await readSessions(r, days, found, bar); if (!P) cache = mergeDays(cache, readStatsCache(r)); bar.done(); }
    }
    byAgent['Claude Code'] = mergeDays(cache, days.finish());
    for (const [k, d] of Object.entries(days.days)) if (d.a) byAgent['Claude Code'][k].a = d.a; // real sessions beat the daily totals
  }
  for (const [name, read] of Object.entries(AGENTS)) {
    if (!use(name)) continue;
    try { await read({ home, days: make(name), found }); } catch (e) { notes.push(tr`${name}: couldn't read its history (${e.code || e.name}).`); }
    if (Object.keys(live[name].days).length) ok(tr`Found ${name}`);
  }
  for (const f of o.chat) { const p = path(f); if (!existsSync(p)) stop(tr`I can't find ${p}.`); try { ok(tr`Added ${readChatExport(p, make).toLocaleString('en')} chats from the export`); } catch (e) { stop(tr`That export couldn't be read: ${e.message}`); } }
  for (const f of o.import) { const p = path(f); if (!existsSync(p)) stop(tr`I can't find ${p}.`); ok(tr`Added ${(await readImport(p, make)).toLocaleString('en')} messages from the import`); }
  for (const [n, d] of Object.entries(live)) if (n !== 'Claude Code') byAgent[n] = d.finish();
  if (o.git) {
    const g = readGit(P ? [P] : found.projects); ok(tr`Found ${g.total.toLocaleString('en')} commits with Claude in ${g.repos} projects`);
    const c = (byAgent['Claude Code'] ||= {});
    for (const [k, n] of Object.entries(g.days)) { const a = ((c[k] ||= {}).a ||= { replies: 0, words: 0, tokens: 0, models: {}, tools: {}, langs: {}, right: 0, helpers: 0, plans: 0, skills: 0, commits: 0, stopped: 0, slots: '0', partial: 1 }); a.commits = Math.max(a.commits, n); }
  }
  // The diary remembers days whose sessions have been deleted since the last run. It holds numbers only.
  for (const n of Object.keys(was)) if (use(n)) byAgent[n] = mergeDays(was[n], byAgent[n] || {});
  for (const n of Object.keys(byAgent)) if (!Object.keys(byAgent[n]).length) delete byAgent[n];
  if (!P && (!o['no-diary'] || o['diary-only']) && Object.keys(byAgent).length) save('diary.json', JSON.stringify({ about: tr('Numbers per day, kept by Agents Wrapped. No prompts, names or paths. Delete it any time.'), v: 1, salt, agents: { ...was, ...byAgent } }));
}

if (o['diary-only']) process.exit(0);

// Which part of your history: asked after reading, so it only offers years that have messages in them.
if (setup && !o.year && !o.days && !o.month && !o.from && !o.to) {
  const per = {}; for (const d of Object.values(byAgent)) for (const [k, v] of Object.entries(d)) if (v.p?.n) per[k.slice(0, 4)] = (per[k.slice(0, 4)] || 0) + v.p.n;
  const n = new Date(), ym = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`, years = Object.keys(per).filter((y) => +y >= 2023).sort().reverse().slice(0, 3);
  if (!years.length) stop(tr('I found no history on this computer. Use --chat to add a claude.ai or ChatGPT export, or --import for another agent.'));
  const when = [...years.map((y) => ({ label: +y === n.getFullYear() ? tr`${y} so far` : y, y, hint: tr`${per[y].toLocaleString('en')} messages` })), { label: tr('The last 90 days') }, { label: tr('One month'), hint: tr('a postcard') }, { label: tr('Any dates'), hint: tr('a sprint, a quarter, a launch') }];
  const c = when[await select(tr('Which part of your history?'), when)];
  if (c.y) o.year = c.y; else if (c.label === tr('The last 90 days')) o.days = '90'; else if (c.label === tr('One month')) o.month = await text(tr('Which month? (year-month)'), ym);
  else if (c.label === tr('Any dates')) { o.from = await text(tr('From (year-month-day)'), `${ym}-01`); o.to = await text(tr('To (year-month-day)'), `${ym}-${String(n.getDate()).padStart(2, '0')}`); }
}

// Which dates?
const now = new Date(), year = +(o.year || (o.days ? now.getFullYear() : now.getMonth() ? now.getFullYear() : now.getFullYear() - 1));
if (!Number.isInteger(year) || year < 2023 || year > now.getFullYear()) stop(tr`--year should be between 2023 and ${now.getFullYear()}.`);
const back = o.days ? +o.days : 0; if (o.days && !(back >= 7 && back <= 366)) stop(tr('--days should be between 7 and 366.'));
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const to = back ? today : o.demo ? new Date(year, 11, 31) : new Date(Math.min(+today, +new Date(year, 11, 31)));
const from = back ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - back + 1) : new Date(year, 0, 1);
const label = back ? `Last ${back} days` : String(year);
// Any dates: --from and --to win over --year and --days.
const day = (x, n) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x || ''), d = m && new Date(+m[1], m[2] - 1, +m[3]); if (!d || d.getDate() !== +m[3]) stop(tr`${n} should be a date like 2026-03-01.`); return d; };
const mo = o.month && /^(\d{4})-(\d{2})$/.exec(o.month); if (o.month && (!mo || +mo[2] < 1 || +mo[2] > 12)) stop(tr('--month should look like 2026-11.'));
const range = mo ? [new Date(+mo[1], mo[2] - 1, 1), new Date(Math.min(+today, +new Date(+mo[1], +mo[2], 0)))] : o.from || o.to ? [day(o.from || o.to, `--from`), day(o.to || dayKey(today), `--to`)] : null;
if (range) { const n = Math.round((range[1] - range[0]) / 864e5) + 1; if (range[0].getFullYear() < 2023 || range[1] > today) stop(tr('--from and --to should be between 2023 and today.')); if (n < 7 || n > 366) stop(tr('--from and --to should be 7 to 366 days apart.')); }
const FROM = range ? range[0] : from, TO = range ? range[1] : to, LABEL = P ? 'Project' : mo ? `${range[0].toLocaleString('en-GB', { month: 'long' })} ${mo[1]}` : range ? `${Math.round((range[1] - range[0]) / 864e5) + 1} days` : label;
// The folder for the things you look at, named so you can tell your wraps apart.
const displayLabel = period({ label: LABEL, lang, from: dayKey(FROM) });
const SHELF = `Agents Wrapped ${o.demo ? tr`${displayLabel} demo` : displayLabel}`.replace(/[\\/:*?"<>|]/g, '-');

// Your year, drawn in the terminal before anything is made, then which agents to put in it.
let chosen = [];
if (!o.look && Object.keys(byAgent).length) {
  const end = range ? TO : new Date(TO.getFullYear(), 11, 31), inRange = (k) => k >= dayKey(FROM) && k <= dayKey(end), count = (d) => Object.entries(d).filter(([k]) => inRange(k)).reduce((t, [, v]) => t + (v.p?.n || 0), 0);
  const agents = Object.entries(byAgent).map(([n, d]) => [n, count(d)]).filter(([, c]) => c).sort((a, b) => b[1] - a[1]);
  if (setup && agents.length > 1) { const keepIt = await pick(tr('Which agents go in your story?'), agents.map(([n, c]) => ({ label: n, hint: tr`${c.toLocaleString('en')} messages` }))); agents.forEach(([n], i) => { if (!keepIt[i]) delete byAgent[n]; }); }
  const all = joinAgents(byAgent), daily = []; for (const d = new Date(FROM); d <= end; d.setDate(d.getDate() + 1)) daily.push(all[dayKey(d)]?.p?.n || 0);
  const total = daily.reduce((a, b) => a + b, 0), on = daily.filter(Boolean).length, who = (chosen = agents.filter(([n]) => byAgent[n]).map(([n]) => n));
  if (total) drawYear(daily, tr`${total.toLocaleString('en')} messages on ${on} days with ${who.length > 2 ? tr`${who.slice(0, -1).join(', ')} and ${who.at(-1)}` : who.join(tr(' and '))}. ${dim(tr('The rest is in the story.'))}`);
}

// Claude Code deletes session files after cleanupPeriodDays. Say how far back they reach, and offer to keep them longer.
// Nothing changes unless the person says yes at the terminal, or passes --keep-sessions.
if (!o.demo && !P && byAgent['Claude Code'] && existsSync(root)) {
  const r = retention(root), from = r.oldest ? r.oldest.toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'short', year: 'numeric' }) : null;
  if (r.days < 365) {
    const asked = load('choices.json') || {}, recent = asked.sessions && Date.now() - asked.sessions.at < 180 * 864e5;
    info(tr`Claude Code keeps sessions for ${r.days} days${from ? tr`. Yours go back to ${from}` : ''}, so models, tools and replies from before then are gone. Your prompts and the diary still cover more.`);
    let yes = !!o['keep-sessions'];
    if (!yes && !recent && setup) { yes = (await select(tr('Keep your sessions longer from now on?'), [{ label: tr('Keep the default'), hint: tr`Claude Code deletes them after ${r.days} days` }, { label: tr`Keep them for ${LONG} days`, hint: tr`next year's story gets all of them; changes one setting in ${r.file.replace(home, '~')}, after a copy` }])) === 1; if (!yes) save('choices.json', JSON.stringify({ ...asked, sessions: { at: Date.now(), answer: 'keep the default' } })); }
    if (yes) { try { const k = keep(root); ok(tr`Claude Code now keeps sessions for ${LONG} days${k.backup ? tr`. The old settings are in ${k.backup}` : ''}.`); } catch (e) { notes.push(e.message); } }
    else if (!tty) notes.push(tr`Claude Code deletes sessions after ${r.days} days. To keep a year of them, run again with --keep-sessions (it changes that one setting, after a backup).`);
  } else if (tty) ok(tr`Claude Code keeps sessions for ${r.days} days, so next year's story will have all of them.`);
}

// The look: what was found, in a table short enough to read at a glance.
if (o.look) {
  const a = dayKey(FROM), inRange = (k) => k >= a && k <= (range ? dayKey(TO) : `${TO.getFullYear()}-12-31`);
  const nice = (k) => new Date(k + 'T12:00').toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'short', year: 'numeric' }), num = (n) => n.toLocaleString('en');
  const rows = Object.entries(byAgent).map(([n, d]) => { const ks = Object.keys(d).filter((k) => d[k].p?.n).sort(), yr = ks.filter(inRange); return { n, all: ks.reduce((t, k) => t + d[k].p.n, 0), yr: yr.reduce((t, k) => t + d[k].p.n, 0), days: yr.length, first: ks[0], last: ks.at(-1) }; }).filter((r) => r.all).sort((x, y) => y.yr - x.yr || y.all - x.all);
  if (!rows.length) stop(tr('I found no history on this computer. Use --chat to add a claude.ai or ChatGPT export, or --import for another agent.'));
  console.log(tr`| Agent | Prompts in ${P ? tr('this project') : displayLabel} | Days | All prompts found | From | To |\n|---|---:|---:|---:|---|---|`);
  for (const r of rows) console.log(`| ${r.n} | ${num(r.yr)} | ${r.days} | ${num(r.all)} | ${nice(r.first)} | ${nice(r.last)} |`);
  const s = tell(joinAgents(byAgent), { from: FROM, to: TO, label: LABEL }), gap = s.coverage;
  console.log(tr`\nTogether in ${P ? tr('this project') : displayLabel}: ${num(s.prompts)} prompts, ${s.active} days, about ${num(s.hours)} hours.`);
  const years = [...new Set(Object.values(byAgent).flatMap((d) => Object.keys(d).filter((k) => d[k].p).map((k) => k.slice(0, 4))))].sort();
  if (years.length > 1) console.log(tr`Years with history: ${years.join(', ')}.`);
  console.log(tr`Models, tools and replies are known for ${gap.workDays} of those ${s.active} days${gap.partial ? tr('. Older session files have been deleted, so those chapters cover less of the year.') : '.'}`);
  const add = [!o.chat.length && !byAgent['Claude app'] && tr('claude.ai chats (--chat)'), !byAgent.ChatGPT && !o.chat.length && tr('ChatGPT chats (--chat)'), !o.git && tr('commits made with Claude (--git)'), !o.also.length && tr('a .claude folder from another computer (--also)')].filter(Boolean);
  if (add.length) console.log(tr`Not included, but you could add: ${add.join(', ')}.`);
  for (const n of notes) console.log(tr('Note: ') + n);
  process.exit(0);
}

// The plugin can fill the diary in by itself after each Claude Code session. Asked only when the plugin is installed.
if (setup && !(load('choices.json') || {}).diary) { let plugin = false; try { plugin = readFileSync(join(root, 'plugins', 'installed_plugins.json'), 'utf8').includes('"agents-wrapped-zh@'); } catch {}
  if (plugin && (await select(tr('Keep your diary filled in by itself?'), [{ label: tr("No, I'll run it now and then") }, { label: tr('Yes, after each Claude Code session'), hint: tr('numbers only, at most once a day, turn it off any time with --no-auto-diary') }])) === 1) { save('choices.json', JSON.stringify({ ...(load('choices.json') || {}), diary: 'auto' })); ok(tr('The diary now fills itself in after your Claude Code sessions.')); } }
if (setup && !o.out) files = path(await text(tr('Where should your wrap be saved?'), files.replace(home, '~'), { allowEmpty: false, note: (v) => tr`Makes the folder ${join(v, SHELF)}` }));
if (setup) {
  info(tr`${o.name ? tr`${o.name}'s ` : ''}${displayLabel}, with ${chosen.join(', ')}, ${lang === 'en' ? o.music || 'bright' : ({ bright: '轻快', calm: '舒缓', none: '静音' })[o.music || 'bright']} music. Saved in ${(o.out ? files : join(files, SHELF)).replace(home, '~')}`);
  if ((await select(tr('Ready?'), [{ label: tr('Make my wrap') }, { label: tr('Stop here'), hint: tr('nothing is made') }])) === 1) { info(tr('Stopped. Nothing was made.')); process.exit(0); }
}
const days = o.demo ? demoDays(year) : joinAgents(byAgent);
const note = o.note ? readFileSync(path(o.note), 'utf8').trim().slice(0, 900) : '';
const s = tell(days, { from: FROM, to: TO, name: o.name.trim().slice(0, 24), label: LABEL, note, lang }); s.hide = hide;
// Time capsule: your own guesses, kept in capsule.json next to your page and opened by next year's story.
const sealed = load('capsule.json') || {}, Y = /^\d{4}$/.test(LABEL) ? +LABEL : null;
if (o.capsule && Y) { const g = o.capsule.split('|').map((x) => x.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 90)).filter(Boolean).slice(0, 3); if (!g.length) stop(tr('Write a guess after --capsule, like --capsule "More than 5,000 messages | Fewer late nights".')); if (!o.demo) { sealed[Y] = g; save('capsule.json', JSON.stringify({ about: tr('Your guesses for next year, written by you. Only your own page reads them. Delete it any time.'), ...sealed }, null, 1)); say(tr`Sealed ${g.length === 1 ? tr('one guess') : tr`${g.length} guesses`} for next year. Next year's story opens them.`); } }
const opened = o.demo ? [tr('I will use three agents'), tr('More than 5,000 messages'), tr('Fewer late nights')] : Y && Array.isArray(sealed[Y - 1]) ? sealed[Y - 1].filter((x) => typeof x === 'string').map((x) => x.slice(0, 90)).slice(0, 3) : null;
if (opened?.length) s.capsule = { year: Y - 1, guesses: opened };
if (o.shapes) s.shapes = true;
if (o.music !== undefined) { if (!['bright', 'calm', 'none'].includes(o.music)) stop(tr('--music should be bright, calm or none.')); s.music = o.music; }
if (o.colours !== undefined) { const c = Number(o.colours); if (!Number.isInteger(c) || c < 0 || c > 29) stop(tr('--colours should be a number from 0 to 29.')); s.colours = c; }
// Duet: a friend's code, read as plain counts. Your own code is saved next to the page for them.
if (o.duet.length) { const codes = o.duet.slice(0, 8).map((d) => { const t = existsSync(path(d)) && !d.startsWith('AW1.') ? readFileSync(path(d), 'utf8') : d; try { return readCode(t); } catch (e) { stop(tr(e.message)); } }); if (codes.length === 1) s.duet = codes[0]; else s.team = codes; }
if (!back && !range) s.before = o.demo ? [{ year: year - 1, prompts: 1204, days: 88, agent: 'Cursor', kind: 'fix' }] : yearsBefore(days, year);
if (s.prompts < 5) stop(tr`I only found ${s.prompts} messages for ${displayLabel}, which isn't enough for a story. Try another --year, or add a claude.ai export with --chat.`);

const id = P ? `project-${createHash('sha256').update(P).digest('hex').slice(0, 6)}` : mo ? o.month : range ? `${dayKey(FROM)}-to-${dayKey(TO)}` : back ? `last-${back}-days` : o.demo ? `${year}-demo` : year;
save(`stats-${id}.json`, JSON.stringify(s, null, 1));
if (files !== out) { files = join(files, SHELF); for (const d of [root, ...['.claude', '.codex', '.gemini', '.cursor'].map((x) => join(home, x))]) if (existsSync(d) && inside(files, d)) stop(tr`That folder is inside ${d}. Choose another one, so your history stays untouched.`); mkdirSync(files, { recursive: true, mode: 0o700 }); }
const made = [];
const html = page(s), file = save(`agents-wrapped-${id}.html`, html, files); made.push([tr('Your story'), file]);
made.push([tr('Profile card'), save(`agents-wrapped-card-${id}.svg`, card(s), files)]); if (!tty) say(tr`A card for your GitHub profile is in agents-wrapped-card-${id}.svg. Put it in your profile repository and add ![My year](agents-wrapped-card-${id}.svg) to its README.`);
const duet = makeCode(s); made.push([tr('Duet code'), save(`duet-code-${id}.txt`, duet + '\n', files)]); if (!tty) say(tr`Your duet code is in duet-code-${id}.txt. Send it to a friend, and add theirs with --duet. It holds only counts.`);
for (const n of notes) say(tr('Note: ') + n);
if (!tty) console.log(file); else ok(o['no-open'] ? tr('Your story is ready.') : tr('Your story is ready. It opens in your browser now.'));
if (!o['no-open']) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [file]] : process.platform === 'win32' ? ['explorer.exe', [file]] : ['xdg-open', [file]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

// The video and the pictures, made by a browser that is already here. The page can make them too, if this can't.
if (!o['no-video']) {
  const all = browsers(), dir = `agents-wrapped-${id}-pictures`; let done, why = tr('there is no Chrome, Edge or Brave on this computer');
  for (const b of all) {
    const scratch = mkdtempSync(join(tmpdir(), 'agents-wrapped-')), bar = step(tr('Making the video, the pictures and the track'));
    try { done = await film(b, html, scratch, bar); bar.done(); } catch (e) { why = tr(e.message); bar.done(lang === 'en' ? 'stopped' : '已停止'); }
    try { rmSync(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
    if (done) break;
  }
  if (done) {
    const d = join(files, dir); if (existsSync(d) && lstatSync(d).isSymbolicLink()) stop(tr`${d} is a link to somewhere else, so I left it alone.`);
    mkdirSync(d, { recursive: true, mode: 0o700 }); for (const f of readdirSync(d)) if (/^\d\d-[a-z0-9-]+\.png$/.test(f)) rmSync(join(d, f)); // an older set may have other chapters
    const shout = (n, f) => { made.push([n, f]); if (!tty) console.log(f); };
    if (done.track) shout(tr('Your track'), save(`agents-wrapped-${id}-track.wav`, done.track, files));
    if (done.video) { shout(tr('The video'), save(`agents-wrapped-${id}.mp4`, done.video, files)); if (!done.music && s.music !== 'none') say(tr('This browser could not add the music. Chrome and Edge can.')); } else say(tr('This browser could not make the video. Open the page in Chrome or Edge, go to the last chapter and press Save video.'));
    done.pictures.forEach(([n, png], i) => save(join(dir, `${String(i).padStart(2, '0')}-${n}.png`), png, files)); shout(tr('The pictures'), d);
  } else say(tr`The video and pictures were not made, because ${why}. The page can do it: go to the last chapter and press Save video.`);
}
summary(made.map(([n, f]) => [n, f.replace(home, '~')]));
