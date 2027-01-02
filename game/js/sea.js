/* 살아 있는 지도: 물결·물거품·구름 그늘·나무 흔들림·때에 따른 빛을 셰이더로 그림 (WebGL2가 없으면 멈춘 그림을 그대로 씀) */
(function (G) {
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uMap,uMask; uniform vec2 uS; uniform float uFoam,uT,uFog,uCloud,uGlit,uWind; uniform vec3 uTint,uSun; uniform vec2 uFlow; uniform vec4 uZone;
uniform int uNS,uNL; uniform vec4 uShip[40]; uniform vec4 uLit[24]; uniform vec3 uLitC[24];
out vec4 o;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*43.7); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float wave(vec2 p,float t){ return n(p*vec2(.028,.062)+vec2(t*.26,t*.14))*.56+n(p*vec2(.06,.13)+vec2(-t*.3,t*.26))*.30+n(p*vec2(.14,.27)+vec2(t*.42,-t*.36))*.14; }
float bayer(vec2 p){ ivec2 q=ivec2(p)&3; int k=q.x+q.y*4; int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(b[k])+.5)/16.; }
void main(){
  vec2 P=vec2(gl_FragCoord.x,uS.y-gl_FragCoord.y), q=floor(P*.5)*2.+1.; float by=bayer(floor(P*.5));
  vec3 m=texture(uMask,P/uS).rgb; float d=(m.r-.50196)*127.5; float t=uT; vec3 c; bool water=d>0.;
  if(water){
    float deep=smoothstep(4.,46.,d); vec2 fl=uFlow*(step(uZone.x,P.x)*step(P.x,uZone.z)*step(uZone.y,P.y)*step(P.y,uZone.w)); float turb=m.b;
    vec2 w=q-fl*t*26.; float a=wave(w,t),b=wave(w+vec2(3.,0.),t),e=wave(w+vec2(0.,3.),t); vec2 gr=vec2(b-a,e-a);
    vec2 P2=P+round(gr*vec2(26.,18.)*(.35+deep)); float d2=(texture(uMask,P2/uS).r-.50196)*127.5; c=texture(uMap,(d2>1.?P2:P)/uS).rgb;
    float lum=dot(gr,normalize(vec2(-.7,-.75)))*9.; c*=1.+clamp(lum,-.3,.36)*(.34+.22*deep);
    // 잔물결 마루: 옆으로 긴 밝은 획
    float r1=n(vec2(w.x*.035+t*.10,w.y*.16-t*.22)),r2=n(vec2(w.x*.05-t*.16,w.y*.21+t*.13)+19.); float cr=smoothstep(.60,.80,r1*.62+r2*.5);
    c=mix(c,c*1.28+vec3(.035,.055,.06),step(by*.75+.12,cr)*(.25+.45*deep));
    // 햇빛 반짝임
    float s=h(floor(w*.5)+floor(t*3.+h(floor(w*.5))*7.)); float band=n(q*.013+vec2(t*.05,0.)); c+=uSun*step(.9965-.006*uGlit*band,s)*step(.52,a)*(.35+uGlit*.55);
    c+=uSun*uGlit*.10*smoothstep(.5,.8,a)*band;
    // 물살
    float sp=length(fl)+turb*.8; if(sp>.05){ vec2 u=vec2(P.x*.018,P.y*.17); float k=n(u-vec2(fl.x*t*.9+(1.-step(.01,abs(fl.x)))*t*.25,fl.y*t*2.))*.6+n(u*2.1-vec2(fl.x*t*1.7,fl.y*t*3.4)+7.)*.4; float fo=smoothstep(.60-.14*turb,.78,k)*clamp(length(fl)*.35+turb,0.,1.); c=mix(c,vec3(.86,.95,.97),step(by,fo)*.55); }
    // 물가 물거품: 밀려왔다 빠지는 띠 둘
    float nn=n(q*.07+vec2(t*.15,-t*.1)); float ph=d*.34-t*.95+nn*5.; float lap=smoothstep(.55,1.,sin(ph))*smoothstep(17.,3.,d)*step(.36,n(q*.16+t*.2)); float edge=smoothstep(3.4+1.8*sin(t*.95+nn*6.),.4,d);
    c=mix(c,c*.72+vec3(.10,.21,.22),smoothstep(26.,0.,d)*.28); c=mix(c,vec3(.90,.965,.97),clamp(step(by*.9+.08,lap)*.62+edge*.72,0.,.85)*uFoam);
    // 배 둘레 물결
    c*=mix(1.,.86,deep);
    for(int i=0;i<uNS;i++){ vec2 r=(P-uShip[i].xy)*vec2(1.,1.9); float l=length(r); if(l<60.){ float v=uShip[i].z, ring=sin(l*.42-t*(3.2+v*5.)+uShip[i].w); float k=exp(-max(l-22.,0.)*(.085-.04*v)); c*=1.-.20*exp(-l*l*.0016); c=mix(c,vec3(.84,.94,.97),step(by,smoothstep(.45,1.,ring)*k*step(19.,l)*(.34+.5*v))*.62); } }
  } else {
    float tr=smoothstep(.15,.6,m.g); float gust=n(q*.012-vec2(t*.34,t*.08)*uWind); float sw=sin(t*(1.6+uWind)+P.x*.06+P.y*.11+gust*6.)*tr*(.45+gust);
    c=texture(uMap,(P+vec2(round(sw*1.05),0.))/uS).rgb; c*=1.+tr*(smoothstep(.55,.8,gust)*.24-.05);
    c*=mix(1.,.80,smoothstep(-7.,-1.,d)*(.55+.45*sin(t*.95)));   // 젖은 물가
  }
  float cl=smoothstep(.50,.66,n(q*.0042+vec2(-t*.014,t*.005))*.68+n(q*.011+vec2(-t*.02,0.))*.32); c*=1.-uCloud*floor(cl*3.+by)/3.;
  c*=uTint;
  vec3 L=vec3(0.); for(int i=0;i<uNL;i++){ vec2 r=(P-uLit[i].xy)*vec2(1.,1.25); float l=length(r)/uLit[i].z; if(l<1.){ float k=(1.-l)*(1.-l)*uLit[i].w; k=floor(k*7.+by)/7.; L+=uLitC[i]*k*(water?1.15:.95); } }
  c+=(c*1.7+.045)*L;
  if(uFog>0.){ float f=n(P*.0052+vec2(t*.021,0.))*.6+n(P*.013+vec2(-t*.03,t*.012))*.4; f=smoothstep(.40,.78,f); c=mix(c,vec3(.86,.80,.80)*uTint,f*uFog); }
  o=vec4(c,1.);
}`;
  let gl, cv, pr, U = {}, ok = null, cur = null, last = 0, lost = false; const tex = {}, want = {};
  const LOOK = {
    '맑음': { tint: [1, 1, 1], sun: [1, .97, .84], glit: .45, cloud: .17, fog: 0, wind: 1 },
    '새벽': { tint: [1.0, .84, .84], sun: [1, .72, .42], glit: 1, cloud: .12, fog: .20, wind: .7 },
    '밤': { tint: [.80, .88, 1.05], sun: [.75, .86, 1], glit: .75, cloud: .12, fog: .12, wind: .8 },
    '썰물': { tint: [1.02, .98, .92], sun: [1, .93, .72], glit: .6, cloud: .14, fog: .08, wind: .9 },
  };
  function init() {
    if (ok !== null) return ok; ok = false;
    try {
      cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl) return false;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => { lost = false; for (const k in tex) delete tex[k]; build(); });
      ok = build();
    } catch (e) { console.warn('바다 셰이더를 쓰지 못해 멈춘 지도를 씁니다', e); } return ok;
  }
  function build() {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    U = {}; for (let i = 0, k = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < k; i++) { const nm = gl.getActiveUniform(pr, i).name; U[nm.replace('[0]', '')] = gl.getUniformLocation(pr, nm); }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); return true;
  }
  const img = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s; });
  const up = (i, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, f); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return t; };
  /* 지도 자료(글로 담은 그림)는 그 싸움에 들어갈 때만 불러옴 */
  function load(id) {
    if (want[id]) return want[id];
    return want[id] = new Promise(r => { if (!init()) return r(false); const s = document.createElement('script'); s.src = `assets/maps/${id}.js`; s.onerror = () => r(false);
      s.onload = async () => { try { const d = G.MAPGL[id], [a, b] = await Promise.all([img(d.img), img(d.mask)]); tex[id] = { a, b, w: a.width, h: a.height }; delete G.MAPGL[id]; r(true); } catch (e) { r(false); } }; document.head.appendChild(s); });
  }
  function ready(id) { return !!(ok && !lost && tex[id]); }
  /* s = { id, T, weather, ships:[[x,y,빠르기,위상]…], lights:[[x,y,반지름,세기,[r,g,b]]…], flow, zone } → 그린 캔버스 */
  function draw(s) {
    const m = tex[s.id]; if (!ready(s.id)) return null; if (!m.ta) { m.ta = up(m.a, gl.NEAREST); m.tb = up(m.b, gl.LINEAR); }
    if (cur === s.id && s.T - last < (G.SEA.gap || 31) && !s.force) return cv; cur = s.id; last = s.T;
    if (cv.width !== m.w || cv.height !== m.h) { cv.width = m.w; cv.height = m.h; } gl.viewport(0, 0, m.w, m.h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.ta); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m.tb); gl.uniform1i(U.uMap, 0); gl.uniform1i(U.uMask, 1);
    const L = LOOK[s.weather] || LOOK['맑음']; gl.uniform2f(U.uS, m.w, m.h); gl.uniform1f(U.uT, s.T / 1000 % 3600); gl.uniform1f(U.uFog, L.fog); gl.uniform1f(U.uFoam, L.foam == null ? 1 : L.foam); gl.uniform1f(U.uCloud, L.cloud); gl.uniform1f(U.uGlit, L.glit); gl.uniform1f(U.uWind, L.wind); gl.uniform3fv(U.uTint, L.tint); gl.uniform3fv(U.uSun, L.sun);
    const f = s.flow || [0, 0], z = s.zone || [0, 0, 0, 0]; gl.uniform2f(U.uFlow, f[0], f[1]); gl.uniform4f(U.uZone, z[0], z[1], z[2], z[3]);
    const S = s.ships.slice(0, 40), Li = s.lights.slice(-24); gl.uniform1i(U.uNS, S.length); gl.uniform1i(U.uNL, Li.length); if (S.length) gl.uniform4fv(U.uShip, new Float32Array(S.flat())); if (Li.length) { gl.uniform4fv(U.uLit, new Float32Array(Li.flatMap(l => l.slice(0, 4)))); gl.uniform3fv(U.uLitC, new Float32Array(Li.flatMap(l => l[4]))); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
  }
  G.SEA = { load, ready, draw, LOOK };
})(window);
