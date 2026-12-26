// 이야기 배경마다 대표 장면 한 장씩 저장
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const pg=await br.newPage({viewport:{width:1366,height:657}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForTimeout(600);
const L=await pg.evaluate(()=>{const o=[],best={};for(const [k,v] of Object.entries(DATA.scenes)){if(!Array.isArray(v))continue;v.forEach((l,i)=>{if(!l.bg)return;let n=new Set(),j=i+1;for(;j<v.length&&!v[j].bg;j++)if(v[j].who&&v[j].who!=='narr')n.add(v[j].who);if(!best[l.bg]||best[l.bg][2]<n.size)best[l.bg]=[k,i,n.size]})}return best});
for(const [bg,[k,i]] of Object.entries(L)){await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForTimeout(400);
await pg.evaluate(([k,i])=>{const v=DATA.scenes[k];let j=i+1;while(j<v.length&&!v[j].bg)j++;__game.say(v.slice(i,j).map((l,q)=>l).concat())},[k,i]);
for(let q=0;q<3;q++){await pg.waitForTimeout(350);const c=await pg.evaluate(()=>!document.getElementById('card').classList.contains('hidden'));if(c)await pg.click('#card')}
await pg.waitForTimeout(3300);await pg.screenshot({path:`/tmp/s/bg_${bg}.png`})}
await br.close();console.log(Object.keys(L).join())})()
