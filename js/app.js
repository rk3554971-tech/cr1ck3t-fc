/* ================================================================
   CR1CK3T FC — APPLICATION
   Hash-SPA router, page renderers, admin, poster studio.
   ================================================================ */
'use strict';

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  loadDB();
  initShell();
  route();
  window.addEventListener('hashchange', route);
});

/* ---------- shell: nav, loader, reveal, burger, toTop, low-anim ---------- */
function initShell(){
  /* loader */
  const loader=document.getElementById('loader');
  setTimeout(()=>{
    loader.classList.add('done');
    document.body.classList.add('loaded');
  }, 1100);

  /* nav scroll state + cinematic hero parallax. Only the BLURRED ambient +
     light layers drift with scroll — the sharp photo stays put so it can
     never get cropped by the parallax. */
  const nav=document.getElementById('nav');
  const heroAmbient=document.querySelector('.hero-ambient');
  const heroLights=document.querySelector('.hero-lights');
  const noMotion=()=>document.body.classList.contains('low-anim')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  let parallaxQueued=false;
  const runHeroParallax=()=>{
    parallaxQueued=false;
    if(noMotion()||!heroAmbient)return;
    const hero=document.getElementById('hero');
    if(!hero)return;
    const rect=hero.getBoundingClientRect();
    const progress=Math.min(1,Math.max(0,rect.top<0?Math.abs(rect.top)/(rect.height||1):0));
    /* layers drift at different rates as you scroll → depth */
    heroAmbient.style.transform=`scale(1.15) translateY(${progress*90}px)`;
    if(heroLights)heroLights.style.transform=`translateY(${progress*40}px)`;
  };
  window.addEventListener('scroll',()=>{
    nav.classList.toggle('scrolled', window.scrollY>30);
    document.getElementById('toTop').classList.toggle('show', window.scrollY>600);
    if(!parallaxQueued){parallaxQueued=true;requestAnimationFrame(runHeroParallax);}
  },{passive:true});
  document.getElementById('toTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:document.body.classList.contains('low-anim')?'auto':'smooth'}));

  /* burger */
  document.getElementById('navBurger').addEventListener('click',()=>nav.classList.toggle('open'));
  document.querySelectorAll('[data-spa-link]').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));

  /* low-anim toggle */
  const la=document.getElementById('lowAnimBtn');
  const savedLow=localStorage.getItem('cr1ck3tfc.lowanim');
  if(savedLow==='1'){document.body.classList.add('low-anim');la.classList.add('on');}
  la.addEventListener('click',()=>{
    document.body.classList.toggle('low-anim');
    la.classList.toggle('on');
    localStorage.setItem('cr1ck3tfc.lowanim',document.body.classList.contains('low-anim')?'1':'0');
    toast(document.body.classList.contains('low-anim')?'Low-animation mode ON':'Low-animation mode OFF','⚡');
  });

  /* reveal on scroll — fires as a section APPROACHES the viewport
     (rootMargin), so fast scrollers never see a wall of blank space */
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:0,rootMargin:'0px 0px -6% 0px'});
  const obs=()=>document.querySelectorAll('.reveal:not(.in)').forEach(el=>io.observe(el));
  obs();
  /* observe future reveals */
  new MutationObserver(m=>{ m.forEach(rec=>{rec.addedNodes.forEach(n=>{if(n.classList&&n.classList.contains('reveal')&&!n.classList.contains('in'))io.observe(n);});});}).observe(document.getElementById('main'),{childList:true,subtree:true});

  /* share dialog */
  const dlg=document.getElementById('shareDialog');
  document.getElementById('shareClose').addEventListener('click',()=>dlg.close());

  /* generic "view full X" jump buttons (e.g. THE LEADER trio → leaderboards) */
  document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>{location.hash='#/'+b.dataset.goto;}));
}

function view(){ return document.getElementById('app').dataset.view; }
function fxPop(text,color){
  const layer=document.getElementById('fxLayer');
  const el=document.createElement('div');
  el.className='fx-pop';el.textContent=text;
  el.style.color=color||'var(--lime)';
  el.style.left=(50+Math.random()*30-15)+'%';
  el.style.top=(40+Math.random()*20)+'%';
  el.style.fontSize='clamp(1.6rem,5vw,2.6rem)';
  layer.appendChild(el);
  setTimeout(()=>el.remove(),1500);
}
function toast(msg,ico){
  const z=document.getElementById('toastZone');
  const t=document.createElement('div');
  t.className='toast';t.innerHTML=`<span class="t-ico">${ico||'●'}</span><span>${msg}</span>`;
  z.appendChild(t);
  setTimeout(()=>t.remove(),3200);
}
/* confetti (canvas) */
let confettiRAF=null;
function confetti(){
  if(document.body.classList.contains('low-anim'))return;
  const c=document.getElementById('confettiCanvas');
  c.width=innerWidth;c.height=innerHeight;
  const ctx=c.getContext('2d');
  const cols=['#c8ff1e','#1e5cff','#ff2e44','#ffc93c','#fff'];
  const P=Array.from({length:140},()=>({x:Math.random()*c.width,y:-20-Math.random()*200,v:2+Math.random()*4,rot:Math.random()*Math.PI,vr:(Math.random()-.5)*.3,s:5+Math.random()*7,c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0=performance.now();
  cancelAnimationFrame(confettiRAF);
  (function frame(t){
    ctx.clearRect(0,0,c.width,c.height);
    P.forEach(p=>{p.y+=p.v;p.rot+=p.vr;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);ctx.restore();});
    if(t-t0<4200)confettiRAF=requestAnimationFrame(frame);else ctx.clearRect(0,0,c.width,c.height);
  })(t0);
}

/* ================================================================
   ROUTER
   ================================================================ */
function route(){
  const h=(location.hash||'#/home').slice(2);
  const parts=h.split('/');
  const v=parts[0]||'home';
  const arg=parts[1]||null;
  const known=['home','leaders','players','player','hall','teams','achievements','admin','battle','vote'];
  const target=known.includes(v)?v:'home';
  stopHomeTimers(); stopSpotAuto(); // kill home-page timers when navigating
  document.getElementById('app').dataset.view=target;
  /* show page */
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const pg=document.getElementById('page-'+target);
  if(pg)pg.classList.add('active');
  /* nav highlight */
  document.querySelectorAll('.nav-links a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#/'+target));
  document.querySelectorAll('.mobile-nav a').forEach(a=>{
    const mv=a.dataset.mnav;
    const map={home:'home',matches:'matches',leaders:'leaders',players:'players',vote:'vote'};
    a.classList.toggle('active',target===map[mv]);
  });
  window.scrollTo(0,0);
  /* render */
  ({
    home:renderHome,
    leaders:renderLeaders,players:renderPlayers,player:()=>renderPlayerProfile(arg),
    hall:renderHall,
    teams:renderSmartTeams,achievements:renderAchievements,
    battle:renderBattlePage,
    vote:renderVote,
    admin:renderAdmin
  })[target]();
  obs();
}
function obs(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:0,rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.page.active .reveal:not(.in)').forEach(el=>io.observe(el));
}

/* ================================================================
   HOME
   ================================================================ */
/* Home timers (match countdowns) — stopped on re-render or navigation */
let homeTimers=[];
function stopHomeTimers(){ homeTimers.forEach(t=>clearInterval(t)); homeTimers=[]; }

function renderHome(){
  stopHomeTimers();
  renderAwards();
  renderClubOverview();
  renderKings();
  renderSpotlight();
  renderHistoryMakers();
  renderBattlePromo();
  renderHomeMatches();
}

/* portrait helper — club-supplied photo when available, initials face
   otherwise (Kamal/Ajay/Sameer have no photo on file; never faked). */
function portraitOf(p,cls){
  const inits=p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
  const face=p.team==='DOM'?'linear-gradient(145deg,#123a9e,#050d2e)':(p.team==='CLB'?'linear-gradient(145deg,#7a5a12,#1c1503)':'linear-gradient(145deg,#8f1220,#2a040c)');
  return `<div class="${cls||'portrait'}">
    <div class="portrait-face" style="background:${face}">${inits}</div>
    ${p.photo?`<img class="portrait-img" src="${p.photo}" alt="${p.name}" loading="lazy" draggable="false" onerror="this.remove()">`:''}
  </div>`;
}

/* Premium battle portrait: real photo when the club has supplied one,
   otherwise a stadium-lit silhouette (accent glow + figure + initials chip) —
   never a flat gradient square, never a statistics screenshot. */
function battlePortrait(p){
  const inits=p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
  const acc=spotTeam(p).acc;
  const sil=`<svg class="ka-sil" viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="32" r="14"/>
      <path d="M48 50 C29 50 17 62 17 84 L79 84 C79 62 67 50 48 50 Z"/>
    </svg>`;
  return `<div class="battle-portrait" style="--fig-acc:${acc}">
    <div class="ka-glow"></div>
    <div class="ka-base"></div>
    ${p.photo?`<img class="portrait-img" src="${p.photo}" alt="${p.name}" loading="lazy" draggable="false" onerror="this.remove()">`
      :sil+`<div class="ka-inits">${inits}</div>`}
  </div>`;
}

/* Premium king avatar: real photo when the club has supplied one, otherwise
   a medal-style silhouette (cricket silhouette + initials chip + accent glow)
   — a statistics screenshot is never used as a portrait. */
function kingAvatar(p){
  const inits=p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
  const sil=`<svg class="ka-sil" viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="32" r="14"/>
      <path d="M48 50 C29 50 17 62 17 84 L79 84 C79 62 67 50 48 50 Z"/>
    </svg>`;
  return `<div class="king-avatar">
    <div class="ka-glow"></div>
    <div class="ka-base"></div>
    ${p.photo?`<img class="portrait-img" src="${p.photo}" alt="${p.name}" loading="lazy" draggable="false" onerror="this.remove()">`
      :sil+`<div class="ka-inits">${inits}</div>`}
  </div>`;
}

/* Cricket-inspired icon per achievement (no repeated crowns):
   cap / ball / six-hit / bat / medal / trophy. */
function kingIcon(key){
  const I=(s)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${s}</g></svg>`;
  const icons={
    /* orange — cricket cap (dome + brim + button) */
    orange:I('<path d="M5 13.5a7 7 0 0 1 14 0z"/><path d="M3.5 13.5h17"/><path d="M12 4.5V6"/>'),
    /* purple — cricket ball (seams) */
    purple:I('<circle cx="12" cy="12" r="7.5"/><path d="M9.3 5.4c2.2 3 2.2 10.2 0 13.2"/><path d="M14.7 5.4c-2.2 3-2.2 10.2 0 13.2"/>'),
    /* sixes — ball sent over the rope (dash trails) */
    sixes:I('<circle cx="14.5" cy="14.5" r="5"/><path d="M12.4 12.4c1.6 1.4 1.6 4.5 0 5.9"/><path d="M4 4l3 3M6.5 2.5l2.5 2M2.5 9.5l2.5 2"/>'),
    /* sr — bat (thick barrel + handle) */
    sr:I('<path stroke-width="3.4" d="M18.8 5.2L10.8 13.2"/><path d="M9.3 14.7l-3 3"/><path d="M18.8 5.2l2 2"/>'),
    /* econ — medal (ribbon + star) */
    econ:I('<path d="M8.2 3.5L12 9l3.8-5.5"/><circle cx="12" cy="14.5" r="4.8"/><path d="M12 11.8l1 2.1 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2-1.6-1.6 2.2-.3z"/>'),
    /* high — trophy (cup + handles + pedestal) */
    high:I('<path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 5.5H4.5V7a3 3 0 0 0 3 3M16 5.5h3.5V7a3 3 0 0 1-3 3"/><path d="M12 13.5V16"/><path d="M9.5 19.5h5M10 16h4l.6 3.5h-5.2z"/>')
  };
  return icons[key]||icons.orange;
}

/* ================================================================
   HOME — ANNUAL CRICKET AWARDS 2026 (black & gold ceremony)
   Status-driven: the section always reflects the admin-managed state.
   Unpublished nominees stay private until status reaches "nominations";
   results stay private until "winners". No dates or names are invented.
   ================================================================ */
function renderAwards(){
  const wrap=document.getElementById('awardsWrap');
  const a=awards2026();
  const stage=a.status;
  const showNominees=['nominations','voting','closed','winners'].includes(stage);
  const showWinners=stage==='winners';
  const statusLabel=AWARD_STATUS_LABEL[stage]||stage;
  const CROWN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8l4 4 5-6 5 6 4-4v9H3z"/><path d="M3 20h18"/></svg>';
  /* golden trophy centerpiece (SVG) */
  const TROPHY=`
    <div class="aw-trophy" aria-hidden="true">
      <svg viewBox="0 0 120 150" fill="none">
        <defs><linearGradient id="awGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffe9a8"/><stop offset=".45" stop-color="#ffc93c"/><stop offset="1" stop-color="#8a5b12"/>
        </linearGradient></defs>
        <path d="M35 18h50v16a25 25 0 0 1-50 0V18Z" stroke="url(#awGold)" stroke-width="3"/>
        <path d="M35 24H18a14 14 0 0 0 14 16M85 24h17a14 14 0 0 1-14 16" stroke="url(#awGold)" stroke-width="3"/>
        <circle cx="60" cy="34" r="7" fill="url(#awGold)"/>
        <path d="M55 58h10v14h-10zM46 72h28v8H46zM40 84h40v10H40z" stroke="url(#awGold)" stroke-width="3"/>
        <path d="M30 100c0-12 14-22 30-22s30 10 30 22" stroke="url(#awGold)" stroke-width="3" opacity=".8"/>
      </svg>
    </div>`;
  /* Announcement state (default): exclusive gold-and-black reveal with the
     "PLAYER OF THE YEAR" display, two status pills, and the category list.
     No fake nominees, dates, countdowns or votes — only real, admin-set
     state. Later stages (nominations → voting → closed → winners) render
     the live ceremony below. */
  const CTA = stage==='voting'
    ? `<button class="btn btn-gold aw-cta" id="awVoteNow">Vote Now</button>`
    : stage==='closed'
      ? `<span class="aw-soon"><i></i>Voting closed — results soon</span>`
      : stage==='winners'
        ? `<span class="aw-soon"><i></i>Winners announced</span>`
        : `<span class="aw-pills"><span class="aw-pill"><i></i>Nominations coming soon</span><span class="aw-pill"><i></i>Voting opens soon</span></span>`;
  const awTitle = stage==='coming_soon'
    ? `Player of the Year <b>${a.year}</b>`
    : a.ceremony;
  wrap.innerHTML=`
    <div class="aw-ceremony">
      <div class="aw-particles" aria-hidden="true">${Array.from({length:18},()=>`<i style="left:${Math.floor(Math.random()*100)}%;animation-delay:${(Math.random()*8).toFixed(2)}s;animation-duration:${(5+Math.random()*6).toFixed(2)}s"></i>`).join('')}</div>
      <div class="aw-frame">
        <div class="aw-top">
          <span class="aw-eyebrow">CR1CK3T FC PRESENTS</span>
          <h2 class="aw-title">${awTitle}</h2>
          ${stage==='coming_soon'?`<span class="aw-ceremony-sub">${a.ceremony}</span>`:''}
          <p class="aw-tagline">Many players. Countless performances. <b>Only one will wear the crown.</b></p>
          ${a.dateNote?`<span class="aw-datenote">${a.dateNote}</span>`:''}
          ${stage==='coming_soon'?`<p class="aw-support">One season. One champion. The most prestigious night in the club calendar is coming.</p>`
            :`<p class="aw-support">The performances. The passion. The legacy. Get ready to celebrate the extraordinary players who defined 2026. <b>Your vote. Your champion.</b></p>`}
          ${CTA}
        </div>
        ${TROPHY}
      </div>
      <div class="aw-tiles">
        ${a.categories.map(c=>{
          const noms=showNominees?(a.nominees[c.id]||[]):[];
          const winner=showWinners?a.results[c.id]||null:null;
          const inner = winner
            ? `<div class="aw-tile-winner">${CROWN} ${winner}</div>`
            : (noms.length
              ? `<div class="aw-tile-noms">${noms.map(n=>`<span class="aw-nom">${n}</span>`).join('')}</div>`
              : `<div class="aw-tile-lock">${stage==='coming_soon'?'Nominations coming soon':'No nominees announced yet'}</div>`)
            + (stage==='voting'?`<div class="aw-tile-vote" data-cat="${c.id}"></div>`:'');
          return `<div class="aw-tile ${winner?'aw-winner':''}">
            <span class="aw-tile-ico">${CROWN}</span>
            <h4>${c.name}</h4>
            ${inner}
          </div>`;
        }).join('')}
      </div>
      ${stage==='voting'?`<div class="aw-vote-note"><span class="src-tag hist">Demo voting</span><span class="hsub">Votes are tallied locally in your browser (one vote per category). A real deployment enforces eligibility and duplicate-vote prevention on the server.</span></div>`:''}
    </div>`;
  const voteNow=document.getElementById('awVoteNow');
  if(voteNow)voteNow.addEventListener('click',()=>{
    const first=wrap.querySelector('.aw-tile-vote');
    if(first)first.scrollIntoView({behavior:document.body.classList.contains('low-anim')?'auto':'smooth',block:'center'});
  });
  /* live voting (demo-local) */
  if(stage==='voting'){
    wrap.querySelectorAll('.aw-tile-vote').forEach(box=>{
      const cId=box.dataset.cat;
      const noms=a.nominees[cId]||[];
      if(!noms.length){box.innerHTML='<span class="hsub">Nominees not announced yet.</span>';return;}
      const voted=awardVoted(cId);
      const tally=a.votes[cId]||{};
      box.innerHTML=`<div class="aw-vote-opts">${noms.map(n=>`
        <button class="aw-vote-opt ${voted?'':''}" data-v="${encodeURIComponent(n)}" ${voted?'disabled':''}>
          <b>${n}</b><small>${(tally[n]||0)} vote${(tally[n]||0)===1?'':'s'}</small>
        </button>`).join('')}</div>
        ${voted?'<span class="aw-voted">✓ Voted</span>':''}`;
      box.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
        const r=awardVote(cId,decodeURIComponent(b.dataset.v));
        if(!r.ok){toast(r.why,'🔒');return;}
        toast('Vote recorded — thanks for championing the club','🏆');
        renderAwards();
      }));
    });
  }
}

/* ================================================================
   HOME — CLUB OVERVIEW (animated counters from imported T10 career)
   ================================================================ */
function renderClubOverview(){
  const el=document.getElementById('clubOverview');
  const t=careerTotals();
  const cells=[
    [t.players,'Registered players'],
    [t.runs,'Career runs'],
    [t.wickets,'Career wickets'],
    [t.sixes,'Career sixes'],
    [t.fifties,'Career fifties'],
    [t.centuries,'Career centuries'],
  ];
  el.innerHTML=`
    <div class="stats-grid co-grid">
      ${cells.map(([v,l])=>`<div class="stat-cell"><b data-count="${v}">0</b><span>${l}</span></div>`).join('')}
    </div>`;
  animateCounters(el);
}

/* ================================================================
   HOME — KINGS OF THE CLUB (six distinctive record-holder cards)
   ================================================================ */
function renderKings(){
  const el=document.getElementById('kingsGrid');
  const kings=clubKings();
  el.innerHTML=kings.map(k=>{
    const holder=k.holder?DB.players.find(p=>p.name===k.holder.name&&p.team==='CLB')||null:null;
    const pid=holder?holder.id:'';
    const av=holder?kingAvatar(holder)
      :`<div class="king-avatar king-avatar-empty"><div class="ka-base"></div><div class="ka-inits">—</div></div>`;
    const valStr=k.val(k.holder);
    /* split record value into number + unit so the number is the hero element */
    const m=valStr?String(valStr).match(/^([\d,.]+)(.*)$/):null;
    const num=m?m[1]:'—', unit=m?m[2].trim():'';
    return `
    <a class="king-card king-${k.key}" href="${pid?'#/player/'+pid:'#/leaders'}" ${pid?'':'data-spa-link'}
       aria-label="${k.title} — ${k.holder?k.holder.name+' · '+valStr:'unclaimed'}">
      <div class="king-amb"></div>
      <div class="king-ic">${kingIcon(k.key)}</div>
      <div class="king-title">${k.title}<span class="king-sub">${k.sub}</span></div>
      ${av}
      <div class="king-stat"><span class="king-num">${num}</span>${unit?`<span class="king-unit">${unit}</span>`:''}</div>
      ${holder?`<div class="king-name">${holder.name}</div>`:'<div class="king-name king-name-empty">Record unclaimed</div>'}
      <div class="king-crit">${k.crit||'T10 career · imported'}</div>
    </a>`;
  }).join('');
}

/* ================================================================
   HOME — PLAYER SPOTLIGHT (rotating carousel, swipe + per-player theme)
   ================================================================ */
let spotIdx=0, spotAuto=null, spotPaused=false;
/* Squad Spotlight shows ONLY the club's real players (CLB). The S3 demo
   squad (DOM/DES) still powers the Match Centre / Rivalry / Smart Teams
   sample modules, but it is never mixed into the club's player views. */
function spotlightPool(){
  const club=DB.players.filter(p=>p.team==='CLB');
  return club.length?club:DB.players;
}
/* team accent + label */
/* Club-supplied "special ability" badge (9 club players; the other 13 render
   none — a badge is never invented). SVG icon set matches the club's design
   concepts: flame/shield/globe/anchor/zap/bats/rocket/target/power. */
const BADGE_ICONS={
  flame:'<path d="M12 3c1 3-3 4.5-3 8a5 5 0 0 0 10 0c0-2-1-3.5-2-5-.4 1.4-1.5 2-2.5 2C15.5 6.5 14 4.5 12 3z"/>',
  shield:'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9.5 12l2 2 3.5-4"/>',
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17"/>',
  anchor:'<circle cx="12" cy="5.5" r="2"/><path d="M12 7.5V20M5 13a7 7 0 0 0 14 0M5 13H3m18 0h-2M8.5 10.5h7"/>',
  zap:'<path d="M13 2.5L5 13.5h5L9.5 21.5 19 9.5h-6z"/>',
  bats:'<path d="M4 4l10 10M14 4L20 10M4 20L14 10M20 20L10 10"/>',
  rocket:'<path d="M12 2.5c3 2.5 4 6 4 9l-2.5 4h-3L8 11.5c0-3 1-6.5 4-9z"/><circle cx="12" cy="9" r="1.6"/><path d="M8 15.5L6 19m8-3.5L16 19"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  power:'<path d="M7 5.5c5-1.5 9 1 9 4.5 0 4-4 4.5-4 8M12 2.5l2.5 5.5-5.5 2M5 15.5l2.5 6 6-2.5"/>'
};
function badgeOf(p){
  const bd=p.badge;
  if(!bd||!bd.label)return '';
  const ic=BADGE_ICONS[bd.icon]||BADGE_ICONS.zap;
  return `<span class="ab-badge" style="--ab-acc:${bd.acc||'var(--lime)'}">
    <span class="ab-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${ic}</svg></span>
    <span class="ab-label">${bd.label}</span>
  </span>`;
}
function spotTeam(p){
  if(p.team==='DOM')return {full:'Dominator',acc:'#4d7dff'};
  if(p.team==='CLB')return {full:'The Club',acc:'#ffc93c'};
  return {full:'Destroyer',acc:'#ff5a6c'};
}
/* Compact, readable key career stats. Imported club players read the T10
   career record; demo squad players read the computed S3 sample. Missing
   values are dropped, never shown as a fabricated "0". */
function spotStats(p){
  const A=AGG()[p.id]||{bat:{},bowl:{}};
  const dash=v=>v==null?'—':v;
  if(p.importedT10){
    const t=p.t10||{}, b=p.bowlT10||null;
    const out=[];
    if(t.runs!=null)out.push([dash(t.runs),'Career runs']);
    if(t.sr!=null)out.push([dash(t.sr),'Strike rate']);
    if(t.sixes!=null)out.push([dash(t.sixes),'Sixes']);
    if(b&&b.wickets!=null)out.push([dash(b.wickets),'Wickets']);
    if(b&&b.econ!=null)out.push([dash(b.econ),'Economy']);
    return out.slice(0,6);
  }
  const out=[];
  out.push([dash(A.bat.runs||null),'S3 runs']);
  if(A.bat.sr!=null)out.push([dash(A.bat.sr),'Strike rate']);
  if(A.bowl.wickets)out.push([dash(A.bowl.wickets),'Wickets']);
  if(A.bowl.sr!=null)out.push([dash(A.bowl.sr),'Bowl SR']);
  return out.slice(0,4);
}
/* Large cinematic portrait — real club photo when available, otherwise a
   premium cricketer silhouette (head + bat) in the team accent. A stats
   screenshot is never used as a portrait. */
function spotPortrait(p){
  const tm=spotTeam(p);
  const inits=p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
  const sil=`<svg class="spot-sil" viewBox="0 0 120 150" aria-hidden="true">
      <circle cx="60" cy="38" r="22"/>
      <path d="M60 64 C30 64 18 86 18 116 L102 116 C102 86 90 64 60 64 Z"/>
      <rect x="84" y="20" width="9" height="52" rx="4" transform="rotate(24 88 46)"/>
      <path d="M40 66 L84 40" />
    </svg>`;
  return `<div class="spot-figure" style="--fig-acc:${tm.acc}">
    <div class="spot-glow"></div>
    <div class="spot-base">
      ${p.photo?`<img class="spot-photo" src="${p.photo}" alt="${p.name}" loading="lazy" draggable="false" onerror="this.remove()">`:sil}
    </div>
    ${p.photo?'':`<span class="spot-inits">${inits}</span>`}
  </div>`;
}
function renderSpotlight(){
  const el=document.getElementById('spotlight');
  const pool=spotlightPool();
  if(!pool.length){el.innerHTML='';return;}
  if(spotIdx>=pool.length)spotIdx=0;
  const p=pool[spotIdx];
  const sr=statRatings(p);
  const tm=spotTeam(p);
  const stats=spotStats(p);
  const playing=!!spotAuto&&!spotPaused;
  el.innerHTML=`
  <div class="spot-viewport" style="--spot-acc:${tm.acc}" aria-roledescription="carousel" aria-label="Squad spotlight">
    <div class="spot-stage">
      <div class="spot-light" aria-hidden="true"></div>
      <div class="spot-figure-wrap">
        ${spotPortrait(p)}
        <div class="spot-rates">
          <div class="spot-rate"><span>BAT</span><b>${sr.bat==null?'—':sr.bat}</b></div>
          <div class="spot-rate"><span>BOWL</span><b>${sr.bowl==null?'—':sr.bowl}</b></div>
        </div>
      </div>
      <div class="spot-id">
        <span class="spot-teamline"><span class="pct-badge" style="background:${tm.acc}">${tm.full}</span></span>
        ${p.badge?badgeOf(p):''}
        <h3 class="spot-name">${p.name}</h3>
        <div class="spot-role">${p.role||'All-round'}${p.num!=null?` · #${p.num}`:''}</div>
        <div class="spot-stats">
          ${stats.map(([v,l])=>`<div class="spot-stat"><b>${v}</b><span>${l}</span></div>`).join('')}
        </div>
        <div class="spot-actions">
          <a class="btn btn-lime btn-sm" href="#/player/${p.id}" data-spa-link>View Full Profile</a>
          <button class="btn btn-ghost btn-sm" id="spotExport">Export Card</button>
        </div>
      </div>
    </div>
    <div class="spot-controls">
      <button class="spot-ctl" id="spotPrev" aria-label="Previous player">
        <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <button class="spot-ctl spot-play" id="spotPlay" aria-label="${playing?'Pause':'Play'} rotation">
        ${playing?`<svg viewBox="0 0 24 24"><rect x="7" y="5" width="3.6" height="14" rx="1"/><rect x="13.4" y="5" width="3.6" height="14" rx="1"/></svg>`
                 :`<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>`}
      </button>
      <span class="spot-count">${spotIdx+1} / ${pool.length}</span>
      <button class="spot-ctl" id="spotNext" aria-label="Next player">
        <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  </div>`;
  const prev=()=>{spotIdx=(spotIdx-1+pool.length)%pool.length;renderSpotlight();};
  const next=()=>{spotIdx=(spotIdx+1)%pool.length;renderSpotlight();};
  el.querySelector('#spotPrev').addEventListener('click',prev);
  el.querySelector('#spotNext').addEventListener('click',next);
  el.querySelector('#spotExport').addEventListener('click',()=>CardKit.exportCard(p.id));
  const play=el.querySelector('#spotPlay');
  play.addEventListener('click',()=>{
    if(playing){ stopSpotAuto(); spotPaused=true; }
    else { startSpotAuto(); spotPaused=false; }
    renderSpotlight();
  });
  /* touch / swipe */
  const vp=el.querySelector('.spot-viewport');
  let sx=null;
  vp.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;},{passive:true});
  vp.addEventListener('touchend',e=>{
    if(sx==null)return;
    const dx=e.changedTouches[0].clientX-sx;
    if(Math.abs(dx)>42)(dx<0?next():prev());
    sx=null;
  },{passive:true});
  startSpotAuto();
}
function startSpotAuto(){
  stopSpotAuto();
  spotPaused=false;
  if(document.body.classList.contains('low-anim')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const pool=spotlightPool();
  spotAuto=setInterval(()=>{ if(document.visibilityState!=='hidden'){spotIdx=(spotIdx+1)%pool.length;renderSpotlight();} },6500);
}
function stopSpotAuto(){ if(spotAuto){clearInterval(spotAuto);spotAuto=null;} }

/* ================================================================
   HOME — HISTORY MAKERS (compact achievement strip)
   Full records & milestones live on the Hall of Fame page.
   ================================================================ */
function renderHistoryMakers(){
  const el=document.getElementById('historyGrid');
  const makers=historyMakers();
  if(!el){return;}
  if(!makers.length){el.closest('.section').style.display='none';return;}
  el.innerHTML=makers.map(m=>`
    <div class="hist-card">
      <span class="hist-ico"><svg viewBox="0 0 24 24"><path d="M8 4h8v5.5a4 4 0 0 1-8 0z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 5.5H4.5V7a3 3 0 0 0 3 3M16 5.5h3.5V7a3 3 0 0 1-3 3M12 13.5V16M9.5 19.5h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>
      <b class="hist-val">${m.stat}</b>
      <div class="hist-name">${m.who}</div>
      <span class="hist-label">${m.t}</span>
    </div>`).join('');
}

/* ================================================================
   HOME — PLAYER BATTLE PROMO BANNER
   The full comparison tool lives on the dedicated page (#/battle).
   This is a cinematic two-player VS graphic that promotes it.
   ================================================================ */
/* Home battle promo + dedicated-page default: the club's chosen matchup —
   Paras Kumar vs Harsh Thakur (not just the top-2 by rating). */
function battleTopTwo(){
  const pool=DB.players.filter(p=>p.importedT10);
  const all=pool.length?pool:DB.players;
  const byBat=[...all].sort((a,b)=>(statRatings(b).bat||0)-(statRatings(a).bat||0));
  const A=all.find(p=>p.name==='Paras Kumar')||byBat[0]||all[0];
  const B=all.find(p=>p.name==='Harsh Thakur')||byBat[1]||all.find(p=>p.id!==A?.id)||all[0];
  return [A,B];
}
function renderBattlePromo(){
  const el=document.getElementById('battle');
  if(!el)return;
  const [A,B]=battleTopTwo();
  const sa=statRatings(A),sb=statRatings(B);
  el.innerHTML=`
    <div class="battle-promo" style="--bp-acc:${spotTeam(A).acc}">
      <div class="bp-side">
        <div class="bp-port">${battlePortrait(A)}
          <span class="bp-name">${A.name}</span>
          <span class="bp-rates"><b>${sa.bat==null?'—':sa.bat}</b> BAT · <b>${sa.bowl==null?'—':sa.bowl}</b> BOWL</span>
        </div>
      </div>
      <div class="bp-center" aria-hidden="true"><span class="bp-vs">VS</span></div>
      <div class="bp-side">
        <div class="bp-port">${battlePortrait(B)}
          <span class="bp-name">${B.name}</span>
          <span class="bp-rates"><b>${sb.bat==null?'—':sb.bat}</b> BAT · <b>${sb.bowl==null?'—':sb.bowl}</b> BOWL</span>
        </div>
      </div>
      <div class="bp-cta">
        <p class="bp-tag">Who runs the club? Settle it head to head.</p>
        <a class="btn btn-lime" href="#/battle" data-spa-link>Compare Players</a>
      </div>
    </div>`;
}

/* ================================================================
   PAGE — PLAYER BATTLE (dedicated comparison tool)
   ================================================================ */
let battleA=null, battleB=null;
function renderBattlePage(){
  const el=document.getElementById('battlePageBody');
  const pool=DB.players.filter(p=>p.importedT10);
  const all=pool.length?pool:DB.players;
  const byBat=[...all].sort((a,b)=>(statRatings(b).bat||0)-(statRatings(a).bat||0));
  /* Club-chosen default matchup: Paras Kumar vs Harsh Thakur.
     Falls back to the top-2 by BAT rating only if either name is missing. */
  const byName=n=>all.find(x=>x.name===n);
  const dA=byName('Paras Kumar')||byBat[0], dB=byName('Harsh Thakur')||byBat[1];
  if(!battleA||!P(battleA))battleA=dA?.id||all[0]?.id;
  if(!battleB||!P(battleB))battleB=dB?.id&&dB.id!==battleA?dB.id:(all.find(x=>x.id!==battleA)?.id||all[0]?.id);
  const A=P(battleA),B=P(battleB);
  const sa=statRatings(A),sb=statRatings(B);
  const metrics=battleMetrics(battleA,battleB);
  const panel=g=>metrics.filter(m=>m.group===g).map(m=>`
    <div class="bm-row bm-${m.lead}">
      <b class="bm-val ${m.lead==='a'?'lead':''}">${m.va}</b>
      <span class="bm-label">${m.label}</span>
      <b class="bm-val ${m.lead==='b'?'lead':''}">${m.vb}</b>
    </div>`).join('');
  const opt=val=>all.map(p=>`<option value="${p.id}" ${p.id===val?'selected':''}>${p.name}</option>`).join('');
  el.innerHTML=`
    <div class="battle-page">
      <div class="battle-selects">
        <div class="bsel"><span>Player A</span><select id="bSelA" aria-label="Player A">${opt(battleA)}</select></div>
        <div class="bsel"><span>Player B</span><select id="bSelB" aria-label="Player B">${opt(battleB)}</select></div>
      </div>
      <div class="battle-board">
        <div class="battle-side">
          ${battlePortrait(A)}
          <div class="battle-name">${A.name}</div>
          <div class="battle-rates"><span>BAT ${ratePill(sa.bat)}</span><span>BOWL ${ratePill(sa.bowl,sa.bowl==null?'no bowling record':null)}</span></div>
        </div>
        <div class="battle-vs" aria-hidden="true"><span>VS</span></div>
        <div class="battle-side">
          ${battlePortrait(B)}
          <div class="battle-name">${B.name}</div>
          <div class="battle-rates"><span>BAT ${ratePill(sb.bat)}</span><span>BOWL ${ratePill(sb.bowl,sb.bowl==null?'no bowling record':null)}</span></div>
        </div>
      </div>
      <div class="battle-panels">
        <div class="battle-panel">
          <h4 class="bp-h">
            <svg viewBox="0 0 24 24" class="bp-ico" aria-hidden="true"><path d="M8.6 3l2.4 4.2M15.4 3L13 7.2M9 8h6l-1.6 4.4a2.6 2.6 0 0 1-5.2 0z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="15" r="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
            Batting
          </h4>
          ${panel('bat')}
        </div>
        <div class="battle-panel">
          <h4 class="bp-h">
            <svg viewBox="0 0 24 24" class="bp-ico" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 5c2 3 2 11 0 14M15 5c-2 3-2 11 0 14" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
            Bowling
          </h4>
          ${panel('bowl')}
        </div>
      </div>
      <p class="hsub battle-note">Leader highlighted per metric. Economy, bowling average and bowling strike rate: <b>lower is better</b>. “—” = no record on file (never a guess); equal values count as a tie. Club players read their imported T10 career; the demo squad reads the computed S3 sample.</p>
    </div>`;
  const swap=()=>{battleA=el.querySelector('#bSelA').value;battleB=el.querySelector('#bSelB').value;renderBattlePage();};
  el.querySelector('#bSelA').addEventListener('change',swap);
  el.querySelector('#bSelB').addEventListener('change',swap);
}

/* ================================================================
   HOME — UPCOMING MATCHES (confirmed real fixtures only)
   The public homepage shows ONLY fixtures the admin has marked
   confirmed — never the development sample matches and never
   fabricated results. When nothing is confirmed, the whole
   section is hidden rather than padded with demo data.
   ================================================================ */
function confirmedFixtures(){
  const now=Date.now();
  return schedMatches().filter(m=>m.confirmed===true&&m.date>now).slice(0,3);
}
function renderHomeMatches(){
  const sec=document.getElementById('homeMatchesSection');
  const el=document.getElementById('homeMatches');
  const up=confirmedFixtures();
  if(!up.length){ sec.style.display='none'; el.innerHTML=''; return; }
  sec.style.display='';
  el.innerHTML=`
    <div class="hm-grid">${up.map(m=>`
      <div class="hm-card hm-up">
        <div class="hm-teams"><b class="hm-team">${m.teams[0]}</b><span class="hm-vsx">vs</span><b class="hm-team">${m.teams[1]}</b></div>
        <div class="hm-meta">${m.format} · ${m.venue||''}</div>
        <div class="hm-when">${fmtDate(m.date)} · ${fmtTime(m.date)}</div>
        <div class="hm-count" data-until="${m.date}">
          <div class="cd-cell"><b>—</b><i>Days</i></div><div class="cd-cell"><b>—</b><i>Hours</i></div><div class="cd-cell"><b>—</b><i>Min</i></div><div class="cd-cell"><b>—</b><i>Sec</i></div>
        </div>
      </div>`).join('')}</div>`;
  /* live countdowns (confirmed real fixtures only) */
  const tick=()=>{
    el.querySelectorAll('[data-until]').forEach(box=>{
      const ms=+box.dataset.until-Date.now();
      const cells=box.querySelectorAll('b');
      if(ms<=0){cells.forEach((c,i)=>c.textContent=['0','0','0','0'][i]);return;}
      const d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),mn=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);
      cells[0].textContent=d;cells[1].textContent=String(h).padStart(2,'0');cells[2].textContent=String(mn).padStart(2,'0');cells[3].textContent=String(s).padStart(2,'0');
    });
  };
  tick();
  homeTimers.push(setInterval(tick,1000));
}

/* counters */
function animateCounters(root){
  root.querySelectorAll('b[data-count]').forEach(el=>{
    const to=+el.dataset.count; const dur=1100; const t0=performance.now();
    const step=t=>{const p=Math.min(1,(t-t0)/dur);const v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=v;if(p<1)requestAnimationFrame(step);};
    if(document.body.classList.contains('low-anim')){el.textContent=to;}else requestAnimationFrame(step);
  });
}
function relTime(t){
  const d=(Date.now()-t)/1000;
  if(d<60)return'just now';if(d<3600)return Math.floor(d/60)+'m ago';
  if(d<86400)return Math.floor(d/3600)+'h ago';return Math.floor(d/86400)+'d ago';
}


/* ================================================================
   LEADERS
   ================================================================ */
const BOARD_CATS={
  batting:[['runs','Most Runs'],['sr','Highest Strike Rate'],['avg','Best Batting Average'],['high','Highest Individual Score'],['sixes','Most Sixes'],['fours','Most Fours'],['fifties','Most 50s'],['thirties','Most 30s'],['matches','Most Matches'],['pom','Most Match-Winning POMs']],
  bowling:[['wickets','Most Wickets'],['econ','Best Economy Rate'],['bavg','Best Bowling Average'],['bsr','Best Bowling Strike Rate'],['best','Best Bowling Figures'],['dots','Most Dot Balls'],['maidens','Most Maiden Overs']],
  fielding:[['catches','Most Catches'],['runouts','Most Run-Outs'],['stump','Most Stumpings']],
  overall:[['mvp','MVP Rankings'],['impact','Player Impact Rating'],['pom','Most POM Awards'],['consistency','Most Consistent Player'],['allround','Best All-rounder'],['form','Recent Form Rankings']]
};
let boardCat='batting', boardBoard='runs';
/* Leaders page defaults to the Stumps T10 career view (the club's real board).
   Switching the season select to S3/hist/stumps falls back to the computed
   sample board; switching to career returns here. */
let boardSeason='career', careerCat='runs', careerMin='10', careerSearch='';
const CAREER_RANK=[['runs','Most runs'],['avg','Best batting average'],['sr','Highest strike rate'],['high','Highest individual score'],['sixes','Most sixes'],['fours','Most fours'],['fifties','Most 50s'],['matches','Most matches'],['wickets','Most wickets'],['econ','Best economy rate'],['bavg','Best bowling average'],['bsr','Best bowling strike rate'],['dots','Most dot balls'],['maidens','Most maiden overs']];
function renderLeaders(){
  if(boardSeason==='career'){ renderLeadersCareer(); return; }
  /* returning from the career view — re-show the sample-board chrome */
  ['boardTabs','boardFilters','boardBoards','boardSource'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display='';});
  document.getElementById('boardTabs').innerHTML=Object.entries(BOARD_CATS).map(([k,arr])=>`<button class="chip ${boardCat===k?'active':''}" data-bc="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
  document.querySelectorAll('[data-bc]').forEach(b=>b.addEventListener('click',()=>{boardCat=b.dataset.bc;boardBoard=BOARD_CATS[boardCat][0][0];renderLeaders();}));
  document.getElementById('boardFilters').innerHTML=`
    <label>Min matches <input type="number" id="bfMinM" value="1" min="1"></label>
    <label>Season <select id="bfSeason">
      <option value="all" ${boardSeason==='all'?'selected':''}>Season 03 (sample)</option>
      <option value="hist" ${boardSeason==='hist'?'selected':''}>Historical (S1–S2 imported)</option>
      <option value="stumps" ${boardSeason==='stumps'?'selected':''}>Stumps (imported)</option>
      <option value="career">Career · T10 (Stumps, imported)</option></select></label>
    <label>Team <select id="bfTeam"><option value="all">All teams</option><option value="DOM">Dominator</option><option value="DES">Destroyer</option><option value="CLB">Club (imported)</option></select></label>
    <input type="search" id="bfSearch" placeholder="Search player…" style="min-width:120px">
    <button class="btn btn-ghost btn-sm" id="bfReset">Reset</button>`;
  /* board selector — lives in its own container (#boardBoards) so
     renderBoard (which rewrites #boardBody) never wipes it. */
  const sub=BOARD_CATS[boardCat];
  const boardsEl=document.getElementById('boardBoards');
  boardsEl.innerHTML=sub.map(([k,l])=>`<button class="chip ${boardBoard===k?'active':''}" data-bb="${k}">${l}</button>`).join('');
  boardsEl.querySelectorAll('[data-bb]').forEach(b=>b.addEventListener('click',()=>{boardBoard=b.dataset.bb;boardsEl.querySelectorAll('[data-bb]').forEach(x=>x.classList.toggle('active',x.dataset.bb===boardBoard));renderBoard();}));
  document.getElementById('bfMinM').addEventListener('change',renderBoard);
  document.getElementById('bfTeam').addEventListener('change',renderBoard);
  document.getElementById('bfSearch').addEventListener('input',renderBoard);
  document.getElementById('bfSeason').addEventListener('change',()=>{ boardSeason=document.getElementById('bfSeason').value; if(boardSeason==='career'){ renderLeadersCareer(); return;} boardCat='batting'; boardBoard='runs'; renderLeaders(); });
  document.getElementById('bfReset').addEventListener('click',()=>{boardSeason='all';boardCat='batting';boardBoard='runs';renderLeaders();});
  renderBoard();
}

/* ---------------- Stumps-style T10 CAREER board (default Leaders view) ---
   Matches the Stumps app: Ranking-category + Minimum-matches dropdowns, a
   search box, and a ranked list with medals (top-3) + progress bars. Reads
   the club's real imported T10 career data (STUMPS_T10_CAREER), clearly
   labelled — never the demo S3 sample. */
function findClubPid(name){const p=(DB.players||[]).find(x=>x.name===name&&x.team==='CLB');return p?p.id:'';}
function renderLeadersCareer(){
  ['boardTabs','boardFilters','boardBoards','boardSource'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display='none';});
  const body=document.getElementById('boardBody');
  const catOpts=CAREER_RANK.map(([k,l])=>`<option value="${k}" ${careerCat===k?'selected':''}>${l}</option>`).join('');
  const minOpts=[1,5,10,25,50,100].map(n=>`<option value="${n}" ${String(n)===careerMin?'selected':''}>${n} matches</option>`).join('');
  body.innerHTML=`
    <div class="lb-card">
      <div class="lb-controls">
        <label class="lb-ctrl"><span>Ranking category</span><select id="lbCat">${catOpts}</select></label>
        <label class="lb-ctrl"><span>Minimum matches</span><select id="lbMin">${minOpts}</select></label>
      </div>
      <input type="search" id="lbSearch" placeholder="Search player…" value="${careerSearch}">
      <div class="lb-source"><span class="src-tag hist">Imported · Stumps T10 career</span><span>${STUMPS_T10_CAREER_META.source} — real recorded stats, separate from the S3 sample. Switch to “Season 03” to view the computed sample board.</span></div>
      <div class="lb-list" id="lbList"></div>
      <button class="btn btn-ghost btn-sm lb-back" id="lbBack">← Back to sample boards</button>
    </div>`;
  document.getElementById('lbCat').addEventListener('change',e=>{careerCat=e.target.value;renderCareerList();});
  document.getElementById('lbMin').addEventListener('change',e=>{careerMin=e.target.value;renderCareerList();});
  document.getElementById('lbSearch').addEventListener('input',e=>{careerSearch=e.target.value;renderCareerList();});
  document.getElementById('lbBack').addEventListener('click',()=>{boardSeason='all';careerSearch='';renderLeaders();});
  renderCareerList();
}
function renderCareerList(){
  const list=document.getElementById('lbList');if(!list)return;
  const data=careerT10Board(careerCat,+careerMin||1,careerSearch);
  const fmt=['runs','wickets','sixes','matches','dots','maidens'].includes(data.cat)?(v=>Number(v).toLocaleString()):String;
  const MEDAL={1:'🥇',2:'🥈',3:'🥉'};
  list.innerHTML=data.rows.map(r=>{
    /* Descending boards: rank1 (largest) = full bar. Ascending boards
       (economy/avg/SR = lower is better): rank1 (smallest) = full bar,
       falling off to the worst value. */
    const pct = data.asc
      ? (data.max>data.min ? Math.round(100*(data.max-r.val)/(data.max-data.min)) : 100)
      : (data.max ? Math.round(100*r.val/data.max) : 0);
    const color=r.rank===1?'var(--gold)':r.rank===2?'var(--silver-medal)':r.rank===3?'var(--bronze)':'#2a9d8f';
    const pid=findClubPid(r.name);
    const rank=r.rank<4?`<span class="lb-medal m${r.rank}">${MEDAL[r.rank]}</span>`:`<span class="lb-num">${r.rank}</span>`;
    return `<div class="lb-row${pid?' lb-click':''}" ${pid?`data-pid="${pid}"`:''} title="${pid?'View '+r.name+'':data.cat}">
      ${rank}
      <div class="lb-main">
        <div class="lb-top"><span class="lb-name">${r.name}</span><span class="lb-val">${fmt(r.val)}</span></div>
        <div class="lb-bar"><i style="width:${pct}%;background:${color}"></i></div>
        <div class="lb-sub">${r.sub}</div>
      </div>
    </div>`;
  }).join('')||`<div class="lb-empty">No players meet this filter yet.</div>`;
  list.querySelectorAll('[data-pid]').forEach(el=>el.addEventListener('click',()=>location.hash='#/player/'+el.dataset.pid));
}
function renderBoard(){
  const f={minM:+(document.getElementById('bfMinM').value||1),team:document.getElementById('bfTeam').value,season:document.getElementById('bfSeason').value,search:(document.getElementById('bfSearch')?.value||'').trim()};
  const data=leaderboard(boardBoard,f);
  const isCareer=data.source==='career';
  document.getElementById('boardSource').innerHTML=data.rows.length?`
    <div class="board-source">${
      data.source==='hist'?`<span class="src-tag hist">Imported · S1–S2</span><span>Exact values supplied by the club · min ${HIST_MIN_MATCHES} matches. No other stats shown for these players.</span>`
      :data.source==='stumps'?`<span class="src-tag hist">Imported · Stumps</span><span>${data.hint}</span>`
      :isCareer?`<span class="src-tag hist">Imported · Stumps T10 career</span><span>${data.hint}</span>`
      :`<span class="src-tag calc">Computed · S3 sample</span><span>${data.hint}</span>`}</div>`
    :(data.hint?`<div class="board-source"><span class="src-tag ${isCareer?'hist':'calc'}">${isCareer?'Imported · Stumps T10 career':'Computed · S3 sample'}</span><span>${data.hint}</span></div>`:'');
  const top=data.top||[];
  const body=document.getElementById('boardBody');
  const isEcon=boardBoard==='econ';
  const disp=(r)=>{
    if(r.hist){
      if(isCareer)return dispCareer(r,valCareer(r));
      return r.val;
    }
    const rec=AGG()[r];
    if(boardBoard==='runs')return rec.bat.runs+' runs';
    if(boardBoard==='sr')return (rec.bat.sr??'—')+' SR';
    if(boardBoard==='avg')return (rec.bat.avg??'—')+' avg';
    if(boardBoard==='high')return (rec.bat.highest??'—')+' hi';
    if(boardBoard==='sixes')return rec.bat.sixes;
    if(boardBoard==='fours')return rec.bat.fours;
    if(boardBoard==='fifties')return rec.bat.t50;
    if(boardBoard==='thirties')return rec.bat.t30;
    if(boardBoard==='pom')return rec.poms;
    if(boardBoard==='wickets')return rec.bowl.wickets+' wkts';
    if(boardBoard==='econ')return rec.bowl.econ+' econ';
    if(boardBoard==='bavg')return rec.bowl.avg+' avg';
    if(boardBoard==='bsr')return rec.bowl.sr+' b/wkt';
    if(boardBoard==='best')return rec.bowl.best||'—';
    if(boardBoard==='dots')return rec.bowl.dots;
    if(boardBoard==='maidens')return rec.bowl.maidens;
    if(boardBoard==='catches')return rec.field.catches;
    if(boardBoard==='runouts')return rec.field.runouts;
    if(boardBoard==='stump')return rec.field.stumpings;
    if(boardBoard==='mvp'||boardBoard==='impact'||boardBoard==='allround')return ratingsFor(P(r)).OVR+' OVR';
    if(boardBoard==='consistency')return rec.consistency??'—';
    if(boardBoard==='form')return teamForm()[P(r).team].seq.slice(-3).join(' ')||'—';
    return '—';
  };
  /* Career (T10 · Stumps) value renderers — mirror the app's category units.
     null fours is not recorded (Ankur) and renders as —, never 0. */
  const valCareer=(r)=>r.val;
  const dispCareer=(r,v)=>{
    if(v==null)return '—';
    switch(boardBoard){
      case 'runs':return v+' runs';
      case 'sr':return v+' SR';
      case 'avg':return v+' avg';
      case 'high':return v+'*';
      case 'sixes':return v+' sixes';
      case 'fours':return (v==null?'—':v+' fours');
      case 'fifties':return v+' 50s';
      case 'thirties':return v+' 30s';
      case 'matches':return v+' matches';
      default:return String(v);
    }
  };
  const name=(r)=>r.hist?r.name:(P(r)?.name||r);
  const teamTag=(r)=>r.hist?(isCareer?'T10 career':'imported'):(P(r)?.team||'');
  const subTag=(r)=>r.hist?r.extra:(P(r)?.role||'');
  let html='';
  if(isCareer&&top.length){
    /* "Career record holders" card — matches the Stumps screenshot layout */
    html+=`<div class="career-card"><div class="cc-title">Career record holders <small>${CAREER_BOARD_LABEL[boardBoard]||boardBoard} · min ${f.minM} matches</small></div>
      <div class="cc-list">${top.map((r,i)=>`<div class="cc-row ${i<3?'cc-top':''}">
        <span class="cc-medal">${i+1}</span><span class="cc-name">${r.name}</span>
        <span class="cc-val">${dispCareer(r,r.val)}</span>
        <span class="cc-matches">${r.matches!=null?r.matches+' matches':''}</span></div>`).join('')}</div></div>`;
  }
  if(top.length&&!isCareer){
    html+=`<div class="podium">${top.map((r,i)=>{
      const cls='p'+(i+1);
      const medal=['1','2','3'][i];
      return `<div class="p-card ${cls}"><div class="p-medal">${medal}</div>
        <div class="p-name">${name(r)}</div><div class="p-val">${disp(r)}</div>
        <div class="hsub">${teamTag(r)}${teamTag(r)&&!r.hist?' · '+subTag(r):''}</div></div>`;
    }).join('')}</div>`;
  }
  let rows=data.rows.filter(r=>!(data.top||[]).some(t=>(t.hist? t.name: t)=== (r.hist?r.name:r)));
  if(f.search)rows=rows.filter(r=>r.name.toLowerCase().includes(f.search.toLowerCase()));
  const startNum=(data.top&&!isCareer)?3:0;
  let emptyMsg='No players meet the filter yet.';
  if(f.search){ emptyMsg = top.length ? 'All matches shown in the card above.' : 'No players match the search.'; }
  const emptyRow='<div class="b-row"><span class="b-pos">—</span><span class="b-name">'+emptyMsg+'</span></div>';
  html+=`<div class="board-list">${rows.map((r,i)=>`<div class="b-row">
    <span class="b-pos">${startNum+i+1}</span>
    <span class="b-name">${name(r)}<small>${teamTag(r)}${teamTag(r)&&!r.hist?' · '+subTag(r):''}</small></span>
    <span class="b-stats">${subTag(r)}</span>
    <span class="b-val">${disp(r)}</span></div>`).join('')||emptyRow}</div>`;
  body.innerHTML=html;
  body.querySelectorAll('[data-pid]').forEach(c=>c.addEventListener('click',()=>location.hash='#/player/'+c.dataset.pid));
}

/* ================================================================
   PLAYERS
   ================================================================ */
let playerView='cards';
function renderPlayers(){
  const grid=document.getElementById('playerCardGrid');
  const statsBody=document.getElementById('playerStatsBody');
  const teamSel=document.getElementById('playerFilters');
  /* view switch */
  document.querySelectorAll('#playerViewTabs .chip').forEach(b=>b.classList.toggle('active',b.dataset.pv===playerView));
  grid.style.display = playerView==='cards'?'':'none';
  statsBody.style.display = playerView==='stats'?'':'none';
  teamSel.style.display='none'; /* single-club-players roster — no team filter needed */
  if(playerView==='cards'){
    grid.innerHTML='';
    /* the club's real players only (CLB). The S3 demo squad (DOM/DES) stays
       inside the sample modules (Match Centre / Rivalry / Smart Teams) but is
       never shown in the player roster views. */
    let list=DB.players.filter(p=>p.team==='CLB');
    if(!list.length)list=DB.players;
    list.forEach(p=>{
      grid.insertAdjacentHTML('beforeend',CardKit.html(p,{skin:p.id===weekMVP()?'potw':null}));
    });
    CardKit.bind(grid);
  } else {
    renderPlayerStats('CLB');
  }
  document.querySelectorAll('#playerViewTabs .chip').forEach(b=>b.addEventListener('click',()=>{playerView=b.dataset.pv;renderPlayers();}));
}

/* ---------------- Players → Statistics : full sortable ranking table --- */
const PSTAT_COLS=[
  {k:'name',l:'Player',txt:1,g:'p'},
  {k:'batR',l:'BAT',def:'desc',g:'rate',pill:1,tip:'Batting card rating (club-supplied, out of 100)'},
  {k:'bowlR',l:'BOWL',def:'desc',g:'rate',pill:1,tip:'Bowling card rating (club-supplied, out of 100). "—" = no bowling record'},
  {k:'runs',l:'R',def:'desc',g:'bat',tip:'Runs'},
  {k:'balls',l:'BF',def:'desc',g:'bat',tip:'Balls faced'},
  {k:'innings',l:'Inns',def:'desc',g:'bat',tip:'Innings'},
  {k:'sr',l:'SR',def:'desc',g:'bat',tip:'Strike rate'},
  {k:'avg',l:'Avg',def:'desc',g:'bat',tip:'Batting average'},
  {k:'highest',l:'Hi',def:'desc',g:'bat',tip:'Highest score'},
  {k:'fours',l:'4s',def:'desc',g:'bat',tip:'Fours'},
  {k:'sixes',l:'6s',def:'desc',g:'bat',tip:'Sixes'},
  {k:'wickets',l:'Wkt',def:'desc',g:'bowl',tip:'Wickets'},
  {k:'bOvers',l:'Ovrs',def:'desc',g:'bowl',tip:'Overs bowled'},
  {k:'econ',l:'Econ',def:'asc',g:'bowl',tip:'Economy rate (lower better)'},
  {k:'bAvg',l:'B.Avg',def:'asc',g:'bowl',tip:'Bowling average'},
  {k:'bSR',l:'B.SR',def:'asc',g:'bowl',tip:'Bowling strike rate (balls/wkt)'},
  {k:'maidens',l:'Md',def:'desc',g:'bowl',tip:'Maiden overs'},
  {k:'catches',l:'C',def:'desc',g:'field',tip:'Catches'},
  {k:'runouts',l:'RO',def:'desc',g:'field',tip:'Run-outs'},
  {k:'stumpings',l:'Stm',def:'desc',g:'field',tip:'Stumpings'},
  {k:'poms',l:'POM',def:'desc',g:'all',tip:'Player-of-the-match'},
  {k:'ovr',l:'OVR',def:'desc',g:'all',tip:'Overall card rating'},
];
const PSTAT_SPAN={p:1,rate:2,bat:8,bowl:6,field:3,all:2};
let pstatSort='runs', pstatDir='desc';
function renderPlayerStats(teamParam){
  const body=document.getElementById('playerStatsBody');
  const team=teamParam||document.querySelector('#playerFilters .active')?.dataset.team||'all';
  let rows=playerStatistics().filter(r=>team==='all'||r.team===team);
  const sortCol=PSTAT_COLS.find(c=>c.k===pstatSort)||PSTAT_COLS[0];
  rows.sort((a,b)=>{
    if(sortCol.txt){const av=String(a.name).toLowerCase(),bv=String(b.name).toLowerCase();return pstatDir==='asc'?av.localeCompare(bv):bv.localeCompare(av);}
    let av=a[sortCol.k],bv=b[sortCol.k];
    const an=av==null||av==='';const bn=bv==null||bv==='';
    if(an&&bn)return 0; if(an)return 1; if(bn)return -1;   // no-data rows sink to bottom
    av=+av||0;bv=+bv||0;
    return pstatDir==='asc'?av-bv:bv-av;
  });
  const cell=(r,k)=>{
    const c=PSTAT_COLS.find(x=>x.k===k);
    if(c.txt)return `<b>${r.name}</b><small>${r.team} · ${r.role} ${r.adminEntered?'<span class="src-tag hist" title="Values entered by admin (imported, not from the S3 sample)">⚙ admin</span>':''}</small>`;
    if(c.pill){ // card-rating pill (BAT/BOWL) — tier-coloured; "—" = no record
      const v=r[k];
      if(v==null||v==='')return '<span class="rate-pill rp-none">—</span>';
      return `<span class="rate-pill ${rateTier(v)}">${v}</span>`;
    }
    const v=r[k];
    if(v==null||v==='')return '<span class="cell-muted">—</span>';
    return (k==='sr'||k==='avg'||k==='bAvg'||k==='bSR'||k==='bOvers')?+v.toFixed(1):v;
  };
  const arrow=(k)=>k===pstatSort?(pstatDir==='asc'?'▲':'▼'):'↕';
  body.innerHTML=`
    <div class="stat-legend hsub"><b>Club (imported)</b> players show their real T10 career numbers from the Stumps app — this table lists the club roster only. Click any column to re-rank — “Econ / B.Avg / B.SR” default to low-is-best. A <span class="src-tag hist">⚙</span> tag means that player's figures were entered/imported (Stumps T10 career or admin-edited), not read from the S3 sample. Blank “—” = no such record yet, never a guess.</div>
    <div class="stat-wrap">
      <table class="stat-table">
        <thead>
          <tr class="g"><th class="gp">Player</th><th colspan="2" class="grate">Rating (T10 card)</th><th colspan="8" class="gbat">Batting</th><th colspan="6" class="gbowl">Bowling</th><th colspan="3" class="gfield">Fielding</th><th colspan="2" class="gall">Overall</th></tr>
          <tr class="cols">${PSTAT_COLS.map(c=>c.txt?`<th class="stl stl-left">${c.l}</th>`:`<th class="stl ${c.def==='asc'?'asc':''}" data-ksort="${c.k}" title="${c.tip||''}"><span class="stl-t">${c.l}</span><span class="stl-arr">${arrow(c.k)}</span></th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map((r,i)=>`<tr class="${i<3?'top-'+(i+1):''}">
            <td class="cell-left"><span class="rank-badge ${i<3?'r'+(i+1):''}">${i+1}</span><b>${r.name}</b><small>${r.team} · ${r.role} ${r.adminEntered?'<span class="src-tag hist" title="Values entered by admin">⚙</span>':''}</small></td>
            ${PSTAT_COLS.slice(1).map(c=>`<td data-c="${c.k}">${cell(r,c.k)}</td>`).join('')}
          </tr>`).join('')||'<tr><td colspan="22" class="cell-muted">No players match the filter.</td></tr>'}
        </tbody>
      </table>
    </div>`;
  body.querySelectorAll('[data-ksort]').forEach(th=>th.addEventListener('click',()=>{
    const k=th.dataset.ksort;const c=PSTAT_COLS.find(x=>x.k===k);
    if(pstatSort===k)pstatDir=pstatDir==='asc'?'desc':'asc';
    else{pstatSort=k;pstatDir=c.def||'desc';}
    renderPlayerStats();
  }));
}

/* ================================================================
   PLAYER PROFILE
   ================================================================ */
function renderPlayerProfile(pid){
  const p=P(pid)||DB.players[0];
  if(p.importedT10){ renderClubPlayer(p); return; }
  renderPlayerProfileDemo(pid,p);
}
/* Cool, simple stats page for the club's imported T10 players.
   Shows their REAL Stumps career numbers + an admin-editable "Special
   points" section that stays EMPTY until the club supplies it. */
function renderClubPlayer(p){
  const el=document.getElementById('playerProfile');
  const t=p.t10||{};
  const b=p.bowlT10||null;
  const bovr=b?((b.balls/6|0)+(b.balls%6?'.'+(b.balls%6):'')):null;
  const special=p.special||[];
  const sr=statRatings(p);
  const dash=v=>(v==null?'—':v);
  const bowlSection=b?`
    <div class="pf-section">
      <h3 class="card-title">Bowling · T10 career</h3>
      <div class="hsub" style="margin-bottom:10px">Real bowling record imported from the Stumps scorer app.</div>
      <div class="cc-cards">
        ${[['Wickets',b.wickets],['Economy',b.econ],['B.Avg',b.avg],['B.SR',b.sr],['Best',b.best],['Overs',bovr],['Maidens',b.maidens],['Dot balls',b.dots]].map(([k,v])=>`<div class="cc-sq"><b>${dash(v)}</b><span>${k}</span></div>`).join('')}
      </div>
    </div>`:'';
  el.innerHTML=`
    <div class="pf-head pf-head-clb">
      <div class="pf-photo pf-photo-real${p.photo?'':' pf-noimg'}" style="background:linear-gradient(145deg,#7a5a12,#1c1503)">
        <div class="pc-face${p.photo?'':' pc-face-np'}" style="background:linear-gradient(145deg,#7a5a12,#1c1503);width:110px;height:110px;font-size:2.4rem">${p.photo?p.name.split(' ').map(x=>x[0]).slice(0,2).join(''):`<svg class="pfs-sil" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="32" r="14"/><path d="M48 50 C29 50 17 62 17 84 L79 84 C79 62 67 50 48 50 Z"/></svg><div class="pfs-init">${p.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div>`}</div>
        ${p.photo?`<img class="pf-photo-img" src="${p.photo}" alt="${p.name}" onerror="this.remove()">`:''}
      </div>
      <div>
        <h2 class="pf-name">${p.name}</h2>
        <div class="pf-tags"><span class="pf-tag acc">CLB · ${p.role||'T10'}</span><span class="pf-tag">T10 career · Stumps</span><span class="pf-tag ${p.avail!==false?'acc':''}">${p.avail===false?'Unavailable':'Available'}</span></div>
        ${p.badge?badgeOf(p):''}
        <p class="hsub">Real career stats imported from the Stumps scorer app · ${dash(t.matches)} matches${b?' · '+dash(b.wickets)+' wickets':''}.</p>
        <div class="pf-tags" style="margin-top:12px">
          <span class="pf-tag" style="color:var(--lime)">T10 card rating</span>
          ${ratePill(sr.bat)}
          ${sr.bowl==null?ratePill(null,'no bowling record'):ratePill(sr.bowl)}
        </div>
      </div>
    </div>

    <div class="cc-stat-band">
      <div class="cc-band-item"><b>${dash(t.runs)}</b><span>Runs</span></div>
      <div class="cc-band-item"><b>${dash(t.sr)}</b><span>Strike rate</span></div>
      <div class="cc-band-item"><b>${dash(b.wickets)}</b><span>Wickets</span></div>
      <div class="cc-band-item"><b>${dash(b.econ)}</b><span>Economy</span></div>
    </div>

    <div class="cc-cards">
      ${[['Innings',t.innings],['Balls (BF)',t.balls],['Fours',dash(t.fours)],['Sixes',dash(t.sixes)],['50s',dash(t.c50)],['30s',dash(t.c30)],['100s',dash(t.c100)],['Ducks',dash(t.ducks)],['Not out',dash(t.notOut)],['Matches',dash(t.matches)]].map(([k,v])=>`<div class="cc-sq"><b>${v==null?'—':v}</b><span>${k}</span></div>`).join('')}
    </div>

    ${bowlSection}

    <div class="pf-section">
      <h3 class="card-title">Special Points</h3>
      <div class="hsub" style="margin-bottom:10px">Standout moments, honours and notes — added by the club. Empty until supplied; nothing is invented.</div>
      <div class="special-list" id="specialList">
        ${special.length?special.map(s=>`<li>${s}</li>`).join(''):`<div class="special-empty">No special points yet.</div>`}
      </div>
      <div class="ap-actions">
        <button class="btn btn-ghost btn-sm" id="spAdd">+ Add a special point</button>
        <a class="btn btn-ghost btn-sm" href="#/admin">Edit in admin →</a>
      </div>
    </div>`;
  const add=document.getElementById('spAdd');
  add.addEventListener('click',()=>{
    const v=prompt('Special point for '+p.name+':');
    if(v&&v.trim()){ (p.special=p.special||[]).push(v.trim()); saveDB(); el.querySelectorAll('#specialList')[0].innerHTML=(p.special).map(s=>`<li>${s}</li>`).join(''); document.querySelector('#specialList .special-empty')?.remove(); toast('Special point added','✅'); }
  });
}
/* Original demo/squad player profile (S3 sample-based). */
function renderPlayerProfileDemo(pid,p){
  const rec=AGG()[p.id]; const rat=ratingsFor(p);
  const el=document.getElementById('playerProfile');
  const grad=p.team==='DOM'?'linear-gradient(145deg,#123a9e,#050d2e)':(p.team==='CLB'?'linear-gradient(145deg,#7a5a12,#1c1503)':'linear-gradient(145deg,#8f1220,#2a040c)');
  const ini=p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
  const his=p.isNew?'No match data yet — newly added in the admin panel.':'Computed from S3 sample matches';
  el.innerHTML=`
    <div class="pf-head">
      <div class="pf-photo" style="background:${grad}"><div class="pc-face" style="background:${grad};width:110px;height:110px;font-size:2.4rem">${ini}</div></div>
      <div>
        <h2 class="pf-name">${p.name}</h2>
        <div class="pf-tags"><span class="pf-tag acc">#${p.num}</span><span class="pf-tag">${p.role}</span><span class="pf-tag">${teamShort(p.team)}</span><span class="pf-tag">${p.bat}${p.bowl?' · '+p.bowl:''}</span><span class="pf-tag ${p.avail?'acc':''}">${p.avail?'Available':'Unavailable'}</span></div>
        <p class="hsub">${p.bio}</p>
        <div class="pf-tags" style="margin-top:12px"><span class="pf-tag" style="color:var(--${rarityOf(rat.OVR)});border-color:color-mix(in srgb,var(--${rarityOf(rat.OVR)}) 50%,transparent)">${RARITY_LABEL[rarityOf(rat.OVR)].toUpperCase()} · OVR ${rat.OVR}</span></div>
      </div>
    </div>
    <div class="pf-grid">
      <div class="pf-cell"><b>${rec.bat.runs}</b><span>Runs (S3)</span></div>
      <div class="pf-cell"><b>${rec.bat.sr??'—'}</b><span>Strike rate</span></div>
      <div class="pf-cell"><b>${rec.bat.avg??'—'}</b><span>Batting avg</span></div>
      <div class="pf-cell"><b>${rec.bat.highest??'—'}</b><span>Highest</span></div>
      <div class="pf-cell"><b>${rec.bowl.wickets||0}</b><span>Wickets</span></div>
      <div class="pf-cell"><b>${rec.bowl.econ??'—'}</b><span>Economy</span></div>
      <div class="pf-cell"><b>${rec.bowl.avg??'—'}</b><span>Bowling avg</span></div>
      <div class="pf-cell"><b>${rec.poms}</b><span>POM awards</span></div>
    </div>
    <div class="pf-section"><h3 class="card-title">Player Card</h3>${CardKit.html(p,{skin:p.id===weekMVP()?'potw':null})}<div class="ap-actions"><button class="btn btn-ghost btn-sm" id="pfShare">Export PNG</button></div></div>
    <div class="pf-sec-duo">
      <div class="pf-section"><h3 class="card-title">Radar — Performance</h3>
        <div class="radar-wrap"><div id="pfRadar"></div>
        <div class="radar-legend"><span><i style="background:var(--lime)"></i>This player</span><span><i style="background:#5c6873"></i>Squad average</span></div></div></div>
      <div class="pf-section"><h3 class="card-title">Season-by-Season (S3 sample)</h3>
        <table class="score-table"><tr><th>Innings</th><th>Score</th><th>Dismissed</th></tr>
        ${doneMatches().flatMap(m=>m.innings.map(inn=>({m,inn})).filter(o=>o.inn.b.some(b=>b.id===p.id))).map(o=>{
          const b=o.inn.b.find(x=>x.id===p.id);
          return `<tr><td class="n">${o.m.id.toUpperCase()}</td><td class="n">${b.r}${b.out?'':' *'}</td><td>${b.out?'out':'not out'}</td></tr>`;}).join('')||'<tr><td colspan="3" class="hsub">No innings recorded.</td></tr>'}</table></div>
    </div>
    <div class="pf-section"><h3 class="card-title">Personal Records &amp; Achievements</h3>
      <div class="hsub" style="margin-bottom:10px">${his}</div>
      <div class="ap-actions">
        ${rec.bat.highest?`<span class="pf-tag">Hi ${rec.bat.highest}</span>`:''}
        ${rec.bat.sixes?`<span class="pf-tag">${rec.bat.sixes} sixes</span>`:''}
        ${rec.bowl.wickets?`<span class="pf-tag">${rec.bowl.wickets} wickets</span>`:''}
        ${rec.poms?`<span class="pf-tag acc">${rec.poms}× POM</span>`:''}
      </div></div>
    <div class="ap-actions"><button class="btn btn-lime btn-sm" data-pid="${p.id}">See achievements &amp; XP</button><button class="btn btn-ghost btn-sm" data-share="${p.id}">Share card</button></div>`;
  CardKit.bind(el);
  document.getElementById('pfShare').addEventListener('click',()=>CardKit.exportCard(p.id));
  el.querySelectorAll('[data-share]').forEach(b=>b.addEventListener('click',()=>CardKit.exportCard(p.id)));
  el.querySelectorAll('[data-pid]').forEach(b=>b.addEventListener('click',()=>location.hash='#/achievements'));
  /* radar */
  const sqAvg=avgRatForSquad(p.team);
  document.getElementById('pfRadar').innerHTML=Charts.radar(
    ['BAT','BOWL','FLD','OVR','SR%','WKT'],
    [
      {name:p.name,color:'#c8ff1e',values:[rat.BAT,rat.BOWL,rat.FLD,rat.OVR,Math.min(100,rec.bat.sr||0),Math.min(100,(rec.bowl.wickets||0)*8)]},
      {name:'Squad avg',color:'#5c6873',values:sqAvg}
    ],{size:280,max:100});
}
function avgRatForSquad(team){
  const ps=DB.players.filter(p=>p.team===team);
  const keys=['BAT','BOWL','FLD','OVR'];
  const sums=keys.map(k=>ps.reduce((s,p)=>s+ratingsFor(p)[k],0));
  return [Math.round(sums[0]/ps.length),Math.round(sums[1]/ps.length),Math.round(sums[2]/ps.length),Math.round(sums[3]/ps.length),60,30];
}

/* ================================================================
   HALL OF FAME
   ================================================================ */
/* Mini avatar for a record-row holder (real photo when the club supplied
   one, otherwise the row stays plain text — no fake faces). */
function holderAva(name){
  const p=DB.players.find(x=>x.importedT10&&x.name===name&&x.photo);
  return p?`<img class="rr-ava" src="${p.photo}" alt="" loading="lazy" draggable="false" onerror="this.remove()">`:'';
}

function renderHall(){
  const body=document.getElementById('hallBody');
  const records=clubRecords();
  body.innerHTML=`
    ${HALL.map((h,i)=>`
    <div class="hall-item reveal">
      <div class="hall-trophy"><div class="ht-glow"></div>
        <svg viewBox="0 0 100 100" fill="none"><path d="M30 22h40v10a20 20 0 0 1-40 0V22Z" stroke="var(--gold)" stroke-width="3"/><path d="M30 30H18a12 12 0 0 0 12 14M70 30h12a12 12 0 0 1-12 14" stroke="var(--gold)" stroke-width="3"/><path d="M45 52h10v10h-10zM35 66h30v6H35z" stroke="var(--gold)" stroke-width="3"/><path d="M30 74h40v8H30z" stroke="var(--gold)" stroke-width="3"/></svg>
      </div>
      <div>
        <span class="hall-cat">${h.cat} · ${h.year}</span>
        <h3>${h.title}</h3>
        <div class="hi-who">${h.who}</div>
        <p>${h.text}</p>
      </div>
    </div>`).join('')}
    <div class="hall-records reveal">
      <div class="sec-head" style="margin-bottom:1.2rem"><span class="sec-kicker">CLUB RECORDS</span><h2 class="sec-title">Records &amp; Milestones</h2></div>
      <div class="records-grid" id="recordsGrid">
        ${records.map(rt=>`
          <div class="record-tile">
            <div class="record-head"><span class="record-ico">${rt.icon}</span><h4>${rt.title}</h4></div>
            <span class="record-foot">${rt.foot}</span>
            <div class="record-rows">
              ${rt.rows.length?rt.rows.map(r=>`<div class="record-row"><span>${holderAva(r.name)}${r.name}</span><b>${r.val}</b></div>`).join('')
                :'<div class="record-empty">No records in this class yet.</div>'}
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}

/* ================================================================
   SMART TEAMS
   ================================================================ */
function renderSmartTeams(){
  const el=document.getElementById('smartTeamsBody');
  const sel=`<select id="stTeam"><option value="DOM">Dominator</option><option value="DES">Destroyer</option></select>
    <select id="stFormat"><option value="T20">T20</option><option value="T10">T10</option><option value="12-over">12-over</option></select>`;
  el.innerHTML=`
    <div class="ap-actions" style="margin-bottom:20px">${sel}</div>
    <div class="st-layout">
      <div>
        <div class="card-title">Squad fit scores (transparent — card formula + role match + form)</div>
        <div class="st-roster" id="stRoster"></div>
        <div class="ana-note" id="stNote"></div>
      </div>
      <div class="st-xi">
        <h4>Suggested XI (${''})</h4>
        <div class="xi-list" id="stXI"></div>
        <div class="st-balance" id="stBalance"></div>
        <div class="st-verdict" id="stVerdict"></div>
        <div class="ap-actions"><button class="btn btn-ghost btn-sm" id="stUse">Use as Playing XI</button></div>
      </div>
    </div>`;
  const team=document.getElementById('stTeam').value;
  const draw=()=>{
    const t=document.getElementById('stTeam').value,fmt=document.getElementById('stFormat').value;
    const av=DB.availability['m6']||{};
    const res=smartTeam(t,fmt,av);
    document.getElementById('stXI').innerHTML=res.xi.map(p=>{
      const rk=roleKeyOf(p);
      return `<div class="xi-item"><span class="xi-pos">${rk}</span><span style="flex:1">${p.name} <span class="hsub">#${p.num}</span></span><b style="color:var(--lime);font-family:var(--font-cond)">${ratingsFor(p).OVR}</b></div>`;
    }).join('');
    document.getElementById('stRoster').innerHTML=DB.players.filter(p=>p.team===t).map(p=>{
      const r=AGG()[p.id];const inXi=res.xi.includes(p);
      const fits=[['good',ratingsFor(p).BAT>70],['mid',ratingsFor(p).BAT>55],['bad',false]];
      return `<label class="st-row" ${inXi?'style="border-color:var(--lime)"':''}>
        <input type="checkbox" data-pid="${p.id}" ${inXi?'checked':''} />
        <span class="st-name">${p.name} <span class="st-role">${p.role}</span></span>
        <span class="st-fits">${inXi?'<i class="good"></i>':''}${p.avail===false?'<i class="bad"></i>':''}${(av[p.id]==='no')?'<i class="bad" title="voted unavailable"></i>':''}</span>
        <b style="color:var(--lime);font-family:var(--font-cond)">${ratingsFor(p).OVR}</b>
      </label>`;
    }).join('');
    document.getElementById('stBalance').innerHTML=`
      <div class="sb-row"><span>Bat</span><span class="sb-bar"><i class="${res.totals.bat<55?'warn':''}" style="width:${res.totals.bat}%"></i></span><span>${res.totals.bat}</span></div>
      <div class="sb-row"><span>Bowl</span><span class="sb-bar"><i class="${res.totals.bowl<55?'warn':''}" style="width:${res.totals.bowl}%"></i></span><span>${res.totals.bowl}</span></div>
      <div class="sb-row"><span>Field</span><span class="sb-bar"><i style="width:${res.totals.field}%"></i></span><span>${res.totals.field}</span></div>
      <div class="sb-row"><span>Form (W/3)</span><span class="sb-bar"><i style="width:${res.totals.form}%"></i></span><span>${res.totals.form}%</span></div>`;
    document.getElementById('stVerdict').textContent=res.verdict.join(' ');
    document.getElementById('stNote').innerHTML='<b>How it works:</b> each player is scored with the transparent card formula (BAT/BOWL/FLD/OVR), a role-match bonus for the target format, and a recent-form bonus. The greedy fill guarantees a WK, two openers, two all-rounders, two bowlers and fills the rest by OVR. You can override any pick above — the balance meter updates.';
    /* allow manual override */
    document.querySelectorAll('#stRoster input').forEach(cb=>cb.addEventListener('change',()=>{
      const sel2=[...document.querySelectorAll('#stRoster input:checked')].map(x=>P(x.dataset.pid));
      document.getElementById('stXI').innerHTML=sel2.slice(0,11).map(p=>`<div class="xi-item"><span class="xi-pos">${roleKeyOf(p)}</span><span style="flex:1">${p.name}</span><b style="color:var(--lime);font-family:var(--font-cond)">${ratingsFor(p).OVR}</b></div>`).join('');
      document.getElementById('stVerdict').textContent=sel2.length<11?'Select '+ (11-sel2.length)+' more to complete the XI.':'XI set — override accepted. Balance reflects your picks.';
    }));
  };
  document.getElementById('stTeam').addEventListener('change',draw);
  document.getElementById('stFormat').addEventListener('change',draw);
  document.getElementById('stUse').addEventListener('click',()=>{
    const n=document.querySelectorAll('#stRoster input:checked').length;
    toast(n+' players set as Playing XI for the selected team','✅');
  });
  draw();
}
function roleKeyOf(p){
  if(p.role==='Wicketkeeper')return 'WK';
  if(p.role==='Opener'||p.role==='Striker')return 'OP';
  if(p.role==='Anchor')return 'MM';
  if(p.role==='All-rounder')return 'AR';
  if(p.role==='Bowler'||p.role==='Finisher')return 'BW';
  return 'MM';
}

/* ================================================================
   ACHIEVEMENTS
   ================================================================ */
function renderAchievements(){
  const el=document.getElementById('achBody');
  const sel=`<div class="cmp-selects"><select id="achPlayer">${DB.players.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div>`;
  el.innerHTML=sel+`<div id="achPanel"></div>`;
  const draw=()=>{
    const pid=document.getElementById('achPlayer').value;
    const st=achieveState(pid);
    document.getElementById('achPanel').innerHTML=`
      <div class="ach-grid">${st.list.map(a=>`
        <div class="ach-card ${a.un?'unlocked':'locked'}">
          <div class="ach-ico">${a.un?'★':'?'}</div>
          <h4>${a.name}</h4><p>${a.desc}</p>
          ${a.noData?`<p class="hsub" style="color:var(--gold)">${a.noData}</p>`:''}
        </div>`).join('')}</div>
      <div class="ach-xp"><div class="card-title">XP &amp; Level</div>
        <div class="xp-bar"><i style="width:${Math.min(100,(st.xp%120))}%"></i></div>
        <p class="hsub" style="margin-top:10px">Level ${st.lvl} · ${st.xp} XP · ${st.unlocked}/${st.list.length} achievements unlocked. XP formula: runs×2 + wickets×40 + POMs×60 + achievements×25 — gamification only, never added to cricket stats.</p>
      </div>`;
    if(st.unlocked>0&&!document.body.classList.contains('low-anim'))confetti();
  };
  document.getElementById('achPlayer').addEventListener('change',draw);
  draw();
}

/* ================================================================
   ADMIN
   ------------------------ */
/* Admin-only access. Single admin role — the multi-role picker (super/admin/
   scorer/captain/player/viewer) was removed. This is a clearly-labelled DEMO
   login (stored in localStorage, enforced client-side). The live session check
   (`localStorage cr1ck3tfc.admin==='1'`, done inline in renderAdmin + can())
   means a logged-in admin is NOT re-gated when navigating away from and back
   to #/admin. To use a real backend, swap `loginAdmin` for a Supabase/auth
   call and both checks for the real session. No privileged DB credentials are
   stored or exposed on the frontend. */
/* Admin login. Username + password are client-side only (this is a static demo
   build, not a real auth backend) — the credentials are NOT shown on the login
   card. To wire a real backend, swap loginAdmin() for a Supabase/auth call and
   both checks for the real session. No privileged DB credentials are exposed. */
const ADMIN_USER='admin', ADMIN_PASS='Ritik@8168';
function loginAdmin(user,pass){
  if(user.trim()===ADMIN_USER&&pass===ADMIN_PASS){
    localStorage.setItem('cr1ck3tfc.admin','1');
    sessionStorage.setItem('cr1ck3tfc.adminPass',pass);
    audit('admin','Admin logged in');
    return true;
  }
  return false;
}
function logoutAdmin(){
  localStorage.removeItem('cr1ck3tfc.admin');
  sessionStorage.removeItem('cr1ck3tfc.adminPass');
  audit('admin','Admin logged out');
}
function renderAdmin(){
  const el=document.getElementById('adminBody');
  /* check LIVE (not the module-load `isAdmin` const) so that navigating
     away from #/admin and back keeps the admin signed in. */
  if(localStorage.getItem('cr1ck3tfc.admin')!=='1'){
    el.innerHTML=`<div class="admin-gate">
      <h2>Admin Access</h2>
      <p>Admin-only. Sign in to manage players, stats, imports and the live panel.</p>
      <div class="ap-field"><label>Username</label><input type="text" id="admUser" autocomplete="off" placeholder="Username"></div>
      <div class="ap-field"><label>Password</label><input type="password" id="admPass" autocomplete="off" placeholder="Password"></div>
      <button class="btn btn-lime" id="adminEnter">Sign in</button>
      <div class="admin-hint">This static demo enforces every action client-side and stores the session flag in localStorage. In production this is a secure backend admin session — no privileged database credentials are exposed on the frontend.</div>
      <div class="ap-actions" style="margin-top:16px"><button class="btn btn-ghost btn-sm" id="adminReset">Reset database</button></div>
    </div>`;
    const enter=()=>{
      const u=document.getElementById('admUser').value;
      const pw=document.getElementById('admPass').value;
      if(loginAdmin(u,pw)){renderAdminPanel();}
      else toast('Wrong credentials','🔒');
    };
    document.getElementById('adminEnter').addEventListener('click',enter);
    document.getElementById('admPass').addEventListener('keydown',e=>{if(e.key==='Enter')enter();});
    document.getElementById('adminReset').addEventListener('click',()=>{
      if(confirm('Reset the demo database to its seeded state? This wipes local edits (players, votes, live scores) and restores sample data.')){
        resetDemo();location.hash='#/admin';toast('Demo database reset','🔄');
      }
    });
    return;
  }
  renderAdminPanel();
}
/* live session check (not the load-time const) so post-login navigation works */
function can(action){ return localStorage.getItem('cr1ck3tfc.admin')==='1'; }
/* active admin tab — module-level so save handlers that re-render the panel
   (renderAdminPanel) keep the admin on the SAME tab instead of resetting */
let admCur='scoring';
function renderAdminPanel(){
  const el=document.getElementById('adminBody');
  const tabs=['scoring','players','matches','awards','votes','polls','audit','csv'];
  if(!tabs.includes(admCur))admCur='scoring';
  const cur=admCur;
  el.innerHTML=`
    <div class="admin-panel">
      <div class="ap-card"><div class="ap-row">
        <div class="field"><span class="card-title" style="margin:0">Signed in</span><b style="color:var(--lime)">Admin</b></div>
        <div class="field"><span class="card-title" style="margin:0">Session</span><b>demo (localStorage)</b></div>
        <div class="field" style="flex:0"><span class="card-title" style="margin:0"></span><button class="btn btn-ghost btn-sm" id="admOut">Log out</button></div>
      </div></div>
      <div class="match-tabs" id="admTabs">${tabs.map(t=>`<button class="chip ${t===cur?'active':''}" data-adt="${t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div>
      <div id="admPanel"></div>
    </div>`;
  document.getElementById('admOut').addEventListener('click',()=>{logoutAdmin();renderAdmin();});
  const draw=()=>{
    document.querySelectorAll('[data-adt]').forEach(b=>b.classList.toggle('active',b.dataset.adt===admCur));
    const p=document.getElementById('admPanel');
    if(admCur==='scoring')admScoring(p);
    if(admCur==='players')admPlayers(p);
    if(admCur==='matches')admMatches(p);
    if(admCur==='awards')admAwards(p);
    if(admCur==='votes')admVotes(p);
    if(admCur==='polls')admPolls(p);
    if(admCur==='audit')admAudit(p);
    if(admCur==='csv')admCsv(p);
  };
  document.querySelectorAll('[data-adt]').forEach(b=>b.addEventListener('click',()=>{admCur=b.dataset.adt;draw();}));
  draw();
}
function admScoring(p){
  const m=activeMatch();
  if(!m){
    const ups=schedMatches();
    p.innerHTML=`<div class="ap-card"><h3>Live Scoring</h3>
      <div class="hsub">No match is live right now. Start a scheduled match and record balls here. (No auto-simulation — every ball is scored by an admin.)</div>
      ${ups.length?`<div class="ap-row"><div class="field"><label>Start a scheduled match live</label>
        <select id="lsStart">${ups.map(u=>`<option value="${u.id}">${u.id.toUpperCase()} · ${u.format} · ${fmtDate(u.date)}</option>`).join('')}</select></div>
        <button class="btn btn-lime" id="lsStartBtn">Start match live</button></div>`
      :`<div class="hsub">No scheduled matches remaining.</div>`}
    </div>`;
    const sb=document.getElementById('lsStartBtn');
    if(sb)sb.addEventListener('click',()=>{
      if(!can('score')){toast('Admin sign-in required to start a live match','🔒');return;}
      const u=M(document.getElementById('lsStart').value);
      startLive(u);audit('admin','Started '+u.id+' live');toast(u.id.toUpperCase()+' is now live — record balls','🔴');
      renderAdminPanel();
    });
    return;
  }
  const ci=currentInn(m);
  const s=scoreInfo(m);
  p.innerHTML=`
    <div class="ap-card livescore-panel">
      <h3>Live Scoring — ${m.id.toUpperCase()} ${m.format}</h3>
      <div class="score-meta">
        <div><b style="color:var(--des)">LIVE</b> ${ci.team} ${ci.score}/${ci.wkts} (${ci.overs})</div>
        <div>${s.need!=null?('Need <b>'+s.need+'</b> off <b>'+(s.ballsLeft||'—')+'</b>'):('<b>'+(s.ballsLeft||'—')+'</b> balls left · RR '+(s.crr||'—'))}</div>
        <div>Striker <b>${P(ci.live.striker).name}</b> · Non-striker <b>${P(ci.live.nonStriker).name}</b></div>
        <div>Bowler <b>${P(ci.live.currentBowler).name}</b></div>
      </div>
      <div class="ls-controls">
        <div class="ls-group">
          <h4>Run event</h4>
          <select id="lsRuns">${[0,1,2,3,4,6].map(r=>`<option value="${r}">${r===4?'FOUR':r===6?'SIX':r+' runs'}</option>`).join('')}</select>
          <select id="lsBatsman"><option value="striker">Striker bats</option><option value="nonStriker">Non-striker runs out (ro)</option></select>
          <div class="ls-actions">
            <button class="btn btn-lime btn-sm" data-ev="run">Add runs</button>
            <button class="btn btn-red btn-sm" data-ev="wk">Wicket (bowled)</button>
            <button class="btn btn-red btn-sm" data-ev="ro">Run out</button>
          </div>
        </div>
        <div class="ls-group">
          <h4>Extra / bowler</h4>
          <select id="lsBowSwap"><option value="">Change bowler…</option>${m.innings[0].bl.map(b=>`<option value="${b.id}" ${b.id===ci.live.currentBowler?'selected':''}>${P(b.id).name}</option>`).join('')}</select>
          <div class="ls-actions">
            <button class="btn btn-ghost btn-sm" data-ev="wd">Wide</button>
            <button class="btn btn-ghost btn-sm" data-ev="nb">No-ball</button>
            <button class="btn btn-ghost btn-sm" data-ev="bow">Set bowler</button>
          </div>
        </div>
      </div>
      <div class="ap-actions">
        <button class="btn btn-ghost btn-sm" id="lsUndo">Undo last ball</button>
        <button class="btn btn-ghost btn-sm" id="lsClose">${m.innings.length===1?'Close innings 1 (declare)':'Declare target met'}</button>
        ${m.innings.length===1?'':`<button class="btn btn-lime btn-sm" id="lsMatch">Declare match result</button>`}
      </div>
    </div>`;
  const apply=(kind,meta)=>{
    if(!can('score')){toast('Your role cannot score','🔒');return;}
    const before=JSON.parse(JSON.stringify(ci));
    const res=applyBall(m,kind,meta||{});
    if(res.err){toast(res.err,'!');return;}
    window.__lsUndo=before;
    audit('admin','Scored '+kind+' in '+m.id);
    AGG.dirty=true;
    if(res.fx==='6')fxPop('SIX!','var(--des)');
    if(res.fx==='4')fxPop('FOUR!','var(--lime)');
    if(res.wk)fxPop('WICKET','var(--gold)');
    if(res.done){confetti();toast('Match concluded — '+M(m.id).result,'🏆');renderMatchList();}
    renderAdminPanel();
  };
  p.querySelectorAll('[data-ev]').forEach(b=>b.addEventListener('click',()=>{
    const ev=b.dataset.ev;
    if(ev==='run'){const r=document.getElementById('lsRuns').value;apply(r,{bat:document.getElementById('lsBatsman').value});}
    if(ev==='wk')apply('w',{how:'b',bat:document.getElementById('lsBatsman').value});
    if(ev==='ro')apply('ro',{bat:document.getElementById('lsBatsman').value});
    if(ev==='wd')apply('wd');
    if(ev==='nb')apply('nb');
    if(ev==='bow'){
      const id=document.getElementById('lsBowSwap').value;
      if(!id){toast('Pick a bowler first','ℹ');return;}
      ci.live.currentBowler=id;saveDB();AGG.dirty=true;audit('admin','Changed bowler to '+id+' in '+m.id);renderAdminPanel();
    }
  }));
  document.getElementById('lsUndo').addEventListener('click',()=>{
    if(window.__lsUndo){
      const m2=M(m.id);
      const ci2=currentInn(m2);
      if(m2.innings.length===2&&m2.innings[0].done&&ci2===m2.innings[1]){
        // the ball we are undoing auto-started innings 2 — pull it back
        m2.innings.pop();
        const ci1=m2.innings[0];
        Object.assign(ci1,window.__lsUndo);
        m2.status='live';delete m2.result;
      }else{
        Object.assign(ci2,window.__lsUndo);
      }
      delete window.__lsUndo;
      saveDB();AGG.dirty=true;toast('Last ball undone','↩');renderAdminPanel();
    }else toast('Nothing to undo yet','ℹ');
  });
  document.getElementById('lsClose').addEventListener('click',()=>{
    if(m.innings.length===1){
      startSecondInnings(m);audit('admin','Closed innings 1 of '+m.id);AGG.dirty=true;renderAdminPanel();
    }else{
      finishMatch(m);audit('admin','Declared result for '+m.id);AGG.dirty=true;toast('Result: '+m.result,'🏁');renderAdminPanel();
    }
  });
  const lm=document.getElementById('lsMatch');
  if(lm)lm.addEventListener('click',()=>{finishMatch(m);audit('admin','Declared result for '+m.id);AGG.dirty=true;toast('Result: '+m.result,'🏁');renderAdminPanel();});
}
function admPlayers(p){
  if(!can('players')){p.innerHTML=`<div class="ap-card"><h3>Player Management</h3><div class="hsub">Only Super Admin / Admin can edit players.</div></div>`;return;}
  p.innerHTML=`
    <div class="ap-card">
      <h3>Add / Edit Player</h3>
      <div class="ap-row">
        <div class="field"><label>Name</label><input id="npName" placeholder="Full name"></div>
        <div class="field"><label>Jersey #</label><input id="npNum" type="number" value="99"></div>
        <div class="field"><label>Team</label><select id="npTeam"><option value="DOM">Dominator</option><option value="DES">Destroyer</option><option value="CLB">Club (imported)</option></select></div>
        <div class="field"><label>Role</label><select id="npRole">${['Opener','Striker','Anchor','Batter','All-rounder','Wicketkeeper','Bowler','Finisher','T10'].map(r=>`<option>${r}</option>`).join('')}</select></div>
        <div class="field"><label>Bat</label><select id="npBat"><option>RHB</option><option>LHB</option></select></div>
        <div class="field"><label>Bowl</label><input id="npBowl" placeholder="e.g. Right-arm Fast (optional)"></div>
      </div>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="npSave">Add player</button><span class="hsub">New players start with no match stats — nothing is invented.</span></div>
    </div>
    <div class="ap-card">
      <h3>Full-access player editor (${DB.players.length})</h3>
      <div class="hsub" style="margin-bottom:8px">Edit <b>any</b> player's profile and stats — seeded players included. Stats you save override the computed S3 sample and show a ⚙ tag in the Players → Statistics table. Leave a field blank to keep the computed value; “Clear overrides” puts a player back to the sample.</div>
      <div class="ap-actions" style="margin-bottom:10px"><label>Player <select id="edP"></select></label>
        <button class="btn btn-ghost btn-sm" id="edPClear">Clear stats overrides</button></div>
      <div id="edPBody"></div>
    </div>`;
  document.getElementById('npSave').addEventListener('click',()=>{
    const name=document.getElementById('npName').value.trim();if(!name){toast('Name required','!');return;}
    addPlayer({name,num:+document.getElementById('npNum').value,team:document.getElementById('npTeam').value,role:document.getElementById('npRole').value,bat:document.getElementById('npBat').value,bowl:document.getElementById('npBowl').value});
    audit('admin','Added player '+name);toast(name+' added — pick them in the editor above to set stats','✅');renderAdminPanel();
  });
  /* --- full-access editor (profile + stats, every player incl. seeded) --- */
  const sel=document.getElementById('edP');
  sel.innerHTML=DB.players.map(x=>`<option value="${x.id}">${x.name} (${x.team})${P(x.id)?.isNew?' · new':''}</option>`).join('');
  const drawEditor=()=>{
    const pid=sel.value; if(!P(pid))return;
    const x=P(pid); const pf=prefillStats(pid).effective;
    const B=pf.batting||{},Bw=pf.bowling||{},F=pf.fielding||{};
    const in_=v=>v==null||Array.isArray(v)?(Array.isArray(v)?'':v):v;
    const bw=Array.isArray(Bw.best)?Bw.best:['',''];
    document.getElementById('edPBody').innerHTML=`
      <details open><summary style="cursor:pointer;font-weight:600">Profile — ${x.name}</summary>
        <div class="ap-row">
          <div class="field"><label>Name</label><input id="pfName" value="${x.name.replace(/"/g,'&quot;')}"></div>
          <div class="field"><label>Jersey #</label><input id="pfNum" type="number" value="${x.num==null?'':x.num}" ${x.importedT10?'placeholder="Not recorded"':''}></div>
          <div class="field"><label>Team</label><select id="pfTeam"><option value="DOM" ${x.team==='DOM'?'selected':''}>Dominator</option><option value="DES" ${x.team==='DES'?'selected':''}>Destroyer</option><option value="CLB" ${x.team==='CLB'?'selected':''}>Club (imported)</option></select></div>
          <div class="field"><label>Role</label><select id="pfRole">${['Opener','Striker','Anchor','Batter','All-rounder','Wicketkeeper','Bowler','Finisher'].map(r=>`<option ${x.role===r?'selected':''}>${r}</option>`).join('')}</select></div>
          <div class="field"><label>Bat</label><select id="pfBat"><option value="(not recorded)" ${x.bat==null?'selected':''}>Not recorded</option><option ${x.bat==='RHB'?'selected':''}>RHB</option><option ${x.bat==='LHB'?'selected':''}>LHB</option></select></div>
          <div class="field"><label>Bowl</label><input id="pfBowl" value="${(x.bowl||'').replace(/"/g,'&quot;')}"></div>
        </div>
        <div class="field" style="margin-bottom:10px"><label>Bio / description</label><input id="pfBio" value="${(x.bio||'').replace(/"/g,'&quot;')}"></div>
        <div class="field" style="margin-bottom:10px"><label>Photo path (optional — real portrait photo in /photos; blank → silhouette/initials face)</label><input id="pfPhoto" value="${x.photo||''}" placeholder="photos/player-name.jpg"></div>
        <div class="ap-row">
          <div class="field"><label>Available</label><select id="pfAvail"><option value="1" ${x.avail!==false?'selected':''}>Available</option><option value="0" ${x.avail===false?'selected':''}>Unavailable</option></select></div>
        </div>
        <div class="ap-actions"><button class="btn btn-lime btn-sm" id="pfSave">Save profile</button></div>
      </details>
      <details ${x.importedT10?'open':''} style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Special points — ${((x.special||[]).length)} recorded</summary>
        <div class="hsub" style="margin:6px 0">One per line. Shows on the player's public stats page. Leave empty until the club supplies them — never invented.</div>
        <div class="field"><textarea id="spSpecial" rows="4" placeholder="e.g. Player of the Tournament 2025&#10;Fastest fifty in the T10 league">${(x.special||[]).join('\n')}</textarea></div>
        <div class="ap-actions"><button class="btn btn-lime btn-sm" id="spSpecialSave">Save special points</button></div>
      </details>
      <details open style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Stats — overrides the S3 computed sample</summary>
        <div class="hsub" style="margin:6px 0"><b>Batting</b></div>
        <div class="ap-row">
          <div class="field"><label>Inns</label><input id="sBInns" value="${in_(B.innings)}"></div>
          <div class="field"><label>Runs</label><input id="sBRuns" value="${in_(B.runs)}"></div>
          <div class="field"><label>Balls (BF)</label><input id="sBBalls" value="${in_(B.balls)}"></div>
          <div class="field"><label>SR</label><input id="sBSR" value="${in_(B.sr)}"></div>
          <div class="field"><label>Avg</label><input id="sBAvg" value="${in_(B.avg)}"></div>
          <div class="field"><label>Highest</label><input id="sBHi" value="${in_(B.highest)}"></div>
          <div class="field"><label>4s</label><input id="sBFours" value="${in_(B.fours)}"></div>
          <div class="field"><label>6s</label><input id="sBSixes" value="${in_(B.sixes)}"></div>
        </div>
        <div class="hsub" style="margin:8px 0"><b>Bowling</b></div>
        <div class="ap-row">
          <div class="field"><label>Inns</label><input id="sWInns" value="${in_(Bw.innings)}"></div>
          <div class="field"><label>Ovrs</label><input id="sWOvrs" value="${in_(Bw.overs)}" placeholder="14.2"></div>
          <div class="field"><label>Runs</label><input id="sWRuns" value="${in_(Bw.runs)}"></div>
          <div class="field"><label>Wkts</label><input id="sWWkts" value="${in_(Bw.wickets)}"></div>
          <div class="field"><label>Econ</label><input id="sWEcon" value="${in_(Bw.econ)}"></div>
          <div class="field"><label>B.Avg</label><input id="sWAvg" value="${in_(Bw.bavg)}"></div>
          <div class="field"><label>B.SR</label><input id="sWSR" value="${in_(Bw.bsr)}"></div>
          <div class="field"><label>Maidens</label><input id="sWMd" value="${in_(Bw.maidens)}"></div>
        </div>
        <div class="hsub" style="margin:8px 0"><b>Fielding · Other</b></div>
        <div class="ap-row">
          <div class="field"><label>Dots</label><input id="sWDots" value="${in_(Bw.dots)}"></div>
          <div class="field"><label>Best</label><input id="sWBest" value="${bw[0]||''}/${bw[1]||''}" placeholder="4/12"></div>
          <div class="field"><label>Catches</label><input id="sFCa" value="${in_(F.catches)}"></div>
          <div class="field"><label>Run-outs</label><input id="sFRo" value="${in_(F.runouts)}"></div>
          <div class="field"><label>Stumpings</label><input id="sFSt" value="${in_(F.stumpings)}"></div>
          <div class="field"><label>POMs</label><input id="sPoms" value="${in_(pf.poms)}"></div>
        </div>
        <div class="ap-actions"><button class="btn btn-lime btn-sm" id="sSave">Save stats</button>
          <span class="hsub">Ranks (SR/Avg/Econ/B.SR) are used as typed; blank = recompute from the raw figures.</span></div>
      </details>`;
    document.getElementById('pfSave').addEventListener('click',()=>{
      const nm=document.getElementById('pfName').value.trim()||x.name;
      const numRaw=document.getElementById('pfNum').value;
      const num=numRaw===''?null:+numRaw;
      const batVal=document.getElementById('pfBat').value;
      const bat=batVal==='(not recorded)'?null:batVal;
      const sp=document.getElementById('spSpecial')?document.getElementById('spSpecial').value.trim():null;
      updatePlayer(pid,{name:nm,num,team:document.getElementById('pfTeam').value,role:document.getElementById('pfRole').value,bat,bowl:document.getElementById('pfBowl').value.trim()||null,bio:document.getElementById('pfBio').value.trim(),avail:document.getElementById('pfAvail').value==='1',photo:document.getElementById('pfPhoto').value.trim()||null});
      if(sp!==null){ P(pid).special=sp?sp.split('\n').map(s=>s.trim()).filter(Boolean):[]; saveDB(); }
      audit('admin','Edited profile of '+nm);toast(nm+' profile updated','✅');renderAdminPanel();
    });
    document.getElementById('spSpecialSave').addEventListener('click',()=>{
      const sp=document.getElementById('spSpecial').value.trim();
      P(pid).special=sp?sp.split('\n').map(s=>s.trim()).filter(Boolean):[];
      saveDB();
      audit('admin','Edited special points for '+P(pid).name);
      toast(P(pid).name+' special points saved','✅');renderAdminPanel();
    });
    document.getElementById('sSave').addEventListener('click',()=>{
      const g=id=>document.getElementById(id).value.trim();
      const bestRaw=g('sWBest');
      let best=null;
      if(bestRaw){const m=bestRaw.match(/^(\d+)\s*\/\s*(\d+)?$/);if(m)best={w:m[1],r:m[2]||''};}
      setStatOverride(pid,{
        batting:{innings:g('sBInns'),runs:g('sBRuns'),balls:g('sBBalls'),sr:g('sBSR'),avg:g('sBAvg'),highest:g('sBHi'),fours:g('sBFours'),sixes:g('sBSixes')},
        bowling:{innings:g('sWInns'),overs:g('sWOvrs'),runs:g('sWRuns'),wickets:g('sWWkts'),econ:g('sWEcon'),bavg:g('sWAvg'),bsr:g('sWSR'),maidens:g('sWMd'),dots:g('sWDots'),best},
        fielding:{catches:g('sFCa'),runouts:g('sFRo'),stumpings:g('sFSt')},
        poms:g('sPoms')
      });
      audit('admin','Edited stats for '+P(pid).name);
      toast(P(pid).name+' stats saved — now reflected in boards & the Statistics table','✅');
      renderAdminPanel();
    });
  };
  document.getElementById('edPClear').addEventListener('click',()=>{
    clearStatOverride(sel.value);audit('admin','Cleared stats overrides for '+P(sel.value).name);toast('Overrides cleared (back to computed S3)','🧹');renderAdminPanel();
  });
  sel.addEventListener('change',drawEditor);
  drawEditor();
}
function admMatches(p){
  p.innerHTML=`
    <div class="ap-card"><h3>Matches</h3>
      <div class="ap-table"><tr><th>Match</th><th>Format</th><th>Teams</th><th>Status</th><th>Home</th><th>Result</th></tr>
      ${DB.matches.map(m=>`<tr><td class="n">${m.id.toUpperCase()}</td><td>${m.format}</td><td>${m.teams.join(' vs ')}</td>
        <td><span class="mc-status ${m.status}">${m.status}</span></td>
        <td>${m.status==='sched'?`<label class="adm-cfm"><input type="checkbox" data-cfm="${m.id}" ${m.confirmed?'checked':''}> Confirmed</label>`:''}</td>
        <td style="max-width:150px">${m.result||m.meta||'—'}</td></tr>`).join('')}</div>
      <p class="hsub" style="margin-top:8px">Sample fixtures (S3 dev data) never reach the homepage. A scheduled match appears on the public home only when it is marked <b>Confirmed</b> with a real future date.</p></div>
    <div class="ap-card"><h3>Create a real fixture</h3>
      <div class="hsub" style="margin-bottom:10px">Creates a new confirmed match (not sample data) that shows on the homepage immediately. The development sample matches stay isolated in the Match Centre.</div>
      <div class="ap-row">
        <div class="field"><label>Team A</label><input id="nmA" placeholder="e.g. DOM"></div>
        <div class="field"><label>Team B</label><input id="nmB" placeholder="e.g. DES"></div>
        <div class="field"><label>Format</label><select id="nmF"><option>T20</option><option>T10</option><option>12-over</option></select></div>
        <div class="field"><label>Date &amp; time</label><input type="datetime-local" id="nmD"></div>
        <div class="field" style="grid-column:1/-1"><label>Venue</label><input id="nmV" placeholder="e.g. CR1CK3T Ground A"></div>
      </div>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="nmSave">Create confirmed fixture</button></div>
    </div>
    <div class="ap-card"><h3>Schedule / edit a scheduled match</h3>
      <div class="ap-row">
        <div class="field"><label>Match</label><select id="edM">${schedMatches().map(m=>`<option value="${m.id}">${m.id.toUpperCase()} · ${fmtDate(m.date)}</option>`).join('')}</select></div>
        <div class="field"><label>Date</label><input type="datetime-local" id="edDate"></div>
        <div class="field" style="grid-column:1/-1"><label>Venue</label><input id="edVenue"></div>
      </div>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="edSave">Save schedule</button><button class="btn btn-ghost btn-sm" id="edLive">Mark match live</button></div>
    </div>
    <div class="ap-card"><h3>Correct a scorecard (S3 sample)</h3>
      <div class="ap-row">
        <div class="field"><label>Match</label><select id="coM">${doneMatches().map(m=>`<option value="${m.id}">${m.id.toUpperCase()}</option>`).join('')}</select></div>
        <div class="field"><label>Innings</label><select id="coI"><option value="0">Innings 1</option><option value="1">Innings 2</option></select></div>
        <div class="field"><label>Set score</label><input type="number" id="coScore" placeholder="e.g. 140"></div>
        <div class="field"><label>Set wickets</label><input type="number" id="coWkts" placeholder="e.g. 4"></div>
      </div>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="coSave">Apply correction</button><span class="hsub">Corrects the top-line score; ball-by-ball detail is not auto-reconciled.</span></div>
    </div>`;
  const setDates=()=>{const m=M(document.getElementById('edM').value);const d=new Date(m.date);document.getElementById('edDate').value=d.toISOString().slice(0,16);document.getElementById('edVenue').value=m.venue;};
  document.getElementById('edM').addEventListener('change',setDates);setDates();
  document.getElementById('edSave').addEventListener('click',()=>{
    const m=M(document.getElementById('edM').value);
    const dv=document.getElementById('edDate').value;if(dv)m.date=new Date(dv).getTime();
    const vv=document.getElementById('edVenue').value.trim();if(vv)m.venue=vv;
    saveDB();audit('admin','Edited schedule for '+m.id);toast('Schedule updated','✅');
  });
  document.getElementById('edLive').addEventListener('click',()=>{
    const m=M(document.getElementById('edM').value);
    if(m.status==='done'){toast('Match already complete','!');return;}
    startLive(m);audit('admin','Marked '+m.id+' live');toast(m.id+' is now live — open Live Scoring to record balls','🔴');
  });
  document.getElementById('coSave').addEventListener('click',()=>{
    const m=M(document.getElementById('coM').value);
    const ii=+document.getElementById('coI').value;
    const sc=document.getElementById('coScore').value,wk=document.getElementById('coWkts').value;
    if(sc)m.innings[ii].score=+sc;if(wk)m.innings[ii].wkts=+wk;
    saveDB();AGG.dirty=true;audit('admin','Corrected '+m.id+' innings '+(ii+1));toast('Scorecard corrected','✅');
  });
  /* Confirm / unconfirm a scheduled match for the public homepage */
  p.querySelectorAll('input[data-cfm]').forEach(cb=>cb.addEventListener('change',()=>{
    const m=M(cb.dataset.cfm);
    m.confirmed=cb.checked;
    saveDB();audit('admin',(cb.checked?'Confirmed':'Unconfirmed')+' fixture '+m.id);
    toast(cb.checked?'Fixture confirmed — now visible on the homepage':'Fixture hidden from the homepage','📅');
  }));
  /* Create a real confirmed fixture (never sample data) */
  document.getElementById('nmSave').addEventListener('click',()=>{
    const A=document.getElementById('nmA').value.trim().toUpperCase();
    const B=document.getElementById('nmB').value.trim().toUpperCase();
    const F=document.getElementById('nmF').value;
    const dv=document.getElementById('nmD').value;
    const V=document.getElementById('nmV').value.trim();
    if(!A||!B){toast('Enter both teams','!');return;}
    if(!dv){toast('Pick a date & time','!');return;}
    const ts=new Date(dv).getTime();
    if(!(ts>Date.now())){toast('Fixture date must be in the future','!');return;}
    const id='m'+(DB.matches.length+1)+'_r'+Date.now().toString(36);
    DB.matches.push({id,format:F,season:'real',venue:V||'CR1CK3T Ground',date:ts,
      status:'sched',teams:[A,B],toss:null,meta:'Real fixture created in admin',result:'',poms:null,confirmed:true,sample:false});
    saveDB();AGG.dirty=true;audit('admin','Created confirmed fixture '+A+' vs '+B+' ('+F+')');
    toast('Confirmed fixture created — visible on the homepage','📅');
    renderAdminPanel();
  });
}
/* Admin → Awards: manage the Annual Cricket Awards 2026 status machine.
   The homepage Awards section auto-updates from this state. Privacy rule:
   nominees are hidden on the homepage until status >= 'nominations' and
   results until status = 'winners' — the admin advances the machine. */
function admAwards(p){
  const a=awards2026();
  const statusOpts=AWARD_STATUSES.map(s=>`<option value="${s}" ${a.status===s?'selected':''}>${AWARD_STATUS_LABEL[s]}</option>`).join('');
  p.innerHTML=`
    <div class="ap-card"><h3>Annual Cricket Awards ${a.year}</h3>
      <div class="hsub" style="margin-bottom:10px">The homepage ceremony section is driven entirely by this state. Move the status machine forward to publish nominees / open voting / announce winners. Nothing here is auto-filled — enter only what the club has actually decided.</div>
      <div class="ap-row">
        <div class="field" style="flex:2"><label>Ceremony title</label><input id="awTitle" value="${String(a.ceremony).replace(/"/g,'&quot;')}"></div>
        <div class="field"><label>Status</label><select id="awStatus">${statusOpts}</select></div>
        <div class="field"><label>Ceremony / voting date note (optional)</label><input id="awDate" value="${String(a.dateNote).replace(/"/g,'&quot;')}" placeholder="e.g. Ceremony on 28 December"></div>
        <div class="field"><label>Voting note (shown while voting is live)</label><input id="awVoteNote" value="${String(a.votingNote).replace(/"/g,'&quot;')}" placeholder="e.g. Voting closes Friday 6pm"></div>
      </div>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="awSave">Save award settings</button></div>
    </div>
    <div class="ap-card"><h3>Nominees per category (private until published)</h3>
      <div class="hsub" style="margin-bottom:10px">Comma-separated player names. Visible on the homepage only from “Nominations Announced” onward.</div>
      ${a.categories.map(c=>`
        <div class="field" style="margin-bottom:10px">
          <label>${c.name}</label>
          <input id="awNom_${c.id}" value="${(a.nominees[c.id]||[]).join(', ')}" placeholder="e.g. Harsh Thakur, Ishant, Prince">
        </div>`).join('')}
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="awNomSave">Save nominees</button></div>
    </div>
    <div class="ap-card"><h3>Winners per category (private until announced)</h3>
      <div class="hsub" style="margin-bottom:10px">One name per category — shown only when status is “Winners Announced”.</div>
      ${a.categories.map(c=>`
        <div class="field" style="margin-bottom:10px">
          <label>${c.name}</label>
          <input id="awWin_${c.id}" value="${a.results[c.id]||''}" placeholder="Winner name">
        </div>`).join('')}
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="awWinSave">Save winners</button></div>
    </div>
    <div class="ap-card"><h3>Demo voting tallies</h3>
      <div class="hsub" style="margin-bottom:8px">Local, unverified counts (this build has no backend). Real deployments must enforce vote eligibility and duplicate-vote prevention server-side. The demo homepage labels all of this as demo voting.</div>
      <div class="ap-table">
        <tr><th>Category</th><th>Tallies (votes)</th><th></th></tr>
        ${a.categories.map(c=>{
          const v=a.votes[c.id]||{};
          const txt=Object.keys(v).length?Object.entries(v).map(([n,cnt])=>n+' ('+cnt+')').join(' · '):'no votes yet';
          return `<tr><td>${c.name}</td><td>${txt}</td><td><button class="btn btn-ghost btn-sm" data-voteclr="${c.id}">Clear</button></td></tr>`;
        }).join('')}
      </div>
    </div>`;
  p.querySelectorAll('[data-voteclr]').forEach(b=>b.addEventListener('click',()=>{
    delete a.votes[b.dataset.voteclr]; a._myVotes=a._myVotes.filter(v=>v.split('::')[0]!==b.dataset.voteclr);
    saveDB();audit('admin','Cleared demo votes for award category');renderAdminPanel();
  }));
  document.getElementById('awSave').addEventListener('click',()=>{
    a.ceremony=document.getElementById('awTitle').value.trim()||a.ceremony;
    a.status=document.getElementById('awStatus').value;
    a.dateNote=document.getElementById('awDate').value.trim();
    a.votingNote=document.getElementById('awVoteNote').value.trim();
    saveDB();audit('admin','Set Annual Cricket Awards status → '+AWARD_STATUS_LABEL[a.status]);
    toast('Awards settings saved — homepage section updated','✅');
    renderAdminPanel();
  });
  document.getElementById('awNomSave').addEventListener('click',()=>{
    a.categories.forEach(c=>{
      const v=document.getElementById('awNom_'+c.id).value;
      a.nominees[c.id]=v?v.split(',').map(s=>s.trim()).filter(Boolean):[];
    });
    saveDB();audit('admin','Updated award nominees');
    toast('Nominees saved (private until published)','✅');renderAdminPanel();
  });
  document.getElementById('awWinSave').addEventListener('click',()=>{
    a.categories.forEach(c=>{
      const v=document.getElementById('awWin_'+c.id).value.trim();
      if(v)a.results[c.id]=v; else delete a.results[c.id];
    });
    saveDB();audit('admin','Updated award winners');
    toast('Winners saved (shown only at “Winners Announced”)','✅');renderAdminPanel();
  });
}
function admPolls(p){
  p.innerHTML=`<div class="ap-card"><h3>Polls &amp; Announcements</h3>
    <div class="ap-row">
      <div class="field" style="flex:2"><label>New announcement</label><input id="anTitle" placeholder="Headline"></div>
      <div class="field" style="flex:3"><label>Text</label><input id="anText" placeholder="Details"></div>
    </div>
    <div class="ap-actions"><button class="btn btn-lime btn-sm" id="anAdd">Post announcement</button></div>
    <div id="anList" style="margin-top:16px"></div>
  </div>`;
  const drawList=()=>{document.getElementById('anList').innerHTML=DB.announcements.map((a,i)=>`<div class="announce-item"><div class="ai-ico">${a.ico||'A'}</div><div style="flex:1"><h4>${a.title}</h4><p>${a.text}</p></div><button class="btn btn-ghost btn-sm" data-del="${i}">✕</button></div>`).join('');
    document.querySelectorAll('#anList [data-del]').forEach(b=>b.addEventListener('click',()=>{DB.announcements.splice(+b.dataset.del,1);saveDB();audit('admin','Deleted announcement');drawList();}));};
  drawList();
  document.getElementById('anAdd').addEventListener('click',()=>{
    const t=document.getElementById('anTitle').value.trim();if(!t){toast('Headline required','!');return;}
    DB.announcements.unshift({ico:'A',title:t,text:document.getElementById('anText').value.trim()||'',t:Date.now()});
    saveDB();audit('admin','Posted announcement '+t);toast('Announcement posted','✅');drawList();
  });
}
function admAudit(p){
  p.innerHTML=`<div class="ap-card"><h3>Administrative Activity Log</h3>
    <div class="audit-log">${DB.audit.slice().reverse().slice(0,60).map(a=>`<div class="audit-line"><b>${new Date(a.ts).toLocaleTimeString('en-GB')}</b><span>${a.who} — ${a.act}</span></div>`).join('')}</div></div>`;
}
function admCsv(p){
  const scount=stumpsCount();
  p.innerHTML=`
    <div class="ap-card"><h3>Import Stumps season stats (CSV)</h3>
      <p class="hsub" style="margin-bottom:8px">Two ways in: <b>(A) Auto</b> — Stumps has an official read-only API. Run <code>node tools/stumps_fetch.mjs</code> on this machine (fill <code>tools/stumps.config.json</code> with your free API key + club ID; get the key by emailing <b>support@stumpsapp.com</b> from your registered Stumps email with your profile + club ID) — it writes <code>tools/stumps_season.csv</code>, paste it below. <b>(B) Manual</b> — copy the numbers out of the Stumps app (team/player stat screen or its report export) and paste here. Either way it lands on <b>Leaderboards → Season: Stumps (imported)</b>, kept strictly separate from the S3 computed sample. <b>${scount}</b> player${scount===1?'':'s'} currently imported.</p>
      <p class="hsub" style="margin-bottom:10px">Columns: <code>name,team,season,runs,innings,sr,avg,highest,fours,sixes,wickets,overs,econ,bavg,bsr,maidens,catches,runouts,stumpings,matches</code> — a header row starting with <code>name</code> is <b>required</b> (use Download template); it maps each column so a short paste can't land in the wrong place. Leave columns you don't have out of the header. A re-import replaces any same-named player (no duplicates).</p>
      <textarea id="csvIn" rows="6" placeholder="${stumpsTemplate().split('\n').slice(0,1).join(',')}&#10;Kunal,DOM,342,16,148.2,21.4,66,7,3,0,0,0,0,0,16&#10;Jai,DES,58,4,82.0,13.0,22,42,22,16.4,3.9,1,3,14&#10;Ravi,DOM,44,2,90.0,22.0,44,4&#10;Aarav,DES,60,6,100.0,10.0,30,5,0,0,0,0,0,6"></textarea>
      <div class="ap-actions">
        <button class="btn btn-lime btn-sm" id="csvImp">Import Stumps stats</button>
        <button class="btn btn-ghost btn-sm" id="csvTpl">Download template</button>
        <button class="btn btn-ghost btn-sm" id="csvClear">Clear Stumps import</button>
      </div>
    </div>
    <div class="ap-card"><h3>Import historical economy (CSV)</h3>
      <p class="hsub" style="margin-bottom:10px">Format: <code>name,economy,matches</code> — one player per line. These land in the Historical board (S1–S2 era), clearly tagged as imported.</p>
      <textarea id="csvIn2" rows="4" placeholder="Kunal,8.1,10&#10;Jai,9.0,12"></textarea>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="csvImp2">Import historical economy</button></div>
    </div>
    <div class="ap-card"><h3>Export season stats (CSV)</h3>
      <div class="ap-actions"><button class="btn btn-lime btn-sm" id="csvExp">Download full S3 sample CSV</button></div>
    </div>`;
  document.getElementById('csvImp').addEventListener('click',()=>{
    const res=importStumpsCSV(document.getElementById('csvIn').value);
    audit('admin',res.err?('Stumps import failed: '+res.err):('Imported '+res.added+' Stumps stat rows ('+res.skipped+' skipped)'));
    if(res.err){toast(res.err,'⚠');return;}
    toast(res.added+' players imported to Stumps board','✅');
    location.hash='#/leaders';setTimeout(()=>{boardCat='batting';boardBoard='runs';document.getElementById('bfSeason').value='stumps';renderLeaders();},50);
  });
  document.getElementById('csvTpl').addEventListener('click',()=>{
    const blob=new Blob([stumpsTemplate()],{type:'text/csv'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cr1ck3tfc-stumps-template.csv';a.click();
    toast('Template downloaded','📄');
  });
  document.getElementById('csvClear').addEventListener('click',()=>{
    if(!scount){toast('Nothing to clear','ℹ');return;}
    clearStumps();audit('admin','Cleared Stumps import');toast('Stumps import cleared','🗑');renderAdminPanel();
  });
  document.getElementById('csvImp2').addEventListener('click',()=>{
    const n=importEconomyCSV(document.getElementById('csvIn2').value);
    audit('admin','Imported '+n+' historical economy rows');toast(n+' rows imported to the historical board','✅');location.hash='#/leaders';setTimeout(()=>{boardCat='bowling';boardBoard='econ';document.getElementById('bfSeason').value='hist';renderLeaders();},50);
  });
  document.getElementById('csvExp').addEventListener('click',()=>{const n=exportStatsCSV();toast(n+' players exported','📄');audit('admin','Exported '+n+' players');});
}

/* ================================================================
   AWARDS VOTING 2026
   Two picks in every category and one submitted ballot per
   device/browser. Ballots are sent to /api/vote and stored in Supabase;
   aggregated results are available only through Admin → Votes.
   If the backend is temporarily unreachable, the ballot stays locked
   on this device as pending and auto-syncs on a later visit.
   ================================================================ */
const VOTE_STORAGE_KEY='cr1ck3tfc.awardsVote2026.v1';
const VOTE_DEVICE_KEY='cr1ck3tfc.awardsVoteDevice.v1';
const VOTE_CATEGORIES=[
  {id:'batter',short:'Batter',kicker:'Best Batter of the Year 2026',title:'Best Batter',desc:'The year’s most destructive and dependable run-makers. Pick your top two.',icon:'⚡',acc:'#ffc93c',acc2:'#ff7a18',names:['Ajay','Pushkar','Sahil','Ishant','Ankur','Harsh Thakur','Mayank','Prince','Chintu','Pulkit','Sanju','Paras Kumar']},
  {id:'bowler',short:'Bowler',kicker:'Best Bowler of the Year 2026',title:'Best Bowler',desc:'Wicket-takers, pressure builders and game-changers with the ball.',icon:'◎',acc:'#a78bfa',acc2:'#4da3ff',names:['Pushkar','Ishant','Sahil','Ankur','Aryan','Harsh Thakur','Mayank','Prince','Sanju','Rahul Sukha','Nitish','Pulkit']},
  {id:'fielder',short:'Fielder',kicker:'Best Fielder of the Year 2026',title:'Best Fielder',desc:'Every club player is in the race — safest hands, sharpest stops and biggest saves.',icon:'✦',acc:'#2dd4bf',acc2:'#22c55e',names:null},
  {id:'emerging',short:'Emerging',kicker:'Emerging Player of the Year 2026',title:'Emerging Player',desc:'The breakout names who announced themselves this year.',icon:'↗',acc:'#f472b6',acc2:'#fb923c',names:['Pulkit','Sanju','Chintu','Ajay','Ritik']},
  {id:'allrounder',short:'All-Rounder',kicker:'Best All-Rounder of the Year 2026',title:'Best All-Rounder',desc:'Bat, ball and big-match impact — the complete cricketers.',icon:'⬢',acc:'#c8ff1e',acc2:'#14b8a6',names:['Ankur','Harsh Thakur','Chintu','Ishant','Pushkar','Mayank','Sahil','Sanju','Pulkit']},
  {id:'hardest',short:'Hardest to Hit',kicker:'Hardest Bowler to Hit for Six',title:'Hardest to Launch',desc:'Which bowler makes batters think twice before going for six?',icon:'⬣',acc:'#ff5a5e',acc2:'#f97316',names:['Pulkit','Nitish','Mayank','Prince','Sanju']},
  {id:'trusted',short:'Trusted Player',kicker:'Most Trusted Player',title:'Trusted Player',desc:'If he is in the team, confidence rises — the whole side feels it has the upper hand.',icon:'♛',acc:'#38bdf8',acc2:'#818cf8',names:['Paras Kumar','Ishant','Prince','Harsh Thakur','Chintu','Mayank','Sanju','Pulkit','Ankur','Aryan','Nitish','Pushkar']}
];
function voteClubPlayers(){
  const club=(DB.players||[]).filter(p=>p.importedT10);
  return club.length?club:CLUB_PLAYERS;
}
function votePlayer(name){
  return voteClubPlayers().find(p=>p.name===name)||CLUB_PLAYERS.find(p=>p.name===name)||{id:'',name,photo:null,t10:{},bowlT10:null};
}
function voteNames(cat){
  return cat.names||voteClubPlayers().map(p=>p.name);
}
function voteLoad(){
  try{
    const raw=JSON.parse(localStorage.getItem(VOTE_STORAGE_KEY)||'null');
    if(raw&&raw.selections)return {selections:raw.selections||{},submitted:!!raw.submitted,serverConfirmed:!!raw.serverConfirmed,submittedAt:raw.submittedAt||null,ballotId:raw.ballotId||null};
  }catch(e){}
  return {selections:{},submitted:false,serverConfirmed:false,submittedAt:null,ballotId:null};
}
function voteSave(state){
  try{localStorage.setItem(VOTE_STORAGE_KEY,JSON.stringify(state));}catch(e){}
}
function voteDeviceId(){
  try{
    let id=localStorage.getItem(VOTE_DEVICE_KEY)||'';
    if(!/^[A-Za-z0-9_-]{16,80}$/.test(id)){
      const bytes=new Uint8Array(16);
      crypto.getRandomValues(bytes);
      id=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
      localStorage.setItem(VOTE_DEVICE_KEY,id);
    }
    return id;
  }catch(e){
    return 'device-'+Math.random().toString(36).slice(2)+Date.now().toString(36);
  }
}
async function voteSubmitToServer(state){
  try{
    const res=await fetch('/api/vote',{
      method:'POST',
      headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({deviceId:voteDeviceId(),selections:state.selections})
    });
    const data=await res.json().catch(()=>null);
    if((res.status===201||res.status===409)&&data&&data.ballot){
      state.selections=data.ballot.selections;
      state.submitted=true;
      state.serverConfirmed=true;
      state.ballotId=data.ballot.ballotId;
      state.submittedAt=data.ballot.submittedAt;
      voteSave(state);
      return {ok:true,changed:true,alreadySubmitted:!!data.alreadySubmitted,ballot:data.ballot};
    }
    return {ok:false,status:res.status,error:(data&&data.error)||'Voting service could not accept your ballot.'};
  }catch(e){
    return {ok:false,error:'Network error — voting service unreachable.'};
  }
}
async function voteSync(state){
  try{
    const res=await fetch('/api/vote?deviceId='+encodeURIComponent(voteDeviceId()),{headers:{Accept:'application/json'}});
    const data=await res.json().catch(()=>null);
    if(!res.ok||!data||!data.ok)return {ok:false,status:res.status,error:(data&&data.error)||'Voting service unavailable.'};
    if(data.ballot){
      const changed=!state.submitted||!state.serverConfirmed||state.ballotId!==data.ballot.ballotId;
      state.selections=data.ballot.selections;
      state.submitted=true;
      state.serverConfirmed=true;
      state.ballotId=data.ballot.ballotId;
      state.submittedAt=data.ballot.submittedAt;
      voteSave(state);
      return {ok:true,changed,ballot:data.ballot};
    }
    if(state.submitted&&!state.serverConfirmed)return voteSubmitToServer(state);
    return {ok:true,changed:false};
  }catch(e){
    return {ok:false,error:'Network error — voting service unreachable.'};
  }
}
function voteCleanSelections(state){
  VOTE_CATEGORIES.forEach(cat=>{
    const valid=new Set(voteNames(cat));
    state.selections[cat.id]=(state.selections[cat.id]||[]).filter(name=>valid.has(name)).slice(0,2);
  });
  return state;
}
function voteSelectedCount(state){
  return VOTE_CATEGORIES.reduce((sum,cat)=>sum+(state.selections[cat.id]||[]).length,0);
}
function voteStat(p,catId){
  const t=p.t10||{},b=p.bowlT10||null;
  const fmt=v=>v==null?'—':Number(v).toLocaleString('en-IN');
  if(catId==='batter')return [`${fmt(t.runs)} runs`,`SR ${t.sr??'—'} · HS ${t.highest??'—'}`];
  if(catId==='bowler')return b?[`${fmt(b.wickets)} wickets`,`Econ ${b.econ} · Best ${b.best}`]:['No bowling record','—'];
  if(catId==='fielder')return [`${fmt(t.matches)} matches`,'Club squad'];
  if(catId==='emerging')return [`${fmt(t.matches)} matches`,`${fmt(t.runs)} runs · SR ${t.sr??'—'}`];
  if(catId==='allrounder')return [`${fmt(t.runs)} runs`,b?`${fmt(b.wickets)} wickets`:'Bowling —'];
  if(catId==='hardest')return b?[`Econ ${b.econ}`,`Best ${b.best} · ${fmt(b.wickets)} wkts`]:['No bowling record','—'];
  return [`Avg ${t.avg??'—'}`,`${fmt(t.runs)} runs · ${fmt(t.notOut)} not outs`];
}
function votePhoto(p){
  const inits=p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
  if(p.photo)return `<span class="vote-photo"><img src="${p.photo}" alt="${p.name}" loading="lazy" draggable="false" onerror="this.remove()"></span>`;
  return `<span class="vote-photo vote-photo-empty"><svg class="vote-sil" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="32" r="14"/><path d="M48 50 C29 50 17 62 17 84 L79 84 C79 62 67 50 48 50 Z"/></svg><span class="vote-initials">${inits}</span></span>`;
}
function voteCard(cat,name,state,index){
  const p=votePlayer(name);
  const selected=(state.selections[cat.id]||[]).includes(name);
  const stat=voteStat(p,cat.id);
  return `<article class="vote-card${selected?' selected':''}" data-vote-card data-cat="${cat.id}" data-name="${name}" style="--d:${index*35}ms">
    <button type="button" class="vote-pick" aria-pressed="${selected}" ${state.submitted?'disabled':''} aria-label="${selected?'Remove':'Select'} ${name} for ${cat.title}">
      <span class="vote-check" aria-hidden="true">✓</span>
      ${votePhoto(p)}
      <span class="vote-name">${name}</span>
      <span class="vote-stat"><b>${stat[0]}</b><small>${stat[1]}</small></span>
      ${p.badge&&p.badge.label?`<span class="vote-badge">${p.badge.label}</span>`:''}
    </button>
  </article>`;
}
function voteResultsHTML(state,results=null){
  if(results){
    return `<div class="vote-result-grid">${VOTE_CATEGORIES.map(cat=>{
      const serverCat=(results.categories||[]).find(c=>c.id===cat.id)||{contenders:[],totalVotes:0};
      const totalVotes=serverCat.totalVotes||0;
      return `<div class="vote-result-cat" style="--vote-acc:${cat.acc};--vote-acc2:${cat.acc2}">
        <div class="vote-result-head"><h3>${cat.title}</h3><span>${totalVotes} votes</span></div>
        ${serverCat.contenders.map(r=>{
          const pct=totalVotes?Math.round(r.count/totalVotes*100):0;
          return `<div class="vote-result-row"><span>${r.name}</span><b>${r.count} vote${r.count===1?'':'s'} · ${pct}%</b><span class="vote-result-bar"><i style="--w:${pct}%"></i></span></div>`;
        }).join('')}
      </div>`;
    }).join('')}</div>`;
  }
  if(!state.submitted){
    return `<div class="vote-results-empty"><span class="vote-live-dot" aria-hidden="true"></span><div><h3>No ballot submitted on this device yet</h3><p>Aggregated results from every device appear here once the voting backend is connected.</p></div></div>`;
  }
  return `<div class="vote-result-grid">${VOTE_CATEGORIES.map(cat=>{
    const names=voteNames(cat);
    const picks=state.selections[cat.id]||[];
    const rows=names.map((name,i)=>({name,i,count:picks.includes(name)?1:0})).sort((a,b)=>b.count-a.count||a.i-b.i);
    const top=rows.filter(r=>r.count>0).slice(0,5);
    return `<div class="vote-result-cat" style="--vote-acc:${cat.acc};--vote-acc2:${cat.acc2}">
      <div class="vote-result-head"><h3>${cat.title}</h3><span>2 votes</span></div>
      ${top.map(r=>`<div class="vote-result-row"><span>${r.name}</span><b>${r.count} vote · 50%</b><span class="vote-result-bar"><i style="--w:50%"></i></span></div>`).join('')}
      <p class="vote-result-note">${names.length-top.length} other contenders · 0 votes on this device</p>
    </div>`;
  }).join('')}</div>`;
}
let admVoteError='';
function admVotes(p){
  const state=voteCleanSelections(voteLoad());
  const pass=sessionStorage.getItem('cr1ck3tfc.adminPass')||'';
  const shell=inner=>`
    <div class='ap-card'>
      <h3>Awards Voting Results</h3>
      <div class='hsub' style='margin-bottom:10px'>Private admin view. Results are not shown on the public voting page.</div>
      <div class='ap-row'>
        <div class='field'><span class='card-title' style='margin:0'>This device</span><b style='color:${state.serverConfirmed?'var(--lime)':'var(--gold)'}'>${state.serverConfirmed?'Counted':(state.submitted?'Pending sync':'Not submitted')}</b></div>
        <div class='field'><span class='card-title' style='margin:0'>Ballot ID</span><b>${state.ballotId||'—'}</b></div>
        <div class='field'><span class='card-title' style='margin:0'>Submitted</span><b>${state.submittedAt?new Date(state.submittedAt).toLocaleString('en-IN'):'—'}</b></div>
      </div>
    </div>${inner}`;
  if(!pass){
    p.innerHTML=shell(`<div class='ap-card' style='margin-top:18px'><h3>Unlock voting results</h3><div class='hsub' style='margin-bottom:10px'>${admVoteError||'Enter the admin password again to load aggregated results from every device.'}</div><div class='ap-row'><div class='field' style='flex:2'><label>Admin password</label><input type='password' id='admVotePass' autocomplete='current-password' placeholder='Password'></div></div><div class='ap-actions'><button class='btn btn-lime btn-sm' id='admVoteUnlock'>Load results</button></div></div>`);
    const unlock=()=>{
      const value=document.getElementById('admVotePass').value;
      if(!value){toast('Enter the admin password','🔒');return;}
      sessionStorage.setItem('cr1ck3tfc.adminPass',value);
      admVoteError='';
      admVotes(p);
    };
    document.getElementById('admVoteUnlock').addEventListener('click',unlock);
    document.getElementById('admVotePass').addEventListener('keydown',e=>{if(e.key==='Enter')unlock();});
    return;
  }
  p.innerHTML=shell(`<section class='vote-results' style='margin-top:18px'><div class='vote-results-head'><div><span class='vote-kicker'>Admin only</span><h2>Live Results</h2></div><span class='vote-live-pill'><span class='vote-live-dot' aria-hidden='true'></span>All devices</span></div><div class='vote-results-empty'><span class='vote-live-dot' aria-hidden='true'></span><div><h3>Loading live results…</h3><p>Fetching the aggregated tally from the voting backend.</p></div></div></section>`);
  (async()=>{
    await voteSync(state);
    let res=null,data=null;
    try{
      res=await fetch('/api/admin-results',{headers:{Accept:'application/json','x-admin-password':pass}});
      data=await res.json().catch(()=>null);
    }catch(e){}
    if(admCur!=='votes'||!document.body.contains(p))return;
    if(res&&res.ok&&data&&data.ok){
      const results=data.results;
      p.innerHTML=shell(`<section class='vote-results' style='margin-top:18px'><div class='vote-results-head'><div><span class='vote-kicker'>Admin only · ${results.totalBallots} ballot${results.totalBallots===1?'':'s'}</span><h2>Live Results</h2></div><span class='vote-live-pill'><span class='vote-live-dot' aria-hidden='true'></span>All devices</span></div>${voteResultsHTML(state,results)}<p class='vote-local-note'>Aggregated from every submitted device. Updated ${new Date(results.updatedAt).toLocaleString('en-IN')}.</p><div class='ap-actions'><button class='btn btn-ghost btn-sm' id='admVoteRefresh'>Refresh results</button></div></section>`);
    }else if(res&&res.status===401){
      sessionStorage.removeItem('cr1ck3tfc.adminPass');
      admVoteError='That password was not accepted by the voting backend. Check ADMIN_PASSWORD in Vercel matches the admin login password.';
      admVotes(p);
      return;
    }else{
      const msg=res&&res.status===503
        ? 'Voting backend is not connected yet. Run the Supabase SQL setup, set the Supabase and ADMIN_PASSWORD environment variables in Vercel, then redeploy.'
        : 'Could not load aggregated results right now.';
      p.innerHTML=shell(`<section class='vote-results' style='margin-top:18px'><div class='vote-results-head'><div><span class='vote-kicker'>Admin only</span><h2>Live Results</h2></div><span class='vote-live-pill'><span class='vote-live-dot' aria-hidden='true'></span>Backend pending</span></div><p class='vote-local-note' style='margin:0 0 16px;padding:0;border:0'>${msg} Showing this device only below.</p>${voteResultsHTML(state)}<div class='ap-actions'><button class='btn btn-ghost btn-sm' id='admVoteRefresh'>Try again</button></div></section>`);
    }
    const refresh=document.getElementById('admVoteRefresh');
    if(refresh)refresh.addEventListener('click',()=>admVotes(p));
  })();
  if(!window.__cr1ck3tVoteAdminStorageBound){
    window.__cr1ck3tVoteAdminStorageBound=true;
    window.addEventListener('storage',e=>{
      if(e.key===VOTE_STORAGE_KEY&&location.hash.startsWith('#/admin')&&admCur==='votes'&&localStorage.getItem('cr1ck3tfc.admin')==='1')renderAdminPanel();
    });
  }
}
function voteShareText(state){
  return ['CR1CK3T FC Awards 2026 — my ballot',...VOTE_CATEGORIES.map(cat=>`${cat.title}: ${(state.selections[cat.id]||[]).join(' + ')}`)].join('\n');
}
function renderVote(){
  const el=document.getElementById('voteBody');
  if(!el)return;
  const state=voteCleanSelections(voteLoad());
  const totalNeeded=VOTE_CATEGORIES.length*2;
  el.innerHTML=`<div class="vote-shell">
    <div class="vote-hero">
      <span class="vote-orb vote-orb-a" aria-hidden="true"></span><span class="vote-orb vote-orb-b" aria-hidden="true"></span>
      <span class="vote-kicker">CR1CK3T FC Annual Awards 2026</span>
      <h1>Vote for <em>Glory</em></h1>
      <p>Seven awards. Two picks in every category. Choose the players who owned the year.</p>
      <div class="vote-rules"><span>7 categories</span><span>2 picks each</span><span>1 ballot per device</span></div>
    </div>
    ${state.submitted?`<div class="vote-success"><span class="vote-success-icon" aria-hidden="true">✓</span><div><h2>${state.serverConfirmed?'Ballot locked in':'Ballot saved'}</h2><p>Ballot ${state.ballotId||''} · ${state.submittedAt?new Date(state.submittedAt).toLocaleString('en-IN'):''}. ${state.serverConfirmed?'Thanks for backing your players.':'Saved on this device — it will sync automatically when the voting service is reachable.'}</p></div></div>`:''}
    <div class="vote-jump" aria-label="Award categories">${VOTE_CATEGORIES.map(cat=>`<button type="button" data-vote-jump="${cat.id}" style="--vote-acc:${cat.acc}">${cat.short}</button>`).join('')}</div>
    ${VOTE_CATEGORIES.map((cat,ci)=>`<section class="vote-cat" id="vote-cat-${cat.id}" style="--vote-acc:${cat.acc};--vote-acc2:${cat.acc2};--d:${ci*70}ms">
      <div class="vote-cat-head">
        <span class="vote-cat-icon" aria-hidden="true">${cat.icon}</span>
        <div class="vote-cat-copy"><span>${cat.kicker}</span><h2>${cat.title}</h2><p>${cat.desc}</p></div>
        <span class="vote-count" data-vote-count="${cat.id}">${(state.selections[cat.id]||[]).length}/2 picked</span>
      </div>
      <div class="vote-grid${cat.id==='fielder'?' compact':''}">${voteNames(cat).map((name,i)=>voteCard(cat,name,state,i)).join('')}</div>
    </section>`).join('')}
    <div class="vote-ballot-bar">
      <div class="vote-progress"><div class="vote-progress-label"><b data-vote-progress-text></b><span data-vote-progress-cats></span></div><div class="vote-progress-track"><i class="vote-progress-fill" data-vote-progress-fill></i></div></div>
      ${state.submitted?`<button type="button" class="vote-share" id="voteShare">Share Ballot</button>`:''}
      <button type="button" class="vote-submit" id="voteSubmit"></button>
    </div>
  </div>`;
  el.querySelectorAll('[data-vote-jump]').forEach(btn=>btn.addEventListener('click',()=>{
    document.getElementById('vote-cat-'+btn.dataset.voteJump)?.scrollIntoView({behavior:'smooth',block:'start'});
  }));
  const update=()=>{
    const total=voteSelectedCount(state);
    const completeCats=VOTE_CATEGORIES.filter(cat=>(state.selections[cat.id]||[]).length===2).length;
    VOTE_CATEGORIES.forEach(cat=>{
      const count=(state.selections[cat.id]||[]).length;
      const label=el.querySelector(`[data-vote-count="${cat.id}"]`);
      if(label)label.textContent=`${count}/2 picked`;
      document.getElementById('vote-cat-'+cat.id)?.classList.toggle('complete',count===2);
    });
    const fill=el.querySelector('[data-vote-progress-fill]');
    if(fill)fill.style.width=Math.round(total/totalNeeded*100)+'%';
    const text=el.querySelector('[data-vote-progress-text]');
    if(text)text.textContent=`${total}/${totalNeeded} picks`;
    const cats=el.querySelector('[data-vote-progress-cats]');
    if(cats)cats.textContent=`${completeCats}/7 categories complete`;
    const submit=el.querySelector('#voteSubmit');
    if(submit){
      submit.disabled=state.submitted||total!==totalNeeded;
      submit.textContent=state.submitted?'Ballot Submitted ✓':(total===totalNeeded?'Submit My Ballot':`Pick ${totalNeeded-total} More`);
    }
  };
  el.querySelectorAll('[data-vote-card]').forEach(card=>{
    const btn=card.querySelector('.vote-pick');
    btn.addEventListener('click',()=>{
      if(state.submitted)return;
      const catId=card.dataset.cat,name=card.dataset.name;
      const picks=state.selections[catId]||[];
      const idx=picks.indexOf(name);
      if(idx>=0){
        picks.splice(idx,1);
        card.classList.remove('selected');
        btn.setAttribute('aria-pressed','false');
      }else{
        if(picks.length>=2){
          toast('Only 2 picks in this category — remove one first','⚠');
          const sec=document.getElementById('vote-cat-'+catId);
          if(sec){sec.classList.remove('vote-shake');void sec.offsetWidth;sec.classList.add('vote-shake');setTimeout(()=>sec.classList.remove('vote-shake'),450);}
          return;
        }
        picks.push(name);
        card.classList.add('selected');
        btn.setAttribute('aria-pressed','true');
      }
      state.selections[catId]=picks;
      voteSave(state);
      update();
    });
  });
  const submit=el.querySelector('#voteSubmit');
  if(submit)submit.addEventListener('click',async()=>{
    if(voteSelectedCount(state)!==totalNeeded){toast('Pick exactly 2 players in every category','⚠');return;}
    if(!confirm('Submit your ballot? You can vote only once from this device.'))return;
    submit.disabled=true;
    submit.textContent='Submitting…';
    const result=await voteSubmitToServer(state);
    if(result.ok){
      if(typeof confetti==='function')confetti();
      renderVote();
      window.scrollTo({top:0,behavior:'smooth'});
      toast(result.alreadySubmitted?'Your ballot was already counted':'Ballot submitted — thank you','🏆');
      return;
    }
    if(result.status===400||result.status===429){
      toast(result.error,'⚠');
      update();
      return;
    }
    state.submitted=true;
    state.serverConfirmed=false;
    state.submittedAt=state.submittedAt||new Date().toISOString();
    state.ballotId=state.ballotId||('CF26-'+Math.random().toString(36).slice(2,8).toUpperCase());
    voteSave(state);
    renderVote();
    window.scrollTo({top:0,behavior:'smooth'});
    toast('Ballot saved on this device — it will sync when the backend opens','💾');
  });
  const share=el.querySelector('#voteShare');
  if(share)share.addEventListener('click',async()=>{
    const text=voteShareText(state);
    try{
      if(navigator.share){await navigator.share({title:'CR1CK3T FC Awards 2026 ballot',text});return;}
      await navigator.clipboard.writeText(text);
      toast('Ballot copied — send it to the club','📋');
    }catch(e){}
  });
  update();
  if(!window.__cr1ck3tVoteSyncing){
    window.__cr1ck3tVoteSyncing=true;
    voteSync(state).then(result=>{
      window.__cr1ck3tVoteSyncing=false;
      if(result.changed&&location.hash.startsWith('#/vote'))renderVote();
    });
  }
  if(!window.__cr1ck3tVoteStorageBound){
    window.__cr1ck3tVoteStorageBound=true;
    window.addEventListener('storage',e=>{
      if(e.key===VOTE_STORAGE_KEY&&location.hash.startsWith('#/vote'))renderVote();
    });
  }
}

/* ---------- demo DB init on load ---------- */
if(!DB)loadDB();