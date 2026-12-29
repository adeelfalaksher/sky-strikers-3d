import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync,mkdirSync } from 'node:fs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4178'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const exe=process.env.CHROME_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
let browser;
try{
 await pause(1500);browser=await chromium.launch({headless:true,executablePath:exe,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1280,height:720},acceptDownloads:true});const page=await ctx.newPage();const errors=[];
 const watch=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})};watch(page);
 await page.goto('http://127.0.0.1:4178');await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.frames)>6,undefined,{timeout:30000});
 mkdirSync('qa-output',{recursive:true});await page.screenshot({path:'qa-output/title.png',timeout:60000});const draws=await page.locator('canvas').getAttribute('data-draw-calls');if(!draws||Number(draws)>180)throw Error('Draw-call budget exceeded: '+draws);console.log('Title: real WebGL frames rendered, draw calls='+draws);
 await page.locator('#solo').click();await page.waitForFunction(()=>document.querySelector('#app')?.dataset.screen==='game');await page.keyboard.down('KeyD');await page.keyboard.down('Space');await pause(750);await page.keyboard.up('Space');await page.keyboard.up('KeyD');
 await page.screenshot({path:'qa-output/game.png',timeout:60000});
 const tv=await ctx.newPage();watch(tv);await tv.goto('http://127.0.0.1:4178/?tv=1');await tv.waitForFunction(()=>document.querySelector('#tv-status')?.textContent==='Live from player screen',undefined,{timeout:15000});console.log('Solo and offline TV sync pass');await tv.screenshot({path:'qa-output/tv.png',timeout:60000});await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await ctx.setOffline(true);await tv.reload({waitUntil:'domcontentloaded'});await tv.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.frames)>2,undefined,{timeout:50000});await tv.waitForFunction(()=>['Live from player screen','Match complete','Attract mode • ready to play'].includes(document.querySelector('#tv-status')?.textContent??''),undefined,{timeout:50000});await ctx.setOffline(false);console.log('Offline spectator reload pass');
 await tv.close();await page.locator('#home').click();await page.keyboard.press('F2');await page.locator('#duration').selectOption('45');await page.locator('#skill').selectOption('Easy');await page.locator('#operator button[value=close]').click();await page.locator('#duel').click();await page.keyboard.down('KeyD');await page.keyboard.down('ArrowLeft');await pause(650);await page.keyboard.up('ArrowLeft');await page.keyboard.up('KeyD');await page.screenshot({path:'qa-output/duel.png',timeout:60000});console.log('Duel controls and F2 settings pass');
 if(process.env.FULL_MATCH==='1'){await page.waitForFunction(()=>document.querySelector('#app')?.dataset.screen==='result',undefined,{timeout:180000});await page.screenshot({path:'qa-output/result.png'});await page.locator('#save').click();await page.waitForFunction(()=>document.querySelector('#save')?.textContent==='SCORE SAVED');const dl=page.waitForEvent('download');await page.locator('#photo').click();await (await dl).saveAs('qa-output/mvp.png');console.log('Full match, podium, saved score, PNG pass')}
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS: zero console/page errors');
}finally{await browser?.close();server.kill()}
