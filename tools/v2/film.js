// 공격 연출을 80ms 간격으로 찍기: node film.js 장 out
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const [ch,out]=[process.argv[2],process.argv[3]];const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:1366,height:657}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForTimeout(800);await pg.click('#btnChapter');await pg.waitForTimeout(300);await pg.click(`.node[data-ch=${ch}] i`);await pg.click('#chGo');
for(let i=0;i<500;i++){await pg.waitForTimeout(80);const s=await pg.evaluate(()=>{const h=i=>!document.getElementById(i).classList.contains('hidden');return{d:h('dialog'),m:h('modal'),c:h('card'),p:h('deployBar'),bt:document.getElementById('battle').classList.contains('on'),ph:__game.B&&__game.B.phase,busy:__game.ui.busy}});if(s.p)await pg.click('#dpGo');else if(s.c)await pg.click('#card');else if(s.m)await pg.click('#modalBtns button');else if(s.d)await pg.keyboard.press('Space');else if(s.bt&&s.ph==='player'&&!s.busy)break}
const P=await pg.evaluate(()=>{const B=__game.B,us=B.units.filter(u=>u.side==='player'&&u.alive),e=B.units.find(u=>u.side==='enemy'&&u.alive);
 const u=us.find(u=>u.range[1]>2)||us[0];e.hp=e.mhp*.6;const free=(x,y)=>x>=0&&y>=0&&x<B.map.w&&y<B.map.h&&!B.units.some(q=>q.alive&&q.x===x&&q.y===y);
 for(const [dx,dy] of [[2,0],[0,2],[1,1],[-1,1],[2,1]]){if(free(u.x+dx,u.y+dy)&&ENGINE.moveCost(B,e,u.x+dx,u.y+dy)<99){e.x=u.x+dx;e.y=u.y+dy;break}}return[[u.x,u.y],[e.x,e.y]]});
const pos=([x,y])=>pg.evaluate(([x,y])=>{const c=document.querySelector('#cv'),b=c.getBoundingClientRect(),B=__game.B;return[b.left+(x+.5)*b.width/B.map.w,b.top+(y+.5)*b.height/B.map.h]},[x,y]);
const click=async p=>{const r=await pos(p);await pg.mouse.move(...r);await pg.mouse.click(...r);await pg.waitForTimeout(350)};
await click(P[0]);await click(P[1]);await pg.waitForTimeout(300);const r=await pos(P[1]);const clip={x:Math.max(0,r[0]-280),y:Math.max(0,r[1]-190),width:560,height:380};
await pg.mouse.click(...r);for(let i=0;i<34;i++){await pg.screenshot({path:`/tmp/s/${out}_${String(i).padStart(2,'0')}.png`,clip});}
await br.close()})();
