// Temporary: which window has the focus when uiautomator sees none (M44).
import { execFileSync } from 'node:child_process';
const PKG='io.github.at3gk.wanderingbard.debug', ACT=`${PKG}/io.github.at3gk.wanderingbard.MainActivity`;
const sh=(c)=>{try{return execFileSync('adb',['shell',c],{timeout:120000,maxBuffer:64e6}).toString().trim()}catch(e){return 'ERR '+e.message.slice(0,200)}};
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const focus=()=>sh("dumpsys window | grep -E 'mCurrentFocus|mFocusedApp|mFocusedWindow'; dumpsys input | grep -iE -A4 'FocusedWindows|FocusRequests|FocusedDisplayId' | head -20");
const look=()=>{const t=Date.now();const s=sh('rm -f /sdcard/s.xml; uiautomator dump /sdcard/s.xml 2>&1; cat /sdcard/s.xml 2>&1');return {ms:Date.now()-t,book:s.includes('Songbook'),nul:s.includes('null root'),len:s.length,pkg:[...new Set([...s.matchAll(/package="([^"]+)"/g)].map(m=>m[1]))].join()}};
execFileSync('adb',['install','-r',process.argv[2]]);
sh('settings put secure immersive_mode_confirmations confirmed');sh('cmd connectivity airplane-mode enable');
sh(`am start -W -n ${ACT}`);await sleep(20000);
for(let round=1;round<=10;round++){
  const anim=round%2;
  sh(`settings put global animator_duration_scale ${anim}`);
  sh('input keyevent 4');await sleep(4000);
  sh(`am force-stop ${PKG}`);
  sh(`am start -W -n ${ACT}`);await sleep(15000);
  sh('settings put global animator_duration_scale 0');await sleep(500);
  let ok=false;const seen=[];
  for(let i=0;i<8&&!ok;i++){const l=look();seen.push(l);ok=l.book;await sleep(500)}
  console.log(`ROUND ${round} ${ok?'ok':'BAD'} ${JSON.stringify(seen)}`);
  if(!ok){
    console.log('FOCUS',focus());
    console.log('A11Y',sh('dumpsys accessibility | head -c 5000'));
    console.log('LOG',sh("logcat -d -v time | grep -iE 'accessib|uiautom|ANR|not responding|focus' | tail -40"));
    console.log('TOP',sh('top -b -n1 -m8 | tail -9'));
    await sleep(20000);console.log('later',JSON.stringify(look()));
    sh('input tap 540 1100');await sleep(1000);console.log('after a tap',JSON.stringify(look()),JSON.stringify(look()));
  }
}
