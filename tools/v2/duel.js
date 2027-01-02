// 전투 장면 찍기: node duel.js 장 공격병과 상대병과 out [W H]
const {open,sheet}=require('./h.js');(async()=>{const [ch,A,T,out,W,H]=process.argv.slice(2);const p=await open(ch,+W||1366,+H||657);
const P=await p.evaluate(([A,T])=>{const B=__game.B,a=B.units.find(u=>u.alive&&u.side!=='enemy'&&(u.family===A||u.id===A))||B.units.find(u=>u.alive&&u.side==='player'),t=B.units.find(u=>u.alive&&u.side==='enemy'&&(u.family===T||u.id===T));return[a.uid,t&&t.uid]},[A,T]);console.log(P);
p.evaluate(([A,T])=>{window.__dz=__game.testDuel(A,T)},P);const f=[];for(let i=0;i<14;i++){const n=`/tmp/s/${out}_${i}.png`;await p.screenshot({path:n});f.push(n);await p.waitForTimeout(60)}sheet(f.slice(1,13),`/tmp/s/${out}.jpg`,3,2000);await p.br.close()})()
