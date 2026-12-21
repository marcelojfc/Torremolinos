/* TORREMOLINOS | phone menu and folding article index for the inner pages.
   Runs in <head>: the class hides the plain link row before the first paint.
   Without JavaScript the row of links and the open index stay as they are. */
(function(){
 'use strict';
 const root=document.documentElement,base=new URL('.',document.currentScript.src);
 root.classList.add('has-menu');
 // Same words as the Home menu.
 const words={
  es:['Menú','Inicio','Explorar','Comer','Agenda','Álbum','Stories','Sound','Mi plan','Menú completo'],
  en:['Menu','Home','Explore','Food','Events','Album','Stories','Sound','My plan','Full menu'],
  it:['Menu','Home','Esplora','Mangiare','Agenda','Album','Stories','Sound','Il mio giro','Menu completo'],
  de:['Menü','Startseite','Orte','Essen','Agenda','Album','Stories','Sound','Mein Plan','Vollständiges Menü'],
  fr:['Menu','Accueil','Lieux','Restaurants','Agenda','Album','Stories','Sound','Parcours','Menu complet'],
  ru:['Меню','Главная','Места','Рестораны','Афиша','Альбом','Истории','Музыка','Маршрут','Полное меню']
 };
 const paths=['','explore/','comer/','agenda/','gallery/','stories/','listen/','tu-torremolinos/'];
 // Pages with their own published file for each language, also in the source folder.
 const files=['stories/','listen/'];
 function href(path,lang){
  const url=new URL(path,base);
  if(lang==='es')return url.href;
  if(files.includes(path)||document.querySelector('script[data-root]'))url.pathname+=lang+'.html';
  else url.searchParams.set('lang',lang);
  return url.href;
 }
 function buildMenu(){
  const bar=document.querySelector('header .bar');
  if(!bar){root.classList.remove('has-menu');return}
  const menu=document.createElement('details');
  menu.className='bar-menu';
  menu.innerHTML='<summary><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span></span></summary><nav></nav>';
  const label=menu.querySelector('span'),nav=menu.querySelector('nav');
  const links=paths.map(path=>{const a=document.createElement('a');if(path&&location.pathname.startsWith(new URL(path,base).pathname))a.setAttribute('aria-current','page');nav.append(a);return a});
  function translate(){
   const lang=words[root.lang]?root.lang:'es',w=words[lang];
   label.textContent=w[0];nav.setAttribute('aria-label',w[9]);
   links.forEach((a,i)=>{a.textContent=w[i+1];a.href=href(paths[i],lang)});
  }
  translate();
  new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
  document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.firstElementChild.focus()}});
  bar.append(menu);
 }
 // The article index opens on demand on phones and stays open beside the text on wider screens.
 function foldIndex(){
  const side=document.querySelector('.body-grid>.side'),title=side?.querySelector(':scope>strong');
  if(!title)return;
  const fold=document.createElement('details'),summary=document.createElement('summary'),wide=matchMedia('(min-width:761px)');
  fold.className='side-fold';summary.append(...title.childNodes);
  title.replaceWith(fold);fold.append(summary);
  while(fold.nextSibling)fold.append(fold.nextSibling);
  const fit=()=>{fold.open=wide.matches;summary.tabIndex=wide.matches?-1:0};
  fit();wide.addEventListener('change',fit);
  summary.addEventListener('click',e=>{if(wide.matches)e.preventDefault()});
  fold.addEventListener('click',e=>{if(!wide.matches&&e.target.closest('a[href^="#"]'))fold.open=false});
 }
 function start(){buildMenu();foldIndex()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
