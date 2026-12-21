/* Torremolinos Home: today's light, and quiet entrances.
   Sun times are calculated in the browser for the city's coordinates; nothing is fetched. */
(function(){
'use strict';
const PLACE={lat:36.6218,lon:-4.4998,zone:'Europe/Madrid'};
const rad=Math.PI/180;
/* Sunrise equation; accurate to about two minutes at this latitude. */
function sunTimes(day){
 const noon=Date.UTC(+day.slice(0,4),+day.slice(5,7)-1,+day.slice(8,10),12);
 const n=Math.round(noon/864e5+2440587.5-2451545);
 const mean=n-PLACE.lon/360;
 const M=(357.5291+.98560028*mean)%360;
 const C=1.9148*Math.sin(M*rad)+.02*Math.sin(2*M*rad)+.0003*Math.sin(3*M*rad);
 const L=(M+C+282.9372)%360;
 const transit=2451545+mean+.0053*Math.sin(M*rad)-.0069*Math.sin(2*L*rad);
 const decl=Math.asin(Math.sin(L*rad)*Math.sin(23.4397*rad));
 const cosH=(Math.sin(-.833*rad)-Math.sin(PLACE.lat*rad)*Math.sin(decl))/(Math.cos(PLACE.lat*rad)*Math.cos(decl));
 const H=Math.acos(cosH)/rad/360;
 const ms=j=>(j-2440587.5)*864e5;
 return {rise:ms(transit-H),set:ms(transit+H)};
}
function localDay(ms){
 return new Intl.DateTimeFormat('en-CA',{timeZone:PLACE.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);
}
/* What the light is doing now, and which part of the guide suits it. */
function moment(now){
 const today=sunTimes(localDay(now)),tomorrow=sunTimes(localDay(now+864e5));
 const hour=+new Intl.DateTimeFormat('en-GB',{timeZone:PLACE.zone,hour:'2-digit',hourCycle:'h23'}).format(now);
 if(now<today.rise)return {light:'before',big:today.rise,progress:null,idea:'night',...today};
 if(now>=today.set)return {light:'after',big:today.set,next:tomorrow.rise,progress:null,idea:'night',...today};
 return {light:'day',big:today.set,progress:(now-today.rise)/(today.set-today.rise),idea:hour<13?'sea':hour<16?'table':'walk',...today};
}
if(typeof module==='object'&&module.exports){module.exports={sunTimes,localDay,moment};return}

const T={
 es:{now:'Ahora en Torremolinos son las {t}',day:'Hoy el sol se pone a las',after:'Hoy el sol se ha puesto a las',before:'Hoy el sol sale a las',left:'Quedan {h} h {m} min de luz',next:'Mañana amanece a las {t}',wait:'Falta {h} h {m} min para el amanecer',
  sea:['Una mañana para el mar','Ver las playas'],table:['Hora de sentarse a la mesa','Ver dónde comer'],walk:['Buena luz para pasear','Crear un recorrido'],night:['La noche tiene su barrio','Entrar en La Nogalera']},
 en:{now:'It is {t} in Torremolinos',day:'Today the sun sets at',after:'Today the sun set at',before:'Today the sun rises at',left:'{h} h {m} min of daylight left',next:'Sunrise tomorrow at {t}',wait:'{h} h {m} min until sunrise',
  sea:['A morning for the sea','See the beaches'],table:['Time to sit down and eat','See where to eat'],walk:['Good light for a walk','Plan a route'],night:['The night has its own quarter','Enter La Nogalera']},
 it:{now:'Adesso a Torremolinos sono le {t}',day:'Oggi il sole tramonta alle',after:'Oggi il sole è tramontato alle',before:'Oggi il sole sorge alle',left:'Ancora {h} h {m} min di luce',next:'Domani sorge alle {t}',wait:'{h} h {m} min all’alba',
  sea:['Una mattina per il mare','Vedi le spiagge'],table:['È ora di sedersi a tavola','Vedi dove mangiare'],walk:['La luce giusta per passeggiare','Crea un percorso'],night:['La notte ha il suo quartiere','Entra in La Nogalera']},
 de:{now:'In Torremolinos ist es jetzt {t}',day:'Heute geht die Sonne unter um',after:'Heute ging die Sonne unter um',before:'Heute geht die Sonne auf um',left:'Noch {h} Std. {m} Min. Tageslicht',next:'Sonnenaufgang morgen um {t}',wait:'{h} Std. {m} Min. bis Sonnenaufgang',
  sea:['Ein Morgen am Meer','Strände ansehen'],table:['Zeit, sich an den Tisch zu setzen','Restaurants ansehen'],walk:['Gutes Licht für einen Spaziergang','Route planen'],night:['Die Nacht hat ihr eigenes Viertel','La Nogalera entdecken']},
 fr:{now:'Il est {t} à Torremolinos',day:'Aujourd’hui, le soleil se couche à',after:'Aujourd’hui, le soleil s’est couché à',before:'Aujourd’hui, le soleil se lève à',left:'Encore {h} h {m} min de lumière',next:'Demain, lever du soleil à {t}',wait:'{h} h {m} min avant le lever du soleil',
  sea:['Une matinée pour la mer','Voir les plages'],table:['C’est l’heure de passer à table','Voir où manger'],walk:['Une belle lumière pour marcher','Créer un parcours'],night:['La nuit a son quartier','Entrer à La Nogalera']},
 ru:{now:'Сейчас в Торремолиносе {t}',day:'Сегодня солнце садится в',after:'Сегодня солнце село в',before:'Сегодня солнце встаёт в',left:'До заката {h} ч {m} мин',next:'Завтра рассвет в {t}',wait:'До рассвета {h} ч {m} мин',
  sea:['Утро для моря','Посмотреть пляжи'],table:['Время сесть за стол','Где поесть'],walk:['Хороший свет для прогулки','Составить маршрут'],night:['У ночи есть свой квартал','Открыть Ла-Ногалеру']}
};
const calm=window.matchMedia('(prefers-reduced-motion: reduce)');
const host=document.getElementById('today');
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};

function sky(m){
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');
 svg.setAttribute('viewBox','0 0 560 460');svg.setAttribute('preserveAspectRatio','xMidYMid slice');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','today-sky'+(m.progress===null?' is-night':''));
 const add=(tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);svg.append(n);return n};
 const up=m.progress!==null,a=up?Math.PI*(1-m.progress):m.light==='before'?Math.PI:0;
 const x=280+200*Math.cos(a),y=up?322-220*Math.sin(a):376;
 add('path',{d:'M80 322A200 220 0 0 1 480 322',class:'today-path'});
 if(!up)add('path',{d:'M0 322H560V460H0Z',class:'today-sea'});
 add('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:34,class:'today-sun'});
 if(up)add('path',{d:'M0 322H560V460H0Z',class:'today-sea'});
 return svg;
}
function draw(){
 if(!host)return;
 const lang=(document.documentElement.lang||'es').slice(0,2),t=T[lang]||T.es,now=Date.now(),m=moment(now);
 const clock=ms=>new Intl.DateTimeFormat(lang,{timeZone:PLACE.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ms);
 const fill=(s,ms)=>s.replace('{t}',clock(ms));
 const span=(s,ms)=>{const min=Math.max(0,Math.round(ms/6e4));return s.replace('{h}',Math.floor(min/60)).replace('{m}',min%60)};
 const copy=make('div','today-copy'),h=make('h2','today-title');
 h.append(make('span','today-lead',t[m.light]),document.createTextNode(' '),make('time','today-time',clock(m.big)));
 const facts=make('p','today-facts',fill(t.now,now)+' · '+(m.light==='day'?span(t.left,m.set-now):m.light==='after'?fill(t.next,m.next):span(t.wait,m.rise-now)));
 const idea=make('div','today-idea'),link=make('a','today-link',t[m.idea][1]),q='?lang='+encodeURIComponent(lang);
 link.href={sea:'#discover',table:'comer/'+q,walk:'tu-torremolinos/'+q,night:'explore/la-nogalera/'+q}[m.idea];
 if(m.idea==='sea')link.addEventListener('click',e=>{const b=document.querySelector('[data-shortcut="beach"][aria-pressed="false"]');if(b){e.preventDefault();b.click()}});
 idea.append(make('p','today-idea-text',t[m.idea][0]),link);
 copy.append(h,facts,idea);
 const focused=host.contains(document.activeElement);
 host.replaceChildren(copy,sky(m));host.hidden=false;
 if(focused)link.focus({preventScroll:true});
}
draw();
new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
setInterval(()=>{if(!document.hidden)draw()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});

/* The city name spans the page in whichever system font the visitor has. */
const name=document.getElementById('hero-title');
if(name){
 const range=document.createRange();range.selectNodeContents(name);
 const em=range.getBoundingClientRect().width/parseFloat(getComputedStyle(name).fontSize);
 if(em>3&&em<9)name.style.setProperty('--name-em',(em+.02).toFixed(3));
}

/* Entrances: content is visible by default and only waits when script and motion are available.
   Position is read on every scrolled frame, so a jump can never leave a chapter hidden. */
if(!calm.matches){
 let waiting=[...document.querySelectorAll('.approved-feature-card,.agenda-home-copy,.sectop,.shortcut,.nogalera-feature-photo,.nogalera-feature-copy,.photo-diary-head,.photo-diary-grid figure,.magazine-top,.magazine-card,.l8-season-promo,.music-shell,.infocard')].filter(n=>n.getBoundingClientRect().top>innerHeight);
 waiting.forEach(n=>n.classList.add('will-enter'));
 let queued=false;
 const show=()=>{
  queued=false;let step=0;
  waiting=waiting.filter(n=>{
   const box=n.getBoundingClientRect();
   if(box.top>innerHeight*.94)return true;
   if(box.bottom<0){n.classList.remove('will-enter');return false}
   const wait=70*step++;
   n.style.transitionDelay=wait+'ms';n.classList.add('is-in');
   setTimeout(()=>{n.classList.remove('will-enter','is-in');n.style.transitionDelay=''},900+wait);
   return false;
  });
  if(!waiting.length)for(const e of ['scroll','resize'])removeEventListener(e,ask);
 };
 const ask=()=>{if(!queued){queued=true;requestAnimationFrame(show)}};
 for(const e of ['scroll','resize'])addEventListener(e,ask,{passive:true});
}
})();
