/* workout.js — المؤقت المنبثق (⏰) + جدول التمارين: كل تمرين بطاقة بعدّادات وStart/Finish ووقت */
const Timer={rest:90,left:90,run:false,iv:null,
  fmt:s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`,
  beep(){try{const c=new AudioContext();[0,.25,.5].forEach(t=>{const o=c.createOscillator();o.connect(c.destination);o.frequency.value=880;o.start(c.currentTime+t);o.stop(c.currentTime+t+.15)});setTimeout(()=>c.close(),1200)}catch{}navigator.vibrate?.([200,100,200])},
  draw(){const r=$('#tRest');if(!r)return;r.textContent=this.fmt(this.left);$('#ring').style.setProperty('--p',this.rest?this.left/this.rest:0);
    $('#tToggle').textContent=this.run?'⏸ Pause · إيقاف':(this.left<this.rest&&this.left>0?'▶ Resume · كمّل':'▶ Start · ابدأ');
    $$('#presets .chip').forEach(b=>b.classList.toggle('on',+b.dataset.s===this.rest));
    if(!this.run&&document.activeElement.tagName!=='INPUT'){$('#tMin').value=Math.floor(this.rest/60);$('#tSec').value=this.rest%60}
    const live=this.run||(this.left<this.rest&&this.left>0);$('#alarmTxt').textContent=live?this.fmt(this.left):'';$('#alarmBtn').classList.toggle('on',this.run)},
  set(s){this.stop();this.rest=this.left=Math.min(5999,Math.max(1,Math.round(s)||1));this.draw()},
  start(){if(this.left<=0)this.left=this.rest;this.run=true;clearInterval(this.iv);
    this.iv=setInterval(()=>{this.left--;if(this.left<=0){this.stop();this.left=0;this.beep();toast('⏰ Time is up! · انتهى الوقت')}this.draw()},1000);this.draw()},
  stop(){this.run=false;clearInterval(this.iv);this.draw()},toggle(){this.run?this.stop():this.start()},reset(){this.stop();this.left=this.rest;this.draw()},
  fromInputs(){this.set((parseInt($('#tMin').value)||0)*60+Math.min(59,parseInt($('#tSec').value)||0))},
  init(){$('#alarmBtn').onclick=()=>{$('#timerDlg').showModal();this.draw()};
    $('#tToggle').onclick=()=>this.toggle();$('#tReset').onclick=()=>this.reset();
    $$('#presets .chip').forEach(b=>b.onclick=()=>this.set(+b.dataset.s));
    $$('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t,m=parseInt($('#tMin').value)||0,s=parseInt($('#tSec').value)||0;
      if(k==='m-')$('#tMin').value=Math.max(0,m-1);if(k==='m+')$('#tMin').value=Math.min(99,m+1);if(k==='s-')$('#tSec').value=Math.max(0,s-5);if(k==='s+')$('#tSec').value=Math.min(59,s+5);this.fromInputs()});
    ['#tMin','#tSec'].forEach(i=>$(i).addEventListener('change',()=>this.fromInputs()));this.draw()}};

const LIMITS={sets:[1,1,12],reps:[1,1,100],weight:[2.5,0,999]};   // [الخطوة، الأدنى، الأقصى]
const Workout={st:{p:0,d:0},run:null,tick:null,
  plans(){return DB.get(uk('plans'),[])},save(P){DB.set(uk('plans'),P)},
  cur(){let P=this.plans();if(!P.length){P=[{id:'p'+Date.now(),name:'My Plan',days:[{name:'Day 1',items:[]}]}];this.save(P)}
    this.st.p=Math.min(this.st.p,P.length-1);const p=P[this.st.p];this.st.d=Math.min(this.st.d,p.days.length-1);return{P,p,d:p.days[this.st.d]}},
  isRun(i){const r=this.run;return !!r&&r.i===i&&r.p===this.st.p&&r.d===this.st.d},
  secs(it,i){return Math.floor((+it.time||0)+(this.isRun(i)?(Date.now()-this.run.t0)/1000:0))},
  flush(){const r=this.run;if(!r)return;const P=this.plans(),it=P[r.p]?.days[r.d]?.items[r.i];
    if(it){it.time=Math.floor((+it.time||0)+(Date.now()-r.t0)/1000);it.done=true;this.save(P)}this.run=null;clearInterval(this.tick)},
  draw(){const {d}=this.cur();let tot=0;d.items.forEach((it,i)=>{const s=this.secs(it,i);tot+=s;const el=$(`[data-timer="${i}"]`);if(el)el.textContent=Timer.fmt(s)});const t=$('#totT');if(t)t.textContent=Timer.fmt(tot)},
  ctr:(f,label,sub,v,i)=>`<div class="c"><span>${label}<small>${sub}</small></span><div><button data-w="dec" data-f="${f}" data-i="${i}" aria-label="-">−</button><output>${esc(v)}</output><button data-w="inc" data-f="${f}" data-i="${i}" aria-label="+">+</button></div></div>`,
  render(){const root=$('#builderRoot');if(!Auth.current()){root.innerHTML=Auth.gate(REASON.workout);return}
    const {P,p,d}=this.cur(),I=d.items;
    root.innerHTML=`<div class="wk-top"><select id="wPlan" aria-label="Plan">${P.map((x,i)=>`<option value="${i}" ${i===this.st.p?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
      <details class="menu"><summary aria-label="Plan options">⋯</summary><div class="pop"><button data-w="newPlan">＋ New plan · جدول جديد</button><button data-w="renPlan">✎ Rename · تسمية</button><button data-w="delPlan">🗑 Delete · حذف</button></div></details></div>
      <div class="days">${p.days.map((x,i)=>`<button class="${i===this.st.d?'on':''}" data-w="day" data-i="${i}">${esc(x.name)}</button>`).join('')}<button class="plus" data-w="addDay">＋ Day</button>
        <details class="menu"><summary aria-label="Day options">⋯</summary><div class="pop"><button data-w="renDay">✎ Rename day · تسمية</button><button data-w="dup">⧉ Duplicate · نسخ</button><button data-w="delDay">🗑 Delete day · حذف</button></div></details></div>
      <button class="addbtn" data-w="openAdd"><span>＋</span>Add exercise · إضافة تدريب</button>
      ${I.length?I.map((it,i)=>{const e=byName(it.en),run=this.isRun(i),fin=!run&&it.done&&it.time>0;return `<article class="ex ${run?'run':fin?'fin':''}">
        <div class="ex-top"><span class="num">${i+1}</span><div class="ex-name"><b>${esc(it.en)}</b><small>${e?esc(e.ar):''}</small></div>
          <div class="ex-act"><button data-w="open" data-i="${i}" title="How to" aria-label="How to">ⓘ</button><button data-w="up" data-i="${i}" aria-label="Up">↑</button><button data-w="dn" data-i="${i}" aria-label="Down">↓</button><button data-w="rm" data-i="${i}" aria-label="Remove">✕</button></div></div>
        <div class="ctr">${this.ctr('sets','Sets','مجموعات',it.sets,i)}${this.ctr('reps','Reps','تكرارات',it.reps,i)}${this.ctr('weight','Weight kg','الوزن',it.weight||0,i)}</div>
        <div class="ex-foot"><button class="btn sm" data-w="go" data-i="${i}">${run?'● Running':fin?'↺ Restart':(+it.time>0?'▶ Resume':'▶ Start')}</button><button class="btn sm ghost" data-w="stop" data-i="${i}">■ Finish</button><span class="tm" data-timer="${i}">${Timer.fmt(this.secs(it,i))}</span></div></article>`}).join('')
        +`<div class="savebar"><div><small>Total · الوقت</small><b id="totT">00:00</b></div><button class="btn" data-w="save">✓ Save · حفظ</button></div>`
      :`<div class="guide"><h3>Start in 3 steps · ابدأ بـ 3 خطوات</h3><ol><li>Tap “Add exercise” · اضغط إضافة تدريب.</li><li>Set sets, reps and weight with + / − · اضبط العدّادات.</li><li>Press Start, then Finish when done · ابدأ ثم أنهِ.</li></ol>
        <div class="bar"><button class="btn" data-go="programs">📋 Ready programs · برامج جاهزة</button></div></div>`}`;
    this.draw()},
  openAdd(){$('#aq').value='';this.renderAdd('');$('#addDlg').showModal();$('#aq').focus()},
  renderAdd(q){const t=norm(q).split(' ').filter(Boolean),L=EX.filter(e=>t.every(w=>e.hay.includes(w))).slice(0,40);
    $('#alist').innerHTML=L.map(e=>`<button data-addx="${esc(e.en)}"><div class="xth">${REF[e.id]?`<img loading="lazy" alt="" src="${IMG_BASE}${REF[e.id].d}/0.jpg" data-rm>`:MUS[e.muscle][2]}</div><div class="xi"><b>${esc(e.en)}</b><small>${esc(e.ar)} · ${MUS[e.muscle][0]}</small></div><span class="plus">＋</span></button>`).join('')||'<p class="mut">No results · مفيش نتائج</p>'},
  addEx(en){const {P,d}=this.cur();d.items.push({en,sets:3,reps:10,weight:0,time:0,done:false});this.save(P);$('#addDlg').close();toast(`Added · أضيف: ${en}`);this.render();
    const c=$$('.ex');c[c.length-1]?.scrollIntoView({behavior:'smooth',block:'center'})},
  act(a,el){const i=+el.dataset.i;
    if(a==='go'&&this.isRun(i))return;
    if(a==='stop'){if(this.isRun(i)){const n=this.plans()[this.run.p].days[this.run.d].items[i].en;this.flush();toast(`✓ ${n} · ${Timer.fmt(this.secs(this.cur().d.items[i],i))}`)}
      else{const {P,d}=this.cur(),it=d.items[i];if(+it.time>0){it.done=true;this.save(P)}else toast('Press Start first · اضغط Start الأول','err')}return this.render()}
    if(!['inc','dec','open','openAdd'].includes(a))this.flush();            // أي تغيير في الجدول بيوقف التمرين الشغّال ويحفظ وقته
    const {P,p,d}=this.cur(),I=d.items,it=I[i];
    const nudge=dir=>{const f=el.dataset.f,[s,mn,mx]=LIMITS[f];it[f]=Math.min(mx,Math.max(mn,Math.round(((parseFloat(it[f])||0)+dir*s)*100)/100))};
    const A={newPlan:()=>{const n=prompt('Plan name · اسم الجدول');if(n){P.push({id:'p'+Date.now(),name:n.slice(0,60),days:[{name:'Day 1',items:[]}]});this.st={p:P.length-1,d:0}}},
      renPlan:()=>{const n=prompt('Plan name',p.name);if(n)p.name=n.slice(0,60)},delPlan:()=>{if(confirm('Delete plan? · حذف الجدول؟')){P.splice(this.st.p,1);this.st={p:0,d:0}}},
      day:()=>{this.st.d=i},addDay:()=>{p.days.push({name:'Day '+(p.days.length+1),items:[]});this.st.d=p.days.length-1},
      dup:()=>{p.days.splice(this.st.d+1,0,{name:d.name+' copy',items:JSON.parse(JSON.stringify(I)).map(x=>({...x,time:0,done:false}))});this.st.d++},
      renDay:()=>{const n=prompt('Day name',d.name);if(n)d.name=n.slice(0,40)},delDay:()=>{if(p.days.length>1){p.days.splice(this.st.d,1);this.st.d=0}else toast('Keep at least one day · لازم يوم واحد','err')},
      up:()=>{if(i>0)[I[i-1],I[i]]=[I[i],I[i-1]]},dn:()=>{if(i<I.length-1)[I[i+1],I[i]]=[I[i],I[i+1]]},rm:()=>I.splice(i,1),
      inc:()=>nudge(1),dec:()=>nudge(-1),open:()=>{openDetail(it.en);return 'nosave'},openAdd:()=>{this.openAdd();return 'nosave'},
      go:()=>{if(it.done){it.time=0;it.done=false}this.run={p:this.st.p,d:this.st.d,i,t0:Date.now()};clearInterval(this.tick);this.tick=setInterval(()=>this.draw(),1000)},
      save:()=>{if(!I.length)return toast('Add exercises first · أضف تمارين أولاً','err'),'nosave';
        const tot=I.reduce((s,x)=>s+(Math.floor(+x.time)||0),0);
        Dash.add({date:new Date().toISOString(),plan:p.name,day:d.name,min:Math.max(1,Math.round(tot/60)||30),items:I.map(x=>({en:x.en,sets:+x.sets||0,reps:parseInt(x.reps)||0,weight:+x.weight||0}))});
        I.forEach(x=>{x.time=0;x.done=false});toast('Saved to your dashboard · اتسجّل في لوحتك')}};
    if(!A[a])return;if(A[a]()!=='nosave')this.save(P);this.render()},
  saveProgram(id){this.flush();const pr=PROGRAMS.find(x=>x.id===id),P=this.plans();P.push(buildProgram(pr));this.save(P);this.st={p:P.length-1,d:0};toast('Saved to My Workouts · اتحفظ في جداولك')},
  init(){const r=$('#builderRoot');
    r.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b)this.act(b.dataset.w,b)});
    r.addEventListener('change',e=>{if(e.target.id==='wPlan'){this.flush();this.st={p:+e.target.value,d:0};this.render()}});
    $('#aq').addEventListener('input',e=>this.renderAdd(e.target.value));
    $('#aq').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('#alist [data-addx]');if(b)this.addEx(b.dataset.addx)}});
    $('#alist').addEventListener('click',e=>{const b=e.target.closest('[data-addx]');if(b)this.addEx(b.dataset.addx)});
    Timer.init()}};
