/* Mistake Book app layer. Runs on top of the generator engine (build(), PDF preview).
   Data: Firebase RTDB (/mistakes, /idx, /prog) + local IndexedDB cache (works offline). */
(function(){
var FB=window.MBFB,NAME=FB.NAME,COL={physics:["#2563eb","#1e40af","\u269b\ufe0f"],chemistry:["#16a34a","#166534","\u2697\ufe0f"],biology:["#db2777","#9d174d","\ud83e\uddec"]},SUBS=["physics","chemistry","biology"];
var $=function(i){return document.getElementById(i)};
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function strip(t){return String(t||"").replace(/\\f\d+|\u2039fig:\d+\u203a/g," ").replace(/\$/g,"").replace(/\s+/g," ").trim()}
/* ---------- settings ---------- */
var SET={mpq:1.5,pos:4,neg:1,mst:3,order:"weak"};
try{var sv=JSON.parse(localStorage.getItem("mb_set")||"{}");for(var k in sv)SET[k]=sv[k]}catch(e){}
function saveSet(){try{localStorage.setItem("mb_set",JSON.stringify(SET))}catch(e){}}
/* ---------- local store (IndexedDB, falls back to localStorage) ---------- */
var IDB=window.__IDB,dbp=null;
function kv(){return dbp||(dbp=new Promise(function(res){if(!IDB)return res(null);try{var r=IDB.open("mbdb",1);r.onupgradeneeded=function(){r.result.createObjectStore("kv")};r.onsuccess=function(){res(r.result)};r.onerror=function(){res(null)}}catch(e){res(null)}}))}
async function kget(key){var d=await kv();if(!d){try{return JSON.parse(localStorage.getItem("mbkv_"+key))}catch(e){return undefined}}return new Promise(function(res){var q=d.transaction("kv").objectStore("kv").get(key);q.onsuccess=function(){res(q.result)};q.onerror=function(){res(undefined)}})}
async function kset(key,val){var d=await kv();if(!d){try{localStorage.setItem("mbkv_"+key,JSON.stringify(val))}catch(e){}return}return new Promise(function(res){var t=d.transaction("kv","readwrite");t.objectStore("kv").put(val,key);t.oncomplete=res;t.onerror=res})}
/* ---------- native bridge ---------- */
function nat(){try{if(window.Capacitor&&Capacitor.isPluginAvailable&&Capacitor.isPluginAvailable("MistakeNative"))return Capacitor.Plugins.MistakeNative}catch(e){}return null}
function tellFb(){var n=nat();if(!n)return;try{n.setFirebase({url:FB.base(),auth:localStorage.getItem("om_fb_auth")||""})}catch(e){}}
function tellSeen(subj,idx){var n=nat();if(!n)return;try{n.markSeen({subj:subj,idx:idx||{}})}catch(e){}}
/* ---------- root + styles ---------- */
function hideAll(){[].forEach.call(document.body.children,function(e){if(e.id!=="mbRoot"&&e.tagName!=="SCRIPT"&&e.tagName!=="STYLE")e.style.display="none"})}
var root=document.createElement("div");root.id="mbRoot";
root.style.cssText="position:fixed;inset:0;z-index:50;overflow:auto;background:linear-gradient(160deg,#0b1220,#16203a);color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
document.body.appendChild(root);
var st=document.createElement("style");st.textContent='#mbRoot *{box-sizing:border-box}#mbRoot button{font-family:inherit}.mbC{display:flex;align-items:center;gap:14px;width:100%;padding:20px 18px;border:0;border-radius:20px;color:#fff;text-align:left;margin-bottom:14px;box-shadow:0 6px 20px rgba(0,0,0,.35)}.mbC b{font-size:22px;display:block}.mbC small{opacity:.9;font-size:13px}.mbE{font-size:36px}.mbB{display:block;width:100%;padding:16px;border:0;border-radius:16px;font-size:17px;font-weight:800;margin-bottom:12px;color:#fff}.mbI{background:rgba(255,255,255,.12);border:0;color:#fff;border-radius:12px;padding:10px 14px;font-size:18px}.mbL{background:rgba(255,255,255,.08);border-radius:14px;padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:center;font-size:14px}.mbL .t{flex:1;min-width:0}.mbL .t div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mbL small{opacity:.7;display:block;margin-top:2px;white-space:normal}.mbS{width:100%;padding:11px;border-radius:10px;border:0;font-size:15px;margin-top:4px;background:#fff;color:#111}.mbF label{display:block;font-size:12px;opacity:.85;margin-bottom:10px}#mbDr{position:fixed;top:0;bottom:0;left:0;width:78%;max-width:320px;background:#0f172a;z-index:100150;transform:translateX(-105%);transition:transform .2s;padding:20px 14px;box-shadow:4px 0 24px rgba(0,0,0,.6);color:#fff}#mbDr.on{transform:none}#mbDr button{display:block;width:100%;text-align:left;background:none;border:0;color:#fff;font-size:17px;padding:14px 10px;border-radius:12px}#mbDr button:active{background:rgba(255,255,255,.1)}#mbDm{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100140;display:none}#mbDm.on{display:block}';
document.head.appendChild(st);
function wrap(inner){root.innerHTML='<div style="max-width:520px;margin:0 auto;padding:18px 16px 40px">'+inner+'</div>';root.scrollTop=0;return root.firstChild}
function toast(t){var d=document.createElement("div");d.style.cssText="position:fixed;left:12px;right:12px;top:12px;z-index:100200;background:#0f766e;color:#fff;border-radius:14px;padding:14px 16px;font-weight:700;box-shadow:0 6px 24px rgba(0,0,0,.5)";d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},5500)}
/* ---------- navigation (Android back button friendly) ---------- */
var stack=[],testOv=null,pdfOpen=false;
function show(fn){stack.push(fn);try{history.pushState({mb:stack.length},"")}catch(e){}fn()}
function back(){history.back()}
window.addEventListener("popstate",function(){
  if(testOv){if(confirm("Test band karein?")){closeTest()}else{try{history.pushState({mb:stack.length},"")}catch(e){}}return}
  if($("mbDr")&&$("mbDr").classList.contains("on")){drawer(false);try{history.pushState({mb:stack.length},"")}catch(e){}return}
  if(pdfOpen){pdfOpen=false;var x=document.getElementById("pdfX");if(x)x.click();return}
  if(stack.length>1){stack.pop();stack[stack.length-1]()}});
/* ---------- drawer ---------- */
function drawer(on){var d=$("mbDr");if(!d){d=document.createElement("div");d.id="mbDr";d.innerHTML='<div style="font-size:22px;font-weight:900;margin:6px 10px 16px">\ud83d\udcd5 Mistake Book</div><button data-g="home">\ud83c\udfe0 Home</button><button data-g="mast">\u2b50 Master Folder</button><button data-g="set">\u2699\ufe0f Test settings</button><button data-g="fb">\ud83d\udd25 Firebase URL</button><button data-g="upd">\u2b07\ufe0f Update check</button>';document.body.appendChild(d);var m=document.createElement("div");m.id="mbDm";document.body.appendChild(m);m.onclick=function(){drawer(false)};
  d.onclick=function(e){var b=e.target.closest("button");if(!b)return;var g=b.dataset.g;drawer(false);
    if(g==="home"){stack=[home];root.scrollTop=0;home()}else if(g==="mast")show(mastHome);else if(g==="set")show(settings);else if(g==="fb")FB.cfg(function(){tellFb();home()});else if(g==="upd"){try{window.__checkUpdate?window.__checkUpdate():toast("Update check sirf APK mein hota hai")}catch(e){}}}}
  d.classList.toggle("on",!!on);$("mbDm").classList.toggle("on",!!on)}
function head(title,sub,hb){return '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px"><button class="mbI" id="mbMn">\u2630</button><div style="flex:1;min-width:0"><div style="font-size:24px;font-weight:900">'+title+'</div>'+(sub?'<div style="opacity:.7;font-size:13px">'+sub+'</div>':"")+'</div>'+(hb||"")+'</div>'}
function bindHead(w){var m=w.querySelector("#mbMn");if(m)m.onclick=function(){drawer(true)}}
/* ---------- data layer ---------- */
async function sync(subj){
  var recs=(await kget("recs:"+subj))||{},prog=(await kget("prog:"+subj))||{},online=false,err="";
  if(FB.base()){try{
    var idx=await FB.idx(subj);
    if(!idx||!Object.keys(idx).length){var leg=await FB.legacy(subj);idx={};if(leg){var o={};Object.keys(leg).forEach(function(id){var r=leg[id];if(r&&r.q){r.id=id;idx[id]=r.ts||1;recs[id]=r;o["idx/"+subj+"/"+id]=idx[id]}});if(Object.keys(o).length)try{await FB.patch(o)}catch(e){}}}
    else{var need=Object.keys(idx).filter(function(id){return !recs[id]||(recs[id].ts||0)<idx[id]});
      for(var i=0;i<need.length;i+=6){await Promise.all(need.slice(i,i+6).map(async function(id){var r=await FB.get(subj,id);if(r&&r.q){r.id=id;recs[id]=r}}))}}
    Object.keys(recs).forEach(function(id){if(!(id in idx))delete recs[id]});
    var rp=null;try{rp=await FB.progGet(subj)}catch(e){}
    if(rp)Object.keys(rp).forEach(function(id){if(!prog[id]||(rp[id].l||0)>(prog[id].l||0))prog[id]=rp[id]});
    await kset("recs:"+subj,recs);await kset("prog:"+subj,prog);await kset("idx:"+subj,idx);tellSeen(subj,idx);online=true
  }catch(e){err=e.message}}
  return {recs:recs,prog:prog,online:online,err:err}}
function isM(p){return !!(p&&p.m>0)}
async function saveProg(subj,prog,ids){await kset("prog:"+subj,prog);if(!FB.base()||!ids.length)return;var o={};ids.forEach(function(id){o["prog/"+subj+"/"+id]=prog[id]});try{await FB.patch(o)}catch(e){}}
/* ---------- home ---------- */
var prevIdx=null,poll=null;
async function home(){
  stack=[home];
  var w=wrap(head("Mistake Book","Apni galtiyon se seekho",'<button class="mbI" id="mbSync" title="Refresh">\u21bb</button>')+'<div id="mbList"></div><div id="mbMsg" style="opacity:.8;font-size:13px;margin-top:6px"></div>');bindHead(w);
  var L=w.querySelector("#mbList");
  SUBS.forEach(function(k){var b=document.createElement("button");b.className="mbC";b.style.background="linear-gradient(135deg,"+COL[k][0]+","+COL[k][1]+")";b.innerHTML='<span class="mbE">'+COL[k][2]+'</span><span><b>'+NAME[k]+'</b><small id="mbN_'+k+'">...</small></span>';b.onclick=function(){show(function(){subject(k)})};L.appendChild(b)});
  w.querySelector("#mbSync").onclick=home;
  if(!FB.base()){w.querySelector("#mbMsg").innerHTML="Pehle \u2630 \u2192 Firebase URL mein URL daalo. Phir MQAST mein \ud83d\udcd5 dabake question bhejo.";SUBS.forEach(function(k){$("mbN_"+k).textContent="Firebase set nahi hai"});return}
  tellFb();await paint();
  clearInterval(poll);poll=setInterval(function(){if(!$("mbList")||document.hidden)return;paint()},45000)}
async function paint(){
  var cur={},msg=[];
  for(var i=0;i<SUBS.length;i++){var k=SUBS[i],idx=null,off=false;
    try{idx=await FB.idx(k)||{};cur[k]=idx}catch(e){off=true}
    var prog=(await kget("prog:"+k))||{};
    if(off){var c=(await kget("idx:"+k))||{};idx=c}
    var ids=Object.keys(idx||{}),m=ids.filter(function(id){return isM(prog[id])}).length,e=$("mbN_"+k);
    if(e)e.textContent=(off?"\ud83d\udcf4 offline \u2022 ":"")+(ids.length-m)+" questions"+(m?" \u2022 \u2b50 "+m+" master":"");
    if(!off&&prevIdx&&prevIdx[k]){var add=ids.filter(function(id){return !(id in prevIdx[k])||idx[id]>prevIdx[k][id]}).length;if(add)msg.push(NAME[k]+" +"+add)}}
  if(msg.length)toast("\ud83d\udcd5 Naya question: "+msg.join(", "));
  if(Object.keys(cur).length){prevIdx=Object.assign(prevIdx||{},cur);Object.keys(cur).forEach(function(k){tellSeen(k,cur[k])})}}
/* ---------- subject ---------- */
function tagText(r){var a=[];if(r.cl)a.push(r.cl+"th");if(r.ch)a.push(r.ch);if(r.tp)a.push(r.tp);return a.join(" \u2022 ")}
function chOrder(k,ch){var C=FB.CH&&FB.CH[k]||{},n=0;for(var c in C){var i=C[c].indexOf(ch);if(i>=0)return (+c)*100+i}return 9999}
function tagLine(r,p){var a=[];if(r.ch)a.push(esc((r.cl?r.cl+"th \u2022 ":"")+r.ch+(r.tp?" \u2022 "+r.tp:"")));if(r.why)a.push(esc(r.why));if(p){if(p.s)a.push("\u2713 "+p.s+"/"+SET.mst);if(p.w)a.push("\u2717 "+p.w+" baar galat")}return a.join(" \u2022 ")}
async function subject(k){
  var w=wrap(head(COL[k][2]+" "+NAME[k],"Load ho raha hai ...")+'<div id="mbBody"></div>');bindHead(w);
  var d=await sync(k),recs=d.recs,prog=d.prog;
  var act=Object.keys(recs).map(function(id){return recs[id]}).filter(function(r){return !isM(prog[r.id])}),nm=Object.keys(recs).length-act.length;
  w=wrap(head(COL[k][2]+" "+NAME[k],act.length+" questions"+(nm?" \u2022 \u2b50 "+nm+" master":"")+(d.online?"":" \u2022 \ud83d\udcf4 offline copy"))+'<div id="mbBody"></div>');bindHead(w);
  var B=$("mbBody");
  if(!act.length){B.innerHTML='<div style="opacity:.85">'+(nm?"Saare questions master ho gaye! \ud83c\udf89 Master Folder mein dekho.":"Abhi koi question nahi hai. MQAST mein question likho aur \ud83d\udcd5 dabao.")+(d.err?'<br><small style="color:#fca5a5">'+esc(d.err)+'</small>':"")+'</div>';return}
  var chs={},whys={};act.forEach(function(r){if(r.ch)chs[r.ch]=1;if(r.why)whys[r.why]=1});
  var weak=act.filter(function(r){return prog[r.id]&&prog[r.id].w}).length;
  B.innerHTML='<div class="mbF"><label>Chapter<select id="mbCh" class="mbS"><option value="">Sab chapters</option>'+Object.keys(chs).sort(function(a,b){return chOrder(k,a)-chOrder(k,b)||(a<b?-1:1)}).map(function(c){return '<option>'+esc(c)+'</option>'}).join("")+'</select></label><label>Galti ka type<select id="mbWy" class="mbS"><option value="">Sab</option>'+Object.keys(whys).map(function(c){return '<option>'+esc(c)+'</option>'}).join("")+'</select></label>'+
   '<div style="display:flex;gap:10px"><label style="flex:1">Kitne questions<input id="mbNq" type="number" min="1" class="mbS"></label><label style="flex:1">Order<select id="mbOr" class="mbS"><option value="weak">Kamzor pehle</option><option value="shuffle">Shuffle</option><option value="old">Purane pehle</option></select></label></div></div>'+
   '<div id="mbSum" style="opacity:.8;font-size:13px;margin:-2px 0 12px"></div>'+
   '<button class="mbB" id="mbT" style="background:linear-gradient(135deg,'+COL[k][0]+','+COL[k][1]+')">\u25b6 Test do (Mock Test)</button><button class="mbB" id="mbR" style="background:#334155">\ud83d\udcd6 Padho (Question Read PDF)</button><button class="mbB" id="mbM" style="background:#1e293b;border:1px solid #475569">\ud83d\udccb Questions ki list</button>';
  $("mbOr").value=SET.order;
  function filt(){var c=$("mbCh").value,y=$("mbWy").value;return act.filter(function(r){return (!c||r.ch===c)&&(!y||r.why===y)})}
  function upd(){var f=filt();$("mbNq").max=f.length;$("mbNq").value=Math.min(+$("mbNq").value||f.length,f.length)||f.length;$("mbSum").textContent=f.length+" questions chune gaye \u2022 "+f.filter(function(r){return prog[r.id]&&prog[r.id].w}).length+" me pehle galti hui"}
  $("mbCh").onchange=function(){$("mbNq").value="";upd()};$("mbWy").onchange=function(){$("mbNq").value="";upd()};$("mbOr").onchange=function(){SET.order=$("mbOr").value;saveSet()};upd();
  function pick(){var f=filt(),n=Math.max(1,Math.min(f.length,+$("mbNq").value||f.length)),o=$("mbOr").value;
    if(o==="shuffle"){for(var i=f.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=f[i];f[i]=f[j];f[j]=t}}
    else if(o==="old")f.sort(function(a,b){return (a.ts||0)-(b.ts||0)});
    else{f.forEach(function(r){r._k=Math.random()});f.sort(function(a,b){var pa=prog[a.id]||{},pb=prog[b.id]||{};return (pb.w||0)-(pa.w||0)||(pa.l||0)-(pb.l||0)||(pa.s||0)-(pb.s||0)||a._k-b._k})}
    return f.slice(0,n)}
  $("mbT").onclick=function(){run(k,pick(),false,prog)};
  $("mbR").onclick=function(){run(k,filt(),true,prog)};
  $("mbM").onclick=function(){show(function(){qlist(k,act,prog)})}}
function qlist(k,list,prog){
  var w=wrap(head(NAME[k]+" \u2013 Questions",list.length+" active")+'<div id="mbLs"></div>');bindHead(w);var L=$("mbLs");
  list.forEach(function(r,i){var d=document.createElement("div");d.className="mbL";d.innerHTML='<div class="t"><div>'+(i+1)+". "+esc(strip(r.q).slice(0,90)||"(image question)")+'</div><small>'+tagLine(r,prog[r.id])+'</small></div>';L.appendChild(d)})}
/* ---------- master folder ---------- */
async function mastHome(){
  var w=wrap(head("\u2b50 Master Folder","Jo questions "+SET.mst+" baar sahi hue")+'<div id="mbL"></div>');bindHead(w);var L=$("mbL");
  for(var i=0;i<SUBS.length;i++){(function(k){var b=document.createElement("button");b.className="mbC";b.style.background="linear-gradient(135deg,"+COL[k][0]+","+COL[k][1]+")";b.innerHTML='<span class="mbE">'+COL[k][2]+'</span><span><b>'+NAME[k]+'</b><small id="mm_'+k+'">...</small></span>';b.onclick=function(){show(function(){mastSubj(k)})};L.appendChild(b);
    kget("prog:"+k).then(function(p){p=p||{};var n=Object.keys(p).filter(function(id){return isM(p[id])}).length;var e=$("mm_"+k);if(e)e.textContent=n+" master questions"})})(SUBS[i])}}
async function mastSubj(k){
  var recs=(await kget("recs:"+k))||{},prog=(await kget("prog:"+k))||{};
  var list=Object.keys(recs).map(function(id){return recs[id]}).filter(function(r){return isM(prog[r.id])});
  var w=wrap(head("\u2b50 "+NAME[k],list.length+" master questions")+(list.length?'<button class="mbB" id="mbRd" style="background:#334155">\ud83d\udcd6 Padho (PDF)</button>':"")+'<div id="mbLs"></div>');bindHead(w);var L=$("mbLs");
  if(!list.length)L.innerHTML='<div style="opacity:.8">Abhi koi question master nahi hua.</div>';
  list.forEach(function(r,i){var d=document.createElement("div");d.className="mbL";d.innerHTML='<div class="t"><div>'+(i+1)+". "+esc(strip(r.q).slice(0,80)||"(image question)")+'</div><small>'+tagLine(r,null)+' \u2022 \u2713 '+(prog[r.id].c||0)+' sahi</small></div>';
    var b=document.createElement("button");b.className="mbI";b.textContent="\u21a9";b.title="Wapas Mistake Book mein";b.onclick=async function(){var p=prog[r.id];p.m=0;p.s=0;p.l=Date.now();await saveProg(k,prog,[r.id]);d.remove();toast("Wapas Mistake Book mein gaya")};d.appendChild(b);L.appendChild(d)});
  if(list.length)$("mbRd").onclick=function(){run(k,list,true,prog)}}
/* ---------- settings ---------- */
function settings(){
  var w=wrap(head("\u2699\ufe0f Test settings","")+'<div class="mbF"><label>Har question ke liye time (minute)<input id="sM" type="number" step="0.5" min="0.5" class="mbS"></label><label>Sahi answer ke marks<input id="sP" type="number" step="0.5" class="mbS"></label><label>Galat answer ke negative marks<input id="sN" type="number" step="0.25" min="0" class="mbS"></label><label>Kitni baar sahi hone par Master mein jaye<select id="sT" class="mbS"><option>3</option><option>4</option></select></label></div><button class="mbB" id="sS" style="background:#0f766e">Save</button>');bindHead(w);
  $("sM").value=SET.mpq;$("sP").value=SET.pos;$("sN").value=SET.neg;$("sT").value=String(SET.mst);
  $("sS").onclick=function(){SET.mpq=Math.max(.5,+$("sM").value||1.5);SET.pos=+$("sP").value||4;SET.neg=Math.abs(+$("sN").value||0);SET.mst=+$("sT").value||3;saveSet();toast("Save ho gaya");back()}}
/* ---------- engine data ---------- */
function mkR(recs){var B=window.BLANK,n=recs.length,hasH=recs.some(function(r){return r.qh}),R0={stems:[],n:n,q:[],s:[],ans:[],raw:[],qh:null,sh:null,solOne:false,qf:[],sf:[],qfp:[],sfp:[],qfh:null,sfh:null};
  recs.forEach(function(r){R0.q.push(r.q||B);R0.s.push(r.s||B);R0.ans.push(r.a);R0.raw.push("ABCD".charAt((+r.a||1)-1));R0.qf.push(r.qf||[]);R0.sf.push(r.sf||[]);R0.qfp.push([]);R0.sfp.push([])});
  if(hasH){R0.qh=[];R0.sh=[];R0.qfh=[];R0.sfh=[];var own=recs.some(function(r){return r.qh&&!r.solOne});R0.solOne=!own;
    recs.forEach(function(r){R0.qh.push(r.qh||B);R0.qfh.push(r.qfh||[]);R0.sh.push(r.qh?(r.sh||B):B);R0.sfh.push(r.sfh||[])})}
  return R0}
function setF(id,v){var e=$(id);if(e)e.value=v}
function two(n){return (n<10?"0":"")+n}
function prep(k,recs){window.R=mkR(recs);var n=recs.length,d=new Date();
  setF("title","Mistake Book \u2013 "+NAME[k]+" ("+d.getDate()+"/"+(d.getMonth()+1)+" "+two(d.getHours())+":"+two(d.getMinutes())+")");setF("sub","Meri galtiyan");setF("dt","");setF("pos",String(SET.pos));setF("neg",String(SET.neg));setF("mins",String(Math.max(5,Math.round(n*SET.mpq))));
  setF("secs",NAME[k]+" | "+n+" |");setF("ins","");setF("bonus","");var j=$("jeeOn");if(j)j.checked=false}
/* ---------- run: test / read ---------- */
async function closeTest(){if(!testOv)return;var t=testOv;testOv=null;clearInterval(t.tm);try{t.fin&&await t.fin(true)}catch(e){}t.el.remove();var f=stack[stack.length-1];if(f)f()}
async function run(k,recs,read,prog){
  if(!recs.length)return;
  try{prep(k,recs)}catch(e){alert("Test data nahi bana: "+e.message);return}
  window.__qTags=recs.map(tagText);
  if(read){var b=$("pdfBtn");if(b){pdfOpen=true;try{history.pushState({mb:"pdf"},"")}catch(e){}b.click();return}alert("PDF view nahi mila.");return}
  var parts;try{parts=window.build()}catch(e){alert("Mock test nahi bana: "+e.message);return}
  var o=document.createElement("div");o.style.cssText="position:fixed;inset:0;z-index:100060;background:#000;display:flex;flex-direction:column";
  o.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:6px 10px;background:#0b1220;color:#fff"><button id="mbX" style="background:#1e293b;color:#fff;border:0;border-radius:10px;padding:8px 14px;font-weight:700">\u2190 Mistake Book</button><span style="font-size:13px;opacity:.8">'+NAME[k]+' \u2022 '+recs.length+' Q</span></div>';
  var f=document.createElement("iframe");f.style.cssText="flex:1;border:0;width:100%;background:#fff";f.src=URL.createObjectURL(new Blob(parts,{type:"text/html"}));o.appendChild(f);document.body.appendChild(o);
  var T={el:o,done:false,tags:recs.map(tagText)},rec=false;testOv=T;f.onload=function(){try{var w=f.contentWindow,oq=w.qHtml,oo=w.optSplit,tg=function(i){var t=T.tags[i];return t?'<div style="display:inline-block;font:700 12px system-ui,sans-serif;color:#1e40af;background:#e0e7ff;border-radius:6px;padding:2px 8px;margin-bottom:6px">'+esc(t)+'</div><br>':""};w.qHtml=function(i){return tg(i)+oq(i)};w.optSplit=function(i,force){var r=oo(i,force);if(r&&typeof r.body==="string")r.body=tg(i)+r.body;return r}}catch(e){}};try{history.pushState({mb:"test"},"")}catch(e){}
  async function record(){if(rec)return;var w=f.contentWindow,res=[];try{if(!w.eval("done"))return;for(var i=0;i<recs.length;i++)res.push(w.eval("grade("+i+").c"))}catch(e){return}
    rec=true;var ok=0,bad=0,ms=0,now=Date.now(),ids=[];
    res.forEach(function(c,i){var r=recs[i],p=prog[r.id]||(prog[r.id]={s:0,w:0,c:0,m:0,l:0});
      if(c==="correct"){p.s++;p.c++;p.l=now;ok++;ids.push(r.id);if(p.s>=SET.mst){p.m=now;ms++}}
      else if(c==="wrong"||c==="partial"){p.s=0;p.w++;p.l=now;bad++;ids.push(r.id)}});
    await saveProg(k,prog,ids);
    toast("\u2713 "+ok+" sahi, \u2717 "+bad+" galat"+(ms?" \u2022 \u2b50 "+ms+" question Master Folder mein gaye":""));
    try{localStorage.removeItem(w.eval("SK"))}catch(e){}}
  T.tm=setInterval(record,1500);T.fin=async function(){await record();try{localStorage.removeItem(f.contentWindow.eval("SK"))}catch(e){}};
  o.querySelector("#mbX").onclick=function(){history.back()}}
/* ---------- start ---------- */
function init(){hideAll();stack=[home];home()}
if(document.readyState==="complete")setTimeout(init,300);else window.addEventListener("load",function(){setTimeout(init,300)});
})();
