// 이야기 장면 그림 모아 보기: node ev.js [이름들] 
const {open,sheet}=require('./h.js');(async()=>{const p=await open(null,1366,657);const L=process.argv.slice(2).length?process.argv.slice(2):Object.keys(await p.evaluate(()=>AIR.SC));const f=[];
await p.evaluate(()=>__game.show('scene'));for(const n of L){await p.evaluate(n=>__game.bg(n),n);await p.waitForTimeout(1900);f.push(`/tmp/s/ev_${n}.png`);await p.screenshot({path:f[f.length-1]})}sheet(f,'/tmp/s/evs.jpg',L.length>4?4:2,1960);await p.br.close()})()
