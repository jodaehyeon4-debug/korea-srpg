// 창 모아 보기 + 글쇠 시험: node ui.js [W H]
const {open,sheet}=require('./h.js');(async()=>{const [W,H]=[+process.argv[2]||1366,+process.argv[3]||657];
const camp={cleared:['okpo','hansan','busan'],stars:{okpo:[3,3],hansan:[2,3]},rec:{okpo:{turn:6,lost:0,diff:'hard',p:92,r:'갑',hard:true},hansan:{turn:9,lost:1,diff:'normal',p:70,r:'을'}},medals:['first','safe','star'],cnt:{sink:42,ram:4},quizBonus:{okpo:true},treasures:['쌍룡검'],roster:{}};
const p=await open(null,W,H,{ls:{isunsin_campaign:JSON.stringify(camp)}}),f=[];const shot=async n=>{await p.waitForTimeout(500);f.push(`/tmp/s/u_${n}.png`);await p.screenshot({path:f[f.length-1]})};
await shot('title');await p.evaluate(()=>{__game.BK.settings()});await shot('s1');for(const t of ['view','play','keys','save']){await p.click(`[data-t=${t}]`);await shot('s'+t)}await p.keyboard.press('Escape');await p.waitForTimeout(100);
await p.evaluate(()=>{__game.BK.codex()});await shot('c1');for(const t of ['ships','words','strat','rule','song']){await p.click(`[data-t=${t}]`);await shot('c'+t)}await p.keyboard.press('Escape');
await p.evaluate(()=>{__game.BK.records()});await shot('r1');await p.click('[data-t=med]');await p.evaluate(()=>__game.BK.medalShow([__game.BK.MED[5]]));await p.waitForTimeout(600);await shot('r2');await p.keyboard.press('Escape');
console.log('modal닫힘',await p.evaluate(()=>document.getElementById('modal').classList.contains('hidden')));sheet(f,'/tmp/s/ui.jpg',3,1960);await p.br.close()})()
