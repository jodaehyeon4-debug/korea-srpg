// 아홉 장: 이야기 → 전투 2턴 → 강제 승리 → 결과 → 뒷이야기까지 오류 확인
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});const er=[];
await Promise.all([['okpo','sacheon','hansan'],['angolpo','busanpo','haengju'],['chilcheon','myeongnyang','noryang']].map(async g=>{const cx=await br.newContext({viewport:{width:1366,height:657}});const pg=await cx.newPage();
for(const ch of g){pg.removeAllListeners();pg.on('pageerror',e=>er.push(ch+': '+e.message));pg.on('response',r=>r.status()>=400&&er.push(ch+' '+r.url()));
const st=()=>pg.evaluate(()=>{const h=i=>!document.getElementById(i).classList.contains('hidden');return{d:h('dialog'),m:h('modal'),mc:document.getElementById('modal').className,c:h('card'),p:h('deployBar'),t:document.getElementById('title').classList.contains('on'),bt:document.getElementById('battle').classList.contains('on'),ph:__game.B&&__game.B.phase,busy:__game.ui.busy}});
await pg.goto('http://127.0.0.1:8765/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('isunsin_settings',JSON.stringify({speed:'skip'}))});await pg.reload();await pg.waitForTimeout(500);await pg.click('#btnChapter');await pg.waitForTimeout(300);
const id=await pg.evaluate(c=>{const n=[...document.querySelectorAll('.node')].find(n=>n.dataset.ch.startsWith(c.slice(0,5)));if(!n)return 0;n.click();return n.dataset.ch},ch);if(!id){er.push('no node '+ch);continue}await pg.click('#chGo');
let turns=0,won=0,res='';for(let i=0;i<1500;i++){await pg.waitForTimeout(50);const s=await st();if(s.t)break;if(s.p){await pg.click('#dpGo');continue}if(s.c){await pg.click('#card').catch(()=>{});continue}
if(s.m){if(/result|ending/.test(s.mc)){res=s.mc;if(!/ending/.test(s.mc)&&ch!=='noryang'){break}}const q=await pg.$('.quiz-a');if(q&&!(await pg.$('#modalBtns button')))await q.click().catch(()=>{});else await pg.click('#modalBtns button',{timeout:800}).catch(()=>{});continue}
if(s.d){await pg.keyboard.press('Space');continue}
if(s.bt&&s.ph==='player'&&!s.busy){if(turns<2){turns++;pg.evaluate(()=>{__game.endTurn(true)}).catch(()=>{});await pg.waitForTimeout(500)}else if(!won){won=1;await pg.evaluate(()=>{const B=__game.B;for(const u of B.units)if(u.side==='enemy'){u.alive=false;u.hp=0}if(B.map.hold_turns)B.turn=B.map.hold_turns+1;if(B.map.escape){const x=B.units.find(u=>u.id===B.map.escape.need);if(x){x.escaped=true;x.alive=false}}__game.checkOutcome()})}else if(i%40==0)await pg.evaluate(()=>{__game.endTurn(true)}).catch(()=>{})}}
console.log(id,'턴',turns,'결과',res||'없음')}}));
console.log('ERRORS',JSON.stringify(er));await br.close()})()
