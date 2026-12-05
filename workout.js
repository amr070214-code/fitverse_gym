/* workout.js — منشئ الجداول (وضع تمرين بتتبّع المجموعات) + مؤقت الراحة */
const Timer={rest:90,left:90,run:false,iv:null,sw:0,swRun:false,swIv:null,
  fmt:s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`,
  beep(){try{const c=new AudioContext(),o=c.createOscillator();o.connect(c.destination);o.frequency.value=880;o.start();setTimeout(()=>{o.stop();c.close()},350)}catch{}},
  draw(){const r=$('#tRest');if(!r)return;r.textContent=this.fmt(this.left);$('#ring').style.setProperty('--p',this.rest?this.left/this.rest:0);
    $('#tToggle').textContent=this.run?'⏸ Pause · إيقاف':(this.left<this.rest&&this.left>0?'▶ Resume · استئناف':'▶ Start · ابدأ');
    $$('#presets .chip').forEach(b=>b.classList.toggle('on',+b.dataset.s===this.rest));const s=$('#tSw');if(s)s.textContent=this.fmt(this.sw)},
  set(s){this.stop();this.rest=this.left=s;this.draw()},
  start(s){if(s)this.rest=this.left=s;if(this.left<=0)this.left=this.rest;this.run=true;clearInterval(this.iv);
    this.iv=setInterval(()=>{this.left--;if(this.left<=0){this.stop();this.left=0;this.beep();toast('Rest over — next set! · انتهت الراحة')}this.draw()},1000);this.draw()},
  stop(){this.run=false;clearInterval(this.iv);this.draw()},toggle(){this.run?this.stop():this.start()},reset(){this.stop();this.left=this.rest;this.draw()},
  swStart(){if(this.swRun)return;this.swRun=true;this.swIv=setInterval(()=>{this.sw++;this.draw()},1000)},
  swStop(){this.swRun=false;clearInterval(this.swIv)}};

const LIMITS={sets:[1,1,12],reps:[1,1,100],weight:[2.5,0,999],rest:[15,0,600]};   // [الخطوة، الأدنى، الأقصى]
const Workout={st:{p:0,d:0},done:{},
  plans(){return DB.get(uk('plans'),[])},save(P){DB.set(uk('plans'),P)},
  cur(){let P=this.plans();if(!P.length){P=[{id:'p'+Date.now(),name:'My Plan',days:[{name:'Day 1',items:[]}]}];this.save(P)}
    this.st.p=Math.min(this.st.p,P.length-1);const p=P[this.st.p];this.st.d=Math.min(this.st.d,p.days.length-1);return{P,p,d:p.days[this.st.d]}},
  key:(p,d,i)=>`${p.id}|${d}|${i}`,
  step:(f,label,v,i)=>`<div class="st"><span>${label}</span><div><button data-w="dec" data-f="${f}" data-i="${i}" aria-label="-">−</button><input data-f="${f}" data-i="${i}" value="${esc(v)}" inputmode="decimal"><button data-w="inc" data-f="${f}" data-i="${i}" aria-label="+">+</button></div></div>`,
  render(){const {P,p,d}=this.cur(),root=$('#builderRoot'),I=d.items;
    const tot=I.reduce((s,x)=>s+(+x.sets||0),0),dn=I.reduce((s,x,i)=>s+Math.min(this.done[this.key(p,this.st.d,i)]||0,+x.sets||0),0);
    root.innerHTML=`<div class="wk-head"><div class="wk-plan"><select id="wPlan" aria-label="Plan">${P.map((x,i)=>`<option value="${i}" ${i===this.st.p?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
        <details class="menu"><summary aria-label="Plan options">⋯</summary><div class="pop"><button data-w="newPlan">＋ New plan · جدول جديد</button><button data-w="renPlan">✎ Rename · تسمية</button><button data-w="delPlan">🗑 Delete · حذف</button></div></details></div>
      <div class="wk-session"><span class="clock" title="Workout time"><small>Workout · مدة التمرين</small><b id="tSw">${Timer.fmt(Timer.sw)}</b></span>
        ${Timer.swRun?'':'<button class="btn sm" data-w="start">▶ Start workout · ابدأ</button>'}<button class="btn sm ${Timer.swRun?'':'ghost'}" data-w="finish">✓ Finish · أنهِ</button></div></div>
      <div class="days">${p.days.map((x,i)=>`<button class="${i===this.st.d?'on':''}" data-w="day" data-i="${i}">${esc(x.name)}</button>`).join('')}<button class="plus" data-w="addDay" aria-label="Add day">＋ Day</button>
        <details class="menu"><summary aria-label="Day options">⋯</summary><div class="pop"><button data-w="renDay">✎ Rename day · تسمية</button><button data-w="dup">⧉ Duplicate · نسخ</button><button data-w="delDay">🗑 Delete day · حذف</button></div></details></div>
      ${I.length?`<div class="prog"><div><i style="width:${tot?dn/tot*100:0}%"></i></div><span>${dn} / ${tot} sets · مجموعات</span></div>`:''}
      <div class="addrow"><input id="wAdd" list="exlist" placeholder="＋ Search an exercise to add · ابحث عن تمرين وأضفه" autocomplete="off"><button class="btn sm" data-w="add">Add · إضافة</button></div>
      ${I.length?I.map((it,i)=>{const e=byName(it.en),dc=this.done[this.key(p,this.st.d,i)]||0,n=+it.sets||0;return `<article class="ex ${dc>=n&&n?'fin':''}">
        <div class="ex-top"><span class="num">${i+1}</span><div class="ex-name"><b>${esc(it.en)}</b><small>${e?esc(e.ar):''}</small></div>
          <div class="ex-act"><button data-w="open" data-i="${i}" title="How to · الشرح">ⓘ</button><button data-w="up" data-i="${i}" title="Up">↑</button><button data-w="dn" data-i="${i}" title="Down">↓</button><button data-w="rm" data-i="${i}" title="Remove">✕</button></div></div>
        <div class="steps">${this.step('sets','Sets · مجموعات',it.sets,i)}${this.step('reps','Reps · تكرارات',it.reps,i)}${this.step('weight','Kg · وزن',it.weight===''?0:it.weight,i)}${this.step('rest','Rest s · راحة',it.rest,i)}</div>
        <div class="dots"><span>${dc>=n&&n?'Done ✓ · تمّ':'Tap after each set · اضغط بعد كل مجموعة'}</span>${[...Array(n)].map((_,k)=>`<button class="dot ${dc>k?'on':''}" data-w="dot" data-i="${i}" data-k="${k+1}" aria-label="Set ${k+1}">${k+1}</button>`).join('')}</div></article>`}).join('')
      :`<div class="guide"><h3>Start in 3 simple steps · ابدأ بـ 3 خطوات</h3><ol><li>Add exercises above, or pick a ready-made program. · أضف تمارين أو اختر برنامج جاهز.</li><li>Set your sets, reps and weight with the + / − buttons. · اضبط المجموعات والتكرارات والوزن.</li><li>Tap a set when you finish it — the rest timer starts by itself. · اضغط المجموعة بعد ما تخلّصها والراحة تبدأ لوحدها.</li></ol>
        <div class="bar"><button class="btn" data-go="programs">📋 Ready programs · برامج جاهزة</button><button class="btn ghost" data-go="library">📚 Browse exercises · التمارين</button></div></div>`}`;
    Timer.draw()},
  act(a,el){const {P,p,d}=this.cur(),i=+el.dataset.i,I=d.items,it=I[i];
    const nudge=dir=>{const f=el.dataset.f,[s,mn,mx]=LIMITS[f];it[f]=Math.min(mx,Math.max(mn,Math.round(((parseFloat(it[f])||0)+dir*s)*100)/100))};
    const A={newPlan:()=>{const n=prompt('Plan name · اسم الجدول');if(n){P.push({id:'p'+Date.now(),name:n,days:[{name:'Day 1',items:[]}]});this.st={p:P.length-1,d:0}}},
      renPlan:()=>{const n=prompt('Plan name',p.name);if(n)p.name=n},delPlan:()=>{if(confirm('Delete plan? · حذف الجدول؟')){P.splice(this.st.p,1);this.st={p:0,d:0}}},
      day:()=>{this.st.d=i},addDay:()=>{p.days.push({name:'Day '+(p.days.length+1),items:[]});this.st.d=p.days.length-1},
      dup:()=>{p.days.splice(this.st.d+1,0,{name:d.name+' copy',items:JSON.parse(JSON.stringify(I))});this.st.d++},
      renDay:()=>{const n=prompt('Day name',d.name);if(n)d.name=n},delDay:()=>{if(p.days.length>1){p.days.splice(this.st.d,1);this.st.d=0}else toast('Keep at least one day · لازم يوم واحد على الأقل','err')},
      add:()=>{const e=byName($('#wAdd').value);if(!e)return toast('Pick an exercise from the list · اختر تمرين من القائمة','err');I.push({en:e.en,sets:3,reps:10,weight:0,rest:90})},
      up:()=>{if(i>0)[I[i-1],I[i]]=[I[i],I[i-1]]},dn:()=>{if(i<I.length-1)[I[i+1],I[i]]=[I[i],I[i+1]]},rm:()=>I.splice(i,1),
      inc:()=>nudge(1),dec:()=>nudge(-1),
      open:()=>{openDetail(it.en);return 'nosave'},
      dot:()=>{const k=+el.dataset.k,key=this.key(p,this.st.d,i),cur=this.done[key]||0;
        if(cur===k)this.done[key]=k-1;else{this.done[key]=k;if(k<(+it.sets||0)&&+it.rest>0){Timer.start(+it.rest);toast(`Rest ${it.rest}s · راحة`)}else if(k>=(+it.sets||0))toast(`${it.en} done ✓ · تمّ`)}return 'nosave'},
      start:()=>{Timer.swStart();toast('Workout started · بدأ التمرين');return 'nosave'},
      finish:()=>{if(!I.length)return toast('Add exercises first · أضف تمارين أولاً','err'),'nosave';
        Dash.add({date:new Date().toISOString(),plan:p.name,day:d.name,min:Math.max(1,Math.round(Timer.sw/60)||30),items:I.map(x=>({en:x.en,sets:+x.sets||0,reps:parseInt(x.reps)||0,weight:+x.weight||0}))});
        Timer.swStop();Timer.sw=0;this.done={};toast('Workout saved to your dashboard · اتسجّل في لوحتك');return 'nosave'}};
    if(!A[a])return;if(A[a]()!=='nosave')this.save(P);this.render()},
  saveProgram(id){const pr=PROGRAMS.find(x=>x.id===id),P=this.plans();P.push(buildProgram(pr));this.save(P);this.st={p:P.length-1,d:0};this.done={};toast('Saved to My Workouts — open it from the menu · اتحفظ في جداولك')},
  init(){const r=$('#builderRoot');
    r.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b)this.act(b.dataset.w,b)});
    r.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='wAdd')this.act('add',e.target)});
    r.addEventListener('change',e=>{if(e.target.id==='wPlan'){this.st={p:+e.target.value,d:0};return this.render()}
      const f=e.target.dataset.f;if(f){const {P,d}=this.cur();d.items[+e.target.dataset.i][f]=e.target.value;this.save(P);this.render()}});
    $('#tToggle').onclick=()=>Timer.toggle();$('#tReset').onclick=()=>Timer.reset();
    $$('#presets .chip').forEach(b=>b.onclick=()=>Timer.set(+b.dataset.s));Timer.draw()}};
