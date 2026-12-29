import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve('qa-output/media'), gallery=resolve(root,'gallery');
mkdirSync(gallery,{recursive:true});
const host='http://127.0.0.1:4199/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4199'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const marks={},screens=[],errors=[];
let browser,ctx,start,playerVideo,tvVideo,tvStart;
const ms=()=>Math.round((Date.now()-start)/100)/10;
const mark=(name)=>{marks[name]=ms();console.log(name,marks[name])};
const capture=async(p,name)=>{await p.screenshot({path:resolve(gallery,name+'.jpg'),type:'jpeg',quality:90,timeout:60000});screens.push(name)};
const watch=p=>p.on('pageerror',e=>errors.push(String(e)));
const held=new Set();
async function command(p,next){for(const k of [...held])if(!next.includes(k)){await p.keyboard.up(k);held.delete(k)}for(const k of next)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}}
async function release(p){await command(p,[])}
const packet=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('sky3d:bus')||'null'));
try{
 await sleep(1200);
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 ctx=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:1,acceptDownloads:true,recordVideo:{dir:resolve(root,'raw'),size:{width:960,height:540}}});
 const p=await ctx.newPage();watch(p);playerVideo=p.video();start=Date.now();
 await p.goto(host);await p.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.frames)>5,undefined,{timeout:45000});
 mark('title');await capture(p,'01-title');await sleep(2200);
 await p.keyboard.press('F2');await p.locator('#duration').selectOption('45');await p.locator('#skill').selectOption('Easy');mark('staff');await capture(p,'02-operator');await sleep(1300);await p.locator('#operator button[value=close]').click();
 await p.locator('#solo').click();mark('solo');await p.waitForFunction(()=>document.querySelector('#app')?.dataset.screen==='game');
 let liveTv,goalSeen=false,overdriveSeen=false,soloShot=false,deadline=Date.now()+140000;
 while(Date.now()<deadline){
  const msg=await packet(p);const s=msg?.state;
  if(await p.locator('#app').getAttribute('data-screen')==='result')break;
  if(s?.mode==='solo'){
   if(!soloShot&&s.time<42){soloShot=true;await capture(p,'03-solo')}
   if(!goalSeen&&s.scores[0]+s.scores[1]>0){goalSeen=true;mark('goal');await capture(p,'04-goal')}
   if(!overdriveSeen&&s.modifier){overdriveSeen=true;mark('overdrive');await capture(p,'05-overdrive')}
   if(!liveTv&&s.time<37){
    liveTv=await ctx.newPage();watch(liveTv);tvVideo=liveTv.video();tvStart=Date.now();
    await liveTv.goto(host+'?tv=1');await liveTv.waitForFunction(()=>document.querySelector('#tv-status')?.textContent==='Live from player screen',undefined,{timeout:40000});
    marks.tvLive=Math.round((Date.now()-tvStart)/100)/10;await capture(liveTv,'06-live-tv');await p.bringToFront();
   }
   if(s.phase==='play'&&s.crafts?.[0]&&s.balls?.length){
    const c=s.crafts[0],b=s.balls[0],goalX=13;
    const dx=goalX-b.x,dz=-b.z,l=Math.max(1,Math.hypot(dx,dz));
    const ax=b.x-dx/l*1.7,az=b.z-dz/l*1.7,dist=Math.hypot(ax-c.x,az-c.z);
    const tx=dist<1.9?b.x:ax,tz=dist<1.9?b.z:az;
    const next=[];if(tx-c.x>.45)next.push('KeyD');if(tx-c.x<-.45)next.push('KeyA');if(tz-c.z>.45)next.push('KeyS');if(tz-c.z<-.45)next.push('KeyW');if(dist<2.4&&b.x>c.x)next.push('Space');await command(p,next);
   }else await release(p);
  }
  await sleep(220);
 }
 await release(p);await p.waitForFunction(()=>document.querySelector('#app')?.dataset.screen==='result',undefined,{timeout:30000});mark('result');await capture(p,'07-podium');
 // Real player actions: select initials and save the result; no score injection.
 const initials=p.locator('#letters select');await initials.nth(0).selectOption('A');await initials.nth(1).selectOption('D');await initials.nth(2).selectOption('E');
 await p.locator('#save').click();await p.waitForFunction(()=>document.querySelector('#save')?.textContent==='SCORE SAVED');
 const dl=p.waitForEvent('download');await p.locator('#photo').click();await (await dl).saveAs(resolve(gallery,'08-mvp.png'));
 if(liveTv){await liveTv.waitForFunction(()=>document.querySelector('#leader-rows')?.textContent?.includes('ADE'),undefined,{timeout:30000});marks.tvRank=Math.round((Date.now()-tvStart)/100)/10;await capture(liveTv,'09-ranked-tv');await p.bringToFront()}
 await sleep(1000);if(await p.locator('#menu-result').isVisible())await p.locator('#menu-result').click();await p.locator('#duel').click();mark('duel');await p.keyboard.down('ArrowUp');await p.keyboard.down('KeyD');await p.keyboard.down('Space');await sleep(1700);await p.keyboard.up('ArrowUp');await p.keyboard.up('Space');await p.keyboard.up('KeyD');await capture(p,'10-duel');await sleep(1800);
 await p.locator('#home').click();await p.keyboard.press('F2');mark('finalStaff');await capture(p,'11-booth-analytics');
 const exportPromise=p.waitForEvent('download');await p.locator('#export').click();await (await exportPromise).saveAs(resolve(root,'sessions.csv'));
 await sleep(1500);await p.locator('#operator button[value=close]').click();
 console.log('Demo finished, real match recorded; screenshots:',screens.join(', '));
 if(!overdriveSeen)throw Error('Overdrive was not captured');if(errors.length)throw Error(errors.join('\n'));
 await ctx.close();ctx=undefined;
 await playerVideo.saveAs(resolve(root,'player.webm'));if(tvVideo)await tvVideo.saveAs(resolve(root,'tv.webm'));
 writeFileSync(resolve(root,'timeline.json'),JSON.stringify({marks,screens,errors},null,2));
}finally{await ctx?.close();await browser?.close();server.kill()}
