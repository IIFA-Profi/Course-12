(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const KEY='iifa-'+(document.body.dataset.site||'x');
const store={get(k,d){try{const v=localStorage.getItem(KEY+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}};
/* ---------- theme ---------- */
const root=document.documentElement;
const savedTheme=store.get('theme',null);if(savedTheme)root.dataset.theme=savedTheme;
const tbtn=$('#theme');
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const syncT=()=>{if(tbtn)tbtn.classList.toggle('dark',isDark())};syncT();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',syncT);
tbtn&&tbtn.addEventListener('click',()=>{root.dataset.theme=isDark()?'light':'dark';store.set('theme',root.dataset.theme);syncT();dispatchEvent(new Event('themechange'))});
/* ---------- split titles ---------- */
$$('.sp').forEach(h=>{let k=0;const walk=(n,ai)=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.append(' ');return}const w=document.createElement('span');w.className='w'+(ai?' ai':'');w.style.setProperty('--k',k);w.style.setProperty('--i',k);k++;w.textContent=t;f.append(w)});c.replaceWith(f)}else if(c.nodeType===1){walk(c,ai||c.tagName==='EM')}})};walk(h,false);$$('em',h).forEach(e=>e.replaceWith(...e.childNodes))});
/* ---------- code ---------- */
function tokenize(code,lang){
  let out='',re;
  if(lang==='json')re=/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\b\d+\.?\d*\b)/g;
  else if(lang==='cs')re=/(\/\/.*)|("(?:\\.|[^"\\])*")|\b(public|class|async|await|return|new|string|int|DateTime|Task|var|void)\b|(\[[A-Za-z]+)|\b(\d+)\b/g;
  else if(lang==='sh')re=/(#.*)|("(?:\\.|[^"\\])*")|^(dotnet|npm|curl)\b/gm;
  else re=/(#.*|\/\/.*)|("""[\s\S]*?"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(import|from|as|def|return|print|class|if|else|for|in|not|and|or|None|True|False)\b|\b(\d+\.?\d*)\b|\b([a-zA-Z_]\w*)(?=\()/g;
  let last=0,m;
  while((m=re.exec(code))){
    out+=esc(code.slice(last,m.index));const t=m[0];let cl='';
    if(lang==='json'){cl=m[1]?(m[2]?'f':'s'):m[3]?'k':'nm';out+=m[1]&&m[2]?'<span class="f">'+esc(m[1])+'</span>'+esc(m[2]):'<span class="'+cl+'">'+esc(t)+'</span>'}
    else{if(m[1])cl='cm';else if(m[2])cl='s';else if(m[3])cl=lang==='sh'?'f':'k';else if(m[4])cl=lang==='cs'?'p':'nm';else if(m[5])cl=lang==='cs'?'nm':'f';out+='<span class="'+cl+'">'+esc(t)+'</span>'}
    last=m.index+t.length;if(t.length===0)re.lastIndex++;
  }
  return out+esc(code.slice(last));
}
$$('.code').forEach(c=>{const pre=$('pre',c),lang=c.dataset.lang||'py';const raw=pre.textContent.replace(/^\n/,'').replace(/\s+$/,'');
  pre.innerHTML=raw.split('\n').map((l,i)=>'<span class="ln" style="--l:'+i+'">'+(tokenize(l,lang)||' ')+'</span>').join('');
  const b=$('button',c);if(b)b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(raw);b.textContent='copied ✓';setTimeout(()=>b.textContent='copy',1400)}});
/* ---------- gamification core ----------
   XP is never accumulated blindly: it is always recomputed as the sum of the best score of every
   activity on the page (capped at that activity's maximum), so the total can't drift or double count. */
const OLD=store.get('state',null);
const S=store.get('state2',null)||{games:OLD&&OLD.games?OLD.games:{},seen:{}};
const REG={};
function reg(id,max,title){REG[id]={max,title}}
const xpOf=()=>Object.keys(REG).reduce((t,id)=>t+Math.min(REG[id].max,(S.games[id]||{pts:0}).pts),0);
const maxOf=()=>Object.values(REG).reduce((t,r)=>t+r.max,0);
function save(){S.tot=maxOf();S.got=xpOf();S.title=document.title;store.set('state2',S)}
const xpEl=$('#xp');
function renderXP(bump){if(!xpEl)return;const b=$('b',xpEl),sm=$('small',xpEl);b.textContent=xpOf();sm.textContent='/ '+maxOf()+' XP';xpEl.title='Your XP: '+xpOf()+' of '+maxOf()+' — click for the scoreboard';
  if(bump){xpEl.classList.remove('bump');void xpEl.offsetWidth;xpEl.classList.add('bump')}}
let toastT;const toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.append(toastEl);
function toast(h){toastEl.innerHTML=h;toastEl.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('show'),2600)}
function award(id,pts,max,title){if(!REG[id])reg(id,max,title);max=REG[id].max;pts=Math.max(0,Math.min(pts,max));
  const prev=(S.games[id]||{pts:0}).pts;const best=Math.max(prev,pts);S.games[id]={pts:best,max,title:REG[id].title||title};const gain=best-prev;save();renderXP(gain>0);renderScore();
  if(gain>0)toast('<b>+'+gain+' XP</b> · '+esc(REG[id].title||title)+' <span class="tmut">'+best+' / '+max+'</span>');
  else if(pts<best)toast('Best score kept · '+esc(REG[id].title||title)+' <span class="tmut">'+best+' / '+max+'</span>');
  else if(prev>=max)toast('Already maxed · '+esc(REG[id].title||title)+' <span class="tmut">'+best+' / '+max+'</span>');
  return gain}
const sections=$$('.hero,.divider,.slide,.bye');
sections.forEach((s,i)=>{s._i=i});
function seen(s){const k=s.dataset.n;if(!k||S.seen[k])return;S.seen[k]=1;save()}
/* confetti */
const cvC=document.createElement('canvas');cvC.className='confetti';document.body.append(cvC);
function confetti(n=140,ox=.5,oy=.6){if(reduce)return;const c=cvC,x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const cols=['#F7B500','#FFD966','#1D6FC0','#8EC5FF','#ffffff'];
  const ps=Array.from({length:n},()=>({x:innerWidth*ox,y:innerHeight*oy,vx:(Math.random()-.5)*16,vy:-Math.random()*16-4,r:Math.random()*6+3,c:cols[Math.random()*cols.length|0],a:Math.random()*6,va:(Math.random()-.5)*.4,l:1}));
  (function f(){x.clearRect(0,0,c.width,c.height);let alive=0;ps.forEach(p=>{p.vy+=.45;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;p.l-=.008;if(p.l>0&&p.y<innerHeight+20){alive++;x.save();x.globalAlpha=Math.max(0,p.l);x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()}});if(alive)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height)})()}
window.__confetti=confetti;
/* ---------- reveal ---------- */
$$('.stagger').forEach(p=>[...p.children].forEach((c,i)=>{c.style.setProperty('--i',i);if(!c.hasAttribute('data-r'))c.setAttribute('data-r','')}));
$$('.sh').forEach(sh=>{if(!sh.hasAttribute('data-r'))sh.setAttribute('data-r','')});
const byeEl=$('.bye');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');if(e.target.matches('.slide,.hero,.divider,.bye'))seen(e.target);if(e.target===byeEl&&!byeEl._c){byeEl._c=1;setTimeout(()=>confetti(200,.5,.55),400);renderScore()}}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
$$('[data-r],.slide,.divider,.hero,.bye,.code').forEach(e=>io.observe(e));
/* ---------- topbar / rail / counter ---------- */
const prog=$('.progress i'),chapEl=$('.topbar .chap'),cnt=$('.counter');
const rail=$('.rail');
const total=sections.length;
sections.forEach((s,i)=>{const a=document.createElement('a');a.href='#'+(s.id||(s.id='s'+i));if(s.classList.contains('divider')||s.classList.contains('hero'))a.className='div';a.dataset.label=(s.dataset.n?String(s.dataset.n).padStart(2,'0')+' · ':'')+(s.dataset.ch||'');rail&&rail.append(a)});
const railA=rail?$$('a',rail):[];
/* divider kicker + toc */
const divs=$$('.divider:not(.bye)');
divs.forEach((d,k)=>{const next=divs[k+1]||byeEl;const mine=sections.filter(s=>s.classList.contains('slide')&&s._i>d._i&&(!next||s._i<next._i));
  const ns=mine.map(s=>+s.dataset.n),kk=$('.kicker',d);
  if(kk&&!ns.length)kk.textContent='Chapter '+String(k+1).padStart(2,'0');if(kk&&ns.length)kk.textContent='Chapter '+String(k+1).padStart(2,'0')+' · slides '+String(ns[0]).padStart(2,'0')+(ns.length>1?'–'+String(ns[ns.length-1]).padStart(2,'0'):'');
  const toc=$('.toc',d);const core=mine.filter(s=>!s.classList.contains('try')&&!s.classList.contains('how')),shown=core.slice(0,8),more=core.length-shown.length;if(toc)toc.innerHTML=shown.map(s=>'<a href="#'+s.id+'"><b>'+String(s.dataset.n).padStart(2,'0')+'</b>'+esc((t=>t.length>46?t.slice(0,45).trim()+'…':t)(($('.sh h2',s)||{textContent:''}).textContent.trim()))+'</a>').join('')+(more>0?'<a href="#'+core[8].id+'" class="more"><b>+'+more+'</b>more slides</a>':'')});
function onScroll(){
  const h=root,p=scrollY/Math.max(1,h.scrollHeight-innerHeight);prog&&prog.style.setProperty('--prog',Math.min(1,p));
  let cur=0;sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.5)cur=i});
  railA.forEach((a,i)=>a.classList.toggle('on',i===cur));
  const s=sections[cur];let sc=s;for(let i=cur;i>=0;i--){if(sections[i].dataset.n){sc=sections[i];break}}
  if(chapEl){let ch='';for(let i=cur;i>=0;i--){if(sections[i].dataset.ch){ch=sections[i].dataset.ch;break}}chapEl.innerHTML='Chapter · <span>'+esc(ch)+'</span>'}
  if(cnt)cnt.innerHTML='<b>'+String(sc.dataset.n||1).padStart(2,'0')+'</b> / '+String(total).padStart(2,'0');
  if(!reduce){
    $$('[data-speed]').forEach(el=>{const r=el.parentElement.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)return;const d=(r.top+r.height/2-innerHeight/2)*parseFloat(el.dataset.speed);el.style.transform='translate3d(0,'+d.toFixed(1)+'px,0)'});
    divs.forEach(d=>{const r=d.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;d.style.setProperty('--py',((r.top+r.height/2-innerHeight/2)/innerHeight).toFixed(3))});
    if(byeEl){const r=byeEl.getBoundingClientRect();byeEl.style.setProperty('--py',((r.top+r.height/2-innerHeight/2)/innerHeight).toFixed(3))}
  }
}
addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});addEventListener('resize',onScroll);onScroll();
/* keyboard */
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)&&e.key===' ')return;if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  const dn=['ArrowDown','ArrowRight','PageDown'],up=['ArrowUp','ArrowLeft','PageUp'];
  if(dn.includes(e.key)||up.includes(e.key)){const dir=dn.includes(e.key)?1:-1;let i=0;sections.forEach((s,k)=>{if(s.getBoundingClientRect().top<innerHeight*.4)i=k});const t=sections[Math.max(0,Math.min(sections.length-1,i+dir))];t.scrollIntoView({behavior:reduce?'auto':'smooth'});e.preventDefault()}});
/* card spotlight + tilt */
addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.card');if(c){const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px');if(!reduce&&!c.classList.contains('notilt')){const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform='perspective(900px) rotateY('+(x*6)+'deg) rotateX('+(-y*6)+'deg) translateY(-4px)'}}});
$$('.card').forEach(c=>c.addEventListener('pointerleave',()=>c.style.transform=''));
$$('.fig.tilt').forEach(f=>{f.addEventListener('pointermove',e=>{const r=f.getBoundingClientRect();f.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg');f.style.setProperty('--rx',-((e.clientY-r.top)/r.height-.5)*10+'deg')});f.addEventListener('pointerleave',()=>{f.style.setProperty('--ry','0deg');f.style.setProperty('--rx','0deg')})});
$$('.flip').forEach(f=>f.onclick=()=>{f.classList.toggle('on');if(f.classList.contains('on')&&!f._g){f._g=1}});
/* typewriter */
$$('[data-type]').forEach(el=>{const lines=JSON.parse(el.dataset.type);const b=el.querySelector('b');let li=0,ci=0,del=false;
  (function tick(){const t=lines[li];if(!del){b.textContent=t.slice(0,++ci);if(ci===t.length){del=true;return setTimeout(tick,2200)}setTimeout(tick,45)}else{b.textContent=t.slice(0,--ci);if(ci===0){del=false;li=(li+1)%lines.length;return setTimeout(tick,300)}setTimeout(tick,22)}})()});
/* hover highlight */
$$('[data-hlt]').forEach(li=>{const sl=li.closest('.slide');const code=$('.code[data-main]',sl)||$('.code',sl);if(!code)return;const set=new Set();li.dataset.hlt.split(',').forEach(p=>{const [x,y]=p.trim().split('-').map(Number);for(let i=x;i<=(isNaN(y)?x:y);i++)set.add(i)});const on=v=>$$('.ln',code).forEach((l,k)=>l.classList.toggle('hl',v&&set.has(k)));li.addEventListener('mouseenter',()=>on(true));li.addEventListener('mouseleave',()=>on(false));li.style.cursor='help'});
/* ---------- flow ---------- */
$$('.flowbox').forEach(box=>{
  const steps=$$('.flow .step',box),log=$('.log',box),code=$('.code',box),gate=$('.gatebtns',box);
  let cur=-1,vis=false,paused=0,waiting=false;const delay=+box.dataset.ms||2300;
  function addLog(spec,l=log){spec.split('||').forEach(x=>{const [k,...t]=x.split('|');const d=document.createElement('div');d.className=k;d.textContent=t.join('|');l.append(d)})}
  function set(i){cur=i;waiting=false;if(gate)gate.hidden=true;
    steps.forEach((s,k)=>{s.classList.toggle('on',k===i);s.classList.toggle('seen',k<i)});
    if(log){log.innerHTML='';steps.slice(0,i+1).forEach(s=>{if(s.dataset.log)addLog(s.dataset.log)})}
    const s=steps[i];
    if(code){$$('.ln',code).forEach(l=>l.classList.remove('hl'));if(s&&s.dataset.hl){const [a,b]=s.dataset.hl.split('-').map(Number);$$('.ln',code).forEach((l,k)=>{if(k>=a&&k<=(isNaN(b)?a:b))l.classList.add('hl')})}}
    if(s&&s.hasAttribute('data-gate')&&gate){waiting=true;gate.hidden=false}}
  function next(){if(!vis||waiting||Date.now()<paused)return;if(cur>=steps.length-1){if(box._end){box._end=0;set(0)}else box._end=1;return}set(cur+1)}
  steps.forEach(s=>{if(s.hasAttribute('data-gate'))s.dataset.g=1});if(gate){box._xid='hitl-'+$$('.flowbox').indexOf(box);reg(box._xid,5,'Approved like a boss')}
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&cur<0)set(0)}).observe(box);
  setInterval(()=>{if(!reduce)next()},delay);
  steps.forEach((s,i)=>s.addEventListener('click',()=>{paused=Date.now()+9000;set(i)}));
  box.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;
    if(a.dataset.act==='replay'){paused=0;box._end=0;steps.forEach(s=>{if(s.dataset.g)s.setAttribute('data-gate','')});set(0)}
    if(a.dataset.act==='approve'){waiting=false;gate.hidden=true;steps[cur].removeAttribute('data-gate');set(Math.min(cur+1,steps.length-1));award(box._xid,5,5,'Approved like a boss')}
    if(a.dataset.act==='reject'){gate.hidden=true;log.insertAdjacentHTML('beforeend','<div class="e">Rejected by human — action cancelled, agent stops.</div>');waiting=true;setTimeout(()=>{steps.forEach(s=>{if(s.dataset.g)s.setAttribute('data-gate','')});box._end=0;set(0)},3200)}});
});
/* ---------- scrolly (sticky stage + steps) ---------- */
$$('.scrolly').forEach(sc=>{const steps=$$('.sc-steps .step',sc),log=$('.log',sc),code=$('.code',sc),cap=$('.sc-cap b',sc);
  function set(i){steps.forEach((s,k)=>s.classList.toggle('on',k===i));if(log){log.innerHTML='';steps.slice(0,i+1).forEach(s=>{if(s.dataset.log)s.dataset.log.split('||').forEach(x=>{const [k,...t]=x.split('|');const d=document.createElement('div');d.className=k;d.style.setProperty('--d',0);d.textContent=t.join('|');log.append(d)})})}
    if(code){$$('.ln',code).forEach(l=>l.classList.remove('hl'));const s=steps[i];if(s&&s.dataset.hl){const [a,b]=s.dataset.hl.split('-').map(Number);$$('.ln',code).forEach((l,k)=>{if(k>=a&&k<=(isNaN(b)?a:b))l.classList.add('hl')})}}
    if(cap)cap.textContent=(i+1)+' / '+steps.length}
  const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)set(steps.indexOf(e.target))}),{rootMargin:'-42% 0px -42% 0px'});steps.forEach(s=>io2.observe(s));set(0)});
/* ---------- Course-1 style explainers ---------- */
const rng=spec=>{const o=new Set();String(spec||'').split(',').forEach(p=>{p=p.trim();if(!p)return;const [a,b]=p.split('-').map(Number);for(let i=a;i<=(isNaN(b)?a:b);i++)o.add(i)});return o};
function lightLines(code,spec,dim){const L=$$('.ln',code),set=rng(spec);L.forEach((l,k)=>{l.classList.toggle('hl',set.has(k));l.classList.toggle('dim',!!dim&&set.size>0&&!set.has(k))});
  const first=L.find((l,k)=>set.has(k)),pre=$('pre',code);if(first&&pre&&pre.scrollHeight>pre.clientHeight+4){pre.scrollTo({top:Math.max(0,first.offsetTop-pre.clientHeight/3),behavior:reduce?'auto':'smooth'})}}
function xpDone(el,pts){const id=el.dataset.xpid;if(!id||el._done)return;el._done=1;award(id,pts,pts,el.dataset.title)}
/* How it works: sticky coloured bar, steps light their segment (Course-1 slide 10) */
$$('.hw').forEach(el=>{const segs=$$('.seg',el),steps=$$('.steps .step',el),nm=$('.sc-caption .scn',el),ct=$('.sc-caption .ct',el);reg(el.dataset.xpid,5,el.dataset.title);el._seen=new Set();
  const o=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const k=+e.target.dataset.k;
    steps.forEach(s=>s.classList.toggle('on',+s.dataset.k===k));segs.forEach(s=>s.classList.toggle('on',+s.dataset.k===k));
    nm.innerHTML='<b>'+esc(e.target.dataset.nm.replace(/<[^>]+>/g,''))+'</b> '+(segs[k]?esc(segs[k].textContent):'');ct.textContent=(k+1)+' / '+steps.length;
    el._seen.add(k);if(el._seen.size===steps.length)xpDone(el,5)}),{rootMargin:'-40% 0px -40% 0px'});steps.forEach(s=>o.observe(s))});
/* Code walkthrough: steps highlight code lines + diagram nodes (Course-1 slide 18) */
$$('.cw').forEach(el=>{const steps=$$('.cw-step',el),code=$('.cw-code',el),cap=$('.ds-cap .cap',el),ct=$('.ds-cap .ct',el),nodes=$$('.cw-tree .nd',el),eds=$$('.cw-tree .eds path',el);reg(el.dataset.xpid,5,el.dataset.title);el._seen=new Set();
  function set(i){const s=steps[i];steps.forEach(x=>x.classList.toggle('on',x===s));lightLines(code,s.dataset.lines,true);
    const on=new Set((s.dataset.nodes||'').split(',').filter(Boolean));nodes.forEach(n=>{n.classList.toggle('on',on.has(n.dataset.n));n.classList.toggle('off',on.size>0&&!on.has(n.dataset.n))});
    eds.forEach(p=>{const [a,b]=p.dataset.e.split('>');p.classList.toggle('on',on.has(a)&&on.has(b))});
    cap.textContent=s.dataset.cap;ct.textContent=(i+1)+' / '+steps.length;el._seen.add(i);if(el._seen.size===steps.length)xpDone(el,5)}
  const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)set(steps.indexOf(e.target))}),{rootMargin:'-45% 0px -45% 0px'});steps.forEach(s=>o.observe(s));
  steps.forEach((s,i)=>s.addEventListener('click',()=>set(i)));requestAnimationFrame(()=>set(0))});
/* Run the code (Course-1 slide 20) */
$$('.rc').forEach(el=>{const btn=$('.rc-btn',el),out=$('.rc-out',el);reg(el.dataset.xpid,5,el.dataset.title);
  btn.addEventListener('click',()=>{out.classList.remove('ran');void out.offsetWidth;out.classList.add('ran');$('span',btn).textContent='Run again';xpDone(el,5)})});
/* Linked code: a chip lights the lines that implement it (Course-1 slide 27) */
$$('.lc').forEach(el=>{const chips=$$('.lc-chip',el),code=$('.lc-code',el);reg(el.dataset.xpid,5,el.dataset.title);el._seen=new Set();
  const pick=(c,stick)=>{chips.forEach(x=>x.classList.toggle('on',x===c));lightLines(code,c?c.dataset.lines:'',true);if(c&&stick){el._seen.add(c.dataset.lk);if(el._seen.size===chips.length)xpDone(el,5)}};
  chips.forEach(c=>{c.addEventListener('click',()=>{el._pin=c;pick(c,true)});c.addEventListener('mouseenter',()=>pick(c,false));c.addEventListener('mouseleave',()=>pick(el._pin||null,false))})});
/* tabs */
$$('.tabs').forEach(t=>{const bs=$$('button',t);const panes=$$(t.dataset.panes?'#'+t.dataset.panes+' .pane':'.pane',t.parentElement);bs.forEach((b,i)=>b.onclick=()=>{bs.forEach((x,k)=>x.classList.toggle('on',k===i));panes.forEach((p,k)=>p.classList.toggle('on',k===i))})});
/* ---------- demos ---------- */
const D={};
D.orbit=el=>{
  const nodes=JSON.parse(el.dataset.nodes),desc=JSON.parse(el.dataset.desc),end=el.dataset.end||'Goal completed ✓';
  const R=140,C=200,ang=[-90,30,150].map(a=>a*Math.PI/180),pos=ang.map(a=>[C+R*Math.cos(a),C+R*Math.sin(a)]);
  el.innerHTML='<div class="orbit"><svg viewBox="0 0 400 400"><circle class="ring" cx="200" cy="200" r="140"/>'+pos.map((p,i)=>'<g class="nd" data-i="'+i+'" transform="translate('+p[0]+','+p[1]+')"><circle r="52"/><text y="-4" font-size="30">'+nodes[i][0]+'</text><text y="24">'+nodes[i][1]+'</text></g>').join('')+'<text class="core" x="200" y="196">loop</text><text class="core" id="lc" x="200" y="216">0</text><circle id="dt" r="9" fill="var(--sun)" stroke="#fff" stroke-width="3"/></svg></div><div class="stat-line"></div><div class="ctl" style="justify-content:center"><button class="btn ghost" data-r0>↻ Restart loop</button></div>';
  const g=[...el.querySelectorAll('.nd')],dt=el.querySelector('#dt'),line=el.querySelector('.stat-line'),lc=el.querySelector('#lc');
  let a=ang[0],target=a,idx=0,loops=0,vis=false;
  const place=()=>{dt.setAttribute('cx',C+R*Math.cos(a));dt.setAttribute('cy',C+R*Math.sin(a))};place();
  function go(i){idx=i;g.forEach((n,k)=>n.classList.toggle('on',k===i));line.textContent=desc[i];target=ang[i]+Math.PI*2*Math.round((a-ang[i])/(Math.PI*2));if(target<a-.01)target+=Math.PI*2;if(target-a<.3)target+=Math.PI*2}
  go(0);(function f(){requestAnimationFrame(f);if(Math.abs(target-a)>.002){a+=(target-a)*.07;place()}})();
  setInterval(()=>{if(!vis)return;let n=(idx+1)%3;if(n===0){loops++;lc.textContent=loops;if(loops%3===0){line.textContent=end;g.forEach(x=>x.classList.remove('on'));setTimeout(()=>go(0),2200);return}}go(n)},2600);
  g.forEach((n,i)=>n.onclick=()=>go(i));el.querySelector('[data-r0]').onclick=()=>{loops=0;lc.textContent=0;go(0)};
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(el);
};
D.vector=el=>{reg('vec-play',5,'Vector explorer');
  el.innerHTML='<canvas width="760" height="440"></canvas><div class="stat" id="vr"></div><p class="cap">Drag the ★ query vector — the smaller the angle, the higher the cosine similarity.</p>';
  const cv=el.querySelector('canvas'),ctx=cv.getContext('2d'),W=760,H=440,O=[70,H-50],Sx=330;
  const words=[['dog',64,.82,'#1D8CD0'],['puppy',69,.78,'#1D8CD0'],['cat',57,.86,'#1D8CD0'],['kitten',61,.7,'#1D8CD0'],['car',22,.9,'#FF7A45'],['truck',27,.78,'#FF7A45'],['bus',17,.7,'#FF7A45'],['pizza',41,.86,'#12a150'],['pasta',46,.74,'#12a150'],['bread',36,.66,'#12a150']].map(([w,a,l,c])=>({w,c,x:Math.cos(a*Math.PI/180)*l,y:Math.sin(a*Math.PI/180)*l}));
  let q={x:Math.cos(66*Math.PI/180)*.9,y:Math.sin(66*Math.PI/180)*.9},drag=false;
  const P=v=>[O[0]+v.x*Sx*1.4,O[1]-v.y*Sx],cos=(a,b)=>(a.x*b.x+a.y*b.y)/(Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y));
  function draw(){ctx.clearRect(0,0,W,H);ctx.strokeStyle=css('--line');ctx.lineWidth=1;for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(O[0]+i*70,O[1]);ctx.lineTo(O[0]+i*70,20);ctx.stroke();ctx.beginPath();ctx.moveTo(O[0],O[1]-i*40);ctx.lineTo(W-20,O[1]-i*40);ctx.stroke()}
    const sc=words.map(w=>({...w,s:cos(q,w)})).sort((a,b)=>b.s-a.s),top=sc.slice(0,3).map(w=>w.w);
    sc.forEach(w=>{const p=P(w),isT=top.includes(w.w);ctx.strokeStyle=w.c;ctx.globalAlpha=isT?.9:.25;ctx.lineWidth=isT?2.5:1.5;ctx.beginPath();ctx.moveTo(...O);ctx.lineTo(...p);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle=w.c;ctx.beginPath();ctx.arc(p[0],p[1],isT?8:5,0,7);ctx.fill();ctx.fillStyle=css('--ink');ctx.font=(isT?'700 ':'500 ')+'14px DM Sans,sans-serif';ctx.fillText(w.w,p[0]+11,p[1]+5)});
    const qp=P(q);ctx.strokeStyle=css('--sun');ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(...O);ctx.lineTo(...qp);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=css('--sun');ctx.font='28px sans-serif';ctx.fillText('★',qp[0]-14,qp[1]+10);
    const b=sc[0],a1=Math.atan2(q.y,q.x*1.4),a2=Math.atan2(b.y,b.x*1.4);ctx.strokeStyle='#d93a4a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(O[0],O[1],70,-Math.max(a1,a2),-Math.min(a1,a2));ctx.stroke();
    el.querySelector('#vr').innerHTML=sc.slice(0,3).map((w,i)=>'<div class="'+(i===0?'good':'')+'"><small>#'+(i+1)+' nearest · '+w.w+'</small><b>'+w.s.toFixed(3)+'</b></div>').join('')+'<div><small>Top K = 3</small><b>cos θ</b></div>'}
  const at=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;q={x:Math.max(.02,(x-O[0])/(Sx*1.4)),y:Math.max(.02,(O[1]-y)/Sx)};draw();if(!el._a){el._a=1;award('vec-play',5,5,'Vector explorer')}};
  cv.onpointerdown=e=>{drag=true;cv.setPointerCapture(e.pointerId);at(e)};cv.onpointermove=e=>drag&&at(e);cv.onpointerup=()=>drag=false;draw();addEventListener('themechange',draw);
};
D.nxm=el=>{reg('nxm-play',5,'Spotted the N×M explosion');
  el.innerHTML='<div class="tabs"><button class="on" data-m="0">Point-to-point (NxM)</button><button data-m="1">With MCP (N+M)</button></div><canvas width="760" height="360" style="margin-top:14px"></canvas><div class="rng"><span>N agents</span><input type="range" min="1" max="8" value="4" id="n"><output>4</output></div><div class="rng"><span>M data sources</span><input type="range" min="1" max="8" value="5" id="m"><output>5</output></div><div class="stat"><div class="bad"><small>Custom integrations to maintain</small><b id="a">20</b></div><div class="good"><small>With one standard protocol</small><b id="b">9</b></div></div>';
  const cv=el.querySelector('canvas'),ctx=cv.getContext('2d'),W=760,H=360;let mode=0;const rn=el.querySelector('#n'),rm=el.querySelector('#m');const yy=(i,n)=>H*(i+1)/(n+1);
  function draw(){const n=+rn.value,m=+rm.value;rn.nextElementSibling.textContent=n;rm.nextElementSibling.textContent=m;el.querySelector('#a').textContent=n*m;el.querySelector('#b').textContent=n+m;
    ctx.clearRect(0,0,W,H);const xs=[110,W-110],hx=W/2;
    if(mode===0){ctx.strokeStyle='rgba(217,58,74,.4)';ctx.lineWidth=1.5;for(let i=0;i<n;i++)for(let j=0;j<m;j++){ctx.beginPath();ctx.moveTo(xs[0],yy(i,n));ctx.lineTo(xs[1],yy(j,m));ctx.stroke()}}
    else{ctx.strokeStyle='rgba(18,161,80,.75)';ctx.lineWidth=2.5;for(let i=0;i<n;i++){ctx.beginPath();ctx.moveTo(xs[0],yy(i,n));ctx.lineTo(hx,H/2);ctx.stroke()}for(let j=0;j<m;j++){ctx.beginPath();ctx.moveTo(hx,H/2);ctx.lineTo(xs[1],yy(j,m));ctx.stroke()}
      ctx.fillStyle='#0C4E8F';ctx.beginPath();ctx.roundRect(hx-58,H/2-26,116,52,16);ctx.fill();ctx.fillStyle='#fff';ctx.font='700 18px Sora,sans-serif';ctx.textAlign='center';ctx.fillText('MCP',hx,H/2+6)}
    ctx.textAlign='center';for(let i=0;i<n;i++){ctx.fillStyle='#1D8CD0';ctx.beginPath();ctx.arc(xs[0],yy(i,n),15,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='14px sans-serif';ctx.fillText('🤖',xs[0],yy(i,n)+5)}
    for(let j=0;j<m;j++){ctx.fillStyle='#F7B500';ctx.beginPath();ctx.arc(xs[1],yy(j,m),15,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='14px sans-serif';ctx.fillText('🗄\uFE0F',xs[1],yy(j,m)+5)}
    ctx.fillStyle=css('--muted');ctx.font='600 13px DM Sans,sans-serif';ctx.fillText('AGENTS',xs[0],22);ctx.fillText('DATA SOURCES',xs[1],22)}
  rn.oninput=rm.oninput=()=>{draw();if(!el._a&&mode===1&&+rn.value*+rm.value>=30){el._a=1;award('nxm-play',5,5,'Spotted the N×M explosion')}};
  el.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{mode=+b.dataset.m;el.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));draw()});draw();addEventListener('themechange',draw);
};
D.chunk=el=>{reg('chunk-play',5,'Chunk tinkerer');
  const txt=el.dataset.text.split(/\s+/);
  el.innerHTML='<div class="chunks" style="font-size:16px"></div><div class="rng"><span>Chunk size (words)</span><input type="range" min="8" max="60" value="30" id="cs"><output></output></div><div class="rng"><span>Overlap (words)</span><input type="range" min="0" max="20" value="6" id="ov"><output></output></div><div class="stat"><div><small>Chunks created</small><b id="cn">0</b></div><div><small>Words duplicated by overlap</small><b id="cd">0</b></div></div>';
  const cols=['#d9ecff','#ffeccc','#dcf5e6','#efe0ff'],cs=el.querySelector('#cs'),ov=el.querySelector('#ov'),box=el.querySelector('.chunks');
  function draw(){let s=+cs.value,o=Math.min(+ov.value,s-2);cs.nextElementSibling.textContent=s;ov.nextElementSibling.textContent=o;const starts=[];for(let i=0;i<txt.length;i+=s-o){starts.push(i);if(i+s>=txt.length)break}
    box.innerHTML=txt.map((w,i)=>{let ci=-1,dup=false;starts.forEach((st,k)=>{if(i>=st&&i<st+s){if(ci<0)ci=k;else dup=true}});return '<span style="background:'+cols[ci%4]+';'+(dup?'border-bottom:3px solid #F7B500;':'')+(starts.includes(i)?'margin-left:10px;border-left:3px solid #0C4E8F;padding-left:4px;':'')+'">'+w+'</span> '}).join('');
    el.querySelector('#cn').textContent=starts.length;el.querySelector('#cd').textContent=txt.filter((w,i)=>{let c=0;starts.forEach(st=>{if(i>=st&&i<st+s)c++});return c>1}).length}
  cs.oninput=ov.oninput=()=>{draw();if(!el._a){el._a=1;award('chunk-play',5,5,'Chunk tinkerer')}};draw();
};
D.win=el=>{reg('win-play',5,'Forgetful agent discovered');
  const M=[['user','Hi, I\'m Alex.'],['agent','Nice to meet you, Alex!'],['user','I prefer window seats.'],['agent','Noted — window seats.'],['user','Book me a flight to Berlin.'],['agent','Which day?'],['user','Next Monday, under €300.'],['agent','Searching flights…']];
  el.innerHTML='<div class="rng"><span>Window size N</span><input type="range" min="1" max="8" value="4"><output></output></div><div class="msgs"></div><div class="bar"><i></i></div><p class="cap">Window Buffer Memory keeps only the last N messages — older turns are dropped so the context window never overflows. Set N=2 and ask yourself: does the agent still remember Alex\'s seat preference?</p>';
  const r=el.querySelector('input'),box=el.querySelector('.msgs'),b=el.querySelector('.bar i');
  function draw(){const n=+r.value;r.nextElementSibling.textContent=n;box.innerHTML=M.map(([w,t],i)=>'<div class="'+(i>=M.length-n?'keep':'drop')+'"><b>'+w+'</b>'+t+'</div>').join('');b.style.width=(n/M.length*100)+'%'}
  r.oninput=()=>{draw();if(!el._a&&+r.value<=2){el._a=1;award('win-play',5,5,'Forgetful agent discovered')}};draw();
};
D.validate=el=>{reg('validate-play',5,'Schema breaker');
  el.innerHTML='<h4>Try it: the backend validates what the LLM sends against the schema</h4><textarea class="in-json" spellcheck="false"></textarea><div class="ctl"><button class="btn ghost" data-s="0">✓ valid call</button><button class="btn ghost" data-s="1">✗ bad enum</button><button class="btn ghost" data-s="2">✗ missing required</button></div><div class="res"></div>';
  const ta=el.querySelector('textarea'),res=el.querySelector('.res');
  const ex=['{\n  "status": "open",\n  "created_at": "2026-03-14"\n}','{\n  "status": "finished",\n  "created_at": "2026-03-14"\n}','{\n  "status": "closed"\n}'];let bad=0;
  function chk(){let o;try{o=JSON.parse(ta.value)}catch(e){res.className='res bad';res.textContent='Invalid JSON → error returned to the LLM: '+e.message;return}
    const er=[];['status','created_at'].forEach(k=>{if(!(k in o))er.push('Missing required field "'+k+'"')});
    if('status' in o&&!['open','closed','pending'].includes(o.status))er.push('"status" must be one of: open, closed, pending');
    if('created_at' in o&&!/^\d{4}-\d{2}-\d{2}/.test(String(o.created_at)))er.push('"created_at" must be an ISO 8601 date');
    if(er.length){bad++;res.className='res bad';res.textContent='✗ Rejected before execution → '+er.join(' · ')+' — the LLM can read this and self-correct.';if(bad>=2)award('validate-play',5,5,'Schema breaker')}else{res.className='res ok';res.textContent='✓ Valid — tool executes safely.'}}
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ta.value=ex[b.dataset.s];chk()});ta.oninput=chk;ta.value=ex[0];chk();bad=0;
};
D.pipe=el=>{
  const nodes=JSON.parse(el.dataset.nodes);
  el.innerHTML='<div class="pipe">'+nodes.map((n,i)=>(i?'<div class="ar"><i></i></div>':'')+'<div class="nd">'+n[0]+'<small>'+n[1]+'</small></div>').join('')+'</div>';
  const nd=[...el.querySelectorAll('.nd')],ar=[...el.querySelectorAll('.ar')];let i=0,vis=false;
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(el);
  setInterval(()=>{if(!vis)return;i=(i+1)%(nd.length+1);nd.forEach((n,k)=>n.classList.toggle('on',k===i-1));ar.forEach((a,k)=>a.classList.toggle('on',k<i-1))},1300);
};
/* ---------- Course 13 demos ---------- */
D.pixels=el=>{reg('px-play',5,'Pixel peeper');
  el.innerHTML='<div class="px"><canvas width="320" height="240"></canvas><div class="px-side"><div class="px-sw"></div><div class="px-v mono">Hover the image</div><label class="mono small">Resolution <input type="range" min="0" max="3" value="1" step="1"></label><div class="px-n mono small"></div></div></div>';
  const cv=$('canvas',el),x=cv.getContext('2d'),rg=$('input',el),sw=$('.px-sw',el),v=$('.px-v',el),nn=$('.px-n',el);
  const src=document.createElement('canvas');src.width=320;src.height=240;const s=src.getContext('2d');
  const g=s.createLinearGradient(0,0,0,240);g.addColorStop(0,'#BFE3FF');g.addColorStop(1,'#E9F4FF');s.fillStyle=g;s.fillRect(0,0,320,240);
  s.fillStyle='#8AA4BE';s.fillRect(0,190,320,50);
  s.fillStyle='#C58B4E';s.beginPath();s.moveTo(70,90);s.lineTo(230,80);s.lineTo(250,200);s.lineTo(60,205);s.closePath();s.fill();
  s.fillStyle='#A86F38';s.beginPath();s.moveTo(70,90);s.lineTo(105,70);s.lineTo(150,95);s.lineTo(110,118);s.closePath();s.fill();
  s.fillStyle='#E9D9A6';s.fillRect(138,84,26,118);s.fillStyle='#F7B500';s.fillRect(170,150,62,26);s.fillStyle='#3A2B00';s.font='bold 12px sans-serif';s.fillText('FRAGILE',176,168);
  s.strokeStyle='#5A3A18';s.lineWidth=3;s.beginPath();s.moveTo(76,112);s.lineTo(96,128);s.lineTo(88,146);s.stroke();
  const sizes=[4,8,16,40];let px=sizes[1];
  function draw(){x.imageSmoothingEnabled=false;x.clearRect(0,0,320,240);const w=320/px*4|0,h=240/px*4|0;const t=document.createElement('canvas');t.width=Math.max(1,320/px|0);t.height=Math.max(1,240/px|0);t.getContext('2d').drawImage(src,0,0,t.width,t.height);x.drawImage(t,0,0,320,240);
    nn.textContent=t.width+' × '+t.height+' pixels × 3 = '+(t.width*t.height*3).toLocaleString('en')+' numbers';el._t=t}
  rg.oninput=()=>{px=sizes[3-+rg.value];draw();if(!el._a){el._a=1;award('px-play',5,5,'Pixel peeper')}};
  cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect(),t=el._t,ix=Math.floor((e.clientX-r.left)/r.width*t.width),iy=Math.floor((e.clientY-r.top)/r.height*t.height);const d=t.getContext('2d').getImageData(ix,iy,1,1).data;sw.style.background='rgb('+d[0]+','+d[1]+','+d[2]+')';v.innerHTML='pixel ('+ix+', '+iy+')<br><b style="color:#d33">R '+d[0]+'</b> · <b style="color:#1a9b4b">G '+d[1]+'</b> · <b style="color:#1D6FC0">B '+d[2]+'</b>';
    draw();x.strokeStyle='#F7B500';x.lineWidth=2;const cw=320/t.width,ch=240/t.height;x.strokeRect(ix*cw,iy*ch,cw,ch);if(!el._b){el._b=1;setTimeout(()=>{if(!el._a){el._a=1;award('px-play',5,5,'Pixel peeper')}},2500)}});
  rg.value=2;px=sizes[1];draw()};
D.cvtasks=el=>{reg('cv-play',5,'Four ways to look');const T={cls:'Classification',det:'Detection',seg:'Segmentation',ocr:'OCR'};el._seen=new Set();
  el.innerHTML='<div class="cvt"><div class="cvt-btns">'+Object.entries(T).map(([k,v])=>'<button type="button" data-t="'+k+'">'+v+'</button>').join('')+'</div><svg viewBox="0 0 400 260" class="cvt-svg"><rect width="400" height="260" fill="#E9F4FF"/><rect y="205" width="400" height="55" fill="#8AA4BE"/>'+
  '<path d="M95 95 L285 85 L305 210 L85 215 Z" fill="#C58B4E"/><path d="M95 95 L135 72 L185 100 L140 124 Z" fill="#A86F38"/><rect x="178" y="90" width="28" height="122" fill="#E9D9A6"/><rect x="215" y="160" width="70" height="28" rx="3" fill="#F7B500"/><text x="250" y="179" font-size="13" font-weight="700" text-anchor="middle" fill="#3A2B00">FRAGILE</text><text x="120" y="196" font-size="11" fill="#5A3A18" font-family="monospace">#RO-48213</text><path d="M100 118 L122 135 L112 154" stroke="#5A3A18" stroke-width="3" fill="none"/>'+
  '<g class="ov cls"><rect x="12" y="12" width="210" height="34" rx="8" fill="#05284D"/><text x="24" y="34" font-size="14" fill="#fff" font-weight="700">damaged parcel · 0.94</text></g>'+
  '<g class="ov det" fill="none" stroke-width="2.5"><rect x="80" y="66" width="232" height="154" stroke="#F7B500" stroke-dasharray="6 4"/><rect x="210" y="155" width="80" height="38" stroke="#2EB7E0" stroke-dasharray="6 4"/><rect x="90" y="108" width="40" height="52" stroke="#E8615A" stroke-dasharray="6 4"/><text x="82" y="60" font-size="12" fill="#B07D00" stroke="none" font-weight="700">parcel 0.97</text><text x="214" y="208" font-size="11" fill="#0d7fa6" stroke="none" font-weight="700">label 0.91</text><text x="60" y="104" font-size="11" fill="#c0392b" stroke="none" font-weight="700">damage 0.83</text></g>'+
  '<g class="ov seg"><path d="M95 95 L285 85 L305 210 L85 215 Z" fill="#2EB7E0" fill-opacity=".45"/><path d="M95 95 L135 72 L185 100 L140 124 Z" fill="#E8615A" fill-opacity=".6"/><text x="300" y="80" font-size="12" font-weight="700" fill="#0d7fa6">parcel pixels</text><text x="20" y="80" font-size="12" font-weight="700" fill="#c0392b">crushed corner</text></g>'+
  '<g class="ov ocr"><rect x="212" y="158" width="76" height="32" fill="none" stroke="#9DBF3A" stroke-width="2.5"/><rect x="114" y="184" width="70" height="16" fill="none" stroke="#9DBF3A" stroke-width="2.5"/><rect x="12" y="12" width="250" height="34" rx="8" fill="#05284D"/><text x="24" y="34" font-size="13" fill="#9FE0A0" font-family="monospace">"FRAGILE", "#RO-48213"</text></g></svg><p class="cvt-cap mono small">Pick a task to see what it returns.</p></div>';
  const bs=$$('button',el),cap=$('.cvt-cap',el),C={cls:'One label for the whole image, with a confidence.',det:'A box + label + confidence for every object it finds.',seg:'A mask: exactly which pixels belong to which object.',ocr:'The text it can read, with where it found it.'};
  bs.forEach(b=>b.onclick=()=>{const k=b.dataset.t;bs.forEach(x=>x.classList.toggle('on',x===b));$$('.ov',el).forEach(o=>o.classList.toggle('show',o.classList.contains(k)));cap.textContent=T[k]+': '+C[k];el._seen.add(k);if(el._seen.size===4&&!el._a){el._a=1;award('cv-play',5,5,'Four ways to look')}})};
D.lexicon=el=>{reg('lex-play',5,'Fooled the word list');
  const L={great:2,love:2,good:1,fast:1,perfect:2,nice:1,happy:2,amazing:3,impressive:2,thanks:1,broken:-2,late:-1,bad:-2,hate:-2,delay:-1,worst:-3,slow:-1,crushed:-2,angry:-2,unacceptable:-3};
  const P=[['Fast delivery, the box was perfect!','positive'],['Great, another delay. Just what I needed.','negative (sarcasm)'],['Not bad at all, I love it!','positive (negation)'],['Wow. Two weeks for a phone case. Impressive.','negative (sarcasm)']];
  el.innerHTML='<div class="lex"><div class="lex-p">'+P.map((p,i)=>'<button type="button" data-i="'+i+'">'+esc(p[0])+'</button>').join('')+'</div><input type="text" class="lex-in" placeholder="…or type your own review" maxlength="160"><div class="lex-w"></div><div class="lex-r"></div></div>';
  const inp=$('.lex-in',el),w=$('.lex-w',el),r=$('.lex-r',el);
  function run(t,truth){const ws=t.split(/(\s+)/);let sc=0;w.innerHTML=ws.map(x=>{const k=x.toLowerCase().replace(/[^a-z]/g,''),v=L[k]||0;sc+=v;return v?'<mark class="'+(v>0?'p':'n')+'">'+esc(x)+'<sup>'+(v>0?'+':'')+v+'</sup></mark>':esc(x)}).join('');
    const lab=sc>0?'positive':sc<0?'negative':'neutral';r.innerHTML='Word-list score <b>'+(sc>0?'+':'')+sc+'</b> → <b>'+lab+'</b>'+(truth?' · real meaning: <b>'+truth+'</b> '+(truth.startsWith(lab)?'<span class="ok">✓</span>':'<span class="bad">✗ fooled</span>'):'');
    if(truth&&!truth.startsWith(lab)&&!el._a){el._a=1;award('lex-play',5,5,'Fooled the word list')}}
  $$('.lex-p button',el).forEach(b=>b.onclick=()=>{const p=P[+b.dataset.i];inp.value=p[0];run(p[0],p[1])});inp.oninput=()=>run(inp.value,null);run(P[0][0],P[0][1])};
/* ---------- GAMES ---------- */
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const head=(el,c,extra='')=>'<div class="gh"><span class="gt">'+c.kind+'</span><h4>'+esc(c.title)+'</h4><span class="score">'+extra+'</span></div>';
function finish(el,c,pts,max,msg){const g=el.querySelector('.gbody');award(c.id,pts,max,c.title);if(pts>=max*.6)confetti(90,.5,.6);
  g.innerHTML='<div class="done"><div class="big">'+pts+' / '+max+' XP</div><p>'+msg+'</p><button class="btn sun" data-again>↻ Play again</button></div>';g.querySelector('[data-again]').onclick=()=>D[el.dataset.game](el,true)}
D.quiz=(el)=>{const c=JSON.parse(el.dataset.cfg);c.kind='Quiz';const per=c.pts||5,max=per*c.qs.length;reg(c.id,max,c.title);let i=0,pts=0;
  el.classList.add('game');el.innerHTML=head(el,c,'<span class="sc">0 XP</span>')+'<div class="gbody"></div>';const g=el.querySelector('.gbody'),sc=el.querySelector('.sc');
  function show(){const q0=c.qs[i];const ord=shuffle(q0.o.map((_,k)=>k));const q={...q0,o:ord.map(k=>q0.o[k]),a:ord.indexOf(q0.a)};g.innerHTML='<div class="prog"><i style="width:'+(i/c.qs.length*100)+'%"></i></div><div class="q">'+(i+1)+'/'+c.qs.length+' · '+q.q+'</div><div class="opts">'+q.o.map((o,k)=>'<button class="opt" data-k="'+k+'">'+o+'</button>').join('')+'</div><div class="why" hidden></div>';
    g.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;g.querySelectorAll('.opt').forEach(x=>x.disabled=true);g.querySelectorAll('.opt')[q.a].classList.add('ok');if(k===q.a)pts+=per;else b.classList.add('no');sc.textContent=pts+' XP';
      const w=g.querySelector('.why');w.hidden=false;w.innerHTML=(k===q.a?'<b>Correct!</b> ':'<b>Not quite.</b> ')+(q.why||'')+'<div class="ctl"><button class="btn sun" data-nx>'+(i+1<c.qs.length?'Next →':'Finish')+'</button></div>';
      w.querySelector('[data-nx]').onclick=()=>{i++;if(i<c.qs.length)show();else finish(el,c,pts,max,pts===max?'Perfect run. The agent would trust you with production.':pts>=max*.6?'Solid! Replay to hit a perfect score.':'Good start — replay and aim higher.')}})}
  show()};
D.swipe=(el)=>{const c=JSON.parse(el.dataset.cfg);c.kind='Swipe';const per=c.pts||3,max=per*c.cards.length;reg(c.id,max,c.title);let i=0,pts=0;const cards=shuffle(c.cards);
  el.classList.add('game');el.innerHTML=head(el,c,'<span class="sc">0 XP</span>')+'<div class="gbody"></div>';const g=el.querySelector('.gbody'),sc=el.querySelector('.sc');
  function show(){const k=cards[i];g.innerHTML='<div class="prog"><i style="width:'+(i/cards.length*100)+'%"></i></div><p style="text-align:center;color:var(--on-deep-muted);margin:0 0 8px">'+(c.prompt||'')+'</p><div class="swipe-card">'+k.t+(k.sub?'<small>'+k.sub+'</small>':'')+'</div><div class="opts two"><button class="opt" data-a="0">← '+esc(c.labels[0])+'</button><button class="opt" data-a="1">'+esc(c.labels[1])+' →</button></div><div class="why" hidden></div>';
    const card=g.querySelector('.swipe-card');
    const ans=a=>{if(g._lock)return;g._lock=1;const ok=a===k.a;card.classList.add(ok?'ok':'no');if(ok)pts+=per;sc.textContent=pts+' XP';const w=g.querySelector('.why');w.hidden=false;w.innerHTML=(ok?'<b>Yes!</b> ':'<b>Oops.</b> ')+(k.why||'');setTimeout(()=>{g._lock=0;i++;if(i<cards.length)show();else finish(el,c,pts,max,pts===max?'Flawless sorting!':'Nice. Replay for a perfect sort.')},ok?900:1700)};
    g.querySelectorAll('.opt').forEach(b=>b.onclick=()=>ans(+b.dataset.a));g._ans=ans;
    let sx=null;card.addEventListener('pointerdown',e=>sx=e.clientX);card.addEventListener('pointerup',e=>{if(sx==null)return;const d=e.clientX-sx;sx=null;if(Math.abs(d)>50)ans(d>0?1:0)})}
  if(el._key)removeEventListener('keydown',el._key);el._key=e=>{if(!isVis(el)||!g._ans||!g.isConnected)return;if(e.key==='a'||e.key==='A')g._ans(0);if(e.key==='d'||e.key==='D')g._ans(1)};addEventListener('keydown',el._key);show()};
function isVis(el){const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}
D.sort=(el)=>{const c=JSON.parse(el.dataset.cfg);c.kind='Order';const n=c.items.length,max=c.pts||n*3;reg(c.id,max,c.title);let pos=0,pts=max,miss=0;
  el.classList.add('game');el.innerHTML=head(el,c,'<span class="sc">mistakes 0</span>')+'<p style="margin:0 0 6px;color:var(--on-deep-muted)">'+c.prompt+'</p><div class="gbody"></div>';const g=el.querySelector('.gbody'),sc=el.querySelector('.sc');
  g.innerHTML='<div class="sortbox">'+c.items.map((_,k)=>'<div class="slot"><i>'+(k+1)+'</i><span></span></div>').join('')+'</div><div class="pool">'+shuffle(c.items.map((t,k)=>[t,k])).map(([t,k])=>'<button data-k="'+k+'">'+t+'</button>').join('')+'</div>';
  const slots=[...g.querySelectorAll('.slot')];
  g.querySelectorAll('.pool button').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(k===pos){const s=slots[pos];s.classList.add('filled','ok');s.querySelector('span').innerHTML=b.innerHTML;b.disabled=true;pos++;if(pos===n)setTimeout(()=>finish(el,c,Math.max(Math.round(max*.4),max-miss*Math.ceil(max/n/2)),max,miss===0?'Perfect order — zero mistakes!':'Ordered! '+miss+' misstep'+(miss>1?'s':'')+' along the way.'),500)}else{miss++;sc.textContent='mistakes '+miss;b.style.animation='shake .4s';setTimeout(()=>b.style.animation='',420)}})};
D.match=(el)=>{const c=JSON.parse(el.dataset.cfg);c.kind='Match';const n=c.pairs.length,max=c.pts||n*3;reg(c.id,max,c.title);let sel=null,done=0,miss=0;
  el.classList.add('game');el.innerHTML=head(el,c,'<span class="sc">0 / '+n+'</span>')+'<p style="margin:0 0 10px;color:var(--on-deep-muted)">'+c.prompt+'</p><div class="gbody"></div>';const g=el.querySelector('.gbody'),sc=el.querySelector('.sc');
  const L=c.pairs.map((p,k)=>[p[0],k]),R=shuffle(c.pairs.map((p,k)=>[p[1],k]));
  g.innerHTML='<div class="match">'+L.map((l,k)=>'<button data-s="l" data-k="'+l[1]+'">'+l[0]+'</button><button data-s="r" data-k="'+R[k][1]+'">'+R[k][0]+'</button>').join('')+'</div>';
  g.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.classList.contains('done'))return;
    if(!sel||sel.dataset.s===b.dataset.s){g.querySelectorAll('button.sel').forEach(x=>x.classList.remove('sel'));if(sel===b){sel=null;return}sel=b;b.classList.add('sel');return}
    if(sel.dataset.k===b.dataset.k){[sel,b].forEach(x=>{x.classList.remove('sel');x.classList.add('done')});sel=null;done++;sc.textContent=done+' / '+n;if(done===n)setTimeout(()=>finish(el,c,Math.max(Math.round(max*.4),max-miss),max,miss===0?'All matched without a single miss.':'Matched all '+n+' with '+miss+' miss'+(miss>1?'es':'')+'.'),400)}
    else{miss++;[sel,b].forEach(x=>{x.classList.add('no');setTimeout(()=>x.classList.remove('no','sel'),420)});sel=null}})};
D.lab=(el)=>{const c=JSON.parse(el.dataset.cfg);c.kind='Lab';const goods=c.opts.filter(o=>o.good).length,max=c.pts||goods*3+3;reg(c.id,max,c.title);
  el.classList.add('game');el.innerHTML=head(el,c,'')+'<p style="margin:0 0 6px;color:var(--on-deep-muted)">'+c.prompt+'</p><div class="gbody"><div class="lab-t">'+shuffle(c.opts).map((o,k)=>'<label><input type="checkbox" data-g="'+(o.good?1:0)+'" data-o="'+esc(o.out)+'"><span>'+o.t+'</span></label>').join('')+'</div><div class="ctl"><button class="btn sun" data-run>▶ Run it</button></div><div class="lab-out"></div></div>';
  const out=el.querySelector('.lab-out');
  el.querySelector('[data-run]').onclick=()=>{const bs=[...el.querySelectorAll('input')];out.innerHTML='';let good=0,bad=0;bs.forEach(b=>{if(b.checked){const d=document.createElement('div');d.className=b.dataset.g==='1'?'':'bad';d.textContent=b.dataset.o;out.append(d);b.dataset.g==='1'?good++:bad++}});
    if(!good&&!bad){out.innerHTML='<div class="bad">Nothing selected — the agent has nothing to work with.</div>';return}
    const pts=Math.max(0,good*3-bad*2)+(good===goods&&!bad?3:0);const d=document.createElement('div');d.className=pts>=max?'':'bad';d.style.fontWeight=700;d.textContent=pts>=max?'✓ Agent ships. '+pts+' / '+max+' XP':'Score: '+pts+' / '+max+' — tweak your picks and run again.';out.append(d);award(c.id,pts,max,c.title);if(pts>=max)confetti(110,.5,.7)}};
$$('[data-demo]').forEach(el=>D[el.dataset.demo]&&D[el.dataset.demo](el));
$$('[data-game]').forEach(el=>D[el.dataset.game]&&D[el.dataset.game](el));
/* XP chip is rendered once every activity on the page has registered its maximum (see end of file) */
/* ---------- scoreboard (this course + the whole Agentic AI track) ---------- */
const TRACK=[['c10','Curs 10','Introduction to Agentic AI','https://iifa-profi.github.io/Course-10/'],['c11','Curs 11','MCP and Tools','https://iifa-profi.github.io/Course-11/'],['c12','Curs 12','RAG and n8n','https://iifa-profi.github.io/Course-12/'],['c13','Curs 13','Computer Vision & Sentiment','https://iifa-profi.github.io/Course-13/']];
function rankOf(f){return f>=.85?['🏆 Agent Architect','You could teach this course.']:f>=.55?['🛠\uFE0F Agent Builder','Tools, loops and memory — all in your belt.']:f>=.25?['🔧 Apprentice','Good momentum — go back and play the activities you skipped.']:['🌱 Rookie','Scroll back up and play a few activities — every one is worth XP.']}
function modState(id){if(id===document.body.dataset.site)return{got:xpOf(),tot:maxOf()};try{const v=JSON.parse(localStorage.getItem('iifa-'+id+'state2')||'null');return v&&v.tot?{got:Math.min(v.got||0,v.tot),tot:v.tot}:null}catch(e){return null}}
let resetArm=0;
function renderScore(){const box=$('#scoreboard');if(!box)return;
  const got=xpOf(),max=maxOf(),f=max?got/max:0,[rk,sub]=rankOf(f);
  const rows=Object.keys(REG).map(id=>[REG[id].title,Math.min(REG[id].max,(S.games[id]||{pts:0}).pts),REG[id].max]);
  const seenN=Object.keys(S.seen).length;
  let tg=0,tt=0;const mods=TRACK.map(([id,cur,name,url])=>{const m=modState(id);if(m){tg+=m.got;tt+=m.tot}const me=id===document.body.dataset.site;
    return '<a class="mod'+(me?' me':'')+'" href="'+(me?'#':url)+'"><span class="mn">'+cur+'</span><span class="mt">'+esc(name)+'</span><span class="mb"><i style="width:'+(m&&m.tot?Math.round(m.got/m.tot*100):0)+'%"></i></span><span class="mx">'+(m?m.got+' / '+m.tot:'not started')+'</span></a>'}).join('');
  box.innerHTML='<h3>Your scoreboard</h3><div class="rank">'+rk+'</div><p>'+sub+'</p>'+
    '<div class="sb-total"><b>'+got+'</b> / '+max+' XP<span class="mb"><i style="width:'+Math.round(f*100)+'%"></i></span><small>'+rows.filter(r=>r[1]>=r[2]).length+' of '+rows.length+' activities maxed · '+seenN+' / '+sections.length+' slides explored</small></div>'+
    '<div class="badges">'+rows.map(r=>'<span class="badge'+(r[1]>=r[2]?' got':r[1]>0?' half':'')+'">'+(r[1]>=r[2]?'🏅 ':r[1]>0?'⭐ ':'🔒 ')+esc(r[0])+' <em>'+r[1]+'/'+r[2]+'</em></span>').join('')+'</div>'+
    '<div class="track"><div class="tk-h"><span>Agentic AI track</span><b>'+tg+' / '+tt+' XP</b></div>'+mods+'</div>'+
    '<div class="sb-ctl"><button type="button" class="btn ghost" data-reset>'+(resetArm?'Click again to reset this course':'⟲ Reset my XP')+'</button></div>';
  const rb=$('[data-reset]',box);rb.onclick=()=>{if(!resetArm){resetArm=1;renderScore();setTimeout(()=>{if(resetArm){resetArm=0;renderScore()}},4000);return}
    resetArm=0;S.games={};S.seen={};save();
    $$('[data-game]').forEach(el=>{el.innerHTML='';D[el.dataset.game]&&D[el.dataset.game](el)});
    $$('[data-demo],[data-xpid]').forEach(el=>{el._a=0;el._done=0});$$('.hw,.cw').forEach(el=>el._seen&&el._seen.clear());
    renderXP(true);renderScore();toast('XP reset · every activity is open again')}}
addEventListener('storage',()=>{renderScore()});
renderXP();renderScore();save();
xpEl&&xpEl.addEventListener('click',()=>{const t=$('#scoreboard')||byeEl;t&&t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})});
const bb=$('.byebtn');bb&&bb.addEventListener('click',()=>{scrollTo({top:0,behavior:reduce?'auto':'smooth'});});
/* ---------- consistent colour emoji (Twemoji SVG, falls back to the native glyph) ---------- */
const EMO=/(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*)|[#*0-9]\uFE0F?\u20E3/gu;
const TW='https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/';
function twFile(s){let cps=[...s].map(c=>c.codePointAt(0));cps=s.includes('\u200D')?cps.filter((c,n)=>!(c===0xFE0F&&cps[n-1]>=0x1F000)):cps.filter(c=>c!==0xFE0F);return cps.map(c=>c.toString(16)).join('-')}
function emojify(root){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentElement;if(!p||p.closest('script,style,textarea,pre,code,canvas,svg,.emoji-skip,button.copy'))return NodeFilter.FILTER_REJECT;EMO.lastIndex=0;return EMO.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
  const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  nodes.forEach(n=>{const t=n.nodeValue,f=document.createDocumentFragment();let last=0,m;EMO.lastIndex=0;
    while((m=EMO.exec(t))){const ch=m[0];const cp=ch.codePointAt(0);
      if(!(cp>=0x1F000||ch.includes('\uFE0F')||ch.includes('\u20E3'))){continue}
      f.append(t.slice(last,m.index));const im=document.createElement('img');im.className='emoji';im.alt=ch;im.draggable=false;im.src=TW+twFile(ch)+'.svg';im.onerror=()=>im.replaceWith(document.createTextNode(ch));f.append(im);last=m.index+ch.length}
    f.append(t.slice(last));n.replaceWith(f)})}
emojify(document.body);
let emT;new MutationObserver(()=>{clearTimeout(emT);emT=setTimeout(()=>emojify(document.body),30)}).observe(document.body,{childList:true,subtree:true,characterData:true});
})();
