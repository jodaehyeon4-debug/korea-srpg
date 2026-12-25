/* 이순신전 — 제1장 옥포 · 제2장 사천 (2026-12-14 추가)
   첫 출전(옥포)과 거북선의 첫 싸움(사천). 사건은 사료대로, 대사·속마음은 각색. */
(function (G) {
  const D = G.DATA;

  D.officers.todo.note = '일본 수군 장수. 1592년 옥포에서 조선 수군에게 처음 크게 졌고, 1597년 칠천량에서는 조선 수군을 기습했다.';
  D.officers.jp_sacheon = { name: '사천 선창 대장', cls: 'jp_big', lv: 12, role: 'boss', boss: true, st: [78, 56, 74, 60, 64], portrait: 'p_ashigaru', note: '✦게임 각색: 사천 선창의 일본 배들을 이끈 장수. 실제 이름은 전하지 않는다.' };
  D.officers.jp_sacheon.sp = 'samurai'; D.officers.jp_sacheon.tag = '대장';
  D.officers.jp_looter = { name: '뭍에 오른 왜병', cls: 'jp_gun', lv: 9, role: 'grunt', st: [64, 36, 60, 56, 52], portrait: 'p_ashigaru', note: '옥포 마을에 올라와 있던 일본 병사들. 조선 수군을 보고 허둥지둥 배로 돌아오려 한다.' };

  D.items['귀선 도면'] = { kind: 'acc', bonus: { atk: 4, def: 4 }, desc: '✦보물(장신구). 나대용이 그린 거북선 도면. 공격 +4, 방어 +4. 사천을 마치면 얻는다.' };

  Object.assign(D.glossary, {
    '신기전': '불을 붙여 쏘는 화살 무기. 척후선이 적을 찾으면 하늘로 쏘아 올려 신호를 보냈다.',
    '포작선': '고기잡이배. 옥포 출전 때 46척이 뒤따라 수군의 수를 많아 보이게 했다.',
    '썰물': '바닷물이 빠져나가는 때. 물이 얕아져 큰 배가 포구 가까이 들어가기 어렵다.',
    '밀물': '바닷물이 들어오는 때.',
    '협선': '판옥선을 따라다니며 심부름·정찰을 하던 작은 배.',
    '선소': '배를 만들고 고치던 곳.',
    '만호': '작은 수군 진을 맡은 장수의 벼슬.',
    '군관': '장수 곁에서 일을 돕는 무관.',
    '진중': '군대가 머무는 곳 안.',
    '철환': '조총이나 총통에서 쏘는 쇠구슬 탄환.',
    '층각대선': '층으로 누각을 올린 일본의 큰 배. 장수가 타는 배였다.',
    '도원수': '전쟁 때 모든 군대를 거느리던 가장 높은 장수. 1597년에는 권율이었다.',
    '탄핵': '신하의 잘못을 따져 임금께 벌을 주라고 아뢰는 일.',
    '파직': '벼슬에서 물러나게 하는 일.',
    '선무공신': '임진왜란 때 싸움에서 큰 공을 세운 사람에게 내린 공신 칭호. 이순신은 1등이었다.',
    '시호': '훌륭한 사람이 죽은 뒤 나라에서 내리는 이름. 이순신의 시호는 충무(忠武).',
    '이간책': '두 편 사이를 벌어지게 만드는 꾀.',
    '중군장': '함대 한가운데에서 대장을 도와 지휘하던 장수.',
    '상여': '죽은 사람을 장지까지 옮기는 가마.',
    '고니시': '고니시 유키나가. 일본 육군 장수로 1592년 평양까지 올라갔고, 1598년에는 순천 왜교성에 있었다.',
    '교서': '임금이 내리는 명령이나 글.',
    '기별': '소식을 알리는 일.',
    '함락': '성이나 진이 적에게 넘어가는 것.',
    '나포': '적의 배를 붙잡는 것.',
    '복병': '숨어 있다가 갑자기 공격하는 군사.',
    '곤장': '죄인의 볼기를 치던 넓적한 몽둥이.',
    '조련': '군사를 훈련하는 일.',
    '노략질': '남의 물건을 빼앗고 해치는 짓.',
    '소굴': '나쁜 무리가 모여 있는 곳.',
    '옥체': '임금의 몸을 높여 이르는 말.',
    '보전': '잘 지켜서 그대로 남게 하는 것.',
    '여한': '풀지 못하고 남은 원한이나 아쉬움.',
    '기강': '규칙과 질서.',
    '공문': '관청에서 보내는 공식 문서.',
  });

  /* ══════════ 제1장 옥포 해전 ══════════ */
  D.maps.okpo = {
    title: '옥포 해전', date: '1592년(선조 25) 음력 5월 7일',
    autoLevel: true, enemyBoost: { easy: 0.85, normal: 0.92, hard: 1.0 },
    image: 'assets/maps/okpo.png', w: 21, h: 14,
    grid: ['DDDDDDDLLLLLLLLLLLLLL', 'DDDDDDLLLLLLLLLLLLLLL', 'DDDDDLLLLLLLLLLLLLLLL', 'DDDDDLLLLLLLLLLLLLLLL', 'DDDDDDSDSLLLLLLLLLLLL', 'DDDDDDDDSLLLSDSLLLLLL', 'DDDDDDDDDSSDDDDPLLLLL', 'DDDDDDDRDDDDDDDDLLLLL', 'DDDDDDDRDDDDDDDSLLLLL', 'DDDDDDDDDLLDLLLLLLLLL', 'DDDDDDDDDDDLLLLLLLLLL', 'DDDDDDDDDDDDLLLLLLLLL', 'DDDDDDDDDDDDDSSLLLLLL', 'DDDDDDDDDDDDDDDDLLLLL'],
    turnLimit: 14, earlyTurn: 8, winCount: 3, weather: '맑음', noLure: true,
    win: '도도 다카토라 격파, 또는 적 배 부대를 3개 이하로 줄이기(뭍의 왜병은 세지 않음)', lose: '이순신 퇴각 / 14턴 초과',
    bonus: ['8턴 안에 승리', '아군 장수 아무도 물러나지 않기', '숨은 보물 찾기'],
    units: [
      { id: 'yi_sunsin', side: 'player', x: 3, y: 9 },
      { id: 'eo_yeongdam', side: 'player', x: 2, y: 8 },
      { id: 'jeong_un', side: 'player', x: 4, y: 8 },
      { id: 'gwon_jun', side: 'player', x: 2, y: 10 },
      { id: 'song_hurip', side: 'player', x: 5, y: 9 },
      { id: 'na_daeyong', side: 'player', x: 1, y: 9 },
      { id: 'won_gyun', side: 'ally', x: 3, y: 12 },
      { id: 'joseon_ally', side: 'ally', x: 4, y: 12, uid: 'ally2' },
      { id: 'todo', side: 'enemy', x: 14, y: 6, hesitate: 2 },
      { id: 'jp_cmd_big', side: 'enemy', x: 13, y: 6, uid: 'o1', hesitate: 2 },
      { id: 'jp_cmd_big', side: 'enemy', x: 13, y: 7, uid: 'o2', hesitate: 2 },
      { id: 'jp_cmd_mid', side: 'enemy', x: 12, y: 7, uid: 'o3', hesitate: 2 },
      { id: 'jp_cmd_mid', side: 'enemy', x: 14, y: 7, uid: 'o4', hesitate: 2 },
      { id: 'jp_cmd_mid', side: 'enemy', x: 14, y: 8, uid: 'o5', hesitate: 2 },
      { id: 'jp_cmd_mid', side: 'enemy', x: 13, y: 5, uid: 'o6', hesitate: 2 },
      { id: 'jp_cmd_small', side: 'enemy', x: 11, y: 7, uid: 'o7' },
      { id: 'jp_cmd_small', side: 'enemy', x: 11, y: 8, uid: 'o8' },
      { id: 'jp_cmd_small', side: 'enemy', x: 15, y: 7, uid: 'o9', hesitate: 2 },
      { id: 'jp_looter', side: 'enemy', x: 16, y: 5, uid: 'l1' },
      { id: 'jp_looter', side: 'enemy', x: 17, y: 7, uid: 'l2' },
    ],
    treasures: [{ x: 0, y: 0, item: '인삼차', hint: '북서쪽 끝 바다에 피란민이 무언가를 떨어뜨렸다는 소문' }, { x: 11, y: 11, item: '군량', hint: '남쪽 바위 곁에 군량 자루가 떠다닌다는 소문' }],
    scenes: { start: 'oBattleStart', victory: 'oVictory', bossLow: 'oBossLow' },
  };

  /* ══════════ 제2장 사천 해전 (거북선 첫 출전) ══════════ */
  D.maps.sacheon = {
    title: '사천 해전', date: '1592년(선조 25) 음력 5월 29일',
    autoLevel: true, defaultLvBonus: 1, scaleFresh: 2, enemyBoost: { easy: 0.88, normal: 0.95, hard: 0.9 },
    image: 'assets/maps/sacheon.png', w: 21, h: 14,
    grid: ['LLLLLLLLLLLLLLLLLLLLL', 'LLLLLLLLLLLLLLLLLLLLL', 'LLLLLLLLLLLLLLLLLLLLL', 'LLLLLLLLLLLDSLLLLLLLL', 'DDLLLLLLLLSDPLLLLLLLL', 'DDDSSLLLLLSDSLLLLLLLL', 'DDDDDSLLLLLDSSLLLLLLL', 'DDDDDDDSLLLDSSSLLLLLL', 'DDDDDDDDSSDDSSSLLLLLL', 'DDDDDDDDDDDDSSSLLLLLL', 'DDDDLLDRDDDDDDSLLLLLL', 'DDDLLLSDDDDDDDDLLLLLL', 'DDSLLLSDDDDDDDDSLLLLL', 'DDSLLSDDDDDDDDDSLLLLL'],
    turnLimit: 15, earlyTurn: 9, weather: '썰물',
    lureTrigger: { dist: 3, autoTurn: 4 },
    win: '선창 대장 격파(또는 적 전멸)', lose: '이순신 퇴각 / 15턴 초과',
    bonus: ['9턴 안에 승리', '숨은 보물 찾기'],
    deploy: {
      max: 6, required: ['yi_sunsin', 'yi_eonryang'],
      pool: ['yi_sunsin', 'yi_eonryang', 'eo_yeongdam', 'jeong_un', 'gwon_jun', 'song_hurip', 'na_daeyong'],
      cells: [{ x: 4, y: 8 }, { x: 3, y: 7 }, { x: 5, y: 9 }, { x: 2, y: 8 }, { x: 3, y: 9 }, { x: 1, y: 7 }, { x: 2, y: 10 }],
    },
    units: [
      { id: 'won_gyun', side: 'ally', x: 1, y: 11 },
      { id: 'jp_sacheon', side: 'enemy', x: 11, y: 4 },
      { id: 'jp_cmd_big', side: 'enemy', x: 11, y: 5, uid: 's1' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 11, y: 3, uid: 's2' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 11, y: 6, uid: 's3' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 12, y: 6, uid: 's4' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 11, y: 7, uid: 's5' },
      { id: 'jp_cmd_small', side: 'enemy', x: 12, y: 7, uid: 's6' },
      { id: 'jp_cmd_small', side: 'enemy', x: 12, y: 8, uid: 's7' },
      { id: 'jp_cmd_small', side: 'enemy', x: 13, y: 7, uid: 's8' },
      { id: 'jp_gunner', side: 'enemy', x: 13, y: 4, uid: 'sg1' },
      { id: 'jp_gunner', side: 'enemy', x: 14, y: 5, uid: 'sg2' },
      { id: 'jp_gunner', side: 'enemy', x: 10, y: 6, uid: 'sg3' },
    ],
    treasures: [{ x: 0, y: 13, item: '군량', hint: '남서쪽 끝 바다에 곤양에서 떠내려온 군량 배가 있다는 소문' }],
    events: [{ id: 'yiShot', turn: 4, scene: 'sShot', act: [['hurt', 'yi_sunsin', 0.25]] }],
    awards: ['귀선 도면'],
    scenes: { start: 'sBattleStart', victory: 'sVictory', lured: 'sLured', lureAuto: 'sLuredAuto', bossLow: 'sBossLow' },
  };

  /* ── 대본 ── */
  const P = D.scenes.prologue, cut = P.findIndex(l => l.card && l.card.indexOf('당항포') >= 0);
  const early = P.slice(0, cut);
  // 한산도 장은 6월 당항포 뒤부터 시작
  D.scenes.prologue = P.slice(cut).map(l => l.text && l.text.startsWith('5월 7일 옥포에서') ? { ...l, text: '옥포와 사천에서 잇따라 이긴 뒤, 6월에는 전라우수사 이억기도 합류해 당포·당항포에서 또 이겼다.' } : l.text && l.text.startsWith('옥포… 당포') ? { ...l, text: '옥포에 이어 사천·당포·당항포에서도 왜선을 수십 척씩 불태웠다고? 하하… 하늘이 아직 조선을 버리지 않았구나!' } : l);

  Object.assign(D.scenes, {
    oPrologue: [
      ...early,
      { card: '1592년 5월 4일 새벽 · 여수 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '[판옥선] 24척, [협선] 15척, 그리고 고기잡이배인 [포작선] 46척. 전라좌수영의 배 85척이 처음으로 경상도 바다를 향해 나아갔다.' },
      { who: 'na_daeyong', side: 'R', text: '사또, 포작선까지 데려가는 까닭이 무엇입니까? 저 배들은 싸울 수 없습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '멀리서 보면 배는 배요. 적이 우리 수를 많게 보면, 싸우기도 전에 마음이 흔들릴 것이오.' },
      { who: 'yi_sunsin', side: 'L', text: '(속마음) 나 역시 바다에서 왜적과 싸워 본 적은 없다. 장수들 앞에서는 흔들리지 말자.' },
      { card: '1592년 5월 6일 · 당포 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '경상우수사 원균이 판옥선 4척과 협선 2척을 이끌고 와 합류했다.' },
      { who: 'won_gyun', side: 'R', text: '왔구려, 이 수사. 늦었소! 그사이 내 바다는 다 짓밟혔소.' },
      { who: 'yi_sunsin', side: 'L', text: '배와 군량을 갖추느라 늦었소. 이제부터는 함께 싸웁시다. 이 바다의 물길은 영감이 잘 알 터이니, 앞길을 일러 주시오.' },
      { who: 'won_gyun', side: 'R', text: '(잠시 말이 없다가) ……옥포 쪽에 왜선이 머물러 있다 하오. 적들은 뭍에 올라 마을을 털고 있을 것이오.' },
      { card: '1592년 5월 7일 낮 · 옥포 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '앞서 가던 [척후]선이 [신기전]을 하늘로 쏘아 올렸다. 적을 찾았다는 신호였다.' },
      { who: 'song_hurip', side: 'R', text: '옥포 포구에 왜선 30여 척! 왜병들은 마을에 올라 불을 지르고 있습니다!' },
      { who: 'jeong_un', side: 'R', text: '사또, 적들이 배로 돌아오기 전에 덮치십시오!' },
    ],
    oBattleStart: [
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '모두 들으라. 가벼이 움직이지 말라. 산처럼 무겁고 고요하게 나아가라! (勿令妄動 靜重如山 · 물령망동 정중여산)' },
      { who: 'eo_yeongdam', side: 'R', text: '포구 안은 바닥이 얕습니다. 바깥에서 포구 입구를 감싸듯 다가가십시오.' },
      { who: 'narr', text: '【사료】 이순신은 옥포에 들어서며 "가볍게 움직이지 말고 산처럼 무겁게 하라"고 명했다고 전한다(「옥포파왜병장」).' },
      { who: 'narr', text: '【작전】 왜병들이 허둥지둥 배로 돌아오고 있다. 첫 턴에는 대부분의 적이 움직이지 못한다.' },
      { who: 'narr', text: '【도움말】 아군을 누르면 갈 수 있는 칸(파랑)이 보입니다. 칸을 고르면 명령(공격·책략·도구·대기)을 고를 수 있어요. 오른쪽 클릭 또는 [취소]로 되돌립니다.' },
    ],
    oBossLow: [
      { who: 'todo', side: 'R', text: '조선 배가 이렇게 멀리서 대포를 쏘다니…! 배를 버려라, 뭍으로 올라라!' },
    ],
    oVictory: [
      { who: 'narr', text: '포구의 왜선들이 연기를 뿜으며 가라앉았다. 살아남은 왜병들은 배를 버리고 산으로 달아났다.' },
      { who: 'jeong_un', side: 'R', text: '이겼습니다! 바다에서도 왜적을 이길 수 있습니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……첫 싸움을 이겼다. 허나 들뜨지 말라. 오늘 이긴 것은 우리가 무겁게 움직였기 때문이다.' },
    ],
    oAfter: [
      { card: '1592년 5월 7~8일 · 합포와 적진포', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '【사료】 옥포에서 왜선 26척을 깨뜨린 수군은 그날 저녁 합포에서 5척, 이튿날 적진포에서 11척을 더 불태웠다.' },
      { who: 'narr', text: '적진포에서 싸움을 마친 뒤, 한 통의 공문이 닿았다. 임금이 한양을 떠나 서쪽으로 피란했다는 소식이었다.' },
      { who: 'jeong_un', side: 'R', text: '전하께서… 한양을 버리셨다고…' },
      { who: 'yi_sunsin', side: 'L', face: 'sad', text: '……. (장수들과 함께 서쪽을 향해 엎드려 오래 울었다)' },
      { who: 'narr', text: '【사료】 이순신은 장계에 "놀랍고 분하여 간담이 찢어지는 듯하다"는 뜻을 적고, 장수들과 함께 통곡했다고 전한다.' },
      { card: '1592년 5월 9일 · 여수로 돌아오는 바다', bg: 'deck', tag: '각색' },
      { who: 'yi_sunsin', side: 'L', text: '(속마음) 첫 싸움은 이겼다. 허나 임금께서 한양을 떠나셨다. 이 바다를 끝까지 지켜야 한다. 그래야 나라가 버틴다.' },
      { who: 'won_gyun', side: 'R', text: '(헤어지며) 이 수사, 다음 출전 때도 [기별]하시오. 내 바다는 내가 지켜야 하오.' },
    ],
    sPrologue: [
      { card: '1592년 5월 · 여수 선소', bg: 'base', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '여수로 돌아온 이순신은 쉬지 않았다. [선소]에서는 거북선이 마지막 손질을 받고 있었다.' },
      { who: 'na_daeyong', side: 'R', text: '사또, 거북선이 드디어 실전에 나설 채비를 마쳤습니다. 지붕의 쇠못을 다시 박고 용머리 포도 손보았습니다.' },
      { who: 'yi_eonryang', side: 'R', text: '제가 이 배를 몰고 적진 한가운데로 들어가겠습니다. 적이 아무리 많아도 이 배 위에는 발을 디딜 수 없습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '[거북선]은 우리 바다의 창이오. 허나 창 하나로 싸움을 이기지는 못하오. 판옥선이 뒤를 받쳐야 하오.' },
      { who: 'narr', text: '【사료】 거북선은 전쟁이 나기 직전에 만들어졌다. 『난중일기』에는 4월 12일 거북선에서 지자포·현자포를 쏘아 보았다는 기록이 있다.' },
      { card: '1592년 5월 29일 · 노량 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '이순신은 거북선을 포함한 전선 23척을 이끌고 다시 나섰다. 노량에서 원균의 배 3척이 합류했다.' },
      { who: 'won_gyun', side: 'R', text: '사천 선창에 왜선이 줄지어 매여 있소. 적들은 벼랑 위에 진을 치고 있소.' },
      { who: 'song_hurip', side: 'R', text: '사또, 지금은 [썰물]입니다. 포구 안은 물이 빠져 판옥선이 들어가면 바닥에 걸립니다.' },
      { who: 'yi_sunsin', side: 'L', text: '(어떻게 할 것인가…)' },
    ],
    sPlanLure: [
      { who: 'yi_sunsin', side: 'L', text: '배를 돌려라. 물러나는 척하며 넓은 바다로 나간다. 적이 따라 나오면, 물이 들어올 때 거북선이 먼저 들이친다.' },
      { who: 'yi_eonryang', side: 'R', text: '알겠습니다. 적이 나오는 순간을 기다리겠습니다.' },
      { who: 'narr', text: '【사료】 실제로 이순신은 썰물 때문에 물러나는 척하여 적을 바깥으로 꾀어냈다.' },
    ],
    sPlanCharge: [
      { who: 'jeong_un', side: 'R', text: '물이 빠졌다 해도 기다릴 수 없습니다. 곧장 선창으로 들이칩시다!' },
      { who: 'yi_sunsin', side: 'L', text: '……좋다. 다만 얕은 곳(여울)에서는 배가 느려진다. 서두르되 서로 떨어지지 말라.' },
      { who: 'narr', text: '【게임 속 선택】 실제와 다른 선택이다. 적이 처음부터 모두 움직인다.' },
    ],
    sBattleStart: [
      { who: 'narr', text: '사천 선창. 좁은 물길 끝에 왜선들이 매여 있고, 벼랑 위에서 조총대가 내려다본다.' },
      { who: 'yi_eonryang', side: 'R', text: '거북선, 나아갈 준비가 되었습니다!' },
      { who: 'narr', plan: 'lure', text: '【작전】 적에게 3칸 안으로 다가가거나 4턴이 되면 적이 선창을 나온다. 거북선은 등선 공격을 거의 받지 않는다.' },
      { who: 'narr', plan: 'charge', text: '【작전】 곧장 쳐들어간다! 적이 처음부터 선창을 나와 맞선다. 거북선은 등선 공격을 거의 받지 않는다.' },
    ],
    sLured: [
      { who: 'narr', text: '조선 배가 물러나는 것을 본 왜선들이 선창을 박차고 쫓아 나왔다!' },
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '지금이다! 거북선은 앞으로! 판옥선은 뒤에서 [철환]과 화살을 퍼부어라!' },
    ],
    sLuredAuto: [
      { who: 'narr', text: '선창의 왜선들이 일제히 닻을 올리고 몰려나온다!' },
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '물이 들어오기 시작했다! 거북선은 앞으로! 판옥선은 뒤에서 받쳐라!' },
    ],
    sShot: [
      { who: 'narr', text: '벼랑 위에서 날아온 [철환] 하나가 이순신의 왼쪽 어깨에 박혔다.' },
      { who: 'song_hurip', side: 'R', text: '사또! 피가…!' },
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '조용히 하라. 군사들이 보면 흔들린다. 활을 다오. 싸움이 끝날 때까지 나는 이 자리를 지킨다.' },
      { who: 'narr', text: '【사료】 이순신은 사천에서 왼쪽 어깨에 철환을 맞았다. 거북선을 만드는 데 힘쓴 군관 나대용과 이설도 화살에 맞았다. (이순신의 병력이 1/4 줄었다)' },
    ],
    sBossLow: [
      { who: 'jp_sacheon', side: 'R', text: '저 등에 가시가 돋친 배는 무엇이냐! 올라탈 수가 없다…!' },
    ],
    sVictory: [
      { who: 'narr', text: '거북선이 적진 한가운데를 휘젓고, 판옥선들이 뒤따라 포를 쏘았다. 왜선들이 하나둘 불길에 휩싸였다.' },
      { who: 'yi_eonryang', side: 'R', text: '사또! 거북선은 멀쩡합니다! 적은 한 사람도 올라오지 못했습니다!' },
    ],
    sAfter: [
      { card: '1592년 5월 29일 밤 · 사천 앞바다', bg: 'camp_night', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '【사료】 사천에서 왜선 10척을 깨뜨리고, 이튿날 남은 2척도 쳐부수었다. 거북선이 처음 실전에 나선 싸움이었다.' },
      { who: 'na_daeyong', side: 'R', text: '사또, 상처에서 철환을 빼내야 합니다. ……많이 아프실 겁니다.' },
      { who: 'yi_sunsin', side: 'L', face: 'sad', text: '내 어깨보다, 오늘 다친 군사들을 먼저 살피게. 그대도 다치지 않았는가.' },
      { who: 'na_daeyong', side: 'R', text: '(어깨를 감싸며) 저야 화살이 스쳤을 뿐입니다. 그래도… 거북선이 해냈습니다. 그것으로 됐습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '그대가 그린 도면이 오늘 많은 목숨을 살렸소. 이것을 잘 간직하시오. 다음 배를 만들 때 또 쓰일 것이오.' },
      { who: 'narr', text: '【각색】 「귀선 도면」 보물은 게임을 위해 만든 것이다. 실제 거북선의 생김새는 기록마다 조금씩 다르게 전한다.' },
      { who: 'narr', text: '6월, 수군은 당포·당항포로 나아갔다. 그리고 7월, 견내량에 왜선 70여 척이 나타났다.' },
    ],
  });

  /* ── 사료 카드 ── */
  D.sourceCards.okpo = {
    title: '실제 역사는? — 옥포 해전',
    lines: [
      '때: 1592년(선조 25) 음력 5월 7일, 곳: 거제도 동쪽 옥포',
      '조선: 전라좌수영 전선 24척·협선 15척·포작선 46척(모두 85척) + 원균의 전선 4척·협선 2척',
      '일본: 도도 다카토라가 이끈 왜선 30여 척. 군사들은 뭍에 올라 노략질하던 중이었음',
      '결과: 왜선 26척 격파. 임진왜란에서 조선 수군의 첫 승리',
      '같은 출전에서 그날 합포 5척, 이튿날 적진포 11척을 더 불태움',
    ],
    game: '게임 속 각색: 적이 첫 턴에 머뭇거리는 것, 노략질하던 왜병 부대는 게임을 위해 만든 것입니다.',
    source: '출처: 한국민족문화대백과사전 「옥포해전」 요약. 「勿令妄動 靜重如山(물령망동 정중여산)」은 이순신의 「옥포파왜병장」에 전하는 말입니다.',
  };
  D.sourceCards.sacheon = {
    title: '실제 역사는? — 사천 해전',
    lines: [
      '때: 1592년(선조 25) 음력 5월 29일, 곳: 사천 선창',
      '조선: 거북선을 포함한 전선 23척 + 노량에서 합류한 원균의 전선 3척',
      '일본: 사천 선창에 왜선 12척이 험한 산세를 끼고 줄지어 정박',
      '썰물이라 물러나는 척하여 적을 바깥으로 꾀어내고, 밀물 때 거북선을 앞세워 돌진',
      '결과: 왜선 10척 격파, 이튿날 남은 2척도 격파. 거북선이 처음 실전에 참가한 해전',
      '이순신은 왼쪽 어깨에 철환을 맞았고, 군관 나대용·이설은 화살에 맞음',
    ],
    game: '게임 속 각색: 「사천 선창 대장」, 벼랑 조총대 배치, 「귀선 도면」 보물, 인물의 대사는 게임을 위해 만든 것입니다. 장계에 나오는 거북선 돌격장은 군관 이기남·이언량 등인데, 게임에서는 이언량 한 사람으로 묶었습니다.',
    source: '출처: 한국민족문화대백과사전 「사천해전」 요약.',
  };

  /* ── 퀴즈 ── */
  D.quiz.okpo = [
    { q: '임진왜란에서 조선 수군이 처음 크게 이긴 해전은?', a: ['한산도 대첩', '옥포 해전', '명량 해전'], ok: 1, why: '1592년 5월 7일 옥포 해전이 첫 승리예요.' },
    { q: '옥포 출전 때 고기잡이배(포작선)까지 데려간 까닭으로 알맞은 것은?', a: ['물고기를 잡아 군량으로 쓰려고', '수군의 수를 많아 보이게 하려고', '포작선으로 적과 싸우려고'], ok: 1, why: '싸울 수 없는 배도 멀리서 보면 큰 함대처럼 보였어요.' },
    { q: '"가볍게 움직이지 말고 산처럼 무겁게 하라"는 말에 담긴 뜻은?', a: ['서두르지 말고 질서 있게 싸우라', '배를 멈추고 쉬라', '산으로 올라가라'], ok: 0, why: '처음 싸우는 군사들이 흔들리지 않게 한 명령이에요.' },
    { q: '옥포에서 이순신이 깨뜨린 왜선은 약 몇 척일까요?', a: ['6척', '26척', '133척'], ok: 1, why: '왜선 30여 척 가운데 26척을 깨뜨렸어요.' },
  ];
  D.quiz.sacheon = [
    { q: '거북선이 처음 실제 싸움에 나선 해전은?', a: ['옥포 해전', '사천 해전', '노량 해전'], ok: 1, why: '1592년 5월 29일 사천 해전이에요.' },
    { q: '사천에서 이순신이 바로 쳐들어가지 않고 물러나는 척한 까닭은?', a: ['썰물이라 포구 안이 얕았기 때문', '배가 고장 났기 때문', '임금의 명령 때문'], ok: 0, why: '물이 빠져 큰 판옥선이 들어가기 어려웠어요.' },
    { q: '거북선 지붕에 쇠못을 박은 까닭은?', a: ['배를 무겁게 하려고', '적이 배에 올라타지 못하게 하려고', '물고기를 잡으려고'], ok: 1, why: '일본 수군은 배에 올라타 싸우는 데(등선육박) 강했어요.' },
    { q: '사천 해전에서 이순신에게 일어난 일은?', a: ['왼쪽 어깨에 철환을 맞았다', '배에서 떨어졌다', '포로가 되었다'], ok: 0, why: '총탄을 맞고도 싸움이 끝날 때까지 지휘했다고 해요.' },
  ];

  /* ── 장 순서: 옥포 → 사천 → 한산도 → 안골포 → 부산포 → 칠천량 → 명량 → 노량 ── */
  const old = D.chapters, num = ['제1장', '제2장', '제3장', '제4장', '제5장', '제6장', '제7장', '제8장'];
  const hansan = { id: 'hansan', title: '한산도 대첩', date: '1592년 7월 8일', map: 'hansan', prologue: 'prologue', bg0: 'deck', after: 'after',
    council: { q: '견내량의 적을 어떻게 칠까?', opts: [{ label: '어영담의 말대로 넓은 바다로 꾀어낸다', v: 'lure', scene: 'planLure', note: '견내량 밖으로 꾀어내기 (실제 이순신의 선택)' }, { label: '원균의 말대로 곧장 견내량으로 쳐들어간다', v: 'charge', scene: 'planCharge', note: '곧장 견내량으로 쳐들어가기 (실제와 다른 선택)' }] } };
  const list = [
    { id: 'okpo', title: '옥포 해전 (첫 출전)', date: '1592년 5월 7일', map: 'okpo', prologue: 'oPrologue', bg0: 'court', after: 'oAfter' },
    { id: 'sacheon', title: '사천 해전 (거북선)', date: '1592년 5월 29일', map: 'sacheon', prologue: 'sPrologue', bg0: 'base', after: 'sAfter',
      council: { q: '썰물이다. 사천 선창의 적을 어떻게 칠까?', opts: [{ label: '물러나는 척하여 넓은 바다로 꾀어낸다', v: 'lure', scene: 'sPlanLure', note: '물러나는 척 꾀어내기 (실제 이순신의 선택)' }, { label: '썰물이라도 곧장 선창으로 들이친다', v: 'charge', scene: 'sPlanCharge', note: '곧장 선창으로 (실제와 다른 선택)' }] } },
    hansan,
    ...old.filter(c => c.id !== 'hansan').map(c => ({ ...c, title: c.title.replace(/^제\d장 /, '') })),
  ];
  D.chapters = list.map((c, i) => ({ ...c, title: `${num[i]} ${c.title}` }));
  D.maps.hansan.scaleFresh = 2;
  /* 한산도도 출진 화면을 거침: 정해져 있던 자리를 배치 칸으로 바꿈 */
  { const h = D.maps.hansan, mine = h.units.filter(u => u.side === 'player');
    h.units = h.units.filter(u => u.side !== 'player');
    h.deploy = { max: 7, required: ['yi_sunsin'], pool: [...mine.map(u => u.id), 'na_daeyong'], cells: [...mine.map(u => ({ x: u.x, y: u.y })), { x: 12, y: 12 }, { x: 11, y: 15 }, { x: 13, y: 13 }] }; }

  /* 퀴즈: 천거 문제는 그 장면이 나오는 옥포로 옮기고, 한산도에는 본편 문제를 넣음 */
  const tg = D.quiz.hansan.shift(); D.quiz.okpo.unshift({ ...tg });
  D.quiz.hansan.unshift({ q: '한산도 대첩에서 일본 수군을 이끈 장수는?', a: ['와키자카 야스하루', '고니시 유키나가', '진린'], ok: 0, why: '와키자카 야스하루가 이끈 일본 수군 주력이 한산도 앞바다에서 크게 졌습니다.' });
  // 정답 자리가 한쪽으로 쏠리지 않게 보기 순서를 고르게 돌림(1·2·3번이 비슷하게 정답)
  let qn = 0;
  for (const ch of D.chapters) for (const q of D.quiz[ch.id] || []) {
    const want = (qn++ * 2 + 1) % 3, n = q.a.length, shift = ((want - q.ok) % n + n) % n;
    q.a = q.a.map((_, i) => q.a[((i - shift) % n + n) % n]); q.ok = want;
  }
})(typeof window !== 'undefined' ? window : globalThis);
