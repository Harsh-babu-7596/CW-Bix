import { chromium } from '@playwright/test'; import AxeBuilder from '@axe-core/playwright';
import { bookOnline } from './tests/helpers.js';
const out='C:/Users/harsh/AppData/Local/Temp/claude/s/180691732295/scratchpad/'; const b=await chromium.launch({channel:'chrome'});
const lum=`(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)}`;
const pages={ep:'/epson-service-center',hp:'/hp-service-center',bk:'/book-appointment',tr:'/track-service',nf:'/nope'};
const sizes={d:[1440,900],l:[1280,800],m:[390,844],x:[320,640],t:[820,1180],u:[1920,1080]};
const run=async(size,theme,lang)=>{
 const [w,h]=sizes[size];const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<600,baseURL:'http://localhost:5173',reducedMotion:'reduce'});
 await c.addInitScript(([t,l])=>{localStorage.setItem('cw_theme',t);localStorage.setItem('cw_lang',l)},[theme,lang]);
 for(const [k,path] of Object.entries(pages)){const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
  await p.goto(path);await p.locator('h1').waitFor();await p.waitForTimeout(700);const n=`r-${k}-${size}-${theme}-${lang}`;
  await p.screenshot({path:out+n+'.png',fullPage:['ep','hp'].includes(k)});
  const ax=(await new AxeBuilder({page:p}).analyze()).violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target+' '+(n.any[0]?.message||'')).join('|'));
  const side=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  await p.evaluate(()=>{scrollTo(0,0)});
  const res=[];const sel='.under-header :is(h1,p,.btn-line-dark), .site-header :is(.logo,.site-header__link,.site-header__call)';
  const els=await p.locator(sel).all();
  for(const l of els){if(!await l.isVisible())continue;const box=await l.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect();return{x:q.x,y:q.y,width:q.width,height:q.height}});
   if(box.width<2||box.y+box.height>h)continue;const s=await p.addStyleTag({content:'.skin *{color:transparent!important;border-color:transparent!important;text-decoration-color:transparent!important} .whatsapp,.skin svg{visibility:hidden}'});
   const png=await p.screenshot({clip:box});await s.evaluate(e=>e.remove());
   const L=await p.evaluate(async([d,f])=>{const lum=eval(f);const im=new Image();im.src='data:image/png;base64,'+d;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const a=x.getImageData(0,0,c.width,c.height).data,v=[];for(let i=0;i<a.length;i+=16)v.push(lum(a[i],a[i+1],a[i+2]));v.sort((a,b)=>a-b);return v[Math.floor(v.length*.95)]},[png.toString('base64'),lum]);
   res.push([+(1.05/(L+.05)).toFixed(1),(await l.evaluate(e=>e.className||e.tagName)).slice(0,24)]);}
  res.sort((a,b)=>a[0]-b[0]);console.log(n,'side',side,'worst',JSON.stringify(res.slice(0,2)),ax.length?ax:'',err.length?err:'');await p.close();}
 await c.close();};
const walk=async()=>{const c=await b.newContext({viewport:{width:1280,height:900},baseURL:'http://localhost:5173'});const p=await c.newPage();
 p.on('framenavigated',()=>{});const t=setInterval(()=>{},1e9);
 const shots=new Set();const obs=setInterval(async()=>{try{const h=await p.locator('.booking__step-title').innerText({timeout:200});if(!shots.has(h)){shots.add(h);const i=shots.size;await p.waitForTimeout(250);await p.screenshot({path:out+`w-${i}.png`,fullPage:true})}}catch{}},150);
 try{const r=await bookOnline(p);clearInterval(obs);await p.screenshot({path:out+'w-done.png',fullPage:true});const ax=(await new AxeBuilder({page:p}).analyze()).violations.map(v=>v.id);
 await p.emulateMedia({media:'print'});await p.screenshot({path:out+'w-print.png'});await p.emulateMedia({media:'screen'});
 await p.locator('a[href="/track-service"].btn').click();await p.locator('.track-form__submit').click();await p.waitForTimeout(900);await p.screenshot({path:out+'w-track.png',fullPage:true});
 console.log('booking ok',!!r.reference,'steps',shots.size,ax,'track',await p.locator('.track-result').count());}catch(e){clearInterval(obs);console.log('walk',e.message.slice(0,400))}clearInterval(t);await c.close();};
await Promise.all([run('d','light','en'),run('m','light','en'),run('d','dark','en'),run('x','light','hi'),run('l','light','hi'),run('t','dark','hi'),run('u','light','en'),walk()]);await b.close();
