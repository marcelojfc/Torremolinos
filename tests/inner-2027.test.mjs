import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const css=read('inner-2027.css'),home=read('home-2027.css'),sw=read('service-worker.js');
const dirs=['agenda','comer','explore','explore/la-nogalera','gallery','legal','listen','stories','tu-torremolinos'];
const pages=dirs.flatMap(d=>readdirSync(new URL(d+'/',root)).filter(f=>f.endsWith('.html')).map(f=>d+'/'+f));
const token=(sheet,name)=>sheet.match(new RegExp('--'+name+':([^;]+);'))[1];

test('every inner page loads inner-2027.css and nothing else',()=>{
 assert.ok(pages.length>=58,'pages found: '+pages.length);
 for(const path of pages){
  const head=read(path).split('</head>')[0];
  const sheets=[...head.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(sheets,['../'.repeat(path.split('/').length-1)+'inner-2027.css'],path);
  assert.doesNotMatch(head,/<style|fonts\.(?:googleapis|gstatic)\.com/,path);
 }
 assert.ok(sw.includes("'./inner-2027.css'"));
});
test('inner pages share the Home colours',()=>{
 for(const n of ['ground','tint','ink','soft','blue','blue-deep','sun','edge','gap','round'])assert.equal(token(css,n),token(home,n),n);
 assert.doesNotMatch(css,/gradient\(/);
 assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length);
});
test('text colours reach AA on every surface they are used on',()=>{
 const full=h=>h.length===4?'#'+[...h.slice(1)].map(c=>c+c).join(''):h;
 const L=h=>{const c=full(h).slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
 const ratio=(a,b)=>(Math.max(L(a),L(b))+.05)/(Math.min(L(a),L(b))+.05),c=n=>token(css,n);
 for(const [a,b] of [['ink','ground'],['ink','sun'],['ink','tint'],['soft','ground'],['soft','tint'],['blue-deep','ground'],['blue-deep','tint'],['ground','blue'],['ground','ink'],['blue','ground'],['blue','tint']])
  assert.ok(ratio(c(a),c(b))>=4.5,a+' on '+b+' '+ratio(c(a),c(b)));
});
test('one shared bar with logo, links and language on every page',()=>{
 for(const path of pages){
  const html=read(path),bar=html.match(/<header>[\s\S]*?<\/header>/)?.[0];
  assert.ok(bar,path);
  assert.match(bar,/<div class="wrap bar"><a[^>]*class="bar-logo"/,path);
  assert.match(bar,/<nav class="bar-links" aria-label="[^"]+">/,path);
  assert.match(bar,/torremolinos-logo-clean\.svg/,path);
 }
});
test('every inner page has the phone menu in the head, in six languages and offline',()=>{
 for(const path of pages)assert.match(read(path).split('</head>')[0],/<script src="(?:\.\.\/)+inner-menu\.js"><\/script>/,path);
 const js=read('inner-menu.js');
 for(const l of ['es','en','it','de','fr','ru'])assert.match(js,new RegExp('\\n  '+l+':\\['),l);
 assert.ok(sw.includes("'./inner-menu.js'"));
});
test('sections with dynamic headings keep the title rule script',()=>{
 for(const d of dirs.filter(d=>!['explore','tu-torremolinos'].includes(d)))assert.match(read(d+'/index.html'),/apple-runtime\.js/,d);
});
test('motion, transparency and contrast preferences are respected',()=>{
 for(const q of ['prefers-reduced-motion','prefers-reduced-transparency','prefers-contrast:more',':focus-visible'])assert.ok(css.includes(q),q);
});
test('agenda shows the review date from the data, not a fixed one',()=>{
 assert.match(read('agenda/app.js'),/updatedOn=data\.editorialUpdated/);
});
