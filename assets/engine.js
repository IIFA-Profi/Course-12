(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
/* ---------- title split ---------- */
$$('.sp').forEach(h=>{let k=0;const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.append(' ');return}const w=document.createElement('span');w.className='w';w.innerHTML='<i style="--k:'+(k++)+'">'+esc(t)+'</i>';f.append(w)});c.replaceWith(f)}else if(c.nodeType===1)walk(c)})};walk(h)});
/* ---------- code highlight ---------- */
function tokenize(code,lang){
  let out='';const src=code;
  let re;
  if(lang==='json')re=/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\b\d+\.?\d*\b)/g;
  else if(lang==='cs')re=/(\/\/.*)|("(?:\\.|[^"\\])*")|\b(public|class|async|await|return|new|string|int|DateTime|Task|var|void)\b|(\[[A-Za-z]+)|\b(\d+)\b/g;
  else if(lang==='sh')re=/(#.*)|("(?:\\.|[^"\\])*")|^(dotnet|npm|curl)\b/gm;
  else re=/(#.*|\/\/.*)|("""[\s\S]*?"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(import|from|as|def|return|print|class|if|else|for|in|not|and|or|None|True|False)\b|\b(\d+\.?\d*)\b|\b([a-zA-Z_]\w*)(?=\()/g;
  let last=0,m;
  while((m=re.exec(src))){
    out+=esc(src.slice(last,m.index));
    const t=m[0];let cl='';
    if(lang==='json'){cl=m[1]?(m[2]?'f':'s'):m[3]?'k':'nm';
      out+=m[1]&&m[2]?'<span class="f">'+esc(m[1])+'</span>'+esc(m[2]):'<span class="'+cl+'">'+esc(t)+'</span>';}
    else{
      if(m[1])cl='cm';else if(m[2])cl='s';else if(m[3])cl=lang==='sh'?'f':'k';else if(m[4])cl=lang==='cs'?'p':'nm';else if(m[5])cl=lang==='cs'?'nm':'f';
      out+='<span class="'+cl+'">'+esc(t)+'</span>';}
    last=m.index+t.length;if(t.length===0)re.lastIndex++;
  }
  return out+esc(src.slice(last));
}
$$('.code').forEach((c,ci)=>{
  const pre=$('pre',c);const lang=c.dataset.lang||'py';
  const raw=pre.textContent.replace(/^\n/,'').replace(/\s+$/,'');
  const lines=raw.split('\n');
  // highlight line by line, multi-line strings are rare
  pre.innerHTML=lines.map((l,i)=>'<span class="ln" style="--l:'+i+'">'+(tokenize(l,lang)||' ')+'</span>').join('');
  c._raw=raw;
  const b=$('button',c);if(b)b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(raw);b.textContent='copied ✓';setTimeout(()=>b.textContent='copy',1400)};
});
/* ---------- reveal ---------- */
$$('.stagger').forEach(p=>[...p.children].forEach((c,i)=>{c.style.setProperty('--i',i);if(!c.hasAttribute('data-r'))c.setAttribute('data-r','')}));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');if(e.target.classList.contains('chapter'))e.target.classList.add('in-v')}}),{threshold:.18,rootMargin:'0px 0px -6% 0px'});
$$('[data-r],.slide,.chapter,.code,.fig.reveal-clip,.outro,.hero').forEach(e=>io.observe(e));
/* ---------- progress, topbar, dots ---------- */
const bar=$('#bar'),topCh=$('#top .ch'),topCt=$('#top .ct');
const marks=$$('[data-ch]');const dots=$('#dots');
marks.forEach((m,i)=>{const a=document.createElement('a');a.href='#'+(m.id||(m.id='ch'+i));a.innerHTML='<span>'+esc(m.dataset.ch)+'</span>';dots.append(a)});
const slides=$$('[data-n]');
function onScroll(){
  const h=document.documentElement;const p=scrollY/(h.scrollHeight-innerHeight);bar.style.transform='scaleX('+Math.min(1,p)+')';
  let cur=0;marks.forEach((m,i)=>{if(m.getBoundingClientRect().top<innerHeight*.5)cur=i});
  $$('#dots a').forEach((a,i)=>a.classList.toggle('on',i===cur));
  topCh.textContent=marks[cur]?marks[cur].dataset.ch:'';
  let sc=0;slides.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.55)sc=i});
  topCt.textContent=String(slides[sc].dataset.n).padStart(2,'0')+' / '+String(slides[slides.length-1].dataset.n).padStart(2,'0');
  // parallax
  if(!reduce)$$('[data-speed]').forEach(el=>{const r=el.parentElement.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)return;const d=(r.top+r.height/2-innerHeight/2)*parseFloat(el.dataset.speed);el.style.transform='translate3d(0,'+d.toFixed(1)+'px,0) '+(el.dataset.rot?'rotate('+(d*.02).toFixed(2)+'deg)':'')});
}
addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});addEventListener('resize',onScroll);onScroll();
/* cursor glow + card spotlight */
const gl=$('#glow');
addEventListener('pointermove',e=>{if(gl){gl.style.left=e.clientX+'px';gl.style.top=e.clientY+'px'}
  const c=e.target.closest&&e.target.closest('.card');if(c){const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px');if(!reduce&&!c.classList.contains('notilt')){const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform='perspective(900px) rotateY('+(x*7)+'deg) rotateX('+(-y*7)+'deg) translateY(-4px)'}}});
$$('.card').forEach(c=>c.addEventListener('pointerleave',()=>c.style.transform=''));
/* keyboard */
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const dir=e.key==='ArrowRight'?1:-1;const all=$$('.hero,.chapter,.slide,.outro');let i=0;all.forEach((s,k)=>{if(s.getBoundingClientRect().top<innerHeight*.4)i=k});const t=all[Math.max(0,Math.min(all.length-1,i+dir))];t.scrollIntoView({behavior:'smooth'});e.preventDefault()}});
/* ---------- network canvas ---------- */
function net(cv,{n=55,col='255,255,255',dist=130}={}){
  const ctx=cv.getContext('2d');let W,H,pts=[],mx=-999,my=-999,vis=true;
  const rs=()=>{const r=cv.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);W=cv.width=r.width*d;H=cv.height=r.height*d;ctx.setTransform(d,0,0,d,0,0);W=r.width;H=r.height;pts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.4,vy:(Math.random()-.5)*.4,r:Math.random()*2+1}))};
  rs();addEventListener('resize',rs);
  cv.parentElement.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(cv);
  (function f(){requestAnimationFrame(f);if(!vis||reduce)return;ctx.clearRect(0,0,W,H);
    pts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;const dx=mx-p.x,dy=my-p.y,d=Math.hypot(dx,dy);if(d<160){p.x+=dx*.012;p.y+=dy*.012}
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fillStyle='rgba('+col+',.65)';ctx.fill()});
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const a=pts[i],b=pts[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<dist){ctx.strokeStyle='rgba('+col+','+(1-d/dist)*.35+')';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}})();
}
$$('canvas.net').forEach(c=>net(c,{n:+c.dataset.pts||55}));
/* typewriter */
$$('[data-type]').forEach(el=>{const lines=JSON.parse(el.dataset.type);const b=el.querySelector('b');let li=0,ci=0,del=false;
  (function tick(){const t=lines[li];if(!del){b.textContent=t.slice(0,++ci);if(ci===t.length){del=true;return setTimeout(tick,2200)}setTimeout(tick,45)}else{b.textContent=t.slice(0,--ci);if(ci===0){del=false;li=(li+1)%lines.length;return setTimeout(tick,300)}setTimeout(tick,22)}})()});
/* hover highlight: list item -> code lines */
$$('[data-hlt]').forEach(li=>{const code=li.closest('.slide').querySelector('.code[data-main]')||li.closest('.slide').querySelector('.code');if(!code)return;const [a,b]=li.dataset.hlt.split('-').map(Number);const on=v=>$$('.ln',code).forEach((l,k)=>l.classList.toggle('hl',v&&k>=a&&k<=(isNaN(b)?a:b)));li.addEventListener('mouseenter',()=>on(true));li.addEventListener('mouseleave',()=>on(false));li.style.cursor='help'});
/* ---------- flow ---------- */
$$('.flowbox').forEach(box=>{
  const steps=$$('.step',box),log=$('.log',box),code=$('.code',box),gate=$('.gatebtns',box);
  let cur=-1,timer=null,vis=false,paused=0,waiting=false;
  const delay=+box.dataset.ms||2300;
  function addLog(spec){spec.split('||').forEach(l=>{const [k,...t]=l.split('|');const d=document.createElement('div');d.className=k;d.textContent=t.join('|');log.append(d)})}
  function set(i,fromClick){
    cur=i;waiting=false;if(gate)gate.hidden=true;
    steps.forEach((s,k)=>{s.classList.toggle('on',k===i);s.classList.toggle('seen',k<i)});
    if(log){log.innerHTML='';steps.slice(0,i+1).forEach(s=>{if(s.dataset.log)addLog(s.dataset.log)})}
    const s=steps[i];
    if(code){$$('.ln',code).forEach(l=>l.classList.remove('hl'));if(s&&s.dataset.hl){const [a,b]=s.dataset.hl.split('-').map(Number);$$('.ln',code).forEach((l,k)=>{if(k>=a&&k<=(b??a))l.classList.add('hl')})}}
    if(s&&s.hasAttribute('data-gate')&&gate){waiting=true;gate.hidden=false}
  }
  function next(){if(!vis||waiting||Date.now()<paused)return;if(cur>=steps.length-1){if(box._end){box._end=0;set(0)}else{box._end=1}return}set(cur+1)}
  set(0);steps[0].classList.remove('on');steps.forEach(s=>s.classList.remove('seen'));cur=-1;
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&cur<0)set(0)}).observe(box);
  setInterval(()=>{if(reduce){return}next()},delay);
  steps.forEach((s,i)=>s.addEventListener('click',()=>{paused=Date.now()+9000;set(i)}));
  box.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;
    if(a.dataset.act==='replay'){paused=0;box._end=0;set(0)}
    if(a.dataset.act==='approve'){waiting=false;gate.hidden=true;steps[cur].removeAttribute('data-gate');set(cur+1);steps[cur-1]&&0}
    if(a.dataset.act==='reject'){gate.hidden=true;log.insertAdjacentHTML('beforeend','<div class="e">Rejected by human — action cancelled, agent stops.</div>');steps.forEach(s=>s.classList.remove('on'));waiting=true;setTimeout(()=>{steps.forEach(s=>{if(s.dataset.g)s.setAttribute('data-gate','')});box._end=0;set(0)},3200)}
  });
  steps.forEach(s=>{if(s.hasAttribute('data-gate'))s.dataset.g=1});
});
/* tabs */
$$('.tabs').forEach(t=>{const bs=$$('button',t);const panes=$$(t.dataset.panes?'#'+t.dataset.panes+' .pane':'.pane',t.parentElement);bs.forEach((b,i)=>b.onclick=()=>{bs.forEach((x,k)=>x.classList.toggle('on',k===i));panes.forEach((p,k)=>p.classList.toggle('on',k===i))})});
/* ---------- demos ---------- */
const D={};
D.orbit=el=>{
  const nodes=JSON.parse(el.dataset.nodes);const desc=JSON.parse(el.dataset.desc);const end=el.dataset.end||'Goal completed ✓';
  const R=140,C=200,ang=[-90,30,150].map(a=>a*Math.PI/180);
  const pos=ang.map(a=>[C+R*Math.cos(a),C+R*Math.sin(a)]);
  el.innerHTML='<div class="orbit"><svg viewBox="0 0 400 400"><defs><linearGradient id="og"><stop offset="0" stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient></defs><circle class="ring" cx="200" cy="200" r="140"/><path class="arc" d=""/>'+
   pos.map((p,i)=>'<g class="nd" data-i="'+i+'" transform="translate('+p[0]+','+p[1]+')"><circle r="52"/><text class="i" y="-4" font-size="30">'+nodes[i][0]+'</text><text y="24">'+nodes[i][1]+'</text></g>').join('')+
   '<text class="core" x="200" y="196">loop</text><text class="core" id="lc" x="200" y="216">0</text><circle id="dt" r="9" fill="var(--b)" stroke="#fff" stroke-width="3"/></svg></div><div class="stat-line"></div><div class="ctl" style="justify-content:center"><button class="btn ghost" data-r0>↻ Restart loop</button></div>';
  const g=[...el.querySelectorAll('.nd')],dt=el.querySelector('#dt'),line=el.querySelector('.stat-line'),lc=el.querySelector('#lc'),arc=el.querySelector('.arc');
  let a=ang[0],target=a,idx=0,loops=0,vis=false,tm=0;
  const place=()=>{dt.setAttribute('cx',C+R*Math.cos(a));dt.setAttribute('cy',C+R*Math.sin(a))};place();
  function go(i){idx=i;g.forEach((n,k)=>n.classList.toggle('on',k===i));line.textContent=desc[i];while(target<a)target+=Math.PI*2;target=ang[i]+Math.PI*2*Math.round((a-ang[i])/(Math.PI*2));if(target<a-.01)target+=Math.PI*2;if(target-a<.3)target+=Math.PI*2}
  go(0);
  (function f(){requestAnimationFrame(f);if(Math.abs(target-a)>.002){a+=(target-a)*.07;place()}})();
  function step(){if(!vis)return;let n=(idx+1)%3;if(n===0){loops++;lc.textContent=loops;if(loops%3===0){line.textContent=end;g.forEach(x=>x.classList.remove('on'));setTimeout(()=>go(0),2200);return}}go(n)}
  setInterval(step,2600);g.forEach((n,i)=>n.onclick=()=>go(i));
  el.querySelector('[data-r0]').onclick=()=>{loops=0;lc.textContent=0;go(0)};
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(el);
};
D.vector=el=>{
  el.innerHTML='<canvas width="760" height="440"></canvas><div class="stat" id="vr"></div><p class="cap">Drag the ★ query vector — the smaller the angle, the higher the cosine similarity.</p>';
  const cv=el.querySelector('canvas'),ctx=cv.getContext('2d'),W=760,H=440,O=[70,H-50],S=330;
  const words=[['dog',64,.82,'#0a8ccf'],['puppy',69,.78,'#0a8ccf'],['cat',57,.86,'#0a8ccf'],['kitten',61,.7,'#0a8ccf'],['car',22,.9,'#ff7a45'],['truck',27,.78,'#ff7a45'],['bus',17,.7,'#ff7a45'],['pizza',41,.86,'#00a37a'],['pasta',46,.74,'#00a37a'],['bread',36,.66,'#00a37a']].map(([w,a,l,c])=>({w,c,x:Math.cos(a*Math.PI/180)*l,y:Math.sin(a*Math.PI/180)*l}));
  let q={x:Math.cos(66*Math.PI/180)*.9,y:Math.sin(66*Math.PI/180)*.9},drag=false;
  const P=v=>[O[0]+v.x*S*1.4,O[1]-v.y*S];
  const cos=(a,b)=>(a.x*b.x+a.y*b.y)/(Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y));
  function draw(){ctx.clearRect(0,0,W,H);ctx.strokeStyle='#d5dff0';ctx.lineWidth=1;for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(O[0]+i*70,O[1]);ctx.lineTo(O[0]+i*70,20);ctx.stroke();ctx.beginPath();ctx.moveTo(O[0],O[1]-i*40);ctx.lineTo(W-20,O[1]-i*40);ctx.stroke()}
    const sc=words.map(w=>({...w,s:cos(q,w)})).sort((a,b)=>b.s-a.s);const top=sc.slice(0,3).map(w=>w.w);
    sc.forEach(w=>{const p=P(w);const isT=top.includes(w.w);ctx.strokeStyle=w.c;ctx.globalAlpha=isT?.9:.25;ctx.lineWidth=isT?2.5:1.5;ctx.beginPath();ctx.moveTo(...O);ctx.lineTo(...p);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle=w.c;ctx.beginPath();ctx.arc(p[0],p[1],isT?8:5,0,7);ctx.fill();ctx.fillStyle='#0b1b3a';ctx.font=(isT?'700 ':'500 ')+'14px Space Grotesk,sans-serif';ctx.fillText(w.w,p[0]+11,p[1]+5)});
    const qp=P(q);ctx.strokeStyle='#ffb400';ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(...O);ctx.lineTo(...qp);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#ffb400';ctx.font='28px sans-serif';ctx.fillText('★',qp[0]-14,qp[1]+10);
    // angle arc to best
    const b=sc[0];const a1=Math.atan2(q.y,q.x*1.4),a2=Math.atan2(b.y,b.x*1.4);ctx.strokeStyle='#d93a4a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(O[0],O[1],70,-Math.max(a1,a2),-Math.min(a1,a2));ctx.stroke();
    el.querySelector('#vr').innerHTML=sc.slice(0,3).map((w,i)=>'<div class="'+(i===0?'good':'')+'"><small>#'+(i+1)+' nearest · '+w.w+'</small><b>'+w.s.toFixed(3)+'</b></div>').join('')+'<div><small>Top K = 3</small><b>cos θ</b></div>'}
  const at=e=>{const r=cv.getBoundingClientRect();const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;q={x:Math.max(.02,(x-O[0])/(S*1.4)),y:Math.max(.02,(O[1]-y)/S)};draw()};
  cv.onpointerdown=e=>{drag=true;cv.setPointerCapture(e.pointerId);at(e)};cv.onpointermove=e=>drag&&at(e);cv.onpointerup=()=>drag=false;draw();
};
D.nxm=el=>{
  el.innerHTML='<div class="tabs"><button class="on" data-m="0">Point-to-point (NxM)</button><button data-m="1">With MCP (N+M)</button></div><canvas width="760" height="360" style="margin-top:14px"></canvas><div class="rng"><span>N agents</span><input type="range" min="1" max="8" value="4" id="n"><output>4</output></div><div class="rng"><span>M data sources</span><input type="range" min="1" max="8" value="5" id="m"><output>5</output></div><div class="stat"><div class="bad"><small>Custom integrations to maintain</small><b id="a">20</b></div><div class="good"><small>With one standard protocol</small><b id="b">9</b></div></div>';
  const cv=el.querySelector('canvas'),ctx=cv.getContext('2d'),W=760,H=360;let mode=0,prog=0;
  const rn=el.querySelector('#n'),rm=el.querySelector('#m');
  const yy=(i,n)=>H*(i+1)/(n+1);
  function draw(){const n=+rn.value,m=+rm.value;rn.nextElementSibling.textContent=n;rm.nextElementSibling.textContent=m;el.querySelector('#a').textContent=n*m;el.querySelector('#b').textContent=n+m;
    ctx.clearRect(0,0,W,H);const xs=[110,W-110],hx=W/2;
    if(mode===0){ctx.strokeStyle='rgba(217,58,74,.35)';ctx.lineWidth=1.5;for(let i=0;i<n;i++)for(let j=0;j<m;j++){ctx.beginPath();ctx.moveTo(xs[0],yy(i,n));ctx.lineTo(xs[1],yy(j,m));ctx.stroke()}}
    else{ctx.strokeStyle='rgba(18,161,80,.7)';ctx.lineWidth=2.5;for(let i=0;i<n;i++){ctx.beginPath();ctx.moveTo(xs[0],yy(i,n));ctx.lineTo(hx,H/2);ctx.stroke()}for(let j=0;j<m;j++){ctx.beginPath();ctx.moveTo(hx,H/2);ctx.lineTo(xs[1],yy(j,m));ctx.stroke()}
      ctx.fillStyle='#0a2a66';ctx.beginPath();ctx.roundRect(hx-58,H/2-26,116,52,16);ctx.fill();ctx.fillStyle='#fff';ctx.font='700 18px Space Grotesk,sans-serif';ctx.textAlign='center';ctx.fillText('MCP',hx,H/2+6)}
    ctx.textAlign='center';for(let i=0;i<n;i++){ctx.fillStyle='#0a8ccf';ctx.beginPath();ctx.arc(xs[0],yy(i,n),15,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='14px sans-serif';ctx.fillText('🤖',xs[0],yy(i,n)+5)}
    for(let j=0;j<m;j++){ctx.fillStyle='#ffb400';ctx.beginPath();ctx.arc(xs[1],yy(j,m),15,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='14px sans-serif';ctx.fillText('🗄️',xs[1],yy(j,m)+5)}
    ctx.fillStyle='#53627f';ctx.font='600 13px Space Grotesk,sans-serif';ctx.fillText('AGENTS',xs[0],22);ctx.fillText('DATA SOURCES',xs[1],22)}
  rn.oninput=rm.oninput=draw;el.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{mode=+b.dataset.m;el.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));draw()});draw();
};
D.chunk=el=>{
  const txt=el.dataset.text.split(/\s+/);
  el.innerHTML='<div class="chunks" style="font-size:16px"></div><div class="rng"><span>Chunk size (words)</span><input type="range" min="8" max="60" value="30" id="cs"><output></output></div><div class="rng"><span>Overlap (words)</span><input type="range" min="0" max="20" value="6" id="ov"><output></output></div><div class="stat"><div><small>Chunks created</small><b id="cn">0</b></div><div><small>Words duplicated by overlap</small><b id="cd">0</b></div></div>';
  const cols=['#d9ecff','#ffeccc','#dcf5e6','#efe0ff'];const cs=el.querySelector('#cs'),ov=el.querySelector('#ov'),box=el.querySelector('.chunks');
  function draw(){let s=+cs.value,o=Math.min(+ov.value,s-2);cs.nextElementSibling.textContent=s;ov.nextElementSibling.textContent=o;const starts=[];for(let i=0;i<txt.length;i+=s-o){starts.push(i);if(i+s>=txt.length)break}
    box.innerHTML=txt.map((w,i)=>{let ci=-1,dup=false;starts.forEach((st,k)=>{if(i>=st&&i<st+s){if(ci<0)ci=k;else dup=true}});return '<span style="background:'+cols[ci%4]+';'+(dup?'border-bottom:3px solid #ffb400;':'')+(starts.includes(i)?'margin-left:10px;border-left:3px solid #0a2a66;padding-left:4px;':'')+'">'+w+'</span> '}).join('');
    el.querySelector('#cn').textContent=starts.length;el.querySelector('#cd').textContent=txt.filter((w,i)=>{let c=0;starts.forEach(st=>{if(i>=st&&i<st+s)c++});return c>1}).length}
  cs.oninput=ov.oninput=draw;draw();
};
D.win=el=>{
  const M=[['user','Hi, I\'m Alex.'],['agent','Nice to meet you, Alex!'],['user','I prefer window seats.'],['agent','Noted — window seats.'],['user','Book me a flight to Berlin.'],['agent','Which day?'],['user','Next Monday, under €300.'],['agent','Searching flights…']];
  el.innerHTML='<div class="rng"><span>Window size N</span><input type="range" min="1" max="8" value="4"><output></output></div><div class="msgs"></div><div class="bar"><i></i></div><p class="cap">Window Buffer Memory keeps only the last N messages — older turns are dropped so the context window never overflows.</p>';
  const r=el.querySelector('input'),box=el.querySelector('.msgs'),b=el.querySelector('.bar i');
  function draw(){const n=+r.value;r.nextElementSibling.textContent=n;box.innerHTML=M.map(([w,t],i)=>'<div class="'+(i>=M.length-n?'keep':'drop')+'"><b>'+w+'</b>'+t+'</div>').join('');b.style.width=(n/M.length*100)+'%'}
  r.oninput=draw;draw();
};
D.validate=el=>{
  el.innerHTML='<h4>Try it: the backend validates what the LLM sends against the schema</h4><textarea class="in-json" spellcheck="false"></textarea><div class="ctl"><button class="btn ghost" data-s="0">✓ valid call</button><button class="btn ghost" data-s="1">✗ bad enum</button><button class="btn ghost" data-s="2">✗ missing required</button></div><div class="res"></div>';
  const ta=el.querySelector('textarea'),res=el.querySelector('.res');
  const ex=['{\n  "status": "open",\n  "created_at": "2026-03-14"\n}','{\n  "status": "finished",\n  "created_at": "2026-03-14"\n}','{\n  "status": "closed"\n}'];
  function chk(){let o;try{o=JSON.parse(ta.value)}catch(e){res.className='res bad';res.textContent='Invalid JSON → error returned to the LLM: '+e.message;return}
    const er=[];['status','created_at'].forEach(k=>{if(!(k in o))er.push('Missing required field "'+k+'"')});
    if('status' in o&&!['open','closed','pending'].includes(o.status))er.push('"status" must be one of: open, closed, pending');
    if('created_at' in o&&!/^\d{4}-\d{2}-\d{2}/.test(String(o.created_at)))er.push('"created_at" must be an ISO 8601 date');
    if(er.length){res.className='res bad';res.textContent='✗ Rejected before execution → '+er.join(' · ')+' — the LLM can read this and self-correct.'}else{res.className='res ok';res.textContent='✓ Valid — tool executes safely.'}}
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ta.value=ex[b.dataset.s];chk()});ta.oninput=chk;ta.value=ex[0];chk();
};
D.pipe=el=>{
  const nodes=JSON.parse(el.dataset.nodes);
  el.innerHTML='<div class="pipe">'+nodes.map((n,i)=>(i?'<div class="ar"><i></i></div>':'')+'<div class="nd">'+n[0]+'<small>'+n[1]+'</small></div>').join('')+'</div>';
  const nd=[...el.querySelectorAll('.nd')],ar=[...el.querySelectorAll('.ar')];let i=0,vis=false;
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(el);
  setInterval(()=>{if(!vis)return;i=(i+1)%(nd.length+1);nd.forEach((n,k)=>n.classList.toggle('on',k===i-1));ar.forEach((a,k)=>a.classList.toggle('on',k<i-1))},1300);
};
$$('[data-demo]').forEach(el=>D[el.dataset.demo]&&D[el.dataset.demo](el));
})();
