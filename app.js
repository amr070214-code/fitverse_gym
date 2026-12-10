/* app.js — التنقل، العرض، التفاصيل، المفضلة، مستكشف العضلات */
const PAGES=['home','library','explorer','builder','programs','favorites','dashboard','nutrition'];
const Favs={get:()=>Auth.current()?DB.get(uk('favs'),[]):[],has(id){return this.get().includes(id)},set(id,on){let f=this.get().filter(x=>x!==id);if(on)f=[...f,id];DB.set(uk('favs'),f);return on},toggle(id){return this.set(id,!this.has(id))}};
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
  $('#popular').innerHTML=['Barbell Bench Press','Barbell Back Squat','Conventional Deadlift','Pull-Up'].map(byName).filter(Boolean).map(card).join('');
  $('#homeProg').innerHTML=PROGRAMS.slice(0,3).map(progCard).join('');
  $('#heroStats').innerHTML=[[EX.length,'Exercises · تمرين'],[Object.keys(MUS).length,'Categories · فئة'],[PROGRAMS.length,'Programs · برنامج']].map(([n,l])=>`<div><b data-n="${n}">0</b><span>${l}</span></div>`).join('');
  $$('#heroStats b').forEach(b=>{const n=+b.dataset.n,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/900);b.textContent=Math.round(n*k);if(k<1)requestAnimationFrame(f)})(t0)});
  [['ha1','barbell-bench-press'],['ha2','barbell-back-squat'],['ha3','conventional-deadlift']].forEach(([id,k])=>{const R=REF[k];if(R&&!$('#'+id).src)$('#'+id).src=`${IMG_BASE}${R.d}/0.jpg`});
  if(!$('#mq').children.length){const t=Object.values(MUS).map(m=>`<span>${m[0]}</span>`).join('');$('#mq').innerHTML=t+t}}
const progCard=p=>`<article class="card glass"><h3>${p.n}</h3><p class="ar">${p.ar}</p><p class="mut">${p.desc}</p><p class="tags"><span>${LV[p.lvl][0]}</span><span>${p.days.length} days</span></p>
 <div class="bar"><button class="btn sm" data-prog="${p.id}">View · عرض</button><button class="btn sm ghost" data-saveprog="${p.id}">Save · حفظ</button></div></article>`;

function renderFavs(){if(!Auth.current()){$('#favGrid').innerHTML=`<div style="grid-column:1/-1">${Auth.gate(REASON.fav)}</div>`;return}
  const L=Favs.get().map(id=>EX.find(e=>e.id===id)).filter(Boolean);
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

// نافذة البرنامج: الـ X من تفاصيل تمرين بيرجّعك لقائمة تمارين البرنامج (مش بيقفل)، ومن القائمة نفسها بيقفل
function showProgram(id){const p=PROGRAMS.find(x=>x.id===id),bp=buildProgram(p),dlg=$('#detailDlg');App.view='prog';App.from=null;
  $('#detailBody').innerHTML=`<button class="x" data-close>✕</button><div class="dpad"><h3>${p.n}</h3><p class="mut">${p.desc}</p>${bp.days.map(d=>`<h4>${esc(d.name)}</h4><ul>${d.items.map(i=>`<li><button type="button" class="linkbtn" data-open="${esc(i.en)}" data-fromprog="${p.id}">${esc(i.en)}</button> — ${i.sets}×${i.reps}</li>`).join('')}</ul>`).join('')}<button class="btn" data-saveprog="${p.id}">Save to my workouts · حفظ في جداولي</button></div>`;
  if(!dlg.open)dlg.showModal();dlg.scrollTop=App.scroll||0;App.scroll=0}
function closeDetail(){if(App.view==='detail'&&App.from)return showProgram(App.from);App.view=null;$('#detailDlg').close()}
function openDetail(en,from){const e=byName(en);if(!e)return;App.scroll=from&&$('#detailDlg').open?$('#detailDlg').scrollTop:0;App.view='detail';App.from=from||null;const d=DETAILS[en],v=VIDEOS[en],alts=alternatives(e);
  const R=REF[e.id],frames=R?`<div class="frames"><img src="${IMG_BASE}${R.d}/0.jpg" alt="${esc(en)} start"><img class="b" src="${IMG_BASE}${R.d}/1.jpg" alt="${esc(en)} end"><small>Start / end positions · بداية ونهاية الحركة</small></div>`:'';
  const vOk=v&&(/^https:\/\/\S+\.(mp4|webm)(\?\S*)?$/i.test(v)||/^[\w-]{11}$/.test(v));
  const media=!vOk?(frames||`<div class="novid">Video for this exercise isn't added yet · الفيديو لسه مش مضاف.<br><a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(en+' form')}">Find on YouTube</a></div>`)
   :/\.(mp4|webm)(\?|$)/i.test(v)?`<video controls playsinline src="${esc(v)}"></video>`:`<iframe src="https://www.youtube-nocookie.com/embed/${esc(v)}" title="${esc(en)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  $('#detailBody').innerHTML=`<button class="x" data-close aria-label="Close">✕</button>${media}<div class="dpad">${from?`<button type="button" class="btn sm ghost" data-prog="${esc(from)}">← Back to program · رجوع للبرنامج</button>`:''}<h3>${esc(e.en)}</h3><p class="ar">${esc(e.ar)}</p>
   <dl><div><dt>Target · الأساسية</dt><dd>${MUS[e.muscle][0]} · ${MUS[e.muscle][1]}</dd></div><div><dt>Secondary · المساعدة</dt><dd>${(SEC[e.muscle]||[]).map(m=>MUS[m][0]).join(', ')||'—'}</dd></div><div><dt>Equipment · المعدات</dt><dd>${EQ[e.equip][0]} · ${EQ[e.equip][1]}</dd></div><div><dt>Level · المستوى</dt><dd>${LV[e.level][0]} · ${LV[e.level][1]}</dd></div></dl>
   <h4>Instructions · الشرح${d?'':R?' (English)':' (general)'}</h4><ol ${d?'':'dir="auto"'}>${(d?d.steps:R?R.s:GENERIC).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
   <h4>Common mistakes · أخطاء شائعة</h4><ul>${(d?d.mistakes:GENERIC_ERR).map(s=>`<li>${s}</li>`).join('')}</ul>
   <h4>Alternatives · بدائل</h4><div class="chips">${alts.map(a=>`<button class="chip" data-open="${esc(a.en)}">${esc(a.en)}</button>`).join('')||'—'}</div>
   <div class="bar"><button class="btn" data-addw="${esc(e.en)}">Add to Workout · أضف لجدولي</button><button class="btn ghost fav ${Favs.has(e.id)?'on':''}" data-fav="${e.id}">♥ Favorite · مفضلة</button></div></div>`;
  const dlg=$('#detailDlg');if(!dlg.open)dlg.showModal()}

/* Muscle Explorer: صورة تشريحية + مناطق ضغط، وصندوق اختيار العضلة، وكل تمرين له صورة وطريقة أداء */
function howHtml(e){const d=DETAILS[e.en],R=REF[e.id],steps=d?d.steps:R?R.s:GENERIC;
  return `${R?`<div class="frames"><img src="${IMG_BASE}${R.d}/0.jpg" alt=""><img class="b" src="${IMG_BASE}${R.d}/1.jpg" alt=""><small>Start / end · بداية ونهاية الحركة</small></div>`:''}
   <ol dir="auto">${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${d||R?'':'<p class="mut">شرح عام لحد ما يتضاف شرح خاص بالتمرين.</p>'}
   <div class="bar"><button class="btn sm ghost" data-open="${esc(e.en)}">Full details · كل التفاصيل</button><button class="btn sm ghost" data-addw="${esc(e.en)}">＋ Add to workout · أضف لجدولي</button><button class="fav ${Favs.has(e.id)?'on':''}" data-fav="${e.id}" aria-label="Favorite">♥</button></div>`}
const xrow=e=>`<article class="xrow"><div class="xmain"><div class="xth">${REF[e.id]?`<img loading="lazy" alt="" src="${IMG_BASE}${REF[e.id].d}/0.jpg" data-rm>`:MUS[e.muscle][2]}</div>
  <div class="xi"><b>${esc(e.en)}</b><small>${esc(e.ar)}</small><span class="tags"><span>${EQ[e.equip][0]}</span><span>${LV[e.level][0]}</span></span></div>
  <button class="btn sm" data-how="${esc(e.en)}">▶ How to · طريقة الأداء</button></div><div class="xhow" hidden></div></article>`;
/* ---- مجسّم تشريحي حقيقي (Z-Anatomy / BodyParts3D عبر مشروع free-muscles، CC BY-SA 4.0).
   بيتحمّل من CDN لما تفتح صفحة العضلات بس، مش مع الموقع. الأجزاء بتتدمج في مجموعات عشان الأداء ---- */
const CDN3='https://cdn.jsdelivr.net/npm/three@0.128.0/',MODEL_COMMIT='605dd1ca351421ad874a03f673a2a3f915ab254e';
const MODEL_URLS=[`https://cdn.jsdelivr.net/gh/tiralonghipol/free-muscles@${MODEL_COMMIT}/public/anatomy.glb`,`https://raw.githubusercontent.com/tiralonghipol/free-muscles/${MODEL_COMMIT}/public/anatomy.glb`];
const SRI3={'build/three.min.js':'sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu','examples/js/loaders/GLTFLoader.js':'sha384-fljlqkjWlmSFjkESkQvm77heIZpoWmXEOzlCA7kOpGUH+95Zk0yGfQieWM2q136E','examples/js/loaders/DRACOLoader.js':'sha384-TNRcLasZnnfIJJskDY5XlrfmsKTjBSy98MtyLuX+3rQWRbpSQvtFIdikNpcOh3SN','examples/js/controls/OrbitControls.js':'sha384-wagZhIFgY4hD+7awjQjR4e2E294y6J2HSnd8eTNc15ZubTeQeVRZwhQJ+W6hnBsf'};
const ZMAP={chest:'chest',shoulders:'shoulders',abdominals:'abs',biceps:'biceps',triceps:'triceps',forearms:'forearms',quadriceps:'quads',adductors:'quads',hamstrings:'hamstrings',glutes:'glutes',abductors:'glutes',calves:'calves',lats:'back',traps:'back','middle back':'back','lower back':'back'};
const loadScript=p=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN3+p;s.integrity=SRI3[p];s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no(Error(p));document.head.append(s)});

// بيدمج مئات القطع في مجموعة واحدة لكل عضلة (ورا كده: 666 قطعة ← حوالي 20 قطعة) ويصلّح اتجاه الوجوه للقطع المعكوسة
function buildAnatomy(T,gltf){
  gltf.scene.updateMatrixWorld(true);const buckets={},v=new T.Vector3(),out={};
  gltf.scene.traverse(o=>{if(!o.isMesh)return;const u=o.userData,k=u.kind==='bone'?'#bone':u.kind==='other'?'#other':(ZMAP[u.group]||'#rest');(buckets[k]=buckets[k]||[]).push(o)});
  for(const [k,list] of Object.entries(buckets)){let nv=0,ni=0;list.forEach(m=>{const g=m.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count});
    const pos=new Float32Array(nv*3),idx=new Uint32Array(ni);let vo=0,io=0;
    list.forEach(m=>{const g=m.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,flip=m.matrixWorld.determinant()<0;
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);pos[(vo+i)*3]=v.x;pos[(vo+i)*3+1]=v.y;pos[(vo+i)*3+2]=v.z}
      for(let i=0;i<n;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;idx[io+i]=vo+a;idx[io+i+1]=vo+(flip?c:b);idx[io+i+2]=vo+(flip?b:c)}
      io+=n;vo+=p.count;g.dispose()});
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(new T.BufferAttribute(idx,1));
    geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();out[k]=geo}
  return out}

function createView(T,geos,host,cb){
  const cv=document.createElement('canvas');cv.className='cv3d';cv.setAttribute('role','img');cv.setAttribute('aria-label','3D human anatomy model');host.append(cv);
  const ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.05,30);
  scene.add(new T.HemisphereLight(0xffffff,0x1a2a22,.9));const key=new T.DirectionalLight(0xffffff,.95);key.position.set(2,3,3);scene.add(key);
  const rim=new T.DirectionalLight(0xb6ff3c,.55);rim.position.set(-3,2,-3);scene.add(rim);
  const COL={'#bone':0xe8dfcf,'#other':0xd6c7a3,'#rest':0xa9453e},mats={},meshes={},base={};
  for(const [k,geo] of Object.entries(geos)){const m=new T.MeshStandardMaterial({color:COL[k]??0xc24d44,roughness:.6,metalness:.03,emissive:0x000000});mats[k]=m;base[k]=COL[k]??0xc24d44;const me=new T.Mesh(geo,m);me.userData.k=k;meshes[k]=me;scene.add(me)}
  const ring=new T.Mesh(new T.RingGeometry(.55,.57,72),new T.MeshBasicMaterial({color:0xb6ff3c,transparent:true,opacity:.45,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.003;scene.add(ring);
  const targets=Object.keys(meshes).filter(k=>MUS[k]).map(k=>meshes[k]),home=new T.Vector3(0,.92,0);
  const ctl=new T.OrbitControls(cam,cv);Object.assign(ctl,{enablePan:false,enableDamping:true,dampingFactor:.08,minDistance:1.1,maxDistance:5,autoRotate:true,autoRotateSpeed:1.3});
  ctl.target.copy(home);cam.position.set(0,1.15,3.6);ctl.update();
  const SIDE={chest:0,abs:0,biceps:0,quads:0,shoulders:0,forearms:0,back:Math.PI,triceps:Math.PI,glutes:Math.PI,hamstrings:Math.PI,calves:Math.PI};
  let sel=null,hover=null,bones=true,goal=null,az=null,lw=0,lh=0,down=null,lastMove=0;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  ctl.addEventListener('start',()=>{ctl.autoRotate=false;goal=null;az=null});
  const paint=()=>{for(const [k,m] of Object.entries(mats)){const on=k===sel,h=k===hover&&!on,ghost=!!sel&&!on;
    m.color.setHex(on?0xb6f03c:base[k]);m.emissive.setHex(on?0x4fbf12:h?0x2c6a1b:0);m.emissiveIntensity=on?.4:h?.7:0;const op=ghost?.16:1;
    if(m.opacity!==op||m.transparent!==(op<1)){m.opacity=op;m.transparent=op<1;m.depthWrite=op>=1;m.needsUpdate=true}}
    if(meshes['#bone'])meshes['#bone'].visible=bones};
  const ray=new T.Raycaster(),pt=new T.Vector2();
  const hit=e=>{const r=cv.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pt,cam);
    const h=ray.intersectObjects(targets,false);return h.length?h[0].object.userData.k:null};
  cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY}});
  cv.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){const k=hit(e);if(k)cb.pick(k)}down=null});
  cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||down||performance.now()-lastMove<90)return;lastMove=performance.now();
    const k=hit(e);if(k!==hover){hover=k;cv.style.cursor=k?'pointer':'grab';cb.hover(k);paint()}});
  cv.addEventListener('pointerleave',()=>{if(hover){hover=null;cb.hover(null);paint()}});
  const fit=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===lw&&h===lh))return;lw=w;lh=h;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
  (function loop(){requestAnimationFrame(loop);if(App.cur!=='explorer'||document.hidden)return;fit();
    if(goal){const old=ctl.target.clone();ctl.target.lerp(goal.t,.08);cam.position.add(ctl.target.clone().sub(old));
      const dir=cam.position.clone().sub(ctl.target),nd=dir.length()+(goal.d-dir.length())*.08;cam.position.copy(ctl.target).add(dir.setLength(nd));
      if(Math.abs(nd-goal.d)<.01&&ctl.target.distanceTo(goal.t)<.004)goal=null}
    if(az!==null){const dx=cam.position.x-ctl.target.x,dz=cam.position.z-ctl.target.z,cur=Math.atan2(dx,dz),d=Math.atan2(Math.sin(az-cur),Math.cos(az-cur)),r=Math.hypot(dx,dz);
      cam.position.x=ctl.target.x+Math.sin(cur+d*.1)*r;cam.position.z=ctl.target.z+Math.cos(cur+d*.1)*r;if(Math.abs(d)<.01)az=null}
    ctl.update();ren.render(scene,cam)})();
  paint();
  const zoom=f=>{const d=cam.position.clone().sub(ctl.target);d.setLength(clamp(d.length()*f,1.1,5));cam.position.copy(ctl.target).add(d);goal=null};
  return {select(k){sel=k;paint();if(!k||!geos[k]){goal={t:home.clone(),d:3.6};return}
      const b=geos[k].boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
      goal={t:new T.Vector3(0,c.y*.75+home.y*.25,0),d:clamp(s.length()*1.7+1,2.2,3.6)};ctl.autoRotate=false;az=SIDE[k]??null},
    front(){ctl.autoRotate=false;az=0},back(){ctl.autoRotate=false;az=Math.PI},zin(){zoom(.8)},zout(){zoom(1.25)},
    bones(){bones=!bones;paint();return bones},reset(){sel=null;paint();goal={t:home.clone(),d:3.6};az=0;ctl.autoRotate=false}}}

const Explorer={m:null,v:null,ready:null,started:false,
  mount(){if(this.started)return;this.started=true;this.load()},
  init3D(){if(this.ready)return this.ready;
    this.ready=(async()=>{await loadScript('build/three.min.js');await Promise.all(['examples/js/loaders/GLTFLoader.js','examples/js/loaders/DRACOLoader.js','examples/js/controls/OrbitControls.js'].map(loadScript));
      const T=THREE,L=new T.GLTFLoader(),D=new T.DRACOLoader();D.setDecoderPath(CDN3+'examples/js/libs/draco/gltf/');L.setDRACOLoader(D);
      let gltf;for(const u of MODEL_URLS){try{gltf=await new Promise((ok,no)=>L.load(u,ok,e=>{$('#vmsg').textContent=`Loading 3D anatomy… ${(e.loaded/1048576).toFixed(1)} MB`},no));break}catch{}}
      if(!gltf)throw Error('model');const geos=buildAnatomy(T,gltf);D.dispose();return geos})();return this.ready},
  load(){const box=$('#vload');box.hidden=false;box.classList.remove('err');$('#vretry').hidden=true;$('#vmsg').textContent='Loading 3D anatomy…';
    this.init3D().then(geos=>{this.v=createView(THREE,geos,$('#stage'),{pick:m=>this.pick(m),hover:k=>{$('#vtag').textContent=k&&MUS[k]?`${MUS[k][2]} ${MUS[k][0]} · ${MUS[k][1]}`:''}});box.hidden=true;this.v.select(this.m)})
      .catch(()=>{this.ready=null;this.started=false;box.classList.add('err');$('#vmsg').textContent='تعذّر تحميل المجسّم — اتأكد من الإنترنت · Could not load the 3D model';$('#vretry').hidden=false})},
  pick(m,quiet){this.m=m;this.v?.select(m);const list=EX.filter(e=>e.muscle===m);
    $('#pickLabel').textContent=`${MUS[m][2]} ${MUS[m][0]} · ${MUS[m][1]}`;$('#picker').open=false;
    $('#musPanel').innerHTML=`<h3>${MUS[m][2]} ${MUS[m][0]} · ${MUS[m][1]}</h3><p class="mut">${MINFO[m]||''}</p><p class="mut">${list.length} exercises · تمرين</p><div class="xlist">${list.map(xrow).join('')}</div>`;
    if(!quiet&&innerWidth<860)$('#musPanel').scrollIntoView({behavior:'smooth',block:'start'})}};

$('#pickGrid').innerHTML=Object.entries(MUS).map(([k,m])=>`<button data-pick="${k}">${m[2]} ${m[0]} · ${m[1]}</button>`).join('');

document.addEventListener('click',e=>{const t=e.target,c=s=>t.closest(s);
  let b;if(t.closest('a[href="#"]'))e.preventDefault();   // أي رابط # فاضي كان بيرجّع الصفحة للرئيسية
  if(c('[data-close]')){const d=c('dialog');return d.id==='detailDlg'?closeDetail():d.close()}
  if(b=c('[data-ev]')){const k=b.dataset.ev;if(k==='retry'){Explorer.started=false;return Explorer.mount()}if(k==='bones'){const on=Explorer.v?.bones();b.setAttribute('aria-pressed',String(!!on));return b.classList.toggle('off',!on)}return Explorer.v?.[k]?.()}
  if(b=c('[data-go]')){if(b.tagName==='A')e.preventDefault();return go(b.dataset.go)}
  if(b=c('[data-open]'))return openDetail(b.dataset.open,b.dataset.fromprog);
  if(b=c('[data-auth]'))return Auth.open(b.dataset.auth);
  if(b=c('[data-fav]')){const id=b.dataset.fav;return Auth.need('fav',fresh=>{const on=fresh?Favs.set(id,true):Favs.toggle(id);$$(`[data-fav="${id}"]`).forEach(x=>x.classList.toggle('on',on));updateFavUI();toast(on?'اتحفظ في المفضلة · Saved to favorites':'اتشال · Removed')})}
  if(b=c('[data-addw]')){const en=b.dataset.addw;return Auth.need('workout',()=>{const {P,p,d}=Workout.cur();d.items.push({en,sets:3,reps:10,weight:0,rest:90});Workout.save(P);toast(`أضيف · Added to ${p.name} › ${d.name}`)})}
  if(b=c('[data-saveprog]')){const id=b.dataset.saveprog;return Auth.need('workout',()=>Workout.saveProgram(id))}
  if(b=c('[data-prog]'))return showProgram(b.dataset.prog);
  if(b=c('[data-pick]'))return Explorer.pick(b.dataset.pick);
  if(b=c('[data-how]')){const r=b.closest('.xrow'),h=r.querySelector('.xhow');if(h.hidden){h.innerHTML=howHtml(byName(b.dataset.how));h.hidden=false;b.textContent='▲ Hide · إخفاء'}else{h.hidden=true;b.textContent='▶ How to · طريقة الأداء'}return}
  if(c('#emptyClear')||c('#fClear')){Search.reset();syncFilters();renderLibrary()}
  if(t.closest('dialog')===t)(t.id==='detailDlg'?closeDetail():t.close())});
$('#detailDlg').addEventListener('cancel',e=>{if(App.view==='detail'&&App.from){e.preventDefault();showProgram(App.from)}else App.view=null});   // زرار Esc
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();go('library');$('#q').focus()}});

/* init */
const root=document.documentElement;root.dataset.theme=DB.get('fv_theme','dark');
$('#themeBtn').onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';DB.set('fv_theme',root.dataset.theme)};
$('#moreBtn').onclick=openSide;$('#scrim').onclick=closeSide;$('#backupBtn').onclick=()=>Auth.need('backup',()=>Backup.open());
$('#exlist').innerHTML=EX.map(e=>`<option value="${esc(e.en)}">${esc(e.ar)}</option>`).join('');
Search.attach($('#q'),$('#qsug'),q=>{Search.f.q=q;renderLibrary()});
Search.attach($('#hq'),$('#hsug'),(q,enter)=>{if(enter){Search.reset();Search.f.q=q;syncFilters();go('library')}});
[['#fMuscle','muscle'],['#fEquip','equip'],['#fLevel','level'],['#fType','type'],['#fSort','sort']].forEach(([id,k])=>$(id).onchange=e=>{Search.f[k]=k==='level'?(e.target.value==='all'?0:+e.target.value):e.target.value;renderLibrary()});
$('#progGrid').innerHTML=PROGRAMS.map(progCard).join('');
$('#foods').innerHTML=FOODS.map(f=>`<tr><td>${f[0]} · ${f[1]}</td><td>${f[2]}</td><td>${f[3]} g</td><td>${f[4]} g</td><td>${f[5]} g</td></tr>`).join('');
$('#meals').innerHTML=MEALS.map(m=>`<div class="glass"><h4>${m[0]} · ${m[1]}</h4><p class="mut">${m[2]}</p></div>`).join('');
$('#tips').innerHTML=TIPS.map(t=>`<li>${t}</li>`).join('');
Auth.init();updateFavUI();Workout.init();syncFilters();
go(location.hash.slice(1)||'home',true);addEventListener('hashchange',()=>go(location.hash.slice(1)||'home'));

document.addEventListener('error',e=>{const t=e.target;if(t&&t.dataset&&'rm' in t.dataset)t.remove()},true);   // صورة مش موجودة: نخفيها ونفضل الإيموجي

/* مقدمة أول زيارة: كارتين (قبل/بعد) بيدخلوا يلفوا بسرعة وبعدين يقفوا مرة واحدة وتظهر الصورة */
const Intro={el:null,
  init(){this.el=$('#intro');$('#introB').src=INTRO.before;$('#introA').src=INTRO.after;
    $('#introSkip').onclick=$('#introGo').onclick=()=>this.close();$('#introReplay').onclick=()=>this.play();
    if(DB.get('fv:introSeen',0))this.el.hidden=true;else this.play()},
  play(){const el=this.el,figs=$$('.ic-wrap',el),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let n=0;
    el.hidden=false;el.classList.remove('out');$('#introGo').hidden=true;figs.forEach(f=>f.classList.remove('landed'));
    $$('.icard',el).forEach(c=>{c.style.animation='none';void c.offsetWidth;c.style.animation=''});
    const done=f=>{if(f.classList.contains('landed'))return;f.classList.add('landed');if(++n===figs.length)setTimeout(()=>{$('#introGo').hidden=false},500)};
    figs.forEach(f=>{if(reduce)return done(f);$('.icard',f).onanimationend=e=>{if(e.animationName==='spinin')done(f)}})},
  close(){DB.set('fv:introSeen',1);this.el.classList.add('out');setTimeout(()=>{this.el.hidden=true},500)}};
Intro.init();
