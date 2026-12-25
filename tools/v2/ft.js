const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const pg=await br.newPage({viewport:{width:1366,height:657}});pg.on('pageerror',e=>console.log('ERR',e.message));
const go=async()=>{await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForTimeout(900)};
const st=()=>pg.evaluate(()=>{const h=i=>!document.getElementById(i).classList.contains('hidden');return{dlg:h('dialog'),md:h('modal'),card:h('card'),dep:h('deployBar'),bt:document.getElementById('battle').classList.contains('on'),ph:__game.B&&__game.B.phase,busy:__game.ui.busy}});
const adv=async(stopDep)=>{for(let i=0;i<500;i++){await pg.waitForTimeout(110);const s=await st();if(s.dep){if(stopDep)return;await pg.click('#dpGo');continue}if(s.card){await pg.click('#card');continue}if(s.md){await pg.click('#modalBtns button');continue}if(s.dlg){await pg.keyboard.press('Space');continue}if(s.bt&&s.ph==='player'&&!s.busy)return}console.log('STUCK')};
const ch=async t=>{await pg.click('#btnChapter');await pg.waitForTimeout(300);await pg.evaluate(t=>document.querySelector(`.node[data-ch=${t}]`).click(),t);await pg.click('#chGo')};
await go();await pg.mouse.click(5,5);await pg.waitForTimeout(500);console.log('music',JSON.stringify(await pg.evaluate(()=>{const m=SFX._music&&SFX._music();return m&&{cur:m.cur||m.name,keys:Object.keys(m),st:m.ctx&&m.ctx.state}})));
// 연습
await pg.click('#btnTutorial');await pg.waitForTimeout(2500);await pg.screenshot({path:'/tmp/s/ft_tut.png'});for(let i=0;i<6;i++){await pg.keyboard.press('Space');await pg.waitForTimeout(500)}await pg.screenshot({path:'/tmp/s/ft_tut2.png'});
// 무기 옮기기
await pg.evaluate(()=>localStorage.setItem('isunsin_campaign',JSON.stringify({cleared:['okpo','sacheon'],treasures:['쌍룡검'],roster:{yi_sunsin:{lv:15,exp:20,weapon:{name:'노획 조총',lv:2,exp:10},items:{}},jeong_un:{lv:13},yi_eokgi:{lv:13},gwon_jun:{lv:13}}})));
await go();await ch('hansan');await adv(true);await pg.click('#dpGear');await pg.waitForTimeout(300);await pg.screenshot({path:'/tmp/s/ft_gear.png'});
// 행주: 목책 무너짐 + 저장/이어하기
await go();await ch('haengju');await adv();
for(let t=0;t<9;t++){await pg.evaluate(()=>{__game.B.units.filter(u=>u.side==='player').forEach(u=>{u.hp=u.mhp;})});pg.evaluate(()=>__game.endTurn(true)).catch(()=>{});await pg.waitForTimeout(400);await adv();}
const info=()=>pg.evaluate(()=>JSON.stringify({t:__game.B.turn,tiles:__game.B.tiles,n:__game.B.units.filter(u=>u.alive).length}));
console.log(await info());await pg.screenshot({path:'/tmp/s/ft_hj.png'});
const au=await pg.evaluate(()=>{const s=localStorage.getItem('isunsin_auto');return s&&s.length});console.log('auto',au);
await go();await pg.screenshot({path:'/tmp/s/ft_title.png'});await pg.click('#btnLoad');await pg.waitForTimeout(400);await pg.screenshot({path:'/tmp/s/ft_load.png'});await pg.evaluate(()=>{const b=[...document.querySelectorAll('#modalBody button')].find(b=>!b.disabled);b&&b.click()});await pg.waitForTimeout(1500);await adv();console.log(await info());
await br.close()})();
