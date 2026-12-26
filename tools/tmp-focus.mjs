// Temporary (M44): does holding the picture still let Android see the window?
import { execFileSync } from 'node:child_process';
const PKG='io.github.at3gk.wanderingbard.debug', ACT=`${PKG}/io.github.at3gk.wanderingbard.MainActivity`;
const sh=(c)=>{try{return execFileSync('adb',['shell',c],{timeout:120000,maxBuffer:64e6}).toString().trim()}catch(e){return 'ERR '+e.message.slice(0,200)}};
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
async function page(expression){
  const pid=sh(`pidof ${PKG}`);execFileSync('adb',['forward','tcp:9333',`localabstract:webview_devtools_remote_${pid}`]);
  const t=(await (await fetch('http://127.0.0.1:9333/json')).json()).find(t=>t.type==='page');
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(new Error('ws'))});
  const got=new Promise(r=>ws.onmessage=e=>r(e.data));
  ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression,returnByValue:true}}));
  const v=await got;ws.close();return v.slice(0,200);
}
const look=()=>{const t=Date.now();const s=sh('rm -f /sdcard/s.xml; uiautomator dump /sdcard/s.xml 2>&1; cat /sdcard/s.xml 2>&1');return `${s.includes('Songbook')?'BOOK':s.includes('null root')||s.length<200?'null':'bare'}:${Date.now()-t}`};
execFileSync('adb',['install','-r',process.argv[2]]);
sh('settings put secure immersive_mode_confirmations confirmed');sh('cmd connectivity airplane-mode enable');sh('settings put global animator_duration_scale 0');
for(let round=1;round<=6;round++){
  const still=round%2===0;
  sh(`am force-stop ${PKG}`);sh(`am start -W -n ${ACT}`);await sleep(18000);
  if(still) console.log(await page('window.requestAnimationFrame=()=>0; bard.app.renderer.info.render.frame'));
  await sleep(1500);
  const seen=[];for(let i=0;i<7;i++)seen.push(look());
  console.log(`ARM ${still?'STILL  ':'DRAWING'} ${seen.join(' ')}`);
}
