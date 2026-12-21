import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
const read=x=>readFileSync(new URL('../'+x,import.meta.url),'utf8');
const page=read('index.html'),css=read('home-2027.css'),js=read('home-2027.js'),sw=read('service-worker.js');
const {sunTimes,moment}=createRequire(import.meta.url)('../home-2027.js');
const madrid=ms=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'}).format(ms);

test('Home has one stylesheet, no web fonts, and both new files are cached offline',()=>{
 const sheets=[...page.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(sheets,['home-2027.css']);
 assert.doesNotMatch(page,/<style>|fonts\.googleapis\.com/);
 for(const f of ['home-2027.css','home-2027.js'])assert.ok(sw.includes("'./"+f+"'"),f);
 assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length);
});
test('approved palette: white, tint, ink and blue, no gradients',()=>{
 for(const c of ['--ground:#fff','--tint:#f4f8fc','--ink:#10244b','--blue:#096bcb'])assert.ok(css.includes(c),c);
 assert.doesNotMatch(css,/gradient\(/);
 for(const q of ['prefers-reduced-motion','prefers-reduced-transparency','prefers-contrast:more'])assert.ok(css.includes(q),q);
});
test('every picture used by the Home exists',()=>{
 const used=new Set([...(page+css).matchAll(/assets\/photos\/[\w./-]+\.(?:webp|jpg|png)/g)].map(m=>m[0]));
 assert.ok(used.size>15);
 for(const f of used)assert.ok(existsSync(new URL('../'+f,import.meta.url)),f);
});
test('sun times stay within the known range for the Costa del Sol all year',()=>{
 for(let i=0;i<365;i++){
  const day=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10),s=sunTimes(day),h=(s.set-s.rise)/36e5;
  assert.ok(h>9.6&&h<14.8,day+' '+h);
  assert.equal(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(s.rise),day);
 }
 assert.equal(madrid(sunTimes('2026-12-21').rise).slice(0,2),'08');
 assert.equal(madrid(sunTimes('2027-06-21').set).slice(0,2),'21');
});
test('the daylight section follows the day and covers six languages',()=>{
 const at=t=>moment(Date.parse('2026-12-21T'+t+':00+01:00'));
 assert.deepEqual(['05:00','09:30','14:00','17:00','22:30'].map(t=>at(t).light+' '+at(t).idea),
  ['before night','day sea','day table','day walk','after night']);
 for(const l of ['es','en','it','de','fr','ru'])assert.match(js,new RegExp('\\n '+l+':\\{now:'));
});
