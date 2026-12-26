/* 이순신전 — 데이터 (수치·대사 모두 새로 만든 것. 조조전 원작 데이터 사용 안 함) */
(function (G) {
  const D = {};

  /* ── 지형 ───────────────────────────── */
  // D 깊은 바다, S 얕은 바다, R 암초·여울, L 육지, P 포구
  D.terrain = {
    D: { name: '깊은 바다', cost: { big: 1, small: 1 } },
    S: { name: '얕은 바다', cost: { big: 2, small: 1 } },
    R: { name: '암초 지대', cost: { big: 99, small: 2 } },
    L: { name: '육지',     cost: { big: 99, small: 99 } },
    P: { name: '포구',     cost: { big: 2, small: 1 }, recover: 15 },   // 조조전 '마을'처럼 매 턴 병력 15% 회복
  };
  /* 지형 능력 보정(%) — 조조전처럼 공격력·방어력에 곱함 */
  D.terrainFit = {
    panok:    { D: 110, S: 100, P: 100 },
    turtle:   { D: 110, S: 100, P: 100 },
    scout:    { D: 100, S: 110, R: 110, P: 110 },
    jp_big:   { D: 100, S: 90,  P: 100 },
    jp_mid:   { D: 100, S: 100, P: 100 },
    jp_small: { D: 90,  S: 110, R: 110, P: 110 },
  };

  /* ── 병과 (3단계 승급 계열) ─────────── */
  // size: big/small(지형 비용), atkType: 공격 방식, range [최소,최대]
  // grade: 병과 성장 등급(공격·정신·방어·순발·사기). 실제 등급 = (병과 등급 + 기본 능력 등급) 평균 → 상·하향
  // hp: [기본, 레벨당] (화면 병력 = ×5)
  D.classes = {
    suggun:   { name: '수군장', line: ['수군장','수군대장','통제사'], family: 'panok', size: 'big', move: 4, range: [2,3], atkType: 'cannon', hp: [110,5], grade: 'BBACA', weapon: '현자총통', armor: '판옥', mod: { atk:1.0, def:1.1, spi:1.0, agi:0.8, mor:1.1 }, strat: ['화공','사기진작'] },
    gungwan:  { name: '군관',   line: ['군관','참모','모사'],       family: 'panok', size: 'big', move: 4, range: [2,3], atkType: 'cannon', hp: [96,4.5], grade: 'CSBBB', weapon: '황자총통', armor: '판옥', mod: { atk:0.8, def:1.0, spi:1.3, agi:0.9, mor:1.0 }, strat: ['화공','사기진작','해무'] },
    dolgyeok: { name: '돌격선장', line: ['돌격선장','귀선장','귀선대장'], family: 'turtle', size: 'big', move: 5, range: [1,1], atkType: 'ram', hp: [104,5], grade: 'ACSBB', weapon: '용머리 총통', armor: '귀갑', mod: { atk:1.15, def:1.25, spi:0.8, agi:0.9, mor:1.0 }, strat: ['용머리연기'] },
    cheokhu:  { name: '척후장', line: ['척후장','탐망장','유격장'], family: 'scout', size: 'small', move: 6, range: [1,2], atkType: 'arrow', hp: [80,4], grade: 'BBCSB', weapon: '각궁', armor: '협선', mod: { atk:0.95, def:0.8, spi:0.9, agi:1.25, mor:1.0 }, strat: [] },
    jp_big:   { name: '안택선', line: ['안택선'], family: 'jp_big',  size: 'big',   move: 3, range: [1,2], atkType: 'jp', hp: [116,5.5], grade: 'ACABB', weapon: '대철포', armor: '망루', mod: { atk:1.1, def:1.1, spi:0.8, agi:0.7, mor:1.0 }, strat: [] },
    jp_mid:   { name: '세키부네', line: ['세키부네'], family: 'jp_mid', size: 'big', move: 4, range: [1,2], atkType: 'jp', hp: [96,4.5], grade: 'BCBBB', weapon: '조총', armor: '방패판', mod: { atk:1.0, def:0.95, spi:0.8, agi:1.0, mor:1.0 }, strat: [] },
    jp_small: { name: '고바야', line: ['고바야'], family: 'jp_small', size: 'small', move: 6, range: [1,1], atkType: 'jp', hp: [70,3.5], grade: 'BCCAB', weapon: '왜도', armor: '대나무 방패', mod: { atk:0.95, def:0.75, spi:0.7, agi:1.3, mor:1.0 }, strat: [] },
  };

  /* ── 상성: 공격 방식 → 받는 쪽 계열 (받는 피해 배율) ── */
  // 일본 수군의 jp 공격은 거리 1이면 '등선(배에 올라타 싸움)', 거리 2면 '조총'
  D.affinity = {
    cannon: { panok:1.0, turtle:0.9, scout:1.2, jp_big:1.25, jp_mid:1.35, jp_small:1.5 },
    ram:    { panok:1.0, turtle:1.0, scout:1.4, jp_big:1.3,  jp_mid:1.45, jp_small:1.5 },
    arrow:  { panok:0.8, turtle:0.6, scout:1.0, jp_big:0.85, jp_mid:1.0,  jp_small:1.15 },
    board:  { panok:1.3, turtle:0.6, scout:1.5 },
    gun:    { panok:0.75, turtle:0.5, scout:1.0 },
  };
  D.atkTypeName = { cannon:'포격', ram:'돌격', arrow:'활', board:'등선 공격', gun:'조총' };

  /* ── 책략 ── */
  D.strategies = {
    '화공':     { mp: 8,  range: 3, target: 'enemy', kind: 'damage', power: 0.7, alpha: 0.9, vs: { turtle: 0.5, jp_big: 1.1, jp_mid: 1.1, jp_small: 1.1 }, desc: '불화살·불덩이로 나무배를 태운다. 지력이 높을수록 강하다.' },
    '사기진작': { mp: 6,  range: 2, target: 'ally',  kind: 'heal', power: 1.0, desc: '북을 울려 기운을 북돋아 병력을 회복한다.' },
    '학익진':   { mp: 14, range: 0, target: 'self',  kind: 'formation', desc: '주변 4칸 아군 공격력 +20%(2턴). 핵심은 포위: 적 둘레 3칸 안에 아군 3부대 이상이면 포격·활 +25%(포위 사격).' },
    '해무':     { mp: 10, range: 3, target: 'enemy', kind: 'confuse', alpha: 0.8, fantasy: true, desc: '✦게임 각색: 바다 안개로 적 한 부대를 「혼란」에 빠뜨린다(다음 차례 행동 불가, 그동안 받는 공격 명중 100%). 적 대장에게는 통하지 않는다.' },
    '용머리연기': { mp: 6, range: 1, target: 'enemy', kind: 'smoke', fantasy: true, desc: '✦게임 각색: 거북선 용머리에서 연기를 뿜어 적과 그 주변의 명중률을 떨어뜨린다(2턴).' },
  };

  /* ── 도구·장비 ── */
  // 장비: base + lv × per (조조전처럼 쓸수록 레벨업, 일반 최대 3레벨·보물 최대 9레벨)
  D.items = {
    '군량':     { kind: 'use', heal: 350, desc: '병력 350 회복' },
    '인삼차':   { kind: 'use', mp: 15, desc: '책략력 15 회복' },
    '현자총통': { kind: 'gear', base: 4, per: 4 }, '황자총통': { kind: 'gear', base: 2, per: 4 }, '용머리 총통': { kind: 'gear', base: 4, per: 4 },
    '각궁': { kind: 'gear', base: 2, per: 4 }, '대철포': { kind: 'gear', base: 4, per: 4 }, '조총': { kind: 'gear', base: 3, per: 4 }, '왜도': { kind: 'gear', base: 3, per: 4 },
    '판옥': { kind: 'gear', base: 4, per: 4 }, '귀갑': { kind: 'gear', base: 6, per: 4 }, '협선': { kind: 'gear', base: 2, per: 4 },
    '망루': { kind: 'gear', base: 4, per: 4 }, '방패판': { kind: 'gear', base: 3, per: 4 }, '대나무 방패': { kind: 'gear', base: 2, per: 4 },
    '지자총통': { kind: 'weapon', treasure: true, families: ['panok'], base: 12, per: 3, desc: '보물(최대 9레벨). 판옥선 계열 무기로 장착. 조선의 대형 화포.' },
    '쌍룡검':   { kind: 'treasure', desc: '✦보물. 이순신 전용(다음 장부터 장착). 12턴 안에 승리하면 얻는다.' },
    '노획 조총': { kind: 'treasure', desc: '✦보물. 권준이 적의 큰 배를 사로잡아 얻은 조총(다음 장부터).' },
  };

  /* ── 장수 ── (능력치는 사료 속 활약을 바탕으로 만든 게임용 수치) */
  D.officers = {
    yi_sunsin:   { name: '이순신', cls: 'suggun',  lv: 12, st: [85,93,98,74,80], portrait: 'p_yi_sunsin', note: '전라좌수사(1593년부터 삼도수군통제사). 조선 수군의 총지휘관.' , strat: ['학익진'] },
    yi_eokgi:    { name: '이억기', cls: 'suggun',  lv: 10, st: [78,70,80,72,72], portrait: 'p_yi_eokgi', note: '전라우수사. 1592년부터 이순신과 함께 싸웠다. 1597년 칠천량에서 전사했다.' },
    eo_yeongdam: { name: '어영담', cls: 'gungwan', lv: 11, st: [60,88,74,66,75], portrait: 'p_eo_yeongdam', note: '광양현감. 남해 물길을 잘 알아 길잡이 역할을 했다.' },
    jeong_un:    { name: '정운',   cls: 'suggun',  lv: 10, st: [86,64,80,70,70], portrait: 'p_jeong_un', note: '녹도만호. 용맹하여 늘 앞장섰다.' },
    gwon_jun:    { name: '권준',   cls: 'suggun',  lv: 10, st: [74,80,76,70,74], portrait: 'p_gwon_jun', note: '순천부사. 이순신의 중위장으로 여러 해전에 나섰다.' },
    yi_eonryang: { name: '이언량', cls: 'dolgyeok', lv: 10, st: [84,52,78,74,68], portrait: 'p_yi_eonryang', note: '거북선 돌격장.' },
    song_hurip:  { name: '송희립', cls: 'cheokhu', lv: 9,  st: [72,66,68,86,76], portrait: 'p_song_hurip', note: '군관. 날랜 배로 적을 살폈다(척후).' },
    won_gyun:    { name: '원균',   cls: 'suggun',  lv: 11, st: [82,58,72,66,60], portrait: 'p_won_gyun', note: '경상우수사. 배를 많이 잃은 뒤에도 남은 배로 1592년의 여러 해전에 함께 나섰다. 1597년 통제사가 되었다.' },
    // 이야기 전용 인물
    seonjo:        { name: '선조',   portrait: 'p_seonjo', note: '조선의 임금. 1592년 4월 한양을 떠나 의주까지 피란했다.' },
    yu_seongryong: { name: '유성룡', portrait: 'p_yu_seongryong', note: '조정의 재상(뒤에 영의정). 1591년 이순신을 전라좌수사로 천거했다. 『징비록』을 남겼다.' },
    yi_yeongnam:   { name: '이영남', portrait: 'p_yi_yeongnam', note: '경상우수영의 율포권관(뒤에 가리포첨사). 원균의 명으로 여수에 구원을 청하러 왔다.' },
    yi_unryong:    { name: '이운룡', portrait: 'p_yi_unryong', note: '옥포만호. 원균이 뭍으로 피하려 할 때 막아섰다.' },
    mother:        { name: '어머니', portrait: 'p_mother', note: '이순신의 어머니 초계 변씨.' },
    refugee:       { name: '피란민 노인', portrait: 'p_refugee' },
    tgt_boat:    { name: '과녁배', cls: 'jp_mid', lv: 6, role: 'grunt', st: [50,40,40,50,50], portrait: null, note: '조련 때 쓰는 표적용 배. 화약만 넣고 쏘아 맞받아 치는 시늉을 한다.' },
    drill_jeong: { name: '정운(가상 왜선)', cls: 'cheokhu', lv: 7, role: 'grunt', st: [60,50,50,70,60], portrait: 'p_jeong_un', note: '조련에서 왜선 역할을 맡은 정운의 날랜 배.' },
    joseon_ally: { name: '경상 수군', cls: 'suggun', lv: 9, st: [66,50,66,60,60], portrait: null },
    wakisaka:    { name: '와키자카 야스하루', cls: 'jp_big', lv: 14, st: [86,72,84,70,74], portrait: 'p_wakisaka', note: '일본 수군 장수. 용인 전투에서 크게 이긴 뒤 조선 수군을 꺾으러 왔다.', boss: true, role: 'boss' },
    jp_cmd_big:  { name: '일본 수군 대장', cls: 'jp_big', lv: 12, role: 'officer', st: [76,50,72,60,60], portrait: 'p_ashigaru' },
    jp_cmd_mid:  { name: '일본 수군 부장', cls: 'jp_mid', lv: 11, role: 'grunt', st: [72,48,64,66,60], portrait: 'p_ashigaru' },
    jp_cmd_small:{ name: '일본 소선대', cls: 'jp_small', lv: 10, role: 'grunt', st: [68,40,56,72,58], portrait: 'p_ashigaru' },
  };

  /* ── 한산도 맵 ── */
  D.maps = {
    drill: {
      title: '전투 연습 — 전라좌수영 앞바다 조련',
      tutorial: true,
      date: '1592년(선조 25) 음력 4월 12일 · 임진왜란 하루 전',
      image: 'assets/maps/drill.png',
      w: 12, h: 10,
      grid: ['LLLRPDDSSSDD', 'LDDDDDDDDDRD', 'DDDDDDDDDDDD', 'DDDDDDDDDDDD', 'DDDDRRDDLDDD', 'DDRRLLLDDDDD', 'DLLLLLLLDDDD', 'DLLLLLLLDDDD', 'DLLLLLLDDDDD', 'DLLLLLRDDDDD'],
      turnLimit: 99, earlyTurn: 99, weather: '맑음',
      win: '과녁배와 가상 왜선을 모두 부수기', lose: '이순신의 배가 물러남(연습이라 거의 일어나지 않음)', bonus: ['안내를 따라 공격·반격·책략·지형을 익히기'],
      units: [
        { id: 'yi_sunsin',   side: 'player', x: 5, y: 2 },
        { id: 'yi_eonryang', side: 'player', x: 6, y: 4 },
        { id: 'eo_yeongdam', side: 'player', x: 3, y: 2 },
        { id: 'song_hurip',  side: 'player', x: 2, y: 3 },
        { id: 'tgt_boat',    side: 'enemy', x: 10, y: 3, uid: 'tA', lv: 6, mult: 0.55, dummy: true },
        { id: 'tgt_boat',    side: 'enemy', x: 9,  y: 6, uid: 'tB', lv: 6, mult: 0.55, dummy: true },
        { id: 'tgt_boat',    side: 'enemy', x: 9,  y: 1, uid: 'tC', lv: 6, mult: 0.55, dummy: true },
        { id: 'drill_jeong', side: 'enemy', x: 11, y: 8, uid: 'tJ', lv: 7, mult: 0.6 },
      ],
      treasures: [],
    },
    hansan: {
      title: '한산도 대첩',
      autoLevel: true, enemyBoost: { hard: 0.96 },   // 조조전식: 적 레벨 = 아군 평균 −2(잡병)/+2(장수)/+4(대장)
      date: '1592년(선조 25) 음력 7월 8일',
      image: 'assets/maps/hansan.png',
      w: 18, h: 18,
      grid: ["LLLLLLLLLDDDDDDDDD", "LLLLLLLLSDRDDLLLDD", "LLLLLLLLSSDSLLLLLD", "LLLLLLLLRSSLLLLLLD", "LLLLLLLSSSSSLLLLLD", "LLLLLLSSRSSRLLLLLD", "LLLLLRDRSRDLLLLLRD", "LLLRPDDSSSDDSLLRDD", "LDDDDDDDDDRDDDDDDD", "DDDDDDDDDDDDDRDDDD", "DDDDDDDDDDDDDDDDDD", "DDDDRRDDLDDDDDDDDD", "DDRRLLLDDDDDDDDDDD", "DLLLLLLLDDDDDDDDDD", "DLLLLLLLDDDDDDDDDD", "DLLLLLLDDDDDDDDDDD", "DLLLLLRDDDDDDDDDDD", "DDDRDDDDDDDDDDDDDD"],
      // 견내량: 좁고 암초 많은 물길
      narrow: { x0: 6, y0: 0, x1: 12, y1: 7, name: '견내량' },
      turnLimit: 18, earlyTurn: 12,
      weather: '맑음',
      units: [
        // 아군
        { id: 'yi_sunsin',   side: 'player', x: 10, y: 14 },
        { id: 'yi_eokgi',    side: 'player', x: 12, y: 14 },
        { id: 'eo_yeongdam', side: 'player', x: 9,  y: 15 },
        { id: 'jeong_un',    side: 'player', x: 10, y: 12 },
        { id: 'gwon_jun',    side: 'player', x: 13, y: 15 },
        { id: 'yi_eonryang', side: 'player', x: 11, y: 13 },
        { id: 'song_hurip',  side: 'player', x: 9,  y: 11 },
        // 우군
        { id: 'won_gyun',    side: 'ally',   x: 7,  y: 10 },
        { id: 'joseon_ally', side: 'ally',   x: 6,  y: 10, uid: 'ally2' },
        // 적군 (한 부대 = 배 여러 척)
        { id: 'wakisaka',    side: 'enemy',  x: 11, y: 1 },
        { id: 'jp_cmd_big',  side: 'enemy',  x: 12, y: 0, uid: 'e1' },
        { id: 'jp_cmd_big',  side: 'enemy',  x: 10, y: 3, uid: 'e2' },
        { id: 'jp_cmd_big',  side: 'enemy',  x: 14, y: 0, uid: 'e3' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 9,  y: 1, uid: 'e4' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 9,  y: 5, uid: 'e5' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 10, y: 0, uid: 'e6' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 12, y: 1, uid: 'e7' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 8,  y: 6, uid: 'e8' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 10, y: 6, uid: 'e9' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 16, y: 0, uid: 'e10' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 17, y: 1, uid: 'e11' },
      ],
      treasures: [
        { x: 15, y: 10, item: '지자총통', hint: '동쪽 바위섬 아래 바다에 무언가 가라앉아 있다는 소문' },
        { x: 3,  y: 17, item: '인삼차', hint: '한산섬 남쪽 여울에 어부가 무언가를 숨겼다는 소문' },
      ],
      lureTrigger: { dist: 3, autoTurn: 6 },
      win: '와키자카 부대 격파(또는 적 전멸)',
      lose: '이순신 퇴각 / 18턴 초과',
      bonus: ['견내량 밖 넓은 바다로 적을 끌어내기', '12턴 안에 승리', '숨은 보물 찾기'],
    },
  };

  /* ── 낱말 뜻 (대사 속 [낱말]을 누르면 보임) ── */
  D.glossary = {
    '판옥선': '조선 수군의 주력 전투선. 갑판 위에 한 층을 더 올려 크고 튼튼하며, 여러 문의 화포를 실었다.',
    '거북선': '판옥선에 둥근 덮개를 씌우고 쇠못을 박은 돌격선. 적이 배에 올라타지 못하게 막았다.',
    '견내량': '거제도와 통영 사이의 좁은 바닷길. 물살이 세고 암초가 많다.',
    '학익진': '학이 날개를 편 것처럼 반원으로 벌려 적을 감싸고 한꺼번에 포를 쏘는 진형.',
    '총통': '조선의 화포. 크기에 따라 천자·지자·현자·황자총통 등이 있었다.',
    '수륙병진': '육군과 수군이 함께 나아가는 작전. 일본은 바닷길로 군량을 날라 육군과 함께 북쪽으로 올라가려 했다.',
    '안택선': '일본 수군의 큰 배(아타케부네). 병사를 많이 싣고 가까이 붙어 싸웠다.',
    '등선육박': '적의 배에 올라타 칼과 창으로 싸우는 방식. 일본 수군이 잘하던 전술.',
    '전라좌수사': '전라도 왼쪽(동쪽) 바다를 지키는 수군의 으뜸 장수. 본영은 여수에 있었다.',
    '장계': '지방의 신하가 임금에게 올리는 보고서. 이순신은 전투마다 장계를 올렸다.',
    '제해권': '바다를 마음대로 오가며 다스릴 수 있는 힘.',
    '척후': '적의 움직임을 미리 살피는 일. 또는 그 일을 하는 사람이나 배.',
    '대간': '임금과 관리의 잘못을 따지고 바로잡는 벼슬아치(사헌부·사간원).',
    '관할': '맡아서 다스리는 범위. 전라좌수사는 전라도 동쪽 바다를 맡았다.',
    '행재소': '임금이 궁궐을 떠나 머무는 임시 거처.',
    '정헌대부': '정2품 벼슬의 품계. 한산도의 공으로 이순신이 오른 자리.',
    '천거': '어떤 사람을 쓸 만하다고 윗사람에게 추천하는 일.',
  };

  /* ── 대본 ── who: 장수 id 또는 'narr'(해설), side: L/R ── */
  D.scenes = {
    // ── 3부 1592 · 한산도 장 (스토리 바이블 v1.0 장면 1~7) ──
    prologue: [
      { card: '1591년(선조 24) 2월 · 한양 궁궐', bg: 'court', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '일본의 움직임이 수상하다는 보고가 잇따르던 때. 조정은 남쪽 바다를 맡길 장수를 찾고 있었다.' },
      { who: 'yu_seongryong', side: 'R', text: '전하, 정읍현감 이순신을 [전라좌수사]로 삼으소서.' },
      { who: 'seonjo', side: 'L', text: '정읍현감을 수사로? 일곱 단계를 건너뛰는 일이오. [대간]들이 가만있지 않을 것이오.' },
      { who: 'yu_seongryong', side: 'R', text: '반대하는 말이 많은 줄 압니다. 허나 신이 그에게서 본 것은 벼슬의 높낮이가 아니라 사람됨이었습니다.' },
      { who: 'seonjo', side: 'L', text: '……경이 그토록 믿는다면. 허나 일이 잘못되면, 그 허물은 경의 몫이오.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 부디… 내 눈이 틀리지 않았기를.' },
      { who: 'narr', text: '【사료】 이순신은 1591년 2월, 일곱 단계를 뛰어넘어 전라좌수사가 되었다. 반대하는 신하가 많았다.' },

      { card: '1592년 4월 · 여수 전라좌수영, 밤', bg: 'base_night', tag: '사건: 사료 · 일기: 각색' },
      { who: 'narr', text: '4월 13일, 일본군이 부산에 상륙했다. 며칠 뒤 부산진과 동래성이 무너졌다는 [공문]이 여수에 닿았다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 부산이 [함락]되었다 한다. 분하고 원통한 마음을 이길 수 없다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 쓸 만한 배가 몇 척인가. 화살은, 군량은… 셈을 하고 또 해도 잠이 오지 않는다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 아산의 어머님은 무사하실까. 이 소식을 들으시면 얼마나 마음을 졸이실지.' },
      { who: 'mother', side: 'R', text: '(회상) 얘야, 나랏일을 맡았으면 집 걱정은 접어 두거라. 그것이 이 어미를 위하는 길이다.' },

      { card: '1592년 4월 말 · 여수 전라좌수영', bg: 'base', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '경상우수사 원균이 보낸 율포권관 이영남이 흙투성이가 되어 달려왔다.' },
      { who: 'yi_yeongnam', side: 'R', text: '영감! 적이 너무 많아… 경상우수영은 배를 스스로 가라앉혔습니다. 남은 배는 몇 척뿐입니다. 부디 구해 주십시오!' },
      { who: 'yi_sunsin', side: 'L', text: '……배를, 가라앉혔다고?' },
      { who: 'narr', text: '몇몇 장수들이 말렸다. "경상도 바다는 우리 [관할]이 아닙니다. 조정의 명 없이 경계를 넘으면 죄가 될 수 있습니다. 우리가 비운 사이 전라도 바다는 누가 지킵니까."' },
      { who: 'song_hurip', side: 'R', text: '적은 경계를 가리지 않습니다! 경상도가 무너지면 다음은 전라도입니다!' },
      { who: 'jeong_un', side: 'R', text: '사또. 적을 치는 데 이 도, 저 도가 어디 있습니까. 지금 때를 늦추면, 뒷날 후회해도 소용없습니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……정 [만호]의 말이 옳소. 허나 무턱대고 나가지는 않겠소. 배와 군량과 물길을 다 갖춘 뒤에 나간다.' },
      { who: 'yi_sunsin', side: 'L', text: '모두 들으시오. 우리는 남의 바다를 구하러 가는 것이 아니오. 이 나라의 바다를 지키러 가는 것이오.' },
      { who: 'yi_yeongnam', side: 'R', text: '(고개를 숙이며) ……고맙습니다, 영감. 이 은혜는 잊지 않겠습니다.' },
      { who: 'narr', text: '【사료】 원균은 배를 가라앉히고 이순신에게 구원을 청했다. 정운과 송희립 등이 출전을 강하게 주장했고, 이순신은 5월 4일 함대를 이끌고 나아갔다.' },

      { card: '1592년 4월 30일 새벽 · 비 내리는 한양', bg: 'flee', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '같은 무렵, 북쪽에서는 일본군이 충주를 지나 한양으로 다가오고 있었다. 임금은 비 내리는 새벽에 궁궐을 떠났다.' },
      { who: 'refugee', side: 'R', text: '임금님이 우리를 두고 가신다! 우리는 어찌하란 말이오!' },
      { who: 'seonjo', side: 'L', text: '(속마음) ……들린다. 저 원망이. 허나 임금이 사로잡히면 나라가 끝난다. 끝나는 것이다…' },
      { who: 'yu_seongryong', side: 'R', text: '전하, 지금은 [옥체]를 [보전]하시는 것이 나라를 지키는 길입니다.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 허나 저 울음소리를… 나는 평생 잊지 못하리라.' },
      { who: 'narr', text: '【사료】 선조는 4월 30일 한양을 떠나 평양을 거쳐 압록강 가 의주까지 피란했다. 이 무렵 한양의 궁궐들이 불탔다.' },

      { card: '1592년 6월 · 당항포 해전 뒤', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '5월 7일 옥포에서 조선 수군은 첫 승리를 거두었다. 6월에는 전라우수사 이억기도 합류해 당포·당항포에서 잇따라 이겼다.' },
      { who: 'narr', text: '그러나 첫 승리 때부터, 원균과 이순신 사이에는 [장계]를 둘러싼 앙금이 쌓이고 있었다.' },
      { who: 'yi_unryong', side: 'R', text: '수사 영감, 오늘의 승리는 끝까지 바다를 버리지 않은 우리 경상 수군의 것이기도 합니다.' },
      { who: 'won_gyun', side: 'R', text: '그렇지! 배는 적었어도 누구보다 먼저 적진에 뛰어들었다. 이 수사, 이번 장계는 함께 올립시다.' },
      { who: 'yi_sunsin', side: 'L', text: '본 대로, 센 대로 올리겠소. 누가 몇 척을 깨뜨렸는지 거짓 없이.' },
      { who: 'won_gyun', side: 'R', text: '……무슨 뜻이오? 내 공을 깎겠다는 말이오?' },
      { who: 'yi_sunsin', side: 'L', text: '공을 깎자는 것이 아니오. 임금께 올리는 글에는 한 치의 틀림도 있어서는 안 된다는 것이오.' },
      { who: 'yi_eokgi', side: 'R', text: '두 분 영감. 적은 저 바다에 있습니다. 우리끼리 날을 세울 때가 아닙니다.' },
      { who: 'won_gyun', side: 'R', text: '(돌아서며) 흥. 두고 보시오. 이 바다에서 누가 더 큰 공을 세우는지.' },
      { who: 'narr', text: '【사료】 장계(임금께 올리는 보고)를 둘러싸고 두 사람 사이에 공로 다툼이 생겼다고 전한다. 그러나 원균도 1592년의 여러 해전에 함께 나가 싸웠다.' },

      { card: '1592년 6월 말 · 압록강 가, 의주 행재소', bg: 'uiju', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'narr', text: '의주의 [행재소]. 임금은 명나라에 구원을 청하며 하루하루를 버티고 있었다. 그때 남쪽 바다에서 장계가 올라왔다.' },
      { who: 'seonjo', side: 'L', text: '옥포… 당포… 당항포… 왜선을 수십 척씩 불태웠다고? 하하… 하늘이 아직 조선을 버리지 않았구나!' },
      { who: 'yu_seongryong', side: 'R', text: '이순신입니다, 전하. 남쪽 바다가 지켜지는 한, 적은 바닷길로 군량을 나르지 못합니다.' },
      { who: 'seonjo', side: 'L', text: '……그렇군. 그렇지. (잠시 말이 없다) 짐이 버리고 떠난 땅을, 이름도 없던 현감이 지키고 있구나.' },
      { who: 'seonjo', side: 'L', text: '백성들은 이제 무어라 하겠는가. 도망친 임금과… 바다를 지킨 장수를.' },
      { who: 'yu_seongryong', side: 'R', text: '전하……?' },
      { who: 'seonjo', side: 'L', text: '아니다. 상을 내리라. 크게. (작게) ……크게.' },
      { who: 'narr', text: '【각색】 선조의 속마음은 사료에 그대로 적혀 있지 않다. 훗날 선조가 이순신을 의심하게 되는 과정을 이해하기 위해 상상해 본 장면이다.' },

      { card: '1592년 7월 · 일본 수군 진영', bg: 'jp_camp', tag: '적의 시선 · 각색' },
      { who: 'wakisaka', side: 'R', text: '용인에서는 조선군 수만을 흩었다. 바다라고 다를 것 없다. 조선 수군이 몇 번 이겼다지만, 운이 좋았을 뿐이다.' },
      { who: 'wakisaka', side: 'R', text: '내가 끝을 내겠다. 그래야 육지의 군사들이 굶지 않는다.' },

      { card: '1592년 7월 7일 저녁 · 당포', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '섬의 목동 김천손이 달려와 알렸다. "견내량에 왜선 70여 척이 머물러 있습니다!"' },
      { who: 'yi_sunsin', side: 'L', text: '견내량이라… 모두 모여 주시오. 내일 싸움을 의논합시다.' },
      { who: 'won_gyun', side: 'R', text: '적이 코앞에 있소! 날이 밝는 대로 쳐들어갑시다. 이번에는 내가 앞장서겠소. 공을 혼자 차지하려 들지 마시오.' },
      { who: 'yi_eokgi', side: 'R', text: '원 영감, 앞장서는 것은 좋습니다만… 먼저 물길을 아는 분의 말씀을 들어 보시지요.' },
      { who: 'eo_yeongdam', side: 'R', text: '[견내량]은 물길이 좁고 암초가 많습니다. 큰 [판옥선]끼리 부딪히기 쉽고, 마음대로 돌 수도 없습니다.' },
      { who: 'eo_yeongdam', side: 'R', text: '게다가 적이 불리해지면 곧장 뭍으로 올라 달아날 겁니다.' },
      { who: 'yi_sunsin', side: 'L', text: '(어떻게 싸울 것인가…)' },
    ],
    planLure: [
      { who: 'yi_sunsin', side: 'L', text: '좁은 곳에서는 우리 포가 힘을 못 쓰오. 판옥선 몇 척으로 적을 꾀어, 넓은 한산도 앞바다로 끌어냅시다.' },
      { who: 'yi_sunsin', side: 'L', text: '적이 따라 나오면, 모든 배가 [학익진]을 펼쳐 한꺼번에 친다.' },
      { who: 'yi_eokgi', side: 'R', text: '좋습니다. 전라우수영 배들도 날개 한쪽을 맡겠습니다.' },
      { who: 'narr', text: '【사료】 실제로 이순신은 이 작전을 골랐습니다. (「견내량파왜병장」)' },
      { who: 'narr', text: '1592년 7월 8일 아침. 한산도 앞바다.' },
    ],
    planCharge: [
      { who: 'yi_sunsin', side: 'L', text: '좋소. 날이 밝는 대로 곧장 견내량으로 들어가 적을 친다.' },
      { who: 'eo_yeongdam', side: 'R', text: '…사또, 배들이 서로 부딪히지 않게 조심하셔야 합니다. 적도 이미 우리를 눈치챘을 겁니다.' },
      { who: 'narr', text: '【가상】 실제 이순신은 이 길을 고르지 않았습니다. 이번 전투는 적이 처음부터 경계하며 움직입니다. 그래도 넓은 바다로 물러나 싸우면 이길 수 있습니다.' },
      { who: 'narr', text: '1592년 7월 8일 아침. 한산도 앞바다.' },
    ],
    battleStart: [
      { who: 'yi_sunsin', side: 'L', plan: 'lure', text: '적은 북쪽 견내량에 숨어 있다. 판옥선 몇 척이 앞으로 나가 적을 꾀어 오라. 송희립은 척후로 적의 움직임을 살펴라.' },
      { who: 'jeong_un', side: 'R', plan: 'lure', text: '제가 앞장서겠습니다. 적이 따라 나오면 곧장 물러나겠습니다!' },
      { who: 'narr', plan: 'lure', text: '【작전】 아군이 적에게 3칸 안으로 다가가면 적이 쫓아 나옵니다. 판옥선은 사거리 2~3칸이라 바로 붙은 적에게는 반격하지 못합니다. 거리를 두고, 넓은 바다에서 적을 여러 척이 둘러싸세요(포위 사격 +25%).' },
      { who: 'yi_sunsin', side: 'L', plan: 'charge', text: '적은 북쪽 견내량에 있다. 기다리지 않는다. 물길로 곧장 들어가 친다!' },
      { who: 'narr', plan: 'charge', text: '【작전】 적이 처음부터 움직입니다. 좁은 물길 안에서는 포격이 약해지니(−25%), 서로 떨어지지 말고 둘러싸이지 않게 조심하세요.' },
    ],
    lured: [
      { who: 'wakisaka', side: 'R', text: '조선 배가 몇 척 안 된다! 모두 쫓아라! 바다 위에서 단숨에 꺾어 주겠다!' },
      { who: 'eo_yeongdam', side: 'L', text: '적이 미끼를 물었습니다! 물러나면서 넓은 바다로 끌어내십시오!' },
    ],
    lureAuto: [
      { who: 'wakisaka', side: 'R', text: '언제까지 기다릴 셈이냐. 우리가 먼저 나가 쓸어버린다!' },
    ],
    narrowWarn: [
      { who: 'eo_yeongdam', side: 'R', text: '사또, 좁은 물길 안에서는 포를 제대로 쏠 수 없습니다(포격 −25%). 넓은 바다로 나가 싸우시지요.' },
    ],
    hakik: [
      { who: 'yi_sunsin', side: 'L', text: '지금이다! 학익진을 펼쳐라!' },
      { who: 'narr', text: '【학익진】 배들이 학의 날개처럼 반원으로 벌려 적을 감싼다. 둘러싸인 적에게 여러 배가 한꺼번에 포를 쏠 수 있다. (적 둘레 3칸 안에 아군 3부대 이상이면 「포위 사격」 +25%)' },
    ],
    bossLow: [
      { who: 'wakisaka', side: 'R', text: '이, 이런 싸움은 처음이다… 물러나라! 살아남은 배는 김해로 돌아간다!' },
    ],
    victory: [
      { who: 'narr', text: '와키자카는 겨우 빠져나가 김해 쪽으로 물러났다. 배를 잃은 일본 병사 400여 명은 가까운 한산섬에 올라가 갇혔다가, 뒤에 뗏목을 엮어 겨우 빠져나갔다. 일본 함대는 크게 무너졌다.' },
      { who: 'gwon_jun', side: 'R', text: '적의 [층각대선]을 한 척 사로잡았습니다!' },
      { who: 'jeong_un', side: 'R', text: '바다가 우리 것이 되었습니다, 사또!' },
      { who: 'yi_sunsin', side: 'L', text: '아직 끝이 아니다. 남해 곳곳에 적이 남아 있으니, 쉬지 말고 채비하라.' },
    ],
    // ── 장면 8~10 (승리 뒤) ──
    after: [
      { card: '1592년 7월 8일 해 질 녘 · 한산섬 앞바다', bg: 'after', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '해가 지도록 한산섬 앞바다에는 불타는 왜선의 연기가 남아 있었다.' },
      { who: 'song_hurip', side: 'R', text: '사또! 적선 마흔일곱 척을 깨뜨리고 열두 척을 사로잡았습니다! 대승입니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……우리 쪽은.' },
      { who: 'song_hurip', side: 'R', text: '(머뭇거리며) 전사한 군사와 다친 군사가… 있습니다. 배는 한 척도 잃지 않았습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '이름을 하나도 빠짐없이 적어 오너라. 장계에 올릴 것이다. 그 집에 쌀과 베를 보내도록 하라.' },
      { who: 'jeong_un', side: 'R', text: '사또, 이 기세라면 부산에 웅크린 적의 본진까지 칠 수 있습니다. 그때도 제가 맨 앞에 서겠습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '정 만호는 늘 맨 앞이구려. ……몸을 아끼시오. 그대 같은 사람은 다시 얻기 어렵소.' },
      { who: 'won_gyun', side: 'R', text: '(다가와서) 이 수사. ……오늘은 그대 계책이 옳았소. 좁은 데서 싸웠다면 우리 배도 성치 못했겠지.' },
      { who: 'yi_sunsin', side: 'L', text: '경상 수군이 날개 한쪽을 맡아 준 덕이오.' },
      { who: 'won_gyun', side: 'R', text: '흥, 말은 잘하는구려. 허나 이번 장계에는 내 배가 깨뜨린 수도 똑바로 적으시오.' },
      { who: 'yi_sunsin', side: 'L', text: '늘 그래 왔듯, 본 대로 적겠소.' },
      { who: 'narr', text: '두 사람 사이의 골은, 승리로도 메워지지 않았다.' },

      { card: '1592년 7월 8일 밤 · 진중', bg: 'camp_night', tag: '이 무렵 『난중일기』는 전해지지 않음 · 각색' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 한산 바다에서 크게 이겼다. 몸은 고단한데 잠이 오지 않는다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 오늘 바다에 잠든 군사들의 얼굴이 하나하나 떠오른다. 이긴 날에도 잃는 것이 있다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 어머님께 편지를 써야겠다. 이겼다는 말보다, 평안하시냐는 말을 먼저 쓰리라.' },
      { who: 'mother', side: 'R', text: '(회상) 내 걱정은 말거라. 너는 나라의 장수다. 부끄럽지 않게만 싸우거라.' },
      { who: 'yi_sunsin', side: 'L', text: '……예, 어머님.' },
      { who: 'narr', text: '이튿날, 탐망선이 새 소식을 가져온다. 이순신의 바다는, 아직 길었다.' },
    ],
    defeat: [
      { who: 'narr', text: '조선 수군이 물러났다… 다시 도전해 보자.' },
    ],
  };

  /* ── 사료 카드 ── */
  /* ── 전투 연습(튜토리얼) ── 조조전 첫 장처럼 실제 전투 안에서 하나씩 해 보게 함 */
  D.tutorialIntro = [
    { card: '1592년 4월 12일 · 여수 전라좌수영 앞바다', bg: 'base', tag: '사건: 『난중일기』 · 조련 장면: 각색' },
    { who: 'narr', text: '임진왜란이 일어나기 하루 전. 이순신은 새로 만든 거북선에서 지자포·현자포를 쏘아 보며 수군을 [조련]하고 있었다.' },
    { who: 'yi_sunsin', side: 'L', text: '오늘은 과녁배를 놓고 실전처럼 조련한다. 송희립, 장수들에게 싸우는 법을 차근차근 일러 주어라.' },
    { who: 'song_hurip', side: 'R', text: '예, 사또. 정운 만호가 날랜 배로 왜선 흉내를 내기로 했습니다. 하나씩 따라 해 보시지요.' },
  ];
  // type: info(다음 버튼) / select·move·cmd·target·strat(정해진 것만 누를 수 있음) / button(윗줄 아이콘) / turn(다음 턴까지 기다림) / free(자유)
  D.tutorial = [
    { type: 'info', text: '여기가 전장입니다. 한 칸에 배 한 부대가 섭니다. 파란 깃발은 우리 수군, 빨간 깃발은 과녁배와 가상 왜선입니다.' },
    { type: 'info', text: '위쪽 줄에는 지금 턴, 고른 부대의 능력, 마우스를 올린 칸의 지형이 나옵니다.' },
    { type: 'select', uid: 'yi_sunsin', text: '먼저 이순신의 배(★)를 눌러 고르세요.' },
    { type: 'move', uid: 'yi_sunsin', cell: { x: 8, y: 3 }, text: '파랗게 칠해진 칸이 이번에 갈 수 있는 곳입니다. ★칸으로 옮기세요. 작은 빨간 삼각형이 있는 칸은 적 차례에 공격받을 수 있는 칸이에요.' },
    { type: 'cmd', label: '공격', text: '배를 옮기면 명령 창이 뜹니다. 「공격」을 고르세요.' },
    { type: 'target', uid: 'tA', text: '빨간 칸이 공격이 닿는 곳입니다. 판옥선은 화포라서 2~3칸 떨어진 적을 칩니다. 과녁배(★)에 마우스를 올려 예상 피해·명중률을 보고, 누르세요.' },
    { type: 'info', text: '과녁배가 맞받아 쏘았지요? 이것이 「반격」입니다. 공격받은 쪽도 사거리 안이면 80% 힘으로 되받아칩니다. 행동을 마친 배는 어둡게 바뀝니다.' },
    { type: 'select', uid: 'yi_eonryang', text: '이번에는 거북선입니다. 이언량의 배(★)를 고르세요.' },
    { type: 'move', uid: 'yi_eonryang', cell: { x: 9, y: 5 }, text: '거북선은 적에게 바짝 붙어(1칸) 들이받습니다. ★칸으로 옮기세요.' },
    { type: 'cmd', label: '공격', text: '「공격」을 고르세요.' },
    { type: 'target', uid: 'tB', text: '과녁배(★)를 들이받으세요. 거북선은 덮개가 있어 반격을 맞아도 덜 다칩니다.' },
    { type: 'info', text: '배마다 잘하는 것이 다릅니다. 판옥선 화포는 멀리서 일본 배에 강하고, 일본 배는 가까이 붙어 올라타는 싸움에 강합니다. 그래서 판옥선은 거리를 지키는 것이 중요해요.' },
    { type: 'select', uid: 'eo_yeongdam', text: '이제 책략을 써 봅시다. 어영담의 배(★)를 고르세요.' },
    { type: 'move', uid: 'eo_yeongdam', cell: { x: 6, y: 1 }, text: '★칸으로 옮기세요.' },
    { type: 'cmd', label: '책략', text: '「책략」을 고르세요. 책략은 책략력(MP)을 써서 쓰는 꾀입니다.' },
    { type: 'strat', name: '화공', text: '「화공」을 고르세요. 불화살로 나무배를 태웁니다. 지력이 높을수록 강해요.' },
    { type: 'target', uid: 'tC', text: '북쪽 과녁배(★)를 고르세요. 책략은 반격을 받지 않습니다.' },
    { type: 'button', id: 'btnDanger', text: '윗줄의 「危」 단추를 누르면 적이 다음 차례에 닿을 수 있는 범위가 빨갛게 보입니다. 눌러 보세요.' },
    { type: 'info', text: '남동쪽의 정운 배가 노릴 수 있는 범위가 보이지요? 위험한 칸을 피해 서는 것이 바다 싸움 작전의 기본입니다. 다시 누르면 꺼집니다.' },
    { type: 'select', uid: 'song_hurip', text: '마지막으로 송희립(척후선)을 고르세요.' },
    { type: 'cmd', label: '대기', anyMove: true, text: '아무 칸으로나 옮긴 뒤 「대기」를 고르세요. 싸우지 않고 그 자리에서 행동을 마치는 명령입니다.' },
    { type: 'turn', text: '모든 배가 움직이면 저절로 적 차례가 됩니다(직접 끝내려면 「終」). 정운의 가상 왜선이 어떻게 움직이는지 지켜보세요.' },
    { type: 'info', text: '적 차례가 끝나고 2턴이 되었습니다. 다친 배는 북쪽의 「포구」 칸에 서면 매 턴 병력이 15%씩 돌아옵니다. 지형마다 능력도 90~110%로 바뀌니, 위쪽 지형 칸을 보세요.' },
    { type: 'info', text: '적에게 마지막 한 방(마무리 공격)을 한 장수가 경험치를 가장 많이 얻습니다(4배). 누구에게 마무리를 맡길지 생각하는 것도 작전입니다.' },
    { type: 'free', text: '이제 혼자 해 보세요. 남은 과녁배와 정운의 가상 왜선을 모두 부수면 조련이 끝납니다. 막히면 「鑑」(도감)에 규칙이 있습니다.' },
  ];
  D.tutorialEnd = [
    { who: 'jeong_un', side: 'R', text: '허허, 제 배가 졌습니다! 사또, 장수들 솜씨가 이만하면 왜적이 와도 두렵지 않겠습니다.' },
    { who: 'yi_sunsin', side: 'L', text: '방심하지 마라. 바다는 오늘처럼 잔잔하지 않을 것이다. ……(속마음) 부산 쪽 소식이 끊긴 지 오래다. 무언가 오고 있다.' },
    { who: 'narr', text: '바로 다음 날인 4월 13일, 일본군이 부산 앞바다에 나타났다. 임진왜란의 시작이었다.' },
  ];
  D._drillCard = {
    title: '실제 역사는? — 전쟁 직전의 준비',
    lines: [
      '『난중일기』 1592년 2월 8일: 거북선에 쓸 돛베 29필을 받았다.',
      '3월 27일: 거북선에서 대포 쏘기를 시험했다. 4월 12일: 식사 후 배를 타고 거북선에서 지자포·현자포를 쏘아 보았다.',
      '바로 다음 날인 4월 13일 일본군이 부산에 쳐들어왔다(임진왜란).',
      '거북선은 바로 첫 출전에 쓰이지 않고, 5월 29일 사천 해전에서 처음 싸웠다.',
      '이순신은 전쟁 전에도 배를 고치지 않은 군관을 벌주는 등 준비를 엄격하게 챙겼다(『난중일기』 1592년 1월 16일).',
    ],
    game: '게임 속 각색: 과녁배·가상 왜선 조련과 장수들의 대사는 연습을 위해 만든 장면입니다.',
    source: '출처: 이순신 『난중일기』(1592년 1·2·3·4월 기사) 요약',
  };
  D.sourceCards = {
    hansan: {
      title: '실제 역사는? — 한산도 대첩',
      lines: [
        '때: 1592년(선조 25) 음력 7월 8일(양력 8월 14일), 곳: 한산섬 앞바다',
        '조선: 이순신·이억기의 전라도 수군 48척에 원균의 배 7척이 합류해 55척(56척이라는 기록도 있음)',
        '일본: 와키자카가 이끈 73척(큰 배 36, 중간 배 24, 작은 배 13)',
        '작전: 판옥선 5~6척으로 견내량의 적을 꾀어내고, 넓은 바다에서 학익진으로 포위해 화포로 공격',
        '결과: 적선 47척 격파, 12척 나포. 조선은 전사자·부상자가 있었지만 잃은 배는 없었다. 와키자카는 김해 쪽으로 물러났다.',
        '의의: 일본의 수륙병진 계획이 무너지고 조선이 남해 바닷길을 지켰다. 진주성·행주 싸움과 함께 임진왜란 3대첩으로 꼽힌다.',
        '이틀 뒤(7월 10일) 안골포에서도 구키·가토의 수군을 물리쳤다.',
      '이 장에서 알 수 있는 것: 임금이 한양을 떠난 뒤에도 남쪽 바다를 지킨 수군이 나라를 버티게 했다. 함께 싸운 장수들 사이에도 공로와 보고(장계)를 둘러싼 갈등이 있었다.',
      ],
      game: '게임 속 각색: 한 부대는 배 여러 척을 뜻합니다. 장수 능력치, 숨은 보물, ✦표시 책략(해무·용머리연기)은 게임을 위해 만든 것입니다. 실제로 적을 꾀어낸 것은 판옥선 5~6척이었습니다.',
      source: '출처: 한국민족문화대백과사전 「한산도대첩」「이순신」「송희립」, 이순신 「견내량파왜병장」(장계) 요약. 인물의 대사와 속마음은 각색입니다.',
    },
  };

  /* ── 퀴즈 ── */
  D.sourceCards.drill = D._drillCard;
  D.quiz = {
    hansan: [
      { q: '1591년, 정읍현감이던 이순신을 전라좌수사로 추천(천거)한 재상은?', a: ['유성룡', '원균', '권율'], ok: 0, reward: '인삼차', why: '유성룡이 추천했고, 이순신은 일곱 단계를 뛰어넘어 전라좌수사가 되었습니다. 반대하는 신하가 많았습니다.' },
      { q: '1592년 7월 7일, 견내량에 일본 배가 머문다는 소식을 이순신에게 알린 사람은?', a: ['유성룡', '원균', '목동 김천손'], ok: 2, reward: '군량', why: '당포에 머물던 조선 수군에게 섬 목동 김천손이 와서 알렸다고 장계에 적혀 있습니다.' },
      { q: '이순신이 견내량에서 곧바로 싸우지 않은 까닭으로 가장 알맞은 것은?', a: ['일본 배가 너무 빨라서 따라잡을 수 없어서', '물길이 좁고 암초가 많아 판옥선이 움직이기 어렵고, 불리해진 적이 뭍으로 달아날 수 있어서', '조선 수군의 화포가 모두 젖어서'], ok: 1, reward: '인삼차', why: '좁은 곳에서는 큰 판옥선이 서로 부딪히고 포를 제대로 쏘기 어려웠습니다. 그래서 판옥선 5~6척으로 적을 넓은 바다로 꾀어냈습니다.' },
      { q: '학익진이 강한 까닭은?', a: ['배를 한 줄로 세워 적의 길을 막기 때문에', '반원으로 적을 감싸 여러 배가 한꺼번에 한 곳에 포를 쏠 수 있기 때문에', '적의 배에 올라타 싸우기 쉽기 때문에'], ok: 1, reward: '군량', why: '학의 날개처럼 벌려 둘러싸면, 가운데 갇힌 적에게 여러 방향에서 동시에 포를 쏠 수 있습니다. 게임의 「포위 사격」이 이것입니다.' },
      { q: '한산도 대첩의 결과로 알맞은 것은?', a: ['조선 수군 55척 가운데 절반을 잃었다', '일본의 수륙병진 계획이 무너지고 조선이 남해 바닷길을 지켰다', '일본 수군이 서해까지 올라가 한양에 군량을 날랐다'], ok: 1, reward: '군량', why: '적선 47척을 격파하고 12척을 사로잡아, 바닷길로 군량을 나르려던 일본의 계획이 무너졌습니다.' },
    ],
  };


  /* ══════════ 2장: 안골포 해전 (2026-12-14 추가) ══════════ */
  // 지형: 뭍에 선 부대(해안 조총대)용 이동 비용
  for (const k of Object.keys(D.terrain)) D.terrain[k].cost.land = k === 'L' ? 1 : 99;
  D.terrainFit.jp_land = { L: 115 };
  D.classes.jp_gun = { name: '해안 조총대', line: ['해안 조총대'], family: 'jp_land', size: 'land', move: 0, range: [1, 2], atkType: 'gun', hp: [74, 3.5], grade: 'BCACB', weapon: '조총', armor: '토성', mod: { atk: 0.95, def: 1.1, spi: 0.7, agi: 0.9, mor: 1.0 }, strat: [] };
  Object.assign(D.affinity.cannon, { jp_land: 1.0 }); Object.assign(D.affinity.ram, { jp_land: 0.6 }); Object.assign(D.affinity.arrow, { jp_land: 0.9 });
  Object.assign(D.affinity.gun, { jp_big: 1, jp_mid: 1, jp_small: 1 });
  D.items['토성'] = { kind: 'gear', base: 5, per: 4 };
  D.items['쌍룡검'] = { kind: 'acc', only: ['yi_sunsin'], bonus: { atk: 6, mor: 8 }, desc: '✦보물(장신구). 이순신 전용. 공격 +6, 사기 +8. 한산도에서 12턴 안에 이기면 얻는다.' };
  D.items['노획 조총'] = { kind: 'acc', bonus: { atk: 4, agi: 6 }, desc: '✦보물(장신구). 권준이 적의 큰 배를 사로잡아 얻은 조총. 공격 +4, 순발 +6.' };
  D.items['천자총통'] = { kind: 'weapon', treasure: true, families: ['panok'], base: 16, per: 3, desc: '보물(최대 9레벨). 판옥선 계열 무기. 조선 화포 가운데 가장 큰 것.' };

  Object.assign(D.officers, {
    na_daeyong: { name: '나대용', cls: 'gungwan', lv: 10, st: [66, 84, 74, 64, 72], portrait: 'p_na_daeyong', note: '군관. 배 만드는 솜씨가 뛰어나 거북선 건조에 힘을 보탰다.' },
    kuki: { name: '구키 요시타카', cls: 'jp_big', lv: 14, st: [80, 82, 86, 64, 74], portrait: 'p_kuki', note: '일본 수군 장수. 오래 바다에서 싸운 노련한 장수로, 한산도 패전 뒤 안골포에 들어가 버텼다.', boss: true, role: 'boss' },
    kato: { name: '가토 요시아키', cls: 'jp_big', lv: 13, st: [84, 66, 78, 70, 72], portrait: 'p_kato', note: '일본 수군 장수. 구키와 함께 42척을 이끌고 안골포에 머물렀다.', role: 'officer' },
    jp_gunner: { name: '해안 조총대', cls: 'jp_gun', lv: 10, role: 'grunt', st: [70, 40, 66, 58, 58], portrait: 'p_ashigaru', note: '✦게임 각색: 포구 양쪽 벼랑 위에서 조총을 쏘는 부대. 움직이지 않는다.' },
    eokgi_fleet: { name: '전라우수영 판옥선대', cls: 'suggun', lv: 10, st: [70, 56, 70, 64, 64], portrait: null, generic: true, note: '이억기가 이끌고 온 전라우수영의 배들.' },
  });

  D.maps.angolpo = {
    title: '안골포 해전',
    autoLevel: true, defaultLvBonus: 1, enemyBoost: { easy: 1.2, normal: 1.12, hard: 1.03 },
    date: '1592년(선조 25) 음력 7월 10일',
    image: 'assets/maps/angolpo.png',
    w: 21, h: 14,
    grid: ['LLLLLLLLLLLLLLLLLLLLL', 'LLLLLLLLLLPPPPLLLLLLL', 'LLLLLLLLLSSSSSLLLLLLL', 'LLLLLLLLLRSSSLLLLLLLL', 'DDLLLLLLLLSSSLLLLLLLL', 'DDDLLLLLLLRSSRLLLLLLL', 'DDDDDDLLLLLSSLLLLLLLL', 'DDDDDDDDLLSSSLLLLLLLL', 'DDDDDDDDDDDDDDDLLLDDD', 'DDDDDDDDDDDDDDDDDDDDD', 'DDDDLRRDDDDDDDDDDDDDD', 'DDDLLLLDDDDDDDDRDDDDD', 'DDDLLLDDDDDDDDDDDDDDD', 'DDDLLDDDDDDDDDDDDDDDD'],
    hold: { x0: 9, y0: 0, x1: 13, y1: 7, name: '안골포' },
    turnLimit: 16, earlyTurn: 8, winCount: 2,
    weather: '맑음',
    deploy: {
      max: 5, required: ['yi_sunsin'],
      pool: ['yi_sunsin', 'eo_yeongdam', 'jeong_un', 'gwon_jun', 'yi_eonryang', 'song_hurip', 'na_daeyong'],
      cells: [{ x: 9, y: 11 }, { x: 11, y: 11 }, { x: 8, y: 12 }, { x: 10, y: 12 }, { x: 12, y: 12 }, { x: 7, y: 11 }, { x: 13, y: 11 }, { x: 9, y: 13 }, { x: 11, y: 13 }],
    },
    units: [
      { id: 'yi_eokgi', side: 'player', x: 0, y: 8, spawnTurn: 3 },
      { id: 'eokgi_fleet', side: 'player', x: 0, y: 9, spawnTurn: 3, uid: 'eokgi_fleet' },
      { id: 'won_gyun', side: 'ally', x: 2, y: 9 },
      { id: 'joseon_ally', side: 'ally', x: 3, y: 8, uid: 'ally2' },
      { id: 'kato', side: 'enemy', x: 11, y: 6 },
      { id: 'kuki', side: 'enemy', x: 11, y: 2 },
      { id: 'jp_cmd_big', side: 'enemy', x: 12, y: 4, uid: 'a1' },
      { id: 'jp_cmd_big', side: 'enemy', x: 12, y: 3, uid: 'a2' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 10, y: 3, uid: 'a3' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 13, y: 2, uid: 'a4' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 11, y: 4, uid: 'a5' },
      { id: 'jp_cmd_small', side: 'enemy', x: 10, y: 4, uid: 'a6' },
      { id: 'jp_cmd_small', side: 'enemy', x: 9, y: 2, uid: 'a7' },
      { id: 'jp_cmd_small', side: 'enemy', x: 11, y: 1, uid: 'a8' },
      { id: 'jp_cmd_small', side: 'enemy', x: 12, y: 1, uid: 'a9' },
      { id: 'jp_gunner', side: 'enemy', x: 10, y: 6, uid: 'g1' },
      { id: 'jp_gunner', side: 'enemy', x: 13, y: 6, uid: 'g2' },
    ],
    treasures: [
      { x: 17, y: 12, item: '천자총통', hint: '동남쪽 바위 너머 깊은 바다에 큰 총통이 가라앉았다는 소문' },
      { x: 1, y: 5, item: '군량', hint: '서쪽 벼랑 아래 물가에 피란민이 남긴 곡식이 있다는 소문' },
    ],
    win: '구키 요시타카의 대장선 격파, 또는 적 배를 2부대 이하로 줄이기',
    lose: '이순신 퇴각 / 16턴 초과',
    bonus: ['8턴 안에 승리', '아군 장수 아무도 물러나지 않기', '숨은 보물 찾기'],
    scenes: { start: 'aBattleStart', bossLow: 'aBossLow', victory: 'aVictory' },
  };

  Object.assign(D.glossary, {
    '안골포': '경상도 웅천(지금의 창원시 진해구)에 있던 포구. 물이 얕고 입구가 좁다.',
    '탐망선': '적의 움직임을 살피러 앞서 보내는 배.',
    '장편전': '긴 화살(장전)과 짧은 화살(편전, 애기살)을 함께 이르는 말.',
    '교대': '서로 번갈아 맡음. 안골포에서는 장수들이 번갈아 포구에 들어가 공격했다.',
  });

  Object.assign(D.scenes, {
    aPrologue: [
      { card: '1592년 7월 8일 밤 · 부산 일본 수군 진영', bg: 'jp_camp', tag: '적의 시선 · 각색' },
      { who: 'narr', text: '한산도에서 졌다는 소식이 부산의 일본 수군 진영에 닿았다.' },
      { who: 'kato', side: 'R', text: '와키자카가… 혼자 공을 세우겠다고 먼저 나가더니, 결국 이 꼴이 되었소!' },
      { who: 'kuki', side: 'L', text: '탓할 때가 아니오, 가토 공. 조선 수군은 넓은 바다에서 강하오. 저들의 포는 멀리서 우리 배를 부순다.' },
      { who: 'kato', side: 'R', text: '그럼 어찌하자는 거요. 부산에 틀어박혀 있으란 말이오?' },
      { who: 'kuki', side: 'L', text: '[안골포]로 가겠소. 물이 얕고 뒤가 산이라 큰 배가 함부로 들어오지 못하오. 저들이 오면 포구 안에서 맞받아칠 뿐, 절대 넓은 바다로 끌려 나가지 않는다.' },
      { who: 'kato', side: 'R', text: '(속마음) 신중하다 못해 겁이 많은 노인이로군. ……허나 와키자카의 꼴을 보고도 고집을 부릴 수는 없지.' },
      { who: 'narr', text: '【사료】 와키자카는 구키·가토와 함께 움직이지 않고 먼저 나섰다가 한산도에서 크게 졌다고 전한다. 구키와 가토는 배 42척을 이끌고 안골포로 들어갔다.' },

      { card: '1592년 7월 9일 · 판옥선 갑판', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '한산도에서 이긴 다음 날. [탐망선]이 돌아와 안골포에 일본 배 40여 척이 머물러 있다고 알렸다.' },
      { who: 'song_hurip', side: 'R', text: '사또, 안골포 포구 안에 왜선이 빽빽합니다. 층이 높은 큰 배도 두어 척 보입니다.' },
      { who: 'jeong_un', side: 'R', text: '어제의 기세로 당장 칩시다! 쉬면 적이 달아납니다.' },
      { who: 'yi_sunsin', side: 'L', text: '바람이 거세고 날이 저문다. 오늘 밤은 배를 쉬게 하고, 내일 새벽에 간다.' },
      { who: 'won_gyun', side: 'R', text: '(다가와서) 이 수사. 어제 싸움의 장계 말이오. 우리 배들이 깨뜨린 수는 적었소?' },
      { who: 'yi_sunsin', side: 'L', text: '셈한 대로 적었소.' },
      { who: 'won_gyun', side: 'R', text: '셈한 대로라… 그대 배들 뒤에서 적이 달아날 길을 막은 것도 우리 경상 수군이오. 그런 것은 숫자로 적히지 않지.' },
      { who: 'yi_eokgi', side: 'R', text: '(속마음) 두 분 사이에 낀 내 처지도 딱하구나. 허나 원 영감 말에 틀린 데가 없는 것도 아니다.' },
      { who: 'yi_eokgi', side: 'R', text: '이 수사, 원 영감의 말씀에도 일리가 있습니다. 다음 장계에는 경상 수군이 맡은 몫도 함께 적어 주시지요.' },
      { who: 'yi_sunsin', side: 'L', text: '……옳은 말이오. 적의 길을 막은 것도 싸움이오. 그 몫을 빠뜨리지 않겠소.' },
      { who: 'won_gyun', side: 'R', text: '(멈칫하며) ……흥. 진작 그렇게 나올 일이지.' },
      { who: 'narr', text: '짧은 순간, 두 사람 사이의 공기가 조금 풀렸다. 그러나 오래가지는 않을 것이었다.' },

      { card: '1592년 7월 9일 밤 · 진중', bg: 'camp_night', tag: '이 무렵 『난중일기』는 전해지지 않음 · 각색' },
      { who: 'na_daeyong', side: 'R', text: '사또, 거북선 덮개 판 몇 장이 어제 총탄에 갈라졌습니다. 밤새 고쳐 두겠습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '나 [군관]이 손본 배라면 안심이 되오. 허나 눈 좀 붙이시오. 내일도 싸움이오.' },
      { who: 'na_daeyong', side: 'R', text: '배는 쉬어도 목수는 쉬면 안 됩니다. 하하… 사또께서도 주무시지 않으시면서.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 오늘도 잠이 오지 않는다. 적이 포구 안에 숨으면 어찌 끌어낼 것인가. 어제처럼 순순히 따라 나오지는 않으리라.' },
      { who: 'jeong_un', side: 'R', text: '(불쑥 들어와) 사또, 저도 잠이 안 와서… 내일은 제가 맨 먼저 포구에 들어가게 해 주십시오.' },
      { who: 'yi_sunsin', side: 'L', text: '정 만호는 늘 맨 먼저구려. ……내일은 모두가 번갈아 맨 먼저가 될 것이오.' },

      { card: '1592년 7월 10일 새벽 · 안골포 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'eo_yeongdam', side: 'R', text: '안골포는 물이 얕고 입구가 좁습니다. 큰 배는 한꺼번에 여럿이 들어갈 수 없습니다.' },
      { who: 'song_hurip', side: 'R', text: '포구 입구 양쪽 벼랑 위에도 적이 자리를 잡았습니다. 입구로 들어가는 배는 위에서 총탄을 받게 됩니다.' },
      { who: 'yi_sunsin', side: 'L', text: '(어떻게 싸울 것인가…)' },
    ],
    aPlanLure: [
      { who: 'yi_sunsin', side: 'L', text: '한산도에서처럼 해 보자. 판옥선 몇 척이 먼저 다가가 적을 꾀어 넓은 바다로 끌어내라.' },
      { who: 'eo_yeongdam', side: 'R', text: '……예. 다만 어제 일을 겪은 적이 쉽게 따라 나올지 모르겠습니다.' },
      { who: 'narr', text: '【사료】 실제로 이순신은 먼저 여러 번 적을 꾀어내려 했습니다. 과연 적이 따라 나올까요?' },
    ],
    aPlanRotate: [
      { who: 'yi_sunsin', side: 'L', text: '적은 나오지 않을 것이다. 장수들은 차례로 포구에 들어가 쏘고, 물러나면 다음 배가 이어서 들어간다. 쉬지 말고 [교대]하라.' },
      { who: 'jeong_un', side: 'R', text: '번갈아 친다… 그러면 적은 숨 돌릴 틈이 없겠군요!' },
      { who: 'narr', text: '【사료】 꾀어내기가 통하지 않자 이순신은 실제로 이 작전으로 바꾸었습니다. 처음부터 「교대 사격」 보너스를 받습니다.' },
    ],
    aBattleStart: [
      { who: 'yi_sunsin', side: 'L', text: '모든 배는 들어라. 포구 안은 좁다. 한꺼번에 몰려 들어가지 말고, 쏘고 빠지고, 다음 배가 이어서 쏴라.' },
      { who: 'narr', text: '【작전】 적은 점선(포구) 밖으로 쫓아 나오지 않습니다. 입구 양쪽 벼랑의 「해안 조총대」는 2칸까지 쏘니, 판옥선은 3칸 떨어져서 쏘세요. 3턴째에 이억기의 전라우수군이 서쪽에서 합류합니다.' },
      { who: 'narr', text: '【교대 사격】 이번 턴에 다른 장수가 이미 친 적을 이어서 치면 피해 +15%. 여러 장수가 한 적을 차례로 두드리세요.' },
    ],
    aHoldNotice: [
      { who: 'kuki', side: 'R', text: '쫓지 마라! 저것은 미끼다. 와키자카처럼 넓은 바다로 끌려 나가면 끝이다.' },
      { who: 'song_hurip', side: 'L', text: '사또, 적이 꿈쩍도 하지 않습니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……어제 일을 듣고 겁을 먹었구나. 작전을 바꾼다. 장수들은 번갈아 포구로 들어가 쳐라!' },
      { who: 'narr', text: '【교대 사격】 이제부터 이번 턴에 다른 장수가 이미 친 적을 이어서 치면 피해 +15%.' },
    ],
    aEokgi: [
      { who: 'yi_eokgi', side: 'R', text: '이제 우리 전라우수영 차례요! 교대하겠소!' },
      { who: 'yi_sunsin', side: 'L', text: '이 수사, 마침 잘 오셨소. 포구 입구를 함께 두드려 주시오.' },
      { who: 'narr', text: '【사료】 이억기의 함대가 도착해 합세하면서 싸움은 절정에 이르렀다.' },
    ],
    aBossLow: [
      { who: 'kuki', side: 'R', text: '대장선이 버티지 못한다… 배를 버려라! 뭍으로 올라 산으로 피하라!' },
      { who: 'kato', side: 'R', text: '구키 공! 여기서 물러나면 수군의 이름이 땅에 떨어지오!' },
      { who: 'kuki', side: 'R', text: '이름보다 목숨이 먼저다. 살아 있어야 다시 싸운다.' },
    ],
    aVictory: [
      { who: 'narr', text: '해가 질 무렵, 포구 안의 일본 배는 대부분 부서지거나 불탔다. 살아남은 일본 병사들은 배를 버리고 뭍으로 올라 산속으로 숨었다.' },
      { who: 'jeong_un', side: 'R', text: '사또! 남은 배 몇 척까지 모두 불태워 버리지요. 뿌리를 뽑아야 합니다!' },
      { who: 'eo_yeongdam', side: 'R', text: '허나 사또, 배가 한 척도 남지 않으면 산에 숨은 왜병들은 돌아갈 길이 없습니다. 굶주린 적이 마을로 내려오기라도 하면…' },
      { who: 'yi_sunsin', side: 'L', text: '(속마음) 적을 모두 없애는 것과 백성을 지키는 것. 무엇이 먼저인가…' },
    ],
    aBurn: [
      { who: 'yi_sunsin', side: 'L', text: '모두 태워라. 적이 다시는 바다로 나오지 못하게.' },
      { who: 'narr', text: '【가상】 배를 잃은 왜병들은 산속에 남았다. 바닷가 마을 사람들은 한동안 마음 놓고 지내지 못했을 것이다. 실제 이순신은 다른 길을 골랐다.' },
    ],
    aLeave: [
      { who: 'yi_sunsin', side: 'L', text: '몇 척은 남겨 두어라. 적은 밤이 되면 그 배를 타고 바다로 나오려 할 것이다. 배 없는 적을 산에 가두어 두면, 그 칼끝은 백성에게로 향한다.' },
      { who: 'eo_yeongdam', side: 'R', text: '……사또다운 판단이십니다.' },
      { who: 'narr', text: '【사료】 이순신은 뭍으로 달아난 적이 밤에 바다로 나올 것이라 보고, 일본 배 일부를 남겨 둔 채 함대를 포구 밖으로 옮겼다. (대사 표현은 각색이나, 궁지에 몰린 적이 뭍의 백성을 해칠까 염려했다는 뜻은 장계에 전한다)' },
    ],
    aAfter: [
      { card: '1592년 7월 11일 새벽 · 안골포', bg: 'after', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '이튿날 새벽 다시 포구에 가 보니, 일본군은 남은 배를 타고 밤사이 빠져나간 뒤였다.' },
      { who: 'jeong_un', side: 'R', text: '아깝습니다! 조금만 더 지켰더라면…' },
      { who: 'yi_sunsin', side: 'L', text: '아니다. 저들은 이제 바다를 두려워하게 되었다. 이 바다에서 함부로 군량을 나르지 못할 것이다. 그것으로 됐다.' },
      { who: 'won_gyun', side: 'R', text: '……이 수사. 이번 장계에는 우리 몫도 적는다 했지요.' },
      { who: 'yi_sunsin', side: 'L', text: '적었소. 경상 수군이 바깥 바다를 지켜 주었다고.' },
      { who: 'won_gyun', side: 'R', text: '(작게) ……고맙소. (돌아서며) 허나 다음에는 내가 앞장서겠소.' },

      { card: '1592년 가을 · 의주 행재소', bg: 'uiju', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'narr', text: '한산도와 안골포의 장계가 의주에 닿았다. 임금은 이순신을 [정헌대부]로 올렸다.' },
      { who: 'seonjo', side: 'L', text: '정헌대부… 정2품이다. 남쪽 바다가 버텨 주니 숨이 좀 트이는구나.' },
      { who: 'seonjo', side: 'L', text: '유 대감, 경이 [천거]한 사람이 아닌가. 이순신은 어떤 사람인가?' },
      { who: 'yu_seongryong', side: 'R', text: '전하. 그는 자신의 공을 내세우는 사람이 아닙니다. 그저 바다를 지킬 뿐입니다.' },
      { who: 'seonjo', side: 'L', text: '공을 내세우지 않는 자가 가장 큰 공을 세운다라… 그런 장수가 더 있었다면. (작게) 이 전쟁은 언제 끝나려나.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 전하는 기뻐하시면서도 지치셨다. 바다가 버텨야 이 나라가 버틴다.' },
      { who: 'narr', text: '【각색】 이 장면의 대화와 속마음은 상상이다. 유성룡은 이 무렵 영의정에서 물러나 평안도에서 명군을 맞고 군량을 모으는 일을 맡았다.' },
      { who: 'narr', text: '【사료】 한산도·안골포의 공으로 이순신은 정헌대부(정2품), 이억기와 원균은 가의대부(종2품)에 올랐다.' },
    ],
  });

  D.sourceCards.angolpo = {
    title: '실제 역사는? — 안골포 해전',
    lines: [
      '때: 1592년(선조 25) 음력 7월 10일(양력 8월 16일), 한산도 대첩 이틀 뒤. 곳: 안골포(지금의 창원시 진해구 앞바다)',
      '일본: 구키 요시타카·가토 요시아키가 이끈 42척. 3층·2층으로 된 큰 배도 있었다.',
      '경과: 포구가 얕아 큰 배가 드나들기 어려웠다. 여러 번 꾀어냈지만 적이 응하지 않자, 장수들이 번갈아 포구 안으로 들어가 총통과 장편전으로 공격했다.',
      '이억기의 함대가 도착해 합세하면서 싸움이 절정에 이르렀다. 원균의 경상우수군도 뒤따라 싸웠다.',
      '결과: 하루 종일 싸워 일본 배 대부분을 부쉈다. 일본군은 많은 사상자를 내고 뭍으로 달아났다.',
      '이순신은 달아난 적이 밤에 바다로 나올 것이라 보고, 일본 배 일부를 남겨 둔 채 함대를 포구 밖으로 옮겼다. 적은 밤사이 남은 배로 빠져나갔다.',
      '의의: 한산도와 함께 일본 수군 주력을 꺾었다. 평양까지 올라간 고니시의 부대는 바닷길로 지원을 받기 어려워졌다.',
      '이 장에서 알 수 있는 것: 이긴 방법을 그대로 되풀이하지 않고, 상황에 맞게 작전을 바꾼 것이 승리의 열쇠였다.',
    ],
    game: '게임 속 각색: 해안 조총대, 교대 사격 보너스, 이억기가 합류하는 턴, 숨은 보물, 남은 배를 두고 고르는 장면의 대사와 일본 장수들의 대화는 게임을 위해 만든 것입니다.',
    source: '출처: 한국민족문화대백과사전 「안골포해전」 요약. 인물의 대사와 속마음은 각색입니다.',
  };
  D.quiz.angolpo = [
    { q: '안골포의 일본 수군이 한산도 때와 달리 넓은 바다로 나오지 않은 까닭으로 알맞은 것은?', a: ['조선 수군의 배가 너무 적어 보여서', '한산도에서 꾀임에 빠져 크게 진 일을 알았고, 얕고 좁은 포구 안에 있는 편이 유리했기 때문에', '바람이 없어 배를 움직일 수 없었기 때문에'], ok: 1, reward: '군량', why: '적은 지형이 험하고 지키기 좋은 포구 안에서 나오지 않았습니다. 한산도처럼 끌려 나가면 진다는 것을 알았기 때문이에요.' },
    { q: '적이 나오지 않자 이순신은 작전을 어떻게 바꾸었나요?', a: ['포구를 막고 적이 굶주리기를 기다렸다', '장수들이 번갈아 포구 안으로 들어가 총통과 화살로 공격했다', '뭍에 군사를 내려 산 위에서 공격했다'], ok: 1, reward: '인삼차', why: '큰 배가 한꺼번에 들어갈 수 없는 좁은 포구였기 때문에, 장수들이 차례로 드나들며 공격했습니다.' },
    { q: '싸움이 끝난 뒤 이순신이 한 일로 알맞은 것은?', a: ['남은 배를 모두 불태웠다', '일본 배 일부를 남겨 둔 채 함대를 포구 밖으로 옮겼다', '뭍까지 쫓아가 적을 모두 사로잡았다'], ok: 1, reward: '군량', why: '이순신은 뭍으로 달아난 적이 밤에 바다로 나올 것이라 보고, 배 일부를 남겨 둔 채 물러났습니다.' },
    { q: '한산도·안골포 해전의 결과로 알맞은 것은?', a: ['일본 수군 주력이 꺾여, 평양까지 올라간 일본군이 바닷길로 지원을 받기 어려워졌다', '일본군이 서해를 돌아 한양으로 군량을 날랐다', '조선 수군이 곧바로 부산을 되찾았다'], ok: 0, reward: '인삼차', why: '두 해전으로 일본 수군 주력이 무너져 남해 바닷길을 조선이 지켰습니다.' },
  ];
  /* 장(章) 차례 */
  D.chapters = [
    { id: 'hansan', title: '제1장 한산도 대첩', date: '1592년 7월 8일' },
    { id: 'angolpo', title: '제2장 안골포 해전', date: '1592년 7월 10일' },
  ];

  G.DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
