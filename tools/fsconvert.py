"""Convert FreeSurfer fsaverage (ico7) to a compact ico6 web file for brain3d.js.

Output: brain-fsavg6.bin =
  uint32 header length, JSON header (UTF-8), then typed arrays at the offsets
  the header lists (all little-endian).
Per hemisphere: mid (midthickness) and inflated positions as int16 (x100 mm),
sulcal depth as int8 (x10), region id uint8, V1 retinotopy (u, v) as int16 (x100).
Faces (shared by both hemispheres) as uint16.
Coordinates are FreeSurfer RAS (x right, y anterior, z superior).
"""
import sys, json, struct, heapq
import numpy as np

SRC = sys.argv[1]; OUT = sys.argv[2]
K, A, VSQ = 17.3, 0.75, 0.55
N6 = 40962

def read_surf(p):
    with open(p, 'rb') as f:
        assert f.read(3) == b'\xff\xff\xfe'
        f.readline(); f.readline()
        nv, nf = struct.unpack('>ii', f.read(8))
        v = np.frombuffer(f.read(nv * 12), '>f4').reshape(nv, 3).astype(np.float64)
        fc = np.frombuffer(f.read(nf * 12), '>i4').reshape(nf, 3).astype(np.int64)
    return v, fc

def read_curv(p):
    with open(p, 'rb') as f:
        assert f.read(3) == b'\xff\xff\xff'
        nv, nf, vpv = struct.unpack('>iii', f.read(12))
        return np.frombuffer(f.read(nv * 4), '>f4').astype(np.float64)

def read_label(p):
    rows = [l.split() for l in open(p).read().splitlines()[2:] if l.strip()]
    return np.array([int(r[0]) for r in rows], dtype=np.int64)

def read_annot(p):
    with open(p, 'rb') as f:
        nv = struct.unpack('>i', f.read(4))[0]
        d = np.frombuffer(f.read(nv * 8), '>i4').reshape(nv, 2)
        lab = np.zeros(nv, np.int64); lab[d[:, 0]] = d[:, 1]
        assert struct.unpack('>i', f.read(4))[0] == 1
        n = struct.unpack('>i', f.read(4))[0]
        names = {}
        if n < 0:
            struct.unpack('>i', f.read(4)); l = struct.unpack('>i', f.read(4))[0]; f.read(l)
            n = struct.unpack('>i', f.read(4))[0]
            for _ in range(n):
                struct.unpack('>i', f.read(4)); l = struct.unpack('>i', f.read(4))[0]
                name = f.read(l).rstrip(b'\x00').decode()
                r, g, b, t = struct.unpack('>4i', f.read(16))
                names[r + g * 256 + b * 65536] = name
        else:
            raise SystemExit('old annot format not handled')
    return np.array([names.get(x, '') for x in lab])

def ico6_faces(f7):
    """fsaverage is nested: the first 40962 vertices form ico6. Each ico7 'corner' face
    (one ico6 vertex + two midpoints) maps to one ico6 face via the midpoints' parents."""
    nb = {}
    for a, b, c in f7:
        for x, y in ((a, b), (b, c), (c, a)):
            nb.setdefault(x, set()).add(y); nb.setdefault(y, set()).add(x)
    parents = {m: [p for p in nb[m] if p < N6] for m in nb if m >= N6}
    assert all(len(p) == 2 for p in parents.values()), 'nesting assumption failed'
    faces = set(); out = []
    for tri in f7:
        old = [i for i in range(3) if tri[i] < N6]
        if len(old) != 1: continue
        k = old[0]; a = tri[k]; m1 = tri[(k + 1) % 3]; m2 = tri[(k + 2) % 3]
        x = [p for p in parents[m1] if p != a][0]; y = [p for p in parents[m2] if p != a][0]
        key = tuple(sorted((a, x, y)))
        if key in faces: continue
        faces.add(key); out.append((a, x, y))
    out = np.array(out, np.int64)
    assert len(out) == 2 * N6 - 4, len(out)
    return out

def adjacency(faces, pos):
    n = len(pos); nb = [set() for _ in range(n)]
    for a, b, c in faces:
        nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
    return [[(j, float(np.linalg.norm(pos[i] - pos[j]))) for j in nb[i]] for i in range(n)]

def dijkstra(adj, srcs, allowed=None):
    d = np.full(len(adj), np.inf); h = []
    for s in srcs: d[s] = 0; h.append((0.0, s))
    heapq.heapify(h)
    while h:
        dd, i = heapq.heappop(h)
        if dd > d[i]: continue
        for j, w in adj[i]:
            if allowed is not None and not allowed[j]: continue
            nd = dd + w
            if nd < d[j]: d[j] = nd; heapq.heappush(h, (nd, j))
    return d

R = dict(NONE=0, V1=1, V23=2, LEG=3, TRUNK=4, ARM=5, HAND=6, FACE=7, M1=8, WERN=9, BROCA=10, MT=11)
header = {'n': N6, 'k': K, 'a': A, 'vsq': VSQ, 'hemis': {}, 'source': 'FreeSurfer fsaverage (MGH), downsampled to ico6; labels: Fischl et al. 2008 / Hinds et al. 2008 ex vivo maps, Desikan-Killiany aparc.'}
blobs = []; off = [0]
def add(name, arr, hd):
    b = arr.tobytes(); hd[name] = {'o': off[0], 'n': int(arr.size), 't': arr.dtype.name}
    blobs.append(b); off[0] += len(b)
    pad = (-off[0]) % 4
    if pad: blobs.append(b'\0' * pad); off[0] += pad

faces6 = None
allmid = []
H = {}
for h in ('lh', 'rh'):
    white, f7 = read_surf(f'{SRC}/surf/{h}.white'); pial, _ = read_surf(f'{SRC}/surf/{h}.pial'); infl, _ = read_surf(f'{SRC}/surf/{h}.inflated')
    sulc = read_curv(f'{SRC}/surf/{h}.sulc')
    if faces6 is None: faces6 = ico6_faces(f7)
    mid = (white[:N6] + pial[:N6]) / 2
    H[h] = dict(mid=mid, infl=infl[:N6].copy(), sulc=sulc[:N6], aparc=read_annot(f'{SRC}/label/{h}.aparc.annot')[:N6])
    def lab(name):
        m = np.zeros(N6, bool); ids = read_label(f'{SRC}/label/{h}.{name}.label'); m[ids[ids < N6]] = True; return m
    for nm in ('V1', 'V2', 'MT', 'BA1', 'BA2', 'BA3a', 'BA3b', 'BA4a', 'BA4p', 'BA44', 'BA45'):
        H[h][nm] = lab(nm)
    allmid.append(mid)
center = np.concatenate(allmid).mean(0)
print('center', center.round(1))

for h in ('lh', 'rh'):
    d = H[h]; mid = d['mid'] - center; infl = d['infl']
    # inflated surfaces are centred per hemisphere; place them beside each other
    infl = infl - infl.mean(0) + np.array([(-1 if h == 'lh' else 1) * 45.0, 0, 0]) + (mid.mean(0) * np.array([0, 1, 1]))
    adj = adjacency(faces6, mid)
    reg = np.zeros(N6, np.uint8)
    apc = d['aparc']
    # Wernicke: posterior superior temporal gyrus + banks of STS; Broca: BA44/45
    sup_t = (apc == 'superiortemporal') & (mid[:, 1] < np.percentile(mid[apc == 'superiortemporal', 1], 40))
    reg[sup_t | (apc == 'bankssts')] = R['WERN']
    reg[d['BA44'] | d['BA45']] = R['BROCA']
    reg[d['BA4a'] | d['BA4p']] = R['M1']
    s1 = d['BA3b'] | d['BA1'] | d['BA2'] | d['BA3a']
    # body map along the strip (Penfield): use height and medial/lateral position
    z = mid[:, 2]; s1z = z[s1]; zt, zb = np.percentile(s1z, 98), np.percentile(s1z, 2)
    medial = np.abs(mid[:, 0]) < 12
    t = (zt - z) / (zt - zb)
    for i in np.where(s1)[0]:
        if medial[i] or t[i] < 0.10: reg[i] = R['LEG']
        elif t[i] < 0.20: reg[i] = R['TRUNK']
        elif t[i] < 0.33: reg[i] = R['ARM']
        elif t[i] < 0.58: reg[i] = R['HAND']
        else: reg[i] = R['FACE']
    reg[d['MT'] & ~d['V1']] = R['MT']
    reg[d['V2'] & ~d['V1']] = R['V23']
    v1 = d['V1']; reg[v1] = R['V1']
    # ---- V1 retinotopy on the real label ----
    iv1 = np.where(v1)[0]
    # foveal point: the most posterior V1 vertex (occipital pole); far periphery: most anterior
    fov = iv1[np.argmin(mid[iv1, 1])]; ant = iv1[np.argmax(mid[iv1, 1])]
    dv = dijkstra(adj, [fov], v1)
    L = np.nanmax(dv[np.isfinite(dv)])
    # calcarine fundus: deepest V1 vertex (max sulc) in each distance band
    bands = {}
    for i in iv1:
        if not np.isfinite(dv[i]): continue
        b = int(dv[i] // 3);
        if b not in bands or d['sulc'][i] > d['sulc'][bands[b]]: bands[b] = i
    fund = list(bands.values())
    dfund = dijkstra(adj, fund, v1)
    near = {}  # nearest fundus vertex for sign by height
    # sign: above the fundus (cuneus, higher z) = lower visual field
    # find nearest fundus vertex by Euclid in the band
    fz = {b: mid[i, 2] for b, i in bands.items()}
    uu = np.full(N6, np.nan); vv = np.full(N6, np.nan)
    for i in iv1:
        if not np.isfinite(dv[i]): continue
        b = int(dv[i] // 3); fzb = fz.get(b, fz[min(fz, key=lambda k: abs(k - b))])
        sgn = 1.0 if mid[i, 2] >= fzb else -1.0
        uu[i] = dv[i]; vv[i] = sgn * dfund[i]
    # normalise: u along V1 -> 0..80 log-map mm (Horton & Hoyt V1 length); v across -> fraction of local half-width
    scale = 80.0 / L
    u_map = uu * scale
    hw = np.zeros(N6)
    for b in set(int(x // 3) for x in uu[iv1] if np.isfinite(x)):
        sel = iv1[(np.floor(uu[iv1] / 3) == b)]
        for s in (1, -1):
            ss = sel[np.sign(vv[sel]) == s]
            if len(ss): hw[ss] = max(np.max(np.abs(vv[ss])), 1.0)
    frac = np.clip(np.abs(vv) / np.where(hw > 0, hw, 1), 0, 1) * np.sign(vv)
    wimax = K * np.arctan(np.expm1(u_map / K))
    v_mesh = frac * wimax * VSQ                        # stored like the procedural model: v1ToField() undoes VSQ
    print(h, 'V1 vertices', len(iv1), 'V1 length on midthickness %.1f mm' % L, 'area-ish', int(len(iv1)), 'fundus pts', len(fund))
    hd = {}
    add('mid', np.round(mid * 100).astype('<i2'), hd)
    add('infl', np.round(infl * 100).astype('<i2'), hd)
    add('sulc', np.clip(np.round(d['sulc'] * 10), -127, 127).astype('i1'), hd)
    add('region', reg, hd)
    add('uu', np.nan_to_num(np.round(u_map * 100), nan=-32768).clip(-32768, 32767).astype('<i2'), hd)
    add('vv', np.nan_to_num(np.round(v_mesh * 100), nan=-32768).clip(-32768, 32767).astype('<i2'), hd)
    # anchors for labels and scenario targets
    def cen(mask): return (mid[mask].mean(0)).round(2).tolist()
    anchors = {'pole': mid[fov].round(2).tolist(), 'calEnd': mid[ant].round(2).tolist(),
               'cal': mid[fund[len(fund) // 2]].round(2).tolist(),
               'cs': cen(d['BA3a']) if d['BA3a'].any() else cen(s1),
               'syl': cen(apc == 'insula'), 'silent': cen(apc == 'rostralmiddlefrontal'),
               'wern': cen(reg == R['WERN']), 'broca': cen(reg == R['BROCA'])}
    for r in range(1, 12):
        if (reg == r).any(): anchors[str(r)] = cen(reg == r)
    hd['anchors'] = anchors; hd['v1len'] = round(float(L), 1)
    hd['counts'] = {k: int((reg == v).sum()) for k, v in R.items() if v}
    header['hemis'][h] = hd
hdf = {}
add('faces', faces6.astype('<u2'), hdf)
header['faces'] = hdf['faces']
hj = json.dumps(header).encode()
pad = (-(4 + len(hj))) % 4; hj += b' ' * pad
with open(OUT, 'wb') as f:
    f.write(struct.pack('<I', len(hj))); f.write(hj)
    for b in blobs: f.write(b)
print('wrote', OUT, 'bytes', 4 + len(hj) + off[0])
# artifacts cannot serve .bin files, so also write a script that carries the same bytes as base64
import base64
js = OUT[:-4] + '.js' if OUT.endswith('.bin') else OUT + '.js'
with open(OUT, 'rb') as f, open(js, 'w') as g:
    g.write('/* FreeSurfer fsaverage (MGH), modified: see licenses/brain-data-LICENSE.txt. Base64 of the brain-fsavg6 binary format read by brain3d.js. */\nwindow.AURA_BRAIN_B64="' + base64.b64encode(f.read()).decode() + '";\n')
print('wrote', js)
print(json.dumps({h: header['hemis'][h]['counts'] for h in header['hemis']}))
