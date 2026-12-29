import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync,mkdirSync } from 'node:fs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4178'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const origin='http://127.0.0.1:4178/';
const shot=async(p,name)=>{if(process.env.QA_SCREENSHOTS!=='0')await p.screenshot({path:'qa-output/'+name+'.png',timeout:60000})};
const exe=process.env.CHROME_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
let browser;
try{
 await pause(1500);browser=await chromium.launch({headless:true,executablePath:exe,args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader',...(process.env.QA_SOFTWARE==='1'?['--use-gl=angle','--use-angle=swiftshader']:[])]});
 const ctx=await browser.newContext({viewport:{width:Number(process.env.QA_WIDTH||1280),height:Number(process.env.QA_HEIGHT||720)},acceptDownloads:true});const page=await ctx.newPage();const errors=[];
 const watch=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})};watch(page);
 await page.goto(origin);await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.frames)>6,undefined,{timeout:30000});
 mkdirSync('qa-output',{recursive:true});await shot(page,'title');const draws=await page.locator('canvas').getAttribute('data-draw-calls');if(!draws||Number(draws)>180)throw Error('Draw-call budget exceeded: '+draws);console.log('Title: real WebGL frames rendered, draw calls='+draws);
 await page.locator('#solo').click();await page.waitForFunction(()=>document.querySelector('#app')?.dataset.screen==='game');await page.keyboard.down('KeyD');await page.keyboard.down('Space');await pause(750);await page.keyboard.up('Space');await page.keyboard.up('KeyD');
 await shot(page,'game');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:30000});
 const tv=await ctx.newPage();watch(tv);await tv.goto(origin+'?tv=1');
 const live=()=>['Live from player screen','Match complete'].includes(document.querySelector('#tv-status')?.textContent??'');
 await tv.waitForFunction(()=>document.querySelector('#tv-status')?.textContent==='Live from player screen',undefined,{timeout:40000});
 console.log('Solo and same-origin TV sync pass');await shot(tv,'tv');
 await ctx.setOffline(true);
 await tv.reload({waitUntil:'domcontentloaded'});
 try{
   await tv.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.frames)>2,undefined,{timeout:50000});
   await tv.waitForFunction(live,undefined,{timeout:50000});
 }catch(e){
   console.log('Offline reload diagnostic:',await tv.title(),await tv.locator('body').innerText().catch(()=>''),errors);throw e;
 }
 console.log('Offline spectator reload: WebGL and live scoreboard pass');
 await ctx.setOffline(false);
 await tv.close();await page.locator('#home').click();await page.keyboard.press('F2');await page.locator('#duration').selectOption('45');await page.locator('#skill').selectOption('Easy');await page.locator('#operator button[value=close]').click();await page.locator('#duel').click();await page.keyboard.down('KeyD');await page.keyboard.down('ArrowLeft');await pause(650);await page.keyboard.up('ArrowLeft');await page.keyboard.up('KeyD');await shot(page,'duel');console.log('Duel controls and F2 settings pass');
 if(process.env.FULL_MATCH==='1'){await page.waitForFunction(()=>document.querySelector('#app')?.dataset.screen==='result',undefined,{timeout:180000});await shot(page,'result');await page.locator('#save').click();await page.waitForFunction(()=>document.querySelector('#save')?.textContent==='SCORE SAVED');const dl=page.waitForEvent('download');await page.locator('#photo').click();await (await dl).saveAs('qa-output/mvp.png');console.log('Full match, podium, saved score, PNG pass')}
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS: zero console/page errors');
}finally{await browser?.close();server.kill()}
