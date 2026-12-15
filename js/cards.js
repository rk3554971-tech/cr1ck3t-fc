/* ================================================================
   CR1CK3T FC — PLAYER CARDS (FIFA-style)
   3D tilt + holographic sheen + canvas PNG export.
   BAT/BOWL ratings come from statRatings() in engine.js: the club's supplied
   T10 card ratings (T10_CARD_RATINGS) for club players, transparent formula
   for the demo squad.
   ================================================================ */

const CardKit = {
  /* HTML card (used in grids, podium, spotlight, share dialog).
     No OVR score, no gold/silver tiering. BAT & BOWL are the club's T10 card
     ratings (statRatings → T10_CARD_RATINGS for club players, transparent
     formula for the demo squad), shown as tier-coloured pills. Bowling "—"
     when no record is on file. */
  html(p, {skin=null, showShare=true}={}){
    const sr = statRatings(p);
    const team = TEAMS[p.team];
    const faceGrad = p.team==='DOM' ? 'linear-gradient(145deg,#123a9e,#050d2e)' : p.team==='CLB' ? 'linear-gradient(145deg,#7a5a12,#1c1503)' : 'linear-gradient(145deg,#8f1220,#2a040c)';
    const inits = p.name.split(' ').map(x=>x[0]).slice(0,2).join('');
    const jersey = p.num==null?'—':p.num;
    const skillline = [p.bat,p.bowl].filter(Boolean).join(' · ')||p.role;
    const subline = (p.num==null?'':'#'+p.num+' · ')+skillline;
    const acc = p.team==='DOM'?'#4d7dff':(p.team==='CLB'?'var(--gold)':'#ff5a6c');
    const bowlNote = sr.bowl==null?'no bowling record':'';
    /* No-photo placeholder: an intentional stadium-lit silhouette + initials
       + a "NO PHOTO" hint. A supplied portrait is never faked. */
    const noPhoto=!p.photo;
    const sil=`<svg class="pfs-sil" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="32" r="14"/><path d="M48 50 C29 50 17 62 17 84 L79 84 C79 62 67 50 48 50 Z"/></svg>`;
    const faceInner=noPhoto? sil+`<div class="pfs-init">${inits}</div>`:inits;
    return `
    <article class="pcard${skin?' pcard-'+skin:''}" data-pid="${p.id}" tabindex="0" style="--pc-acc:${acc}" aria-label="${p.name} player card, batting ${sr.bat}">
      <div class="pcard-inner">
        <div class="pc-top">
          <div class="pc-teamline">
            <span class="pct-badge ${p.team==='DOM'?'tbg-dom':(p.team==='CLB'?'tbg-clb':'tbg-des')}">${p.team==='CLB'?'CLB':p.team}</span>
            <span class="pc-teamfull">${p.team==='CLB'?'The Club Squad':team.full}</span>
          </div>
        </div>
        <div class="pc-photo${noPhoto?' pc-noimg':''}">
          <div class="pc-face${noPhoto?' pc-face-np':''}" style="background:${faceGrad}">${faceInner}</div>
          ${p.photo?`<img class="pc-photo-img" src="${p.photo}" alt="${p.name}" loading="lazy" draggable="false" onerror="this.remove()">`:''}
          <span class="pc-jersey">${jersey}</span>
        </div>
        <h3 class="pc-name">${p.name}<small>${subline}</small></h3>
        <p class="pc-role">${skillline} · ${p.avail?'Available':'Unavailable'}</p>
        <div class="pc-rates">
          <div class="pc-rate"><span>BAT</span>${ratePill(sr.bat)}</div>
          <div class="pc-rate"><span>BOWL</span>${ratePill(sr.bowl,bowlNote||null)}</div>
        </div>
        ${showShare?`<button class="pc-share" data-share="${p.id}">Export PNG ↗</button>`:''}
      </div>
    </article>`;
  },

  /* 3D tilt wiring — respects low-anim mode */
  bind(el){
    el.querySelectorAll('.pcard').forEach(card=>{
      card.addEventListener('pointermove', e=>{
        if(document.body.classList.contains('low-anim')) return;
        const r=card.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
        card.style.setProperty('--mx',(x*100)+'%');
        card.style.setProperty('--my',(y*100)+'%');
      });
      card.addEventListener('click', e=>{
        if(e.target.closest('[data-share]')) return;
        location.hash='#/player/'+card.dataset.pid;
      });
      card.addEventListener('keydown', e=>{ if(e.key==='Enter') location.hash='#/player/'+card.dataset.pid; });
    });
    /* share buttons */
    el.querySelectorAll('[data-share]').forEach(btn=>{
      btn.addEventListener('click', e=>{
        e.stopPropagation();
        this.exportCard(btn.dataset.share);
      });
    });
  },

  /* PNG export via canvas — the real shareable card */
  exportCard(pid, filename){
    const p=P(pid); if(!p) return;
    const sr=statRatings(p);
    const isDom=p.team==='DOM', isClb=p.team==='CLB';
    const acc=isDom?'#4d7dff':(isClb?'#ffc93c':'#ff5a6c');
    const teamLabel=isClb?'Club':p.team;
    const W=520,H=880;
    const c=document.createElement('canvas'); c.width=W*2; c.height=H*2;
    const x=c.getContext('2d'); x.scale(2,2);
    /* body */
    const bg=x.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,'#141b23');bg.addColorStop(.55,'#0a0e12');bg.addColorStop(1,'#070a0d');
    x.fillStyle=bg; x.beginPath();x.roundRect(0,0,W,H,28);x.fill();
    /* border */
    x.strokeStyle=acc; x.lineWidth=3; x.globalAlpha=.9;
    x.beginPath();x.roundRect(4,4,W-8,H-8,26);x.stroke();
    x.globalAlpha=.35; x.beginPath();x.roundRect(12,12,W-24,H-24,20);x.stroke(); x.globalAlpha=1;
    /* accent glow */
    const g2=x.createRadialGradient(W*.85,0,10,W*.85,0,W*.7);
    g2.addColorStop(0,acc+'44');g2.addColorStop(1,'transparent');
    x.fillStyle=g2;x.fillRect(0,0,W,H);
    /* team */
    x.fillStyle=acc; x.fillRect(W-96,44,76,30);
    x.fillStyle='#fff';x.font='900 16px Arial Narrow';x.textAlign='center';
    x.fillText(teamLabel,W-58,52);
    x.textAlign='left';
    /* photo */
    const fx=W/2-90, fy=150, fs=180;
    const pg=x.createLinearGradient(fx,fy,fx+fs,fy+fs);
    if(isDom){pg.addColorStop(0,'#123a9e');pg.addColorStop(1,'#050d2e');}
    else if(isClb){pg.addColorStop(0,'#7a5a12');pg.addColorStop(1,'#1c1503');}
    else{pg.addColorStop(0,'#8f1220');pg.addColorStop(1,'#2a040c');}
    x.fillStyle=pg;x.beginPath();x.roundRect(fx,fy,fs,fs,20);x.fill();
    x.fillStyle='#fff';x.font='900 64px Arial Narrow';x.textAlign='center';
    x.fillText(p.name.split(' ').map(s=>s[0]).slice(0,2).join(''),W/2,fy+fs/2-14);
    /* jersey */
    x.font='900 150px Arial Narrow';
    x.globalAlpha=.22; x.fillStyle='#fff';
    if(p.num!=null)x.fillText(String(p.num),W-110,fy-10);
    x.globalAlpha=1;
    /* name */
    x.fillStyle='#eef2f4';x.font='900 44px Arial Narrow';
    x.fillText(p.name.toUpperCase(),34,fy+fs+20);
    x.font='700 15px sans-serif';x.fillStyle='#8b96a3';
    const skill=[p.bat,p.bowl].filter(Boolean).join('  ·  ')||p.role;
    x.fillText((p.num!=null?'#'+p.num+'  ·  ':'')+skill,34,fy+fs+66);
    /* BAT / BOWL tier pills (club card ratings) — same tiers as the on-screen
       UI: green ≥80 · blue 70–79 · gold <70 · black "—" when no record. */
    const tierHex=v=>v>=80?'#1c9a53':(v>=70?'#2f6fd0':'#b8860b');
    const drawPill=(label,val,px,py)=>{
      const pw=220,ph=44;
      x.fillStyle='#8b96a3';x.font='800 14px sans-serif';
      x.fillText(label,px,py-8);
      const filled=val!=null;
      x.fillStyle=filled?tierHex(val):'#0d0f12';
      x.beginPath();x.roundRect(px,py,pw,ph,10);x.fill();
      x.lineWidth=1;x.strokeStyle=filled?'rgba(255,255,255,.18)':'#26303a';x.stroke();
      x.fillStyle=filled?'#fff':'#5b6673';x.font='900 24px Arial Narrow';x.textAlign='center';
      x.fillText(filled?String(val):'—',px+pw/2,py+ph/2+9);
      x.textAlign='left';
    };
    const ay=fy+fs+120;
    drawPill('BAT',sr.bat,34,ay);
    drawPill('BOWL',sr.bowl==null?null:sr.bowl,34+234,ay);
    if(sr.bowl==null){x.fillStyle='#8b96a3';x.font='700 12px sans-serif';x.fillText('no bowling record',34+234,ay+44+18);}
    /* footer */
    x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.roundRect(34,H-74,W-68,44,12);x.fill();
    x.fillStyle='#c9d1d9';x.font='800 14px sans-serif';
    x.fillText('CR1CK3T FC  ·  T10  ·  '+(p.avail?'AVAILABLE':'UNAVAILABLE'),46,H-56);
    x.fillStyle=acc;x.font='900 13px Arial Narrow';
    x.fillText('BUILT FOR GLORY.',46,H-32);
    /* download */
    const a=document.createElement('a');
    a.download=filename||('cr1ck3tfc-'+p.name.replace(/\s+/g,'_')+'.png');
    a.href=c.toDataURL('image/png');
    a.click();
  },

  /* copy share text */
  shareText(pid){
    const p=P(pid), sr=statRatings(p);
    const bowl=sr.bowl==null?'— (pending)':sr.bowl;
    return `CR1CK3T FC · ${p.name} · ${p.team==='CLB'?'Club':p.team} · BAT ${sr.bat} / BOWL ${bowl}`;
  }
};
