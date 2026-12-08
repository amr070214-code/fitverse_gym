/* search.js — بحث حي + اقتراحات + فلاتر */
const Search={f:{q:'',muscle:'all',equip:'all',level:0,type:'all',sort:'default'},
  run(){const t=norm(this.f.q).split(' ').filter(Boolean),f=this.f;
    let r=EX.filter(e=>(f.muscle==='all'||e.muscle===f.muscle||(f.muscle==='legs'&&LEGS.includes(e.muscle)))&&(f.equip==='all'||e.equip===f.equip)&&(!f.level||e.level===f.level)&&(f.type==='all'||e.type===f.type)&&t.every(w=>e.hay.includes(w)));
    if(f.sort==='az')r=[...r].sort((a,b)=>a.en.localeCompare(b.en));if(f.sort==='level')r=[...r].sort((a,b)=>a.level-b.level);return r},
  reset(){this.f={q:'',muscle:'all',equip:'all',level:0,type:'all',sort:'default'}},
  suggest(q){q=norm(q);if(!q)return[];const out=[];
    EX.forEach(e=>{if(e.hay.includes(q)&&out.length<6)out.push({label:`${e.en} · ${e.ar}`,q:e.en})});
    Object.entries(MUS).forEach(([k,m])=>{if(norm(m.join(' ')).includes(q)&&out.length<8)out.push({label:`${m[0]} · ${m[1]} (muscle)`,q:m[0]})});return out},
  attach(input,box,onPick){const draw=()=>{const s=this.suggest(input.value);box.hidden=!s.length;box.innerHTML=s.map((x,i)=>`<button type="button" data-i="${i}">${esc(x.label)}</button>`).join('');box._s=s};
    input.addEventListener('input',()=>{draw();onPick(input.value,false)});input.addEventListener('focus',draw);
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){box.hidden=true;onPick(input.value,true)}if(e.key==='Escape')box.hidden=true});
    box.addEventListener('mousedown',e=>{const b=e.target.closest('button');if(b){const s=box._s[b.dataset.i];input.value=s.q;box.hidden=true;onPick(s.q,true)}});
    input.addEventListener('blur',()=>setTimeout(()=>box.hidden=true,150))}};
