/* Mistake Book app layer: 3 subjects -> mock test / read mode from Firebase questions. Runs on top of the generator engine (build(), PDF preview). */
(function(){
var FB=window.MBFB,NAME=FB.NAME,COL={physics:["#2563eb","#1e40af","\u269b\ufe0f"],chemistry:["#16a34a","#166534","\u2697\ufe0f"],biology:["#db2777","#9d174d","\ud83e\uddec"]};
var $=function(i){return document.getElementById(i)};
/* hide the whole generator page, keep only our root */
function hideAll(){[].forEach.call(document.body.children,function(e){if(e.id!=="mbRoot"&&e.tagName!=="SCRIPT"&&e.tagName!=="STYLE")e.style.display="none"})}
var root=document.createElement("div");root.id="mbRoot";
root.style.cssText="position:fixed;inset:0;z-index:50;overflow:auto;background:linear-gradient(160deg,#0b1220,#16203a);color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
document.body.appendChild(root);
var st=document.createElement("style");st.textContent='#mbRoot *{box-sizing:border-box}#mbRoot button{font-family:inherit}.mbC{display:flex;align-items:center;gap:14px;width:100%;padding:20px 18px;border:0;border-radius:20px;color:#fff;text-align:left;margin-bottom:14px;box-shadow:0 6px 20px rgba(0,0,0,.35)}.mbC b{font-size:22px;display:block}.mbC small{opacity:.85;font-size:13px}.mbE{font-size:36px}.mbB{display:block;width:100%;padding:16px;border:0;border-radius:16px;font-size:17px;font-weight:800;margin-bottom:12px;color:#fff}.mbI{background:rgba(255,255,255,.12);border:0;color:#fff;border-radius:12px;padding:10px 14px;font-size:18px}.mbL{background:rgba(255,255,255,.08);border-radius:14px;padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:center;font-size:14px}.mbL span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
document.head.appendChild(st);
function wrap(inner){root.innerHTML='<div style="max-width:520px;margin:0 auto;padding:18px 16px 40px">'+inner+'</div>';return root.firstChild}
function strip(t){return String(t||"").replace(/\\f\d+|\u2039fig:\d+\u203a/g," ").replace(/\$/g,"").replace(/\s+/g," ").trim()}
var cache={},prev=null;
function nat(){try{if(window.Capacitor&&Capacitor.isPluginAvailable&&Capacitor.isPluginAvailable("MistakeNative"))return Capacitor.Plugins.MistakeNative}catch(e){}return null}
function tellNative(c){var n=nat();if(!n)return;try{var u=FB.base();if(u)n.setFirebase({url:u,auth:(function(){try{return localStorage.getItem("om_fb_auth")||""}catch(e){return ""}})()});if(c)n.markSeen({counts:c})}catch(e){}}
function toast(t){var d=document.createElement("div");d.style.cssText="position:fixed;left:12px;right:12px;top:12px;z-index:100200;background:#0f766e;color:#fff;border-radius:14px;padding:14px 16px;font-weight:700;box-shadow:0 6px 24px rgba(0,0,0,.5)";d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},5000)}
var poll=null;
/* ---------- home ---------- */
async function home(){
  var w=wrap('<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px"><div style="flex:1"><div style="font-size:28px;font-weight:900">\ud83d\udcd5 Mistake Book</div><div style="opacity:.7;font-size:13px">Apni galtiyon se seekho</div></div><button class="mbI" id="mbSync" title="Refresh">\u21bb</button><button class="mbI" id="mbSet" title="Firebase settings">\u2699</button></div><div id="mbList"></div><div id="mbMsg" style="opacity:.8;font-size:13px;margin-top:6px"></div>');
  var L=w.querySelector("#mbList");
  Object.keys(NAME).forEach(function(k){var b=document.createElement("button");b.className="mbC";b.style.background="linear-gradient(135deg,"+COL[k][0]+","+COL[k][1]+")";b.innerHTML='<span class="mbE">'+COL[k][2]+'</span><span><b>'+NAME[k]+'</b><small id="mbN_'+k+'">...</small></span>';b.onclick=function(){subject(k)};L.appendChild(b)});
  w.querySelector("#mbSet").onclick=function(){FB.cfg(home)};
  w.querySelector("#mbSync").onclick=home;
  if(!FB.base()){w.querySelector("#mbMsg").innerHTML="Pehle \u2699 dabake Firebase Realtime Database ka URL daalo. Phir MQAST mein \ud83d\udcd5 dabake question bhejo.";Object.keys(NAME).forEach(function(k){$("mbN_"+k).textContent="Firebase set nahi hai"});return}
  tellNative();
  await paint();
  clearInterval(poll);poll=setInterval(function(){if(!$("mbList")||document.hidden){return}paint(true)},45000)}
async function paint(quiet){var c=await FB.counts();
  Object.keys(NAME).forEach(function(k){var e=$("mbN_"+k);if(e)e.textContent=c[k]<0?"Load nahi hua (internet / rules check karo)":c[k]+" questions"});
  if(prev){var add=0,m=[];Object.keys(NAME).forEach(function(k){if(c[k]>prev[k]&&prev[k]>=0){add+=c[k]-prev[k];m.push(NAME[k]+" +"+(c[k]-prev[k]))}});if(add)toast("\ud83d\udcd5 "+add+" naya question: "+m.join(", "))}
  prev=c;tellNative(c)}
/* ---------- subject screen ---------- */
async function subject(k){
  var w=wrap('<button class="mbI" id="mbBk">\u2190</button><div style="font-size:26px;font-weight:900;margin:12px 0 2px">'+COL[k][2]+' '+NAME[k]+'</div><div id="mbCnt" style="opacity:.75;margin-bottom:16px">Load ho raha hai ...</div><div id="mbBody"></div>');
  w.querySelector("#mbBk").onclick=home;
  var list;try{list=await FB.list(k)}catch(e){$("mbCnt").textContent="Nahi aaya: "+e.message;return}
  cache[k]=list;$("mbCnt").textContent=list.length+" questions";if(prev){prev[k]=list.length}var o1={};o1[k]=list.length;var nn=nat();if(nn)try{nn.markSeen({counts:o1})}catch(e){}
  var B=$("mbBody");
  if(!list.length){B.innerHTML='<div style="opacity:.8">Abhi koi question nahi hai. MQAST mein question likho aur \ud83d\udcd5 dabao.</div>';return}
  B.innerHTML='<div style="display:flex;gap:10px;align-items:center;margin-bottom:14px"><label style="flex:1;font-size:13px;opacity:.85">Kitne questions<input id="mbNq" type="number" min="1" max="'+list.length+'" value="'+list.length+'" style="display:block;width:100%;padding:10px;border-radius:10px;border:0;margin-top:4px;font-size:16px"></label><label style="font-size:14px"><input type="checkbox" id="mbSh" checked> Shuffle</label></div>'+
   '<button class="mbB" id="mbT" style="background:linear-gradient(135deg,'+COL[k][0]+','+COL[k][1]+')">\u25b6 Test do (Mock Test)</button><button class="mbB" id="mbR" style="background:#334155">\ud83d\udcd6 Padho (Question Read PDF)</button><button class="mbB" id="mbM" style="background:#1e293b;border:1px solid #475569">\ud83d\uddc2 Manage / Delete</button>';
  function pick(){var n=Math.max(1,Math.min(list.length,+$("mbNq").value||list.length)),a=list.slice();if($("mbSh").checked)for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a.slice(0,n)}
  $("mbT").onclick=function(){run(k,pick(),false)};
  $("mbR").onclick=function(){run(k,list.slice(),true)};
  $("mbM").onclick=function(){manage(k)}}
/* ---------- manage ---------- */
function manage(k){var list=cache[k]||[];
  var w=wrap('<button class="mbI" id="mbBk">\u2190</button><div style="font-size:22px;font-weight:900;margin:12px 0">'+NAME[k]+' \u2013 Manage</div><div id="mbLs"></div>');
  w.querySelector("#mbBk").onclick=function(){subject(k)};
  var L=$("mbLs");
  list.forEach(function(r,i){var d=document.createElement("div");d.className="mbL";var sp=document.createElement("span");sp.textContent=(i+1)+". "+(strip(r.q).slice(0,90)||"(image question)");var x=document.createElement("button");x.className="mbI";x.textContent="\ud83d\uddd1";x.title="Mastered / delete";
    x.onclick=async function(){if(!confirm("Ye question Mistake Book se hata dein?"))return;x.disabled=true;try{await FB.remove(k,r.id);d.remove();cache[k]=cache[k].filter(function(z){return z.id!==r.id})}catch(e){alert(e.message);x.disabled=false}};
    d.appendChild(sp);d.appendChild(x);L.appendChild(d)});
  if(!list.length)L.textContent="Khaali."}
/* ---------- build engine data ---------- */
function mkR(recs){var B=window.BLANK,n=recs.length,hasH=recs.some(function(r){return r.qh}),R0={stems:[],n:n,q:[],s:[],ans:[],raw:[],qh:null,sh:null,solOne:false,qf:[],sf:[],qfp:[],sfp:[],qfh:null,sfh:null};
  recs.forEach(function(r){R0.q.push(r.q||B);R0.s.push(r.s||B);R0.ans.push(r.a);R0.raw.push("ABCD".charAt((+r.a||1)-1));R0.qf.push(r.qf||[]);R0.sf.push(r.sf||[]);R0.qfp.push([]);R0.sfp.push([])});
  if(hasH){R0.qh=[];R0.sh=[];R0.qfh=[];R0.sfh=[];var own=recs.some(function(r){return r.qh&&!r.solOne});R0.solOne=!own;
    recs.forEach(function(r){R0.qh.push(r.qh||B);R0.qfh.push(r.qfh||[]);R0.sh.push(r.qh?(r.sh||B):B);R0.sfh.push(r.sfh||[])})}
  return R0}
function setF(id,v){var e=$(id);if(e)e.value=v}
function prep(k,recs){window.R=mkR(recs);var n=recs.length;
  setF("title","Mistake Book \u2013 "+NAME[k]);setF("sub","Meri galtiyan");setF("dt","");setF("pos","4");setF("neg","1");setF("mins",String(Math.max(10,Math.round(n*1.5))));
  setF("secs",NAME[k]+" | "+n+" |");setF("ins","");setF("bonus","");var j=$("jeeOn");if(j)j.checked=false}
async function run(k,recs,read){
  if(!recs.length)return;
  try{prep(k,recs)}catch(e){alert("Test data nahi bana: "+e.message);return}
  if(read){var b=$("pdfBtn");if(b){b.click();return}alert("PDF view nahi mila.");return}
  var parts;try{parts=window.build()}catch(e){alert("Mock test nahi bana: "+e.message);return}
  var o=document.createElement("div");o.style.cssText="position:fixed;inset:0;z-index:100060;background:#000;display:flex;flex-direction:column";
  o.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:6px 10px;background:#0b1220;color:#fff"><button id="mbX" style="background:#1e293b;color:#fff;border:0;border-radius:10px;padding:8px 14px;font-weight:700">\u2190 Mistake Book</button><span style="font-size:13px;opacity:.8">'+NAME[k]+' \u2022 '+recs.length+' Q</span></div>';
  var f=document.createElement("iframe");f.style.cssText="flex:1;border:0;width:100%;background:#fff";f.src=URL.createObjectURL(new Blob(parts,{type:"text/html"}));o.appendChild(f);document.body.appendChild(o);
  o.querySelector("#mbX").onclick=function(){if(confirm("Test band karein?"))o.remove()}}
function init(){hideAll();home()}
if(document.readyState==="complete")setTimeout(init,300);else window.addEventListener("load",function(){setTimeout(init,300)});
})();
