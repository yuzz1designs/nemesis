// Danos dos carros: amolgadelas na chapa (a geometria deforma-se no sítio do embate), tinta riscada/queimada,
// vidros estalados, faróis partidos, fumo do motor conforme o estado e o efeito de cada embate (faíscas, vidros, peças, pó, sangue).
export function carDamageKit(THREE, emitPart, P2, RY, RZ) {
  const isGlass = m => m && (m.transparent && m.opacity < 0.9 || /glass|vidro|window/i.test(m.name || ''));
  const isLight = (o, m) => /light|lamp|farol/i.test((o.name || '') + (m && m.name || '')) || m && m.emissive && m.emissive.getHex && m.emissive.getHex() > 0x202020;
  // material: acrescenta 'aDmg' (0..1) por vértice — escurece, mostra metal riscado e ferrugem nas zonas batidas
  function dmgMat(src, key) {
    const m = src.clone(), prev = src.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r);
      sh.vertexShader = 'attribute float aDmg; varying float vDmg; varying vec3 vDP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDmg = aDmg; vDP = position;');
      sh.fragmentShader = 'varying float vDmg; varying vec3 vDP;\nfloat dHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat dNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dHash(i), dHash(i + vec3(1,0,0)), f.x), mix(dHash(i + vec3(0,1,0)), dHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(dHash(i + vec3(0,0,1)), dHash(i + vec3(1,0,1)), f.x), mix(dHash(i + vec3(0,1,1)), dHash(i + vec3(1,1,1)), f.x), f.y), f.z); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float d = clamp(vDmg, 0.0, 1.0);
          if (d > 0.01) {
            vec3 c0 = diffuseColor.rgb; float lum = dot(c0, vec3(0.299, 0.587, 0.114)), sat = max(c0.r, max(c0.g, c0.b)) - min(c0.r, min(c0.g, c0.b));
            float n = dNoise(vDP * 9.0), n2 = dNoise(vDP * 26.0);
            // riscos compridos ao longo do carro
            float st = dNoise(vec3(vDP.x * 3.0, vDP.y * 70.0, vDP.z * 70.0)); float scratch = smoothstep(0.78, 0.86, st) * smoothstep(0.15, 0.5, d);
            vec3 metal = vec3(0.58, 0.59, 0.6) * (0.75 + 0.4 * n2), rust = vec3(0.34, 0.19, 0.11) * (0.75 + 0.4 * n2);
            float bare = smoothstep(0.55, 0.85, d * 0.8 + n * 0.45);
            vec3 c = c0 * (1.0 - 0.3 * d * (0.6 + 0.6 * n));
            c = mix(c, metal, scratch * 0.75);
            c = mix(c, mix(metal, rust, smoothstep(0.4, 0.7, n2)), bare * 0.8);
            // faróis (claros e sem cor): partidos ficam escuros com cacos
            float light = smoothstep(0.78, 0.9, lum) * (1.0 - smoothstep(0.08, 0.2, sat));
            c = mix(c, vec3(0.12, 0.12, 0.13) + 0.25 * step(0.75, n2), light * smoothstep(0.3, 0.5, d));
            // vidros (escuros): estalados, linhas claras em teia
            float glass = (1.0 - smoothstep(0.09, 0.14, lum)) * (1.0 - smoothstep(0.04, 0.08, sat));
            float web = smoothstep(0.47, 0.5, dNoise(vDP * 18.0)) - smoothstep(0.5, 0.53, dNoise(vDP * 18.0));
            float ray = smoothstep(0.92, 0.97, dNoise(vec3(atan(vDP.z, vDP.x) * 8.0, vDP.y * 3.0, 0.0)));
            diffuseColor.rgb = c; } }`);
    };
    m.customProgramCacheKey = () => (src.customProgramCacheKey ? src.customProgramCacheKey() : '') + 'cardmg' + key; return m;
  }
  let crackTex = null;
  function crackTexture() {
    if (crackTex) return crackTex; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(235,240,245,0.85)'; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const cx = 40 + Math.random() * 176, cy = 40 + Math.random() * 176;
      for (let i = 0; i < 14; i++) { let x = cx, y = cy, a = i / 14 * Math.PI * 2 + Math.random() * 0.3; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 8; s++) { a += (Math.random() - 0.5) * 0.6; x += Math.cos(a) * (8 + Math.random() * 14); y += Math.sin(a) * (8 + Math.random() * 14); g.lineTo(x, y); } g.stroke(); }
      for (let r = 10; r < 60; r += 12 + Math.random() * 10) { g.lineWidth = 0.9; g.beginPath(); for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.35) { const rr = r * (0.8 + Math.random() * 0.4); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); } }
    crackTex = new THREE.CanvasTexture(cv); return crackTex;
  }
  // parte triângulos grandes (até a aresta ter menos de 'maxLen' metros) para as amolgadelas terem vértices onde mexer
  function subdivide(g, mw, maxLen) {
    const sc = new THREE.Vector3().setFromMatrixScale(mw), S = Math.max(sc.x, sc.y, sc.z), names = Object.keys(g.attributes);
    let A = names.map(n => ({ n, k: g.attributes[n].itemSize, a: Array.from(g.attributes[n].array) }));
    const P = A.find(q => q.n === 'position');
    for (let pass = 0; pass < 4; pass++) {
      const out = A.map(q => ({ ...q, a: [] })), tri = P.a.length / 9; let split = 0;
      for (let t = 0; t < tri; t++) {
        const v = i => [P.a[(t * 3 + i) * 3], P.a[(t * 3 + i) * 3 + 1], P.a[(t * 3 + i) * 3 + 2]], L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * S;
        const big = Math.max(L(v(0), v(1)), L(v(1), v(2)), L(v(2), v(0))) > maxLen;
        A.forEach((q, qi) => { const k = q.k, g3 = i => q.a.slice((t * 3 + i) * k, (t * 3 + i) * k + k), m = (a, b) => a.map((x, j) => (x + b[j]) / 2);
          const a = g3(0), b = g3(1), c = g3(2);
          if (!big) { out[qi].a.push(...a, ...b, ...c); return; }
          const ab = m(a, b), bc = m(b, c), ca = m(c, a); out[qi].a.push(...a, ...ab, ...ca, ...ab, ...b, ...bc, ...ca, ...bc, ...c, ...ab, ...bc, ...ca); });
        if (big) split++;
      }
      A = out; const np = A.find(q => q.n === 'position'); P.a = np.a; A[A.indexOf(np)] = P;
      if (!split || P.a.length / 3 > 60000) break;
    }
    const ng = new THREE.BufferGeometry(); for (const q of A) ng.setAttribute(q.n, new THREE.Float32BufferAttribute(q.a, q.k)); return ng;
  }
  // prepara um carro: geometrias e materiais próprios (os do modelo são partilhados entre carros)
  function init(c) {
    if (!c.mesh || c.dmg) return c.dmg; const parts = [];
    c.mesh.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(c.mesh.matrixWorld).invert();
    c.mesh.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m0 = Array.isArray(o.material) ? o.material[0] : o.material, glass = isGlass(m0), light = !glass && isLight(o, m0);
      o.geometry = subdivide(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), o.matrixWorld, 0.16); const n = o.geometry.attributes.position.count;
      o.geometry.setAttribute('aDmg', new THREE.BufferAttribute(new Float32Array(n), 1));
      if (!glass) o.material = Array.isArray(o.material) ? o.material.map((m, i) => dmgMat(m, i)) : dmgMat(o.material, 0);
      else { o.material = o.material.clone(); }
      const toCar = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      parts.push({ o, glass, light, toCar, fromCar: toCar.clone().invert(), orig: o.geometry.attributes.position.array.slice(), cracks: 0 }); });
    const bb = new THREE.Box3().setFromObject(c.mesh); bb.applyMatrix4(inv);
    c.dmg = { parts, bb, zones: { front: 0, back: 0, left: 0, right: 0 }, smokeA: 0, fireA: 0 }; return c.dmg;
  }
  const crumple = p => { const s2 = Math.sin(p.x * 41.3 + p.y * 17.1 + p.z * 29.7) * 43758.5; return s2 - Math.floor(s2); };
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
  // embate: point e dir em coordenadas do carro (metros); e = energia 0..1+
  function hit(c, point, dir, e, kind = 'wall') {
    const D = init(c); if (!D) return; const R = 0.4 + 0.55 * Math.min(1, e), depth = Math.min(0.26, 0.06 + 0.2 * e) * (kind === 'zombie' ? 0.4 : 1);
    _d.copy(dir).normalize();
    for (const P of D.parts) {
      const pos = P.o.geometry.attributes.position, dm = P.o.geometry.attributes.aDmg; let touched = false;
      for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(P.toCar); const d = _v.distanceTo(point); if (d > R) continue;
        const f = 1 - d / R, k = f * f * (3 - 2 * f), j = 0.75 + 0.5 * crumple(_v);
        _w.copy(_v).addScaledVector(_d, depth * k * j); _w.y -= depth * 0.2 * k; _w.x += (crumple(_v.clone().multiplyScalar(1.7)) - 0.5) * depth * 0.22 * k; _w.z += (crumple(_v.clone().multiplyScalar(2.3)) - 0.5) * depth * 0.22 * k;   // amolga e enruga                   // amolga para dentro e um pouco para baixo
        // não deixar a chapa atravessar o centro do carro
        const cx = (D.bb.min.x + D.bb.max.x) / 2, cz = (D.bb.min.z + D.bb.max.z) / 2;
        if (Math.sign(_w.x - cx) !== Math.sign(_v.x - cx) && Math.abs(_v.x - cx) > 0.2) _w.x = cx + (_v.x - cx) * 0.1;
        if (Math.sign(_w.z - cz) !== Math.sign(_v.z - cz) && Math.abs(_v.z - cz) > 0.2) _w.z = cz + (_v.z - cz) * 0.1;
        _w.applyMatrix4(P.fromCar); pos.setXYZ(i, _w.x, _w.y, _w.z);
        dm.setX(i, Math.min(1, dm.getX(i) + k * (0.25 + 0.6 * e))); touched = true;
      }
      if (touched) { pos.needsUpdate = true; dm.needsUpdate = true; P.o.geometry.computeVertexNormals();
        if (P.glass && e > 0.25 && P.cracks < 3) { P.cracks++; const m = P.o.material; if (!m.userData.cracked) { m.userData.cracked = true; m.map = crackTexture(); m.color = (m.color || new THREE.Color()).clone().lerp(new THREE.Color('#ffffff'), 0.3); m.needsUpdate = true; } }
        if (P.light && e > 0.2) { P.o.visible = false; P.broken = true; } }
    }
    const lx = point.x - (D.bb.min.x + D.bb.max.x) / 2, lz = point.z - (D.bb.min.z + D.bb.max.z) / 2, Lh = (D.bb.max.x - D.bb.min.x) / 2, Wh = (D.bb.max.z - D.bb.min.z) / 2;
    const zone = Math.abs(lx) / Lh > Math.abs(lz) / Wh ? (lx > 0 ? 'front' : 'back') : (lz > 0 ? 'right' : 'left'); D.zones[zone] = Math.min(1, D.zones[zone] + e * 0.5);
    return zone;
  }
  // efeito do embate no mundo (wx, wy em píxeis do jogo; h altura em metros; nx, ny direção para fora)
  function burst(wx, wy, h, nx, ny, e, kind, paint) {
    const x = P2(wx), z = RZ(wy), y = h + RY(wy), n = Math.round(4 + e * 18);
    if (kind !== 'zombie') for (let i = 0; i < n; i++) { const a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.2, v = 1.5 + Math.random() * 4 * (0.5 + e);
      emitPart('ember', { x, y, z, vx: Math.cos(a) * v, vy: 0.5 + Math.random() * 2.5, vz: Math.sin(a) * v, wk: 0, a: 0, life: 0.18 + Math.random() * 0.3, s0: 0.05, s1: 0.01, al: 1, fin: 0.01, fout: 1, r0: 0, vr: 0, col: [1, 0.75 + Math.random() * 0.2, 0.35], drag: 0.93 }); }
    // pó/pedaços: nuvenzinha cor de pó + lascas de tinta/vidro
    for (let i = 0; i < 3 + e * 6; i++) { const a = Math.random() * Math.PI * 2, v = 0.3 + Math.random() * 0.8, g = 0.55 + Math.random() * 0.2;
      emitPart('dust', { x, y: y - 0.2, z, vx: Math.cos(a) * v + nx * 0.6, vy: 0.2 + Math.random() * 0.3, vz: Math.sin(a) * v + ny * 0.6, wk: 0.3, a: 0, life: 0.9 + Math.random() * 0.7, s0: 0.15, s1: 0.8 + e * 0.6, grow: true, al: 0.28, fin: 0.06, fout: 1.4, r0: Math.random() * 6, vr: 0.5, dh: 0.94, vy1: 0.05, col: [g, g * 0.95, g * 0.88] }); }
    for (let i = 0; i < 2 + e * 10; i++) { const a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.6, v = 1 + Math.random() * 3, glass = Math.random() < 0.5;
      const col = kind === 'zombie' ? [0.32, 0.03, 0.02] : glass ? [0.75, 0.85, 0.9] : paint || [0.3, 0.3, 0.3];
      emitPart('ember', { x, y, z, vx: Math.cos(a) * v, vy: 1 + Math.random() * 2.5, vz: Math.sin(a) * v, wk: 0, a: 0, life: 0.5 + Math.random() * 0.5, s0: 0.035, s1: 0.03, al: glass ? 0.9 : 1, fin: 0.01, fout: 3, r0: 0, vr: 0, col, drag: 0.97 }); }
  }
  // estado do motor: fumo branco a partir de metade, preto e mais denso perto do fim, labaredas a zero
  function engine(c, dt, frontWX, frontWY, h) {
    const f = c.hp / (c.maxHp || 100); if (f > 0.55) return; const x = P2(frontWX), z = RZ(frontWY), y = h + RY(frontWY);
    const D = c.dmg || {}; D.smokeA = (D.smokeA || 0) + dt * (f > 0.3 ? 5 : f > 0.08 ? 11 : 16);
    while (D.smokeA >= 1) { D.smokeA--; const g = f > 0.3 ? 0.78 : f > 0.08 ? 0.35 : 0.13, al = f > 0.3 ? 0.22 : 0.42;
      emitPart('smoke', { x: x + (Math.random() - 0.5) * 0.3, y, z: z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 0.2, vy: 0.5 + Math.random() * 0.4, vz: (Math.random() - 0.5) * 0.2, wk: 0.6, a: 0, life: 2.2 + Math.random() * 1.6, s0: 0.25, s1: 1.4 + (0.55 - f) * 2, grow: true, al, fin: 0.1, fout: 1.5, r0: Math.random() * 6, vr: 0.3, col: [g, g, g], jit: 0.3, ph: Math.random() * 9 }); }
    if (f <= 0.08) { D.fireA = (D.fireA || 0) + dt * 30; while (D.fireA >= 1) { D.fireA--; const a = Math.random() * 6.28, r = Math.random() * 0.4;
      emitPart('flame', { x: x + Math.cos(a) * r, y: y - 0.1, z: z + Math.sin(a) * r, vx: 0, vy: 0.9 + Math.random() * 0.8, vz: 0, wk: 0.3, a: 0, life: 0.3 + Math.random() * 0.3, s0: 0.35, s1: 0.04, al: 0.85, fin: 0.12, fout: 1, r0: Math.random() * 6, vr: 2, cols: [[1, 0.95, 0.75], [1, 0.72, 0.3], [1, 0.42, 0.12], [0.6, 0.16, 0.05]] }); } }
    c.dmg = D;
  }
  // repara: devolve a forma e a pintura
  function repair(c) { const D = c.dmg; if (!D) return; for (const P of D.parts) { const pos = P.o.geometry.attributes.position; pos.array.set(P.orig); pos.needsUpdate = true; P.o.geometry.attributes.aDmg.array.fill(0); P.o.geometry.attributes.aDmg.needsUpdate = true; P.o.geometry.computeVertexNormals(); P.o.visible = true; P.cracks = 0;
    if (P.glass && P.o.material.userData.cracked) { P.o.material.map = null; P.o.material.userData.cracked = false; P.o.material.needsUpdate = true; } } for (const k in D.zones) D.zones[k] = 0; }
  return { init, hit, burst, engine, repair };
}
