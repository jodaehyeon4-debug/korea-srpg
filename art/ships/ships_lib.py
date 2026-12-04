"""이순신전 배 스프라이트 — Blender 모델링·렌더 라이브러리
쓰는 법(Blender 파이썬):  exec(open(r'...\\ships_lib.py', encoding='utf-8').read()); run('panok')
- 'srpg_ships' 장면 안에서만 만들고, 렌더 뒤 지운다(같은 Blender를 쓰는 다른 작업을 건드리지 않음).
- 카메라: 직교, 55도 내려다봄, 화면 위 = 북(+Y). 빛: 왼쪽 위(조조전식).
- 출력: art/ships/render/{배}_{진영}_{방향 e/n/w/s}_{프레임 0~3}.png (256px, 투명)
"""
import bpy, bmesh, math, os
from mathutils import Vector

OUT = r'C:\Users\PC\Documents\srpg-isunsin\art\ships\render'
PFX = 'SRPG_'          # 이 라이브러리가 만드는 모든 객체 이름 앞에 붙음

# ── 장면 ──
def scene():
    sc = bpy.data.scenes.get('srpg_ships') or bpy.data.scenes.new('srpg_ships')
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 256
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    try: sc.eevee.taa_render_samples = 32
    except Exception: pass
    w = bpy.data.worlds.get('srpg_world') or bpy.data.worlds.new('srpg_world'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (0.45, 0.55, 0.75, 1); bg.inputs[1].default_value = 0.16
    def ensure(name, make):
        ob = bpy.data.objects.get(PFX + name)
        if not ob: ob = make(); ob.name = PFX + name
        if ob.name not in sc.collection.objects: sc.collection.objects.link(ob)
        return ob
    def mkcam():
        d = bpy.data.cameras.new(PFX + 'cam'); d.type = 'ORTHO'; return bpy.data.objects.new(PFX + 'cam', d)
    cam = ensure('cam', mkcam); cam.data.ortho_scale = 12
    el = math.radians(50); dist = 40
    cam.location = (0, -dist * math.cos(el), dist * math.sin(el)); cam.rotation_euler = (math.radians(90) - el, 0, 0)
    sc.camera = cam
    def mksun(n, e):
        def f():
            d = bpy.data.lights.new(PFX + n, 'SUN'); d.energy = e; d.angle = math.radians(3); return bpy.data.objects.new(PFX + n, d)
        return f
    key = ensure('key', mksun('key', 1.9)); key.data.energy = 1.9; key.rotation_euler = (math.radians(42), math.radians(-28), math.radians(-35))
    fill = ensure('fill', mksun('fill', 0.5)); fill.data.energy = 0.5; fill.rotation_euler = (math.radians(60), math.radians(30), math.radians(150))
    return sc

# ── 재질 ──
TOON = True   # 셀 셰이딩: 빛을 3단(그림자·중간·밝음)으로 끊어 도트에 맞춤
def mat(name, rgb, rough=0.85, metal=0.0):
    n = PFX + name
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if not TOON:
        p = nt.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (*rgb, 1)
        p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
        nt.links.new(p.outputs[0], out.inputs[0]); return m
    d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new('ShaderNodeShaderToRGB')
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation = 'CONSTANT'
    el = ramp.color_ramp.elements
    el[0].position = 0.0; el[0].color = (0.42, 0.42, 0.5, 1)
    el[1].position = 0.18; el[1].color = (0.72, 0.72, 0.76, 1)
    e3 = el.new(0.42); e3.color = (1.0, 1.0, 1.0, 1)
    if metal > 0.5: e4 = el.new(0.7); e4.color = (1.5, 1.45, 1.3, 1)
    mix = nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1.0
    mix.inputs[1].default_value = (*rgb, 1)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.0
    nt.links.new(d.outputs[0], s2r.inputs[0]); nt.links.new(s2r.outputs[0], bw.inputs[0]); nt.links.new(bw.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
    m['base'] = list(rgb)
    return m
def materials():
    return {
        'wood_d': mat('wood_d', (0.10, 0.05, 0.022)), 'wood': mat('wood', (0.24, 0.12, 0.05)), 'wood_l': mat('wood_l', (0.33, 0.19, 0.08)),
        'deck': mat('deck', (0.26, 0.15, 0.07)), 'cloth': mat('cloth', (0.80, 0.76, 0.66)), 'cloth_d': mat('cloth_d', (0.62, 0.55, 0.42)),
        'black': mat('black', (0.025, 0.022, 0.02), 0.55), 'shell': mat('shell', (0.035, 0.05, 0.042), 0.45), 'shell2': mat('shell2', (0.07, 0.10, 0.08), 0.5), 'jwood': mat('jwood', (0.07, 0.045, 0.03)), 'iron': mat('iron', (0.42, 0.42, 0.44), 0.35, 0.8),
        'gold': mat('gold', (0.78, 0.55, 0.15), 0.35, 0.85), 'pillar': mat('pillar', (0.55, 0.06, 0.04)), 'tile': mat('tile', (0.05, 0.05, 0.07), 0.6),
        'plaster': mat('plaster', (0.78, 0.76, 0.70)), 'oarw': mat('oarw', (0.13, 0.07, 0.03)), 'dragon': mat('dragon', (0.62, 0.10, 0.05)),
        'obang_y': mat('obang_y', (0.85, 0.62, 0.08)), 'obang_r': mat('obang_r', (0.70, 0.07, 0.05)), 'obang_w': mat('obang_w', (0.85, 0.84, 0.80)), 'obang_k': mat('obang_k', (0.05, 0.05, 0.06)),
        'TEAM': mat('TEAM', (0.05, 0.22, 0.85), 0.7),
    }
TEAMS = {'blue': (0.05, 0.22, 0.85), 'green': (0.06, 0.48, 0.12), 'red': (0.78, 0.05, 0.04)}
def set_team(M, team):
    nt = M['TEAM'].node_tree
    for n in nt.nodes:
        if n.type == 'MIX_RGB': n.inputs[1].default_value = (*TEAMS[team], 1)
        if n.type == 'BSDF_PRINCIPLED': n.inputs['Base Color'].default_value = (*TEAMS[team], 1)

# ── 모양 도우미 ──
def _link(ob, parent):
    bpy.data.scenes['srpg_ships'].collection.objects.link(ob)
    if parent: ob.parent = parent
    return ob
def empty(name, parent=None, loc=(0, 0, 0)):
    ob = bpy.data.objects.new(PFX + name, None); _link(ob, parent); ob.location = loc; return ob
def _mesh(name, bm, m, parent):
    me = bpy.data.meshes.new(PFX + name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    return _link(bpy.data.objects.new(PFX + name, me), parent)
def box(name, size, loc, m, parent, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    ob = _mesh(name, bm, m, parent); ob.location = loc; ob.rotation_euler = rot; return ob
def cyl(name, r, h, loc, m, parent, rot=(0, 0, 0), seg=10, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    ob = _mesh(name, bm, m, parent); ob.location = loc; ob.rotation_euler = rot; return ob
def hull(name, L, W, H, m, parent, bow=0.35, stern=0.15, sheer=0.25, flat_bow=0.5, flat_stern=0.55, bottomW=0.72, z0=0.0, N=14):
    """+x = 뱃머리. 단면은 위가 넓은 사다리꼴, 앞뒤로 갈수록 좁아지고(flat_*: 끝 폭 비율) 들림(sheer)."""
    bm = bmesh.new(); secs = []
    for i in range(N + 1):
        t = i / N; x = -L / 2 + L * t
        if t > 1 - bow: k = (t - (1 - bow)) / bow; wf = 1 - (1 - flat_bow) * k * k
        elif t < stern: k = (stern - t) / stern; wf = 1 - (1 - flat_stern) * k * k
        else: wf = 1
        sh = sheer * ((2 * t - 1) ** 2) * H
        w = W / 2 * wf; zt = z0 + H + sh
        secs.append([bm.verts.new((x, -w, zt)), bm.verts.new((x, -w * bottomW, z0)), bm.verts.new((x, w * bottomW, z0)), bm.verts.new((x, w, zt))])
    for a, b in zip(secs, secs[1:]):
        for j in range(3): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        bm.faces.new((a[3], a[0], b[0], b[3]))
    bm.faces.new(list(reversed(secs[0]))); bm.faces.new(secs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _mesh(name, bm, m, parent)
def hiproof(name, w, d, h, loc, m, parent, flare=0.25):
    """처마가 들린 우진각 지붕"""
    bm = bmesh.new(); c = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    b = [bm.verts.new((x * w / 2, y * d / 2, 0)) for x, y in c]
    e = [bm.verts.new((x * (w / 2 + flare), y * (d / 2 + flare), h * 0.18)) for x, y in c]
    t = [bm.verts.new((x * w * 0.2, y * d * 0.06, h)) for x, y in c]
    for i in range(4):
        j = (i + 1) % 4; bm.faces.new((b[i], b[j], e[j], e[i])); bm.faces.new((e[i], e[j], t[j], t[i]))
    bm.faces.new(list(reversed(b))); bm.faces.new(t)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _mesh(name, bm, m, parent); ob.location = loc; return ob
def dome(name, L, W, H, loc, m, parent):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context='VERTS')
    bmesh.ops.scale(bm, vec=Vector((L / 2, W / 2, H)), verts=bm.verts)
    ob = _mesh(name, bm, m, parent); ob.location = loc; return ob
def oars(prefix, parent, n, x0, x1, y, z, length, m, dip=28):
    for s in (1, -1):
        for i in range(n):
            x = x0 + (x1 - x0) * (i / max(1, n - 1))
            piv = empty(f'{prefix}_piv_{s}_{i}', parent, (x, s * y, z)); piv['oar'] = s
            arm = empty(f'{prefix}_arm_{s}_{i}', piv); arm.rotation_euler = (s * math.radians(dip), 0, 0); arm['dip'] = dip
            box(f'{prefix}_oar_{s}_{i}', (0.09, length, 0.07), (0, s * length / 2, 0), m, arm)
            box(f'{prefix}_blade_{s}_{i}', (0.26, 0.55, 0.05), (0, s * (length - 0.25), 0), m, arm)
def mast(prefix, parent, x, h, sail_w, sail_h, M, z0, sail='cloth', battens=0):
    cyl(prefix + '_mast', 0.11, h, (x, 0, z0 + h / 2), M['wood_d'], parent)
    if sail_w:
        box(prefix + '_sail', (0.1, sail_w, sail_h), (x + 0.14, 0, z0 + h - sail_h / 2 - 0.3), M[sail], parent)
        box(prefix + '_yard', (0.14, sail_w * 1.08, 0.12), (x + 0.14, 0, z0 + h - 0.25), M['wood_d'], parent)
        for k in range(battens):
            box(f'{prefix}_bat{k}', (0.12, sail_w * 1.02, 0.06), (x + 0.15, 0, z0 + h - 0.3 - sail_h * (k + 1) / (battens + 1)), M['wood_d'], parent)
def flag(prefix, parent, loc, w, h, m, M, pole_h=None):
    ph = pole_h or h * 1.6
    cyl(prefix + '_pole', 0.05, ph, (loc[0], loc[1], loc[2] + ph / 2), M['wood_d'], parent)
    piv = empty(prefix + '_fpiv', parent, (loc[0], loc[1], loc[2] + ph - h / 2 - 0.05)); piv['flag'] = 1
    box(prefix + '_flag', (w, 0.05, h), (-w / 2, 0, 0), m, piv)
def nobori(prefix, parent, loc, h, m, M):
    """일본 배의 세로 깃발(노보리)"""
    cyl(prefix + '_pole', 0.05, h + 0.4, (loc[0], loc[1], loc[2] + (h + 0.4) / 2), M['wood_d'], parent)
    piv = empty(prefix + '_fpiv', parent, (loc[0] - 0.2, loc[1], loc[2] + 0.3 + h / 2)); piv['flag'] = 1
    box(prefix + '_flag', (0.42, 0.05, h), (0, 0, 0), m, piv)

# ── 배 6종 ──
def build_panok(M, R):
    hull('pk_hull', 9.0, 3.3, 1.0, M['wood_d'], R, bow=0.3, stern=0.18, sheer=0.35, flat_bow=0.62)
    box('pk_upper', (7.6, 4.0, 0.8), (0, 0, 1.5), M['wood'], R)
    box('pk_deck', (7.4, 3.8, 0.06), (0, 0, 1.92), M['deck'], R)
    for s in (1, -1):
        for i in range(13):
            box(f'pk_cren_{s}_{i}', (0.42, 0.16, 0.5 if i % 2 == 0 else 0.32), (-3.6 + i * 0.6, s * 1.95, 2.15 if i % 2 == 0 else 2.06), M['wood_l'], R)
        for i in range(6): box(f'pk_port_{s}_{i}', (0.3, 0.05, 0.2), (-2.6 + i * 1.0, s * 2.02, 1.5), M['black'], R)
    for xx in (3.75, -3.75):
        for j in range(6): box(f'pk_crenx_{xx}_{j}', (0.16, 0.5, 0.45 if j % 2 == 0 else 0.3), (xx, -1.6 + j * 0.64, 2.12), M['wood_l'], R)
    for px, py in ((-2.4, -0.7), (-2.4, 0.7), (-1.0, -0.7), (-1.0, 0.7)): cyl('pk_pil', 0.09, 1.0, (px, py, 2.45), M['pillar'], R)
    box('pk_jfloor', (1.8, 1.8, 0.1), (-1.7, 0, 1.97), M['wood_l'], R)
    hiproof('pk_roof', 1.9, 1.9, 0.9, (-1.7, 0, 2.95), M['tile'], R)
    mast('pk_m1', R, 1.5, 4.0, 3.2, 2.4, M, 1.95, battens=3)
    mast('pk_m2', R, -0.1, 3.3, 2.5, 1.9, M, 1.95, battens=2)
    flag('pk_f1', R, (-3.55, 0, 2.3), 1.3, 0.85, M['TEAM'], M, pole_h=1.9)
    for k, (fx, fy) in enumerate(((3.55, 1.6), (3.55, -1.6), (-3.55, 1.6), (-3.55, -1.6))):
        flag(f'pk_fo{k}', R, (fx, fy, 2.3), 0.55, 0.42, M[['obang_y', 'obang_r', 'obang_w', 'obang_k'][k]], M, pole_h=1.2)
    oars('pk', R, 8, -2.8, 2.6, 1.7, 0.95, 2.1, M['oarw'])
def build_turtle(M, R):
    hull('tt_hull', 8.6, 3.0, 1.0, M['wood_d'], R, bow=0.28, stern=0.2, sheer=0.3, flat_bow=0.6)
    box('tt_upper', (7.2, 3.5, 0.7), (0, 0, 1.4), M['wood'], R)
    for s in (1, -1):
        for i in range(6): box(f'tt_port_{s}_{i}', (0.28, 0.05, 0.18), (-2.5 + i * 1.0, s * 1.77, 1.45), M['black'], R)
    dome('tt_shell', 7.4, 3.6, 1.35, (0, 0, 1.75), M['shell'], R)
    # 등딱지 무늬 띠 + 쇠못
    # 등딱지 판 테두리: 돔 표면을 따라 밝은 나무 띠(가로·세로)
    for i in range(7):
        x = -3.0 + i * 1.0
        for j in range(-3, 4):
            y = j * 0.5; r2 = 1 - (x / 3.7) ** 2 - (y / 1.8) ** 2
            if r2 <= 0.05: continue
            zz = 1.75 + 1.35 * math.sqrt(r2)
            box(f'tt_plate_{i}_{j}', (0.9, 0.42, 0.05), (x, y, zz + 0.02), M['shell2'] if (i + j) % 2 == 0 else M['shell'], R, rot=(math.atan2(-y / 1.8 * 1.35, 1.0) * 0.6, math.atan2(x / 3.7 * 1.35, 1.0) * 0.6, 0))
    box('tt_spine', (6.4, 0.2, 0.12), (0, 0, 3.12), M['wood_d'], R)
    for i in range(9):
        for j in range(-2, 3):
            x = -3.0 + i * 0.75; y = j * 0.62
            zz = 1.75 + 1.35 * math.sqrt(max(0.0, 1 - (x / 3.7) ** 2 - (y / 1.8) ** 2))
            cyl(f'tt_spike_{i}_{j}', 0.09, 0.4, (x, y, zz + 0.2), M['iron'], R, seg=5, r2=0.0)
    # 용머리
    box('tt_neck', (1.0, 0.7, 0.6), (4.1, 0, 1.75), M['dragon'], R)
    box('tt_head', (0.8, 0.9, 0.75), (4.6, 0, 2.05), M['dragon'], R)
    box('tt_jaw', (0.5, 0.6, 0.18), (5.0, 0, 1.82), M['gold'], R)
    for s in (1, -1): cyl(f'tt_horn{s}', 0.07, 0.5, (4.4, s * 0.3, 2.6), M['gold'], R, seg=5, r2=0.0)
    flag('tt_f1', R, (-3.4, 0, 2.0), 1.1, 0.7, M['TEAM'], M, pole_h=1.8)
    oars('tt', R, 8, -2.7, 2.5, 1.5, 0.9, 2.0, M['oarw'])
def build_scout(M, R):
    hull('sc_hull', 4.8, 1.55, 0.6, M['wood'], R, bow=0.4, stern=0.2, sheer=0.45, flat_bow=0.3)
    box('sc_deck', (3.8, 1.3, 0.05), (0, 0, 0.62), M['deck'], R)
    box('sc_cabin', (0.9, 0.9, 0.45), (-1.3, 0, 0.85), M['wood_l'], R)
    hiproof('sc_roof', 1.0, 1.0, 0.45, (-1.3, 0, 1.08), M['tile'], R, flare=0.15)
    mast('sc_m', R, 0.5, 2.6, 1.7, 1.4, M, 0.6, battens=2)
    flag('sc_f', R, (-2.1, 0, 0.7), 0.8, 0.55, M['TEAM'], M, pole_h=1.5)
    oars('sc', R, 3, -1.1, 1.1, 0.75, 0.55, 1.3, M['oarw'])
def build_jp_big(M, R):
    hull('jb_hull', 9.6, 3.6, 1.1, M['black'], R, bow=0.3, stern=0.12, sheer=0.25, flat_bow=0.45, flat_stern=0.8)
    # 배 전체를 두른 나무 방패벽(矢倉)
    box('jb_walls', (8.4, 3.9, 1.0), (-0.2, 0, 1.6), M['jwood'], R)
    box('jb_wtop', (8.5, 4.0, 0.12), (-0.2, 0, 2.15), M['black'], R)
    for s in (1, -1):
        for i in range(9): box(f'jb_slit_{s}_{i}', (0.22, 0.05, 0.14), (-3.8 + i * 0.9, s * 1.97, 1.75), M['black'], R)
        box(f'jb_gold_{s}', (8.5, 0.06, 0.08), (-0.2, s * 2.0, 1.15), M['gold'], R)
    box('jb_roofdeck', (8.2, 3.7, 0.08), (-0.2, 0, 2.2), M['jwood'], R)
    # 망루(天守): 2층 탑
    box('jb_t1', (3.0, 2.4, 1.0), (-0.8, 0, 2.75), M['plaster'], R)
    hiproof('jb_r1', 3.1, 2.5, 0.55, (-0.8, 0, 3.25), M['tile'], R, flare=0.3)
    box('jb_t2', (1.8, 1.5, 0.75), (-0.8, 0, 3.95), M['plaster'], R)
    hiproof('jb_r2', 1.9, 1.6, 0.7, (-0.8, 0, 4.3), M['tile'], R, flare=0.28)
    for k in range(2): box(f'jb_win{k}', (0.05, 1.6, 0.2), ((-2.31, 0.71)[k], 0, 2.85), M['black'], R)
    cyl('jb_shachi', 0.08, 0.35, (-0.8, 0, 5.05), M['gold'], R, seg=6)
    mast('jb_m', R, 2.4, 3.6, 0, 0, M, 2.2)
    for k, (x, y) in enumerate(((3.4, 1.7), (3.4, -1.7), (1.6, 1.85), (1.6, -1.85), (-3.6, 1.7), (-3.6, -1.7))):
        nobori(f'jb_nb{k}', R, (x, y, 2.2), 1.5, M['TEAM'], M)
    oars('jb', R, 9, -3.6, 3.0, 1.85, 0.95, 2.1, M['oarw'])
def build_jp_mid(M, R):
    hull('jm_hull', 7.4, 2.4, 0.9, M['black'], R, bow=0.42, stern=0.12, sheer=0.35, flat_bow=0.22, flat_stern=0.75)
    box('jm_deck', (5.8, 2.1, 0.06), (-0.3, 0, 0.95), M['jwood'], R)
    for s in (1, -1):
        box(f'jm_wall_{s}', (5.6, 0.12, 0.55), (-0.4, s * 1.12, 1.22), M['jwood'], R)
        box(f'jm_wtop_{s}', (5.7, 0.16, 0.08), (-0.4, s * 1.12, 1.5), M['black'], R)
    box('jm_cabin', (1.6, 1.6, 0.8), (-2.2, 0, 1.38), M['plaster'], R)
    hiproof('jm_roof', 1.7, 1.7, 0.6, (-2.2, 0, 1.78), M['tile'], R, flare=0.2)
    mast('jm_m', R, 0.6, 3.6, 2.6, 2.2, M, 0.95, sail='cloth_d', battens=4)
    for k, (x, y) in enumerate(((2.1, 1.0), (2.1, -1.0), (-3.2, 0.8))):
        nobori(f'jm_nb{k}', R, (x, y, 1.0), 1.2, M['TEAM'], M)
    oars('jm', R, 7, -2.6, 2.2, 1.15, 0.8, 1.8, M['oarw'])
def build_jp_small(M, R):
    hull('js_hull', 4.8, 1.35, 0.55, M['black'], R, bow=0.45, stern=0.12, sheer=0.5, flat_bow=0.15, flat_stern=0.8)
    box('js_deck', (3.6, 1.1, 0.05), (-0.2, 0, 0.58), M['jwood'], R)
    for s in (1, -1):
        for i in range(4): box(f'js_shield_{s}_{i}', (0.7, 0.08, 0.4), (-1.5 + i * 0.85, s * 0.66, 0.8), M['jwood'], R)
    for i in range(3): box(f'js_crew{i}', (0.3, 0.3, 0.45), (-1.0 + i * 0.8, 0, 0.82), M['black'], R)
    nobori('js_nb', R, (-1.9, 0, 0.6), 1.2, M['TEAM'], M)
    oars('js', R, 4, -1.4, 1.2, 0.68, 0.5, 1.4, M['oarw'], dip=24)
BUILD = {'panok': build_panok, 'turtle': build_turtle, 'scout': build_scout, 'jp_big': build_jp_big, 'jp_mid': build_jp_mid, 'jp_small': build_jp_small}
TEAMS_OF = {'panok': ['blue', 'green'], 'turtle': ['blue', 'green'], 'scout': ['blue', 'green'], 'jp_big': ['red'], 'jp_mid': ['red'], 'jp_small': ['red']}

# ── 노 젓기·깃발 프레임 ──
SWEEP = [-22, -8, 10, 22]; LIFT = [0, -10, -14, -4]; WAVE = [-9, -3, 6, 2]
def set_frame(objs, f):
    for o in objs:
        if 'oar' in o: o.rotation_euler = (0, 0, math.radians(SWEEP[f]) * o['oar'])
        if 'dip' in o:
            s = 1 if o.parent and o.parent.get('oar', 1) > 0 else -1
            o.rotation_euler = (s * math.radians(o['dip'] + LIFT[f]), 0, 0)
        if 'flag' in o: o.rotation_euler = (0, 0, math.radians(WAVE[f]))

def clear():
    for o in list(bpy.data.objects):
        if o.name.startswith(PFX) and o.type not in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.name.startswith(PFX) and me.users == 0: bpy.data.meshes.remove(me)

def build(kind):
    sc = scene(); clear(); M = materials()
    R = empty('root_' + kind); BUILD[kind](M, R)
    return sc, M, R

DIRS = {'e': 0, 'n': 90, 'w': 180, 's': 270}
def run(kind, teams=None, dirs='enws', frames=(0, 1, 2, 3), keep=False, tag=None):
    """배 하나를 만들고 진영·방향·프레임별로 렌더한 뒤 지움. 렌더한 파일 경로 목록을 돌려줌."""
    os.makedirs(OUT, exist_ok=True)
    sc, M, R = build(kind)
    objs = [o for o in bpy.data.objects if o.name.startswith(PFX)]
    win = bpy.context.window; prev = win.scene
    paths = []
    try:
        win.scene = sc
        for team in (teams or TEAMS_OF[kind]):
            set_team(M, team)
            for d in dirs:
                R.rotation_euler = (0, 0, math.radians(DIRS[d]))
                for f in frames:
                    set_frame(objs, f)
                    p = os.path.join(OUT, f'{kind}_{team}_{d}_{f}{("_" + tag) if tag else ""}.png'); sc.render.filepath = p
                    bpy.ops.render.render(write_still=True); paths.append(p)
    finally:
        win.scene = prev
        if not keep: clear()
    return paths
