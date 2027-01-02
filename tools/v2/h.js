// 공용 도우미: open(장,[W,H],opt) → 전투까지 진행
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
exports.open=async(ch,W=1366,H=657,o={})=>{const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const pg=await br.newPage({viewport:{width:W,height:H},deviceScaleFactor:o.dpr||1});pg.errs=[];pg.on('pageerror',e=>{pg.errs.push(e.message);console.log('ERR',e.message,(e.stack||'').split('\n')[1])});pg.on('response',r=>r.status()>=400&&console.log('404',r.url()));
await pg.goto('http://127.0.0.1:8765/index.html');if(o.ls)await pg.evaluate(l=>{for(const k in l)localStorage.setItem(k,l[k])},o.ls);if(o.ls)await pg.reload();await pg.waitForTimeout(700);
pg.st=()=>pg.evaluate(()=>{const h=i=>!document.getElementById(i).classList.contains('hidden');return{d:h('dialog'),m:h('modal'),c:h('card'),p:h('deployBar'),bt:document.getElementById('battle').classList.contains('on'),ph:__game.B&&__game.B.phase,busy:__game.ui.busy,mode:__game.ui.mode}});
pg.pos=(x,y)=>pg.evaluate(([x,y])=>{const c=document.querySelector('#cv'),b=c.getBoundingClientRect(),B=__game.B;return[b.left+(x+.5)*b.width/B.map.w,b.top+(y+.5)*b.height/B.map.h]},[x,y]);
pg.cell=async(x,y,t=350)=>{const r=await pg.pos(x,y);await pg.mouse.move(...r);await pg.mouse.click(...r);await pg.waitForTimeout(t)};
pg.idle=async(stop)=>{for(let i=0;i<900;i++){await pg.waitForTimeout(60);const s=await pg.st();if(s.p){if(stop==='deploy')return;await pg.click('#dpGo')}else if(s.c)await pg.click('#card').catch(()=>{});else if(s.m){if(await pg.$('#modal.result:not(.hidden)'))return;await pg.click('#modalBtns button',{timeout:600}).catch(()=>{})}else if(s.d)await pg.keyboard.press('Space');else if(s.bt&&s.ph==='player'&&!s.busy)return}};
if(ch){await pg.click('#btnChapter');await pg.waitForTimeout(300);await pg.click(`.node[data-ch=${ch}] i`);await pg.click('#chGo');await pg.idle(o.stop)}
pg.br=br;return pg};
exports.sheet=(files,out,cols=2,w=1900)=>require('child_process').execFileSync('python3',['-c',`
import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);b=[Image.open(f).convert('RGB') for f in sys.argv[4:]];W,H=b[0].size;r=-(-len(b)//c);S=Image.new('RGB',(W*c,H*r))
for i,f in enumerate(b):S.paste(f,(W*(i%c),H*(i//c)))
S=S.resize((w,int(w*S.height/S.width)),1) if S.width>w else S;S.save(o,quality=90)`,out,cols,w,...files]);
