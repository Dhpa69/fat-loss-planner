/* Fat-Loss Planner i18n layer: English (built-in UI) + Latin American Spanish.
   The app code writes English; in Spanish mode this layer translates the screen text after it is drawn
   (text, placeholders, tooltips, chart labels, pop-up dialogs). Dictionary: i18n-es.js (window.FLP_ES).
   Language = the user's choice (Settings > Language) or, if they never chose, the phone's language. */
(function(){
'use strict';
var KEY='fatLossPlanner.lang';
function deviceLang(){var l='en';try{l=(navigator.languages&&navigator.languages[0])||navigator.language||'en';}catch(e){}return /^es/i.test(l)?'es':'en';}
function chosen(){try{var s=localStorage.getItem(KEY);return s==='es'||s==='en'?s:null;}catch(e){return null;}}
var LANG=chosen()||deviceLang();
window.__lang=LANG;
window.__deviceLang=deviceLang();
window.__setLang=function(l){try{localStorage.setItem(KEY,l);}catch(e){}location.reload();};
try{document.documentElement.setAttribute('lang',LANG);}catch(e){}

/* ---- date formatting follows the chosen language ---- */
var LOC=LANG==='es'?'es-419':(window.__deviceLang==='es'?'en-US':null);
if(LOC){['toLocaleDateString','toLocaleString','toLocaleTimeString'].forEach(function(fn){var o=Date.prototype[fn];
  Date.prototype[fn]=function(l,opt){if(l===undefined||(Array.isArray(l)&&!l.length))l=LOC;return o.call(this,l,opt);};});}

/* ---- template helpers: numbers, units and "quoted names" become parameters ---- */
var TOK=/"[^"]*"|\b(?:lb|kg)\b|(?<![A-Za-z0-9.])\d+(?:[,.]\d+)*/g;
function norm(s){var p=[];var k=String(s).replace(/\s+/g,' ').replace(TOK,function(m){p.push(m);return m.charAt(0)==='"'?'¤':/\d/.test(m.charAt(0))?'#':'@';});return {k:k,p:p};}
window.__i18nNorm=norm;
var EX={},WILD=[],READY=false,MISS=window.__i18nDebug?(window.__i18nMiss={}):null,MISSU=window.__i18nDebug?(window.__i18nMissU={}):null;
function esc(s){return s.replace(/[.*+?^$()|[\]\\{}]/g,'\\$&');}
function build(){if(READY)return;READY=true;var D=window.FLP_ES||{};
  Object.keys(D).forEach(function(k){var n=norm(k).k;
    if(n.indexOf('*')>=0){ // wildcard: * = any text (user data), kept as is; # @ ¤ stay parameters
      var kinds=[],src=n.split('').map(function(c){if(c==='*'){kinds.push('w');return '(.*?)';}if(c==='#'){kinds.push('p');return '(\\d+(?:[,.]\\d+)*)';}if(c==='@'){kinds.push('p');return '(lb|kg)';}if(c==='¤'){kinds.push('p');return '("[^"]*")';}return esc(c);}).join('');
      WILD.push({re:new RegExp('^'+src+'$'),kinds:kinds,v:D[k]});}
    else EX[n]=D[k];});}
function fill(v,p,w){var i=0,wi=0;return v.replace(/\{(\d+)\}|[#@¤*]/g,function(m,n){if(n)return p[+n-1]==null?'':p[+n-1];if(m==='*')return w&&w[wi]!=null?w[wi++]:'';var x=p[i++];return x==null?m:x;});}
/* translate one plain string; returns null when there is nothing to translate */
/* text captured by a * wildcard may be a list of known names (muscle groups, routines, exercises...): translate those, keep anything else */
var SEPS=['; ',' + ',', ',' → ',' · ',' and '];
function lcFix(src,out){return /^[a-z]/.test(src)&&/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(out)?out.charAt(0).toLowerCase()+out.slice(1):out;}
function wild(flat){for(var i=0;i<WILD.length;i++){var m=WILD[i].re.exec(flat);if(m){var ps=[],ws=[];WILD[i].kinds.forEach(function(kd,j){(kd==='p'?ps:ws).push(kd==='p'?m[j+1]:wtr(m[j+1],0));});return fill(WILD[i].v,ps,ws);}}return null;}
function wtr(t,lvl){var n=norm(t),v=EX[n.k];if(v!=null)return lcFix(t,fill(v,n.p));
  var w=wild(String(t).replace(/\s+/g,' '));if(w!=null)return w;
  if(lvl>=SEPS.length)return t;var sep=SEPS[lvl],parts=t.split(sep);if(parts.length===1)return wtr(t,lvl+1);
  var changed=0,res=parts.map(function(p){var r=wtr(p,lvl+1);if(r!==p)changed++;return r;});
  return res.join(sep===' and '&&changed===parts.length?' y ':sep);}
function lookup(s){build();var n=norm(s);var v=EX[n.k];if(v!=null)return fill(v,n.p);
  return wild(String(s).replace(/\s+/g,' '));}
function T(s){if(LANG!=='es'||typeof s!=='string'||!/[A-Za-z]/.test(s))return s;
  var lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0],core=s.trim();var v=lookup(core);
  if(v==null){if(MISS&&/[A-Za-z]{3}/.test(core))MISS[norm(core).k]=1;return s;}return lead+v+trail;}
window.__t=T;

if(LANG!=='es')return;   // English: nothing else to do

/* ---- DOM translation ---- */
var SKIP={SCRIPT:1,STYLE:1,CANVAS:1,TEXTAREA:1,NOSCRIPT:1,CODE:0};
function hasLetters(t){return /[A-Za-zÀ-ÿ]{2}/.test(t);}
function isUnit(el){for(var n=el.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&hasLetters(n.nodeValue))return true;return false;}
function ti(k){var s='';do{s=String.fromCharCode(97+(k-1)%26)+s;k=Math.floor((k-1)/26);}while(k>0);return s;}
function ni(t){var n=0;for(var i=0;i<t.length;i++)n=n*26+(t.charCodeAt(i)-96);return n;}
function skel(el){var s='',k=0;for(var n=el.firstChild;n;n=n.nextSibling){
  if(n.nodeType===3)s+=n.nodeValue;
  else if(n.nodeType===1){k++;s+='<'+ti(k)+'>'+(n.getAttribute('translate')==='no'?'':skel(n))+'</'+ti(k)+'>';}}
  return s;}
function parse(str){var root={c:[]},st=[root],re=/<(\/?)([a-z]+)>/g,last=0,m;
  while((m=re.exec(str))){if(m.index>last)st[st.length-1].c.push(str.slice(last,m.index));
    if(m[1]){if(st.length>1)st.pop();}else{var node={k:ni(m[2]),c:[]};st[st.length-1].c.push(node);st.push(node);}
    last=re.lastIndex;}
  if(last<str.length)st[st.length-1].c.push(str.slice(last));return root;}
function elKids(el){var a=[];for(var n=el.firstChild;n;n=n.nextSibling)if(n.nodeType===1)a.push(n);return a;}
function applyTree(el,tree){var kids=elKids(el);while(el.firstChild)el.removeChild(el.firstChild);
  tree.c.forEach(function(p){if(typeof p==='string')el.appendChild(document.createTextNode(p));
    else{var ch=kids[p.k-1];if(!ch)return;if(p.c.length&&!(p.c.length===1&&p.c[0]===''))applyChild(ch,p);el.appendChild(ch);}});}
function applyChild(ch,p){if(ch.getAttribute('translate')==='no')return;if(p.c.every(function(x){return typeof x==='string';})&&!elKids(ch).length){ch.textContent=p.c.join('');}else applyTree(ch,p);}
function trText(n){var v=n.nodeValue;if(!hasLetters(v))return;var r=T(v);if(r!==v)n.nodeValue=r;}
function tryUnit(el){var raw=skel(el);if(!hasLetters(raw.replace(/<\/?[a-z]+>/g,'')))return false;
  var lead=raw.match(/^\s*/)[0],trail=raw.match(/\s*$/)[0],core=raw.trim();
  if(!/<[a-z]+>/.test(core))return false;   // plain text is handled node by node
  var v=lookup(core);if(v==null){if(MISSU&&/[A-Za-z]{3}/.test(core.replace(/<\/?[a-z]+>/g,'')))MISSU[norm(core).k]=1;return false;}
  applyTree(el,parse(lead+v+trail));return true;}
function tr(el){if(el.nodeType===3){trText(el);return;}if(el.nodeType!==1)return;
  if(SKIP[el.tagName]||el.getAttribute('translate')==='no')return;
  attrs(el);
  if(isUnit(el)){if(tryUnit(el))return;
    for(var n=el.firstChild,nx;n;n=nx){nx=n.nextSibling;if(n.nodeType===3)trText(n);else tr(n);}return;}
  for(var c=el.firstChild,nx2;c;c=nx2){nx2=c.nextSibling;if(c.nodeType===1)tr(c);}}
var AT=['placeholder','title','aria-label','alt'];
function attrs(el){for(var i=0;i<AT.length;i++){var a=el.getAttribute&&el.getAttribute(AT[i]);if(a&&hasLetters(a)){var r=T(a);if(r!==a)el.setAttribute(AT[i],r);}}}
function inTrans(n){for(var e=n.nodeType===1?n:n.parentNode;e&&e.nodeType===1;e=e.parentNode)if(e.getAttribute('translate')==='no')return false;return true;}
var obs=null,pending=false,queue=[];
function flush(){pending=false;var q=queue;queue=[];if(obs)obs.disconnect();
  try{var seen=new Set();q.forEach(function(n){if(!n||seen.has(n)||!document.documentElement.contains(n))return;seen.add(n);
    // translate the whole sentence the node lives in (text changes inside a unit need the parent)
    var t=n.nodeType===3?n.parentNode:n;if(t&&t.nodeType===1&&inTrans(t))tr(t);});}catch(e){try{console.warn('i18n',e);}catch(_){}}
  start();}
function start(){if(obs)obs.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});}
function enqueue(n){queue.push(n);if(!pending){pending=true;Promise.resolve().then(flush);}}
obs=new MutationObserver(function(recs){recs.forEach(function(r){
  if(r.type==='childList'){for(var i=0;i<r.addedNodes.length;i++)enqueue(r.addedNodes[i]);if(r.target&&r.target.nodeType===1&&r.addedNodes.length)enqueue(r.target);}
  else if(r.type==='characterData')enqueue(r.target);
  else if(r.type==='attributes')enqueue(r.target);});});
function full(){queue.push(document.documentElement);flush();}
// hide the page until the first translation pass is done (no flash of English); the observer starts once the page's own scripts have run
var st=document.createElement('style');st.textContent='html.i18n-wait body{visibility:hidden}';document.head.appendChild(st);
document.documentElement.classList.add('i18n-wait');
function unhide(){document.documentElement.classList.remove('i18n-wait');}
function go(){try{full();}finally{unhide();}}
setTimeout(unhide,3000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
window.__i18nRescan=full;

/* ---- chart labels (canvas) and pop-up dialogs ---- */
try{var P2=CanvasRenderingContext2D.prototype;['fillText','strokeText'].forEach(function(fn){var o=P2[fn];P2[fn]=function(t){arguments[0]=T(String(t));return o.apply(this,arguments);};});
  var om=P2.measureText;P2.measureText=function(t){return om.call(this,T(String(t)));};}catch(e){}
['alert','confirm'].forEach(function(fn){var o=window[fn];window[fn]=function(m){return o.call(window,T(String(m)));};});
var op=window.prompt;window.prompt=function(m,d){return op.call(window,T(String(m)),d==null?d:T(String(d)));};
})();
