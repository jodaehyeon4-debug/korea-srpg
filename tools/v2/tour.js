// 둘러보기: 제목 → 옥포 첫 이야기 → 군의 → 전투 → 메뉴들 화면 저장
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [W,H,ch,out]=[+(process.argv[2]||1366),+(process.argv[3]||657),process.argv[4]||'제1장',process.argv[5]||'a'];
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:W,height:H}});pg.on('pageerror',e=>console.log('ERR',e.message));
let n=0;const shot=async t=>{await pg.screenshot({path:`/tmp/s/${out}_${String(n++).padStart(2,'0')}_${t}.png`})};
await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForTimeout(1200);await shot('title');
await pg.click('#btnChapter');await pg.waitForTimeout(300);await shot('chapters');await pg.evaluate(ch=>{const c=DATA.chapters.find(c=>c.title.includes(ch));document.querySelector(`.node[data-ch=${c.id}]`).click()},ch);await pg.waitForTimeout(300);await shot("chapsel");await pg.click("#chGo");
let sc=0,last='';
for(let i=0;i<900;i++){await pg.waitForTimeout(150);
 const s=await pg.evaluate(()=>({dlg:!document.getElementById('dialog').classList.contains('hidden'),md:!document.getElementById('modal').classList.contains('hidden'),card:!document.getElementById('card').classList.contains('hidden'),dep:!document.getElementById('deployBar').classList.contains('hidden'),ph:__game.B&&__game.B.phase,busy:__game.ui.busy,bt:document.getElementById('battle').classList.contains('on')}));
 if(s.card){await pg.waitForTimeout(700);if(sc<6)await shot('card');sc++;await pg.click('#card');continue}
 if(s.dep){await pg.waitForTimeout(500);await shot('deploy');await pg.click('#dpPick');await pg.waitForTimeout(300);await shot('pick');await pg.click('#modalBtns button');await pg.waitForTimeout(300);await pg.click('#dpGo');continue}
 if(s.md){await pg.waitForTimeout(200);await shot('modal');await pg.click('#modalBtns button');continue}
 if(s.dlg){if(i%9==0){await pg.waitForTimeout(1300);await shot(s.bt?'bdlg':'dlg')}await pg.keyboard.press('Space');continue}
 if(s.bt&&s.ph==='player'&&!s.busy)break}
await pg.waitForTimeout(400);await shot('battle');
// 유닛 고르기
const click=async(x,y)=>{const r=await pg.evaluate(([x,y])=>{const c=document.querySelector('#cv'),b=c.getBoundingClientRect(),B=__game.B;return[b.left+(x+.5)*b.width/B.map.w,b.top+(y+.5)*b.height/B.map.h]},[x,y]);await pg.mouse.move(...r);await pg.mouse.click(...r)};
const u=await pg.evaluate(()=>{const u=__game.B.units.find(u=>u.id==='yi_sunsin')||__game.B.units.find(u=>u.side==='player');return{x:u.x,y:u.y}});
await click(u.x,u.y);await pg.waitForTimeout(400);await shot('select');await click(u.x,u.y);await pg.waitForTimeout(400);await shot('cmd');
for(let q=0;q<3;q++)await pg.keyboard.press('Escape');const T=await pg.evaluate(()=>{for(const u of __game.B.units.filter(u=>u.side==='player')){const p=ENGINE.planAI(__game.B,u,2);if(p.target)return{u:[u.x,u.y],t:[p.target.x,p.target.y]}}return null});if(T){await click(...T.u);await pg.waitForTimeout(300);await shot('reach');await click(...T.t);await pg.waitForTimeout(900);await shot('forecast');await click(...T.t);await pg.waitForTimeout(300);await shot('fire1');await pg.waitForTimeout(350);await shot('fire2')}
await br.close()})();
