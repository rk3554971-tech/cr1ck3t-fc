/* ================================================================
   CR1CK3T FC — CRICKET ENGINE (v2, clean)
   All figures are COMPUTED from recorded scorecards. No invented
   numbers: where data does not exist, values are null and the UI
   says so.
   ================================================================ */

/* ---------------- Persistence (demo backend — localStorage) ---------- */
const DB_KEY='cr1ck3tfc.db.v2';
let DB=null;

/* Merge the club's real players (CLUB_PLAYERS) into the roster and seed
   their imported T10 batting figures into statOverrides, so the Players
   table + boards show REAL numbers instead of the demo S3 sample. Admins
   can still edit/clear these like any other override. */
function seedClubPlayers(){
  if(!Array.isArray(DB.players))DB.players=[];
  if(!DB.statOverrides||typeof DB.statOverrides!=='object')DB.statOverrides={};
  const byName=new Map(DB.players.map(p=>[p.name,p]));
  let n=0;
  CLUB_PLAYERS.forEach(cp=>{
    if(!byName.has(cp.name)){ DB.players.push(cp); n++; } // add if ever missing
    /* Backfill bowlT10 onto an EXISTING club player object (pre-bowling DBs)
       so the profile + stat-band read it directly. Fresh DBs already carry it
       off CLUB_PLAYERS; only patch when truly missing (never overwrite). */
    const ex=byName.get(cp.name);
    if(ex&&ex.importedT10&&ex.id===cp.id&&!ex.bowlT10&&cp.bowlT10){ ex.bowlT10=cp.bowlT10; n++; }
    /* Backfill the club-supplied portrait onto EXISTING club rows (pre-photo DBs). */
    if(ex&&ex.importedT10&&ex.id===cp.id&&!ex.photo&&cp.photo){ ex.photo=cp.photo; n++; }
    /* Backfill the club-written Special Notes onto EXISTING club rows (pre-notes
       DBs). Only when the stored field is empty — an admin's own special points
       are never overwritten, and players without a club note keep whatever they had. */
    if(ex&&ex.importedT10&&ex.id===cp.id&&cp.special&&!(ex.special&&ex.special.length)){ ex.special=cp.special.slice(); n++; }
    /* Backfill the club-supplied ability badge onto EXISTING club rows (pre-badge
       DBs). Never overwrites a badge already present. */
    if(ex&&ex.importedT10&&ex.id===cp.id&&!ex.badge&&cp.badge){ ex.badge=cp.badge; n++; }
    /* Seed the imported T10 batting as an override — these are the REAL
       numbers; SR/avg kept verbatim (recorded rates, not derived).
       fours===null (not recorded) is deliberately skipped, not zeroed.
       Skipped when an override already exists so admin edits persist. */
    if(!DB.statOverrides[cp.id]){
      const o={batting:{innings:cp.t10.innings,runs:cp.t10.runs,balls:cp.t10.balls,
        sr:cp.t10.sr,avg:cp.t10.avg,highest:cp.t10.highest,
        t50:cp.t10.c50,t30:cp.t10.c30,sixes:cp.t10.sixes}};
      if(cp.t10.fours!=null)o.batting.fours=cp.t10.fours;
      DB.statOverrides[cp.id]=o; n++;
    }
    /* Seed the imported T10 career BOWLING (real figures). Merge-safe: only
       added when the block is absent, so an admin's manual edit survives a
       reseed, and existing DBs (batting-only overrides) get bowling added.
       overs is stored as "full.ball" so ovrs() converts it back to balls. */
    if(cp.bowlT10&&DB.statOverrides[cp.id]&&!DB.statOverrides[cp.id].bowling){
      const b=cp.bowlT10;
      DB.statOverrides[cp.id].bowling={innings:b.innings,overs:Math.floor(b.balls/6)+'.'+(b.balls%6),
        runs:b.runs,wickets:b.wickets,econ:b.econ,bavg:b.avg,bsr:b.sr,maidens:b.maidens,dots:b.dots,best:b.best};
      n++;
    }
  });
  return n;
}
function loadDB(){
  try{
    const raw=localStorage.getItem(DB_KEY);
    if(raw){ DB=JSON.parse(raw); if(DB.histEcon){
      /* migration: strip the old seeded live match + sim flag from pre-removal DBs */
      DB.matches=DB.matches.filter(mm=>!(mm.id==='m5'&&mm.status==='live'));
      delete DB.simOn;
      if(!Array.isArray(DB.stumps))DB.stumps=[];
      if(!DB.statOverrides||typeof DB.statOverrides!=='object')DB.statOverrides={};
      const n=seedClubPlayers(); if(n)saveDB();
      return DB; } }
  }catch(e){ console.warn('db corrupt, reseeding',e); }
  DB={
    matches:JSON.parse(JSON.stringify(MATCHES)),
    polls:JSON.parse(JSON.stringify(POLLS)),
    announcements:JSON.parse(JSON.stringify(ANNOUNCEMENTS)),
    availability:JSON.parse(JSON.stringify(AVAILABILITY)),
    awards:JSON.parse(JSON.stringify(AWARDS)),
    histEcon:JSON.parse(JSON.stringify(HISTORICAL_ECONOMY)),
    players:[...JSON.parse(JSON.stringify(PLAYERS)),...JSON.parse(JSON.stringify(CLUB_PLAYERS))],
    stumps:[],
    statOverrides:{},
    audit:[{ts:Date.now(),who:'System',act:'Demo database seeded (localStorage)'}],
  };
  const n=seedClubPlayers(); // seed real T10 batting overrides for the club players
  saveDB();
  return DB;
}
function saveDB(){ try{localStorage.setItem(DB_KEY,JSON.stringify(DB));}catch(e){console.warn('save failed',e);} }
function audit(who,act){ DB.audit.push({ts:Date.now(),who,act}); if(DB.audit.length>200)DB.audit=DB.audit.slice(-200); saveDB(); }
function resetDemo(){ DB=null; localStorage.removeItem(DB_KEY); loadDB(); AGG.dirty=true; }

/* Accessors */
const P=id=>DB.players.find(p=>p.id===id);
const M=id=>DB.matches.find(m=>m.id===id);
const doneMatches=()=>DB.matches.filter(m=>m.status==='done');
const schedMatches=()=>DB.matches.filter(m=>m.status==='sched').sort((a,b)=>a.date-b.date);
const activeMatch=()=>DB.matches.find(m=>m.status==='live')||null;
function fmtDate(t){ return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}); }
function fmtTime(t){ return new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); }

/* ---------------- Ball/over math ---------------- */
function overText(balls){ const o=Math.floor(balls/6), b=balls%6; return o+(b?'.'+b:''); }
function ballsOf(overs){ if(!overs)return 0; const p=String(overs).split('.'); return (+p[0])*6+(+(p[1]||0)); }

/* ---------------- Aggregation ----------------
   computeStats(matches) -> per player:
   bat   {innings,runs,balls,fours,sixes,vals,dnf,t30,t50,highest,sr,avg}
   bowl  {innings,balls,runs,wickets,dots,maidens,overs,econ,avg,sr,best}
   field {catches,runouts,stumpings}
   misc  {poms,pomChase,finishChase,bestInnW,consistency}
   Edge cases handled: wides/no-balls (extras, not legal),
   run-outs (ro), incomplete overs (decimal ball math),
   not-out innings (excluded from average, kept in runs). */
function computeStats(matches){
  const a={};
  const get=id=>{
    if(!a[id])a[id]={
      bat:{innings:0,runs:0,balls:0,fours:0,sixes:0,vals:[]},
      bowl:{innings:0,balls:0,runs:0,wickets:0,dots:0,maidens:0},
      field:{catches:0,runouts:0,stumpings:0},
      poms:0,pomChase:0,finishChase:false,bestInnW:0,consistency:null,best:null
    };
    return a[id];
  };
  matches.forEach(m=>{
    const chaseWin=/wickets?/.test(m.result||'');
    m.innings.forEach(inn=>{
      inn.b.forEach(br=>{
        const rec=get(br.id), B=rec.bat;
        B.innings++;
        if(!br.out) B.dnf=(B.dnf||0)+1;
        B.runs+=br.r; B.balls+=br.balls; B.fours+=br.f; B.sixes+=br.s;
        B.vals.push(br.r);
        if(br.r>=30)B.t30=(B.t30||0)+1;
        if(br.r>=50)B.t50=(B.t50||0)+1;
        if(B.highest===null||B.highest===undefined||br.r>B.highest)B.highest=br.r;
        if(br.out&&br.out.how==='ro')rec.field.runouts++;
        if(br.out&&br.out.how==='st')rec.field.stumpings++;
      });
      inn.bl.forEach(bl=>{
        const rec=get(bl.id), R=rec.bowl;
        R.innings++;
        R.balls+=ballsOf(bl.o);
        R.runs+=bl.r; R.wickets+=bl.w;
        R.dots+=(bl.dots||0); R.maidens+=(bl.maiden||0);
        if(bl.w>rec.bestInnW)rec.bestInnW=bl.w;
        if(!rec.best || bl.w>rec.best.w || (bl.w===rec.best.w&&bl.r<rec.best.r))rec.best={w:bl.w,r:bl.r};
      });
      inn.b.forEach(br=>{ if(br.out&&br.out.catch){ get(br.out.catch).field.catches++; } });
      /* finish-chase: top run-getter of a won chase innings */
      if(chaseWin&&inn===m.innings[m.innings.length-1]){
        const top=[...inn.b].sort((x,y)=>y.r-x.r)[0];
        if(top) get(top.id).finishChase=true;
      }
    });
    if(m.poms){
      const rec=get(m.poms);
      rec.poms++;
      if(chaseWin&&P(m.poms)&&P(m.poms).team===(m.innings[1]?m.innings[1].team:m.teams[0]))rec.pomChase++;
    }
  });
  /* derived per player */
  Object.values(a).forEach(rec=>{
    const B=rec.bat, R=rec.bowl;
    B.t30=B.t30||0; B.t50=B.t50||0; B.dnf=B.dnf||0;
    B.sr=B.balls?+(100*B.runs/B.balls).toFixed(1):null;
    const dis=B.innings-B.dnf;
    B.avg=dis?+(B.runs/dis).toFixed(1):null;
    R.overs=R.balls?+(R.balls/6).toFixed(1):0;
    R.econ=R.balls?+(R.runs*6/R.balls).toFixed(2):null;
    R.avg=R.wickets?+(R.runs/R.wickets).toFixed(1):null;
    R.sr=R.wickets?+(R.balls/R.wickets).toFixed(1):null;
    R.best=rec.best?rec.best.w+' / '+rec.best.r:null;
    if(B.vals.length>=4){
      const mu=B.vals.reduce((s,x)=>s+x,0)/B.vals.length;
      rec.consistency=+Math.sqrt(B.vals.reduce((s,x)=>s+(x-mu)*(x-mu),0)/B.vals.length).toFixed(1);
    }
  });
  return a;
}
let _AGG=null;
function AGG(force){
  if(force||_AGG===null||AGG.dirty){
    _AGG=computeStats(doneMatches());
    applyStatOverrides(_AGG);
    AGG.dirty=false;
  }
  return _AGG;
}
/* Admin stats layer: numbers entered in Admin → Players → Edit stats
   for ANY player (seeded included). They OVERRIDE the computed S3
   sample, so leaderboards, cards, radar and the Statistics table all
   reflect the admin's real figures. Only fields the admin actually
   entered are overridden; the rest stay computed. Nothing is
   invented — a cleared field just falls back to "—". */
/* Overrides can carry either BASE figures (runs/wickets/balls/overs…) which
   we recompute rates from, or DISPLAY rates (sr/avg/econ/bavg/bsr) entered
   directly from an external source (e.g. Stumps) — those are used verbatim. */
function applyStatOverrides(agg){
  const ov=DB.statOverrides||{};
  const num=v=>{const n=parseFloat(v);return isFinite(n)?n:null;};
  const ovrs=s=>{ // "14.2" or "14/2" or "86" → total legal balls
    if(s==null)return null;
    const t=String(s).trim();
    if(!t)return null;
    if(t.includes('/')){const o=num(t.split('/')[0]);return o!=null?Math.round(o):null;}
    const [o,b]=t.split('.');
    const B=num(o)!=null?num(o):0;
    const ball=b!=null?num(b):null;
    return B*6+(ball!=null?ball:0);
  };
  Object.keys(ov).forEach(pid=>{
    if(!DB.players.find(p=>p.id===pid))return;
    const rec=agg[pid]=agg[pid]||{bat:{innings:0,runs:0,balls:0,fours:0,sixes:0,vals:[],t30:0,t50:0,dnf:0},bowl:{innings:0,balls:0,runs:0,wickets:0,dots:0,maidens:0},field:{catches:0,runouts:0,stumpings:0},poms:0,pomChase:0,finishChase:false,bestInnW:0,consistency:null,best:null};
    const o=ov[pid]||{};
    const B=rec.bat,R=rec.bowl,F=rec.field;
    if(o.batting){
      if(o.batting.innings!=null){B.innings=num(o.batting.innings)??B.innings; B.dnf=0;} // not-out count unknown → conservative avg, never invented
      if(o.batting.runs!=null)B.runs=num(o.batting.runs)??B.runs;
      if(o.batting.balls!=null)B.balls=num(o.batting.balls)??B.balls;
      if(o.batting.fours!=null)B.fours=num(o.batting.fours)??B.fours;
      if(o.batting.sixes!=null)B.sixes=num(o.batting.sixes)??B.sixes;
      if(o.batting.highest!=null)B.highest=num(o.batting.highest)??B.highest;
      if(o.batting.t50!=null)B.t50=num(o.batting.t50)??B.t50;
      if(o.batting.t30!=null)B.t30=num(o.batting.t30)??B.t30;
      if(o.batting.sr!=null)B.sr=num(o.batting.sr);          // direct display-rate override
      else B.sr=B.balls?+(100*B.runs/B.balls).toFixed(1):null; // else recompute
      const dis=B.innings-(B.dnf||0);
      if(o.batting.avg!=null)B.avg=num(o.batting.avg);
      else B.avg=dis?+(B.runs/dis).toFixed(1):null;
    }
    if(o.bowling){
      if(o.bowling.innings!=null)R.innings=num(o.bowling.innings)??R.innings;
      if(o.bowling.overs!=null){const b=ovrs(o.bowling.overs); if(b!=null)R.balls=b;}
      if(o.bowling.runs!=null)R.runs=num(o.bowling.runs)??R.runs;
      if(o.bowling.wickets!=null)R.wickets=num(o.bowling.wickets)??R.wickets;
      if(o.bowling.dots!=null)R.dots=num(o.bowling.dots)??R.dots;
      if(o.bowling.maidens!=null)R.maidens=num(o.bowling.maidens)??R.maidens;
      if(o.bowling.best!=null&&String(o.bowling.best).trim()){
        const m=String(o.bowling.best).match(/(\d+)\s*(\/|-)\s*(\d+)/);
        if(m){rec.best={w:+m[1],r:+m[3]};R.best=m[1]+' / '+m[3];}
      }
      R.overs=R.balls?+(R.balls/6).toFixed(1):0;
      if(o.bowling.econ!=null)R.econ=num(o.bowling.econ);
      else R.econ=R.balls?+(R.runs*6/R.balls).toFixed(2):null;
      if(o.bowling.bavg!=null)R.avg=num(o.bowling.bavg);
      else R.avg=R.wickets?+(R.runs/R.wickets).toFixed(1):null;
      if(o.bowling.bsr!=null)R.sr=num(o.bowling.bsr);
      else R.sr=R.wickets?+(R.balls/R.wickets).toFixed(1):null;
      if(!R.best&&rec.best)R.best=rec.best.w+' / '+rec.best.r;
    }
    if(o.fielding){
      if(o.fielding.catches!=null)F.catches=num(o.fielding.catches)??F.catches;
      if(o.fielding.runouts!=null)F.runouts=num(o.fielding.runouts)??F.runouts;
      if(o.fielding.stumpings!=null)F.stumpings=num(o.fielding.stumpings)??F.stumpings;
    }
    if(o.poms!=null){rec.poms=num(o.poms)??rec.poms;}
  });
}

/* ---------------- Per-player flat stats row (all common columns) -------
   One row per player: computed S3 sample, with the admin's entered
   figures layered on top (see AGG above). Used by the Players →
   Statistics table. Missing = null → shown as "—", never invented. */
function playerStatistics(){
  const agg=AGG();
  return DB.players.map(p=>{
    const r=agg[p.id]||{bat:{runs:0,sr:null,avg:null,highest:null,fours:0,sixes:0,innings:0},bowl:{wickets:0,econ:null,avg:null,sr:null,overs:0,maidens:0,best:null,dots:0},field:{catches:0,runouts:0,stumpings:0},poms:0,consistency:null};
    const o=(DB.statOverrides||{})[p.id];
    const sr=statRatings(p);
    /* Imported club players (Stumps T10 career): their ONLY source of truth
       is the recorded override — show a field iff it was actually recorded,
       everything else "—" (never a fabricated 0). Bowling/fielding/POM stay
       "—" until the club imports them. */
    if(p.importedT10){
      const n=v=>{const x=parseFloat(v);return (v==null||v==='')?null:(isNaN(x)?null:x);};
      const B=o?.batting||{},W=o?.bowling||{},F=o?.fielding||{};
      return {
        id:p.id,name:p.name,team:p.team,role:p.role,num:p.num,
        runs:n(B.runs),balls:n(B.balls),innings:n(B.innings),sr:n(B.sr),avg:n(B.avg),highest:n(B.highest),
        fours:n(B.fours),sixes:n(B.sixes),t50:n(B.t50),t30:n(B.t30),
        wickets:n(W.wickets),bOvers:n(W.overs),bRuns:n(W.runs),econ:n(W.econ),bAvg:n(W.bavg),bSR:n(W.bsr),maidens:n(W.maidens),dots:n(W.dots),
        catches:n(F.catches),runouts:n(F.runouts),stumpings:n(F.stumpings),
        poms:n(o?.poms),consistency:null,
        ovr:ratingsFor(p).OVR,
        batR:sr.bat,bowlR:sr.bowl,
        adminEntered:!!o,
        hasBattingData:!!Object.keys(B).length,
        hasBowlingData:!!Object.keys(W).length,
      };
    }
    return {
      id:p.id,name:p.name,team:p.team,role:p.role,num:p.num,
      runs:r.bat.runs??0,balls:r.bat.balls??0,innings:r.bat.innings??0,sr:r.bat.sr??null,avg:r.bat.avg??null,highest:r.bat.highest??null,
      fours:r.bat.fours??0,sixes:r.bat.sixes??0,t50:r.bat.t50??0,t30:r.bat.t30??0,
      wickets:r.bowl.wickets??0,bOvers:r.bowl.overs??0,bRuns:r.bowl.runs??0,econ:r.bowl.econ??null,bAvg:r.bowl.avg??null,bSR:r.bowl.sr??null,maidens:r.bowl.maidens??0,dots:r.bowl.dots??0,
      catches:r.field.catches??0,runouts:r.field.runouts??0,stumpings:r.field.stumpings??0,
      poms:r.poms??0,consistency:r.consistency??null,
      ovr:ratingsFor(p).OVR,
      batR:sr.bat,bowlR:sr.bowl,
      adminEntered:!!o,
      hasBattingData:!!(r.bat.innings>0||r.bat.runs>0||o?.batting),
      hasBowlingData:!!(r.bowl.innings>0||r.bowl.wickets>0||o?.bowling),
    };
  });
}
/* Effective per-player stats (computed S3 sample + admin overrides merged)
   for pre-filling the admin editor. null/undefined fields show as "—". */
function prefillStats(pid){
  const r=AGG()[pid];
  const o=(DB.statOverrides||{})[pid]||{};
  const out={batting:{},bowling:{},fielding:{},poms:null};
  if(r){
    out.batting={innings:r.bat.innings,runs:r.bat.runs,balls:r.bat.balls,sr:r.bat.sr??'',avg:r.bat.avg??'',highest:r.bat.highest??'',fours:r.bat.fours,sixes:r.bat.sixes};
    out.bowling={innings:r.bowl.innings,overs:r.bowl.overs||'',runs:r.bowl.runs,wickets:r.bowl.wickets,econ:r.bowl.econ??'',bavg:r.bowl.avg??'',bsr:r.bowl.sr??'',maidens:r.bowl.maidens,best:r.bowl.best?r.bowl.best.split(' / '):['',''],dots:r.bowl.dots};
    out.fielding={catches:r.field.catches,runouts:r.field.runouts,stumpings:r.field.stumpings};
    out.poms=r.poms;
  }
  return {effective:out,marked:!!o};
}
function setStatOverride(pid,patch){
  if(!DB.statOverrides)DB.statOverrides={};
  DB.statOverrides[pid]=DB.statOverrides[pid]||{};
  /* Drop no-op entries: a field left blank, or equal to the computed S3
     baseline, is NOT an override — it would just duplicate the sample.
     Only what the admin actually changed is stored. */
  const base=computeStats(doneMatches())[pid]||{bat:{},bowl:{},field:{},poms:0};
  const bB=base.bat||{},bW=base.bowl||{},bF=base.field||{};
  const same=(v,ref)=>{ if(v===''||v==null)return false; const n=parseFloat(v);const r=ref==null?NaN:+ref; return isFinite(n)&&isFinite(r)&&n===r; };
  const put=(sec,key,v,ref)=>{ if(v===''||v==null)return; if(same(v,ref))return; DB.statOverrides[pid][sec][key]=v; };
  if(patch.batting){
    DB.statOverrides[pid].batting={};
    put('batting','innings',patch.batting.innings,bB.innings);
    put('batting','runs',patch.batting.runs,bB.runs);
    put('batting','balls',patch.batting.balls,bB.balls);
    put('batting','sr',patch.batting.sr,bB.sr);
    put('batting','avg',patch.batting.avg,bB.avg);
    put('batting','highest',patch.batting.highest,bB.highest);
    put('batting','fours',patch.batting.fours,bB.fours);
    put('batting','sixes',patch.batting.sixes,bB.sixes);
    if(!Object.keys(DB.statOverrides[pid].batting).length)delete DB.statOverrides[pid].batting;
  }
  if(patch.bowling){
    DB.statOverrides[pid].bowling={};
    put('bowling','innings',patch.bowling.innings,bW.innings);
    put('bowling','overs',patch.bowling.overs,bW.overs||null);
    put('bowling','runs',patch.bowling.runs,bW.runs);
    put('bowling','wickets',patch.bowling.wickets,bW.wickets);
    put('bowling','econ',patch.bowling.econ,bW.econ);
    put('bowling','bavg',patch.bowling.bavg,bW.avg);
    put('bowling','bsr',patch.bowling.bsr,bW.sr);
    put('bowling','maidens',patch.bowling.maidens,bW.maidens);
    put('bowling','dots',patch.bowling.dots,bW.dots);
    if(patch.bowling.best!=null&&patch.bowling.best!==''){
      const s=patch.bowling.best; // stored as "W/R" string
      if(s!==(bW.best||''))DB.statOverrides[pid].bowling.best=s;
    }
    if(!Object.keys(DB.statOverrides[pid].bowling).length)delete DB.statOverrides[pid].bowling;
  }
  if(patch.fielding){
    DB.statOverrides[pid].fielding={};
    put('fielding','catches',patch.fielding.catches,bF.catches);
    put('fielding','runouts',patch.fielding.runouts,bF.runouts);
    put('fielding','stumpings',patch.fielding.stumpings,bF.stumpings);
    if(!Object.keys(DB.statOverrides[pid].fielding).length)delete DB.statOverrides[pid].fielding;
  }
  if(patch.poms!=null){ if(same(patch.poms,base.poms||0))delete DB.statOverrides[pid].poms; else DB.statOverrides[pid].poms=patch.poms; }
  if(!Object.keys(DB.statOverrides[pid]).length)delete DB.statOverrides[pid];
  saveDB();AGG.dirty=true;
}
function clearStatOverride(pid){
  delete DB.statOverrides[pid]; saveDB();AGG.dirty=true;
}

/* All-time context (imported club record, S1–S2 era — labelled as such in UI) */
const H2H_ALLTIME_IMPORTED={played:5,dom:2,des:3};

/* ---------------- Team form (W/L from S3 sample + imported context) ---- */
function s3Results(){
  return doneMatches().map(m=>{
    const win=(m.result.match(/(DOM|DES)/)||[''])[0];
    return {id:m.id,m,win};
  });
}
function teamForm(){
  const res=s3Results();
  const out={DOM:{w:0,l:0,seq:[]},DES:{w:0,l:0,seq:[]}};
  res.forEach(r=>{
    out[r.win].w++;
    out[r.win==='DOM'?'DES':'DOM'].l++;
    out.DOM.seq.push(r.win==='DOM'?'W':'L');
    out.DES.seq.push(r.win==='DES'?'W':'L');
  });
  out.DOM.wo=H2H_ALLTIME_IMPORTED.dom; out.DES.wo=H2H_ALLTIME_IMPORTED.des;
  out.DOM.lo=H2H_ALLTIME_IMPORTED.des; out.DES.lo=H2H_ALLTIME_IMPORTED.dom;
  return out;
}

/* ---------------- Card ratings (transparent formula) ----------------
   BAT  = 25 + runs*0.18 + SR*0.05 + highest*0.08            (capped 99)
   BOWL = 25 + wickets*5 + economyPts                        (capped 99)
        economyPts: econ<=6.0→20 · <=7.0→15 · <=8.0→10 · <=9.0→6 · else 2
   FLD  = 30 + catches*6 + runouts*12 + stumpings*8         (capped 99)
   OVR  = role-weighted mix (see weights below)
   Rarity: 85+ Legendary · 80–84 Elite · 74–79 Gold · 66–73 Silver · <66 Bronze */
const clampN=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function econPts(rec){
  if(!rec||rec.bowl.overs<0.5||rec.bowl.econ===null)return 10;
  const e=rec.bowl.econ;
  if(e<=6.0)return 20; if(e<=7.0)return 15; if(e<=8.0)return 10; if(e<=9.0)return 6; return 2;
}
function ratingsFor(p){
  const rec=AGG()[p.id]||{bat:{runs:0,sr:null,highest:null},bowl:{wickets:0,econ:null,overs:0},field:{}};
  const BAT=clampN(25+rec.bat.runs*0.18+(rec.bat.sr||0)*0.05+(rec.bat.highest||0)*0.08,25,99);
  const BOWL=clampN(25+rec.bowl.wickets*5+econPts(rec),25,99);
  const FLD=clampN(30+(rec.field.catches||0)*6+(rec.field.runouts||0)*12+(rec.field.stumpings||0)*8,30,99);
  const role=p.role;
  let w;
  if(role==='Bowler'||role==='Finisher')w=[0.20,0.60,0.20];
  else if(role==='All-rounder')w=[0.45,0.40,0.15];
  else if(role==='Wicketkeeper')w=[0.60,0.15,0.25];
  else w=[0.70,0.10,0.20];
  const OVR=Math.round(BAT*w[0]+BOWL*w[1]+FLD*w[2]);
  return {BAT:Math.round(BAT),BOWL:Math.round(BOWL),FLD:Math.round(FLD),OVR};
}
function rarityOf(o){
  if(o>=85)return 'legend'; if(o>=80)return 'elite'; if(o>=74)return 'gold'; if(o>=66)return 'silver'; return 'bronze';
}
const RARITY_LABEL={legend:'Legendary',elite:'Elite',gold:'Gold',silver:'Silver',bronze:'Bronze',potw:'Player of the Week'};

/* ---------------- Card BAT / BOWL ratings from real stats ----------------
   No invented OVR, no gold/silver tiers. Each bar is a transparent 0-99 rating
   derived straight from the recorded numbers:
   BAT  = f(runs, strike rate, highest)   — real T10 career for club players,
   BOWL = f(wickets, overs, economy)      — shown ONLY where bowling records
                                              exist; club imported players have
                                              no bowling data yet → null ("—"). */
/* Rating pill tiers (the club's UI look): green ≥80 · blue 70–79 · gold <70 ·
   black "—" when there's no record. Nulls are never filled in. */
function rateTier(v){ return v>=80?'rp-high':(v>=70?'rp-mid':'rp-low'); }
/* One tier-coloured pill ("" + note → tooltip when no record). */
function ratePill(v,note){
  if(v==null||v==='')return `<span class="rate-pill rp-none"${note?` title="${note}"`:''}>—</span>`;
  return `<span class="rate-pill ${rateTier(v)}">${v}</span>`;
}
function statRatings(p){
  const r=AGG()[p.id]||{};
  /* CLUB PLAYERS: the club-supplied authoritative card ratings
     (T10_CARD_RATINGS, out of 100). bowl null = no bowling record on file →
     "—", never a guess. */
  if(p.importedT10){
    const off=(typeof T10_CARD_RATINGS!=='undefined')?T10_CARD_RATINGS[p.name]:null;
    if(off){
      return {bat:off.bat,bowl:off.bowl==null?null:off.bowl,
        batLabel:'T10 card rating',bowlLabel:off.bowl==null?null:'T10 card rating',source:'official'};
    }
  }
  const batSrc=p.importedT10?(p.t10||{}):(r.bat||{});
  const bat=clampN(20+(batSrc.runs||0)*0.03+(batSrc.sr||0)*0.25+(batSrc.highest||0)*0.2,20,99);
  let bowlSrc=null,bowlLabel=null;
  if(p.importedT10){
    /* Imported T10 career bowling (real Stumps figures). Prefer the player's
       own bowlT10; fall back to a by-name lookup so EXISTING browser DBs
       (seeded before bowlT10 existed) still resolve it. balls→overs. */
    let bw=p.bowlT10;
    if(!bw) bw=(STUMPS_T10_BOWLING||[]).find(x=>x.name===p.name||x.srcName===p.name)||null;
    if(bw){ bowlSrc={...bw,overs:Math.round((bw.balls/6)*10)/10}; bowlLabel='T10 career'; }
  } else {
    bowlSrc=(r.bowl||null); bowlLabel=bowlSrc?'sample':null;
  }
  const hasBowl=bowlSrc&&(bowlSrc.wickets!=null||bowlSrc.overs>0);
  const bowl=hasBowl?clampN(20+(bowlSrc.wickets||0)*1.2+(bowlSrc.overs||0)*0.3+(bowlSrc.econ!=null?Math.max(0,(12-bowlSrc.econ))*1.5:0),20,99):null;
  return {bat:Math.round(bat),bowl:bowl==null?null:Math.round(bowl),
    batLabel:p.importedT10?'T10 career':'sample',bowlLabel,source:'formula'};
}

/* Player of the Week — leader of the Week-MVP poll (po2) */
function weekMVP(){
  const poll=DB.polls.find(p=>p.id==='po2');
  if(!poll)return 'p06';
  let bi=0; poll.votes.forEach((v,i)=>{ if(v>poll.votes[bi])bi=i; });
  const p=DB.players.find(x=>x.name===poll.opts[bi]);
  return p?p.id:'p06';
}

/* ---------------- Leaderboards ----------------
   filters: {minM, team, format, season}
   season 'hist' → imported economy board (exact values, labelled)
   source returned: 'calc' (computed from matches) or 'hist' (imported) */
function leaderboard(cat,filters={}){
  const season=filters.season||'all';
  if(season==='hist'&&cat==='econ'){
    const src=(DB.histEcon||HISTORICAL_ECONOMY).slice().sort((a,b)=>a.econ-b.econ)
      .map(e=>({hist:true,name:e.name,val:e.econ,extra:'Imported · min '+HIST_MIN_MATCHES+' matches'+(e.src?' · '+e.src:'')}));
    return {rows:src,top:src.slice(0,3),unit:'econ',
      hint:'Exact values imported by the club (S1–S2 era, min '+HIST_MIN_MATCHES+' matches). No S3 match data exists for these players, so no other stats are shown or invented.',
      source:'hist',agg:null};
  }
  /* Imported Stumps season stats (real data, kept separate from the computed S3 sample).
     Only boards whose metric we actually imported are served; anything else is an
     honest empty result rather than an invented number. */
  if(season==='stumps'){
    let rows=stumpsStats(cat);
    const teamF=filters.team||'all';
    if(teamF!=='all')rows=rows.filter(r=>{const t=r.team||'';return t.toUpperCase().includes(teamF)||t.toUpperCase().startsWith(teamF==='DOM'?'DOM':'DES');});
    const none=()=>({rows:[],top:[],unit:'',hint:'No players have this Stumps stat imported yet. Add it in Admin → CSV → Import Stumps stats.',source:'stumps',agg:null});
    if(!rows.length)return none();
    const asc=L_ASC.has(cat);
    rows.sort((a,b)=>(asc?((a.val??Infinity)-(b.val??-Infinity)):((b.val??-Infinity)-(a.val??Infinity))));
    const top=rows.slice(0,3);
    return {rows,top,unit:STUMPS_META[cat]||'stat',hint:'Imported from the Stumps scorer app — real recorded stats, clearly separate from the S3 computed sample.',source:'stumps',agg:null};
  }
  /* Seeded T10 career export (club-supplied screenshots, STUMPS_T10_CAREER).
     Batting-only for now — bowling/economy columns arrive with the next
     upload, so unknown categories return an honest empty result, never 0s. */
  if(season==='career'){
    const minM=filters.minM||1;
    const q=(filters.search||'').trim().toLowerCase();
    const rows=careerT10Stats(cat)
      .filter(r=>r.matches==null||r.matches>=minM)
      .filter(r=>!q||r.name.toLowerCase().includes(q)); // search narrows BOTH the card and the list
    const srcCat=CAREER_SRC[cat]||{};
    if(!rows.length)return {rows:[],top:[],unit:'',hint:cat==='matches'?'No players in the T10 career export meet the minimum-matches filter.':'No '+ (CAREER_BOARD_LABEL[cat]||'this') +' data in the T10 career export yet.',source:'career',agg:null};
    rows.sort((a,b)=>(srcCat.asc?((a.val??Infinity)-(b.val??-Infinity)):((b.val??-Infinity)-(a.val??Infinity))));
    const top=rows.slice(0,3);
    const meta=(srcCat.data==='bowl')?STUMPS_T10_BOWLING_META:STUMPS_T10_CAREER_META;
    return {rows,top,unit:meta.source,hint:meta.note,source:'career',agg:null};
  }
  let ms=doneMatches();
  if(filters.format)ms=ms.filter(m=>m.format===filters.format);
  const agg=computeStats(ms);
  applyStatOverrides(agg); // admin-entered figures override the computed sample
  const minM=filters.minM||1;
  const team=filters.team||'all';
  /* The computed S3 board is the DEMO squad only. Imported club players
     (p.importedT10, team CLB) carry their own Stumps T10 career data and
     belong to the Career board — keep them out of the S3 sample so imported
     figures are never mixed with computed ones. (Their bat/bowl are null,
     which would otherwise trip the val() fallback.) */
  const pool=DB.players.filter(p=>(team==='all'||p.team===team)&&agg[p.id]&&!p.importedT10);

  const L={
    runs:    {hint:'Most runs',val:r=>r.bat.runs,need:'bat',min:minM,fmt:v=>v+' runs'},
    sr:      {hint:'Highest strike rate',val:r=>r.bat.sr,need:'bat',min:minM,fmt:v=>(v==null?'—':v+' SR')},
    avg:     {hint:'Best batting average',val:r=>r.bat.avg,need:'bat',min:minM,fmt:v=>(v==null?'—':v+' avg')},
    high:    {hint:'Highest individual score',val:r=>r.bat.highest,need:'bat',min:minM,fmt:v=>(v==null?'—':v+'*')},
    sixes:   {hint:'Most sixes',val:r=>r.bat.sixes,need:'bat',min:minM},
    fours:   {hint:'Most fours',val:r=>r.bat.fours,need:'bat',min:minM},
    fifties: {hint:'Most 50+ innings',val:r=>r.bat.t50,need:'bat',min:minM},
    thirties:{hint:'Most 30+ innings',val:r=>r.bat.t30,need:'bat',min:minM},
    pom:     {hint:'Most Player-of-the-Match awards',val:r=>r.poms,fmt:v=>v+'×'},
    wickets: {hint:'Most wickets',val:r=>r.bowl.wickets,need:'bowl',minOv:2,fmt:v=>v+' wkts'},
    econ:    {hint:'Lowest economy rate (lower is better, 2+ overs)',val:r=>r.bowl.econ,need:'bowl',minOv:2,asc:true},
    bavg:    {hint:'Best bowling average (runs per wicket)',val:r=>r.bowl.avg,need:'bowl',minW:1,asc:true},
    bsr:     {hint:'Best bowling strike rate (balls per wicket, lower is better)',val:r=>r.bowl.sr,need:'bowl',minW:1,asc:true},
    best:    {hint:'Best bowling figures',val:r=>r.bowl.best?r.bowl.best.split(' / ').map(Number):null,need:'bowl',minW:1,fmt:v=>v?(v[0]+' / '+v[1]):'—',sortv:v=>v?(v[0]*1000-v[1]):-1e9,desc:false},
    dots:    {hint:'Most dot balls',val:r=>r.bowl.dots,need:'bowl',minOv:2},
    maidens: {hint:'Most maiden overs',val:r=>r.bowl.maidens,need:'bowl'},
    catches: {hint:'Most catches',val:r=>(r.field?r.field.catches:0)},
    runouts: {hint:'Most run-out dismissals',val:r=>(r.field?r.field.runouts:0)},
    stump:   {hint:'Most stumpings',val:r=>(r.field?r.field.stumpings:0)},
    mvp:     {hint:'MVP ranking — overall card rating',val:p=>ratingsFor(p).OVR,fmt:v=>v+' OVR'},
    impact:  {hint:'Player impact rating (card formula)',val:p=>ratingsFor(p).OVR,fmt:v=>v+' OVR'},
    consistency:{hint:'Lowest std-dev across 4+ innings (more consistent)',val:r=>r.consistency,asc:true,fmt:v=>(v==null?'—':v+' σ')},
    form:    {hint:'Recent form (last 3 team results, S3 sample)',val:p=>{const s=teamForm()[p.team].seq.slice(-3);return {w:s.filter(x=>x==='W').length,seq:s};},fmt:v=>v.seq.join(' ')||'—',sortv:v=>-v.w,desc:false},
    allround:{hint:'Best all-rounder (declared role, card OVR)',val:p=>ratingsFor(p).OVR,fmt:v=>v+' OVR',roles:['All-rounder']},
  };
  const cfg=L[cat]||L.runs;
  let rows=pool.filter(p=>{
    const r=agg[p.id];
    if(cfg.need==='bat'&&r.bat.innings<cfg.min)return false;
    if(cfg.need==='bowl'&&r.bowl.overs<(cfg.minOv||0))return false;
    if(cfg.minW&&r.bowl.wickets<cfg.minW)return false;
    if(cfg.roles&&!(cfg.roles.includes(p.role)||!p.role.includes('All')))return true;
    const v=cfg.val(p)||cfg.val(r)||0;
    if(cfg.asc){ if(v==null||v===undefined)return false; }
    return true;
  });
  rows.sort((A,B)=>{
    let a=cfg.sortv?(cfg.sortv(cfg.val(A)||cfg.val(agg[A.id]))):((cfg.val(A))||(cfg.val(agg[A.id])));
    let b=cfg.sortv?(cfg.sortv(cfg.val(B)||cfg.val(agg[B.id]))):((cfg.val(B))||(cfg.val(agg[B.id])));
    if(a==null||a===undefined)a=cfg.asc?Infinity:-Infinity;
    if(b==null||b===undefined)b=cfg.asc?Infinity:-Infinity;
    if(a==b)return 0;
    return cfg.asc?(a<b?1:-1):(a>b?1:-1);
  });
  const top=rows.slice(0,3).map(p=>p.id);
  return {rows:rows.slice(0,12).map(p=>p.id),top,unit:cfg.hint.split(' ')[0],hint:cfg.hint+(filters.format?' · '+filters.format:''),source:'calc',agg};
}

/* ---------------- Match helpers ---------------- */
function currentInn(m){ return m.innings[m.innings.length-1]; }
function scoreInfo(m){
  if(!m.innings||!m.innings.length)return {ci:null};
  const ci=currentInn(m);
  const target=m.innings.length>1?m.innings[0].score+1:null;
  const ballsLeft=ci.live?ci.live.ballsLeft:0;
  const totalBalls=ballsOf(ci.overs||'0');
  const crr=totalBalls?+(ci.score*6/totalBalls).toFixed(2):0;
  let rrr=null,need=null;
  if(target!==null){ need=Math.max(0,target-ci.score); rrr=need>0&&ballsLeft>0?+(need*6/ballsLeft).toFixed(2):(need<=0?0:null); }
  let partner=null;
  if(ci.live){
    const s=ci.b.find(x=>x.id===ci.live.striker), n=ci.b.find(x=>x.id===ci.live.nonStriker);
    partner={id:ci.live.striker,runs:((s&&s.r)||0)+((n&&n.r)||0),balls:((s&&s.balls)||0)+((n&&n.balls)||0)};
  }
  return {ci,target,ballsLeft,crr,rrr,need,partner};
}
function statusText(m){
  if(m.status==='sched')return 'Scheduled · '+fmtDate(m.date)+' '+fmtTime(m.date);
  if(m.status==='live'){
    const s=scoreInfo(m);
    return s.ci.team+' '+s.ci.score+'/'+s.ci.wkts+' ('+s.ci.overs+') · need '+(s.need==null?'—':s.need)+' off '+(s.ballsLeft||'—');
  }
  return m.result||'Completed';
}
function pomForMatch(m){ return m.poms?P(m.poms):null; }

/* ---------------- Live scoring (ball engine — admin-driven) ---------
   No seeded live match and no auto-simulation in the demo. A scorer
   starts a scheduled match live (startLive) and records balls here.
   kinds: '0'..'3' runs · '4' · '6' · 'w' wicket (bowled) · 'ro' run-out ·
          'wd' wide · 'nb' no-ball.
   Wides/no-balls are NOT legal deliveries (no batter ball count,
   no strike rotation). Run-outs: if the striker was run out, the
   non-striker takes the striker's end; otherwise strike is unchanged.
   Innings 1 ends on 10 wickets / balls exhausted → innings 2 begins
   automatically. Innings 2 ends on target (tie → Super Over note),
   10 wickets, or balls exhausted. */
function fmtBalls(format){
  if(format==='T10')return 60;
  if(format==='12-over')return 72;
  return 120;
}
function battingOrder(team){
  const ps=DB.players.filter(p=>p.team===team);
  const keepers=ps.filter(p=>p.role==='Wicketkeeper');
  const openers=ps.filter(p=>p.role==='Opener'||p.role==='Striker'||p.role==='Anchor');
  const rest=ps.filter(p=>!keepers.includes(p)&&!openers.includes(p));
  return [...keepers,...openers,...rest].map(p=>p.id);
}
function bowlerFirst(team){
  const ps=DB.players.filter(p=>p.team===team);
  const bw=ps.find(p=>p.role==='Bowler'||p.role==='Finisher')||ps.find(p=>p.role==='All-rounder');
  return bw?bw.id:ps[0].id;
}
/* Mark a scheduled match live and set up innings 1 state */
function startLive(m){
  m.status='live';
  if(!m.innings||!m.innings.length){
    const batting=m.teams[0], bowling=m.teams[1];
    const bo=battingOrder(batting);
    m.innings=[{
      team:batting,score:0,wkts:0,overs:'0',extras:0,
      b:bo.slice(0,2).map(id=>({id,r:0,balls:0,f:0,s:0,out:null})),
      bl:[{id:bowlerFirst(bowling),o:'0',r:0,w:0,econ:0,dots:0,maiden:0,best:null}],
      live:{striker:bo[0],nonStriker:bo[1],currentBowler:bowlerFirst(bowling),ballsLeft:fmtBalls(m.format)}
    }];
  }
  saveDB();AGG.dirty=true;
}
function startSecondInnings(m){
  const i1=m.innings[0];
  i1.done=true; delete i1.live;
  const batting=m.teams[1], bowling=m.teams[0];
  const bo=battingOrder(batting);
  m.innings.push({
    team:batting,score:0,wkts:0,overs:'0',extras:0,
    b:bo.slice(0,2).map(id=>({id,r:0,balls:0,f:0,s:0,out:null})),
    bl:[{id:bowlerFirst(bowling),o:'0',r:0,w:0,econ:0,dots:0,maiden:0,best:null}],
    live:{striker:bo[0],nonStriker:bo[1],currentBowler:bowlerFirst(bowling),ballsLeft:fmtBalls(m.format)}
  });
  m.result=i1.team+' posted '+i1.score+'/'+i1.wkts+' ('+i1.overs+')';
  saveDB();AGG.dirty=true;
}
function finishMatch(m){
  const i1=m.innings[0], i2=m.innings[m.innings.length-1];
  i2.done=true; delete i2.live;
  m.status='done';
  const target=i1.score+1;
  if(i2.score>target)m.result=i2.team+' won by '+(10-i2.wkts)+' wicket'+(10-i2.wkts===1?'':'s');
  else if(i2.score===target)m.result='Tied — Super Over decides (result pending in demo)';
  else m.result=i1.team+' won by '+(target-i2.score)+' runs';
  const winTeam=m.result.match(/(DOM|DES)/)?m.result.match(/(DOM|DES)/)[0]:i1.team;
  let best=null,bv=0;
  const winInn=m.innings.find(i=>i.team===winTeam)||i2;
  winInn.b.forEach(br=>{const v=br.r*2+(br.f||0)*3+(br.s||0)*4;if(v>bv){bv=v;best=br.id;}});
  winInn.bl.forEach(bl=>{const v=(bl.w||0)*10;if(v>bv){bv=v;best=bl.id;}});
  if(best)m.poms=best;
  saveDB();AGG.dirty=true;
}
function nextBatter(ci){
  const used=new Set(ci.b.map(x=>x.id));
  const squad=DB.players.filter(p=>p.team===ci.team).map(p=>p.id);
  return squad.find(id=>!used.has(id))||null;
}
function applyBall(m,kind,meta={}){
  const ci=currentInn(m);
  if(!ci||ci.done)return {err:'Innings not in progress'};
  if(!ci.live)return {err:'No live state on this innings'};
  const first=m.innings[0];
  const isChase=m.innings.length>1;
  const target=isChase?first.score+1:null;
  const striker=P(ci.live.striker),nonS=P(ci.live.nonStriker);
  const bowler=P(ci.live.currentBowler);
  if(!striker||!nonS||!bowler)return {err:'Live state incomplete (missing striker/non-striker/bowler)'};
  const legal=kind!=='wd'&&kind!=='nb';
  if(legal)ci.live.ballsLeft--;
  ci.overs=overText(ballsOf(ci.overs)+(legal?1:0));
  let fx=null,wk=false,txt='';
  const bRowOf=id=>{let r=ci.b.find(x=>x.id===id);if(!r){r={id,r:0,balls:0,f:0,s:0,out:null};ci.b.push(r);}return r;};
  if(kind==='wd'||kind==='nb'){
    ci.score+=1;ci.extras=(ci.extras||0)+1;
    const br=ci.bl.find(x=>x.id===bowler.id);if(br)br.r+=1;
    txt=kind==='wd'?'WIDE. +1 extra.':'NO-BALL. +1 to the striker.';
  }else{
    let runs=0;
    if(kind==='4'){runs=4;fx='4';}
    else if(kind==='6'){runs=6;fx='6';}
    else if(kind==='w'){
      wk=true;
      const bat=meta.bat==='nonStriker'?nonS:striker;
      const rb=bRowOf(bat.id);
      rb.out={by:bowler.id,how:meta.how||'b',catch:meta.catch||null};
      ci.wkts++;
      const bw=ci.bl.find(x=>x.id===bowler.id);
      if(bw){bw.w++;const parts=(bw.best||'0/0').split('/');bw.best=Math.max(bw.w,+parts[0])+' / '+bw.r;}
      ci.fow=ci.fow||[];
      ci.fow.push([String(ci.score),ci.overs,bat.name,meta.how==='lb'?bowler.name+' (lb)':bowler.name]);
      const nx=nextBatter(ci);
      if(nx){ci.b.push({id:nx,r:0,balls:0,f:0,s:0,out:null});ci.live.striker=nx;}
      else ci.live.striker=null;
      txt='WICKET! '+bat.name+' out for '+rb.r+' — '+bowler.name+'.';
    }
    else if(kind==='ro'){
      wk=true;runs=1;
      const bat=meta.bat==='nonStriker'?nonS:striker;
      const rb=bRowOf(bat.id);
      rb.out={by:meta.by||nonS.id,how:'ro'};
      ci.wkts++;
      ci.fow=ci.fow||[];
      ci.fow.push([String(ci.score+1),ci.overs,bat.name,'run out']);
      const nx=nextBatter(ci);
      if(nx){
        ci.b.push({id:nx,r:0,balls:0,f:0,s:0,out:null});
        if(meta.bat!=='nonStriker'){ ci.live.striker=ci.live.nonStriker;ci.live.nonStriker=nx; }
        else ci.live.nonStriker=nx;
      }
      txt='RUN OUT! '+bat.name+' has to go. ';
    }
    else runs=+kind||0;
    if(!wk){
      const r=bRowOf(ci.live.striker);
      r.r+=runs; ci.score+=runs;
      if(legal){
        r.balls++;
        if(kind==='4')r.f++;
        if(kind==='6')r.s++;
        if(runs%2===1||kind==='4'||kind==='6'){
          ci.live.striker=ci.live.nonStriker;ci.live.nonStriker=striker.id;
        }
      }
      if(runs>0){const br=ci.bl.find(x=>x.id===bowler.id);if(br)br.r+=runs;}
      else if(legal){const br=ci.bl.find(x=>x.id===bowler.id);if(br)br.dots=(br.dots||0)+1;}
    }
    if(kind==='4')txt='FOUR! '+striker.name+' to the boundary. ';
    else if(kind==='6')txt='SIX! '+striker.name+' into the crowd. ';
    else if(runs>0&&runs<=3)txt=runs+' run'+(runs>1?'s':'')+' to '+striker.name.split(' ')[0]+'. ';
  }
  txt+=ci.team+' '+ci.score+'/'+ci.wkts+' ('+ci.overs+')';
  m.ballByBall=m.ballByBall||[];
  m.ballByBall.push({ball:ci.overs,kind:fx||kind,text:txt});
  m.lastUpdated=Date.now();
  if(isChase){
    m.result=ci.team+' chasing '+target+' · need '+Math.max(0,target-ci.score)+' off '+ci.live.ballsLeft;
  }else{
    m.result=ci.team+' batting · '+ci.score+'/'+ci.wkts+' ('+ci.overs+')';
  }
  let done=false;
  if(!isChase){
    if(ci.wkts>=10||ci.live.ballsLeft===0){startSecondInnings(m);done=true;}
  }else{
    if(ci.score>=target||ci.wkts>=10||ci.live.ballsLeft===0){finishMatch(m);done=true;}
  }
  saveDB();AGG.dirty=true;
  return {kind,fx,txt,wk,done};
}

/* ---------------- Rivalry stats ---------------- */
function rivalryStats(){
  const s3=s3Results();
  const wDOM=s3.filter(r=>r.win==='DOM').length,wDES=s3.filter(r=>r.win==='DES').length;
  const all={
    played:H2H_ALLTIME_IMPORTED.played+s3.length,
    dom:H2H_ALLTIME_IMPORTED.dom+wDOM,
    des:H2H_ALLTIME_IMPORTED.des+wDES,
  };
  const streak=t=>{
    let s=0;
    [...s3].reverse().forEach(r=>{ if(r.win===t)s++; });
    return s;
  };
  let hi=null;
  doneMatches().forEach(m=>m.innings.forEach(inn=>{ if(!hi||inn.score>hi.score)hi={score:inn.score,team:inn.team,match:m.id}; }));
  let biggest=null;
  doneMatches().forEach(m=>{
    const runM=m.result.match(/by (\d+) runs/);
    if(runM){ m.margin=+runM[1]; }
    else if(/wickets/.test(m.result)){ const ci=m.innings[m.innings.length-1]; m.margin=(10-ci.wkts)*12; }
    if(m.margin!=null&&(!biggest||m.margin>biggest.margin))biggest=m;
  });
  return {
    s3,all,wDOM,wDES,
    pctDOM:+(100*all.dom/(all.played||1)).toFixed(1),
    pctDES:+(100*all.des/(all.played||1)).toFixed(1),
    streakDOM:streak('DOM'),streakDES:streak('DES'),
    highest:hi,biggest:biggest?{margin:biggest.margin,match:biggest.id,result:biggest.result}:null
  };
}

/* ---------------- Club counters ---------------- */
function clubStats(){
  let runs=0,wkts=0,sixes=0,maidens=0,best=null;
  doneMatches().forEach(m=>m.innings.forEach(inn=>{
    runs+=inn.score; wkts+=inn.wkts;
    inn.b.forEach(br=>{sixes+=br.s;});
    inn.bl.forEach(b=>{maidens+=b.maiden||0;});
    if(!best||inn.score>best)best=inn.score;
  }));
  let catches=0;
  Object.values(AGG()).forEach(r=>{catches+=r.field.catches;});
  return {
    matches:doneMatches().length,runs,wkts,sixes,catches,maidens,best:best||0,
    played:H2H_ALLTIME_IMPORTED.played+doneMatches().length
  };
}

/* ---------------- Analytics ----------------
   Every metric here states its formula; nothing is invented. */
function analyticsFor(pid){
  const p=P(pid),rec=AGG()[pid]||{bat:{},bowl:{}};
  const bat=rec.bat||{},bowl=rec.bowl||{};
  const boundaryPct=bat.balls?+((bat.fours+bat.sixes)/bat.balls*100).toFixed(1):0;
  const dotPct=bowl.balls?+((bowl.dots||0)/bowl.balls*100).toFixed(1):0;
  let pressure=null;
  const vals=bat.vals||[];
  if(vals.length>=6){
    const avg=l=>l.reduce((s,x)=>s+x,0)/l.length;
    pressure=+(avg(vals.slice(-3))-avg(vals.slice(0,3))).toFixed(1);
  }
  return {p,rec,boundaryPct,dotPct,pressure};
}
/* partnerships derived from fall-of-wickets + final total (real data) */
function partnershipsOf(inn){
  if(!inn.fow||!inn.fow.length)return [];
  const rows=[];let prev=0;
  inn.fow.forEach((f,i)=>{ rows.push({label:'WK '+(i+1),runs:+f[0]-prev,bat:f[2],at:f[1]}); prev=+f[0]; });
  rows.push({label:'WK '+(inn.fow.length+1)+' (unclosed)',runs:inn.score-prev,bat:'at close',at:inn.overs});
  return rows;
}
/* momentum: cumulative runs over overs from recorded obb */
function momentumOf(inn){
  if(!inn.obb)return null;
  let acc=0;return inn.obb.map((x,i)=>{acc+=x;return {x:i+1,y:acc};});
}
/* powerplay/death splits need delivery-level data — say so honestly */
function phaseNote(){
  return 'Powerplay / death-over splits need delivery-level batter-vs-over data, which the demo database does not record. No fabricated split is shown.';
}

/* ---------------- Achievements + XP ---------------- */
function achieveState(pid){
  const rec=AGG()[pid]||{bat:{},bowl:{},field:{},poms:0,bestInnW:0,consistency:null};
  /* ACHIEVEMENTS tests read the 'bats' alias of the bat record + captainWins
     (no match data for captaincy in the S3 sample — always 'no data'). */
  const st=Object.assign({},rec,{bats:rec.bat,captainWins:null});
  const out=ACHIEVEMENTS.map(a=>({...a,un:a.noData?false:!!a.test(st)}));
  const unlocked=out.filter(a=>a.un).length;
  const xp=(rec.bat.runs||0)*2+(rec.bowl.wickets||0)*40+(rec.poms||0)*60+unlocked*25;
  return {list:out,unlocked,xp,lvl:Math.floor(xp/120)+1,rec};
}

/* ---------------- Smart team selection ----------------
   Transparent: card formula + role fit + recent form + availability. */
function smartTeam(team,format='T20',availMap){
  const pool=DB.players.filter(p=>p.team===team&&p.avail!==false&&!(availMap&&availMap[p.id]==='no'));
  const scored=pool.map(p=>{
    const rat=ratingsFor(p);
    const formW=(teamForm()[team].seq||[]).slice(-3).filter(x=>x==='W').length;
    return {p,rat,formW};
  });
  const roleKeyOfLocal=p=>{
    if(p.role==='Wicketkeeper')return 'WK';
    if(p.role==='Opener'||p.role==='Striker')return 'OP';
    if(p.role==='All-rounder')return 'AR';
    if(p.role==='Bowler'||p.role==='Finisher')return 'BW';
    return 'MM';
  };
  const want={WK:1,OP:2,AR:2,BW:2,MM:1};
  const picks=[];
  const remaining=[...scored];
  Object.entries(want).forEach(([role,need])=>{
    for(let i=0;i<need&&remaining.length;i++){
      const cand=remaining.filter(s=>roleKeyOfLocal(s.p)===role);
      const src=cand.length?cand:remaining;
      src.sort((a,b)=>(b.rat.BAT+b.rat.BOWL+b.rat.FLD+b.formW*10)-(a.rat.BAT+a.rat.BOWL+a.rat.FLD+a.formW*10));
      if(src[0]){picks.push(src[0]);remaining.splice(remaining.indexOf(src[0]),1);}
    }
  });
  while(picks.length<11&&remaining.length){
    remaining.sort((a,b)=>b.rat.OVR-a.rat.OVR);
    picks.push(remaining[0]);remaining.splice(0,1);
  }
  const xi=picks.slice(0,11);
  const avg=(k,fn)=>xi.length?Math.round(xi.reduce((s,x)=>s+(fn(x)||0),0)/xi.length):0;
  const totals={
    bat:avg('bat',x=>x.rat.BAT),
    bowl:avg('bowl',x=>x.rat.BOWL),
    field:avg('field',x=>x.rat.FLD),
    form:xi.length?Math.round(100*xi.reduce((s,x)=>s+x.formW,0)/xi.length/3):0,
  };
  const verdict=[];
  if(!xi.length)verdict.push('No eligible players (all voted unavailable).');
  else{
    if(totals.bowl<55)verdict.push('Bowl-heavy XI — consider swapping a top-order batter for an all-rounder or a 4th bowler.');
    if(totals.bat<55)verdict.push('Bat-light XI — risky if you have to chase.');
    const noAv=availMap?Object.entries(availMap).filter(([id,v])=>v==='no'&&P(id)&&P(id).team===team).map(([id])=>P(id).name):[];
    if(noAv.length)verdict.push('Unavailable (voted out): '+noAv.join(', ')+'.');
    if(!verdict.length)verdict.push('Balanced XI — strong across bat, bowl and field for this format.');
  }
  return {xi:xi.map(x=>x.p),totals,verdict,scored,availMap,noAvail:(availMap?Object.entries(availMap).filter(([id,v])=>v==='no'&&P(id)&&P(id).team===team).map(([id])=>P(id).name):[])};
}

/* ---------------- WRAPPED ---------------- */
function wrappedFor(pid){
  const rec=AGG()[pid]||{bat:{},bowl:{},field:{},poms:0};
  const p=P(pid);
  const top={
    hi:rec.bat.highest||0,sixes:rec.bat.sixes||0,wickets:rec.bowl.wickets||0,
    catches:rec.field.catches||0,poms:rec.poms||0,sr:rec.bat.sr??'—'
  };
  const fun=rec.bat.runs>0?('Best innings this season: '+rec.bat.highest+' off '+(rec.bat.sr?'~'+Math.round((rec.bat.highest)/(rec.bat.sr/100)):'—')+' balls.'):('No innings recorded yet this season in the demo data.');
  return {p,rec,top,fun};
}


/* ---------------- Stumps imported season stats ----------------
   Real season stats copied out of the Stumps scorer app, keyed by
   board. Stored per-player in DB.stumps and shown only on the
   'Stumps (imported)' Leaderboard season — never mixed with the
   computed S3 sample, never invented. A missing metric just means
   the board is empty for that metric. */
const STUMPS_META={
  runs:'runs',sr:'strike rate',avg:'batting avg',high:'highest',fours:'fours',sixes:'sixes',
  wickets:'wickets',econ:'economy',bavg:'bowl avg',bsr:'bowl SR',maidens:'maidens',
  catches:'catches',runouts:'run-outs',stump:'stumpings',
};
const L_ASC=new Set(['econ','bavg','bsr']); // lower-is-better metrics

/* Display labels + source for the T10 career board categories. Batting cats
   come from STUMPS_T10_CAREER, bowling cats from STUMPS_T10_BOWLING (both
   club-supplied Stumps imports). asc = lower-is-better (econ/bavg/bsr).
   A category with a recorded null (e.g. Ankur's fours) is skipped, never 0. */
const CAREER_BOARD_LABEL={
  runs:'Most runs',avg:'Best batting average',sr:'Highest strike rate',
  high:'Highest individual score',sixes:'Most sixes',fours:'Most fours',
  fifties:'Most 50s',matches:'Most matches',
  wickets:'Most wickets',econ:'Best economy rate',bavg:'Best bowling average',
  bsr:'Best bowling strike rate',dots:'Most dot balls',maidens:'Most maiden overs',
};
const CAREER_SRC={ // cat → {data:'bowl'|'bat', key, asc}
  runs:{key:'runs'},avg:{key:'avg',asc:true},sr:{key:'sr'},high:{key:'highest'},
  sixes:{key:'sixes'},fours:{key:'fours'},fifties:{key:'c50'},matches:{key:'matches'},
  wickets:{data:'bowl',key:'wickets'},
  econ:{data:'bowl',key:'econ',asc:true},
  bavg:{data:'bowl',key:'avg',asc:true},
  bsr:{data:'bowl',key:'sr',asc:true},
  dots:{data:'bowl',key:'dots'},
  maidens:{data:'bowl',key:'maidens'},
};
function _careerSourceRows(cat){
  const s=CAREER_SRC[cat]||{key:cat};
  const base=s.data==='bowl'?(STUMPS_T10_BOWLING||[]):STUMPS_T10_CAREER;
  const key=s.key;
  return {s,key,rows:base.filter(r=>r[key]!=null&&!isNaN(r[key]))};
}
/* The T10 career board, exactly like the Stumps app: one row per player for
   the chosen category, each with a sub-line and the category value (bar). */
function careerT10Board(cat,minM=1,search=''){
  const q=String(search||'').trim().toLowerCase();
  const {s,key,rows:base}=_careerSourceRows(cat);
  const matchesOf=n=>{const b=(STUMPS_T10_CAREER.find(x=>x.name===n)||{}).matches;return b!=null?b:null;};
  const oversOf=r=>r.balls!=null?Math.floor(r.balls/6)+'.'+(r.balls%6):'—';
  let rows=base.filter(r=>{
    const m=matchesOf(r.name);
    if(m==null)return true;
    return m>=minM;
  }).filter(r=>!q||r.name.toLowerCase().includes(q));
  rows.sort((a,b)=> s.asc ? a[key]-b[key] : b[key]-a[key]);
  const vals=rows.map(r=>r[key]);
  const max=Math.max(...vals,0), min=Math.min(...vals,Infinity);
  const C=CAREER_BOARD_LABEL[cat]||cat;
  const sub=r=> s.data==='bowl'
    ? ((r.innings!=null?r.innings:'—')+' innings · '+(r.wickets!=null?r.wickets:'—')+' wickets · ECO '+(r.econ!=null?r.econ:'—'))
    : ((matchesOf(r.name)!=null?matchesOf(r.name):r.matches)+' matches · AVG '+(r.avg!=null?r.avg:'—')+' · SR '+(r.sr!=null?r.sr:'—'));
  return {cat,label:C,minM,search:q,max,min,asc:!!s.asc,
    rows:rows.map((r,i)=>({rank:i+1,name:r.name,val:r[key],sub:sub(r),matches:matchesOf(r.name)})),
    empty:rows.length===0};
}
function careerT10Stats(cat){
  const {s,key,rows:base}=_careerSourceRows(cat);
  const map={};
  base.forEach(r=>{
    const v=r[key];
    if(v==null||isNaN(v))return; // not recorded for this category → skip
    const matches=(STUMPS_T10_CAREER.find(x=>x.name===r.name)||{}).matches;
    map[r.name]={hist:true,name:r.name,val:v,team:'',matches,extra:'T10 career'};
  });
  return Object.values(map);
}
function stumpsStats(cat){
  const map={};
  (DB.stumps||[]).forEach(s=>{
    if(cat in s==false)return;
    const v=s[cat];
    if(v==null||isNaN(v))return;
    const team=(s.team||'').trim();
    (map[s.name]=map[s.name]||{name:s.name,team,extra:'Imported · Stumps'+(s.season?' · '+s.season:'')});
    map[s.name][cat]=v;
  });
  return Object.values(map).filter(r=>r[cat]!=null).map(r=>({hist:true,name:r.name,val:r[cat],team:r.team||'',extra:r.extra}));
}
function importStumpsCSV(text){
  /* one row per player; any subset of these columns:
     name,team,season,runs,innings,sr,avg,highest,fours,sixes,
     wickets,overs,econ,bavg,bsr,maidens,catches,runouts,stumpings,matches
     A header row (first cell "name") is REQUIRED — it maps each column so a
     short/long paste can't silently land in the wrong column. Columns you
     don't have: leave the header out AND leave those cells blank. */
  const lines=text.trim().split(/\r?\n/);
  if(!lines.length)return {added:0,skipped:0};
  const ORDER=['name','team','season','runs','innings','sr','avg','highest','fours','sixes','wickets','overs','econ','bavg','bsr','maidens','catches','runouts','stumpings','matches'];
  const head=lines[0].split(/[,;\t]/).map(c=>c.trim().toLowerCase());
  const hasHeader=head[0]==='name';
  const idx={};
  if(hasHeader)head.forEach((c,i)=>{if(ORDER.includes(c))idx[c]=i;});
  else return {added:0,skipped:lines.length,err:'First line must be the header row starting with "name" (tap Download template)'};
  if(idx.name==null)return {added:0,skipped:lines.length,err:'No "name" column found'};
  const bodyLines=hasHeader?lines.slice(1):lines;
  let added=0,skipped=0;
  bodyLines.forEach(raw=>{
    if(!raw.trim()){skipped++;return;}
    const cells=raw.split(/[,;\t]/).map(c=>c.trim());
    const name=cells[idx.name];
    if(!name){skipped++;return;}
    const num=c=>{const v=idx[c]!=null?cells[idx[c]]:null;const n=parseFloat(v);return(v!=null&&v!==''&&!isNaN(n))?n:null;};
    const row={name,team:cells[idx.team]||'',season:cells[idx.season]||''};
    const STAT=['runs','innings','sr','avg','highest','fours','sixes','wickets','overs','econ','bavg','bsr','maidens','catches','runouts','stumpings','matches'];
    STAT.forEach(c=>{const v=num(c);if(v!=null)row[c==='stumpings'?'stump':c]=v;});
    /* a 0 denominator means the derived rate is NOT real data — a batter who
       bowled nothing has no economy. Drop it so it can't fake a 0.0 on the
       boards; plain counts (catches/runouts/stumpings/fours/sixes) stay. */
    if(row.overs===0){delete row.econ;delete row.maidens;}
    if(row.innings===0){delete row.sr;delete row.avg;delete row.highest;delete row.fours;delete row.sixes;}
    if(row.wickets===0){delete row.bavg;delete row.bsr;}
    const anyStat=STAT.some(c=>row[c==='stumpings'?'stump':c]!=null);
    if(!anyStat){skipped++;return;} // no imported stat on this row — don't store a name-only entry
    /* replace any earlier row with the same name so re-imports never duplicate */
    DB.stumps=DB.stumps.filter(s=>s.name.toLowerCase()!==name.toLowerCase());
    DB.stumps.push(row);added++;
  });
  saveDB();AGG.dirty=true;
  return {added,skipped};
}
function stumpsTemplate(){
  const head=['name','team','runs','innings','sr','avg','highest','fours','sixes','wickets','overs','econ','catches','matches'];
  return [head.join(','),'Example Batter,DOM,420,18,155.0,23.3,75,8,5,0,0,0,0,18','Example Bowler,DES,60,4,80.0,12.0,22,45,24,18.0,4.2,2,4,18'].join('\n');
}
function stumpsCount(){ return (DB.stumps||[]).length; }
function clearStumps(){ DB.stumps=[]; saveDB(); AGG.dirty=true; }

/* ---------------- Annual Cricket Awards 2026 ---------------------------
   Status machine: coming_soon → nominations → voting → closed → winners.
   The homepage Awards section renders from this state and auto-updates when
   the admin advances the status. Unpublished data stays private: nominees
   are hidden until status reaches 'nominations' (or later), results until
   'winners'. Voting in this demo build is LOCAL (localStorage tally +
   one-vote-per-category guard) — a real deployment must enforce eligibility
   and duplicate-vote prevention SERVER-SIDE; the demo never claims otherwise.
   No dates, nominees or results are seeded — everything is admin-supplied. */
const AWARD_STATUSES=['coming_soon','nominations','voting','closed','winners'];
const AWARD_STATUS_LABEL={
  coming_soon:'Coming Soon',nominations:'Nominations Announced',
  voting:'Voting Live',closed:'Voting Closed',winners:'Winners Announced'
};
function awards2026(){
  /* get-or-migrate: old DBs without the block get the default; new
     categories added later merge in without wiping admin entries. */
  if(!DB.awards2026)DB.awards2026=JSON.parse(JSON.stringify(AWARDS_2026_DEFAULT));
  const a=DB.awards2026, def=AWARDS_2026_DEFAULT;
  def.categories.forEach(c=>{ if(!a.categories.find(x=>x.id===c.id))a.categories.push(c); });
  if(!a.categories||!a.categories.length)a.categories=JSON.parse(JSON.stringify(def.categories));
  if(!a.nominees||typeof a.nominees!=='object')a.nominees={};
  if(!a.results||typeof a.results!=='object')a.results={};
  if(!a.votes||typeof a.votes!=='object')a.votes={};
  if(!Array.isArray(a._myVotes))a._myVotes=[];
  if(!a.dateNote)a.dateNote='';
  if(!a.votingNote)a.votingNote='';
  if(!AWARD_STATUSES.includes(a.status))a.status='coming_soon';
  return a;
}
function awardSave(){ saveDB(); }
function awardVoted(catId){
  const a=awards2026();
  return (a._myVotes||[]).some(v=>v.split('::')[0]===catId);
}
function awardVote(catId,player){
  const a=awards2026();
  if(a.status!=='voting')return {ok:false,why:'Voting is not live yet.'};
  if((a.nominees[catId]||[]).length&&!a.nominees[catId].includes(player))return {ok:false,why:'Not a nominated player.'};
  if(awardVoted(catId))return {ok:false,why:'One vote per category — you already voted.'};
  (a.votes[catId]=a.votes[catId]||{})[player]=(a.votes[catId][player]||0)+1;
  a._myVotes.push(catId+'::'+player);
  saveDB();audit('You','Voted in Annual Cricket Awards '+a.year+' ('+a.status+')');
  return {ok:true};
}

/* ---------------- Club career totals (imported T10 data) ----------------
   Computed ONLY from the club's imported Stumps T10 career/bowling records.
   These are per-player career totals combined for the whole club — NOT the
   S3 sample season, and NOT a claim of unique club matches (shared player
   appearances can't be de-duplicated from the import, so no match count is
   presented as a club total). */
function careerTotals(){
  const C=STUMPS_T10_CAREER||[], B=STUMPS_T10_BOWLING||[];
  const sum=(rows,k)=>rows.reduce((s,r)=>s+(r[k]==null?0:r[k]),0);
  return {
    players:C.length,
    runs:sum(C,'runs'),
    sixes:sum(C,'sixes'),
    fifties:sum(C,'c50'),
    centuries:sum(C,'c100'),
    wickets:sum(B,'wickets'),
    bowlOvers:B.reduce((s,r)=>s+(r.balls||0),0)/6,
    sixers:sum(C,'sixes')
  };
}

/* ---------------- Kings of the Club (six record holders) ----------------
   Each king is the top player on one transparent criterion, computed from
   the imported T10 career data. Rate-type records carry an explicit minimum-
   qualification so a short career can't steal the title:
   · Strike Rate King  — minimum 25 T10 matches
   · Economy King      — minimum 200 balls bowled (33.3 overs)
   Count-type records (runs, wickets, sixes, highest) need no minimum. */
function clubKings(){
  const top=(cat,minM)=>{const b=careerT10Board(cat,minM||1,'');return (b.rows||[])[0]||null;};
  const econRow=(STUMPS_T10_BOWLING||[]).filter(r=>r.econ!=null&&r.balls!=null&&r.balls>=200)
    .sort((a,b)=>a.econ-b.econ)[0];
  const sixRow=top('sixes');
  const out=[
    {key:'orange',title:'Orange Cap',sub:'Most career runs',crit:null,
      holder:top('runs'),val:r=>r?Number(r.val).toLocaleString()+' runs':null},
    {key:'purple',title:'Purple Cap',sub:'Most career wickets',crit:null,
      holder:(STUMPS_T10_BOWLING||[]).filter(r=>r.wickets!=null).sort((a,b)=>b.wickets-a.wickets)[0],
      val:r=>r?r.wickets+' wickets':null},
    {key:'sixes',title:'Sixes King',sub:'Most career sixes',crit:null,
      holder:sixRow,val:r=>r?r.val+' sixes':null},
    {key:'sr',title:'Strike Rate King',sub:'Highest career strike rate',crit:'Min 25 T10 matches',
      holder:top('sr',25),val:r=>r?r.val+' SR':null},
    {key:'econ',title:'Economy King',sub:'Best bowling economy',crit:'Min 200 balls bowled',
      holder:econRow,val:r=>r?r.econ+' econ':null},
    {key:'high',title:'Highest Individual Score',sub:'Top T10 career score',crit:null,
      holder:top('high'),val:r=>r?r.val+'*':null},
  ];
  return out;
}

/* ---------------- Club records & milestones ----------------------------
   Every figure below is read from the imported T10 career data and
   auto-updates when the club's import changes. Missing metrics never
   produce invented 0s — an empty tile says so. */
function clubRecords(){
  const C=STUMPS_T10_CAREER||[], BW=STUMPS_T10_BOWLING||[];
  /* Parsed career-best figures — used ONLY for the "5-wicket hauls" tile
     (figures of 5+ wickets in an innings, not career totals). */
  const B=BW.map(r=>{
    const m=String(r.best||'').match(/^(\d+)\/(\d+)$/);
    return {name:r.name,w:m?+m[1]:null,runs:m?+m[2]:null,best:r.best};
  }).filter(r=>r.w!=null);
  const by=(k,asc)=>[...C].filter(r=>r[k]!=null).sort((a,b)=>asc?a[k]-b[k]:b[k]-a[k]);
  const hauls=B.filter(b=>b.w>=5).sort((a,b)=>b.w-a.w||(a.runs||0)-(b.runs||0));
  /* Wicket milestones use the ACTUAL career wicket totals
     (STUMPS_T10_BOWLING.wickets — e.g. Rahul 218), never the wicket count
     in best figures. Rows render only when a player actually qualifies —
     an empty milestone row is never shown. */
  const wkMiles=[300,200,100].map(t=>({
    name:t.toLocaleString()+'+ wickets',
    val:BW.filter(r=>r.wickets!=null&&r.wickets>=t).sort((a,b)=>b.wickets-a.wickets)
      .map(r=>r.name+' ('+r.wickets+')').join(' ')})).filter(r=>r.val);
  const runMiles=[3000,2000,1000].map(t=>({
    name:t.toLocaleString()+'+ runs',
    val:by('runs').filter(r=>r.runs>=t).map(r=>r.name).join(' ')})).filter(r=>r.val);
  const tiles=[
    {icon:'100',title:'Career Centuries',foot:'Imported · Stumps T10 career',
      rows:by('c100').filter(r=>r.c100>0).map(r=>({name:r.name,val:r.c100+' ×'+(r.highest?' · hi '+r.highest+'*':'')}))},
    {icon:'50',title:'Fifty Milestones',foot:'Players with recorded 50+ T10 scores',
      rows:by('c50').filter(r=>r.c50>0).slice(0,5).map(r=>({name:r.name,val:r.c50+' ×'}))},
    {icon:'5/',title:'Five-Wicket Hauls',
      foot:hauls.length+' haul'+(hauls.length===1?'':'s')+' · best figures of 5+ wickets in an innings',
      rows:hauls.slice(0,6).map(b=>({name:b.name,val:b.best}))},
    {icon:'★',title:'Highest Scores',foot:'Top individual T10 career scores',
      rows:by('highest').slice(0,3).map(r=>({name:r.name,val:r.highest+'*'}))},
    {icon:'K',title:'Run Milestones',foot:'Career run totals past each threshold',
      rows:runMiles},
    {icon:'W',title:'Wicket Milestones',foot:'Career wicket totals past each threshold',
      rows:wkMiles},
  ];
  /* Drop tiles with no qualifying players — an empty category is never
     shown, and never left blank when holders exist. */
  return tiles.filter(t=>t.rows.length);
}

/* ---------------- History Makers (compact home strip) -------------------
   Four headline club achievements computed from the imported T10 career
   records (the same authoritative source as the Kings cards). The full
   records board lives on the Hall of Fame page. A class with no holder
   is omitted, never rendered as an empty card. */
function historyMakers(){
  const C=STUMPS_T10_CAREER||[], BW=STUMPS_T10_BOWLING||[];
  const top=(arr,k)=>arr.filter(r=>r[k]!=null).sort((a,b)=>b[k]-a[k])[0]||null;
  const out=[];
  const wk=top(BW,'wickets');
  if(wk)out.push({t:'Most Career Wickets',who:wk.name,stat:String(wk.wickets),sub:'T10 career wickets'});
  const cent=C.filter(r=>r.c100>0)[0];
  if(cent)out.push({t:'Career Century',who:cent.name,stat:cent.c100+' ×',sub:'T10 career centuries'});
  const runs=top(C,'runs');
  if(runs)out.push({t:'Most Career Runs',who:runs.name,stat:Number(runs.runs).toLocaleString(),sub:'T10 career runs'});
  const hauls=BW.map(r=>{const m=String(r.best||'').match(/^(\d+)\/(\d+)$/);return {name:r.name,w:m?+m[1]:0,r:m?+m[2]:0,best:r.best};})
    .filter(h=>h.w>=5).sort((a,b)=>b.w-a.w||a.r-b.r)[0];
  if(hauls)out.push({t:'Biggest Haul',who:hauls.name,stat:hauls.best,sub:'Career best figures'});
  return out.slice(0,4);
}
/* ---------------- Player Battle (head-to-head) -------------------------
   Side-by-side comparison of ANY two players. Each metric carries a leader
   flag ('a'/'b'/'tie'/'none'): null stats stay "—" (never a fake 0),
   equal values are an honest tie. Lower-is-better (econ/bowl-avg/bowl-SR)
   and best-figures (wickets, then runs) are handled explicitly. */
function battleMetrics(pidA,pidB){
  const rs=playerStatistics();
  const A=rs.find(r=>r.id===pidA),B=rs.find(r=>r.id===pidB);
  if(!A||!B)return [];
  const sa=statRatings(P(pidA)),sb=statRatings(P(pidB));
  /* best-bowling figures come from AGG (imported override for club players,
     computed sample for the demo squad) — playerStatistics rows don't carry it.
     AGG formats as "7 / 29" (spaces), Stumps import as "7/29" — both parse. */
  const best=v=>{const m=String(v||'').match(/(\d+)\s*\/\s*(\d+)/);return m?{w:+m[1],r:+m[2]}:null;};
  A.best=(AGG()[pidA]||{}).bowl?.best||null;
  B.best=(AGG()[pidB]||{}).bowl?.best||null;
  /* group: 'bat' | 'bowl' — the UI renders the two comparison panels
     separately. dir 'asc' = LOWER is better (economy, bowling average,
     bowling strike rate); 'desc' = higher is better; 'best' = best
     bowling figures (more wickets, then fewer runs). */
  const M=[
    {group:'bat',label:'Batting rating',va:sa.bat,vb:sb.bat,dir:'desc',fmt:v=>v==null?'—':v},
    {group:'bat',label:'Career runs',va:A.runs,vb:B.runs,dir:'desc',fmt:v=>v==null?'—':Number(v).toLocaleString()},
    {group:'bat',label:'Batting avg',va:A.avg,vb:B.avg,dir:'desc',fmt:v=>v==null?'—':v},
    {group:'bat',label:'Batting SR',va:A.sr,vb:B.sr,dir:'desc',fmt:v=>v==null?'—':v},
    {group:'bat',label:'Highest score',va:A.highest,vb:B.highest,dir:'desc',fmt:v=>v==null?'—':v+'*'},
    {group:'bowl',label:'Bowling rating',va:sa.bowl,vb:sb.bowl,dir:'desc',fmt:v=>v==null?'—':v},
    {group:'bowl',label:'Wickets',va:A.wickets,vb:B.wickets,dir:'desc',fmt:v=>v==null?'—':v},
    {group:'bowl',label:'Bowling avg',va:A.bAvg,vb:B.bAvg,dir:'asc',fmt:v=>v==null?'—':v},
    {group:'bowl',label:'Economy',va:A.econ,vb:B.econ,dir:'asc',fmt:v=>v==null?'—':v},
    {group:'bowl',label:'Bowling SR',va:A.bSR,vb:B.bSR,dir:'asc',fmt:v=>v==null?'—':v},
    {group:'bowl',label:'Best bowling',va:best(A.best),vb:best(B.best),dir:'best',fmt:v=>v?v.w+'/'+v.r:'—'},
  ];
  return M.map(m=>{
    let lead;
    if(m.va==null&&m.vb==null)lead='none';
    else if(m.va==null)lead='b';
    else if(m.vb==null)lead='a';
    else if(m.dir==='best'){
      const a=m.va,b=m.vb;
      lead=(a.w>b.w||(a.w===b.w&&a.r<b.r))?'a':((b.w>a.w||(b.w===a.w&&b.r<a.r))?'b':'tie');
    }else{
      const nA=+m.va,nB=+m.vb;
      lead=(m.dir==='asc')?(nA<nB?'a':(nA===nB?'tie':'b')):(nA>nB?'a':(nA===nB?'tie':'b'));
    }
    return {group:m.group,label:m.label,va:m.fmt(m.va),vb:m.fmt(m.vb),lead};
  });
}

/* ---------------- CSV import / export ---------------- */
function importEconomyCSV(text){
  /* expected: name,economy[,matches] — header row optional */
  const lines=text.trim().split(/\r?\n/);
  let added=0;
  lines.forEach(line=>{
    const cells=line.split(/[,;\t]/).map(c=>c.trim());
    if(cells.length<2)return;
    const econ=parseFloat(cells[1]);
    if(isNaN(econ))return;
    if(cells[0].toLowerCase()==='name')return;
    DB.histEcon.push({name:cells[0],econ:+econ.toFixed(1),src:'CSV import '+new Date().toLocaleDateString('en-GB')});
    added++;
  });
  saveDB();AGG.dirty=true;
  return added;
}
function exportStatsCSV(){
  const agg=AGG();
  const head=['name','team','role','innings','runs','balls','SR','avg','highest','fours','sixes','overs','bowlRuns','wickets','econ','bowlAvg','catches','runouts','OVR'];
  const rows=Object.entries(agg).map(([pid,r])=>{
    const p=P(pid);if(!p)return null;
    return [p.name,p.team,p.role,
      r.bat.innings,r.bat.runs,r.bat.balls,r.bat.sr,r.bat.avg,r.bat.highest,r.bat.fours,r.bat.sixes,
      r.bowl.overs,r.bowl.runs,r.bowl.wickets,r.bowl.econ,r.bowl.avg,r.field.catches,r.field.runouts,ratingsFor(p).OVR].join(',');
  }).filter(Boolean);
  const csv=[head.join(','),...rows].join('\n');
  const blob=new Blob([csv],{type:'text/csv'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='cr1ck3tfc-season3-stats.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  return rows.length;
}

/* ---------------- Player CRUD (admin) ---------------- */
let _nextPid=100;
function addPlayer(data){
  const id='u'+(_nextPid++);
  const p={id,name:data.name||'New Player',num:data.num||99,team:data.team||'DOM',role:data.role||'Batter',
    bat:data.bat||'RHB',bowl:data.bowl||'',avail:data.avail!==false,bio:data.bio||'New club player — no match data yet (nothing is invented).',isNew:true};
  DB.players.push(p);saveDB();AGG.dirty=true;
  return p;
}
function updatePlayer(id,data){
  const p=P(id);if(!p)return;
  Object.assign(p,data);saveDB();AGG.dirty=true;
}
function deletePlayer(id){
  const p=P(id);
  if(!p||!p.isNew)return false; /* seeded players cannot be deleted in the demo */
  DB.players=DB.players.filter(x=>x.id!==id);
  saveDB();AGG.dirty=true;
  return true;
}

/* ---------------- Small utils ---------------- */
function teamShort(id){ return TEAMS[id]?TEAMS[id].full:id; }
function teamClass(id){ return id==='DOM'?'dom':(id==='CLB'?'clb':'des'); }
