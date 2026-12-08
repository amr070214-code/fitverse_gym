/* storage.js — بدون تسجيل دخول: كل شيء (المفضلة، الجداول، السجل) بيتحفظ في متصفح الزائر.
   نسخة احتياطية: تصدير/استيراد ملف JSON عشان ينقل بياناته لجهاز تاني أو يحميها لو مسح بيانات المتصفح. */
/* أي ملف مستورد بيتنضّف: نصوص مقصوصة وأرقام وتمارين معروفة بس، عشان ما يدخلش محتوى غريب للصفحة */
const num=(v,d=0)=>Number.isFinite(+v)?+v:d,str=(v,n=80)=>String(v??'').slice(0,n);
const arr=a=>Array.isArray(a)?a:[];
const CLEAN={favs:a=>arr(a).map(x=>str(x,60)).filter(x=>EX.some(e=>e.id===x)),
  plans:a=>arr(a).slice(0,50).map(p=>({id:str(p.id,30)||'p'+Date.now(),name:str(p.name,60)||'Plan',days:arr(p.days).slice(0,14).map(d=>({name:str(d.name,40)||'Day',items:arr(d.items).slice(0,40).filter(i=>byName(str(i.en))).map(i=>({en:str(i.en),sets:num(i.sets,3),reps:num(i.reps,10),weight:num(i.weight),rest:num(i.rest,90)}))}))})).filter(p=>p.days.length),
  logs:a=>arr(a).slice(-1000).map(l=>({date:isNaN(new Date(l.date))?new Date().toISOString():new Date(l.date).toISOString(),plan:str(l.plan,60),day:str(l.day,40),min:num(l.min,30),items:arr(l.items).slice(0,60).filter(i=>byName(str(i.en))).map(i=>({en:str(i.en),sets:num(i.sets),reps:num(i.reps),weight:num(i.weight)}))}))};
const Backup={keys:()=>Object.keys(localStorage).filter(k=>k.startsWith('fv:')||k==='fv_theme'),
  export(){const o={};this.keys().forEach(k=>o[k]=localStorage.getItem(k));
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='fitverse-backup.json';a.click();URL.revokeObjectURL(a.href);toast('Backup downloaded · تم التنزيل')},
  import(file){if(file.size>2e6)return toast('File too large · الملف كبير','err');const r=new FileReader();
    r.onload=()=>{try{const o=JSON.parse(r.result);let n=0;
      for(const [k,v] of Object.entries(o)){if(typeof v!=='string')continue;
        if(k==='fv_theme'&&(v==='"dark"'||v==='"light"')){localStorage.setItem(k,v);n++;continue}
        const m=/^fv:guest:(favs|plans|logs)$/.exec(k);if(m){localStorage.setItem(k,JSON.stringify(CLEAN[m[1]](JSON.parse(v))));n++}}
      $('#backupDlg').close();toast(`Restored ${n} items · تم استرجاع البيانات`);go(App.cur,true);updateFavUI()}catch{toast('Invalid file · ملف غير صالح','err')}};r.readAsText(file)},
  open(){$('#backupBody').innerHTML=`<h3>Your data · بياناتك</h3><p class="mut">الموقع مجاني وبدون تسجيل. المفضلة والجداول والسجل محفوظة في متصفحك على هذا الجهاز. لنقلها لجهاز آخر أو حمايتها من المسح، نزّل نسخة احتياطية.</p>
    <div class="acts"><button class="btn" id="bkExp">Export · تصدير</button><label class="btn ghost" style="cursor:pointer">Import · استيراد<input id="bkImp" type="file" accept="application/json" hidden></label></div>`;
    $('#bkExp').onclick=()=>this.export();$('#bkImp').onchange=e=>e.target.files[0]&&this.import(e.target.files[0]);$('#backupDlg').showModal()}};
navigator.storage?.persist?.();   // نطلب من المتصفح عدم مسح البيانات تلقائياً
