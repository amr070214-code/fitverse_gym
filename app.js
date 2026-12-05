/* app.js — التنقل، العرض، التفاصيل، المفضلة، مستكشف العضلات */
const PAGES=['home','library','explorer','builder','programs','favorites','dashboard','nutrition'];
const Favs={get:()=>DB.get(uk('favs'),[]),has(id){return this.get().includes(id)},toggle(id){let f=this.get();f=f.includes(id)?f.filter(x=>x!==id):[...f,id];DB.set(uk('favs'),f);return f.includes(id)}};
const App={cur:'home'};
function go(p,quiet){if(!PAGES.includes(p))p='home';
  App.cur=p;document.body.dataset.page=p;$$('.page').forEach(s=>s.hidden=s.id!=='p-'+p);$$('[data-go]').forEach(a=>a.classList.toggle('on',a.dataset.go===p));closeSide();
  if(!quiet){scrollTo(0,0);if(location.hash!=='#'+p)history.replaceState(null,'','#'+p)}
  ({favorites:renderFavs,library:renderLibrary,builder:()=>Workout.render(),dashboard:()=>Dash.render(),home:renderHome,explorer:()=>{Explorer.mount();Explorer.pick(Explorer.m||'chest',true)}})[p]?.()}
const openSide=()=>{$('#side').hidden=$('#scrim').hidden=false},closeSide=()=>{$('#side').hidden=$('#scrim').hidden=true};

const thumbImg=e=>REF[e.id]?`<img loading="lazy" alt="" src="${IMG_BASE}${REF[e.id].d}/0.jpg" data-rm>`:'';
const card=e=>`<article class="card glass"><div class="thumb m-${e.muscle}"><span>${MUS[e.muscle][2]}</span>${thumbImg(e)}<i>${LV[e.level][0]}</i></div>
 <h3>${esc(e.en)}</h3><p class="ar">${esc(e.ar)}</p><p class="tags"><span>${MUS[e.muscle][0]}</span><span>${EQ[e.equip][0]}</span><span>${TYPES[e.type][0]}</span></p>
 <div class="bar"><button class="btn sm" data-open="${esc(e.en)}">Details · التفاصيل</button><button class="fav ${Favs.has(e.id)?'on':''}" data-fav="${e.id}" aria-label="Favorite">♥</button></div></article>`;

function renderHome(){
  const pop=['Barbell Bench Press','Barbell Back Squat','Conventional Deadlift','Pull-Up','Overhead Press','Push-Up'].map(byName).filter(Boolean);
  $('#popular').innerHTML=pop.map(card).join('');$('#newest').innerHTML=EX.filter(e=>e.isNew).slice(-6).map(card).join('');
  $('#homeMus').innerHTML=Object.entries(MUS).map(([k,m])=>`<button class="chip" data-mus="${k}">${m[2]} ${m[0]} · ${m[1]}</button>`).join('');
  $('#homeProg').innerHTML=PROGRAMS.slice(0,3).map(progCard).join('');
  const nv=Object.keys(VIDEOS).length;
  $('#heroStats').innerHTML=[[EX.length,'Exercises · تمرين'],[Object.keys(MUS).length,'Categories · فئة'],...(nv?[[nv,'Videos · فيديو']]:[])].map(([n,l])=>`<div><b data-n="${n}">0</b><span>${l}</span></div>`).join('');
  $$('#heroStats b').forEach(b=>{const n=+b.dataset.n,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/900);b.textContent=Math.round(n*k);if(k<1)requestAnimationFrame(f)})(t0)});}
const progCard=p=>`<article class="card glass"><h3>${p.n}</h3><p class="ar">${p.ar}</p><p class="mut">${p.desc}</p><p class="tags"><span>${LV[p.lvl][0]}</span><span>${p.days.length} days</span></p>
 <div class="bar"><button class="btn sm" data-prog="${p.id}">View · عرض</button><button class="btn sm ghost" data-saveprog="${p.id}">Save · حفظ</button></div></article>`;

function renderFavs(){const L=Favs.get().map(id=>EX.find(e=>e.id===id)).filter(Boolean);
  $('#favGrid').innerHTML=L.length?L.map(card).join(''):`<div class="glass empty"><p>No favorites yet — tap ♥ on any exercise. · لسه مفيش مفضلة.</p><button class="btn sm" data-go="library">Browse exercises · استكشف</button></div>`}
function updateFavUI(){const n=Favs.get().length;$('#favCount').textContent=n?` (${n})`:'';if(App.cur==='favorites')renderFavs()}
function renderLibrary(){const g=$('#libGrid'),r=Search.run();$('#count').textContent=`${r.length} / ${EX.length} exercises`;
  g.innerHTML=r.length?r.map(card).join(''):`<div class="glass empty"><p>No exercises match. · مفيش نتائج.</p><button class="btn sm" id="emptyClear">Clear filters · مسح الفلاتر</button></div>`}
function syncFilters(){const f=Search.f;$('#q').value=f.q;
  const opt=(id,all,items,v)=>{$(id).innerHTML=`<option value="all">${all}</option>`+items.map(([k,l])=>`<option value="${k}" ${String(v)===String(k)?'selected':''}>${l}</option>`).join('')};
  opt('#fMuscle','All muscles · كل العضلات',[['legs','Legs · الرجل'],...Object.entries(MUS).map(([k,m])=>[k,`${m[0]} · ${m[1]}`])],f.muscle);
  opt('#fEquip','All equipment · كل المعدات',Object.entries(EQ).map(([k,m])=>[k,`${m[0]} · ${m[1]}`]),f.equip);
  opt('#fLevel','All levels · كل المستويات',Object.entries(LV).map(([k,m])=>[k,`${m[0]} · ${m[1]}`]),f.level||'all');
  opt('#fType','All types · كل الأنواع',Object.entries(TYPES).map(([k,m])=>[k,`${m[0]} · ${m[1]}`]),f.type)}

function openDetail(en){const e=byName(en);if(!e)return;const d=DETAILS[en],v=VIDEOS[en],alts=alternatives(e);
  const R=REF[e.id],frames=R?`<div class="frames"><img src="${IMG_BASE}${R.d}/0.jpg" alt="${esc(en)} start"><img class="b" src="${IMG_BASE}${R.d}/1.jpg" alt="${esc(en)} end"><small>Start / end positions · بداية ونهاية الحركة</small></div>`:'';
  const vOk=v&&(/^https:\/\/\S+\.(mp4|webm)(\?\S*)?$/i.test(v)||/^[\w-]{11}$/.test(v));
  const media=!vOk?(frames||`<div class="novid">Video for this exercise isn't added yet · الفيديو لسه مش مضاف.<br><a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(en+' form')}">Find on YouTube</a></div>`)
   :/\.(mp4|webm)(\?|$)/i.test(v)?`<video controls playsinline src="${esc(v)}"></video>`:`<iframe src="https://www.youtube-nocookie.com/embed/${esc(v)}" title="${esc(en)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  $('#detailBody').innerHTML=`<button class="x" data-close aria-label="Close">✕</button>${media}<div class="dpad"><h3>${esc(e.en)}</h3><p class="ar">${esc(e.ar)}</p>
   <dl><div><dt>Target · الأساسية</dt><dd>${MUS[e.muscle][0]} · ${MUS[e.muscle][1]}</dd></div><div><dt>Secondary · المساعدة</dt><dd>${(SEC[e.muscle]||[]).map(m=>MUS[m][0]).join(', ')||'—'}</dd></div><div><dt>Equipment · المعدات</dt><dd>${EQ[e.equip][0]} · ${EQ[e.equip][1]}</dd></div><div><dt>Level · المستوى</dt><dd>${LV[e.level][0]} · ${LV[e.level][1]}</dd></div></dl>
   <h4>Instructions · الشرح${d?'':R?' (English)':' (general)'}</h4><ol ${d?'':'dir="auto"'}>${(d?d.steps:R?R.s:GENERIC).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
   <h4>Common mistakes · أخطاء شائعة</h4><ul>${(d?d.mistakes:GENERIC_ERR).map(s=>`<li>${s}</li>`).join('')}</ul>
   <h4>Alternatives · بدائل</h4><div class="chips">${alts.map(a=>`<button class="chip" data-open="${esc(a.en)}">${esc(a.en)}</button>`).join('')||'—'}</div>
   <div class="bar"><button class="btn" data-addw="${esc(e.en)}">Add to Workout · أضف لجدولي</button><button class="btn ghost fav ${Favs.has(e.id)?'on':''}" data-fav="${e.id}">♥ Favorite · مفضلة</button></div></div>`;
  const dlg=$('#detailDlg');if(!dlg.open)dlg.showModal()}

/* Muscle Explorer: صورة تشريحية + مناطق ضغط، وصندوق اختيار العضلة، وكل تمرين له صورة وطريقة أداء */
const hotEl=L=>L.map(([cx,cy,rx,ry,a])=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${cx} ${cy})"/>`).join('');
function drawBody(){$('#stage').innerHTML=`<svg viewBox="0 0 836 618" class="bodysvg"><image href="${BODY_IMG}" width="836" height="618"/>${Object.entries(HOT).map(([m,L])=>`<g class="mz ${Explorer.m===m?'sel':''}" data-m="${m}" tabindex="0" role="button" aria-label="${MUS[m][0]}"><title>${MUS[m][0]} · ${MUS[m][1]}</title>${hotEl(L)}</g>`).join('')}</svg>`}
function howHtml(e){const d=DETAILS[e.en],R=REF[e.id],steps=d?d.steps:R?R.s:GENERIC;
  return `${R?`<div class="frames"><img src="${IMG_BASE}${R.d}/0.jpg" alt=""><img class="b" src="${IMG_BASE}${R.d}/1.jpg" alt=""><small>Start / end · بداية ونهاية الحركة</small></div>`:''}
   <ol dir="auto">${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${d||R?'':'<p class="mut">شرح عام لحد ما يتضاف شرح خاص بالتمرين.</p>'}
   <div class="bar"><button class="btn sm ghost" data-open="${esc(e.en)}">Full details · كل التفاصيل</button><button class="btn sm ghost" data-addw="${esc(e.en)}">＋ Add to workout · أضف لجدولي</button><button class="fav ${Favs.has(e.id)?'on':''}" data-fav="${e.id}" aria-label="Favorite">♥</button></div>`}
const xrow=e=>`<article class="xrow"><div class="xmain"><div class="xth">${REF[e.id]?`<img loading="lazy" alt="" src="${IMG_BASE}${REF[e.id].d}/0.jpg" data-rm>`:MUS[e.muscle][2]}</div>
  <div class="xi"><b>${esc(e.en)}</b><small>${esc(e.ar)}</small><span class="tags"><span>${EQ[e.equip][0]}</span><span>${LV[e.level][0]}</span></span></div>
  <button class="btn sm" data-how="${esc(e.en)}">▶ How to · طريقة الأداء</button></div><div class="xhow" hidden></div></article>`;
/* ---- مجسّم 3D: جسم مبني من أجسام هندسية، كل عضلة قابلة للضغط. اسحب للتدوير، العجلة للتكبير ---- */
function makeBody(T){
  const body=new T.Group(),mats={},S=new T.SphereGeometry(1,24,18),C=new T.CylinderGeometry(1,1,1,16);
  const base=new T.MeshStandardMaterial({color:0x6b5b53,roughness:.85});
  const mat=m=>mats[m]||(mats[m]=new T.MeshStandardMaterial({color:0xc0504a,roughness:.55,metalness:.05,emissive:0x000000}));
  const add=(m,g,x,y,z,sx,sy,sz,rz=0)=>{const me=new T.Mesh(g,m?mat(m):base);me.position.set(x,y,z);me.scale.set(sx,sy,sz);me.rotation.z=rz;if(m)me.userData.m=m;body.add(me)};
  const both=(m,g,x,y,z,sx,sy,sz,rz=0)=>{add(m,g,x,y,z,sx,sy,sz,rz);add(m,g,-x,y,z,sx,sy,sz,-rz)};
  add(null,S,0,1.68,0,.1,.12,.11);add(null,C,0,1.55,0,.05,.1,.05);add(null,S,0,1.28,0,.17,.3,.1);add(null,S,0,.98,0,.16,.1,.1);
  both(null,C,.265,1.305,0,.042,.33,.042,.28);both(null,C,.325,1.015,0,.036,.3,.036,.1);both(null,S,.345,.83,0,.035,.06,.025);
  both(null,C,.1,.72,0,.07,.45,.07);both(null,C,.1,.3,0,.045,.4,.045);both(null,S,.1,.04,.06,.045,.035,.1);
  both('shoulders',S,.23,1.46,0,.075,.075,.075);both('chest',S,.085,1.39,.075,.095,.085,.05);add('abs',S,0,1.17,.085,.1,.17,.045);
  add('back',S,0,1.38,-.085,.16,.2,.05);both('back',S,.14,1.25,-.07,.06,.14,.04);
  both('biceps',S,.275,1.32,.035,.038,.12,.035,.28);both('triceps',S,.275,1.32,-.035,.04,.125,.036,.28);both('forearms',S,.325,1.03,0,.045,.14,.045,.1);
  both('glutes',S,.075,.97,-.085,.085,.095,.075);both('quads',S,.1,.72,.04,.075,.22,.07);both('hamstrings',S,.1,.72,-.045,.07,.21,.065);
  both('calves',S,.1,.3,-.035,.05,.16,.045);both('calves',S,.1,.3,.03,.035,.15,.03);
  return {body,mats};
}
function build3D(onPick){
  const T=THREE,cv=document.createElement('canvas');cv.className='cv3d';cv.setAttribute('role','img');cv.setAttribute('aria-label','3D muscle model');cv.style.touchAction='none';
  const ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});   // بيرمي خطأ لو WebGL مش متاح، والمستكشف بيرجع للصورة
  ren.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,50),{body,mats}=makeBody(T);scene.add(body);
  scene.add(new T.AmbientLight(0xffffff,.7));const k=new T.DirectionalLight(0xffffff,.9);k.position.set(2,3,3);scene.add(k);
  const rim=new T.DirectionalLight(0x39ff88,.4);rim.position.set(-3,2,-3);scene.add(rim);
  const ring=new T.Mesh(new T.RingGeometry(.48,.5,64),new T.MeshBasicMaterial({color:0x39ff88,transparent:true,opacity:.5,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.005;scene.add(ring);
  cam.position.set(0,1,4.2);cam.lookAt(0,.95,0);
  let rot=0,target=null,drag=null,auto=true,zoom=4.2,hover=null,sel=null,lw=0;
  const ray=new T.Raycaster(),pt=new T.Vector2(),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const paint=()=>Object.entries(mats).forEach(([m,mt])=>{const on=m===sel,h=m===hover;mt.emissive.setHex(on?0x39ff88:h?0x1f8a4c:0);mt.emissiveIntensity=on?.55:h?.5:0});
  const pickAt=e=>{const r=cv.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pt,cam);
    const h=ray.intersectObjects(body.children,false).find(i=>i.object.userData.m);return h?h.object.userData.m:null};
  const setHover=m=>{if(m!==hover){hover=m;cv.style.cursor=m?'pointer':'grab';paint()}};
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,rot,moved:0};auto=false;target=null;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-drag.x;drag.moved=Math.max(drag.moved,Math.abs(dx));rot=drag.rot+dx*.012}else setHover(pickAt(e))});
  cv.addEventListener('pointerup',e=>{if(drag&&drag.moved<5){const m=pickAt(e);if(m)onPick(m)}drag=null});
  cv.addEventListener('pointerleave',()=>setHover(null));
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.003,2.4,6)},{passive:false});
  const snap=a=>a+Math.round((rot-a)/(2*Math.PI))*2*Math.PI;
  const fit=()=>{const w=cv.parentElement?.clientWidth||0;if(!w||w===lw)return;lw=w;const h=Math.round(clamp(w*1.15,400,620));ren.setSize(w,h,false);cv.style.width=w+'px';cv.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix()};
  (function loop(){requestAnimationFrame(loop);if(App.cur!=='explorer'||document.hidden)return;fit();
    if(auto)rot+=.006;else if(target!==null){const d=target-rot;rot+=d*.12;if(Math.abs(d)<.002)target=null}
    body.rotation.y=rot;cam.position.z+=(zoom-cam.position.z)*.12;ren.render(scene,cam)})();
  return {canvas:cv,select(m){sel=m;paint()},front(){auto=false;target=snap(0)},back(){auto=false;target=snap(Math.PI)},zin(){zoom=clamp(zoom-.6,2.4,6)},zout(){zoom=clamp(zoom+.6,2.4,6)}};
}
const Explorer={m:null,mode:'3d',c:null,
  mount(){if(this.mode==='3d'&&!this.c){try{if(!window.THREE)throw 0;this.c=build3D(m=>this.pick(m))}catch{this.mode='photo'}}
    const d3=this.mode==='3d';$('#body').dataset.mode=this.mode;
    $('#body').innerHTML=`<div class="vbar"><button data-ev="front">Front · أمام</button><button data-ev="back">Back · خلف</button><button data-ev="zin" aria-label="Zoom in">＋</button><button data-ev="zout" aria-label="Zoom out">－</button><button data-ev="mode">${d3?'📷 Photo · صورة':'🧊 3D'}</button></div><div id="stage" class="stage"></div>`;
    $('#hint').textContent=d3?'اسحب لتدوير الجسم، والعجلة للتكبير، واضغط على العضلة · Drag to rotate, scroll to zoom, tap a muscle':'اضغط على العضلة في الصورة · Tap a muscle';
    if(d3){$('#stage').append(this.c.canvas);this.c.select(this.m)}else drawBody()},
  pick(m,quiet){this.m=m;this.c?.select(m);if(this.mode==='photo')drawBody();const list=EX.filter(e=>e.muscle===m);
  $('#pickLabel').textContent=`${MUS[m][2]} ${MUS[m][0]} · ${MUS[m][1]}`;$('#picker').open=false;
  $('#musPanel').innerHTML=`<h3>${MUS[m][2]} ${MUS[m][0]} · ${MUS[m][1]}</h3><p class="mut">${MINFO[m]||''}</p><p class="mut">${list.length} exercises · تمرين</p><div class="xlist">${list.map(xrow).join('')}</div>`;
  if(!quiet&&innerWidth<860)$('#musPanel').scrollIntoView({behavior:'smooth',block:'start'})}};
$('#pickGrid').innerHTML=Object.entries(MUS).map(([k,m])=>`<button data-pick="${k}">${m[2]} ${m[0]} · ${m[1]}</button>`).join('');

document.addEventListener('click',e=>{const t=e.target,c=s=>t.closest(s);
  let b;if(c('[data-close]'))return c('dialog').close();
  if(b=c('[data-ev]')){const k=b.dataset.ev;if(k==='mode'){Explorer.mode=Explorer.mode==='3d'?'photo':'3d';return Explorer.mount()}return Explorer.c?.[k]()}
  if(b=c('[data-go]')){if(b.tagName==='A')e.preventDefault();return go(b.dataset.go)}
  if(b=c('[data-open]'))return openDetail(b.dataset.open);
  if(b=c('[data-fav]')){const on=Favs.toggle(b.dataset.fav);$$(`[data-fav="${b.dataset.fav}"]`).forEach(x=>x.classList.toggle('on',on));updateFavUI();return toast(on?'Saved to favorites · اتحفظ في المفضلة':'Removed · أزيل')}
  if(b=c('[data-addw]')){const {P,p,d}=Workout.cur();d.items.push({en:b.dataset.addw,sets:3,reps:10,weight:0,rest:90});Workout.save(P);return toast(`Added to ${p.name} · ${d.name}`)}
  if(b=c('[data-mus]')){Search.reset();Search.f.muscle=b.dataset.mus;syncFilters();return go('library')}
  if(b=c('[data-saveprog]'))return Workout.saveProgram(b.dataset.saveprog);
  if(b=c('[data-prog]')){const p=PROGRAMS.find(x=>x.id===b.dataset.prog),bp=buildProgram(p);
    $('#detailBody').innerHTML=`<button class="x" data-close>✕</button><div class="dpad"><h3>${p.n}</h3><p class="mut">${p.desc}</p>${bp.days.map(d=>`<h4>${esc(d.name)}</h4><ul>${d.items.map(i=>`<li><a href="#" data-open="${esc(i.en)}">${esc(i.en)}</a> — ${i.sets}×${i.reps}</li>`).join('')}</ul>`).join('')}<button class="btn" data-saveprog="${p.id}">Save to my account · حفظ</button></div>`;
    return $('#detailDlg').open||$('#detailDlg').showModal()}
  if(b=c('[data-pick]'))return Explorer.pick(b.dataset.pick);
  if(b=c('[data-how]')){const r=b.closest('.xrow'),h=r.querySelector('.xhow');if(h.hidden){h.innerHTML=howHtml(byName(b.dataset.how));h.hidden=false;b.textContent='▲ Hide · إخفاء'}else{h.hidden=true;b.textContent='▶ How to · طريقة الأداء'}return}
  if(b=c('.mz'))return Explorer.pick(b.dataset.m);
  if(c('#emptyClear')||c('#fClear')){Search.reset();syncFilters();renderLibrary()}
  if(t.closest('dialog')===t)t.close()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('mz')){e.preventDefault();Explorer.pick(e.target.dataset.m)}
  if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();go('library');$('#q').focus()}});

/* init */
const root=document.documentElement;root.dataset.theme=DB.get('fv_theme','dark');
$('#themeBtn').onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';DB.set('fv_theme',root.dataset.theme)};
$('#menuBtn').onclick=openSide;$('#scrim').onclick=closeSide;$('#backupBtn').onclick=()=>Backup.open();
$('#exlist').innerHTML=EX.map(e=>`<option value="${esc(e.en)}">${esc(e.ar)}</option>`).join('');
Search.attach($('#q'),$('#qsug'),q=>{Search.f.q=q;renderLibrary()});
Search.attach($('#hq'),$('#hsug'),(q,enter)=>{if(enter){Search.reset();Search.f.q=q;syncFilters();go('library')}});
[['#fMuscle','muscle'],['#fEquip','equip'],['#fLevel','level'],['#fType','type'],['#fSort','sort']].forEach(([id,k])=>$(id).onchange=e=>{Search.f[k]=k==='level'?(e.target.value==='all'?0:+e.target.value):e.target.value;renderLibrary()});
$('#progGrid').innerHTML=PROGRAMS.map(progCard).join('');
$('#foods').innerHTML=FOODS.map(f=>`<tr><td>${f[0]} · ${f[1]}</td><td>${f[2]}</td><td>${f[3]} g</td><td>${f[4]} g</td><td>${f[5]} g</td></tr>`).join('');
$('#meals').innerHTML=MEALS.map(m=>`<div class="glass"><h4>${m[0]} · ${m[1]}</h4><p class="mut">${m[2]}</p></div>`).join('');
$('#tips').innerHTML=TIPS.map(t=>`<li>${t}</li>`).join('');
updateFavUI();Workout.init();syncFilters();
go(location.hash.slice(1)||'home',true);addEventListener('hashchange',()=>go(location.hash.slice(1)||'home'));

document.addEventListener('error',e=>{const t=e.target;if(t&&t.dataset&&'rm' in t.dataset)t.remove()},true);   // صورة مش موجودة: نخفيها ونفضل الإيموجي
