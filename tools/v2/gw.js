const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:1366,height:657}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://127.0.0.1:8765/index.html');await pg.evaluate(()=>localStorage.setItem('isunsin_campaign',JSON.stringify({cleared:['okpo','sacheon'],treasures:['쌍룡검'],roster:{yi_sunsin:{lv:15,exp:20,weapon:{name:'지자총통',lv:2,exp:10},items:{}},jeong_un:{lv:13},yi_eokgi:{lv:13},gwon_jun:{lv:13}}})));
await pg.reload();await pg.waitForTimeout(800);await pg.click('#btnChapter');await pg.waitForTimeout(300);await pg.click('.node[data-ch=hansan] i');await pg.click('#chGo');
for(let i=0;i<500;i++){await pg.waitForTimeout(110);const s=await pg.evaluate(()=>{const h=i=>!document.getElementById(i).classList.contains('hidden');return{d:h('dialog'),m:h('modal'),c:h('card'),p:h('deployBar')}});if(s.p)break;if(s.c)await pg.click('#card');else if(s.m)await pg.click('#modalBtns button');else if(s.d)await pg.keyboard.press('Space')}
const W=()=>pg.evaluate(()=>__game.B.units.filter(u=>u.side==='player').map(u=>u.name+':'+u.weapon.name+u.weapon.lv+'/'+u.atk).join(' '));console.log(await W());
await pg.click('#dpGear');await pg.waitForTimeout(200);await pg.click('#modalBody button[data-g]:has-text("정운")');await pg.waitForTimeout(200);console.log(await W());await pg.screenshot({path:'/tmp/s/gw.png'});await br.close()})();
