const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:1366,height:657}});pg.on('pageerror',e=>console.log('ERR',e.message));
const st=()=>pg.evaluate(()=>{const h=i=>!document.getElementById(i).classList.contains('hidden');return{d:h('dialog'),m:h('modal'),mc:document.getElementById('modal').className,c:h('card'),p:h('deployBar'),t:document.getElementById('title').classList.contains('on'),bt:document.getElementById('battle').classList.contains('on'),ph:__game.B&&__game.B.phase,busy:__game.ui.busy}});
for(const [ch,win] of [['okpo',0],['okpo',1],['noryang',1]]){
await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForTimeout(700);await pg.click('#btnChapter');await pg.waitForTimeout(300);await pg.click(`.node[data-ch=${ch}] i`);await pg.click('#chGo');
for(let i=0;i<600;i++){await pg.waitForTimeout(80);const s=await st();if(s.p)await pg.click('#dpGo');else if(s.c)await pg.click('#card');else if(s.m)await pg.click('#modalBtns button');else if(s.d)await pg.keyboard.press('Space');else if(s.bt&&s.ph==='player'&&!s.busy)break}
await pg.evaluate(w=>{const B=__game.B;for(const u of B.units)if(u.side===(w?'enemy':'player')){u.alive=false;u.hp=0}__game.checkOutcome()},win);
let n=0,last='';for(let i=0;i<500;i++){await pg.waitForTimeout(100);const s=await st();if(s.t)break;if(s.c){await pg.click('#card');continue}if(s.m){const h=await pg.evaluate(()=>document.getElementById('modalBody').innerText.slice(0,30));if(/result|ending/.test(s.mc)){await pg.waitForTimeout(1100);await pg.screenshot({path:`/tmp/s/res_${ch}${win}_${n++}.png`});if(!win||(ch==='okpo'))break}
 const q=await pg.$('.quiz-a');if(q&&!(await pg.$('#modalBtns button'))){await q.click();await pg.waitForTimeout(80)}await pg.click('#modalBtns button').catch(()=>{});continue}if(s.d)await pg.keyboard.press('Space')}}
await br.close()})();
