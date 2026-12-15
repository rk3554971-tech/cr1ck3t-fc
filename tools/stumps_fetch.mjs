#!/usr/bin/env node
/* ============================================================
   STUMPS season-stats fetcher  (runs locally, NOT part of the site)

   Pulls your real club data from Stumps' official read-only API
   (https://api.stumpsapp.com/v2) and writes a CSV that the site's
   "Admin → CSV → Import Stumps season stats" box consumes verbatim.

   WHY a local script (and not in the frontend):
   - The spec forbids shipping privileged credentials to the static
     site. Your API key lives only in this machine, in the config file
     below, and is used only here.
   - Stumps' API is read-only and official ("add Stumps data to your
     own website"), so this is the supported, safe way in. No
     scraping, no app-login/PIN reverse engineering.

   USE:
   1. Get a free key: email support@stumpsapp.com FROM YOUR REGISTERED
      EMAIL, including your Stumps profile ID and club ID. They reply
      with an API key. (No demo/public key exists — requests without a
      valid key return 401 invalid_api_key.)
   2. Fill tools/stumps.config.json  (apiKey, clubId, season, team).
   3. node tools/stumps_fetch.mjs
        → writes tools/stumps_season.csv  (header + one row per player)
   4. Paste that CSV into the site (Admin → CSV → Import Stumps).
   ============================================================ */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = path.join(__dirname, 'stumps.config.json');
const OUT    = path.join(__dirname, 'stumps_season.csv');

/* ---------- read config ---------- */
function loadConfig() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); }
  catch {
    fs.writeFileSync(CONFIG, JSON.stringify({
      apiKey: 'PASTE_YOUR_API_KEY',
      clubId: 'PASTE_YOUR_CLUB_ID',
      season: 'S1',
      team: '',
      maxMatches: 0,            // 0 = all matches; or a number to limit
      onlyCompleted: true,     // skip live/scheduled matches (no final stats)
    }, null, 2));
    console.error('Created tools/stumps.config.json — fill it in, then re-run:');
    console.error('   node tools/stumps_fetch.mjs');
    process.exit(1);
  }
  if (!c.apiKey || c.apiKey.startsWith('PASTE')) die('apiKey missing — get a free key from support@stumpsapp.com (from your registered email, with your profile + club ID).');
  if (!c.clubId || c.clubId.startsWith('PASTE')) die('clubId missing — it\'s the public club identifier (the Stumps docs example uses e.g. bgu538; yours is in your club\'s URL / support email).');
  return c;
}
function die(msg){ console.error('✖ '+msg); process.exit(1); }

const BASE = 'https://api.stumpsapp.com';
let cfg, _lastReq = 0;

/* minimal pacing under the 100 req/min limit + one 429 retry */
async function get(pathname) {
  const wait = 120 - (Date.now() - _lastReq);      // keep ~8 req/s
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  for (let attempt = 0; attempt < 2; attempt++) {
    _lastReq = Date.now();
    const res = await fetch(BASE + pathname, { headers: { apiKey: cfg.apiKey } });
    if (res.status === 401) die('401 invalid_api_key — is your key correct? (one key, in the apiKey header).');
    if (res.status === 404) { const e = await res.json().catch(()=>({})); die('404 '+(e.error?.code||'')+' — '+(e.error?.message||'club or match not found. Check clubId/matchId.')); }
    if (res.status === 429) {
      const ra = parseInt(res.headers.get('Retry-After') || '2', 10);
      console.error(`   rate-limited, waiting ${ra}s…`);
      await new Promise(r => setTimeout(r, ra * 1000)); continue;
    }
    if (!res.ok) die('HTTP '+res.status+' on '+pathname);
    const j = await res.json();
    if (j && j.success === false) die('API error '+(j.error?.code||'')+' on '+pathname+': '+(j.error?.message||''));
    return j.data !== undefined ? j.data : j;
  }
  die('retried past rate limit on '+pathname);
}

/* overs display string ("4.2", "4." etc.) → total legal balls */
function oversToBalls(s){
  if (s == null) return 0;
  const str = String(s).trim().replace(/\.$/,'');      // "4." → "4"
  const [o, b] = str.split('.');
  return (parseInt(o||'0',10)||0)*6 + (b!=null ? (parseInt(b,10)||0) : 0);
}
function ballsToOvers(n){
  if (n == null) return null;
  return Math.floor(n/6) + '.' + (n%6);
}
const nz = v => (v==null || v==='' ? null : v);   // keep nulls, don't invent zeros

/* ---------- aggregate the whole club ---------- */
async function main(){
  cfg = loadConfig();
  const season = cfg.season || 'Stumps';
  console.log(`▶ Stumps API  ·  club ${cfg.clubId}  ·  season label "${season}"`);

  const matches = (await get(`/v2/clubs/${encodeURIComponent(cfg.clubId)}/matches`)) || [];
  let list = Array.isArray(matches) ? matches : (matches.matches || []);
  if (cfg.onlyCompleted) list = list.filter(m => m.matchStatus === 'completed');
  if (cfg.maxMatches > 0) list = list.slice(0, cfg.maxMatches);
  console.log(`   ${list.length} match(es) to read (onlyCompleted=${!!cfg.onlyCompleted})`);

  const P = new Map();   // profileId → aggregate
  function rec(pid, name, team){
    const key = pid || ('n:'+name);
    if (!P.has(key)) P.set(key, { profileId: pid, name: name||'Unknown', team: team||cfg.team||'',
      runs:0,balls:0,innings:0,dismissals:0,highest:0,fours:0,sixes:0,
      wickets:0,conceded:0,bBowled:0,maidens:0,matches:new Set() });
    const r = P.get(key);
    if (name && !r.name) r.name = name;
    if (team) r.team = r.team || team;
    return r;
  }

  for (const m of list) {
    let sc;
    try { sc = await get(`/v2/matches/${encodeURIComponent(m.matchId)}/scorecard`); }
    catch(e){ console.error('   skip '+m.matchId+': '+e.message); continue; }
    if (!sc) continue;
    for (const inn of (sc.innings||[])) {
      const bt = inn.battingTeamName, bw = inn.bowlingTeamName;
      for (const b of (inn.battingPlayers||[])) {
        const r = rec(b.profileId, b.playerName, bt);
        r.runs  += (b.runs??0);
        r.balls += (b.balls??0);
        r.innings++;
        r.fours += (b.fours??0);
        r.sixes += (b.sixes??0);
        if ((b.runs??0) > (r.highest||0)) r.highest = b.runs??0;
        if (b.battingStatus === 'out') r.dismissals++;
        r.matches.add(m.matchId);
      }
      for (const w of (inn.bowlingPlayers||[])) {
        const r = rec(w.profileId, w.playerName, bw);
        r.wickets   += (w.wickets??0);
        r.conceded   += (w.runsConceded??0);
        r.bBowled    += oversToBalls(w.overs);
        r.maidens    += (w.maidens??0);
        r.matches.add(m.matchId);
      }
    }
  }

  /* ---------- emit the CSV the site's importer expects ---------- */
  const head = ['name','team','season','runs','innings','sr','avg','highest','fours','sixes','wickets','overs','econ','bavg','bsr','maidens','matches'];
  const rows = [head.join(',')];
  for (const r of P.values()) {
    if (!r.name || r.name === 'Unknown') continue;               // no resolvable identity
    const batted  = r.innings > 0;
    const bowled  = r.bBowled > 0 || r.wickets > 0 || r.conceded > 0;
    const outDenom = batted ? r.dismissals : 0;
    const sr   = batted && r.balls > 0  ? +(r.runs/r.balls*100).toFixed(1) : null;
    const avg  = batted && outDenom > 0 ? +(r.runs/outDenom).toFixed(1)   : null; // traditional runs/dism.
    const econ = bowled && r.bBowled>0 ? +(r.conceded/(r.bBowled/6)).toFixed(2) : null;
    const bavg = r.wickets > 0         ? +(r.conceded/r.wickets).toFixed(1)      : null;
    const bsr  = r.wickets > 0 && r.bBowled>0 ? +(r.bBowled/r.wickets).toFixed(1) : null;
    // cells in header order; null → blank (never invented)
    const cells = [
      r.name.replace(/[,"]/g,''), r.team, season,
      batted?r.runs:'', batted?r.innings:'',
      sr??'', avg??'', batted?r.highest:'', batted?r.fours:'', batted?r.sixes:'',
      bowled?r.wickets:'', bowled?ballsToOvers(r.bBowled):'',
      econ??'', bavg??'', bsr??'', bowled?r.maidens:'',
      r.matches.size,
    ];
    rows.push(cells.join(','));
  }
  fs.writeFileSync(OUT, rows.join('\n')+'\n');

  console.log(`\n✔ Wrote ${OUT}  (${rows.length-1} player rows, ${list.length} matches)`);
  console.log('  columns: '+head.join(', '));
  console.log('\nNext: open the site → Admin → CSV → Import Stumps season stats → paste the file contents.\n');
  console.log('--- preview ---');
  console.log(rows.slice(0, 8).join('\n'));
}

/* run main() only when executed directly (so tests can import it with a stubbed fetch) */
if (!process.env.STUMPS_FETCH_TEST) {
  main().catch(e => die(e.stack || String(e)));
}
export { main, loadConfig, oversToBalls };
