/* auth.js — حسابات محلية على جهاز الزائر + استرجاع بكود + نسخة احتياطية.
   مهم: الحسابات والبيانات محفوظة في متصفح الزائر نفسه (مفيش سيرفر)، فمش بتتزامن بين الأجهزة والإيميل بيتبعت بس لكود استرجاع كلمة السر (EmailJS).
   كلمات المرور متشفّرة (PBKDF2 + salt). لحسابات حقيقية عبر الأجهزة محتاج Backend (Firebase / Supabase). */
const num=(v,d=0)=>Number.isFinite(+v)?+v:d,str=(v,n=80)=>String(v??'').slice(0,n),arr=a=>Array.isArray(a)?a:[];
const b64=u=>btoa(String.fromCharCode(...u)),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
/* أي ملف مستورد بيتنضّف: نصوص مقصوصة وأرقام وتمارين معروفة بس */
const CLEAN={favs:a=>arr(a).map(x=>str(x,60)).filter(x=>EX.some(e=>e.id===x)),
  plans:a=>arr(a).slice(0,50).map(p=>({id:str(p.id,30)||'p'+Date.now(),name:str(p.name,60)||'Plan',days:arr(p.days).slice(0,14).map(d=>({name:str(d.name,40)||'Day',items:arr(d.items).slice(0,40).filter(i=>byName(str(i.en))).map(i=>({en:str(i.en),sets:num(i.sets,3),reps:num(i.reps,10),weight:num(i.weight),rest:num(i.rest,90)}))}))})).filter(p=>p.days.length),
  logs:a=>arr(a).slice(-1000).map(l=>({date:isNaN(new Date(l.date))?new Date().toISOString():new Date(l.date).toISOString(),plan:str(l.plan,60),day:str(l.day,40),min:num(l.min,30),items:arr(l.items).slice(0,60).filter(i=>byName(str(i.en))).map(i=>({en:str(i.en),sets:num(i.sets),reps:num(i.reps),weight:num(i.weight)}))}))};
const REASON={fav:'سجّل دخولك عشان تحفظ المفضلة · Sign in to save your favorites',workout:'سجّل دخولك عشان تعمل جداولك وتحفظها · Sign in to create and save your workouts',backup:'سجّل دخولك الأول · Sign in first'};

/* إعدادات EmailJS: حط القيم من حسابك على emailjs.com */
const MAIL={service:'service_58ykbse',template:'template_u23ypau',key:'tAz2PpQzpE-pzEqZ1'};

const Auth={pending:null,otp:null,
  async sendOtp(email){email=this.cleanEmail(email);const u=this.users()[email];
    if(!u)throw Error('مفيش حساب بالبريد ده على الجهاز ده · No account with this email on this device');
    if(MAIL.key.startsWith('YOUR_'))throw Error('خدمة الإيميل لسه مش متظبطة · Email service is not configured');
    const wait=Math.ceil((DB.get('fv_otp_at',0)+60000-Date.now())/1000);if(wait>0)throw Error(`استنى ${wait} ثانية · Wait ${wait}s`);
    const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
    const r=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({service_id:MAIL.service,template_id:MAIL.template,user_id:MAIL.key,template_params:{to_email:email,name:u.name,code}})}).catch(()=>null);
    if(!r?.ok)throw Error('الإيميل ما اتبعتش، حاول تاني · Could not send the email');
    DB.set('fv_otp_at',Date.now());this.otp={email,code,exp:Date.now()+600000,tries:0}},
  async resetOtp(code,pw,pw2){const o=this.otp;
    if(!o||Date.now()>o.exp||o.tries>=5){this.otp=null;throw Error('الكود انتهى، اطلب كود جديد · Code expired, request a new one')}
    this.checkPw(pw,pw2);if(!this.eq(String(code).trim(),o.code)){o.tries++;throw Error('الكود غلط · Wrong code')}
    const U=this.users(),u=U[o.email],s=crypto.getRandomValues(new Uint8Array(16));u.salt=b64(s);u.hash=await this.hash(pw,s);
    const nc=await this.rotateCode(u);DB.set('fv_users',U);this.clearFails(o.email);DB.set('fv_session',{email:o.email,name:u.name});this.otp=null;return nc},
  users:()=>DB.get('fv_users',{}),current:()=>DB.get('fv_session',null),email(){return this.current()?.email||'guest'},
  async hash(pw,salt){if(!window.crypto?.subtle)throw Error('افتح الموقع عبر https أو localhost · Open the site over https or localhost');
    const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
    return b64(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256)))},
  eq(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0},
  newCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(16));return [0,1,2,3].map(g=>[...r.slice(g*4,g*4+4)].map(x=>A[x%32]).join('')).join('-')},
  normCode:c=>String(c).toUpperCase().replace(/[^A-Z0-9]/g,''),
  cleanEmail:e=>String(e).trim().toLowerCase(),
  /* قفل مؤقت بعد 5 محاولات غلط */
  locked(e){const a=DB.get('fv_att',{})[e];return a&&a.until>Date.now()?Math.ceil((a.until-Date.now())/1000):0},
  fail(e){const m=DB.get('fv_att',{}),a=m[e]||{n:0,until:0};a.n++;if(a.n>=5)a.until=Date.now()+60000*Math.min(30,2**(a.n-5));m[e]=a;DB.set('fv_att',m)},
  clearFails(e){const m=DB.get('fv_att',{});delete m[e];DB.set('fv_att',m)},
  guardLock(e){const w=this.locked(e);if(w)throw Error(`محاولات كتير، استنى ${w} ثانية · Too many attempts, wait ${w}s`)},
  checkPw(pw,pw2){if(pw.length<8)throw Error('كلمة المرور 8 أحرف على الأقل · Password needs 8+ characters');if(pw2!==undefined&&pw!==pw2)throw Error('كلمتين المرور مش متطابقتين · Passwords do not match')},
  async rotateCode(u){const rs=crypto.getRandomValues(new Uint8Array(16)),code=this.newCode();u.rsalt=b64(rs);u.rhash=await this.hash(this.normCode(code),rs);return code},
  adoptGuest(e){['favs','plans','logs'].forEach(k=>{try{const g=localStorage.getItem('fv:guest:'+k);if(g&&!localStorage.getItem(`fv:${e}:${k}`)){localStorage.setItem(`fv:${e}:${k}`,g);localStorage.removeItem('fv:guest:'+k)}}catch{}})},
  async register(name,email,pw,pw2){email=this.cleanEmail(email);if(!/^\S+@\S+\.\S+$/.test(email)||email.length>120)throw Error('بريد غير صالح · Invalid email');this.checkPw(pw,pw2);
    const U=this.users();if(U[email])throw Error('الإيميل ده عنده حساب بالفعل · This email already has an account');
    const s=crypto.getRandomValues(new Uint8Array(16)),u=U[email]={name:str(name,40).trim()||email.split('@')[0],salt:b64(s),hash:await this.hash(pw,s)};
    const code=await this.rotateCode(u);DB.set('fv_users',U);this.adoptGuest(email);DB.set('fv_session',{email,name:u.name});return code},
  async login(email,pw){email=this.cleanEmail(email);this.guardLock(email);const u=this.users()[email];let ok=false;
    if(u)ok=this.eq(await this.hash(pw,unb64(u.salt)),u.hash);else await this.hash(pw,new Uint8Array(16));
    if(!ok){this.fail(email);throw Error('البريد أو كلمة المرور غلط · Wrong email or password')}this.clearFails(email);DB.set('fv_session',{email,name:u.name})},
  async reset(email,code,pw,pw2){email=this.cleanEmail(email);this.guardLock(email);this.checkPw(pw,pw2);const U=this.users(),u=U[email];let ok=false;
    if(u)ok=this.eq(await this.hash(this.normCode(code),unb64(u.rsalt)),u.rhash);else await this.hash('x',new Uint8Array(16));
    if(!ok){this.fail(email);throw Error('البريد أو كود الاسترجاع غلط · Email or recovery code is wrong')}
    const s=crypto.getRandomValues(new Uint8Array(16));u.salt=b64(s);u.hash=await this.hash(pw,s);const nc=await this.rotateCode(u);DB.set('fv_users',U);this.clearFails(email);DB.set('fv_session',{email,name:u.name});return nc},
  async verify(pw){const e=this.current()?.email,u=this.users()[e];this.guardLock(e);if(!u||!this.eq(await this.hash(pw,unb64(u.salt)),u.hash)){this.fail(e);throw Error('كلمة المرور غلط · Wrong password')}this.clearFails(e);return {U:this.users(),u,e}},
  async regen(pw){const {U,u}=await this.verify(pw),c=await this.rotateCode(u);DB.set('fv_users',U);return c},
  wipe(e){try{Object.keys(localStorage).filter(k=>k.startsWith(`fv:${e}:`)).forEach(k=>localStorage.removeItem(k))}catch{}const U=this.users();delete U[e];DB.set('fv_users',U);this.clearFails(e)},
  async remove(pw){const {e}=await this.verify(pw);this.wipe(e);this.logout()},
  rename(name){const U=this.users(),s=this.current();name=str(name,40).trim()||s.name;U[s.email].name=name;DB.set('fv_users',U);DB.set('fv_session',{...s,name});this.renderNav()},
  logout(){try{Workout.flush()}catch{}localStorage.removeItem('fv_session');this.pending=null;this.renderNav();go(App.cur,true);updateFavUI()},
  renderNav(){const s=this.current(),b=$('#authBtn');b.textContent=s?`👤 ${s.name}`:'Login · دخول';b.classList.toggle('on',!!s)},
  /* نفّذ الإجراء لو مسجّل، وإلا اطلب تسجيل الدخول وبعدين نفّذه */
  need(reason,fn){if(this.current())return fn(false);this.pending=fn;this.open('login',REASON[reason]||reason)},
  gate(reason){return `<div class="glass gate"><div class="gate-ic">🔒</div><h3>سجّل دخولك عشان تكمل · Sign in to continue</h3><p class="mut">${esc(reason)}</p><p class="mut">الحساب مجاني ومحفوظ على جهازك · Free, stored on your device</p><div class="bar"><button class="btn" data-auth="login">Login · دخول</button><button class="btn ghost" data-auth="register">Create account · حساب جديد</button></div></div>`},
  done(msg){$('#authDlg').close();const p=this.pending;this.pending=null;this.renderNav();go(App.cur,true);updateFavUI();if(p)p(true);toast(msg)},
  open(mode,reason,code){const d=$('#authDlg'),s=this.current();mode=mode||(s?'profile':'login');if(s&&mode!=='code')mode='profile';
    const f=(id,l,t='text',ac='off',v='')=>`<label>${l}<input id="${id}" type="${t}" autocomplete="${ac}" value="${esc(v)}" maxlength="120"></label>`;
    const tabs=`<div class="tabs"><button type="button" data-m="login" class="${mode==='login'?'on':''}">Login · دخول</button><button type="button" data-m="register" class="${mode==='register'?'on':''}">Create account · حساب جديد</button></div>`;
    const why=reason?`<p class="reason">🔒 ${esc(reason)}</p>`:'';
    const V={
      login:`${tabs}${why}<form id="af">${f('aEmail','Email · البريد','email','username')}${f('aPw','Password · كلمة المرور','password','current-password')}<p class="err" id="aErr" role="alert"></p><button class="btn">Login · دخول</button><button type="button" class="linkbtn" data-m="forgot">Forgot password? · نسيت كلمة المرور؟</button></form>`,
      register:`${tabs}${why}<form id="af">${f('aName','Name · الاسم (اختياري)','text','name')}${f('aEmail','Email · البريد','email','username')}${f('aPw','Password · كلمة المرور (8+)','password','new-password')}${f('aPw2','Confirm password · تأكيد كلمة المرور','password','new-password')}<p class="err" id="aErr" role="alert"></p><button class="btn">Create account · إنشاء الحساب</button><p class="mut">هتاخد كود استرجاع بعد الإنشاء، احتفظ بيه لو نسيت كلمة المرور.</p></form>`,
      forgot:`<h3>Reset password · استرجاع كلمة المرور</h3><p class="mut">اكتب بريدك وهنبعتلك كود من 6 أرقام · We will email you a 6-digit code.</p><form id="af">${f('aEmail','Email · البريد','email','username')}<p class="err" id="aErr" role="alert"></p><button class="btn">Send code · ابعت الكود</button><button type="button" class="linkbtn" data-m="recovery">عندي Recovery code · Use recovery code</button><button type="button" class="linkbtn" data-m="login">← Back to login · رجوع</button></form>`,
      verify:`<h3>📧 Check your email · راجع بريدك</h3><p class="mut">بعتنا كود على <b>${esc(this.otp?.email||'')}</b>. صالح 10 دقايق، وبص في الـ Spam كمان.</p><form id="af">${f('aOtp','Code · الكود','text','one-time-code')}${f('aPw','New password · كلمة مرور جديدة','password','new-password')}${f('aPw2','Confirm · تأكيد','password','new-password')}<p class="err" id="aErr" role="alert"></p><button class="btn">Reset · تغيير كلمة المرور</button><button type="button" class="linkbtn" data-m="forgot">إعادة الإرسال · Resend</button></form>`,
      recovery:`<h3>Reset password · استرجاع كلمة المرور</h3><p class="mut">أدخل بريدك والـ <b>Recovery code</b> اللي خدته وقت إنشاء الحساب.</p><form id="af">${f('aEmail','Email · البريد','email','username')}${f('aCode','Recovery code · كود الاسترجاع','text','off')}${f('aPw','New password · كلمة مرور جديدة','password','new-password')}${f('aPw2','Confirm · تأكيد','password','new-password')}<p class="err" id="aErr" role="alert"></p><button class="btn">Reset · استرجاع</button><button type="button" class="linkbtn" data-m="login">← Back to login · رجوع</button></form>
        <details class="lost"><summary>ضاع الكود كمان؟ · Lost the code too?</summary><p class="mut">مفيش طريقة نفتح بيها الحساب القديم من غير الكود أو كلمة المرور. تقدر تمسح الحساب وبياناته من الجهاز ده وتبدأ من جديد.</p><label>Email · البريد<input id="aLost" type="email" autocomplete="off" maxlength="120"></label><button type="button" class="btn ghost danger" data-act="lost">🗑 امسح الحساب وابدأ من جديد · Delete & start over</button></details>`,
      code:()=>`<h3>🔑 Recovery code · كود الاسترجاع</h3><p class="mut">احفظ الكود ده في مكان آمن. هو الطريقة الوحيدة لتغيير كلمة المرور لو نسيتها. مش هيظهر تاني.</p><div class="codebox" id="aCode" dir="ltr">${esc(code)}</div><div class="bar"><button type="button" class="btn sm ghost" data-act="copy">Copy · نسخ</button><button type="button" class="btn sm ghost" data-act="dl">Download · تنزيل</button></div><label class="chk"><input type="checkbox" id="aSaved"> حفظت الكود · I saved it</label><button class="btn" id="aCont" data-act="cont" disabled>Continue · متابعة</button>`,
      profile:()=>`<h3>👤 ${esc(s.name)}</h3><p class="mut">${esc(s.email)}</p><form id="af">${f('aName','Name · الاسم','text','name',s.name)}<button class="btn sm">Save name · حفظ</button></form><hr>${f('aPw','Password · كلمة المرور (للعمليات الحساسة)','password','current-password')}<p class="err" id="aErr" role="alert"></p>
        <div class="acts"><button type="button" class="btn sm ghost" data-act="regen">🔑 New recovery code</button><button type="button" class="btn sm ghost" data-act="backup">💾 Backup / Restore</button></div><div class="acts"><button type="button" class="btn sm" data-act="logout">Logout · خروج</button><button type="button" class="btn sm ghost danger" data-act="delete">🗑 Delete account</button></div>`};
    this.mode=mode;$('#authBody').innerHTML=typeof V[mode]==='function'?V[mode]():V[mode];this.code=code;if(!d.open)d.showModal();$('#authBody input:not([type=checkbox])')?.focus()},
  async submit(){const q=id=>$('#'+id)?.value??'',err=m=>{$('#aErr').textContent=m},btn=$('#af button:not([type=button])'),label=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='⏳ …'}
    try{const m=this.mode;
      if(m==='login'){await this.login(q('aEmail'),q('aPw'));this.done('أهلاً بيك · Welcome back')}
      else if(m==='register'){const c=await this.register(q('aName'),q('aEmail'),q('aPw'),q('aPw2'));this.renderNav();this.open('code',null,c)}
      else if(m==='forgot'){await this.sendOtp(q('aEmail'));this.open('verify')}
      else if(m==='verify'){const c=await this.resetOtp(q('aOtp'),q('aPw'),q('aPw2'));this.renderNav();this.open('code',null,c)}
      else if(m==='recovery'){const c=await this.reset(q('aEmail'),q('aCode'),q('aPw'),q('aPw2'));this.renderNav();this.open('code',null,c)}
      else if(m==='profile'){this.rename(q('aName'));this.open('profile');toast('اتحفظ · Saved')}
    }catch(e){err(e.message)}finally{if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=label}}},
  async act(a){const err=m=>{const el=$('#aErr');if(el)el.textContent=m};
    try{if(a==='copy'){await navigator.clipboard.writeText(this.code);toast('اتنسخ · Copied')}
      else if(a==='dl'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([`FITVERSE recovery code\n${this.code}\nKeep it safe.\n`],{type:'text/plain'}));l.download='fitverse-recovery-code.txt';l.click();setTimeout(()=>URL.revokeObjectURL(l.href),1000)}
      else if(a==='cont')this.done('الحساب جاهز · Account ready')
      else if(a==='logout'){$('#authDlg').close();this.logout();toast('تم الخروج · Logged out')}
      else if(a==='regen'){const c=await this.regen($('#aPw').value);this.open('code',null,c)}
      else if(a==='delete'){if(!confirm('هتمسح الحساب وكل بياناته من الجهاز ده. متأكد؟ · Delete account and all its data?'))return;await this.remove($('#aPw').value);$('#authDlg').close();toast('اتمسح الحساب · Account deleted')}
      else if(a==='backup'){$('#authDlg').close();Backup.open()}
      else if(a==='lost'){const e=this.cleanEmail($('#aLost').value);if(!this.users()[e])return err('مفيش حساب بالبريد ده · No account with this email');
        if(!confirm('هتمسح الحساب وكل بياناته نهائياً. متأكد؟ · Permanently delete this account and its data?'))return;this.wipe(e);toast('اتمسح، اعمل حساب جديد · Deleted, create a new account');this.open('register')}
    }catch(e){err(e.message)}},
  init(){const b=$('#authBody');this.renderNav();$('#authBtn').onclick=()=>this.open();
    b.addEventListener('click',e=>{const m=e.target.closest('[data-m]');if(m)return this.open(m.dataset.m,$('.reason')?.textContent.replace(/^🔒\s*/,''));const a=e.target.closest('[data-act]');if(a)this.act(a.dataset.act)});
    b.addEventListener('submit',e=>{e.preventDefault();this.submit()});b.addEventListener('change',e=>{if(e.target.id==='aSaved')$('#aCont').disabled=!e.target.checked});
    $('#authDlg').addEventListener('close',()=>{if(!this.current())this.pending=null})}};

const Backup={
  export(){const o={v:2};['favs','plans','logs'].forEach(k=>{o[k]=localStorage.getItem(uk(k))});
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='fitverse-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('اتنزّلت النسخة · Backup downloaded')},
  import(file){if(file.size>2e6)return toast('الملف كبير · File too large','err');const r=new FileReader();
    r.onload=()=>{try{const o=JSON.parse(r.result);let n=0;['favs','plans','logs'].forEach(k=>{if(typeof o[k]==='string'){localStorage.setItem(uk(k),JSON.stringify(CLEAN[k](JSON.parse(o[k]))));n++}});
      $('#backupDlg').close();toast(`اتسترجع ${n} · Restored ${n}`);go(App.cur,true);updateFavUI()}catch{toast('ملف غير صالح · Invalid file','err')}};r.readAsText(file)},
  open(){$('#backupBody').innerHTML=`<h3>Your data · بياناتك</h3><p class="mut">المفضلة والجداول والسجل محفوظة في متصفحك على الحساب ده. لنقلها لجهاز آخر: نزّل نسخة، ثم أنشئ حساباً على الجهاز التاني واستوردها.</p>
    <div class="acts"><button class="btn" id="bkExp">Export · تصدير</button><label class="btn ghost" style="cursor:pointer">Import · استيراد<input id="bkImp" type="file" accept="application/json" hidden></label></div>`;
    $('#bkExp').onclick=()=>this.export();$('#bkImp').onchange=e=>e.target.files[0]&&this.import(e.target.files[0]);$('#backupDlg').showModal()}};
navigator.storage?.persist?.();   // نطلب من المتصفح ما يمسحش البيانات تلقائياً
