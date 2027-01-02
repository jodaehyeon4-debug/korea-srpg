/* 가까이 보는 전투 장면: 작은 그림판에 그려 또렷한 도트로 키움. 바다·하늘·들판은 셰이더, 배와 군사는 부대 그림 여섯 장면을 그대로 씀 */
(function (G) {
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; uniform vec2 uR; uniform float uT,uHz,uLand,uMoon,uX,uMist; uniform vec3 uS0,uS1,uHill,uW0,uW1,uSun,uAmb; uniform vec4 uF[6]; uniform int uNF; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*43.7); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.28+n(p*4.3+9.)*.17; }
float by(vec2 p){ ivec2 q=ivec2(p)&3; int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(b[q.x+q.y*4])+.5)/16.; }
vec3 st(vec3 c,float d,float k){ return floor(c*k+d)/k; }
void main(){ vec2 P=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y); float d=by(P); vec3 c; float y=P.y/uR.y; vec2 sp=vec2(uR.x*.70,uR.y*uHz*(uMoon>.5?.34:.80));
  if(y<uHz){ float k=y/uHz; c=mix(uS0,uS1,pow(k,1.3)); float l=length(P-sp); float cl=fb(vec2(P.x*.012+uT*.012,P.y*.05)+4.); c=mix(c,uS1*1.12,smoothstep(.5,.72,cl)*.5*(.4+k)); c+=uSun*exp(-l*.022)*.42; if(l<(uMoon>.5?6.5:9.)) c=mix(c,uSun*1.1,.95);
    for(int i=0;i<4;i++){ float f=float(i), z=1.-f*.24; float r=fb(vec2((P.x+uX*(.10+f*.10))*(.010+f*.005)+f*17.,f*3.)); float top=uHz-(.05+.20*z*r*r*2.1)*(1.-f*.13)*uHz*1.7+f*.012; if(y>top){ float fog=clamp((y-top)/(uHz-top+.001),0.,1.); vec3 m=mix(mix(uHill,uS1,.68-f*.19),uS1,fog*fog*(.62-f*.12)); if(i==3){ float tr=n(vec2((P.x+uX*.4)*.33,2.)); m*=.9+.1*tr; } c=m; } }
    c=mix(c,uS1,uMist*smoothstep(.55,1.,k)*.6); c=st(c,d,26.); }
  else { float z=(y-uHz)/(1.-uHz), dist=1./(z*1.0+.09); vec2 w=vec2((P.x-uR.x*.5+uX)*dist*.085,dist*6.2);
    if(uLand>.5){ float g=fb(w*.55), b=n(vec2((P.x+uX)*.5,P.y*.5)*vec2(.55,1.)); c=mix(uW0,uW1,smoothstep(.3,.72,g)); c*=.86+.2*smoothstep(.55,.85,b); float tuft=step(.90,h(floor(vec2((P.x+uX)*.5,P.y*.34))))*step(.45,g); c=mix(c,uW1*.72,tuft*.5*z); c*=.8+.28*z; c+=uSun*.06*(1.-z); }
    else { float t=uT; float a=n(w*vec2(.42,.9)+vec2(t*.35,-t*.55))*.55+n(w*vec2(.95,1.9)+vec2(-t*.5,-t*.7))*.3+n(w*vec2(2.2,3.8)+vec2(t*.9,-t))*.15; float e=n((w+vec2(0.,.35))*vec2(.42,.9)+vec2(t*.35,-t*.55))*.55+n((w+vec2(0.,.35))*vec2(.95,1.9)+vec2(-t*.5,-t*.7))*.3; float s=(a-e*1.08);
      c=mix(uW1,uW0,smoothstep(0.,.75,z)); c*=1.+s*1.5; c+=uS1*.16*(1.-z)*(1.-z); float cr=smoothstep(.60,.74,a); c=mix(c,c*1.3+.05,step(d,cr*.8)); c=mix(c,vec3(.86,.94,.96)*mix(vec3(1.),uAmb,.5),step(.80+.05*(1.-z)+max(0.,z-.35)*.5,a)*.7);
      float gl=exp(-abs(P.x-sp.x)/(8.+z*70.)); float sk=step(1.-gl*.55,n(vec2(P.x*.22,P.y*.95-t*7.))*.62+a*.55); c+=uSun*sk*gl*(.55+.35*uMoon)*(1.-z*.35); } c=st(c,d,30.); }
  c*=uAmb; for(int i=0;i<uNF;i++){ float l=length((P-uF[i].xy)*vec2(1.,y<uHz?1.2:1.9))/uF[i].z; if(l<1.) c+=(c*1.5+.06)*vec3(1.,.62,.28)*floor((1.-l)*(1.-l)*uF[i].w*8.+d)/8.; }
  o=vec4(c,1.); }`;
  const LOOK = {
    '맑음': { s0: [.30, .52, .74], s1: [.80, .88, .88], hill: [.20, .36, .36], w0: [.05, .20, .38], w1: [.22, .47, .58], sun: [1, .96, .82], amb: [1, 1, 1], g0: [.36, .40, .20], g1: [.52, .50, .28] },
    '새벽': { s0: [.28, .27, .46], s1: [.97, .66, .46], hill: [.24, .22, .34], w0: [.08, .13, .27], w1: [.55, .38, .38], sun: [1, .74, .42], amb: [1, .95, .93], g0: [.30, .30, .20], g1: [.50, .42, .28], mist: 1 },
    '밤': { s0: [.03, .05, .13], s1: [.13, .19, .33], hill: [.04, .07, .14], w0: [.02, .05, .13], w1: [.08, .15, .27], sun: [.84, .90, 1], amb: [1, 1, 1], moon: 1, g0: [.1, .13, .12], g1: [.15, .18, .16] },
    '썰물': { s0: [.42, .55, .66], s1: [.93, .88, .74], hill: [.28, .36, .34], w0: [.10, .24, .36], w1: [.42, .52, .52], sun: [1, .92, .70], amb: [1, .99, .96], g0: [.36, .40, .20], g1: [.52, .50, .28] },
  };
  let gl, gc, U = {}, ok = null;
  function init() {
    if (ok !== null) return ok; ok = false;
    try {
      gc = document.createElement('canvas'); gl = gc.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return false;
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
      for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const nm = gl.getActiveUniform(p, i).name; U[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm); }
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gc.addEventListener('webglcontextlost', () => { ok = false; }); ok = true;
    } catch (e) { console.warn('전투 장면 배경을 그리지 못해 지도에서만 싸웁니다', e); } return ok;
  }
  const P = 6, N = 6, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) * (1 - k);
  const SH = { panok: 1, turtle: 1, scout: 1, jp_big: 1, jp_mid: 1, jp_small: 1 };
  const SPR = new Map();   // 그림 × 방향 → 여섯 장면 캔버스
  function sprite(im, name, flip, lk) {
    const key = name + flip + (lk.moon || 0); if (SPR.has(key)) return SPR.get(key); const sea = SH[name], k = sea ? 1 : name === 'jp_land' ? 1 : .56, w = Math.round(im.width / N * k), h = Math.round(im.height * k), fr = [];
    for (let i = 0; i < N; i++) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = k !== 1; x.imageSmoothingQuality = 'high'; if (flip) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(im, i * im.width / N, 0, im.width / N, im.height, 0, 0, w, h); x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'source-atop'; if (lk.moon) { x.fillStyle = 'rgba(18,28,66,.42)'; x.fillRect(0, 0, w, h); } const q = x.createLinearGradient(0, h * .45, 0, h); q.addColorStop(0, 'rgba(10,16,34,0)'); q.addColorStop(1, 'rgba(10,16,34,.34)'); x.fillStyle = q; x.fillRect(0, 0, w, h);
      const wh = document.createElement('canvas'); wh.width = w; wh.height = h; const y = wh.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, w, h); c.white = wh; fr.push(c); }
    const r = { fr, w, h, sea }; SPR.set(key, r); return r;
  }
  let busy = false;
  /* o = { a, t, strikes, weather, land, fast, host, play, cutin, img } — a 는 먼저 치는 쪽 */
  async function play(o) {
    if (busy || !init()) return false; const IA = o.img(o.a.art), IT = o.img(o.t.art); if (!IA || !IT) return false; busy = true;
    const lk = LOOK[o.weather] || LOOK['맑음'], host = o.host, el = document.createElement('div'); el.id = 'duel'; el.innerHTML = '<canvas></canvas><div class="du-bar top"></div><div class="du-bar bot"></div><div class="du-type"></div><div class="du-p L"></div><div class="du-p R"></div><div class="du-skip">누르면 넘어감</div>'; host.appendChild(el);
    const cv = el.querySelector('canvas'), W0 = host.clientWidth, H0 = host.clientHeight, sc = Math.max(1, Math.round(Math.min(W0 / 430, H0 / 215) * 2) / 2), W = Math.ceil(W0 / sc), H = Math.ceil(H0 / sc); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; gc.width = W; gc.height = H;
    const HZ = H < 190 ? .22 : .30, ps = [], lit = [], nums = []; let t0 = performance.now(), last = t0, T = 0, rate = o.fast || 1, hold = 0, shA = 0, shT = 0, camX = 0, camT = 0, alive = true, flash = 0, skip = false;
    /* 왼쪽은 우리 편, 오른쪽은 적 */
    const LA = o.a.side !== 'enemy', mk = (u, left) => { const s = sprite(left ? (LA ? IA : IT) : (LA ? IT : IA), u.art, !left, lk), n = u.art === 'jp_land' || /cart|pao/.test(u.art) ? 1 : 3, big = s.w > 95, gx = s.sea ? (big ? 84 : 66) : 46;
      const pos = s.sea ? [[0, 0, 1], [-gx, -30, .8], [gx * .26, -47, .66]] : [[0, 0, 1], [-gx, -17, .94], [gx * .62, -25, .88]]; const show = Math.max(1, Math.ceil(n * u.hp0 / u.mhp - .001));
      const G0 = { u, s, left, hp: u.hp0, x: W * (left ? .30 : .70), y: H * (s.sea ? .71 : .74), dx: 0, units: pos.slice(0, show).map(([x, y, k], i) => ({ ox: left ? x : -x, oy: y * Math.min(1, H / 230), k, ph: i * 2.1 + (left ? 0 : 1), dead: 0, kick: 0, hit: -9999, tilt: 0 })) }; return G0; };
    const A = mk(o.a, LA), B = mk(o.t, !LA), byId = { [o.a.uid]: A, [o.t.uid]: B }, L = A.left ? A : B, R = A.left ? B : A;
    const panel = (q, k) => { const e = el.querySelector('.du-p.' + k), u = q.u; e.innerHTML = `${u.portrait ? `<img src="${u.portrait}" alt="">` : ''}<div><b>${u.name}</b><span class="bar"><u style="width:${u.hp0 / u.mhp * 100}%"></u><i style="width:${u.hp0 / u.mhp * 100}%"></i></span><em>${u.hp0}</em></div>`; e.classList.toggle('foe', u.side === 'enemy'); q.el = e; }; panel(L, 'L'); panel(R, 'R');
    const setHp = (q, v) => { q.hp = v; const p = v / q.u.mhp * 100; q.el.querySelector('i').style.width = p + '%'; setTimeout(() => { q.el.querySelector('u').style.width = p + '%'; }, 260); q.el.querySelector('em').textContent = v; q.el.classList.remove('hurt'); void q.el.offsetWidth; q.el.classList.add('hurt'); };
    const wait = ms => new Promise(r => { const end = T + ms; (function f() { if (T >= end || !alive) r(); else requestAnimationFrame(f); })(); });
    const shake = (a, ms) => { shA = o.still ? 0 : a; shT = T + ms; }, add = p => ps.push({ t0: T, ...p }), glow = (x, y, r, a, d) => lit.push({ x, y, r, a, t0: T, d });
    const at = (q, u, fx, fy) => ({ x: q.x + q.dx + u.ox + (q.left ? fx : -fx) * q.s.w * u.k, y: q.y + u.oy - (q.s.h - P) * u.k * fy });
    const live = q => q.units.filter(u => !u.dead);
    const smoke = (x, y, vx, vy, r, d, dark, dl) => add({ k: 'sm', x, y, vx, vy, r, d, c: dark ? [52, 47, 46] : lk.moon ? [128, 134, 152] : [232, 228, 218], t0: T + (dl || 0), s: Math.random() * 9 });
    const splash = (x, y, big, dl) => { add({ k: 'sp', x, y, r: big ? 1.35 : 1, d: 620, t0: T + (dl || 0) }); for (let i = 0; i < (big ? 12 : 7); i++) add({ k: 'dr', x: x + rnd(-4, 4), y, vx: rnd(-34, 34), vy: rnd(-95, -40), d: rnd(420, 720), c: '#d9eef5', s: Math.random() < .4 ? 2 : 1, t0: T + (dl || 0) }); };
    const burst = (x, y, r, chips) => { add({ k: 'bo', x, y, r, d: 300 }); glow(x, y, r * 4.4, 1, 330); for (let i = 0; i < chips; i++) add({ k: 'ch', x, y, vx: rnd(-85, 85), vy: rnd(-110, -25), d: rnd(600, 1000), c: ['#8a5a2c', '#5c3a1c', '#c89455', '#3a2413'][i % 4], s: rnd(1, 4), r: rnd(0, 6), v: rnd(-9, 9) }); for (let i = 0; i < 3; i++) smoke(x + rnd(-5, 5), y, rnd(-9, 9), rnd(-26, -12), rnd(4, 8), rnd(700, 1100), true, i * 50); };
    const hurt = (q, pw) => { for (const u of live(q)) { u.hit = T; u.tilt = (q.left ? -1 : 1) * .05 * pw; } };
    const num = (q, text, big, col) => nums.push({ x: q.x + q.dx, y: q.y - q.s.h * .78, text, big, col, t0: T });
    const pick = a => a[Math.random() * a.length | 0];
    async function strike(r) {
      const a = byId[r.attacker], b = byId[r.target]; if (!a || !b) return; const dir = a.left ? 1 : -1, ty = r.type, sea = b.s.sea, au = live(a), bu = live(b); const label = { cannon: '총통 사격', pao: '포격', volley: '화차 일제 사격', arrow: '활 쏘기', gun: '조총 사격', board: '등선 공격', ram: '돌격', blade: '백병전' }[ty] || o.typeName(ty); const te = el.querySelector('.du-type'); te.textContent = (r.counter ? '반격 · ' : r.double ? '한 번 더 · ' : '') + label; te.className = 'du-type on ' + (a.left ? 'l' : 'r');
      if (r.crit && o.cutin && !skip) { await wait(120); await o.cutin(a.u, r.counter ? '반격 필살!' : '필살!'); }
      const spot = () => { const u = pick(bu), p = at(b, u, rnd(-.26, .26), rnd(.22, .5)); return r.hit ? p : { x: p.x + rnd(-1, 1) * 62, y: b.y + u.oy + rnd(4, 20) }; };
      const land1 = (p, pw, chips) => { if (r.hit) { burst(p.x, p.y, 9 + pw * 4, chips); hurt(b, pw); } else if (sea) { splash(p.x, p.y, true); o.play('splash'); } else for (let i = 0; i < 4; i++) smoke(p.x + rnd(-6, 6), p.y, rnd(-10, 10), rnd(-22, -8), rnd(3, 7), 700, false); };
      camT = -dir * 12; await wait(170);
      if (ty === 'cannon' || ty === 'pao') {
        const shots = ty === 'pao' ? 2 : 6; for (let i = 0; i < shots; i++) { const u = au[i % au.length]; const m = ty === 'pao' ? at(a, u, .46, .62) : at(a, u, rnd(.12, .42), rnd(.20, .34)); setTimeout(() => 0, 0);
          u.kick = T; glow(m.x, m.y, 74, 1.1, 240); add({ k: 'bo', x: m.x, y: m.y, r: 9, d: 170 }); add({ k: 'fl', x: m.x, y: m.y, dir, d: 130 }); for (let q = 0; q < 5; q++) smoke(m.x + dir * q * 3, m.y, dir * rnd(14, 46), rnd(-12, 3), rnd(6, 13), rnd(1000, 1700), false, q * 18); shake(2.2, 160); o.play('cannon', i * .04 - .1);
          const e = spot(), fl = 430 + rnd(-30, 60); add({ k: 'ba', x: m.x, y: m.y, x2: e.x, y2: e.y, h: 34 + rnd(0, 16), d: fl }); (async () => { await wait(fl); land1(e, 1 + (r.crit ? .6 : 0), 7); if (r.hit) o.play('hit'); })(); if (i === 1) camT = dir * 14; await wait(rnd(70, 130)); }
        await wait(430);
      } else if (ty === 'volley') {
        const u = au[0]; for (let i = 0; i < 26; i++) { const m = at(a, u, .30, .72), e = spot(); if (i % 3 === 0) { glow(m.x, m.y, 66, .8, 160); o.play('rocket'); u.kick = T; } add({ k: 'ro', x: m.x, y: m.y + rnd(-5, 5), x2: e.x, y2: e.y, h: 26 + rnd(0, 22), d: 470 }); smoke(m.x, m.y, -dir * rnd(8, 30), rnd(-14, 2), rnd(3, 7), 1000, false); (async () => { await wait(470); if (r.hit) { add({ k: 'bo', x: e.x, y: e.y, r: 7, d: 200 }); glow(e.x, e.y, 40, .7, 200); if (i % 4 === 0) { hurt(b, .8); o.play('hit'); shake(1.6, 120); } } else smoke(e.x, e.y, 0, -12, 4, 600, false); })(); if (i === 6) camT = dir * 14; await wait(36); }
        await wait(440);
      } else if (ty === 'arrow') {
        o.play('bow'); for (let i = 0; i < 20; i++) { const u = au[i % au.length], m = at(a, u, rnd(-.1, .34), rnd(.45, .62)), e = spot(); add({ k: 'ar', x: m.x, y: m.y, x2: e.x, y2: e.y, h: 44 + rnd(0, 20), d: 520, t0: T + i * 15 }); } camT = dir * 12; await wait(300); o.play('arrow'); await wait(260); if (r.hit) { hurt(b, .7); o.play('thud'); for (let i = 0; i < 8; i++) { const e = spot(); add({ k: 'ch', x: e.x, y: e.y, vx: rnd(-40, 40), vy: rnd(-60, -20), d: 560, c: '#c9a063', s: 1.5, r: 0, v: 5 }); } } else if (sea) for (let i = 0; i < 4; i++) { const e = spot(); splash(e.x, e.y, false); } await wait(200);
      } else if (ty === 'gun') {
        for (let i = 0; i < 12; i++) { const u = au[i % au.length], m = at(a, u, rnd(.05, .42), rnd(.42, .58)), e = spot(); glow(m.x, m.y, 38, .8, 110); add({ k: 'bo', x: m.x, y: m.y, r: 4, d: 90 }); add({ k: 'tr', x: m.x, y: m.y, x2: e.x, y2: e.y, d: 110 }); smoke(m.x + dir * 4, m.y, dir * rnd(8, 22), rnd(-10, -2), rnd(2.5, 5), 900, false); o.play('gun', i * .02); if (r.hit) { add({ k: 'ch', x: e.x, y: e.y, vx: rnd(-40, 40), vy: rnd(-60, -15), d: 520, c: '#c89455', s: 2, r: 0, v: 6, t0: T + 90 }); if (i % 3 === 2) hurt(b, .5); } else if (sea && i % 3 === 0) splash(e.x, e.y, false, 90); if (i === 3) camT = dir * 10; await wait(rnd(40, 85)); } await wait(180);
      } else {   // 붙어 싸우기: 돌격·등선·백병전
        const gap = Math.abs(b.x - a.x) - (ty === 'ram' ? 74 : 92) * (a.s.sea ? 1 : .8), run = ty === 'ram' ? 430 : 520, s0 = T; o.play(a.s.sea ? 'rush' : 'charge'); if (a.u.art === 'turtle') { for (let i = 0; i < 9; i++) { const m = at(a, au[0], .44, .52); smoke(m.x, m.y, dir * rnd(18, 50), rnd(-10, 4), rnd(3, 7), 900, false, i * 45); } }
        while (T - s0 < run && alive) { const k = clamp((T - s0) / run, 0, 1); a.dx = dir * gap * k * k; if (a.s.sea && Math.random() < .5) for (const u of au) { const p = at(a, u, .36, .02); add({ k: 'dr', x: p.x, y: p.y + 2, vx: -dir * rnd(5, 40), vy: rnd(-44, -14), d: 380, c: '#e4f4f8', s: 2 }); } else if (!a.s.sea && Math.random() < .5) smoke(a.x + a.dx - dir * 20, a.y, -dir * 10, -6, 4, 500, false); await wait(8); }
        camT = dir * 10; const hitN = ty === 'ram' ? 1 : 3; for (let i = 0; i < hitN; i++) { const e = ty === 'ram' && r.hit ? { x: a.x + a.dx + dir * a.s.w * .5, y: a.y - a.s.h * .22 } : spot(); if (r.hit) { if (ty === 'ram') { hold = 70; shake(7, 380); for (let q = 0; q < 34; q++) add({ k: 'ch', x: e.x, y: e.y, vx: rnd(-130, 130), vy: rnd(-150, -20), d: rnd(600, 1100), c: ['#8a5a2c', '#5c3a1c', '#c89455', '#3a2413'][q % 4], s: rnd(1.5, 5), r: rnd(0, 6), v: rnd(-9, 9) }); for (let q = 0; q < 5; q++) smoke(e.x + rnd(-8, 8), e.y, rnd(-20, 20), rnd(-26, -6), rnd(5, 9), 800, false); hurt(b, 2); splash(e.x - dir * 14, a.y, true); splash(e.x, b.y + 4, true); o.play('ram'); } else { add({ k: 'sl', x: e.x, y: e.y, d: 190, dir: i % 2 ? 1 : -1, r: 20 }); for (let q = 0; q < 6; q++) add({ k: 'dr', x: e.x, y: e.y, vx: rnd(-80, 80), vy: rnd(-80, 10), d: 260, c: '#ffe9a8', s: 1 }); hurt(b, .7); shake(2, 110); o.play('blade', i * .05); } } else { add({ k: 'sl', x: e.x, y: e.y - 20, d: 160, dir: 1, r: 14 }); o.play('miss'); } await wait(ty === 'ram' ? 180 : 130); }
      }
      if (r.hit) { hold = r.crit ? 90 : 50; flash = r.crit ? .5 : .22; shake(r.crit ? 6 : 3, 300); setHp(b, r.tAfter); num(b, '-' + r.dmg, r.crit, r.crit ? '#ffd35a' : '#fff6e4'); if (r.crit) o.play('crit');
        const n0 = b.units.length, want = r.tAfter <= 0 ? 0 : Math.max(1, Math.ceil((b.s.sea ? 3 : n0 === 1 ? 1 : 3) * r.tAfter / b.u.mhp - .001)); let lv = live(b); if (lv.length > want) { o.play('sink'); while ((lv = live(b)).length > want) { const u = lv[lv.length - 1]; u.dead = T; const p = at(b, u, 0, .3); burst(p.x, p.y, 15, 12); if (b.s.sea) for (let i = 0; i < 5; i++) splash(p.x + rnd(-34, 34), b.y + u.oy + 2, i < 2, i * 130); await wait(90); } await wait(want ? 420 : 900); } else await wait(420); }
      else { num(b, '빗나감', false, '#dfe6ee'); o.play('miss'); await wait(430); }
      if (a.dx) { const d0 = a.dx, s0 = T; while (T - s0 < 300 && alive) { a.dx = d0 * (1 - ease(clamp((T - s0) / 300, 0, 1))); await wait(8); } a.dx = 0; } camT = 0;
    }
    /* 그리기 */
    function unit(q, u) {
      const s = q.s, f = s.fr[Math.floor(T / (a0(q) ? 90 : 170) + u.ph * 2) % N], sea = s.sea; let bob = sea ? Math.sin(T / 620 + u.ph) * 2.2 : 0, rot = sea ? Math.sin(T / 840 + u.ph * 1.7) * .018 : 0, sy = sea ? 1 : 1 + Math.sin(T / 330 + u.ph) * .012, x = q.x + q.dx + u.ox, y = q.y + u.oy, k = u.k, al = 1, dy = 0;
      if (!sea && Math.abs(q.dx) > 1) bob = -Math.abs(Math.sin(T / 70 + u.ph)) * 4; const kk = (T - u.kick) / 260; if (u.kick && kk < 1) { x -= (q.left ? 1 : -1) * Math.sin(kk * Math.PI) * 4; rot -= (q.left ? 1 : -1) * Math.sin(kk * Math.PI) * .03; }
      const hk = (T - u.hit) / 420; if (hk < 1) { x += Math.sin(T / 15) * 2.6 * (1 - hk); rot += u.tilt * Math.sin(hk * Math.PI); }
      if (u.dead) { const d = (T - u.dead) / 1300; if (d >= 1) return; if (sea) { dy = d * d * s.h * .85; rot += (q.left ? -1 : 1) * d * .42; } else { x += (q.left ? -1 : 1) * d * d * 150; al = 1 - d * d; bob = -Math.abs(Math.sin(T / 60)) * 4; } }
      const w = s.w * k, h = s.h * k; x = Math.round(x); y = Math.round(y);
      g.fillStyle = `rgba(6,12,26,${.34 * al})`; g.beginPath(); g.ellipse(x, y + (sea ? 1 : -1), w * .46, w * (sea ? .13 : .09), 0, 0, 7); g.fill();
      g.save(); if (sea) { g.beginPath(); g.rect(x - w, y - h * 1.6, w * 2, h * 1.6 + 3); g.clip(); } g.globalAlpha = al; g.translate(x, y + bob + dy); g.rotate(rot); g.scale(1, sy); g.drawImage(f, Math.round(-w / 2), Math.round(-h + P * k + (sea ? 2 : 0)), Math.round(w), Math.round(h)); if (hk < .15) { g.globalAlpha = al * .6; g.drawImage(f.white, Math.round(-w / 2), Math.round(-h + P * k + (sea ? 2 : 0)), Math.round(w), Math.round(h)); } g.restore();
      if (sea) { g.fillStyle = lk.moon ? 'rgba(150,178,210,.55)' : 'rgba(226,242,246,.78)'; const mv = Math.abs(q.dx) > 2 ? 1.7 : 1; for (let i = 0; i < 13; i++) { const a = Math.PI * (i / 12), rr = 1 + .05 * Math.sin(T / 180 + i * 1.9 + u.ph), fx = x - Math.cos(a) * w * .47 * rr, fy = y + Math.sin(a) * w * .115 * rr - 1; const L = (3 + 3 * Math.abs(Math.sin(T / 260 + i * 2.3))) * mv; g.globalAlpha = u.dead ? .5 : .85; g.fillRect(Math.round(fx - L / 2), Math.round(fy), Math.round(L), 1); } g.globalAlpha = 1;
        if (q.hp < q.u.mhp * .45 && !u.dead && Math.random() < .09) { const p = at(q, u, rnd(-.2, .2), rnd(.35, .5)); smoke(p.x, p.y, rnd(-3, 9), rnd(-30, -18), rnd(3, 6), 1200, true); } }
    }
    const a0 = q => Math.abs(q.dx) > 2;
    function frame(now) {
      if (!alive) return; requestAnimationFrame(frame); let dt = Math.max(0, Math.min(50, now - last)) * rate; last = now; if (hold > 0 && !skip) { hold -= dt / rate; dt = 0; } T += dt;
      camX += (camT - camX) * Math.min(1, dt / 130); let sx = 0, sy = 0; if (T < shT) { const k = (shT - T) / 300; sx = Math.round(Math.sin(T * .09) * shA * k); sy = Math.round(Math.cos(T * .11) * shA * k); }
      const li = lit.filter(l => T < l.t0 + l.d).slice(-6); lit.length = 0; lit.push(...li);
      gl.viewport(0, 0, W, H); const v3 = (n, v) => gl.uniform3fv(U[n], v), f1 = (n, v) => gl.uniform1f(U[n], v); gl.uniform2f(U.uR, W, H); f1('uT', T / 1000 + 20); f1('uHz', HZ); f1('uLand', o.land ? 1 : 0); f1('uMoon', lk.moon || 0); f1('uMist', lk.mist || .3); f1('uX', camX * 1.2); v3('uS0', lk.s0); v3('uS1', lk.s1); v3('uHill', lk.hill); v3('uW0', o.land ? lk.g0 : lk.w0); v3('uW1', o.land ? lk.g1 : lk.w1); v3('uSun', lk.sun); v3('uAmb', lk.amb); gl.uniform1i(U.uNF, li.length); if (li.length) gl.uniform4fv(U.uF, new Float32Array(li.flatMap(l => [l.x - camX + sx, l.y + sy, l.r, l.a * (1 - (T - l.t0) / l.d)]))); gl.drawArrays(gl.TRIANGLES, 0, 3);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(gc, 0, sy); g.translate(Math.round(-camX) + sx, sy);
      if (o.land) { const y = Math.round(H * HZ), dark = lk.mist ? '#2c211c' : '#2f2a1c', lit2 = lk.mist ? '#6b4a33' : '#7a6138'; for (let i = -6; i < W + 20; i += 5) { const h = 15 + ((i * 7919) % 5), x = i - Math.round(camX * .3 % 5); g.fillStyle = dark; g.fillRect(x, y - h + 6, 4, h); g.fillRect(x + 1, y - h + 4, 2, 2); g.fillStyle = lit2; g.fillRect(x + 1, y - h + 7, 1, h - 2); } g.fillStyle = dark; g.fillRect(-20, y - 2, W + 40, 2); g.fillStyle = 'rgba(20,14,8,.35)'; g.fillRect(-20, y + 6, W + 40, 3); }
      const all = []; for (const q of [L, R]) for (const u of q.units) all.push([q, u]); all.sort((m, n) => (m[0].y + m[1].oy) - (n[0].y + n[1].oy)); for (const [q, u] of all) unit(q, u);
      for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i], k = (T - p.t0) / p.d; if (k >= 1) { ps.splice(i, 1); continue; } if (k < 0) continue; const s = k * p.d / 1000;
        if (p.k === 'sm') { const e = out(k), x = p.x + p.vx * e, y = p.y + p.vy * e, r = p.r * (.6 + e * 1.5), a = (1 - k) * (1 - k); for (let j = 0; j < 4; j++) { const q = j * 1.57 + p.s, c = p.c, sh = j < 2 ? 1 : .84; g.fillStyle = `rgba(${c[0] * sh | 0},${c[1] * sh | 0},${c[2] * sh | 0},${a * .62})`; g.beginPath(); g.arc(Math.round(x + Math.cos(q) * r * .45), Math.round(y + Math.sin(q) * r * .38), Math.max(1, Math.round(r * .68)), 0, 7); g.fill(); } }
        else if (p.k === 'bo') { const r = p.r * (.5 + .6 * out(k)); g.save(); g.globalCompositeOperation = 'lighter'; for (const [c, q] of [[`rgba(214,70,18,${.8 * (1 - k)})`, 1], [`rgba(255,160,52,${1 - k})`, .7], [`rgba(255,246,205,${1 - k})`, .4]]) { g.fillStyle = c; g.beginPath(); g.arc(Math.round(p.x), Math.round(p.y), Math.max(1, r * q), 0, 7); g.fill(); } g.restore(); }
        else if (p.k === 'fl') { g.fillStyle = `rgba(255,226,140,${1 - k})`; g.beginPath(); g.moveTo(p.x, p.y - 3); g.lineTo(p.x + p.dir * 22 * (1 - k * .4), p.y); g.lineTo(p.x, p.y + 3); g.fill(); }
        else if (p.k === 'ba') { const x = p.x + (p.x2 - p.x) * k, y = p.y + (p.y2 - p.y) * k - Math.sin(k * Math.PI) * p.h; for (let j = 3; j > 0; j--) { const q = Math.max(0, k - j * .045); g.fillStyle = `rgba(235,230,220,${.34 - j * .08})`; g.fillRect(Math.round(p.x + (p.x2 - p.x) * q) - 1, Math.round(p.y + (p.y2 - p.y) * q - Math.sin(q * Math.PI) * p.h) - 1, 3, 3); } g.fillStyle = '#14131a'; g.beginPath(); g.arc(Math.round(x), Math.round(y), 3, 0, 7); g.fill(); g.fillStyle = '#9a9cb0'; g.fillRect(Math.round(x) - 1, Math.round(y) - 2, 2, 1); }
        else if (p.k === 'ro' || p.k === 'ar') { const f = q => [p.x + (p.x2 - p.x) * q, p.y + (p.y2 - p.y) * q - Math.sin(q * Math.PI) * p.h], [x, y] = f(k), [u, v] = f(Math.max(0, k - .05)); g.lineWidth = 1; if (p.k === 'ro') { g.fillStyle = 'rgba(255,190,90,.95)'; g.fillRect(Math.round(u) - 1, Math.round(v) - 1, 3, 2); if (Math.random() < .5) smoke(u, v, 0, -5, 2, 420, false); } g.strokeStyle = '#2a1a0c'; g.beginPath(); g.moveTo(u, v + 1); g.lineTo(x, y + 1); g.stroke(); g.strokeStyle = '#ead9a8'; g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke(); }
        else if (p.k === 'tr') { const b = Math.max(0, k - .4); g.strokeStyle = `rgba(255,232,160,${1 - k * .4})`; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x + (p.x2 - p.x) * b, p.y + (p.y2 - p.y) * b); g.lineTo(p.x + (p.x2 - p.x) * k, p.y + (p.y2 - p.y) * k); g.stroke(); }
        else if (p.k === 'sp') { const hh = Math.sin(Math.min(1, k * 1.2) * Math.PI) * 44 * p.r, w = 8 * p.r; for (let j = -6; j <= 6; j++) { const q = hh * Math.exp(-j * j * .075) * (.82 + .18 * Math.sin(j * 5.3 + p.x + T / 45)); g.fillStyle = j % 2 ? `rgba(196,226,236,${.85 * (1 - k)})` : `rgba(240,250,252,${.95 * (1 - k)})`; g.fillRect(Math.round(p.x + j * w * .16 * (1 + k * .5)), Math.round(p.y - q + Math.abs(j) * .4), 1 + (j & 1), Math.round(q)); } g.strokeStyle = `rgba(228,244,250,${.8 * (1 - k)})`; g.lineWidth = 1; g.beginPath(); g.ellipse(p.x, p.y, 6 + k * 24, 2 + k * 6, 0, 0, 7); g.stroke(); }
        else if (p.k === 'dr') { g.globalAlpha = 1 - k; g.fillStyle = p.c; g.fillRect(Math.round(p.x + p.vx * s), Math.round(p.y + p.vy * s + 130 * s * s), p.s, p.s); g.globalAlpha = 1; }
        else if (p.k === 'ch') { g.save(); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.translate(Math.round(p.x + p.vx * s), Math.round(p.y + p.vy * s + 150 * s * s)); g.rotate(p.r + p.v * s); g.fillStyle = p.c; g.fillRect(-p.s, -1, p.s * 2, 2); g.restore(); }
        else if (p.k === 'sl') { g.save(); g.translate(p.x, p.y); g.scale(p.dir, 1); g.rotate(-.7 + k * .5); g.strokeStyle = `rgba(255,252,236,${1 - k})`; g.lineWidth = 3 * (1 - k) + 1; g.beginPath(); g.arc(0, 0, p.r, -1.4, -1.4 + Math.min(1, k * 2.2) * 2.5); g.stroke(); g.restore(); } }
      for (let i = nums.length - 1; i >= 0; i--) { const q = nums[i], k = (T - q.t0) / 900; if (k >= 1) { nums.splice(i, 1); continue; } const pop = k < .1 ? 1.5 - k * 5 : 1, z = Math.round((q.big ? 27 : 20) * pop); g.globalAlpha = k > .75 ? (1 - k) * 4 : 1; g.font = `900 ${z}px "UI","Malgun Gothic",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#160a08'; const y = Math.max(z + 14, q.y) - out(Math.min(1, k * 2.4)) * 12; g.strokeText(q.text, q.x, y); g.fillStyle = q.col; g.fillText(q.text, q.x, y); g.globalAlpha = 1; }
      g.setTransform(1, 0, 0, 1, 0, 0); if (flash > .01 && !o.still) { g.fillStyle = `rgba(255,240,214,${flash})`; g.fillRect(0, 0, W, H); flash *= Math.exp(-(now - (frame.p || now)) / 70); } frame.p = now;
    }
    const onSkip = e => { if (e.type === 'keydown' && !['Space', 'Enter', 'Escape'].includes(e.code)) return; e.preventDefault(); e.stopPropagation(); skip = true; rate = 9; hold = 0; }; el.addEventListener('pointerdown', onSkip); addEventListener('keydown', onSkip, true); G.DUEL.skip = () => { skip = true; rate = 9; };
    requestAnimationFrame(frame); requestAnimationFrame(() => el.classList.add('on')); await wait(300);
    try { for (const r of o.strikes) await strike(r); await wait(skip ? 0 : 160); } catch (e) { console.error(e); }
    el.classList.remove('on'); el.classList.add('off'); await new Promise(r => setTimeout(r, skip ? 120 : 260)); alive = false; removeEventListener('keydown', onSkip, true); el.remove(); busy = false; return true;
  }
  G.DUEL = { play, init, skip() { } };
})(window);
