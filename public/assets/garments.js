// Roupa gerada a partir do corpo base (Character Creator): cada peça é uma casca do corpo,
// afastada à volta do eixo de cada zona (tronco, braços, pernas), a cair como tecido.
export function garmentKit(THREE) {
  const SIDE = n => /_L_/.test(n) ? 'l' : 'r';
  const CAT = n => {
    if (/Toe|Foot/.test(n)) return 'foot'; if (/Pinky|Ring|Mid|Index|Thumb|Hand/.test(n) && !/Toe/.test(n)) return 'hand';
    if (/Forearm|Elbow/.test(n)) return 'farm'; if (/Upperarm/.test(n)) return 'uarm'; if (/Calf/.test(n)) return 'calf'; if (/Thigh|Knee/.test(n)) return 'thigh';
    if (/Pelvis|Hip/.test(n)) return 'pelvis'; if (/Neck|Head|Jaw|Eye|Teeth|Tongue|Facial/.test(n)) return 'neck'; return 'spine';
  };
  const AXG = c => c.cat === 'uarm' || c.cat === 'farm' || c.cat === 'hand' ? 'arm' + c.s : c.cat === 'thigh' || c.cat === 'calf' || c.cat === 'foot' ? 'leg' + c.s : 'trunk';
  const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function base(root) {
    const bodies = []; const bones = {};
    root.traverse(o => { if (o.isSkinnedMesh && /Body/.test(o.name)) bodies.push(o); if (o.isBone) bones[o.name] = o; });
    root.updateMatrixWorld(true);
    const body = bodies[0], g = body.geometry, pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const all = []; for (const b of bodies) { const I = b.geometry.index; for (let k = 0; k < I.count; k++) all.push(I.getX(k)); }
    const jn = body.skeleton.bones.map(b => b.name), jc = jn.map(n => ({ cat: CAT(n), s: SIDE(n) }));
    const J = n => { const p = new THREE.Vector3(); bones[n].getWorldPosition(p); return body.worldToLocal(p); };
    const P = {};
    for (const s of ['L', 'R']) { const k = s.toLowerCase();
      P['sh' + k] = J(`CC_Base_${s}_Upperarm`); P['el' + k] = J(`CC_Base_${s}_Forearm`); P['wr' + k] = J(`CC_Base_${s}_Hand`);
      P['hip' + k] = J(`CC_Base_${s}_Thigh`); P['kn' + k] = J(`CC_Base_${s}_Calf`); P['an' + k] = J(`CC_Base_${s}_Foot`); P['toe' + k] = J(`CC_Base_${s}_ToeBase`); }
    P.pelvis = J('CC_Base_Pelvis'); P.neck = J('CC_Base_NeckTwist01'); P.head = J('CC_Base_Head'); P.chest = J('CC_Base_Spine02');
    const box = new THREE.Box3().setFromBufferAttribute(pos), ht = box.max.y - box.min.y, floor = box.min.y;
    // por vértice: zona dominante e partilha por eixo (tronco / braço / perna)
    const n = pos.count, dom = new Array(n), share = new Array(n);
    for (let i = 0; i < n; i++) { let bw = -1, bc = null; const sh = {};
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w <= 0) continue; const c = jc[si.getComponent(i, k)]; if (w > bw) { bw = w; bc = c; } const ax = AXG(c); sh[ax] = (sh[ax] || 0) + w; }
      dom[i] = bc || { cat: 'spine', s: 'l' }; share[i] = sh; }
    const spineIdx = jn.indexOf('CC_Base_Spine02'), neckIdx = jn.indexOf('CC_Base_NeckTwist01');
    return { root, bodies, body, pos, nor, si, sw, all, jn, P, ht, floor, dom, share, spineIdx, neckIdx };
  }
  const segT = (p, a, b) => { const ab = b.clone().sub(a); return p.clone().sub(a).dot(ab) / ab.lengthSq(); };

  // tecido: cor, grão, e padrão (ganga, flanela, malha)
  const texCache = new Map();
  function fabric(hex, kind = '') {
    const key = hex + kind; if (texCache.has(key)) return texCache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, 512, 512);
    const c = new THREE.Color(hex), rgb = k => `rgba(${c.r * 255 * k | 0},${c.g * 255 * k | 0},${c.b * 255 * k | 0},`;
    for (let i = 0; i < 9000; i++) { x.fillStyle = rgb(0.8 + Math.random() * 0.4) + '0.35)'; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    if (kind === 'denim') { x.strokeStyle = 'rgba(255,255,255,0.07)'; for (let i = -512; i < 512; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 512, 512); x.stroke(); } }
    if (kind === 'flannel') for (let i = 0; i < 512; i += 48) { x.fillStyle = 'rgba(20,20,30,0.35)'; x.fillRect(i, 0, 14, 512); x.fillRect(0, i, 512, 14); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i + 24, 0, 4, 512); x.fillRect(0, i + 24, 512, 4); }
    if (kind === 'knit') { x.strokeStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 512; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); } }
    if (kind === 'leather') { for (let i = 0; i < 1400; i++) { x.strokeStyle = 'rgba(0,0,0,0.12)'; x.beginPath(); const a = Math.random() * 512, b = Math.random() * 512; x.moveTo(a, b); x.lineTo(a + Math.random() * 10 - 5, b + Math.random() * 10 - 5); x.stroke(); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(key, t); return t;
  }

  // peça genérica: teste por vértice, folga, queda e alisamento; devolve SkinnedMesh
  function shell(B, test, o) {
    const { pos, nor, si, sw, all, ht, P, dom, share } = B;
    const keep = new Uint8Array(pos.count); B.cover = B.cover || new Uint8Array(pos.count); for (let i = 0; i < pos.count; i++) if ((keep[i] = test(i) ? 1 : 0) && !o.noCover) B.cover[i] = 1;
    const ix = []; for (let f = 0; f < all.length; f += 3) { const a = all[f], b = all[f + 1], c = all[f + 2]; if (keep[a] && keep[b] && keep[c]) ix.push(a, b, c); }
    // soldar por posição
    const wid = new Int32Array(pos.count).fill(-1), wm = new Map(), rep = []; let nw = 0;
    for (const i of ix) if (wid[i] < 0) { const k = Math.round(pos.getX(i) * 4000) + ',' + Math.round(pos.getY(i) * 4000) + ',' + Math.round(pos.getZ(i) * 4000); let w = wm.get(k); if (w === undefined) { w = nw++; wm.set(k, w); rep.push(i); } wid[i] = w; }
    const nb = Array.from({ length: nw }, () => new Set()), ec = new Map();
    for (let f = 0; f < ix.length; f += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const A = wid[ix[f + a]], B2 = wid[ix[f + b]]; if (A === B2) continue; nb[A].add(B2); nb[B2].add(A); const k = Math.min(A, B2) + '_' + Math.max(A, B2); ec.set(k, (ec.get(k) || 0) + 1); }
    const bnd = new Uint8Array(nw), bnb = Array.from({ length: nw }, () => []);
    for (const [k, c] of ec) if (c === 1) { const [a, b] = k.split('_').map(Number); bnd[a] = bnd[b] = 1; bnb[a].push(b); bnb[b].push(a); }
    const bp = new Float32Array(nw * 3), bn = new Float32Array(nw * 3), wp = new Float32Array(nw * 3);
    const PA = o.gpos || pos.array; for (let w = 0; w < nw; w++) { const i = rep[w]; for (let c = 0; c < 3; c++) { bp[w * 3 + c] = PA[i * 3 + c]; bn[w * 3 + c] = nor.array[i * 3 + c]; } }
    // distância (pela superfície) até à borda mais próxima, e que borda é (gola, punho, bainha, cós)
    const dB = new Float32Array(nw).fill(1e9), lab = new Array(nw).fill(null);
    for (let w = 0; w < nw; w++) if (bnd[w]) { dB[w] = 0; lab[w] = o.bkind ? o.bkind(rep[w]) : 'b'; }
    const DD = (a, b) => Math.hypot(bp[a * 3] - bp[b * 3], bp[a * 3 + 1] - bp[b * 3 + 1], bp[a * 3 + 2] - bp[b * 3 + 2]);
    for (let it = 0; it < 80; it++) { let ch = false; for (let k = 0; k < nw; k++) { const w = it % 2 ? nw - 1 - k : k; for (const q of nb[w]) { const d = dB[q] + DD(w, q); if (d < dB[w] - 1e-7) { dB[w] = d; lab[w] = lab[q]; ch = true; } } } if (!ch) break; }
    const ctx = { nw, wp, bp, bn, bnd, rep, nb, B, dB, lab };
    // eixos
    const AX = {};
    for (const s of ['l', 'r']) { AX['arm' + s] = [P['sh' + s], P['wr' + s]]; AX['leg' + s] = [P['hip' + s].clone().setY(P['hip' + s].y + 0.03 * ht), P['an' + s]]; }
    AX.trunk = [new THREE.Vector3(P.pelvis.x, P.neck.y, P.chest.z), new THREE.Vector3(P.pelvis.x, P.pelvis.y - 0.12 * ht, P.chest.z)];
    const TB = 48, AB = 28, env = {}, V = new THREE.Vector3(), info = Array.from({ length: nw }, () => ({}));
    const frame = key => { const [a, b] = AX[key], d = b.clone().sub(a).normalize(), ref = key === 'trunk' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0); const u = ref.clone().addScaledVector(d, -ref.dot(d)).normalize(); return [a, b, d, u, new THREE.Vector3().crossVectors(d, u)]; };
    const FR = {}; for (const k in AX) FR[k] = frame(k);
    for (let w = 0; w < nw; w++) { const sh = share[rep[w]]; V.set(bp[w * 3], bp[w * 3 + 1], bp[w * 3 + 2]);
      for (const key of Object.keys(sh)) { if (!FR[key]) continue; const [a, b, d, u, v2] = FR[key], L = a.distanceTo(b); let t = V.clone().sub(a).dot(d) / L; t = Math.max(0, Math.min(1, t));
        const c0 = a.clone().addScaledVector(d, t * L), rv = V.clone().sub(c0), r = rv.length(), th = Math.atan2(rv.dot(v2), rv.dot(u));
        const tb = Math.min(TB - 1, t * TB | 0), abn = ((th + Math.PI) / (2 * Math.PI) * AB | 0) % AB;
        info[w][key] = { t, tb, abn, c0, dir: rv.normalize(), r };
        if (sh[key] > 0.6) { const E = env[key] || (env[key] = new Float32Array(TB * AB)); E[tb * AB + abn] = Math.max(E[tb * AB + abn], r); } } }
    for (const [key, E] of Object.entries(env)) { const F = new Float32Array(E.length);
      for (let tb = 0; tb < TB; tb++) for (let a = 0; a < AB; a++) { let m = 0; for (let d = -3; d <= 3; d++) { const t2 = tb + d; if (t2 < 0 || t2 >= TB) continue; for (let e = -1; e <= 1; e++) m = Math.max(m, E[t2 * AB + (a + e + AB) % AB]); } F[tb * AB + a] = m; }
      const dr = key === 'trunk' ? o.drape : key.startsWith('leg') ? o.legDrape ?? o.drape : o.armDrape ?? o.drape;
      for (let tb = 1; tb < TB; tb++) for (let a = 0; a < AB; a++) F[tb * AB + a] = Math.max(F[tb * AB + a], F[(tb - 1) * AB + a] * dr);
      // buracos do envelope (ângulos sem vértices): o vizinho mais próximo
      for (let tb = 0; tb < TB; tb++) for (let a = 0; a < AB; a++) if (!F[tb * AB + a]) { for (let e = 1; e < AB / 2; e++) { const q = Math.max(F[tb * AB + (a + e) % AB], F[tb * AB + (a - e + AB) % AB]); if (q) { F[tb * AB + a] = q; break; } } }
      env[key] = F; }
    if (o.offset) for (let w = 0; w < nw; w++) { const d = o.offset(w, ctx) * ht; for (let c = 0; c < 3; c++) wp[w * 3 + c] = bp[w * 3 + c] + bn[w * 3 + c] * d; }
    else for (let w = 0; w < nw; w++) { const sh = share[rep[w]]; let tot = 0; const acc = new THREE.Vector3();
      for (const key of Object.keys(sh)) { const I = info[w][key]; if (!I || !env[key]) continue;
        let R = Math.max(I.r, env[key][I.tb * AB + I.abn]), slack = o.slack;
        if (key === 'trunk') { const k = sst(0.02, 0.2, I.t); R = I.r + (R - I.r) * k; slack *= 0.35 + 0.65 * k; }   // gola junto ao pescoço
        acc.addScaledVector(I.c0.clone().addScaledVector(I.dir, R + slack * ht), sh[key]); tot += sh[key]; }
      if (tot > 0) { acc.multiplyScalar(1 / tot); wp[w * 3] = acc.x; wp[w * 3 + 1] = acc.y; wp[w * 3 + 2] = acc.z; }
      else for (let c = 0; c < 3; c++) wp[w * 3 + c] = bp[w * 3 + c] + bn[w * 3 + c] * o.thick * ht; }
    if (o.pre) o.pre(ctx);
    // alisar: interior com Laplace; bordas só ao longo da própria borda (bainhas direitas)
    const tmp = new Float32Array(nw * 3), need = o.thick * ht;
    for (let it = 0; it < (o.smooth ?? 6); it++) {
      for (let w = 0; w < nw; w++) { const L = bnd[w] ? bnb[w] : [...nb[w]]; if (L.length < 2) { for (let c = 0; c < 3; c++) tmp[w * 3 + c] = wp[w * 3 + c]; continue; }
        for (let c = 0; c < 3; c++) { let s = 0; for (const q of L) s += wp[q * 3 + c]; tmp[w * 3 + c] = wp[w * 3 + c] * 0.4 + s / L.length * 0.6; } }
      for (let w = 0; w < nw; w++) { let d = 0; for (let c = 0; c < 3; c++) d += (tmp[w * 3 + c] - bp[w * 3 + c]) * bn[w * 3 + c]; if (d < need) for (let c = 0; c < 3; c++) tmp[w * 3 + c] += bn[w * 3 + c] * (need - d); }
      wp.set(tmp); }
    if (o.post) o.post(ctx);
    const np = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) if (wid[i] >= 0) for (let c = 0; c < 3; c++) np[i * 3 + c] = wp[wid[i] * 3 + c];
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(np, 3)); gg.setAttribute('uv', B.body.geometry.attributes.uv); gg.setAttribute('skinIndex', si); gg.setAttribute('skinWeight', sw); gg.setIndex(ix);
    if (o.colors) { const N = o.rgba ? 4 : 3, col = new Float32Array(pos.count * N); for (let i = 0; i < pos.count; i++) if (wid[i] >= 0) { const cc = o.colors(wid[i], wp, ctx); col[i * N] = cc.r; col[i * N + 1] = cc.g; col[i * N + 2] = cc.b; if (N === 4) col[i * N + 3] = cc.a ?? 1; } gg.setAttribute('color', new THREE.BufferAttribute(col, N)); }
    gg.computeVertexNormals();
    const m = new THREE.SkinnedMesh(gg, new THREE.MeshStandardMaterial({ map: o.tex, roughness: o.rough ?? 0.9, vertexColors: !!o.colors, transparent: !!o.rgba, alphaTest: o.rgba ? 0.02 : 0 }));
    m.bind(B.body.skeleton, B.body.bindMatrix); B.body.parent.add(m); m.frustumCulled = false; ctx.gg = gg; m.userData.ctx = ctx; return m;
  }

  // ---- utilitários para acessórios presos à roupa
  const grey = k => new THREE.Color(k, k, k);
  function skinned(B, geo, mat, skinOf) {           // skinOf(vertexIndex) -> [i0..i3, w0..w3]
    const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const r = skinOf(i); for (let k = 0; k < 4; k++) { si[i * 4 + k] = r[k]; sw[i * 4 + k] = r[4 + k]; } }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const m = new THREE.SkinnedMesh(geo, mat); m.bind(B.body.skeleton, B.body.bindMatrix); B.body.parent.add(m); m.frustumCulled = false; return m; }
  const skinAt = (B, i) => [B.si.getX(i), B.si.getY(i), B.si.getZ(i), B.si.getW(i), B.sw.getX(i), B.sw.getY(i), B.sw.getZ(i), B.sw.getW(i)];
  const rigid = idx => [idx, 0, 0, 0, 1, 0, 0, 0];
  // faixa de linhas (rows[r][c] Vector3) -> geometria
  function stripGeo(rows, closed = false) {
    const R = rows.length, C = rows[0].length, p = [], uv = [], ix = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { p.push(rows[r][c].x, rows[r][c].y, rows[r][c].z); uv.push(c / (C - 1) * 3, r / (R - 1)); }
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - (closed ? 0 : 1); c++) { const c2 = (c + 1) % C, a = r * C + c, b = r * C + c2, d = (r + 1) * C + c, e = (r + 1) * C + c2; ix.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
  // laço da borda de uma peça (ex.: gola), ordenado pelo ângulo à volta do centro (0 = frente)
  function loop(ctx, kind) {
    const { nw, wp, bnd, lab, rep } = ctx, L = []; for (let w = 0; w < nw; w++) if (bnd[w] && lab[w] === kind) L.push(w);
    let cx = 0, cy = 0, cz = 0; for (const w of L) { cx += wp[w * 3]; cy += wp[w * 3 + 1]; cz += wp[w * 3 + 2]; } cx /= L.length; cy /= L.length; cz /= L.length;
    const pts = L.map(w => { const p = new THREE.Vector3(wp[w * 3], wp[w * 3 + 1], wp[w * 3 + 2]); return { w, i: rep[w], p, a: Math.atan2(p.x - cx, p.z - cz), r: new THREE.Vector3(p.x - cx, 0, p.z - cz).normalize() }; }).sort((a, b) => a.a - b.a);
    // menos pontos e alisados (a borda do corpo é irregular)
    const K = 40, out = []; for (let k = 0; k < K; k++) { const a0 = -Math.PI + (k + 0.5) / K * 2 * Math.PI; let best = null; for (const q of pts) { const d = Math.abs(Math.atan2(Math.sin(q.a - a0), Math.cos(q.a - a0))); if (!best || d < best.d) best = { ...q, d }; } out.push({ ...best, a: a0 }); }
    for (let it = 0; it < 3; it++) { const ys = out.map((q, k) => (out[(k + K - 1) % K].p.y + q.p.y * 2 + out[(k + 1) % K].p.y) / 4); out.forEach((q, k) => { q.p = q.p.clone(); q.p.y = ys[k]; }); }
    return { pts: out, c: new THREE.Vector3(cx, cy, cz) }; }

  // ---- peças
  // style: 'tee' (gola e mangas com debrum), 'flannel' (camisa: gola dobrada, carcela, botões, punhos), 'hoodie' (punhos e cós em canelado franzido, capuz)
  function top(B, sleeve, tex, fit = 1, o = {}) {
    const { pos, P, dom, ht } = B, v = new THREE.Vector3(), style = o.style || 'tee';
    const test = i => { v.fromBufferAttribute(pos, i); const d = dom[i];
      if (d.cat === 'spine') return true; if (d.cat === 'pelvis') return v.y > P.pelvis.y - 0.03 * ht; if (d.cat === 'neck') return v.y < P.neck.y - 0.012 * ht;
      if (d.cat === 'uarm') return sleeve !== 'none' && (sleeve === 'long' || segT(v, P['sh' + d.s], P['el' + d.s]) < 0.5);
      if (d.cat === 'farm') return sleeve === 'long' && segT(v, P['el' + d.s], P['wr' + d.s]) < 0.9; return false; };
    const bkind = i => { const d = dom[i]; if (d.cat === 'uarm' || d.cat === 'farm' || d.cat === 'hand') return 'cuff'; return pos.getY(i) > P.chest.y ? 'neck' : 'hem'; };
    // canelado: punhos e cós apertam (a camisola fica fofa por cima)
    const pre = ({ nw, wp, bp, dB, lab }) => { if (style === 'tee') return; const band = (style === 'hoodie' ? 0.045 : 0.03) * ht, tight = style === 'hoodie' ? 0.45 : 0.6;
      for (let w = 0; w < nw; w++) { if ((lab[w] !== 'cuff' && lab[w] !== 'hem') || dB[w] > band) continue; if (style === 'flannel' && lab[w] === 'hem') continue;
        const k = tight + (1 - tight) * sst(band * 0.5, band, dB[w]); for (let c = 0; c < 3; c++) wp[w * 3 + c] = bp[w * 3 + c] + (wp[w * 3 + c] - bp[w * 3 + c]) * k; } };
    const colors = (w, wp, { dB, lab, bp }) => { const L = lab[w], d = dB[w];
      if (style === 'hoodie') { if ((L === 'cuff' || L === 'hem') && d < 0.03 * ht) return grey(0.78); if (L === 'neck' && d < 0.012 * ht) return grey(0.78); }
      if (style === 'tee') { if (L === 'neck' && d < 0.011 * ht) return grey(0.8); if (L === 'cuff' && d < 0.014 * ht) return grey(0.9); }
      if (style === 'flannel') { const x = Math.abs(bp[w * 3] - P.pelvis.x); if (bp[w * 3 + 2] > P.chest.z && L !== 'cuff' && x < 0.014 * ht) return grey(x > 0.009 * ht ? 0.55 : 0.92); if (L === 'cuff' && d < 0.032 * ht) return grey(d > 0.026 * ht ? 0.6 : 0.92); }
      return grey(1); };
    const m = shell(B, test, { thick: 0.006, slack: 0.011 * fit, drape: 0.992, armDrape: 0.985, smooth: 8, tex, bkind, pre, colors, ...o });
    if (style === 'flannel') { collar(B, m, tex); buttons(B, m); }
    if (style === 'hoodie') hood(B, m, tex);
    return m;
  }
  // gola de camisa dobrada para fora, aberta à frente
  function collar(B, m, tex) {
    const { ht } = B, { pts } = loop(m.userData.ctx, 'neck'), up = new THREE.Vector3(0, 1, 0);
    const sel = pts.filter(q => Math.abs(q.a) > 0.5);  // aberta à frente
    const k = sel.findIndex((q, i) => i > 0 && q.a - sel[i - 1].a > 0.5); const ord = k > 0 ? sel.slice(k).concat(sel.slice(0, k)) : sel;  // começa num lado da abertura
    const rows = [0, 1, 2, 3].map(r => ord.map(q => { const back = Math.abs(q.a) / Math.PI, ext = 0.022 + 0.01 * back;
      if (r === 0) return q.p.clone().addScaledVector(q.r, 0.002 * ht);
      if (r === 1) return q.p.clone().addScaledVector(up, 0.018 * ht).addScaledVector(q.r, 0.004 * ht);
      if (r === 2) return q.p.clone().addScaledVector(up, 0.016 * ht).addScaledVector(q.r, 0.012 * ht);
      return q.p.clone().addScaledVector(up, -0.004 * ht).addScaledVector(q.r, ext * ht); }));
    const g = stripGeo(rows), C = ord.length;
    return skinned(B, g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }), i => skinAt(B, ord[i % C].i));
  }
  // botões na carcela
  function buttons(B, m) {
    const { ht, P, floor } = B, { nw, wp, rep, gg } = m.userData.ctx, nor = gg.attributes.normal, geos = [], idx = [];
    let ymin = 1e9; for (let w = 0; w < nw; w++) ymin = Math.min(ymin, wp[w * 3 + 1]);
    for (let y = ymin + 0.03 * ht; y < P.neck.y - 0.05 * ht; y += 0.075 * ht) { let best = -1, bd = 1e9;
      for (let w = 0; w < nw; w++) { if (wp[w * 3 + 2] < P.chest.z) continue; const d = Math.abs(wp[w * 3] - P.pelvis.x) + Math.abs(wp[w * 3 + 1] - y); if (d < bd) { bd = d; best = w; } }
      if (best < 0) continue; const i = rep[best], n = new THREE.Vector3().fromBufferAttribute(nor, i).normalize(), p = new THREE.Vector3(wp[best * 3], wp[best * 3 + 1], wp[best * 3 + 2]).addScaledVector(n, 0.0025 * ht);
      const g = new THREE.CylinderGeometry(0.0055 * ht, 0.0055 * ht, 0.002 * ht, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); g.translate(p.x, p.y, p.z); geos.push(g); idx.push(i); }
    if (!geos.length) return; const pa = [], ia = []; let off = 0, own = [];
    geos.forEach((g, k) => { const gi = g.toNonIndexed(); const a = gi.attributes.position.array; for (let j = 0; j < a.length; j++) pa.push(a[j]); for (let j = 0; j < a.length / 3; j++) own.push(idx[k]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pa, 3)); g.computeVertexNormals();
    return skinned(B, g, new THREE.MeshStandardMaterial({ color: '#e8e0d0', roughness: 0.4 }), j => skinAt(B, own[j]));
  }
  // capuz caído nas costas: sai da gola, faz um saco que assenta nas costas
  function hood(B, m, tex) {
    const { ht, spineIdx } = B, { pts } = loop(m.userData.ctx, 'neck'), up = new THREE.Vector3(0, 1, 0);
    const sel = pts.filter(q => Math.abs(q.a) > 1.15); const k = sel.findIndex((q, i) => i > 0 && q.a - sel[i - 1].a > 0.5); const ord = k > 0 ? sel.slice(k).concat(sel.slice(0, k)) : sel;
    const prof = [[0, 0.004], [0.03, 0.014], [0.045, 0.045], [0.02, 0.08], [-0.04, 0.095], [-0.1, 0.075], [-0.14, 0.04], [-0.15, 0.02]];   // [sobe, afasta] ao longo do capuz
    const rows = prof.map(([dy, dr]) => ord.map(q => { const b = Math.min(1, (Math.PI - Math.abs(q.a)) / (Math.PI - 1.15)), s = Math.cos(b * Math.PI / 2) * 0.9 + 0.1;
      return q.p.clone().addScaledVector(up, dy * ht * (dy > 0 ? s * s : s)).addScaledVector(q.r, dr * ht * (0.3 + 0.7 * s)); }));
    const g = stripGeo(rows), C = ord.length;
    return skinned(B, g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }), i => { const r = i / C | 0; return r < 2 ? skinAt(B, ord[i % C].i) : rigid(spineIdx); });
  }
  // style: 'jeans' (cós, costura lateral, bainha amarrotada), 'cargo' (cinto, fivela, bolsos laterais)
  function pants(B, len, tex, fit = 1, o = {}) {
    const { pos, P, dom, ht } = B, v = new THREE.Vector3(), style = o.style || 'jeans';
    const test = i => { v.fromBufferAttribute(pos, i); const d = dom[i];
      if (d.cat === 'pelvis') return true; if (d.cat === 'spine') return v.y < P.pelvis.y + 0.045 * ht; if (d.cat === 'thigh') return len !== 'shorts' || segT(v, P['hip' + d.s], P['kn' + d.s]) < 0.75;
      if (d.cat === 'calf') return len !== 'shorts' && segT(v, P['kn' + d.s], P['an' + d.s]) < 0.94; return false; };
    const bkind = i => { const c = dom[i].cat; return c === 'thigh' || c === 'calf' ? 'hem' : 'waist'; };
    // a roupa não segue o volume da virilha: frente plana a descer do baixo-ventre e a recolher entre as pernas
    const gpos = pos.array.slice(); let nch = 0, cx = P.pelvis.x, hy = (P.hipl.y + P.hipr.y) / 2; let zAb = -1e9;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); if (Math.abs(x - cx) < 0.03 * ht && y > hy + 0.02 * ht && y < hy + 0.05 * ht) zAb = Math.max(zAb, pos.getZ(i)); }
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (z < P.pelvis.z || y > hy + 0.04 * ht || y < hy - 0.14 * ht) continue;
      const a = sst(0.075 * ht, 0.035 * ht, Math.abs(x - cx)); if (a <= 0) continue; const lim = zAb - 0.004 * ht - Math.max(0, hy + 0.03 * ht - y) * 0.45;
      if (z > lim) { gpos[i * 3 + 2] = z + (lim - z) * a; nch++; } }
    // bainha a assentar no sapato: pregas à volta do tornozelo
    const pre = ({ nw, wp, bn, bp, dB, lab }) => { const band = 0.09 * ht; for (let w = 0; w < nw; w++) { if (lab[w] !== 'hem' || dB[w] > band) continue; const f = 1 - dB[w] / band, ang = Math.atan2(bn[w * 3], bn[w * 3 + 2]);
      const amp = 0.006 * ht * f * (0.5 + 0.5 * Math.sin(dB[w] / (0.022 * ht) * Math.PI * 2 + ang * 3)); for (let c = 0; c < 3; c++) wp[w * 3 + c] += bn[w * 3 + c] * amp; } };
    // entrepernas: a frente e trás da pélvis não passam da linha das coxas (sem volume marcado)
    const post = ({ nw, wp, nb }) => { const cy = P.hipl.y - 0.06 * ht, hy = P.hipl.y + 0.03 * ht, cx = P.pelvis.x, bins = new Map(), hw = 0.05 * ht;
      for (let w = 0; w < nw; w++) { const x = wp[w * 3], y = wp[w * 3 + 1], z = wp[w * 3 + 2]; if (y < cy - 0.08 * ht || y > hy || Math.abs(x - cx) < hw) continue; const k = Math.round(y / (0.01 * ht)); const e = bins.get(k) || [-9, 9]; e[0] = Math.max(e[0], z); e[1] = Math.min(e[1], z); bins.set(k, e); }
      const sel = []; for (let w = 0; w < nw; w++) { const x = wp[w * 3], y = wp[w * 3 + 1]; if (y < cy - 0.08 * ht || y > hy || Math.abs(x - cx) > hw * 1.3) continue; const e = bins.get(Math.round(y / (0.01 * ht))); if (!e) continue; const a = sst(hw * 1.3, hw * 0.8, Math.abs(x - cx));
        const z = wp[w * 3 + 2], zf = e[0] + 0.002 * ht, zb = e[1] - 0.004 * ht; if (z > zf) wp[w * 3 + 2] = z + (zf - z) * a; if (z < zb) wp[w * 3 + 2] = z + (zb - z) * a; sel.push(w); }
      const t = new Float32Array(3); for (let it = 0; it < 10; it++) for (const w of sel) { const L = [...nb[w]]; if (L.length < 3) continue; t.fill(0); for (const q of L) for (let c = 0; c < 3; c++) t[c] += wp[q * 3 + c]; for (let c = 0; c < 3; c++) wp[w * 3 + c] = wp[w * 3 + c] * 0.5 + t[c] / L.length * 0.5; } };
    const colors = (w, wp, { dB, lab, bn, bp, rep }) => { const L = lab[w], d = dB[w];
      if (L === 'waist' && d < 0.032 * ht) return style === 'cargo' ? new THREE.Color(0.32, 0.22, 0.15) : grey(d > 0.026 * ht ? 0.6 : 0.85);
      if (style === 'jeans' && L === 'waist') { const x = bp[w * 3] - P.pelvis.x, y = bp[w * 3 + 1], z = bp[w * 3 + 2], hy2 = (P.hipl.y + P.hipr.y) / 2;
        if (z > P.pelvis.z && x > 0.004 * ht && x < 0.012 * ht && y > hy2 - 0.02 * ht && d > 0.03 * ht) return grey(0.62);                 // carcela
        const ax = Math.abs(x), py = hy2 + 0.045 * ht - (ax - 0.05 * ht) * 0.9; if (z > P.pelvis.z && ax > 0.05 * ht && ax < 0.1 * ht && Math.abs(y - py) < 0.005 * ht) return grey(0.6); }  // bolsos da frente
      const c = dom[rep[w]].cat; if (style === 'jeans' && (c === 'thigh' || c === 'calf')) { const sx = dom[rep[w]].s === 'l' ? 1 : -1, nx = bn[w * 3] * sx; if (Math.abs(bn[w * 3 + 2]) < 0.16 && nx > 0.5) return new THREE.Color(1.25, 1.15, 0.9); }
      if (L === 'hem' && d < 0.012 * ht) return grey(0.8); return grey(1); };
    const m = shell(B, test, { thick: 0.006, slack: 0.009 * fit, drape: 0.995, legDrape: 0.997, smooth: 8, tex, bkind, pre, post, colors, gpos, ...o });
    if (style === 'cargo') { buckle(B, m); cargoPockets(B, m, tex); }
    return m;
  }
  function buckle(B, m) {
    const { ht, P } = B, { nw, wp, rep, lab, dB, gg } = m.userData.ctx, nor = gg.attributes.normal; let best = -1, bd = 1e9;
    for (let w = 0; w < nw; w++) { if (lab[w] !== 'waist' || wp[w * 3 + 2] < P.pelvis.z) continue; const d = Math.abs(wp[w * 3] - P.pelvis.x) * 2 + Math.abs(dB[w] - 0.016 * ht); if (d < bd) { bd = d; best = w; } }
    const i = rep[best], n = new THREE.Vector3().fromBufferAttribute(nor, i).normalize(), p = new THREE.Vector3(wp[best * 3], wp[best * 3 + 1], wp[best * 3 + 2]).addScaledVector(n, 0.003 * ht);
    const g = new THREE.BoxGeometry(0.04 * ht, 0.028 * ht, 0.004 * ht); g.lookAt(n); g.translate(p.x, p.y, p.z);
    return skinned(B, g, new THREE.MeshStandardMaterial({ color: '#9a9488', metalness: 0.8, roughness: 0.35 }), () => skinAt(B, i));
  }
  // bolsos de cargo: caixa com aba, encostada à parte de fora da coxa
  function cargoPockets(B, m, tex) {
    const { ht, P, dom } = B, { nw, wp, rep, gg } = m.userData.ctx, nor = gg.attributes.normal, out = [];
    for (const s of ['l', 'r']) { const y = P['hip' + s].y + (P['kn' + s].y - P['hip' + s].y) * 0.5, sx = Math.sign(P['hip' + s].x - P.pelvis.x); let best = -1, bx = -1e9;
      for (let w = 0; w < nw; w++) { const d = dom[rep[w]]; if (d.cat !== 'thigh' || d.s !== s || Math.abs(wp[w * 3 + 1] - y) > 0.01 * ht) continue; const x = (wp[w * 3] - P.pelvis.x) * sx + wp[w * 3 + 2] * 0.3; if (x > bx) { bx = x; best = w; } }
      if (best < 0) continue; const i = rep[best], n = new THREE.Vector3().fromBufferAttribute(nor, i).normalize(), p = new THREE.Vector3(wp[best * 3], wp[best * 3 + 1], wp[best * 3 + 2]).addScaledVector(n, 0.0035 * ht);
      const g = new THREE.BoxGeometry(0.06 * ht, 0.07 * ht, 0.008 * ht, 2, 2, 1); const fl = new THREE.BoxGeometry(0.064 * ht, 0.02 * ht, 0.004 * ht); fl.translate(0, 0.028 * ht, 0.006 * ht);
      const merged = [g.toNonIndexed(), fl.toNonIndexed()], pa = []; for (const q of merged) pa.push(...q.attributes.position.array); const uv = []; for (const q of merged) uv.push(...q.attributes.uv.array);
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pa, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.lookAt(n); G.translate(p.x, p.y, p.z); G.computeVertexNormals();
      out.push(skinned(B, G, new THREE.MeshStandardMaterial({ map: tex, color: '#d8d8d0', roughness: 0.95 }), () => skinAt(B, i))); }
    return out;
  }
  // calçado: geometria própria (não deforma os dedos do corpo): perfil do pé medido ao longo do eixo calcanhar→dedos,
  // secção de caixa arredondada, biqueira e calcanhar fechados, sola plana mais larga com cor própria
  function shoes(B, style, upperHex, soleHex) {
    const { pos, P, dom, ht, floor, body, jn } = B, v = new THREE.Vector3(), boot = style === 'boot';
    for (let i = 0; i < pos.count; i++) if (dom[i].cat === 'foot') (B.cover = B.cover || new Uint8Array(pos.count))[i] = 1;
    const out = [];
    if (boot) out.push(shell(B, i => { v.fromBufferAttribute(pos, i); const d = dom[i]; return d.cat === 'calf' && segT(v, P['kn' + d.s], P['an' + d.s]) > 0.55; },
      { thick: 0.012, slack: 0.004, drape: 1, smooth: 10, tex: fabric(upperHex, 'leather'), rough: 0.55 }));
    if (!boot) out.push(shell(B, i => { v.fromBufferAttribute(pos, i); const d = dom[i]; return d.cat === 'calf' && segT(v, P['kn' + d.s], P['an' + d.s]) > 0.78; },
      { thick: 0.003, slack: 0.0, drape: 1, smooth: 4, tex: fabric('#3a3a3a', 'knit'), rough: 1 }));
    const sole = new THREE.Color(soleHex), upc = new THREE.Color(upperHex), soleH = (boot ? 0.022 : 0.026) * ht, soleLine = sole.clone().multiplyScalar(0.55),
      toeC = upc.clone().multiplyScalar(0.85), heelC = upc.clone().multiplyScalar(boot ? 0.7 : 0.8), tongueC = upc.clone().multiplyScalar(0.9),
      laceC = new THREE.Color(boot ? '#2a1c12' : (upc.r + upc.g + upc.b > 1.2 ? '#9a9a9a' : '#e8e6e0'));
    for (const s of ['l', 'r']) {
      const S = s.toUpperCase(), an = P['an' + s], toe = P['toe' + s], d = toe.clone().sub(an).setY(0).normalize(), l = new THREE.Vector3(0, 1, 0).cross(d);
      const ids = []; for (let i = 0; i < pos.count; i++) if (dom[i].s === s && (dom[i].cat === 'foot' || dom[i].cat === 'calf') && pos.getY(i) < an.y + 0.015 * ht) ids.push(i);
      let s0 = 1e9, s1 = -1e9; const L = i => { v.fromBufferAttribute(pos, i).sub(an); return [v.dot(d), v.dot(l), pos.getY(i)]; };
      for (const i of ids) { const [a] = L(i); s0 = Math.min(s0, a); s1 = Math.max(s1, a); }
      s0 -= (boot ? 0.01 : 0.007) * ht; s1 += (boot ? 0.016 : 0.013) * ht;
      const SB = 24, mn = new Array(SB).fill(1e9), mx = new Array(SB).fill(-1e9), hh = new Array(SB).fill(-1e9), bin = a => Math.max(0, Math.min(SB - 1, (a - s0) / (s1 - s0) * SB | 0));
      for (const i of ids) { const [a, x, y] = L(i), k = bin(a); mn[k] = Math.min(mn[k], x); mx[k] = Math.max(mx[k], x); hh[k] = Math.max(hh[k], y); }
      for (let k = 0; k < SB; k++) if (mn[k] > 1e8) { const j = k > 0 ? k - 1 : k + 1; mn[k] = mn[j] < 1e8 ? mn[j] : -0.02; mx[k] = mx[j] > -1e8 ? mx[j] : 0.02; hh[k] = hh[j] > -1e8 ? hh[j] : an.y; }
      for (let k = SB - 2; k >= 0; k--) if (mn[k] > 1e8) { mn[k] = mn[k + 1]; mx[k] = mx[k + 1]; hh[k] = hh[k + 1]; }
      const sm = A => A.map((_, k) => (A[Math.max(0, k - 1)] + A[k] * 2 + A[Math.min(SB - 1, k + 1)]) / 4); let M0 = mn, M1 = mx, H = hh; for (let i = 0; i < 4; i++) { M0 = sm(M0); M1 = sm(M1); H = sm(H); }
      const prof = u => { const x = u * (SB - 1), k = Math.min(SB - 2, x | 0), f = x - k, I = A => A[k] * (1 - f) + A[k + 1] * f; return [I(M0), I(M1), I(H)]; };
      const NU = 40, NV = 28, pad = (boot ? 0.011 : 0.008) * ht, n = boot ? 3.6 : 3.2, posA = [], uvA = [], col = [], si = [], sw = [], idx = [];
      const fI = jn.indexOf(`CC_Base_${S}_Foot`), tI = jn.indexOf(`CC_Base_${S}_ToeBase`), tS = toe.clone().sub(an).dot(d);
      for (let iu = 0; iu <= NU; iu++) { const u = iu / NU, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), u > 0.5 ? 2.6 : 4)), 1 / (u > 0.5 ? 2.6 : 4));
        const [m0, m1, h] = prof(u), xc = (m0 + m1) / 2, W = ((m1 - m0) / 2 + pad), top = floor + Math.max(soleH * 1.6, (h + pad * 0.8 - floor) * (1 - 0.5 * sst(0.5, 1, u)) * (u > 0.5 ? 1 : 0.6 + 0.4 * e));
        const yc0 = floor + soleH * 2.2, yc = (floor + top) / 2, Hh = (top - floor) / 2, sa = s0 + u * (s1 - s0), wT = sst(tS - 0.01 * ht, tS + 0.015 * ht, sa);
        for (let iv = 0; iv <= NV; iv++) { const ph = iv / NV * Math.PI * 2, c = Math.cos(ph), sn = Math.sin(ph);
          let x = xc + W * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = yc + Hh * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
          if (y < floor + soleH) { x = xc + (x - xc) * 1.07; } y = Math.max(y, floor);
          const ee = Math.pow(e, 0.7); x = xc + (x - xc) * ee; y = yc0 + (y - yc0) * ee; y = Math.max(y, floor);
          const p = an.clone().addScaledVector(d, sa).addScaledVector(l, x); p.y = y; posA.push(p.x, p.y, p.z); uvA.push(u * 2, iv / NV * 2);
          const sT = floor + soleH * (boot && u < 0.3 ? 1.45 : 1); let cc = y < sT ? (y > sT - soleH * 0.18 ? soleLine : sole) : upc;
          if (y >= sT) { if (!boot && u > 0.8) cc = toeC; if (u < 0.13 && sn > 0.2) cc = heelC; if (sn > 0.55 && Math.abs(c) < 0.3 && u > 0.36 && u < 0.7) cc = !boot && iu % 4 === 0 ? laceC : tongueC; if (boot && y < sT + soleH * 0.25) cc = heelC; }
          col.push(cc.r, cc.g, cc.b); si.push(fI, tI, 0, 0); sw.push(1 - wT, wT, 0, 0); } }
      for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) { const a = iu * (NV + 1) + iv, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
      // orientação: se as normais apontam para dentro, inverter
      { const c0 = new THREE.Vector3(); g.computeBoundingBox(); g.boundingBox.getCenter(c0); const p0 = new THREE.Vector3().fromBufferAttribute(g.attributes.position, (NU / 2 | 0) * (NV + 1) + 7), n0 = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, (NU / 2 | 0) * (NV + 1) + 7);
        if (n0.dot(p0.sub(c0)) < 0) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); } }
      const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ map: fabric('#ffffff', boot ? 'leather' : 'knit'), roughness: boot ? 0.55 : 0.75, vertexColors: true }));
      m.bind(body.skeleton, body.bindMatrix); body.parent.add(m); m.frustumCulled = false; out.push(m); }
    return out;
  }
  // a pele por baixo da roupa não se desenha (nem atravessa o tecido)
  function hideCovered(B) { for (const b of B.bodies) { const I = b.geometry.index, out = []; for (let k = 0; k < I.count; k += 3) { const a = I.getX(k), c = I.getX(k + 1), d = I.getX(k + 2); if (!(B.cover[a] && B.cover[c] && B.cover[d])) out.push(a, c, d); } const g2 = b.geometry.clone(); g2.setIndex(out); b.geometry = g2; } }
  // braços: afina mais no ombro e nada no pulso, sem degrau no cotovelo
  // afinar o corpo base (é largo e musculado): tronco mais estreito e menos fundo, braços e pernas mais finos.
  // Mexe na geometria partilhada uma única vez; a roupa é gerada depois, por cima do corpo já afinado.
  function slim(B, o = {}) {
    const { pos, P, ht, dom, share } = B; if (pos.userData && pos.userData.slim) return; pos.userData = { slim: true };
    const sx = o.trunkX ?? 0.88, sz = o.trunkZ ?? 0.9, sa = o.arm ?? 0.92, sl = o.leg ?? 0.94;
    const n = pos.count, bins = new Map(), BY = 0.02 * ht, by = y => Math.round(y / BY);
    for (let i = 0; i < n; i++) { if ((share[i].trunk || 0) < 0.9) continue; const k = by(pos.getY(i)), z = pos.getZ(i), e = bins.get(k) || [1e9, -1e9]; e[0] = Math.min(e[0], z); e[1] = Math.max(e[1], z); bins.set(k, e); }
    const zc = y => { const e = bins.get(by(y)) || bins.get(by(y) + 1) || bins.get(by(y) - 1); return e ? (e[0] + e[1]) / 2 : P.chest.z; };
    const seg = (v, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, v.clone().sub(a).dot(ab) / ab.lengthSq())); return a.clone().addScaledVector(ab, t); };
    const v = new THREE.Vector3(), out = new THREE.Vector3(), tmp = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const d = dom[i]; if (d.cat === 'hand' || d.cat === 'foot') continue; v.fromBufferAttribute(pos, i); out.set(0, 0, 0); let tot = 0;
      for (const [key, w] of Object.entries(share[i])) {
        if (key === 'trunk') { const y = v.y, fade = 1 - sst(P.neck.y - 0.03 * ht, P.neck.y + 0.005 * ht, y), hip = sst(P.pelvis.y + 0.02 * ht, P.pelvis.y + 0.08 * ht, y);
          const fx = 1 - (1 - sx) * fade * (0.45 + 0.55 * hip), fz = 1 - (1 - sz) * fade * (0.6 + 0.4 * hip), cz = zc(y);
          tmp.set(P.pelvis.x + (v.x - P.pelvis.x) * fx, y, cz + (v.z - cz) * fz); }
        else { const s = key.slice(-1), arm = key.startsWith('arm'), c0 = arm ? seg(v, P['sh' + s], P['wr' + s]) : seg(v, P['hip' + s], P['an' + s]); const fa = arm ? sa + (1 - sa) * Math.max(0, Math.min(1, segT(v, P['sh' + s], P['wr' + s]))) : sl; tmp.copy(c0).addScaledVector(v.clone().sub(c0), fa); }
        out.addScaledVector(tmp, w); tot += w; }
      if (tot > 0) { out.multiplyScalar(1 / tot); pos.setXYZ(i, out.x, out.y, out.z); } }
    pos.needsUpdate = true; for (const b of B.bodies) { b.geometry.computeBoundingBox(); b.geometry.computeBoundingSphere(); }
  }
  // ---- cabelo e barba: cascas finas sobre o couro cabeludo / cara, presas aos ossos da cabeça
  function headInfo(B) {
    if (B.headInfo) return B.headInfo; const { pos, si, sw, jn, ht, body } = B, bones = {}; body.skeleton.bones.forEach(b => bones[b.name] = b);
    const J = n => body.worldToLocal(bones[n].getWorldPosition(new THREE.Vector3()));
    const eye = J('CC_Base_L_Eye').add(J('CC_Base_R_Eye')).multiplyScalar(0.5), mouth = J('CC_Base_Teeth01');
    const isHead = jn.map(n => /Head|Jaw|Facial|Eye|Teeth|Tongue|UpperJaw/.test(n)), isNeck2 = jn.map(n => /NeckTwist02/.test(n));
    const hw = new Float32Array(pos.count), nw2 = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) for (let k = 0; k < 4; k++) { const j = si.getComponent(i, k), w = sw.getComponent(i, k); if (isHead[j]) hw[i] += w; if (isNeck2[j]) nw2[i] += w; }
    const C = eye.clone(); C.z -= 0.05 * ht; C.y -= 0.005 * ht;
    let chin = 1e9; for (let i = 0; i < pos.count; i++) if (hw[i] > 0.5 && Math.abs(pos.getX(i) - eye.x) < 0.01 * ht && pos.getZ(i) > mouth.z - 0.01 * ht) chin = Math.min(chin, pos.getY(i));
    return B.headInfo = { eye, mouth, C, hw, nw2, chin };
  }
  const lerpT = (T, a) => { for (let k = 1; k < T.length; k++) if (a <= T[k][0]) { const [a0, v0] = T[k - 1], [a1, v1] = T[k], t = (a - a0) / (a1 - a0), s2 = t * t * (3 - 2 * t); return v0 + (v1 - v0) * s2; } return T[T.length - 1][1]; };
  const hash = (x, y, z) => { const s2 = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s2 - Math.floor(s2); };
  const vnoise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z, u = t => t * t * (3 - 2 * t); let r = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += hash(X + a, Y + b, Z + c) * (a ? u(fx) : 1 - u(fx)) * (b ? u(fy) : 1 - u(fy)) * (c ? u(fz) : 1 - u(fz)); return r; };
  function strands(hex, kind) {
    const key = 'hair' + hex + kind; if (texCache.has(key)) return texCache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), c = new THREE.Color(hex);
    x.fillStyle = '#' + c.clone().multiplyScalar(0.8).getHexString(); x.fillRect(0, 0, 512, 512);
    const L = kind === 'stubble' ? 2 : kind === 'beard' ? 7 : 14;
    for (let i = 0; i < 26000; i++) { const k = 0.55 + Math.random() * 0.75, px = Math.random() * 512, py = Math.random() * 512, a = (Math.random() - 0.5) * 0.5;
      x.strokeStyle = `rgba(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0},0.55)`; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * L, py + Math.cos(a) * L); x.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); texCache.set(key, t); return t;
  }
  // style: 'rapado' | 'curto' | 'medio' | 'careca'
  function hair(B, style, hex) {
    if (style === 'careca') return null; const { pos, ht } = B, H = headInfo(B), v = new THREE.Vector3();
    const line = style === 'rapado' ? [[0, 0.029], [0.08, 0.031], [0.16, 0.035], [0.24, 0.028], [0.32, 0.022], [0.4, 0.014], [0.5, 0.011], [0.62, -0.012], [0.8, -0.05], [1, -0.062]]
      : [[0, 0.027], [0.08, 0.029], [0.16, 0.034], [0.24, 0.027], [0.32, 0.02], [0.4, 0.012], [0.5, 0.011], [0.62, -0.014], [0.8, -0.055], [1, -0.068]];
    const test = i => { v.fromBufferAttribute(pos, i); if (H.hw[i] < 0.35 && !(H.nw2[i] > 0.3 && v.z < H.C.z)) return false;
      const a = Math.abs(Math.atan2(v.x - H.C.x, v.z - H.C.z)) / Math.PI, dy = (v.y - H.eye.y) / ht;
      if (a > 0.38 && a < 0.47 && dy > -0.022 && v.z > H.C.z - 0.01 * ht) return true;   // patilhas
      return dy > lerpT(line, a) - 0.016; };
    const lineAt = (x, y, z) => (y - H.eye.y) / ht - lerpT(line, Math.abs(Math.atan2(x - H.C.x, z - H.C.z)) / Math.PI);
    const thick = style === 'rapado' ? 0.0016 : style === 'curto' ? 0.007 : 0.018, band = (style === 'rapado' ? 0.005 : 0.007) * ht;
    const offset = (w, { bp, dB }) => { const y = (bp[w * 3 + 1] - H.eye.y) / ht, top = sst(-0.03, 0.06, y), n = vnoise(bp[w * 3] * 60, bp[w * 3 + 1] * 60, bp[w * 3 + 2] * 60);
      const lump = style === 'medio' ? 0.7 + 0.6 * n : 0.9 + 0.2 * n; return thick * (0.45 + 0.55 * top) * lump * sst(-0.004, 0.03, lineAt(bp[w * 3], bp[w * 3 + 1], bp[w * 3 + 2])) * sst(0, band, dB[w]) + 0.0006; };
    const col = new THREE.Color(hex);
    const colors = (w, wp, { dB, bp }) => { const n = vnoise(bp[w * 3] * 500, bp[w * 3 + 1] * 500, bp[w * 3 + 2] * 500); return { r: col.r, g: col.g, b: col.b, a: Math.min(1, sst(-0.013, 0.004, lineAt(bp[w * 3], bp[w * 3 + 1], bp[w * 3 + 2])) * (0.75 + 0.6 * n)) * (style === 'rapado' ? 0.92 : 1) }; };
    return shell(B, test, { thick: 0.0006, offset, smooth: style === 'medio' ? 4 : 3, tex: strands(hex, style === 'rapado' ? 'stubble' : 'hair'), rough: 0.75, colors, rgba: true, noCover: true });
  }
  // style: 'nenhuma' | 'tres_dias' | 'curta' | 'cheia' | 'bigode'
  function beard(B, style, hex) {
    if (style === 'nenhuma') return null; const { pos, ht } = B, H = headInfo(B), v = new THREE.Vector3();
    const test = i => { v.fromBufferAttribute(pos, i); if (H.hw[i] < 0.3 && !(H.nw2[i] > 0.2 && v.z > H.C.z)) return false;
      const a = Math.abs(Math.atan2(v.x - H.C.x, v.z - H.C.z)) / Math.PI, dy = (v.y - H.eye.y) / ht, dm = (v.y - H.mouth.y) / ht, dx = Math.abs(v.x - H.eye.x) / ht;
      if (a > 0.47) return false; if (v.z < H.C.z - 0.005 * ht && dy > -0.06) return false;
      const lip = Math.hypot(dx / 0.016, (dm + 0.012) / 0.0038) < 1;                 // lábios livres
      const nose = dm > -0.0008 && dx < 0.019;
      const must = !lip && !nose && dm < 0.002 && dm > (dx > 0.011 ? -0.019 : -0.0095) && dx < 0.022 && v.z > H.mouth.z;
      if (style === 'pera') return must || (!lip && dx < 0.015 && dm < -0.008 && dm > -0.044 && v.z > H.mouth.z - 0.03 * ht);
      if (style === 'bigode') return !lip && !nose && dm < 0.002 && dm > (dx > 0.011 ? -0.019 : -0.0095) && dx < 0.022 && v.z > H.mouth.z;
      const cheek = lerpT([[0, -0.034], [0.25, -0.03], [0.38, -0.02], [0.47, -0.022]], a);     // linha da barba nas bochechas
      const under = style === 'cheia' ? -0.05 : style === 'curta' ? -0.046 : -0.045;            // até onde desce (por baixo do queixo)
      return !lip && !nose && dy < cheek && dm > under; };
    const thick = style === 'tres_dias' ? 0.0009 : style === 'curta' ? 0.003 : style === 'bigode' || style === 'pera' ? 0.0026 : 0.0048, band = (style === 'bigode' || style === 'pera' ? 0.0015 : 0.005) * ht;
    const offset = (w, { bp, bn, dB }) => { const n = vnoise(bp[w * 3] * 70, bp[w * 3 + 1] * 70, bp[w * 3 + 2] * 70), chin = style === 'cheia' ? 1 + 0.4 * sst(0.0, -0.03, (bp[w * 3 + 1] - H.mouth.y) / ht) : 1;
      return thick * chin * (0.75 + 0.5 * n) * (1 - 0.75 * sst(-0.1, -0.6, bn[w * 3 + 1])) * sst(0, band * 1.5, dB[w]) + 0.0005; };
    const col = new THREE.Color(hex);
    const colors = (w, wp, { dB, bp }) => { const n = vnoise(bp[w * 3] * 400, bp[w * 3 + 1] * 400, bp[w * 3 + 2] * 400); return { r: col.r, g: col.g, b: col.b, a: Math.min(1, sst(0, band, dB[w]) * (style === 'tres_dias' ? 0.35 + 0.55 * n : 0.7 + 0.6 * n)) }; };
    return shell(B, test, { thick: 0.0005, offset, smooth: 3, tex: strands(hex, style === 'tres_dias' ? 'stubble' : 'beard'), rough: 0.8, colors, rgba: true, noCover: true });
  }
  return { base, fabric, top, pants, shoes, hood, hideCovered, slim, hair, beard, headInfo };
}
