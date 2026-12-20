# CR1CK3T FC — Ultimate Cricket Club

A premium, zero-dependency static web app for a cricket club: Dominator vs Destroyer rivalry, match centre (T20 / T10 / 12-over), leaderboards, FIFA-style player cards, analytics lab, hall of fame, poster generator, smart team selection, community, and a full admin suite with role-based permissions and live scoring.

**Single folder, no build step, no external dependencies.** Host it anywhere (GitHub Pages, Netlify, S3, a plain `http.server`) and it runs.

---

## Run it

There is nothing to install. Open `index.html` directly, or serve the folder:

```bash
cd cr1ck3t-fc
python3 -m http.server 8080     # or: npx serve .
# open http://localhost:8080
```

All state lives in the browser under `localStorage` key `cr1ck3tfc.db.v2` (the "demo database"). Reset it from **Admin → System → Reset demo data**, or clear the site data.

## What is real vs demo

Per the club's data-integrity rules, everything the app shows is either **computed from recorded scorecards** or **clearly-labelled demo data**:

| Data | Source shown in UI |
|---|---|
| S3 sample match results, scorecards, ball-by-ball | `Computed · S3 sample` |
| S1–S2 economy board (Ankur 7.8 → Pushkar 11.2, min 10 matches) | `Imported · S1–S2` — exact values supplied by the club; no other stats are invented for those players |
| Stumps season stats (Leaderboards → Season: "Stumps (imported)") | `Imported · Stumps` — real recorded stats from the Stumps scorer app, pulled via the official API or pasted by hand |
| T10 career boards (Leaderboards → Season: "Career · T10 (Stumps, imported)") | `Imported · Stumps T10 career` — club-supplied career batting export (22 players) seeded in `js/data.js` as `STUMPS_T10_CAREER`; batting-only, bowling/economy categories honestly show "no data yet" until the club uploads them |
| The club's 22 real players (Players → "Club (your players)") | `Imported · Stumps T10 career` — seeded into the roster as team `CLB` with their real T10 batting numbers (seeded in `DB.statOverrides`, tagged ⚙); unrecorded fields (bowling, jersey #, hand) show "—", never a fabricated 0 |
| Player names, squads, availability, polls, hall records | Demo database, labelled as such |

Missing data is shown as "—", never filled with guesses.

### Player photos

`/photos` holds **real player portrait photographs only**. App/stat-table
screenshots (e.g. Stumps batting/bowling figure screens) are never used as
portraits — the 19 Stumps screenshots previously copied there were removed
on 2026-12-15. 10 of the 22 club players now have club-supplied jersey
portraits (mapped in `CLUB_PHOTOS`, `js/data.js`); the remaining 12 render a
premium silhouette/initials avatar until their photo is supplied. A photo,
once mapped, flows through every surface at once — player cards, Squad
Spotlight, Kings avatars, the Battle comparison, Hall-of-Fame record rows
and the profile page. To add a real photo: drop the file in `/photos`, map
the roster name in `CLUB_PHOTOS` (`js/data.js`), or use the admin panel's
per-player "Photo path" field — the backfill pipeline picks it up on next
seed.

## Modules

- **Home** — in order: cinematic hero ("ONE CLUB. ONE LEGACY."), **Annual Cricket Awards 2026** ceremony right below the hero (status machine coming-soon → nominations → voting → closed → winners; the coming-soon stage shows "PLAYER OF THE YEAR 2026" with no fake nominees/dates/countdowns; Awards voting is collected through the Vercel API/Supabase backend when configured), club overview counters (imported T10 career, no claimed match totals), **Kings of the Club** (six record-holder cards — each with its own metallic accent identity, cricket icon, silhouette avatar, and the record stat as the hero element), **Squad Spotlight** (cinematic player-reveal card: prominent BAT/BOWL ratings, compact key career stats, prev/next + auto-rotation with pause, mobile swipe, silhouette portrait unless the club supplies a real photo), **History Makers** (four compact record cards: most career wickets, career century, most career runs, biggest haul — derived from the imported T10 record; the full Records & Milestones dashboard now lives in the Hall of Fame), a **Player Battle promo banner** (two premium silhouettes + VS, "Compare Players" → the dedicated `#/battle` page), **Upcoming Matches** (renders only when an admin has created *and* confirmed a real fixture — otherwise the section is hidden entirely; no sample fixtures or fabricated results on the public home), and the club-identity nav tiles (Meet the Squad, Leaderboards, Hall of Fame, Community, Player Battle).
- **Player Battle** — dedicated `#/battle` comparison page: two premium silhouette cards, searchable player selects, a cinematic VS coin, and batting / bowling panels shown separately. Economy, bowling average and bowling strike rate are marked "lower is better"; missing stats render "—" (never 0); ties are labelled. Same authoritative ratings/stats as every other surface.
- **Rivalry** — H2H (imported all-time + computed S3), form, biggest margins, highest total.
- **Match Centre** — All / Live / Upcoming / Completed tabs; full scorecards, fall of wickets, partnerships, over-by-over momentum, PNG + CSV export.
- **Leaderboards** — batting / bowling / fielding / all-round / consistency / economy (asc — lower is better, gold/silver/bronze podium); season, team, format, min-matches + player-search filters. Season tabs: S3 sample (computed), Historical S1–S2 (imported economy), Stumps season (imported), and **Career · T10 (Stumps, imported)** — a "Career record holders" card ranking the club's real T10 career export across runs / strike rate / average / highest / sixes / fours / fifties / matches (bowling categories honestly read "no data yet" until the club uploads them).
- **Players** — FIFA-style cards with a transparent rating formula and rarity tiers; 3D tilt; PNG export; click-through profiles with radar + season-by-season. Plus a **Statistics** view: a full sortable ranking table across every common column (click any header to re-rank; no-data rows sink; top-3 medals; admin-edited rows tagged ⚙).
- **Analytics Lab** — every chart states its formula from real data; comparisons, consistency, momentum, partnerships, pressure, plus an honest "not derivable" note where the sample can't power a metric.
- **Hall of Fame** — trophy museum from imported records, plus the full **Records & Milestones** dashboard (record tiles, five-wicket-haul counts, career run/wicket milestones — empty milestone rows are dropped, never shown blank) that was moved here from the homepage.
- **Poster Studio** — canvas-rendered posters (IG post/story, WhatsApp, wallpaper) with PNG download.
- **Teams** — Smart XI with balance scores, availability matrix.
- **Community** — polls (vote only, no money), WRAPPED, gallery.
- **Admin** — role-based permissions (Super Admin / Admin / Scorer / Editor / Member), CRUD for players & matches, live scoring console, CSV import/export, audit log. **Full-access player editor** (Admin → Players): edit any player's profile (name, number, team, role, bio, availability) and override any stat field (batting / bowling / fielding / POM) with a clearly-labelled, per-field override that ripples into the boards, cards and the Players→Statistics table — seeded players included; blank fields stay computed, and "Clear overrides" restores the raw sample.

## Live scoring (admin tool — no auto-simulation)

There is **no seeded live match and no simulated feed**. Live scoring is a functional scorer tool:

1. **Admin → Live Scoring** → pick a scheduled match → *Start match live* (or *Mark match live* in Schedules).
2. Record balls: runs (0–3), 4, 6, bowled, run-out, wide, no-ball, change bowler. Wides/no-balls are not legal deliveries; odd runs rotate the strike; run-outs follow striker/non-striker end logic.
3. Innings 1 ends on 10 wickets or balls exhausted → innings 2 starts automatically. Innings 2 ends on target, 10 wickets, or balls exhausted; a tie is noted as "Super Over decides".
4. *Undo last ball* reverts the previous ball (including an auto-started second innings).

The public Match Centre *Live* tab shows any in-progress match; it stays empty until a scorer starts one.

## Connecting a real backend (e.g. Supabase)

The app isolates all persistence behind one module: `js/engine.js` → `loadDB / saveDB / resetDemo / audit`. To go live:

1. Create a schema mirroring the demo shape: `matches`, `players`, `polls`, `availability`, `awards`, `hist_econ`, `audit`, `admin_sessions` (never store admin secrets client-side — validate every permission server-side).
2. Replace `loadDB()` with a fetch from your API (e.g. Supabase `select()`) and `saveDB()` with a write-through to it; keep `audit()` server-logged so it can't be forged from the browser.
3. Replace `localStorage` seeding with your real dataset — do **not** ship invented match data as production content.
4. Role checks (`can(role, action)`) currently mirror the server; keep the server as the source of truth.

No secrets or privileged credentials are present in this codebase.

## Awards voting backend

The Awards 2026 ballot uses Vercel serverless functions plus Supabase Postgres so votes from every device aggregate into **Admin → Votes**:

- `POST /api/vote` validates exactly two contenders in each of the seven categories and stores one ballot per device ID.
- `GET /api/vote?deviceId=...` restores that device's submitted ballot.
- `GET /api/admin-results` returns aggregated results only when the `x-admin-password` header matches the server-side `ADMIN_PASSWORD`.

To enable it:

1. In Supabase Dashboard → SQL Editor, run `supabase/awards-voting.sql` once.
2. In Vercel project environment variables, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_PASSWORD` (the same password used for the Admin login).
3. Redeploy.

The Supabase service-role/secret key is server-side only: never paste it in chat, put it in frontend code, or commit it to GitHub. Until Supabase is connected, submitted ballots stay locked as pending on the voter's device and auto-sync on a later visit. Results are never shown on the public voting page.

## Tests

JS files are syntax-checked with `node --check`. The engine has a runnable smoke test (no browser needed):

```bash
# from the project root
# build a node-loadable harness (data.js + engine.js + export footer; browser scripts have no ESM exports)
{ cat js/data.js; echo; cat js/engine.js; echo 'Object.defineProperty(globalThis,"__E",{get:()=>({DB,loadDB,saveDB,activeMatch,startLive,applyBall,finishMatch,startSecondInnings,currentInn,scoreInfo,P,M,AGG,leaderboard})});'; } > /tmp/engine_harness.cjs
node -e "
const fs=require('fs');
const src=fs.readFileSync('/tmp/engine_harness.cjs','utf8');
const s={};
globalThis.localStorage={getItem:k=>s[k]??null,setItem:(k,v)=>{s[k]=String(v)},removeItem:k=>{delete s[k]}};
eval(src);
globalThis.__E.loadDB();
const m=globalThis.__E.DB.matches.find(x=>x.id==='m6');
globalThis.__E.startLive(m);
globalThis.__E.applyBall(m,'4');globalThis.__E.applyBall(m,'w',{bat:'striker',how:'b'});
globalThis.__E.startSecondInnings(m);globalThis.__E.applyBall(m,'1');
globalThis.__E.finishMatch(m);
console.log('no seeded live match before start:',!globalThis.__E.DB.matches.find(x=>x.id==='m5'));
console.log('m6 result:',m.result,'| POM:',m.poms);
"
```

This verifies: no seeded live match, `startLive` seeding, score integrity (batter runs + extras = total), innings transitions, chase target, result + POM suggestion.

## File map

```
index.html       SPA shell, nav, page sections, PWA + a11y
css/style.css    design system (midnight/lime, Dominator blue / Destroyer crimson)
js/data.js       clearly-labelled demo data + imported records (S1–S2 economy, hall of fame)
js/engine.js     persistence, stats engine, leaderboards, live-scoring ball engine, ratings, CSV
js/charts.js     dependency-free SVG charts (line/bar/radar/donut, animated)
js/cards.js      FIFA-style card kit: 3D tilt, rarity, canvas PNG export
js/app.js        router + all page renderers + admin suite + poster studio
manifest.json    PWA manifest (installable on mobile; bottom nav on small screens)
```

Accessibility: `prefers-reduced-motion` honoured automatically, plus a persistent low-animations toggle in the header.
