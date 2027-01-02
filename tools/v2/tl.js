// 이야기와 전투를 차례로 찍어 보기: node tl.js 장 간격(ms) 장수 [ls]
const {open,sheet}=require('./h.js');(async()=>{const [,,ch,n0]=process.argv;const N=+n0||12;const p=await open(null,1366,657);const f=[];
await p.click('#btnChapter');await p.waitForTimeout(300);await p.click(`.node[data-ch=${ch}] i`);await p.click('#chGo');
for(let i=0;i<N;i++){await p.waitForTimeout(1700);for(let k=0;k<1;k++){const s=await p.st();if(s.c){await p.waitForTimeout(500)}}f.push(`/tmp/s/tl${i}.png`);await p.screenshot({path:f[i]});const s=await p.st();for(let k=0;k<5;k++){const s=await p.st();if(s.c)await p.click('#card').catch(()=>{});else if(s.m)break;else if(s.d)await p.keyboard.press('Space');await p.waitForTimeout(60)}const s2=await p.st();if(s2.m)await p.click('#modalBtns button').catch(()=>{});if(s2.p)break;if(s2.bt&&!s2.d)break}
sheet(f,'/tmp/s/tl.jpg',3,1960);await p.br.close()})()
