/* Weasel — sólidos: numa camada com solid, as formas de sempre ganham volume (docs/planos/solidos.md).
   ellipse = bola; rect = caixa; stroke e line = tubo; shape = placa, torno (lathe) ou tecido (drape=).
   Cada peça é uma conta de distância ("a quantas unidades este ponto está da casca dela?"). A camada é pintada ponto a
   ponto: um raio anda até tocar uma casca, a luz sai da inclinação dela e a sombra é outro raio, até a luz. Por isso as
   peças se atravessam no lugar certo, em qualquer ângulo.
   As coordenadas são as do desenho (y para baixo), com o z saindo da tela. Sem perspectiva. */
(function (W) {
  'use strict';
  const G = W.geom, M = G.M;
  const D2R = Math.PI / 180;
  const len = (a, b, c) => Math.sqrt(a * a + b * b + (c || 0) * (c || 0));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- matrizes 3 por 4 (linhas) ----------
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  function mul(a, b) {
    const r = new Array(12);
    for (let i = 0; i < 12; i += 4) {
      for (let j = 0; j < 4; j++) r[i + j] = a[i] * b[j] + a[i + 1] * b[4 + j] + a[i + 2] * b[8 + j];
      r[i + 3] += a[i + 3];
    }
    return r;
  }
  const at = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  function inv(m) {
    const [a, b, c, , d, e, f, , g, h, i] = m;
    const A = e * i - f * h, B = c * h - b * i, C = b * f - c * e, det = a * A + d * B + g * C, k = 1 / (det || 1e-12);
    const r = [A * k, B * k, C * k, 0, (f * g - d * i) * k, (a * i - c * g) * k, (c * d - a * f) * k, 0, (d * h - e * g) * k, (b * g - a * h) * k, (a * e - b * d) * k, 0];
    for (let q = 0; q < 12; q += 4) r[q + 3] = -(r[q] * m[3] + r[q + 1] * m[7] + r[q + 2] * m[11]);
    return r;
  }
  // o maior e o menor esticão da matriz (pelos eixos: chega para ossos esticados)
  const cols = (m) => [len(m[0], m[4], m[8]), len(m[1], m[5], m[9]), len(m[2], m[6], m[10])];
  // um giro 3D em volta de cx,cy, como o stage3 do scene.js, mas sem a perspectiva
  function turnMat(cx, cy, yaw, pitch) {
    const ca = Math.cos(yaw * D2R), sa = Math.sin(yaw * D2R), cb = Math.cos(pitch * D2R), sb = Math.sin(pitch * D2R);
    return [ca, 0, sa, cx - cx * ca, sa * sb, cb, -ca * sb, cy - cy * cb - cx * sa * sb, -sa * cb, sb, ca * cb, -cy * sb + cx * sa * cb];
  }
  const NO = {};
  const propsOf = (pose, el) => pose.props.get(el.id) || NO;

  function layerMat(model, pose, L) {
    const lp = (L && pose.lprops.get(L.name)) || NO, yaw = lp.yaw !== undefined ? lp.yaw : (L && L.yaw) || 0, pitch = lp.pitch !== undefined ? lp.pitch : (L && L.pitch) || 0;
    if (!yaw && !pitch) return ID;
    const c = L.pivot || [model.canvas.w / 2, model.canvas.h / 2];
    return turnMat(c[0], c[1], yaw, pitch);
  }
  // os giros dos ossos (do osso até a raiz) e o da camada, numa matriz só, para um ponto já levado pelos ossos
  function boneTurns(model, pose, bone, L) {
    let T = ID;
    for (let bn = bone, guard = 0; bn && guard < 64; guard++) {
      const b = model.bones.get(bn);
      if (!b) break;
      const m = pose.bones.get(bn), bv = pose.b3 && pose.b3.get(bn), c0 = b.round ? b.round.c : b.pivot, c = m ? M.apply(m, c0[0], c0[1]) : c0;
      const by = bv && bv.yaw !== undefined ? bv.yaw : b.yaw || 0, bp = bv && bv.pitch !== undefined ? bv.pitch : b.pitch || 0;
      if (by || bp) T = mul(turnMat(c[0], c[1], by, bp), T);
      bn = b.parent;
    }
    return mul(layerMat(model, pose, L), T);
  }
  const affine = (f) => { const o = f(0, 0), x = f(1, 0), y = f(0, 1); return [x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]]; };
  // das coordenadas da forma (com a profundidade) para o desenho girado
  function matOfEl(model, pose, el) {
    const S = W.scene, pr = propsOf(pose, el), A = affine(S.mapper(model, pose, el)), sc = Math.sqrt(Math.abs(A[0] * A[3] - A[1] * A[2])) || 1e-6;
    let T = boneTurns(model, pose, el.bone || el.on, el.layer);
    const yaw = pr.yaw !== undefined ? pr.yaw : el.yaw || 0, pitch = pr.pitch !== undefined ? pr.pitch : el.pitch || 0;
    const ws = el.ws || 1, z = ((pr.z !== undefined ? pr.z : el.z || 0) + (el.zu || 0)) / ws;
    if (yaw || pitch) {
      const b = S.localBox(el), c = M.apply(A, b.x + b.w / 2, b.y + b.h / 2);
      // a forma gira em volta do meio dela, também na profundidade
      const t = turnMat(c[0], c[1], yaw, pitch), zc = z * sc;
      T = mul(T, mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, zc], mul(t, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -zc])));
    }
    return { m: mul(T, [A[0], A[2], 0, A[4], A[1], A[3], 0, A[5], 0, 0, sc, 0]), T, A, sc, z };
  }

  // ---------- a distância até a casca de cada peça ----------
  // até um contorno fechado P = [x, y, …] (negativa por dentro)
  function polyDist(P, x, y) {
    let d = 1e18, s = 1;
    const n = P.length;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ax = P[i], ay = P[i + 1], ex = P[j] - ax, ey = P[j + 1] - ay, wx = x - ax, wy = y - ay, l = ex * ex + ey * ey;
      let t = l ? (wx * ex + wy * ey) / l : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const bx = wx - ex * t, by = wy - ey * t, q = bx * bx + by * by;
      if (q < d) d = q;
      const c1 = y >= ay, c2 = y < P[j + 1], c3 = ex * wy > ey * wx;
      if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s;
    }
    return s * Math.sqrt(d);
  }
  // o contorno com uma grade de distâncias: longe da casca, vale a da grade (bem mais rápida, e nunca passa do ponto);
  // perto dela, a conta certa. Fica guardada enquanto o contorno for o mesmo.
  const GRID = 48, FIELDS = new Map();
  function fieldOf(p) {
    const key = p.join();
    let f = FIELDS.get(key);
    if (f) return f;
    if (FIELDS.size > 200) FIELDS.clear();
    const b = boxOf(p), h = Math.max(b.x1 - b.x0, b.y1 - b.y0, 1e-6) / (GRID - 8), x0 = (b.x0 + b.x1) / 2 - (h * GRID) / 2, y0 = (b.y0 + b.y1) / 2 - (h * GRID) / 2, D = new Float32Array(GRID * GRID);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) D[j * GRID + i] = polyDist(p, x0 + (i + 0.5) * h, y0 + (j + 0.5) * h);
    f = { x0, y0, h, D };
    FIELDS.set(key, f);
    return f;
  }
  function outDist(q, x, y) {
    const f = q.fd, i = Math.floor((x - f.x0) / f.h), j = Math.floor((y - f.y0) / f.h);
    if (i < 0 || j < 0 || i >= GRID || j >= GRID) return polyDist(q.p, x, y);
    // a distância muda no máximo tanto quanto se anda: do meio da casa até o ponto, 0,71 h
    const d = f.D[j * GRID + i], e = 0.72 * f.h;
    // a fusão usa a distância, e um degrau nela apareceria na pele: longe da casca, a média das quatro casas
    if (q.g >= 0) {
      if (Math.abs(d) < 5 * f.h) return polyDist(q.p, x, y);
      const X = (x - f.x0) / f.h - 0.5, Y = (y - f.y0) / f.h - 0.5, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, o = b * GRID + a;
      if (a < 0 || b < 0 || a > GRID - 2 || b > GRID - 2) return polyDist(q.p, x, y);
      return (f.D[o] * (1 - u) + f.D[o + 1] * u) * (1 - v) + (f.D[o + GRID] * (1 - u) + f.D[o + GRID + 1] * u) * v;
    }
    return d > 3 * e ? d - e : d < -3 * e ? d + e : polyDist(q.p, x, y);
  }
  // cone de pontas redondas de a até b (C: ax, ay, az, bx-ax, by-ay, bz-az, ra, rb, l², a2)
  function coneDist(C, x, y, z) {
    const px = x - C[0], py = y - C[1], pz = z - C[2], bx = C[3], by = C[4], bz = C[5], r1 = C[6], r2 = C[7], l2 = C[8], a2 = C[9];
    if (a2 <= 1e-9) return r1 >= r2 ? len(px, py, pz) - r1 : len(px - bx, py - by, pz - bz) - r2;
    const rr = r1 - r2, il = 1 / l2, u = px * bx + py * by + pz * bz, v = u - l2;
    const qx = px * l2 - bx * u, qy = py * l2 - by * u, qz = pz * l2 - bz * u, x2 = qx * qx + qy * qy + qz * qz;
    const y2 = u * u * l2, z2 = v * v * l2, k = (rr > 0 ? 1 : rr < 0 ? -1 : 0) * rr * rr * x2;
    if ((v > 0 ? 1 : v < 0 ? -1 : 0) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2;
    if ((u > 0 ? 1 : u < 0 ? -1 : 0) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1;
    return (Math.sqrt(x2 * a2 * il) + u * rr) * il - r1;
  }
  const DIST = {
    ball(q, x, y, z) {
      const r = q.r, a = r[0], b = r[1], c = r[2];
      if (a === b && b === c) return len(x, y, z) - a;
      const k0 = len(x / a, y / b, z / c), k1 = len(x / a / a, y / b / b, z / c / c);
      return k1 ? k0 * (k0 - 1) / k1 : -Math.min(a, b, c);
    },
    box(q, x, y, z) {
      const e = q.e, a = Math.abs(x) - q.r[0] + e, b = Math.abs(y) - q.r[1] + e, c = Math.abs(z) - q.r[2] + e;
      return len(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - e;
    },
    tube(q, x, y, z) {
      let d = 1e18;
      for (let j = 0; j < q.cones.length; j++) {
        const C = q.cones[j];
        // a bola que cerca este pedaço já está mais longe: nem faz a conta
        if (j && len(x - C[10], y - C[11], z - C[12]) - C[13] > d) continue;
        const e = coneDist(C, x, y, z);
        if (e < d) d = e;
      }
      return d;
    },
    lathe(q, x, y, z) { return outDist(q, len(x, z / q.f), y) * Math.min(1, q.f); },
    plate(q, x, y, z) {
      const e = q.e, a = outDist(q, x, y) + e, b = Math.abs(z) - q.th + e;
      return Math.min(Math.max(a, b), 0) + len(Math.max(a, 0), Math.max(b, 0)) - e;
    },
    // o tecido: fatias de cima para baixo [y, cx, cz, a, b] (o meio e os dois raios), com pregas que crescem até a barra
    drape(q, x, y, z) {
      const P = q.sec, n = P.length - 1, y0 = P[0][0], y1 = P[n][0], Y = clamp(y, y0, y1);
      let i = 0;
      while (i < n - 1 && Y > P[i + 1][0]) i++;
      const A = P[i], B = P[i + 1], t = (Y - A[0]) / (B[0] - A[0] || 1), L = (j) => A[j] + (B[j] - A[j]) * t;
      const a = L(3), b = L(4), X = (x - L(1)) / a, Z = (z - L(2)) / b, u = (Y - y0) / (y1 - y0 || 1);
      // bem longe, sem as pregas
      const far = (len(X, Z) / (1 + q.fold) - 1) * Math.min(a, b) * 0.65;
      if (far > 0.2 * a) return Math.max(far, y0 - y, y - y1);
      const f = q.folds ? 1 + q.fold * u * Math.cos(q.folds * Math.atan2(X, Z)) : 1;
      const d = (len(X, Z) / f - 1) * Math.min(a, b) * 0.65, e = Math.max(y0 - y, y - y1);
      return Math.min(Math.max(d, e), 0) + len(Math.max(d, 0), Math.max(e, 0));
    },
  };
  function partDist(q, x, y, z) {
    const i = q.i;
    let d = q.fn(q, i[0] * x + i[1] * y + i[2] * z + i[3], i[4] * x + i[5] * y + i[6] * z + i[7], i[8] * x + i[9] * y + i[10] * z + i[11]) * q.ls;
    // cut=: o volume da outra peça é tirado desta
    if (q.subs) for (const s of q.subs) { const e = -partDist(s, x, y, z); if (e > d) d = e; }
    return d;
  }
  // o centro e o alcance de uma peça (a bola que a cerca), para pular as que estão longe
  function reach(q) {
    let c = [0, 0, 0], r = 0;
    if (q.t === 'ball') r = Math.max(...q.r);
    else if (q.t === 'box') r = len(q.r[0], q.r[1], q.r[2]);
    else {
      const lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18], put = (x, y, z, k) => { [x, y, z].forEach((v, j) => { lo[j] = Math.min(lo[j], v - k); hi[j] = Math.max(hi[j], v + k); }); };
      if (q.t === 'tube') for (const C of q.cones) { put(C[0], C[1], C[2], C[6]); put(C[0] + C[3], C[1] + C[4], C[2] + C[5], C[7]); }
      else if (q.t === 'plate') for (let i = 0; i < q.p.length; i += 2) put(q.p[i], q.p[i + 1], 0, 0);
      else if (q.t === 'lathe') for (let i = 0; i < q.p.length; i += 2) { put(-q.p[i], q.p[i + 1], -q.p[i] * q.f, 0); put(q.p[i], q.p[i + 1], q.p[i] * q.f, 0); }
      else for (const [y, cx, cz, a, b] of q.sec) { const k = 1 + q.fold; put(cx - a * k, y, cz - b * k, 0); put(cx + a * k, y, cz + b * k, 0); }
      if (q.t === 'plate') { lo[2] = -q.th; hi[2] = q.th; }
      c = [0, 1, 2].map((j) => (lo[j] + hi[j]) / 2);
      r = len(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    }
    return { c, r };
  }

  // ---------- das formas do desenho para as peças ----------
  // a forma como desenhada (sem os ossos), com a troca por key (shape=) quando as duas são do mesmo tipo
  function restShape(pose, el) {
    const pr = propsOf(pose, el), mo = pr.shape && pr.shape.from && pr.shape.to ? pr.shape : null;
    if (!mo) return el;
    const A = mo.from, B = mo.to, t = mo.t, mix = (a, b) => a + (b - a) * t, mix2 = (a, b) => [mix(a[0], b[0]), mix(a[1], b[1])];
    if (A.type !== el.type || B.type !== el.type) return t < 0.5 && A.type === el.type ? A : el;
    const o = Object.create(el);
    if (el.type === 'ellipse') return Object.assign(o, { center: mix2(A.center, B.center), radius: mix2(A.radius, B.radius), rot: mix(A.rot, B.rot) });
    if (el.type === 'rect') return Object.assign(o, { xy: mix2(A.xy, B.xy), size: mix2(A.size, B.size), r: mix(A.r, B.r), rot: mix(A.rot, B.rot) });
    if (!A.pts || !B.pts || A.pts.length !== B.pts.length) return t < 0.5 ? A : B;
    const dep = (q, i) => (q.depths ? q.depths[i] : 0);
    return Object.assign(o, { pts: A.pts.map((p, i) => Object.assign({}, p, { x: mix(p.x, B.pts[i].x), y: mix(p.y, B.pts[i].y) })), depths: A.depths || B.depths ? A.pts.map((_, i) => mix(dep(A, i), dep(B, i))) : null });
  }
  const segsOf = (el, closed) => (el.type === 'line' ? G.polySegs(el.pts, closed) : G.smoothSegs(el.pts, closed, el.smooth));
  // o contorno fechado em poucos pontos, em volta de cx,cy
  function contour(segs, cx, cy, max) {
    const total = G.polyLength ? G.polyLength(G.flatten(segs, 4)) : 200, fl = G.flatten(segs, Math.max(0.4, total / max)), out = [];
    for (let i = 0; i < fl.length; i += 2) {
      const x = fl[i] - cx, y = fl[i + 1] - cy, n = out.length;
      if (!n || Math.abs(x - out[n - 2]) + Math.abs(y - out[n - 1]) > 1e-6) out.push(x, y);
    }
    if (out.length > 4 && Math.abs(out[0] - out[out.length - 2]) + Math.abs(out[1] - out[out.length - 1]) < 1e-6) out.length -= 2;
    return out;
  }
  const boxOf = (p) => { let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } return { x0, y0, x1, y1 }; };
  // a metade da direita de um contorno (x >= 0), fechada pelo eixo
  function rightHalf(p) {
    const out = [], n = p.length;
    for (let i = 0; i < n; i += 2) {
      const ax = p[i], ay = p[i + 1], j = (i + 2) % n, bx = p[j], by = p[j + 1];
      if (ax >= 0) out.push(ax, ay);
      if ((ax < 0) !== (bx < 0)) out.push(0, ay + ((by - ay) * -ax) / (bx - ax));
    }
    return out;
  }
  const spin2 = (cx, cy, z, rot) => { const c = Math.cos((rot || 0) * D2R), s = Math.sin((rot || 0) * D2R); return [c, -s, 0, cx, s, c, 0, cy, 0, 0, 1, z]; };
  const cone = (a, b, ra, rb) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l2 = x * x + y * y + z * z, rr = ra - rb; return [a[0], a[1], a[2], x, y, z, ra, rb, l2, l2 - rr * rr, a[0] + x / 2, a[1] + y / 2, a[2] + z / 2, Math.sqrt(l2) / 2 + Math.max(ra, rb)]; };

  // o tubo: os pontos no lugar deles (cada um pode ter o seu osso, com x,y@osso), a curva por eles e a grossura
  function tubeOf(model, pose, el, sh, F) {
    const pr = propsOf(pose, el), S = W.scene;
    let P, w0, w1;
    if (el.limb) {
      const T = boneTurns(model, pose, el.on, el.layer);
      P = S.limbPoints(model, pose, el).map((p) => at(T, p.x, p.y, F.z * F.sc));
      const k = (pr.w !== undefined ? pr.w : el.w) / (el.w || 1);
      w0 = el.limb[0] * k; w1 = el.limb[1] * k;
    } else {
      P = sh.pts.map((p, i) => {
        const z = F.z + (sh.depths ? sh.depths[i] / (el.ws || 1) : 0), pin = el.pins && el.pins[i], q = at(F.m, p.x, p.y, z);
        if (!pin) return q;
        const b = pose.bones.get(pin.bone), xf = el.xf ? M.apply(el.xf, p.x, p.y) : [p.x, p.y], r = b ? M.apply(b, xf[0], xf[1]) : xf;
        const v = at(boneTurns(model, pose, pin.bone, el.layer), r[0], r[1], z * F.sc);
        return q.map((a, j) => a + (v[j] - a) * pin.w);
      });
      const k = F.sc / (el.ws || 1);
      w0 = (pr.w !== undefined ? pr.w : el.w) * k;
      w1 = el.wEnd !== undefined ? el.wEnd * k * (w0 / ((el.w || 1) * k)) : w0;
    }
    // a curva: cada trecho em pedaços; com taper=, mais pedaços, para a ponta sair redonda
    const taper = el.taper || [0, 0], curved = el.type === 'stroke' && P.length > 2 && el.smooth !== 0, pts = [], n = P.length;
    const step = curved ? 5 : taper[0] || taper[1] ? 8 : 1;
    for (let i = 0; i < n - 1; i++) {
      const b = P[i], c = P[i + 1], hard = sh.pts || [], a = !i || (hard[i] && hard[i].corner) ? b : P[i - 1], d = i + 2 >= n || (hard[i + 1] && hard[i + 1].corner) ? c : P[i + 2];
      for (let k = 0; k < step; k++) {
        const t = k / step;
        pts.push(curved ? [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) : b.map((v, j) => v + (c[j] - v) * t));
      }
    }
    pts.push(P[n - 1]);
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + len(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    const total = L[L.length - 1] || 1;
    const R = L.map((l) => {
      const u = l / total;
      let w = w0 + (w1 - w0) * u;
      if (taper[0] > 0 && u < taper[0]) w *= Math.sin((u / taper[0]) * Math.PI / 2);
      if (taper[1] > 0 && u > 1 - taper[1]) w *= Math.sin(((1 - u) / taper[1]) * Math.PI / 2);
      return Math.max(0.02 * w0, w / 2);
    });
    const cones = [];
    for (let i = 1; i < pts.length; i++) cones.push(cone(pts[i - 1], pts[i], R[i - 1], R[i]));
    if (!cones.length) cones.push(cone(pts[0], pts[0], R[0], R[0]));
    return { t: 'tube', cones, m: ID, thin: Math.max(w0, w1) / 2, line: pts };
  }

  // drape=ossos: a forma é a frente do tecido; as fatias acompanham os ossos das pernas
  function drapeOf(model, pose, el, F, p) {
    const ws = el.ws || 1, b = boxOf(p), N = 8, w = (b.x1 - b.x0) / 2, f = el.thick ? el.thick / ws / (2 * w || 1) : 0.8, back = inv(F.m), legs = [];
    for (const tip of el.drape) {
      const chain = [];
      for (let bn = tip, guard = 0; bn && bn !== el.bone && guard < 64; guard++) { const o = model.bones.get(bn); if (!o) break; chain.push(o); bn = o.parent; }
      // a grossura da perna: o tecido passa por fora dela
      for (const o of chain) o._wide = Math.max(0, ...el.layer.items.filter((it) => it.el.bone === o.name && it.el.w && !it.el.paint).map((it) => (Math.max(it.el.w, it.el.wEnd || 0) / 2 + (it.el.ink || 0)) / ws));
      if (chain.length) legs.push(chain);
    }
    const turns = new Map(), full = (o, x, y) => {
      if (!turns.has(o.name)) turns.set(o.name, boneTurns(model, pose, o.name, el.layer));
      const m = pose.bones.get(o.name), q = m ? M.apply(m, x, y) : [x, y];
      return at(turns.get(o.name), q[0], q[1], 0);
    };
    const sec = [];
    for (let i = 0; i <= N; i++) {
      const y = b.y0 + ((b.y1 - b.y0) * i) / N, Y = clamp(y, b.y0 + 1e-3 * (b.y1 - b.y0), b.y1 - 1e-3 * (b.y1 - b.y0));
      let xl = 1e18, xr = -1e18;
      for (let a = 0, n = p.length; a < n; a += 2) { const c = (a + 2) % n; if ((p[a + 1] <= Y) !== (p[c + 1] <= Y)) { const x = p[a] + ((p[c] - p[a]) * (Y - p[a + 1])) / (p[c + 1] - p[a + 1]); xl = Math.min(xl, x); xr = Math.max(xr, x); } }
      if (xl > xr) { xl = -w * 0.1; xr = w * 0.1; }
      const D = legs.map((chain) => {
        const o = chain.find((c) => c.pivot[1] <= y) || null;
        if (!o) return [0, 0, 0, 0];
        const xf = el.xf ? M.apply(M.invert(el.xf), o.pivot[0], o.pivot[1])[0] : o.pivot[0], q = full(o, o.pivot[0], el.xf ? M.apply(el.xf, 0, y)[1] : y), r = at(back, q[0], q[1], q[2]);
        // a perna girada fica mais curta: nesta altura da saia, ela já está mais longe
        const p0 = full(o, o.pivot[0], o.pivot[1]), h0 = at(back, p0[0], p0[1], p0[2]), was = y - (el.xf ? M.apply(M.invert(el.xf), o.pivot[0], o.pivot[1])[1] : o.pivot[1]), far = was > 1e-6 ? clamp(was / Math.max(1e-6, r[1] - h0[1]), 1, 1.6) : 1;
        return [h0[0] - xf + (r[0] - h0[0]) * far, h0[2] - F.z + (r[2] - h0[2]) * far, o._wide, xf];
      });
      const X = D.map((d) => d[0]), Z = D.map((d) => d[1]), lo = (v) => (v.length ? Math.min(...v) : 0), hi = (v) => (v.length ? Math.max(...v) : 0);
      const a = Math.max(1e-3, (xr - xl) / 2);
      const cx = (xl + xr) / 2 + (lo(X) + hi(X)) / 2, cz = (lo(Z) + hi(Z)) / 2, A = a + (hi(X) - lo(X)) / 2, in2 = Math.pow(1 - (el.folds ? el.folds[1] : 0), 2);
      let B = a * f + (hi(Z) - lo(Z)) / 2;
      // a elipse da fatia precisa passar por fora de cada perna, mesmo no fundo de uma prega e no joelho, onde a junta engorda
      const need = B, open = clamp((i / N) * 2.5, 0, 1); // na cintura, a saia continua justa
      for (const d of D) if (d[2]) B = Math.max(B, need + open * (Math.abs(d[1] - cz) + 1.35 * d[2]) / Math.sqrt(in2 - Math.min(0.6 * in2, Math.pow((d[3] + d[0] - cx) / A, 2))) - open * need);
      sec.push([y, cx, cz, A, B]);
    }
    return { t: 'drape', sec, folds: el.folds ? el.folds[0] : 0, fold: el.folds ? el.folds[1] : 0, m: mul(F.m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, F.z]), thin: w * f };
  }

  // a peça de uma forma, ou null (texto, partículas)
  // uma medida 0 tira a peça (nos moldes: let saia=0 é sem saia): sem largura ou sem altura, ela não existe
  const NIL = 0.01;
  function nothing(pose, el, sh) {
    if (el.type === 'ellipse') return Math.min(...sh.radius.map(Math.abs)) < NIL;
    if (el.type === 'rect') return Math.min(Math.abs(sh.size[0]), Math.abs(sh.size[1])) < NIL;
    if (el.type === 'stroke' || el.type === 'line') { const pr = propsOf(pose, el); return !((pr.w !== undefined ? pr.w : el.w) >= NIL) && !(el.wEnd >= NIL); }
    if (el.type !== 'shape' || !sh.pts.length) return false;
    const X = sh.pts.map((p) => p.x), Y = sh.pts.map((p) => p.y);
    return Math.max(...X) - Math.min(...X) < NIL || Math.max(...Y) - Math.min(...Y) < NIL;
  }
  function partOf(model, pose, el) {
    const sh = restShape(pose, el);
    if (nothing(pose, el, sh)) return null;
    const F = matOfEl(model, pose, el), ws = el.ws || 1, th = el.thick ? el.thick / ws : 0;
    let q = null;
    if (el.type === 'ellipse') {
      const [a, b] = sh.radius.map((v) => Math.max(1e-3, Math.abs(v)));
      q = { t: 'ball', r: [a, b, th ? th / 2 : Math.min(a, b)], m: mul(F.m, spin2(sh.center[0], sh.center[1], F.z, sh.rot)) };
      q.thin = Math.min(...q.r);
    } else if (el.type === 'rect') {
      const w = Math.abs(sh.size[0]) / 2, h = Math.abs(sh.size[1]) / 2, d = th ? th / 2 : Math.min(w, h), cx = sh.xy[0] + sh.size[0] / 2, cy = sh.xy[1] + sh.size[1] / 2, m = mul(F.m, spin2(cx, cy, F.z, sh.rot)), r = Math.min(sh.r || 0, w, h);
      // canto mais redondo que a espessura: a frente arredondada vira uma placa
      if (r > d * 0.98 || (el.corner && r)) q = { t: 'plate', p: contour(G.rectSegs(cx - w, cy - h, 2 * w, 2 * h, r, 0, el.corner), cx, cy, 72), th: d, e: Math.min(d, w, h) * 0.3, m };
      else q = { t: 'box', r: [w, h, d].map((v) => Math.max(1e-3, v)), e: Math.max(r, 0.04 * Math.min(w, h, d)), m };
      q.thin = Math.min(w, h, d);
    } else if (el.type === 'shape') {
      if (sh.pts.length < 3) return null;
      const segs = segsOf(sh, true), b0 = boxOf(G.flatten(segs, 2)), cx = (b0.x0 + b0.x1) / 2, cy = (b0.y0 + b0.y1) / 2;
      if (el.drape) q = drapeOf(model, pose, el, F, contour(segs, 0, 0, 90));
      else if (el.lathe) {
        const p = rightHalf(contour(segs, cx, cy, 96));
        if (p.length < 6) return null;
        const w = (b0.x1 - b0.x0) / 2;
        q = { t: 'lathe', p, f: th ? th / (2 * w || 1) : 1, m: mul(F.m, spin2(cx, cy, F.z, 0)), thin: w };
      } else {
        const d = th ? th / 2 : 0.1 * Math.min(b0.x1 - b0.x0, b0.y1 - b0.y0);
        q = { t: 'plate', p: contour(segs, cx, cy, 80), th: Math.max(1e-3, d), e: d * 0.3, m: mul(F.m, spin2(cx, cy, F.z, 0)), thin: d };
      }
    } else if (el.type === 'stroke' || el.type === 'line') {
      if (!el.limb && (!sh.pts || sh.pts.length < 2)) return null;
      q = tubeOf(model, pose, el, sh, F);
    } else return null;
    if (q.p) q.fd = fieldOf(q.p);
    const c = cols(q.m), R = reach(q);
    // o torno e a placa são feitos de retas curtas: a inclinação é medida num passo do tamanho delas, e sai lisa
    q.step = q.p ? (R.r * Math.max(...c)) / 28 : 0;
    q.i = inv(q.m);
    q.ls = Math.min(...c);
    q.R = R.r * Math.max(...c);
    q.c = at(q.m, ...R.c);
    if (q.t !== 'tube') q.thin *= F.sc;
    q.F = F;
    q.fn = DIST[q.t];
    q.el = el;
    return q;
  }

  const shown = (pose, el) => { const pr = propsOf(pose, el); return !((el.hidden && !pr.reveal) || pr.show === 0); };
  function bonesUp(model, bone) { const out = []; for (let bn = bone, g = 0; bn && g < 64; g++) { out.push(bn); const b = model.bones.get(bn); bn = b && b.parent; } return out; }

  // as peças da camada, com as fusões (merge=), as juntas e os cortes
  function buildParts(model, pose, items) {
    const parts = [], groups = new Map();
    for (const it of items) {
      const el = it.el;
      if (it.part === 'ink' || el.paint || !shown(pose, el)) continue;
      const q = partOf(model, pose, el);
      if (!q) continue;
      if (el.cuts) q.subs = el.cuts.map((c) => partOf(model, pose, c)).filter(Boolean);
      q.up = bonesUp(model, el.bone || el.on);
      parts.push(q);
      if (el.merge) { const k = el.merge.name + ':' + el.inst; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
    }
    let id = 0;
    for (const q of parts) { q.id = id++; q.g = -1; q.k = 0; }
    let g = 0;
    for (const list of groups.values()) {
      const byBone = new Map();
      for (const q of list) {
        q.g = g;
        const b = q.up[0] || '';
        // a mesma peça para o contorno: as fundidas no mesmo osso não têm linha entre elas
        if (byBone.has(b)) q.id = byBone.get(b); else byBone.set(b, q.id);
        // a fusão com um osso de cima só vale perto da junta (o pivô do osso): senão, o braço grudaria no corpo inteiro
        const joint = q.up.length && list.some((o) => (o.up[0] || '') !== b && (!o.up.length || q.up.includes(o.up[0])));
        q.k = q.el.merge.k !== null ? q.el.merge.k : q.thin * (joint ? 1.3 : 0.6);
        if (joint) {
          const o = model.bones.get(q.up[0]), m = pose.bones.get(o.name), p = m ? M.apply(m, o.pivot[0], o.pivot[1]) : o.pivot;
          q.J = at(boneTurns(model, pose, o.name, q.el.layer), p[0], p[1], 0);
          q.jr = 3.3 * q.thin;
        }
      }
      g++;
    }
    // no grupo, as peças dos ossos de cima vêm antes: quem chega depois é que decide a junta
    const order = parts.map((q, i) => ({ q, i })).sort((a, b) => a.q.g - b.q.g || (a.q.g >= 0 ? a.q.up.length - b.q.up.length : 0) || a.i - b.i).map((o) => o.q);
    return { parts: order, groups: g };
  }

  // ---------- o desenho na superfície (paint=) ----------
  // As formas pintadas são desenhadas como sempre (com degradê, textura, contorno, texto) num papel com as medidas da
  // peça, e a cor de cada ponto da casca vem do papel. Uma cor que não é lisa (degradê, textura) da própria peça também.
  function papers(model, pose, items, parts, layer, density) {
    const S = W.scene, want = new Map();
    const add = (id, F, side, el, part) => { const k = id + ':' + side; if (!want.has(k)) want.set(k, { id, F, side, list: [] }); want.get(k).list.push({ el, part }); };
    for (const q of parts) {
      const pr = propsOf(pose, q.el), c = pr.c !== undefined ? pr.c : q.el.fill;
      if (q.el.closed && c && typeof c !== 'string') for (const s of [1, -1]) add(q.id, q.F, s, q.el, null);
    }
    for (const it of items) {
      const p = it.el.paint;
      if (!p || !p.on || !shown(pose, it.el) || it.part === 'ink' || nothing(pose, it.el, restShape(pose, it.el))) continue;
      const q = parts.find((o) => o.el === p.on);
      if (q) add(q.id, q.F, p.back ? -1 : 1, it.el, it.part);
    }
    const out = new Map();
    for (const w of want.values()) {
      const back = M.invert(w.F.A), k = density * w.F.sc;
      let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
      for (const { el } of w.list) {
        const b = S.flatBox(model, pose, el), pad = el.type === 'stroke' || el.type === 'line' ? (el.w || 1) : (el.ink || 0) + 1;
        for (const [x, y] of [[b.x - pad, b.y - pad], [b.x + b.w + pad, b.y - pad], [b.x - pad, b.y + b.h + pad], [b.x + b.w + pad, b.y + b.h + pad]]) { const q = M.apply(back, x, y); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      }
      if (!(x1 > x0) || !(y1 > y0)) continue;
      const d = Math.min(k, 3000 / Math.max(x1 - x0, y1 - y0)), cv = document.createElement('canvas');
      cv.width = Math.ceil((x1 - x0) * d) + 2;
      cv.height = Math.ceil((y1 - y0) * d) + 2;
      const c = cv.getContext('2d'), m = M.mul([d, 0, 0, d, 1 - x0 * d, 1 - y0 * d], back);
      c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      for (const { el, part } of w.list) S.paintFlat(c, model, pose, el, part || 'all', layer, part ? 0 : 6 / d);
      const im = c.getImageData(0, 0, cv.width, cv.height);
      if (!out.has(w.id)) out.set(w.id, []);
      out.get(w.id).push({ side: w.side, i: inv(w.F.m), z: w.F.z, x0, y0, d, W: cv.width, H: cv.height, data: im.data });
    }
    return out;
  }
  const PX = [0, 0, 0, 0];
  // a cor do papel no ponto (média dos 4 vizinhos, com a transparência na conta)
  function readPaper(P, x, y) {
    const X = (x - P.x0) * P.d + 0.5, Y = (y - P.y0) * P.d + 0.5, i = Math.floor(X), j = Math.floor(Y), D = P.data;
    if (i < 0 || j < 0 || i >= P.W - 1 || j >= P.H - 1) return 0;
    const u = X - i, v = Y - j, o = (j * P.W + i) * 4, w = P.W * 4;
    const a = D[o + 3] * (1 - u) * (1 - v), b = D[o + 7] * u * (1 - v), c = D[o + w + 3] * (1 - u) * v, d = D[o + w + 7] * u * v, s = a + b + c + d;
    if (s <= 0) return 0;
    for (let k = 0; k < 3; k++) PX[k] = (D[o + k] * a + D[o + 4 + k] * b + D[o + w + k] * c + D[o + w + 4 + k] * d) / s;
    return s / 255;
  }

  // ---------- a pintura ----------
  // o: { x0, y0 (o canto, no desenho), w, h (pontos), s (pontos por unidade), light, soft, ground, ink, unlit, U }
  function raster(parts, nGroups, tex, o) {
    const SS = o.ss, s = o.s * SS, WW = o.w * SS, HH = o.h * SS, N = WW * HH, U = o.U, L = o.light;
    const kMax = Math.max(0, ...parts.map((q) => q.k));
    for (const q of parts) { q.cx = q.c[0]; q.cy = q.c[1]; q.cz = q.c[2]; q.Rk = q.R + (q.g >= 0 ? kMax : 0); }
    const XX = (px) => o.x0 + (px + 0.5) / s, YY = (py) => o.y0 + (py + 0.5) / s;
    const gd = new Float64Array(nGroups), ge = new Float64Array(nGroups), gq = [], gs = new Int32Array(nGroups);
    let best = null, turn = 0;
    const far = 20 * U;
    // a distância até a peça mais perto (e qual é: best). As do mesmo grupo se fundem
    const map = (T, x, y, z) => {
      let d = 1e9;
      best = null;
      turn++;
      for (let j = 0; j < T.length; j++) {
        // a bola que cerca a peça já está mais longe que a casca achada: pula
        const q = T[j], g = q.g, dx = x - q.cx, dy = y - q.cy, dz1 = z - q.cz, l2 = dx * dx + dy * dy + dz1 * dz1, lim = d + q.Rk;
        if (lim <= 0 || l2 > lim * lim) continue;
        const lb = Math.sqrt(l2) - q.Rk;
        if (lb > far) { d = lb; continue; }
        const e = partDist(q, x, y, z);
        if (g < 0) { if (e < d) { d = e; best = q; } continue; }
        if (gs[g] === turn) {
          let k = q.k;
          if (q.J) { const f = clamp(1.6 * (1 - len(x - q.J[0], y - q.J[1], z - q.J[2]) / q.jr), 0, 1); k *= f * f * (3 - 2 * f); }
          const h = k > 0.02 * U ? Math.max(k - Math.abs(gd[g] - e), 0) / k : 0;
          if (e < ge[g]) { ge[g] = e; gq[g] = q; }
          gd[g] = Math.min(gd[g], e) - (h * h * k) / 4;
        } else { gs[g] = turn; gd[g] = ge[g] = e; gq[g] = q; }
        if (gd[g] < d) { d = gd[g]; best = gq[g]; }
      }
      return d;
    };
    const id = new Int32Array(N).fill(-1), dz = new Float32Array(N).fill(-1e9), nx = new Float32Array(N), ny = new Float32Array(N), nz = new Float32Array(N), col = new Float32Array(N * 3), al = new Float32Array(N);
    // as peças no caminho da luz: uma grade no plano de frente para ela, com folga
    const t0 = Math.abs(L[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let lu = [t0[1] * L[2] - t0[2] * L[1], t0[2] * L[0] - t0[0] * L[2], t0[0] * L[1] - t0[1] * L[0]];
    const ln = len(lu[0], lu[1], lu[2]);
    lu = lu.map((v) => v / ln);
    const lv = [L[1] * lu[2] - L[2] * lu[1], L[2] * lu[0] - L[0] * lu[2], L[0] * lu[1] - L[1] * lu[0]], CS = 6 * U, grid = new Map(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const lane = (x, y, z) => {
      const a = Math.floor((x * lu[0] + y * lu[1] + z * lu[2]) / CS), b = Math.floor((x * lv[0] + y * lv[1] + z * lv[2]) / CS), h = a * 65536 + b;
      let t = grid.get(h);
      if (!t) {
        t = parts.filter((q) => { const c = dot(q.c, lu), d = dot(q.c, lv); return len(Math.max(a * CS - c, 0, c - (a + 1) * CS), Math.max(b * CS - d, 0, d - (b + 1) * CS)) < q.R + 9 * U + kMax; });
        t.top = Math.max(-1e9, ...t.map((q) => dot(q.c, L) + q.R));
        grid.set(h, t);
      }
      return t;
    };
    for (const q of parts) { q.lu = dot(q.c, lu); q.lv = dot(q.c, lv); }
    const RAY = [], wide = (o.soft ? 9 : 3.5) * U;
    const shadow = (x, y, z, k) => {
      const A = lane(x, y, z), end = A.top - (x * L[0] + y * L[1] + z * L[2]), a = x * lu[0] + y * lu[1] + z * lu[2], b = x * lv[0] + y * lv[1] + z * lv[2], T = RAY;
      // só as peças que este raio pode encontrar
      T.length = 0;
      for (let j = 0; j < A.length; j++) { const q = A[j], r = q.Rk + wide, u = q.lu - a, v = q.lv - b; if (u * u + v * v < r * r) T.push(q); }
      if (!T.length) return 1;
      let t = 1.2 * U, r = 1;
      for (let i = 0; i < 40 && t < end; i++) {
        const d = map(T, x + L[0] * t, y + L[1] * t, z + L[2] * t);
        if (d < 0.05 * U) return 0;
        r = Math.min(r, (k * d) / t);
        t += Math.max(0.6 * U, d);
      }
      return r;
    };
    // o quanto o ponto está num canto apertado (só na luz suave)
    const open = (x, y, z, a, b, c) => {
      let r = 0, w = 1;
      for (const h0 of [1.5, 4, 8]) { const h = h0 * U, X = x + a * h, Y = y + b * h, Z = z + c * h; r += (w * Math.max(0, h - map(lane(X, Y, Z), X, Y, Z))) / U; w *= 0.45; }
      return Math.max(0, 1 - r * 0.09);
    };
    // em blocos de 16 pontos: só as peças que passam por ele
    const TS = 16, PT = [];
    for (let ty = 0; ty * TS < HH; ty++) for (let tx = 0; tx * TS < WW; tx++) {
      const X0 = XX(tx * TS - 0.5), X1 = XX((tx + 1) * TS), Y0 = YY(ty * TS - 0.5), Y1 = YY((ty + 1) * TS);
      const T = parts.filter((q) => { const dx = Math.max(X0 - q.c[0], 0, q.c[0] - X1), dy = Math.max(Y0 - q.c[1], 0, q.c[1] - Y1), r = q.R + kMax; return dx * dx + dy * dy < r * r; });
      if (!T.length) continue;
      const mates = new Map(); // a inclinação só depende da peça tocada e das fundidas a ela
      const own = (q) => { let t = mates.get(q); if (!t) mates.set(q, (t = q.g < 0 ? [q] : T.filter((o) => o.g === q.g))); return t; };
      for (let py = ty * TS; py < Math.min(HH, (ty + 1) * TS); py++) for (let px = tx * TS; px < Math.min(WW, (tx + 1) * TS); px++) {
        const x = XX(px), y = YY(py), p = py * WW + px;
        // só as peças que estão neste ponto da tela, da frente da primeira até o fundo da última
        PT.length = 0;
        let z = -1e9, zMin = 1e9, hit = false;
        for (let j = 0; j < T.length; j++) {
          const q = T[j], dx = x - q.cx, dy = y - q.cy, h2 = q.Rk * q.Rk - dx * dx - dy * dy;
          if (h2 <= 0) continue;
          const h = Math.sqrt(h2);
          if (q.cz + h > z) z = q.cz + h;
          if (q.cz - h < zMin) zMin = q.cz - h;
          PT.push(q);
        }
        if (!PT.length) continue;
        for (let i = 0; i < 90 && z > zMin; i++) { const d = map(PT, x, y, z); if (d < 0.03 * U) { hit = true; break; } z -= d * 0.95; }
        if (!hit || !best) continue;
        const q = best, e = q.t === 'lathe' ? Math.max(q.step, 0.05 * U) : 0.05 * U;
        const O = own(q);
        let a = map(O, x + e, y, z) - map(O, x - e, y, z), b = map(O, x, y + e, z) - map(O, x, y - e, z), c = map(O, x, y, z + e) - map(O, x, y, z - e);
        const l = len(a, b, c) || 1;
        a /= l; b /= l; c /= l;
        id[p] = q.id; dz[p] = z; nx[p] = a; ny[p] = b; nz[p] = c; al[p] = 1;
        if (o.map) continue;
        let r0 = q.rgb[0], r1 = q.rgb[1], r2 = q.rgb[2];
        const papers = tex.get(q.id);
        if (papers) for (const P of papers) {
          const m = P.i, Z = m[8] * x + m[9] * y + m[10] * z + m[11] - P.z;
          if (Z * P.side <= 0) continue;
          const k = readPaper(P, m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7]);
          if (k > 0) { r0 += (PX[0] - r0) * k; r1 += (PX[1] - r1) * k; r2 += (PX[2] - r2) * k; }
        }
        let f = 1, add = 0, cool = false;
        const el = q.el;
        if (!o.unlit && !el.emit) {
          const nl = a * L[0] + b * L[1] + c * L[2];
          if (o.soft) {
            const sh = nl > 0 && !el.face ? shadow(x + a * 0.3 * U, y + b * 0.3 * U, z + c * 0.3 * U, 9) : nl > 0 ? 1 : 0;
            const h = Math.max(0, (a * L[0] + b * L[1] + c * (1 + L[2])) / len(L[0], L[1], 1 + L[2]));
            f = (0.5 - 0.18 * b) * open(x, y, z, a, b, c) + 0.72 * Math.max(0, nl) * sh;
            add = (el.shine || 0) * Math.pow(h, 40) * sh;
          } else if (el.face) f = nl > -0.12 ? 1 : 0.84;
          else {
            const v = nl > 0.02 ? nl * Math.min(1, 1.6 * shadow(x + a * 0.3 * U, y + b * 0.3 * U, z + c * 0.3 * U, 40)) : nl;
            f = v > 0.32 ? 1 : v > 0.02 ? 0.84 : 0.63;
            cool = f < 0.7;
            if (el.shine && v > 0.9) add = 0.7 * el.shine;
          }
        }
        col[3 * p] = Math.min(255, r0 * f * (cool ? 0.9 : 1) + 255 * add);
        col[3 * p + 1] = Math.min(255, r1 * f * (cool ? 0.92 : 1) + 255 * add);
        col[3 * p + 2] = Math.min(255, r2 * f * (cool ? 1.12 : 1) + 255 * add);
      }
    }
    if (o.ink) inkLines();
    if (o.map) return mapImages();
    if (o.ground) groundShade();
    const cv = document.createElement('canvas');
    cv.width = o.w;
    cv.height = o.h;
    const x = cv.getContext('2d'), im = x.createImageData(o.w, o.h), O = im.data;
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) { const p = (j * SS + v) * WW + i * SS + u, k = al[p]; r += col[3 * p] * k; g += col[3 * p + 1] * k; b += col[3 * p + 2] * k; a += k; }
      if (!a) continue;
      const q = (j * o.w + i) * 4;
      O[q] = r / a; O[q + 1] = g / a; O[q + 2] = b / a; O[q + 3] = (a / SS / SS) * 255;
    }
    x.putImageData(im, 0, 0);
    return cv;

    // O contorno: na borda da peça a linha inteira; onde uma peça encontra outra, e nas quinas, uma mais fina. Na junta
    // de duas peças fundidas não há linha. Cada ponto guarda a distância até a linha mais perto (E) e de que peça ela é (C).
    function inkLines() {
      const by = new Map(), big = Math.max(...parts.map((q) => q.ink || 0)), wMax = (big * s) / 2;
      if (!(wMax > 0)) return;
      for (const q of parts) { const o2 = by.get(q.id); if (!o2) by.set(q.id, { ink: q.ink || 0, rgb: q.inkRgb, g: q.g, edges: q.t !== 'ball' && q.t !== 'tube' && q.t !== 'drape', J: q.J ? [q] : [] }); else { if ((q.ink || 0) > o2.ink) { o2.ink = q.ink; o2.rgb = q.inkRgb; } if (q.J) o2.J.push(q); } }
      const E = new Float32Array(N).fill(1e6), C = new Int32Array(N), jump = 2.7 * U, fw = Math.max(1, Math.round(0.8 * U * s));
      const near = (q, x, y, z) => q.J.some((j) => len(x - j.J[0], y - j.J[1], z - j.J[2]) < j.jr * 0.9);
      const mark = (p, v, k) => { if (v < E[p]) { E[p] = v; C[p] = k; } };
      for (let y = 0; y < HH - 1; y++) for (let x = 0; x < WW - 1; x++) {
        const p = y * WW + x;
        for (let t = 0; t < 2; t++) {
          const st = t ? WW : 1, q = p + st, ip = id[p], iq = id[q];
          if (ip < 0 && iq < 0) continue;
          const k = iq < 0 || (ip >= 0 && dz[p] >= dz[q]) ? ip : iq, own = by.get(k), wi = (own.ink * s) / 2;
          if (!(wi > 0)) continue;
          if (ip < 0 || iq < 0 || Math.abs(dz[p] - dz[q]) > jump) { mark(p, wMax - wi, k); mark(q, wMax - wi, k); continue; }
          if (ip !== iq) {
            const a = by.get(ip), b = by.get(iq);
            if (a.g >= 0 && a.g === b.g) { const X = XX(x), Y = YY(y); if (near(a, X, Y, dz[p]) || near(b, X, Y, dz[p])) continue; }
          } else {
            if (own.g >= 0 || !own.edges) continue;
            const A = p - fw * st, B = p + fw * st;
            if (A < 0 || B >= N || id[A] !== ip || id[B] !== ip || nz[A] < 0.18 || nz[B] < 0.18 || nx[A] * nx[B] + ny[A] * ny[B] + nz[A] * nz[B] >= 0.6) continue;
          }
          mark(p, wMax - wi * 0.44, k);
          mark(q, wMax - wi * 0.44, k);
        }
      }
      const D = Math.SQRT2, pull = (p, q, d) => { if (E[q] + d < E[p]) { E[p] = E[q] + d; C[p] = C[q]; } };
      for (let y = 0; y < HH; y++) for (let x = 0; x < WW; x++) { const p = y * WW + x; if (x) pull(p, p - 1, 1); if (y) { pull(p, p - WW, 1); if (x) pull(p, p - WW - 1, D); if (x < WW - 1) pull(p, p - WW + 1, D); } }
      for (let y = HH - 1; y >= 0; y--) for (let x = WW - 1; x >= 0; x--) { const p = y * WW + x; if (x < WW - 1) pull(p, p + 1, 1); if (y < HH - 1) { pull(p, p + WW, 1); if (x) pull(p, p + WW - 1, D); if (x < WW - 1) pull(p, p + WW + 1, D); } }
      for (let p = 0; p < N; p++) {
        const a = clamp(wMax - E[p] + 0.5, 0, 1);
        if (!a) continue;
        const I = by.get(C[p]).rgb, k = al[p] * (1 - a), n = k + a;
        for (let j = 0; j < 3; j++) col[3 * p + j] = (col[3 * p + j] * k + I[j] * a) / n;
        al[p] = n;
      }
    }
    // Os mapas (--maps): em cada ponto, a peça da frente. normal: para onde ela olha (x para a direita, y para cima, z
    // para quem vê, como no Godot); height: a altura do ponto acima do chão; depth: o quanto a peça vai para trás dali,
    // medido deitado, como o chão. O contorno leva o valor do ponto da peça mais perto. range: quantas unidades dão branco
    function mapImages() {
      const { want, range, up, g } = o.map, D2 = Math.SQRT2, src = new Int32Array(N).fill(-1), far = new Float32Array(N).fill(1e6);
      for (let p = 0; p < N; p++) if (id[p] >= 0) { src[p] = p; far[p] = 0; }
      const pull = (p, q, d) => { if (far[q] + d < far[p]) { far[p] = far[q] + d; src[p] = src[q]; } };
      for (let y = 0; y < HH; y++) for (let x = 0; x < WW; x++) { const p = y * WW + x; if (x) pull(p, p - 1, 1); if (y) { pull(p, p - WW, 1); if (x) pull(p, p - WW - 1, D2); if (x < WW - 1) pull(p, p - WW + 1, D2); } }
      for (let y = HH - 1; y >= 0; y--) for (let x = WW - 1; x >= 0; x--) { const p = y * WW + x; if (x < WW - 1) pull(p, p + 1, 1); if (y < HH - 1) { pull(p, p + WW, 1); if (x) pull(p, p + WW - 1, D2); if (x < WW - 1) pull(p, p + WW + 1, D2); } }
      // para trás, deitado: o olhar sem a parte que sobe ou desce. Visto bem de cima, para baixo mesmo
      let bk = [up[2] * up[0], up[2] * up[1], up[2] * up[2] - 1];
      const bl = len(bk[0], bk[1], bk[2]);
      bk = bl > 0.15 ? bk.map((v) => v / bl) : [0, 0, -1];
      const memo = new Map(), Q = [];
      const thick = (p) => {
        let v = memo.get(p);
        if (v !== undefined) return v;
        const e = 0.3 * U, x = XX(p % WW) - nx[p] * e, y = YY(Math.floor(p / WW)) - ny[p] * e, z = dz[p] - nz[p] * e;
        let end = 0;
        Q.length = 0;
        for (const q of parts) {
          const dx = q.cx - x, dy = q.cy - y, dz1 = q.cz - z, t = dx * bk[0] + dy * bk[1] + dz1 * bk[2], h2 = q.Rk * q.Rk - (dx * dx + dy * dy + dz1 * dz1 - t * t);
          if (h2 <= 0) continue;
          Q.push(q);
          end = Math.max(end, t + Math.sqrt(h2));
        }
        // de trás para a frente, até bater na peça
        for (let i = 0; i < 90 && end > 0; i++) { const d = map(Q, x + bk[0] * end, y + bk[1] * end, z + bk[2] * end); if (d < 0.03 * U) break; end -= d * 0.95; }
        v = Math.max(0, end);
        memo.set(p, v);
        return v;
      };
      const out = {}, W1 = o.w, H1 = o.h, im = {}, probe = document.createElement('canvas').getContext('2d');
      for (const k of want) im[k] = probe.createImageData(W1, H1);
      for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
        let a = 0, f = -1;
        for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) { const p = (j * SS + v) * WW + i * SS + u; if (!al[p]) continue; a += al[p]; const s0 = src[p]; if (s0 >= 0 && (f < 0 || dz[s0] > dz[f])) f = s0; }
        if (f < 0) continue;
        const t = (j * W1 + i) * 4, A = Math.round((a / SS / SS) * 255);
        for (const k of want) {
          const O = im[k].data;
          if (k === 'normal') {
            let X = 0, Y = 0, Z = 0;
            for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) { const s0 = src[(j * SS + v) * WW + i * SS + u]; if (s0 >= 0 && id[s0] === id[f]) { X += nx[s0]; Y += ny[s0]; Z += nz[s0]; } }
            const l = len(X, Y, Z) || 1;
            O[t] = Math.round((X / l * 0.5 + 0.5) * 255); O[t + 1] = Math.round((-Y / l * 0.5 + 0.5) * 255); O[t + 2] = Math.round((Z / l * 0.5 + 0.5) * 255);
          } else {
            const v = k === 'depth' ? thick(f) : (XX(f % WW) - g[0]) * up[0] + (YY(Math.floor(f / WW)) - g[1]) * up[1] + (dz[f] - g[2]) * up[2];
            O[t] = O[t + 1] = O[t + 2] = Math.round(clamp(v / range, 0, 1) * 255);
          }
          O[t + 3] = A;
        }
      }
      for (const k of want) { const c = document.createElement('canvas'); c.width = W1; c.height = H1; c.getContext('2d').putImageData(im[k], 0, 0); out[k] = c; }
      return out;
    }
    // ground=: a sombra no chão (o que tapa a luz) e a mancha no pé de cada peça
    function groundShade() {
      const [gx, gy, gz] = o.ground.p, n = o.ground.n;
      for (let py = 0; py < HH; py++) for (let px = 0; px < WW; px++) {
        const p = py * WW + px;
        if (al[p] >= 1) continue;
        const x = XX(px), y = YY(py), z = gz - ((x - gx) * n[0] + (y - gy) * n[1]) / n[2], e = 0.2 * U;
        const a = shadow(x + n[0] * e, y + n[1] * e, z + n[2] * e, o.soft ? 7 : 30), d = map(lane(x, y, z), x, y, z);
        const v = 1 - (1 - 0.34 * (1 - a)) * (1 - 0.3 * Math.pow(Math.max(0, 1 - Math.max(0, d) / (7 * U)), 2));
        if (v < 0.004) continue;
        const A = al[p], B = A + (1 - A) * v;
        for (let j = 0; j < 3; j++) col[3 * p + j] = (col[3 * p + j] * A + [24, 26, 48][j] * (1 - A) * v) / B;
        al[p] = B;
      }
    }
  }

  // ---------- a camada ----------
  const CACHE = new Map(); // o que foi pintado há pouco: o mesmo quadro (o editor redesenhando, os passes dos estilos) sai na hora
  const SEED = new Map();
  let cachePx = 0;
  // a cor de um degradê ou de uma textura, onde o papel não chega: a do meio
  const plain = (c) => (c && c.kind === 'grad' ? plain(c.stops[c.stops.length >> 1]) : Array.isArray(c) ? c.find((v) => typeof v === 'string') : c && c.kind ? c.bg || c.c : c && typeof c === 'object' ? c.c : c);
  const rgbOf = (c) => G.parseHex(plain(c)) || [128, 128, 128, 1];

  // pinta a camada em ctx, na transformação que ele tem. o: { alpha, lighting, pass }
  function drawLayer(ctx, model, pose, layer, items, o) {
    const S = W.scene, built = buildParts(model, pose, items), parts = built.parts;
    if (!parts.length) return;
    const pass = o.pass || {}, unlit = !!(pass.unlit || layer.unlit), noInk = !!pass.noInk || model.finish.style === 'flat';
    for (const q of parts) {
      const pr = propsOf(pose, q.el), lit = (c) => (o.lighting && !unlit && !q.el.emit && typeof c === 'string' ? S.litColor(c, o.lighting, q.c[0], q.c[1]) : c);
      const c = q.el.closed ? (pr.c !== undefined ? pr.c : q.el.fill) : pr.c !== undefined ? pr.c : q.el.color, ic = pr.inkc !== undefined ? pr.inkc : q.el.inkc;
      q.rgb = rgbOf(lit(c));
      q.ink = noInk || !ic ? 0 : ((pr.ink !== undefined ? pr.ink : q.el.ink) || 0) * (q.F.sc / (q.el.ws || 1));
      q.inkRgb = rgbOf(lit(ic));
    }
    const ink = Math.max(...parts.map((q) => q.ink)), U = Math.min(model.canvas.w, model.canvas.h) / 140;
    const cl = model.canvas.light, l0 = [cl[0], cl[1], 1.15 * Math.max(0.2, len(cl[0], cl[1]))], ll = len(...l0), light = l0.map((v) => v / ll);
    // o chão: um plano deitado na altura do ground=, que gira com a câmera (a camada)
    let ground = null;
    if (!o.map && layer.ground !== null && layer.ground !== undefined && !unlit && !pass.noInk) {
      const c = layerMat(model, pose, layer), n = [-c[1], -c[5], -c[9]], pv = layer.pivot || [model.canvas.w / 2, 0];
      if (n[2] > 0.02 && n[0] * light[0] + n[1] * light[1] + n[2] * light[2] > 0.1) ground = { p: at(c, pv[0], layer.ground, 0), n };
    }
    // a área: a de todas as peças, mais o contorno e a sombra no chão
    let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
    const grow = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
    for (const q of parts) {
      grow(q.c[0], q.c[1], q.R + ink + 2 * U);
      if (ground) {
        const { p, n } = ground, dn = n[0] * light[0] + n[1] * light[1] + n[2] * light[2], h = ((q.c[0] - p[0]) * n[0] + (q.c[1] - p[1]) * n[1] + (q.c[2] - p[2]) * n[2]) / dn;
        if (h > -q.R / dn) grow(q.c[0] - light[0] * h, q.c[1] - light[1] * h, (q.R / dn) * (layer.soft ? 1.35 : 1) + 8 * U);
      }
    }
    const t = ctx.getTransform();
    let sc = Math.sqrt(Math.abs(t.a * t.d - t.b * t.c));
    if (!(sc > 0)) return;
    // reto na tela: os pontos caem na grade dela. Girado ou esticado (câmera do filme), pinta à parte e encaixa
    let straight = Math.abs(t.b) + Math.abs(t.c) < 1e-9 && t.a > 0 && Math.abs(t.a - t.d) < 1e-9;
    // o rascunho do editor (tocando ou arrastando): no máximo uns 40 mil pontos, esticados depois
    const few = W.solid.draft ? Math.sqrt(4e4 / Math.max(1, (x1 - x0) * (y1 - y0) * sc * sc)) : 1;
    if (few < 1) { sc *= few; straight = false; }
    let ox = 0, oy = 0, X0, Y0, X1, Y1;
    if (straight) {
      ox = t.e; oy = t.f;
      const pad = Math.ceil(ink * sc) + 4;
      // o que aparece; e, se não for muito mais, o desenho inteiro: um recorte da mesma pose sai da mesma pintura
      const cw = ctx.canvas.width, ch = ctx.canvas.height, bw = model.canvas.w * sc, bh = model.canvas.h * sc, all = bw * bh <= 4 * cw * ch;
      const lx = all ? Math.min(0, ox) : 0, ly = all ? Math.min(0, oy) : 0, hx = all ? Math.max(cw, ox + bw) : cw, hy = all ? Math.max(ch, oy + bh) : ch;
      X0 = Math.max(Math.floor(lx) - pad, Math.floor(x0 * sc + ox)); Y0 = Math.max(Math.floor(ly) - pad, Math.floor(y0 * sc + oy));
      X1 = Math.min(Math.ceil(hx) + pad, Math.ceil(x1 * sc + ox)); Y1 = Math.min(Math.ceil(hy) + pad, Math.ceil(y1 * sc + oy));
    } else { X0 = Math.floor(x0 * sc); Y0 = Math.floor(y0 * sc); X1 = Math.ceil(x1 * sc); Y1 = Math.ceil(y1 * sc); }
    const w = X1 - X0, h = Y1 - Y0;
    if (w <= 0 || h <= 0) return;
    const ss = W.solid.draft ? 1 : 2, tex = papers(model, pose, items, parts, layer, sc * ss * 1.25);
    const ro = { x0: (X0 - ox) / sc, y0: (Y0 - oy) / sc, w, h, s: sc, ss, light, soft: !!layer.soft, ground, ink: ink > 0, unlit, U };
    // os mapas: o chão fica no ground= da camada (sem ele, no pé do canvas) e gira com a câmera
    const mk = o.map && o.map.kind !== 'cor' ? o.map.kind : null;
    if (mk) { const c = layerMat(model, pose, layer), pv = layer.pivot || [model.canvas.w / 2, 0], gy = layer.ground !== null && layer.ground !== undefined ? layer.ground : model.canvas.h; ro.map = { want: o.map.want, range: o.map.range, up: [-c[1], -c[5], -c[9]], g: at(c, pv[0], gy, 0) }; }
    const key = keyOf(parts, tex, ro) + (mk ? `.${mk}` : '');
    let cv = SEED.get(key) || CACHE.get(key);
    if (SEED.has(key)) { /* pronta, de outra thread (cli/solid-worker.js) */ } else if (cv) { CACHE.delete(key); CACHE.set(key, cv); } else {
      cv = raster(parts, built.groups, tex, ro);
      if (mk) {
        const base = key.slice(0, -mk.length);
        for (const k of ro.map.want) if (k !== mk) { CACHE.set(base + k, cv[k]); cachePx += w * h; }
        cv = cv[mk];
      }
      if (W.solid.onRaster) W.solid.onRaster(key, cv);
      CACHE.set(key, cv);
      cachePx += w * h;
      for (const [k, c] of CACHE) { if ((CACHE.size <= 24 && cachePx <= 12e6) || CACHE.size <= 1) break; CACHE.delete(k); cachePx -= c.width * c.height; }
    }
    ctx.save();
    ctx.globalAlpha = o.alpha;
    if (straight) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, X0, Y0); } else ctx.drawImage(cv, X0 / sc, Y0 / sc, w / sc, h / sc);
    ctx.restore();
  }
  // tudo o que muda a imagem, num texto curto (dois sorteios de 32 bits)
  function keyOf(parts, tex, ro) {
    let a = 2166136261, b = 5381;
    const f = new Float64Array(1), u = new Uint32Array(f.buffer);
    const put = (v) => { a = Math.imul(a ^ v, 16777619); b = (Math.imul(b, 33) + v) | 0; }, num = (v) => { f[0] = v || 0; put(u[0]); put(u[1]); };
    const walk = (v) => {
      if (typeof v === 'number') num(v);
      else if (typeof v === 'string') for (let i = 0; i < v.length; i++) put(v.charCodeAt(i));
      else if (typeof v === 'boolean') put(v ? 1 : 2);
      else if (v && typeof v.length === 'number') { put(v.length); for (let i = 0; i < v.length; i++) walk(v[i]); } else if (v) for (const k of Object.keys(v)) walk(v[k]); else put(7);
    };
    const one = (q) => { for (const k of ['t', 'r', 'e', 'cones', 'p', 'f', 'th', 'sec', 'folds', 'fold', 'm', 'step', 'id', 'g', 'k', 'J', 'jr', 'rgb', 'ink', 'inkRgb']) walk(q[k]); walk([!!q.el.emit, !!q.el.face, q.el.shine || 0]); if (q.subs) q.subs.forEach(one); };
    parts.forEach(one);
    walk(ro);
    for (const [id, list] of tex) for (const P of list) { walk([id, P.side, P.z, P.x0, P.y0, P.d, P.W, P.H]); walk(P.i); const D = new Uint32Array(P.data.buffer, P.data.byteOffset, P.data.length >> 2); for (let i = 0; i < D.length; i++) put(D[i]); }
    return `${a >>> 0}.${b >>> 0}.${parts.length}.${ro.w}x${ro.h}`;
  }

  // ---------- a silhueta de uma peça girada (para o clique, as caixas e o --info) ----------
  function hull(P) {
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
    return half(P).concat(half(P.slice().reverse()));
  }
  // os trechos da silhueta, ou null quando a peça está de frente (vale a forma como desenhada)
  function outline(model, pose, el) {
    const F = matOfEl(model, pose, el), T = F.T;
    if (Math.abs(T[2]) + Math.abs(T[6]) < 1e-9 && !el.drape) return null;
    const q = partOf(model, pose, el);
    if (!q) return null;
    if (q.t === 'tube') return G.polySegs(q.line.map((p) => ({ x: p[0], y: p[1] })), false);
    const P = [], put = (x, y, z) => { const v = at(q.m, x, y, z); P.push([v[0], v[1]]); }, ring = (cx, y, cz, a, b) => { for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8; put(cx + a * Math.cos(t), y, cz + b * Math.sin(t)); } };
    if (q.t === 'ball') for (let i = 0; i <= 8; i++) { const t = (i * Math.PI) / 8; ring(0, -q.r[1] * Math.cos(t), 0, q.r[0] * Math.sin(t), q.r[2] * Math.sin(t)); }
    else if (q.t === 'box') for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) put(x * q.r[0], y * q.r[1], z * q.r[2]);
    else if (q.t === 'plate') {
      // a face virada para a tela, com a forma dela (e não o elástico em volta)
      for (let i = 0; i < q.p.length; i += 2) put(q.p[i], q.p[i + 1], q.m[10] >= 0 ? q.th : -q.th);
      return G.polySegs(P.map((p) => ({ x: p[0], y: p[1] })), true);
    } else if (q.t === 'lathe') {
      // o torno: em cada altura, o quanto o anel aparece para cada lado do eixo
      const ax = q.m[1], ay = q.m[5], l = len(ax, ay);
      if (l > 0.3 * Math.max(...cols(q.m))) {
        const nx = ay / l, ny = -ax / l, s = len(q.m[0] * nx + q.m[4] * ny, (q.m[2] * nx + q.m[6] * ny) * q.f), R = [], L2 = [];
        for (let i = 0; i < q.p.length; i += 2) { const v = at(q.m, 0, q.p[i + 1], 0), r = q.p[i] * s; R.push({ x: v[0] + nx * r, y: v[1] + ny * r }); L2.push({ x: v[0] - nx * r, y: v[1] - ny * r }); }
        return G.polySegs(R.concat(L2.reverse()), true);
      }
      for (let i = 0; i < q.p.length; i += 2) ring(0, q.p[i + 1], 0, q.p[i], q.p[i] * q.f);
    }
    else for (const [y, cx, cz, a, b] of q.sec) ring(cx, y, cz, a * (1 + q.fold), b * (1 + q.fold));
    return G.polySegs(hull(P).map((p) => ({ x: p[0], y: p[1] })), true);
  }

  W.solid = { draft: false, SEED, onRaster: null, drawLayer, outline, partOf, buildParts };
})(window.Weasel = window.Weasel || {});
