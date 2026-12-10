/* dashboard.js — سجل التدريب والإحصائيات والرسوم والإنجازات */
const Dash={logs:()=>DB.get(uk('logs'),[]),add(l){const L=this.logs();L.push(l);DB.set(uk('logs'),L)},
  vol:l=>l.items.reduce((s,x)=>s+x.sets*x.reps*x.weight,0),
  streak(L){const days=new Set(L.map(l=>l.date.slice(0,10)));let n=0,d=new Date();if(!days.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);
    while(days.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1)}return n},
  bars(vals,labels){const m=Math.max(...vals,1);return `<svg viewBox="0 0 320 140" class="chart" role="img">${vals.map((v,i)=>{const h=v/m*100;return `<g><rect x="${i*40+8}" y="${110-h}" width="26" height="${h}" rx="5"><title>${labels[i]}: ${Math.round(v)} kg</title></rect><text x="${i*40+21}" y="130" text-anchor="middle">${labels[i]}</text></g>`}).join('')}</svg>`},
  line(pts){if(pts.length<2)return '<p class="mut">Log this exercise 2+ times to see progress · سجّل التمرين مرتين على الأقل</p>';
    const mx=Math.max(...pts.map(p=>p[1]),1),mn=Math.min(...pts.map(p=>p[1]));const X=i=>10+i*(300/(pts.length-1)),Y=v=>110-((v-mn)/((mx-mn)||1))*90;
    return `<svg viewBox="0 0 320 140" class="chart line"><polyline points="${pts.map((p,i)=>X(i)+','+Y(p[1])).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p[1])}" r="5"><title>${p[0]}: ${p[1]} kg</title></circle>`).join('')}</svg>`},
  render(){const root=$('#dashRoot');if(!Auth.current()){root.innerHTML=Auth.gate('سجّل دخولك عشان تتابع تقدمك · Sign in to track your progress');return}
    const L=this.logs(),hrs=L.reduce((s,l)=>s+l.min,0)/60,vol=L.reduce((s,l)=>s+this.vol(l),0),st=this.streak(L);
    const wk=[...Array(8)].map((_,i)=>{const e=new Date();e.setDate(e.getDate()-(7-i)*7);const s=new Date(e);s.setDate(s.getDate()-7);return [s,e]});
    const wv=wk.map(([s,e])=>L.filter(l=>{const d=new Date(l.date);return d>s&&d<=e}).reduce((a,l)=>a+this.vol(l),0)),wl=wk.map(([,e])=>`${e.getDate()}/${e.getMonth()+1}`);
    const done=[...new Set(L.flatMap(l=>l.items.map(x=>x.en)))],sel=this.sel&&done.includes(this.sel)?this.sel:done[0];
    const pts=sel?L.map(l=>[l.date.slice(0,10),Math.max(0,...l.items.filter(x=>x.en===sel).map(x=>x.weight))]).filter(p=>p[1]>0):[];
    const B=[['First workout · أول تمرين',L.length>=1],['5 workouts · 5 تمارين',L.length>=5],['10 workouts · 10 تمارين',L.length>=10],['3-day streak · 3 أيام متتالية',st>=3],['10 hours · 10 ساعات',hrs>=10],['10,000 kg volume · 10 طن',vol>=1e4]];
    const favs=DB.get(uk('favs'),[]).map(byName).filter(Boolean);
    root.innerHTML=`<h2>Your Dashboard · لوحتي</h2><div class="stats">${[['Workouts · تمارين',L.length],['Hours · ساعات',hrs.toFixed(1)],['Volume kg · الحجم',Math.round(vol).toLocaleString()],['Streak · أيام متتالية',st]].map(([l,v])=>`<div class="glass stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
     <div class="cols"><div class="glass"><h3>Weekly volume · الحجم الأسبوعي</h3>${this.bars(wv,wl)}</div>
     <div class="glass"><h3>Progress · التطور</h3>${done.length?`<select id="dSel">${done.map(x=>`<option ${x===sel?'selected':''}>${esc(x)}</option>`).join('')}</select>${this.line(pts)}`:'<p class="mut">No data yet · لا توجد بيانات</p>'}</div></div>
     <div class="glass"><h3>Quick log · تسجيل سريع</h3><form id="qlog" class="bar"><input id="qEx" list="exlist" placeholder="Exercise" required><input id="qS" type="number" min="1" placeholder="Sets" required><input id="qR" type="number" min="1" placeholder="Reps" required><input id="qW" type="number" min="0" step="0.5" placeholder="Kg" required><input id="qM" type="number" min="1" placeholder="Minutes" value="30"><button class="btn sm">Log · سجّل</button></form></div>
     <div class="cols"><div class="glass"><h3>Badges · الإنجازات</h3><div class="badges">${B.map(([n,ok])=>`<span class="badge ${ok?'got':''}">${ok?'🏅':'🔒'} ${n}</span>`).join('')}</div></div>
     <div class="glass"><h3>Favorites · المفضلة</h3>${favs.length?favs.map(e=>`<button class="chip" data-open="${esc(e.en)}">${esc(e.en)}</button>`).join(' '):'<p class="mut">No favorites yet · لا توجد مفضلة</p>'}</div></div>
     <div class="glass"><h3>History · السجل</h3>${L.length?[...L].reverse().slice(0,10).map(l=>`<div class="hist"><b>${new Date(l.date).toLocaleDateString()}</b> ${esc(l.plan)} — ${esc(l.day)}<span>${Number(l.min)||0} min · ${Math.round(this.vol(l))} kg</span></div>`).join(''):'<p class="mut">No workouts logged yet · لا توجد تمارين مسجلة</p>'}</div>`;
    $('#dSel')?.addEventListener('change',e=>{this.sel=e.target.value;this.render()});
    $('#qlog').onsubmit=e=>{e.preventDefault();const en=$('#qEx').value;if(!byName(en))return toast('Pick an exercise from the list','err');
      this.add({date:new Date().toISOString(),plan:'Quick log',day:'—',min:+$('#qM').value||30,items:[{en,sets:+$('#qS').value,reps:+$('#qR').value,weight:+$('#qW').value}]});toast('Logged · تم');this.render()}}};
