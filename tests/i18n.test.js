#!/usr/bin/env node
/* Fat-Loss Planner: Spanish / English translation checks (no dependencies).  Run:  node tests/i18n.test.js */
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=process.env.FLP_ROOT||(fs.existsSync(path.join(__dirname,'..','index.html'))?path.join(__dirname,'..'):path.join(__dirname,'..','www'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
let failed=0;const fail=m=>{failed++;console.log('  FAIL',m);};
function section(n){console.log('\n'+n);}

/* load the i18n engine in a tiny fake browser, in Spanish mode */
function load(lang){
  const store={'fatLossPlanner.lang':lang};
  const el={appendChild(){},insertBefore(){},setAttribute(){},style:{},getAttribute(){return null;},classList:{add(){},remove(){}},addEventListener(){}};
  const win={navigator:{language:'en-US',languages:['en-US']}};
  const ctx={window:win,navigator:win.navigator,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}},
    document:{documentElement:el,addEventListener(){},readyState:'loading',createElement:()=>el,body:el,head:el,querySelectorAll:()=>[]},
    location:{reload(){}},MutationObserver:function(){this.observe=()=>{};},console,setTimeout(){},clearTimeout(){},Date,JSON,Math};
  ctx.self=win;Object.assign(win,ctx);vm.createContext(ctx);
  vm.runInContext(read('i18n-es.js'),ctx);vm.runInContext(read('i18n.js'),ctx);
  return ctx.window;
}
const es=load('es'),en=load('en');
const D=es.FLP_ES;

section('1. Dictionary is well-formed');
const count=(s,c)=>(s.match(new RegExp(c.replace(/[.*+?^$()|[\]\\{}]/g,'\\$&'),'g'))||[]).length;
let bad=0;
Object.keys(D).forEach(k=>{
  const v=D[k];
  if(typeof v!=='string'||!v.trim()){fail('empty translation for "'+k+'"');return;}
  const nk=es.__i18nNorm(k).k, ph=(nk.match(/[#@¤]/g)||[]).length;
  const used=new Set();v.replace(/\{(\d+)\}|#|@|¤/g,(m,n)=>{used.add(n||m);return m;});
  if(/\{\d+\}/.test(v)){ const mx=Math.max.apply(null,(v.match(/\{(\d+)\}/g)||[]).map(x=>+x.slice(1,-1))); if(mx>ph){fail('placeholder {'+mx+'} out of range in "'+k+'"');bad++;} }
  else if((v.match(/[#@¤]/g)||[]).length!==ph){fail('placeholder count differs ("'+k+'")');bad++;}
  if(count(nk,'*')!==count(v,'*')){fail('wildcard count differs ("'+k+'")');bad++;}
  const tags=s=>(s.match(/<\/?[a-z]>/g)||[]).join('');
  if(tags(k)!==tags(v)){fail('inline tags differ ("'+k+'")');bad++;}
});
console.log('  '+Object.keys(D).length+' entries checked');

section('2. Language switch');
if(es.__lang!=='es')fail('Spanish not selected when saved language is es');
if(en.__lang!=='en')fail('English not selected when saved language is en');
if(en.__t('Today')!=='Today')fail('English text must stay unchanged');
if(es.__t('Today')==='Today')fail('"Today" is not translated');
if(!/id="stLang"/.test(read('plus.js'))||!/Español/.test(read('plus.js')))fail('Settings language picker missing');

section('3. No missing translations (every string seen in the app)');
const lib=JSON.parse(fs.readFileSync(path.join(__dirname,'library-strings.json'),'utf8'));
const ui=JSON.parse(fs.readFileSync(path.join(__dirname,'ui-strings-en.json'),'utf8'));
const allow=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'untranslated-ok.json'),'utf8')));
let missLib=[],missUi=[];
['names','descs','exs'].forEach(g=>(lib[g]||[]).forEach(s=>{if(es.__t(s)===s&&!allow.has(s))missLib.push(s);}));
ui.forEach(s=>{if(es.__t(s)===s&&!allow.has(s))missUi.push(s);});
missLib.forEach(s=>fail('library string not translated: "'+s+'"'));
missUi.forEach(s=>fail('screen text not translated: "'+s+'"  (add it to i18n-es.js, or to tests/untranslated-ok.json if it should stay as is)'));
console.log('  '+(lib.names.length+lib.descs.length+lib.exs.length)+' library strings and '+ui.length+' screen strings checked');

console.log(failed?'\n'+failed+' problem(s)':'\nAll translation checks passed');
process.exit(failed?1:0);
