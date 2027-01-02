// 화면을 눌러 진짜로 이길 때까지 해 보는 봇: node play.js 장[,장] [속도 normal|skip]
const {open}=require('./h.js');const sp=process.argv[3]||'skip';
Promise.all(process.argv[2].split(',').map(async ch=>{const p=await open(ch,1366,657,{ls:{isunsin_settings:JSON.stringify({speed:sp,confirmEnd:false})}});p.on('console',m=>m.type()==='error'&&console.log(ch,m.text()));let acts=0,t0=Date.now(),last='';
for(let g=0;g<400;g++){await p.idle();const s=await p.evaluate(()=>{const B=__game.B;return B?{t:B.turn,o:__game.E.outcome(B)}:null});if(!s||Date.now()-t0>530000)break;
if(await p.$('#modal.result:not(.hidden)'))break;
const a=await p.evaluate(()=>{const {B,E}=__game;const u=B.units.find(x=>x.alive&&x.side==='player'&&!x.acted&&!x.dummy);if(!u)return null;const q=E.planAI(B,u,2);return{u:[u.x,u.y],id:u.id,c:[q.cell.x,q.cell.y],t:q.target&&[q.target.x,q.target.y]}});
if(!a){await p.evaluate(()=>{__game.endTurn(true)}).catch(()=>{});await p.waitForTimeout(300);continue}
await p.cell(...a.u,60);await p.cell(...a.c,80);for(let i=0;i<60&&(await p.st()).mode!=='command';i++)await p.waitForTimeout(40);
if((await p.st()).mode!=='command'){console.log(ch,'명령 안 뜸',JSON.stringify(a),JSON.stringify(await p.st()));await p.keyboard.press('Escape');await p.waitForTimeout(100);await p.evaluate(()=>{const {B}=__game;const u=B.units.find(x=>x.alive&&x.side==='player'&&!x.acted);u.acted=true});continue}
const hit=await p.evaluate(t=>{const b=[...document.querySelectorAll('#cmdMenu button')];const k=b.find(x=>x.textContent===(t?'공격':'대기'));if(k&&!k.disabled){k.click();return true}b.find(x=>x.textContent==='대기').click();return false},!!a.t);
if(hit&&a.t){await p.waitForTimeout(50);await p.cell(...a.t,120)}acts++;
if(await p.$('#modal.result:not(.hidden)'))break}
console.log(ch,'행동',acts,await p.evaluate(()=>[(__game.B||{}).turn,document.getElementById('modal').className,(document.querySelector('.rs-word')||{}).textContent,(document.querySelector('.rs-seal')||{}).textContent,localStorage.isunsin_campaign&&JSON.stringify(JSON.parse(localStorage.isunsin_campaign).rec),localStorage.isunsin_campaign&&JSON.stringify(JSON.parse(localStorage.isunsin_campaign).cnt)].join(' | ')),Math.round((Date.now()-t0)/1000)+'s','오류',p.errs.length);await p.screenshot({path:`/tmp/s/play_${ch}.png`});await p.br.close()})).then(()=>console.log('끝'));
