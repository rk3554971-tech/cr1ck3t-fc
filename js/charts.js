/* ================================================================
   CR1CK3T FC — SVG CHART LIBRARY (zero dependencies)
   ================================================================ */

const Charts = {
  /* Line chart: series = [{name,color,points:[{x,y}]}], opts {height, yUnit, xLabels} */
  line(el, series, opts={}){
    const w=el.clientWidth||800, h=opts.height||220, padL=36, padR=14, padT=16, padB=26;
    const all=series.flatMap(s=>s.points);
    const maxV=Math.max(1,...all.map(p=>p.y))*1.08;
    const minV=opts.minV!=null?opts.minV:Math.max(0,Math.min(...all.map(p=>p.y))*0.9);
    const maxI=Math.max(...all.map(p=>p.x),1);
    const X=x=>padL+(w-padL-padR)*(maxI===1?0.5:x/maxI);
    const Y=v=>padT+(h-padT-padB)*(1-(v-minV)/(maxV-minV||1));
    let svg=`<svg viewBox="0 0 ${w} ${h}" class="line-chart" role="img" aria-label="line chart">`;
    /* grid */
    for(let i=0;i<=4;i++){
      const y=padT+(h-padT-padB)*i/4;
      const val=(maxV-(maxV-minV)*i/4);
      svg+=`<line x1="${padL}" x2="${w-padR}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.06)"/>`;
      svg+=`<text x="${padL-6}" y="${y+3}" text-anchor="end" class="axis-label">${val.toFixed(opts.dec!=null?opts.dec:0)}${opts.yUnit||''}</text>`;
    }
    series.forEach(s=>{
      const pts=s.points.map(p=>[X(p.x),Y(p.y)]);
      const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
      const area=d+` L ${pts[pts.length-1][0].toFixed(1)} ${h-padB} L ${pts[0][0].toFixed(1)} ${h-padB} Z`;
      svg+=`<path d="${area}" fill="${s.color}" opacity="0.10"/>`;
      svg+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linecap="round" class="chart-line" data-len="0"/>`;
      pts.forEach((p,i)=>{ svg+=`<circle cx="${p[0]}" cy="${p[1]}" r="${i===pts.length-1?4:2.5}" fill="${s.color}"><title>${s.name}: ${s.points[i].y}${opts.yUnit||''}</title></circle>`; });
    });
    /* x labels */
    const step=Math.ceil(maxI/Math.min(8,maxI));
    for(let i=0;i<=maxI;i+=step){
      if(i===0 && series.every(s=>s.points[0]&&s.points[0].x!==0)) {}
      svg+=`<text x="${X(i)}" y="${h-8}" text-anchor="middle" class="axis-label">${opts.xPrefix||''}${i}${opts.xUnit||''}</text>`;
    }
    svg+=`</svg>`;
    el.innerHTML=svg;
    /* animate line draw */
    el.querySelectorAll('.chart-line').forEach(p=>{
      const len=p.getTotalLength();
      p.style.strokeDasharray=len;
      p.style.strokeDashoffset=len;
      p.getBoundingClientRect();
      p.style.transition='stroke-dashoffset 1.4s ease';
      p.style.strokeDashoffset='0';
    });
    return svg;
  },

  /* Bar chart: data=[{label,value,color?}], opts {horizontal, max, unit} */
  bars(el, data, opts={}){
    const w=el.clientWidth||400;
    if(opts.horizontal){
      const rowH=34, h=data.length*rowH+10;
      const maxV=Math.max(...data.map(d=>Math.abs(d.value)),1);
      let html=`<div class="hbars" style="height:${h}px">`;
      data.forEach(d=>{
        const pct=Math.abs(d.value)/maxV*100;
        html+=`<div class="hbar-row">
          <span class="hbar-label">${d.label}</span>
          <span class="hbar-track"><i style="width:${pct}%" class="${d.cls||''}" ${d.color?`style="width:${pct}%;background:${d.color}"`:''}></i></span>
          <b class="hbar-val">${d.value}${opts.unit||''}</b>
        </div>`;
      });
      html+=`</div>`;
      el.innerHTML=html;
      /* animate */
      el.querySelectorAll('.hbar-track i').forEach((b,i)=>{
        const fw=b.style.width; b.style.width='0';
        requestAnimationFrame(()=>{ b.style.transition='width .9s cubic-bezier(.16,1,.3,1)'; b.style.width=fw; });
      });
    } else {
      const h=opts.height||180, n=data.length, gap=10;
      const bw=(w-gap*(n+1))/n;
      const maxV=Math.max(...data.map(d=>Math.abs(d.value)),1);
      let html=`<div class="vbars" style="height:${h}px;display:flex;align-items:flex-end;gap:${gap}px">`;
      data.forEach(d=>{
        const ph=Math.abs(d.value)/maxV*(h-26);
        html+=`<div class="vbar-wrap" style="flex:1;min-width:0">
          <div class="vbar" style="height:${Math.max(ph,3)}px;background:${d.color||'var(--lime)'}"></div>
          <div class="vbar-v">${d.value}</div>
          <div class="vbar-l">${d.label}</div>
        </div>`;
      });
      html+=`</div>`;
      el.innerHTML=html;
      el.querySelectorAll('.vbar').forEach(b=>{
        const fh=b.style.height; b.style.height='0';
        requestAnimationFrame(()=>{ b.style.transition='height .9s cubic-bezier(.16,1,.3,1)'; b.style.height=fh; });
      });
    }
  },

  /* Radar: axes=[{k,label}], sets=[{name,color,values:[]}]; returns an SVG string (caller sets innerHTML) */
  radar(axes, sets, opts={}){
    const size=opts.size||260, cx=size/2, cy=size/2, R=size/2-34;
    const n=axes.length;
    const pt=(i,r)=>[cx+Math.cos(-Math.PI/2+i*2*Math.PI/n)*r, cy+Math.sin(-Math.PI/2+i*2*Math.PI/n)*r];
    let svg=`<svg viewBox="0 0 ${size} ${size}" style="max-width:${size}px" role="img" aria-label="radar chart">`;
    [0.25,0.5,0.75,1].forEach(f=>{
      const poly=Array.from({length:n},(_,i)=>pt(i,R*f).map(v=>v.toFixed(1)).join(',')).join(' ');
      svg+=`<polygon points="${poly}" fill="none" stroke="rgba(255,255,255,.08)"/>`;
    });
    axes.forEach((a,i)=>{
      const [x,y]=pt(i,R);
      const [lx,ly]=pt(i,R+18);
      svg+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.08)"/>`;
      svg+=`<text x="${lx}" y="${ly}" text-anchor="middle" class="axis-label" fill="${'var(--txt-mut)'}">${a.label||a.k}</text>`;
    });
    sets.forEach(s=>{
      const maxv=opts.max||100;
      const pts=s.values.map((v,i)=>pt(i, R*Math.min(1,v/maxv)));
      const poly=pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');
      svg+=`<polygon points="${poly}" fill="${s.color}" opacity="0.18" stroke="${s.color}" stroke-width="2"/>`;
      pts.forEach(p=>{ svg+=`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${s.color}"/>`; });
    });
    svg+=`</svg>`;
    return svg;
  },

  /* Donut: data=[{label,value,color}] */
  donut(el, data, size=150){
    const total=data.reduce((s,d)=>s+d.value,0)||1;
    const r=size/2-10, c=2*Math.PI*r;
    let off=0, svg=`<svg viewBox="0 0 ${size} ${size}" style="max-width:${size}px">`;
    svg+=`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="12"/>`;
    data.forEach(d=>{
      const len=c*d.value/total;
      svg+=`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${d.color}" stroke-width="12"
        stroke-dasharray="${len} ${c-len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size/2} ${size/2})"/>`;
      off+=len;
    });
    svg+=`<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" style="font:900 1.1rem var(--font-cond);fill:var(--silver)">${total}</text>`;
    svg+=`</svg>`;
    el.innerHTML=svg;
  }
};

/* small extra chart styles */
const style=document.createElement('style');
style.textContent=`
.hbars{display:grid;gap:10px}
.hbar-row{display:grid;grid-template-columns:110px 1fr 44px;gap:10px;align-items:center;font-size:.78rem}
.hbar-label{color:var(--txt-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hbar-track{height:8px;background:rgba(255,255,255,.08);border-radius:4px;overflow:hidden}
.hbar-track i{display:block;height:100%;background:var(--lime);border-radius:4px}
.hbar-track i.cdom{background:var(--dom)}.hbar-track i.cdes{background:var(--des)}
.hbar-val{font-family:var(--font-cond);font-weight:900;color:var(--silver);text-align:right}
.vbars .vbar-wrap{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px}
.vbars .vbar{width:100%;max-width:44px;margin:0 auto;border-radius:6px 6px 0 0;min-height:3px}
.vbars .vbar-v{font-family:var(--font-cond);font-weight:900;font-size:.9rem;color:var(--silver)}
.vbars .vbar-l{font-size:.62rem;color:var(--txt-mut);letter-spacing:.1em;text-transform:uppercase}
`;
document.head.appendChild(style);
