import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const base='http://127.0.0.1:8765';
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
async function waitForServer(){
  for(let i=0;i<50;i++){
    try{const response=await fetch(base+'/');if(response.ok)return;}catch{}
    await sleep(200);
  }
  throw new Error('Local HTTP server did not start');
}
async function titleAudit(page){
  await page.waitForTimeout(100);
  return page.locator('h1,h2,h3,h4,h5,h6').evaluateAll(nodes=>
    nodes.filter(node=>/[.．]\s*$/.test(node.textContent.trim()))
         .map(node=>node.textContent.trim())
  );
}
try{
  await waitForServer();
  browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
  mkdirSync('artifacts/screenshots',{recursive:true});
  // iPhone-focused hotfix regression: widths 320, 375 and 414 CSS pixels.
  // Browser emulation, not a claim of testing a physical iPhone.
  for(const width of [320,375,414]){
    const ctx=await browser.newContext({viewport:{width,height:812},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'it-IT',reducedMotion:'reduce'});
    await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'/?lang=it',{waitUntil:'domcontentloaded'});
    const menu=p.locator('.tm-mobile-menu'),trigger=menu.locator('summary'),panel=menu.locator('nav');
    await trigger.waitFor({state:'visible'});
    assert.equal(await panel.isVisible(),false,'closed menu visible '+width);
    assert.equal(await panel.locator('a').count(),9);
    await trigger.tap();
    await panel.waitFor({state:'visible'});
    const header=await p.evaluate(()=>{
      const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}};
      return {viewport:innerWidth,logo:r('.topbar .brand-logo-link'),lang:r('.topbar .langwrap'),trigger:r('.tm-mobile-menu-trigger'),panel:r('.tm-mobile-panel')};
    });
    assert.ok(header.trigger.height>=44&&header.trigger.width>=44,'tap target '+width);
    assert.ok(header.logo.right<=header.lang.left+1&&header.lang.right<=header.trigger.left+1,'header overlaps '+JSON.stringify(header));
    assert.ok(header.panel.left>=-1&&header.panel.right<=header.viewport+1,'menu clipped '+JSON.stringify(header));
    assert.ok(await panel.getByText('Mangiare',{exact:true}).isVisible());
    await p.screenshot({path:'artifacts/screenshots/iphone-menu-'+width+'.png',animations:'disabled'});
    await p.keyboard.press('Escape');assert.equal(await menu.getAttribute('open'),null);
    await trigger.tap();await panel.locator('a[href^="tu-torremolinos/"]').tap();await p.waitForURL('**/tu-torremolinos/**');await p.goBack();await trigger.waitFor({state:'visible'});
    assert.equal(await menu.getAttribute('open'),null);
    assert.equal(await p.locator('.editorial-bridge,.community').count(),0,'redundant banners remain');
    const layout=await p.locator('#useful').evaluate(e=>({width:e.clientWidth,scroll:e.scrollWidth,cards:e.querySelectorAll('.infocard').length}));
    assert.equal(layout.cards,3);assert.ok(layout.scroll<=layout.width+1,'essential cards overflow');
    await p.locator('#useful').screenshot({path:'artifacts/screenshots/iphone-essentials-'+width+'.png',animations:'disabled'});
    if(width===375){
      for(const lang of ['es','en','it','de','fr','ru']){
        await p.locator('#lang').selectOption(lang);
        await p.waitForFunction(l=>document.documentElement.lang===l,lang);
        assert.ok((await trigger.innerText()).trim().length>0,'missing menu label '+lang);
        assert.ok((await panel.getAttribute('aria-label')).length>4);
      }
    }
    assert.deepEqual(errors,[],'mobile JS errors '+width);
    console.log('PASS iPhone hotfix '+width+' '+JSON.stringify(layout));
    await ctx.close();
  }
  const sizes=[360,390,768,1024,1440];
  for(const width of sizes){
    const context=await browser.newContext({viewport:{width,height:860},deviceScaleFactor:1,locale:'it-IT',reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const response=await page.goto(base+'/?lang=it',{waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response.status(),200);
    await page.locator('#cards .place').first().waitFor({timeout:15000});
    if(width===390){
      await page.waitForTimeout(120);
      assert.equal((await page.locator('#clean-access .approved-feature-caption strong').first().innerText()).trim(),'Mangiare','IT Home still displays Spanish navigation');
      assert.equal((await page.locator('.hero-tagline').innerText()).trim(),'Mare, sapori, eventi e storie sulla Costa del Sol','IT hero still displays fallback copy');
      assert.equal((await page.locator('#stories .magazine-card.primary h3').innerText()).trim(),'Torremolinos, molto più che sole e spiaggia','IT editorial heading still Spanish');
      assert.equal(await page.locator('#stories .cover :is(.cover-label,.photoattribution)').count(),0,'photographic overlays were not moved into editorial text');
      assert.equal(await page.locator('#cards .place-art .chip').count(),0,'category label remains over a photograph');
    }
    const doc=await page.evaluate(()=>({
      viewport:window.innerWidth,
      page:document.documentElement.scrollWidth,
      hero:getComputedStyle(document.querySelector('.hero-photo'),'::before').backgroundImage,
      title:document.querySelector('#hero-title').textContent,
      lang:document.documentElement.lang
    }));
    assert.ok(doc.page<=doc.viewport+3,'horizontal overflow '+width+': doc='+doc.page);
    assert.ok(doc.hero.includes('hero-apple-2026'),'hero image missing at '+width);
    const heroSurface=await page.evaluate(()=>{
      const el=document.querySelector('main > .hero'),heading=el?.querySelector('.hero-heading');
      const nav=[...document.querySelectorAll('.topbar .navlinks a')];
      return {
        background:el?getComputedStyle(el).backgroundColor:null,
        headingBg:heading?getComputedStyle(heading).backgroundColor:null,
        height:el?.getBoundingClientRect().height||0,
        navVisible:nav.filter(x=>getComputedStyle(x).display!=='none').length
      };
    });
    assert.equal(heroSurface.background,'rgb(255, 255, 255)','legacy green hero remains at '+width);
    assert.equal(heroSurface.headingBg,'rgb(255, 255, 255)','hero heading still has a tinted panel at '+width);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)','Home ground must be white at '+width);
    const light=await page.evaluate(()=>({hidden:document.querySelector('#today').hidden,time:document.querySelector('#today .today-time')?.textContent,link:document.querySelector('#today .today-link')?.getAttribute('href')}));
    assert.equal(light.hidden,false,'daylight section missing at '+width);
    assert.match(light.time,/^\d{2}:\d{2}$/);assert.ok(light.link);
    assert.ok(heroSurface.height<1250,'opening grew beyond its composition at '+width+': '+heroSurface.height);
    if(width===1440)assert.equal(heroSurface.navVisible,5,'desktop primary navigation lost two destinations');
    const cleanScenes=await page.evaluate(()=>({
      nogalera:getComputedStyle(document.querySelector('.nogalera-feature-copy')).backgroundColor,
      prideRemoved:!document.querySelector('#pride'),heritageLinks:document.querySelectorAll('.review-nogalera-stories a').length
    }));
    assert.equal(cleanScenes.nogalera,'rgb(9, 107, 203)','La Nogalera is the one field of colour at '+width);
    assert.ok(cleanScenes.prideRemoved,'redundant Open to all remains at '+width);
    assert.equal(cleanScenes.heritageLinks,2,'missing LGBTQ+ history links at '+width);
    const editorialPolish=await page.evaluate(()=>{
      const badge=document.querySelector('#galleryTeaserProvenance');
      const sound=document.querySelector('#sound .music-shell');
      return {
        galleryBannerRemoved:!document.querySelector('.gallery-feature')&&!badge,
        galleryCount:document.querySelectorAll('#photodiary figure').length,
        soundHeight:sound?.getBoundingClientRect().height||0
      };
    });
    assert.ok(editorialPolish.galleryBannerRemoved,'redundant AI Gallery banner remains at '+width);
    assert.equal(editorialPolish.galleryCount,3,'documentary Gallery must contain three photos at '+width);
    assert.ok(editorialPolish.soundHeight<(width<=760?760:600),'Sound did not become compact at '+width+' ('+Math.round(editorialPolish.soundHeight)+'px)');
    if(width>=1024){
      const photoFill=await page.evaluate(()=>{
        const root=document.querySelector('#sound .music-shell')?.getBoundingClientRect();
        const photo=document.querySelector('#sound .music-art')?.getBoundingClientRect();
        return {panel:root?.height||0,photo:photo?.height||0};
      });
      assert.ok(Math.abs(photoFill.panel-photoFill.photo)<=3,
        'Sound photo leaves an empty stripe below the media at '+width+': '+JSON.stringify(photoFill));
    }

    assert.equal(doc.lang,'it');
    const whiteCraft=await page.evaluate(()=>{
      const footer=document.querySelector('footer.footer');
      const musicTitle=document.querySelector('.music-body h2');
      const nogaleraTitle=document.querySelector('.nogalera-feature-copy h2');
      return {
        footer:footer?getComputedStyle(footer).backgroundColor:null,
        music:musicTitle?getComputedStyle(musicTitle).color:null,
        nogalera:nogaleraTitle?getComputedStyle(nogaleraTitle).color:null,
        photos:document.querySelectorAll('#cards .place-photo').length,
        sheets:[...document.styleSheets].filter(sheet=>sheet.href).map(sheet=>new URL(sheet.href).pathname)
      };
    });
    assert.equal(whiteCraft.footer,'rgb(244, 248, 252)','Home footer tint at '+width);

    const footerPro = await page.evaluate(() => {
      const footer=document.querySelector('#site-footer');
      const nav=footer?.querySelector('.footer-pro-columns');
      const logo=footer?.querySelector('.footer-pro-brandlink img');
      return {
        exists:!!footer,
        surface:footer?getComputedStyle(footer).backgroundColor:null,
        border:footer?getComputedStyle(footer).borderTopColor:null,
        cols:footer?.querySelectorAll('.footer-pro-column').length||0,
        buttons:footer?.querySelectorAll('a[href]').length||0,
        grid:nav?getComputedStyle(nav).gridTemplateColumns:null,
        logoReady:logo?.complete&&logo.naturalWidth>0,
        disclaimer:footer?.querySelector('.footer-pro-disclaimer')?.textContent.trim(),
        legalStatus:footer?.querySelector('.footer-pro-legal-status')?.textContent.trim(),
        scroll:document.documentElement.scrollWidth
      };
    });
    assert.equal(footerPro.exists,true,'professional footer missing at '+width);
    assert.equal(footerPro.surface,'rgb(244, 248, 252)','Home footer tint at '+width);
    assert.equal(footerPro.cols,3,'footer must have three grouped link columns at '+width);
    assert.ok(footerPro.buttons>=17,'footer navigation links missing at '+width);
    assert.ok(footerPro.logoReady,'footer brand mark not loaded at '+width);
    assert.ok(footerPro.legalStatus.length>20,'draft legal status disclosure is absent at '+width);
    assert.ok(footerPro.scroll<=width+3,'footer causes horizontal overflow at '+width);
    if(width===390){
      assert.equal((await page.locator('#site-footer [data-footer="food"]').innerText()).trim(),'Mangiare','Italian footer language incorrect');
      await page.locator('#lang').selectOption('en');
      assert.equal((await page.locator('#site-footer [data-footer="project"]').innerText()).trim(),'Project & sources','English footer language incorrect');
      await page.locator('#lang').selectOption('es');
      assert.equal((await page.locator('#site-footer [data-footer="feedback"]').innerText()).trim(),'Enviar una sugerencia','Spanish footer language incorrect');
      await page.locator('#lang').selectOption('it');
      assert.equal((await page.locator('#site-footer [data-footer="explore"]').innerText()).trim(),'Esplora','Italian footer not restored');
    }
    if([390,768,1440].includes(width)){
      await page.locator('#site-footer').screenshot({
        path:'artifacts/screenshots/footer-'+width+'.png',
        animations:'disabled'
      });
    }

    assert.equal(whiteCraft.music,'rgb(16, 36, 75)','Sound title must be ink at '+width);
    assert.equal(whiteCraft.nogalera,'rgb(255, 255, 255)','Nogalera title must be white on blue at '+width);
    assert.equal(whiteCraft.photos,6,'Home must show six featured places at '+width);

    const premium=await page.evaluate(()=>{
      function css(sel){const e=document.querySelector(sel);return e?getComputedStyle(e):null;}
      function touch(sel){const e=document.querySelector(sel);if(!e)return null;const b=e.getBoundingClientRect();return {w:b.width,h:b.height};}
      function seam(root,a,b){
        const host=document.querySelector(root),x=document.querySelector(a),y=document.querySelector(b);
        if(!host||!x||!y)return null;
        const h=host.getBoundingClientRect(),p=x.getBoundingClientRect(),q=y.getBoundingClientRect();
        return {outer:h.width,one:p.width,two:q.width,gap:Math.abs(q.left-p.right)};
      }
      const bridge=css('#useful .infocard:first-child'),bridgeText=css('#useful .infocard:first-child h3'),
        agenda=css('.agenda-home'),music=css('.music-shell'),gallery=css('.gallery-feature');
      return {
        bridgeBg:bridge?.backgroundColor,bridgeText:bridgeText?.color,
        agendaBg:agenda?.backgroundColor,musicBg:music?.backgroundColor,
        galleryImg:touch('#photodiary figure img'),musicCover:touch('.music-album-art:not([hidden])')||touch('.music-album-fallback:not([hidden])'),
        agendaCards:document.querySelectorAll('#homeAgendaEvents .review-agenda-card').length,agendaNoPhoto:!document.querySelector('#agenda-home img'),agendaStatus:document.querySelector('#homeAgendaEvents')?.getAttribute('aria-busy'),
        ctaRadius:css('#loadMap')?.borderTopLeftRadius,
        galleryBg:gallery?.backgroundColor
      };
    });
    assert.equal(premium.bridgeBg,'rgb(255, 255, 255)','airport card retained neutral tone at '+width);
    assert.equal(premium.bridgeText,'rgb(16, 36, 75)','editorial bridge text must be legible at '+width);
    assert.equal(premium.agendaBg,'rgba(0, 0, 0, 0)','agenda sits on the white ground at '+width);
    assert.equal(premium.musicBg,'rgb(244, 248, 252)','Sound tint at '+width);
    assert.ok(premium.galleryImg?.h>=100,'gallery image collapsed at '+width);
    assert.ok(premium.agendaNoPhoto,'agenda must not contain photos at '+width);
    assert.ok(premium.agendaCards<=3,'agenda card limit '+width);
    assert.ok(premium.musicCover?.h>=100,'music artwork collapsed at '+width);
    assert.ok(parseFloat(premium.ctaRadius)>=20,'action lost pill shape at '+width);

    assert.deepEqual(whiteCraft.sheets,['/home-2027.css'],'Home must load exactly one stylesheet at '+width);

    // V7: test actual layout relationships instead of just color tokens.
    const v7=await page.evaluate(()=>{
      const q=sel=>document.querySelector(sel);
      const box=sel=>q(sel)?.getBoundingClientRect();
      const gap=(a,b)=>{
        const p=box(a),n=box(b);
        return p&&n?Math.round(n.top-p.bottom):null;
      };
      const sourceCards=q('#cards'),figs=[...document.querySelectorAll('#photodiary .photo-diary-grid figure img')];
      const featured=q('#stories .magazine-card.primary'),small=q('#stories .magazine-card:not(.primary)');
      const action=q('#loadMap'),aCss=action&&getComputedStyle(action);
      const rail=q('.v7-rail-controls');
      return {
        spaceDiscover:gap('#discover','#explore'),
        spaceExplore:gap('#explore','.nogalera-feature'),
        spaceSound:gap('#stories','#sound'),
        spaceStories:gap('#photodiary','#stories'),
        spaceAgenda:gap('#clean-access','#agenda-home'),
        photoLead:figs[0]?.getBoundingClientRect().height||0,
        photoDetail:figs[1]?.getBoundingClientRect().height||0,
        sourceWidth:sourceCards?.scrollWidth||0,
        viewerWidth:sourceCards?.clientWidth||0,
        featureWidth:featured?.getBoundingClientRect().width||0,
        storyWidth:small?.getBoundingClientRect().width||0,
        actions:document.querySelectorAll('main .v7-action-arrow[aria-hidden="true"]').length,
        reading:!!q('.v7-reading-track .v7-reading-bar'),
        rail:rail?getComputedStyle(rail).display:null,
        ctaRadius:aCss?.borderTopLeftRadius||null
      };
    });

    const daylight=await page.evaluate(()=>{
      const color=sel=>getComputedStyle(document.querySelector(sel)).backgroundColor;
      return {
        discover:color('#discover'),explore:color('#explore'),
        stories:color('#stories'),photos:color('#photodiary'),useful:color('#useful'),
        christmas:!!document.querySelector('#stories .l8-season-promo'),storyCount:document.querySelectorAll('#stories .magazine-card').length,removedExtras:!document.querySelector('#stories .magazine-extra,.directory-teaser')
      };
    });
    assert.equal(daylight.discover,'rgba(0, 0, 0, 0)','discover must sit on the white ground');
    assert.equal(daylight.explore,'rgba(0, 0, 0, 0)','explore must sit on the white ground');
    assert.equal(daylight.stories,'rgba(0, 0, 0, 0)','stories must sit on the white ground');
    assert.equal(daylight.photos,'rgba(0, 0, 0, 0)','photos must sit on the white ground');
    assert.equal(daylight.useful,'rgba(0, 0, 0, 0)','useful must sit on the white ground');
    assert.ok(daylight.christmas,'Christmas editorial feature missing at '+width);
    assert.equal(daylight.storyCount,3,'Stories article count '+width);
    assert.ok(daylight.removedExtras,'redundant seasonal/dining content '+width);

    for(const [key,value] of Object.entries({
      explore:v7.spaceExplore,sound:v7.spaceSound,
      stories:v7.spaceStories,agenda:v7.spaceAgenda
    })){
      assert.ok(value>=(key==='sound'?18:50),'chapters visually stuck together at '+width+' '+key+' '+value+'px');
    }
    if(width>760)assert.ok(v7.photoLead>v7.photoDetail*1.5,'the gallery needs one dominant picture at '+width);
    assert.ok(v7.actions>=5,'coordinated arrows missing at '+width);
    assert.ok(v7.reading,'scroll progress indicator absent at '+width);
    assert.ok(parseFloat(v7.ctaRadius)>20,'oval CTA lost at '+width);
    if(width<=760){
      assert.ok(v7.sourceWidth>v7.viewerWidth+80,'native places rail missing at '+width);
      assert.equal(v7.rail,'flex','thumb rail controls hidden at '+width);
    }else if(width>=1200){
      assert.ok(v7.featureWidth>v7.storyWidth*1.3,'editorial story spotlight not larger at '+width);
    }

    assert.deepEqual(await titleAudit(page),[],'headings ending with periods at '+width);
    assert.deepEqual(errors,[],'runtime errors on '+width);
    const ctas=await page.evaluate(()=>{
      function props(selector){
        const el=document.querySelector(selector),css=el&&getComputedStyle(el);
        return css?{text:css.color,bg:css.backgroundColor}:null;
      }
      return {gallery:props('#photodiary .gallery-promo-link a'),feedback:props('#site-footer .footer-pro-action'),credit:props('.music-body .approved-sound-credit')};
    });
    assert.deepEqual(ctas.gallery,{text:'rgb(255, 255, 255)',bg:'rgb(9, 107, 203)'},'gallery contrast '+width);
    assert.deepEqual(ctas.feedback,{text:'rgb(255, 255, 255)',bg:'rgb(9, 107, 203)'},'feedback CTA contrast '+width);
    assert.equal(ctas.credit?.text,'rgb(70, 85, 122)','Sound credit must be outside photo and legible at '+width);
    if(width===390||width===1440){
      // Full-page screenshots do not automatically reveal lazy images. Simulate
      // a real visitor scrolling through the whole catalog, then validate.
      for(let i=0;i<6;i++){
        const img=page.locator('#cards .place-photo').nth(i);
        await img.scrollIntoViewIfNeeded();
        await img.evaluate(node=>new Promise((resolve,reject)=>{
          const deadline=Date.now()+7500;
          function check(){
            if(node.complete&&node.naturalWidth>0){resolve();return;}
            if(Date.now()>deadline){reject(new Error('Place photo did not load: '+node.src));return;}
            setTimeout(check,75);
          }
          check();
        }));
      }
      await page.locator('.music-art').scrollIntoViewIfNeeded();
      await page.waitForTimeout(450);
      const mediaOk=await page.evaluate(()=>{
        const img=document.querySelector('.music-album-art'),fallback=document.querySelector('.music-album-fallback');
        return (img?.naturalWidth>0&&!img.hidden) || (fallback&&!fallback.hidden);
      });
      assert.ok(mediaOk,'music cover and offline poster both missing at '+width);
      const approvedSound=await page.locator('#sound .music-album-art').evaluate(async img=>{await img.decode();const response=await fetch(img.currentSrc);const bitmap=await createImageBitmap(await response.blob());const result={src:img.currentSrc,width:bitmap.width,height:bitmap.height,complete:img.complete};bitmap.close();return result;});
      assert.ok(approvedSound.src.includes('sound-headphones-'),'old Sound image at '+width);
      assert.ok(approvedSound.complete&&approvedSound.width>=800&&approvedSound.height>=533,
        'approved Sound image did not load at '+width+': '+JSON.stringify(approvedSound));
      await page.locator('#cards').evaluate(el=>el.scrollLeft=0);
      await page.evaluate(()=>window.scrollTo(0,0));
      assert.equal(await page.locator('#cards .place-photo').count(),6,'broken featured place photo');
    }
    await page.screenshot({path:'artifacts/screenshots/home-'+width+'.png',fullPage:true,animations:'disabled'});
    if(width===390){
      const next=page.locator('.v7-rail-next'),prev=page.locator('.v7-rail-prev');
      await next.click();
      const offset=await page.locator('#cards').evaluate(el=>el.scrollLeft);
      assert.ok(offset>0,'Next place arrow does not move the rail');
      await prev.click();
      await page.locator('#cards').evaluate(el=>el.scrollLeft=0);
      await page.locator('.hero-cta-secondary').click();
      await page.waitForURL('**/tu-torremolinos/**');
      await page.locator('[data-mood="taste"]').click();
      assert.ok((await page.locator('#route').innerText()).includes('La Carihuela'),'mood route did not change');
      const steps=await page.locator('#route li').count();
      assert.ok(steps>=2,'planner rendered no stops');
      await page.locator('#route li .route-control').last().click();
      assert.equal(await page.locator('#route li').count(),steps-1,'cannot remove a stop');
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('torremolinos.plan')));
      await page.reload();assert.equal(await page.locator('#route li').count(),saved.length);
      await page.locator('.bar-menu summary').click();await page.locator('.bar-menu a').first().click();await page.waitForURL('**/?lang=*');
      await page.locator('[data-shortcut="lgbt"]').click();
      assert.equal(await page.locator('#cards .place').count(),2,'LGBTQ+ photo filter failed');
      await page.locator('[data-shortcut="practical"]').click();
      assert.equal(await page.locator('#cards .place[data-place-id="c1"]').count(),1);
      assert.equal(await page.locator('#cards .place[data-place-id="c1"] img').count(),0,'C1 must not display people');
      await page.locator('[data-filter="all"]').click();
      assert.equal(await page.locator('#cards .place').count(),6);
      await page.locator('#search').fill('Pasaje');
      assert.ok(await page.locator('#cards .place').count()>=1,'search failed');
      await page.locator('#search').fill('');
      await page.locator('#lang').selectOption('en');
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.deepEqual(await titleAudit(page),[],'English headings ending with periods');
      await page.locator('#lang').selectOption('es');
      assert.deepEqual(await titleAudit(page),[],'Spanish headings ending with periods');
    }
    await context.close();
    console.log('PASS responsive home '+width+'px');
  }
  const pages=['agenda/','comer/','gallery/','listen/','stories/','explore/la-nogalera/','legal/','legal/ai-transparency.html','legal/contact.html','stories/torremolinos-mucho-mas-que-sol-y-playa.html'];
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage();
  for(const path of pages){
    const response=await page.goto(base+'/'+path,{waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response.status(),200,'broken route '+path);
    await page.waitForTimeout(140);
    assert.deepEqual(await titleAudit(page),[],'title punctuation on '+path);
    const style=await page.evaluate(()=>[...document.styleSheets].some(sheet=>sheet.href?.includes('inner-2027.css')));
    assert.ok(style,'inner stylesheet not loaded on '+path);
    const color=await page.evaluate(()=>getComputedStyle(document.querySelector('footer')).backgroundColor);
    assert.equal(color,'rgb(244, 248, 252)','light footer missing on '+path);

    const layout=await page.evaluate(()=>({
      viewport:window.innerWidth,
      full:document.documentElement.scrollWidth,
      sheets:document.styleSheets.length
    }));
    assert.ok(layout.full<=layout.viewport+3,'horizontal overflow on '+path+': '+layout.full+' > '+layout.viewport);
    assert.equal(layout.sheets,1,'more than one stylesheet on '+path);

    if(path==='comer/'||path==='agenda/'){
      const hero=await page.evaluate(()=>{
        const outer=document.querySelector('body.torre-comer .hero-body,body.torre-agenda .hero.wrap');
        const copy=outer?.querySelector('.hero-copy'),photo=outer?.querySelector('.hero-photo');
        if(!copy||!photo||!outer)return null;
        const a=copy.getBoundingClientRect(),b=photo.getBoundingClientRect(),h=outer.getBoundingClientRect();
        const mobile=window.innerWidth<=760;
        const gap=mobile?Math.min(Math.abs(a.top-b.bottom),Math.abs(b.top-a.bottom)):
          Math.min(Math.abs(a.left-b.right),Math.abs(b.left-a.right));
        return {gap,height:b.height,width:b.width,frame:h.width,mobile};
      });
      assert.ok(hero,'page hero not found '+path);
      assert.ok(hero.gap<9,'photo and editorial copy detached on '+path+' ('+hero.gap+'px)');
      assert.ok(hero.height>=245,'photo hero collapses on '+path);
    }
    if(path==='gallery/'){
      const photo=page.locator('#galleryGrid .gallery-card:not([hidden]) .image-button').first();
      await photo.waitFor({timeout:15000});
      const shape=await photo.evaluate(el=>{
        const b=el.getBoundingClientRect(),style=getComputedStyle(el);
        return {radius:parseFloat(style.borderTopLeftRadius),ratio:b.width/Math.max(1,b.height)};
      });
      assert.ok(shape.radius>=16 && shape.radius<=65,'gallery images became oval controls: '+JSON.stringify(shape));
      assert.ok(shape.ratio>=1.3,'gallery photograph not a landscape frame: '+JSON.stringify(shape));

      const broken=await page.locator('#galleryGrid img').evaluateAll(async images=>{
        await Promise.all(images.map(async image=>{try{await image.decode()}catch{}}));
        return images.filter(image=>image.naturalWidth===0).map(image=>image.src);
      });
      assert.deepEqual(broken,[],'broken Gallery source images');

    }

    if(['comer/','agenda/','gallery/'].includes(path)){
      await page.screenshot({
        path:'artifacts/screenshots/inner-'+path.replaceAll('/','-')+'390.png',
        fullPage:true,animations:'disabled'
      });
    }

    console.log('PASS route '+path);
  }

  // Sound: verify actual localized editorial content, not merely the HTTP response.
  for(const lang of ['es','en','it','de','fr','ru']){
    const errors=[];const sound=await context.newPage();sound.on('pageerror',e=>errors.push(e.message));
    const path='listen/'+(lang==='es'?'':lang+'.html');
    assert.equal((await sound.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await sound.locator('html').getAttribute('lang'),lang);
    assert.equal(await sound.locator('#articleText p').count(),4);
    assert.equal(await sound.locator('#lang').inputValue(),lang);
    assert.deepEqual(errors,[],'Sound JavaScript error '+lang);
    assert.ok(await sound.locator('audio[controls]').count());
    assert.equal(await sound.locator('link[rel=alternate][hreflang]').count(),7);
    await sound.close();
  }
  await page.goto(base+'/listen/?lang=it',{waitUntil:'domcontentloaded'});
  await page.waitForURL('**/listen/it.html');
  await page.locator('#lang').selectOption('fr');
  await page.waitForURL('**/listen/fr.html');
  console.log('PASS Sound six localized static pages and language switch');
  for(const lang of ['es','en','it','de','fr','ru']){
    const errors=[];const story=await context.newPage();story.on('pageerror',e=>errors.push(e.message));
    const path='stories/'+(lang==='es'?'':lang+'.html');
    assert.equal((await story.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await story.locator('html').getAttribute('lang'),lang);
    assert.equal(await story.locator('.index-list .story-card').count(),6);
    assert.equal(await story.locator('#lang').inputValue(),lang);
    assert.equal(await story.locator('link[rel=alternate][hreflang]').count(),7);
    assert.deepEqual(errors,[],'Stories JS '+lang);
    assert.ok(await story.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Stories overflow '+lang);
    await story.close();
  }
  await page.goto(base+'/stories/?lang=it',{waitUntil:'domcontentloaded'});await page.waitForURL('**/stories/it.html');
  await page.locator('#lang').selectOption('fr');await page.waitForURL('**/stories/fr.html');
  console.log('PASS Stories six localized indices and language switch');
  for(const lang of ['es','en','it','de','fr','ru']){
    const path='stories/torremolinos-mucho-mas-que-sol-y-playa'+(lang==='es'?'':'-'+lang)+'.html';
    assert.equal((await page.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('.prose h2[id^="section-"]').count(),5);
    assert.equal(await page.locator('.article-languages a').count(),6);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Dossier overflow '+lang);
  }
  console.log('PASS first full dossier in six languages');
  for(const lang of ['es','en','it','de','fr','ru']){
    const path='stories/la-nogalera-donde-la-noche-tiene-historia'+(lang==='es'?'':'-'+lang)+'.html';
    assert.equal((await page.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('.prose h2[id^="section-"]').count(),5);
    assert.equal(await page.locator('.article-languages a').count(),6);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'La Nogalera overflow '+lang);
  }
  console.log('PASS La Nogalera in six languages');
  for(const lang of ['es','en','it','de','fr','ru']){
    const path='stories/pasaje-begona-memoria-de-libertad'+(lang==='es'?'':'-'+lang)+'.html';
    assert.equal((await page.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('.prose h2[id^="section-"]').count(),5);
    assert.equal(await page.locator('.article-languages a').count(),6);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Pasaje Begoña overflow '+lang);
  }
  console.log('PASS Pasaje Begoña in six languages');
  for(const lang of ['es','en','it','de','fr','ru']){
    const path='stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle'+(lang==='es'?'':'-'+lang)+'.html';
    assert.equal((await page.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('.prose h2[id^="section-"]').count(),6);
    assert.equal(await page.locator('.article-languages a').count(),6);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'San Miguel overflow '+lang);
  }
  console.log('PASS San Miguel in six languages');
  for(const lang of ['es','en','it','de','fr','ru']){
    const path='stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027'+(lang==='es'?'':'-'+lang)+'.html';
    assert.equal((await page.goto(base+'/'+path,{waitUntil:'domcontentloaded'})).status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('.season-event').count(),15);
    assert.equal(await page.locator('main.page > .masthead').count(),1);
    assert.equal(await page.locator('main.page > figure > .hero-photo').count(),1);
    assert.equal(await page.locator('.body-grid > .prose').count(),1);
    assert.equal(await page.locator('.body-grid > .side').count(),1);
    assert.equal(await page.locator('.season-event').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(244, 248, 252)','seasonal rows share the agenda tint');
    assert.equal(await page.locator('.article-languages a').count(),6);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Seasonal dossier overflow '+lang);
  }
  console.log('PASS updated seasonal dossier in six languages');
  const seasonal='stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027.html';
  const holidayResponse=await page.goto(base+'/'+seasonal,{waitUntil:'domcontentloaded',timeout:30000});
  assert.equal(holidayResponse.status(),200,'seasonal article is unavailable');
  assert.deepEqual(await titleAudit(page),[],'seasonal headings with terminal periods');
  assert.equal(await page.locator('html').getAttribute('lang'),'es');
  assert.ok(await page.locator('.season-event').count()>=14,'insufficient researched seasonal entries');
  assert.ok(await page.getByText('Navidad a dos ritmos',{exact:true}).count()>0,'Christmas hero missing');
  const holidayBox=await page.evaluate(()=>({viewport:innerWidth,content:document.documentElement.scrollWidth}));
  assert.ok(holidayBox.content<=holidayBox.viewport+3,'seasonal article mobile overflow');
  await page.screenshot({path:'artifacts/screenshots/navidad-390.png',fullPage:true,animations:'disabled'});

  await context.close();

  const desktop=await browser.newContext({
    viewport:{width:1440,height:900},
    deviceScaleFactor:1,reducedMotion:'reduce',locale:'it-IT'
  });
  const desktopPage=await desktop.newPage();
  for(const path of ['comer/','agenda/','gallery/']){
    const response=await desktopPage.goto(base+'/'+path,{waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response.status(),200,'desktop route unavailable '+path);
    await desktopPage.waitForTimeout(140);
    const result=await desktopPage.evaluate(()=>({width:window.innerWidth,scroll:document.documentElement.scrollWidth}));
    assert.ok(result.scroll<=result.width+3,'desktop overflow on '+path);
    await desktopPage.screenshot({
      path:'artifacts/screenshots/inner-'+path.replaceAll('/','-')+'1440.png',
      fullPage:true,animations:'disabled'
    });
  }

  const holidayDesktop=await desktopPage.goto(base+'/'+seasonal,{waitUntil:'domcontentloaded',timeout:30000});
  assert.equal(holidayDesktop.status(),200,'seasonal desktop article unavailable');
  const box=await desktopPage.evaluate(()=>({viewport:innerWidth,content:document.documentElement.scrollWidth}));
  assert.ok(box.content<=box.viewport+3,'seasonal desktop horizontal overflow');
  await desktopPage.screenshot({path:'artifacts/screenshots/navidad-1440.png',fullPage:true,animations:'disabled'});

  await desktop.close();
  console.log('PASS all UI smoke tests');
}finally{
  if(browser)await browser.close();
  server.kill('SIGTERM');
}
