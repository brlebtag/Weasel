/* Weasel — os efeitos que trabalham ponto a ponto na imagem de uma camada (ou do personagem inteiro, no finish): o
   contorno por fora (outline=), o sumiço em pedaços (dissolve=) e a ondulação (wave=). O js/scene.js pinta a camada numa
   tela à parte e chama apply(); quem não usa essas palavras não passa por aqui.
   As contas são feitas nas coordenadas do desenho: o mesmo ponto dá o mesmo resultado em qualquer zoom, recorte ou
   pedaço da imagem, e nada é sorteado de novo. */
(function (W) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // a cor em números; um nome de cor (red, rgb(…)) passa pelo canvas
  let probe = null;
  const rgb = (c) => {
    let p = W.geom.parseHex(c);
    if (!p) {
      if (!probe) probe = document.createElement('canvas').getContext('2d');
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#ffffff';
      probe.fillStyle = c;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      p = [d[0], d[1], d[2], d[3] / 255];
    }
    return p;
  };

  // ---------- quanto cada um pinta para fora, em unidades do desenho ----------
  const waveGrow = (fx) => (fx.wave ? Math.abs(fx.wave) * 1.6 : 0);
  const lineGrow = (fx) => (fx.outline > 0 ? fx.outline + (fx.outlineg || 0) : 0);
  const on = (fx) => fx.outline > 0 || fx.dissolve > 0 || !!fx.wave;
  const grow = (fx) => waveGrow(fx) + lineGrow(fx);

  // ---------- o contorno ----------
  // O ponto cheio mais perto de cada ponto: a transformada exata, linha a linha (Felzenszwalb). f: 0 nos cheios e um
  // número enorme nos outros; no fim, a distância ao quadrado. Devolve o índice do mais perto (-1: nenhum)
  function nearest(f, w, h) {
    const n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), q = new Float64Array(n), near = new Int32Array(w * h).fill(-1), row = new Int32Array(n);
    const one = (o, st, len, first) => {
      let k = -1;
      for (let i = 0; i < len; i++) {
        const p = o + i * st;
        q[i] = f[p]; row[i] = first ? p : near[p];
        if (q[i] > 1e11) continue;
        if (k < 0) { k = 0; v[0] = i; z[0] = -1e20; z[1] = 1e20; continue; }
        let s;
        do { const r = v[k]; s = (q[i] - q[r] + i * i - r * r) / (2 * (i - r)); } while (s <= z[k] && --k > -1);
        k++;
        v[k] = i; z[k] = s; z[k + 1] = 1e20;
      }
      if (k < 0) return;
      for (let i = 0, j = 0; i < len; i++) { while (z[j + 1] < i) j++; const r = v[j], p = o + i * st; f[p] = q[r] + (i - r) * (i - r); near[p] = row[r]; }
    };
    for (let x = 0; x < w; x++) one(x, w, h, true);
    for (let y = 0; y < h; y++) one(y * w, 1, w, false);
    return near;
  }
  // A linha entra por baixo do que a camada pintou; gap: a folga entre o desenho e ela. A borda do desenho passa por
  // dentro dos pontos dela: um ponto coberto pela metade tem a borda no meio, e um cheio, meio ponto adiante (sem essa
  // conta, a linha sai com degraus). O que é quase transparente (uma sombra macia) não ganha linha. Mais fina que um
  // ponto, ela fica mais clara, e não some.
  const SOLID = 0.35;
  function outline(T, fx, s) {
    const { w, h } = T, img = T.ctx.getImageData(0, 0, w, h), D = img.data, f = new Float64Array(w * h);
    const cover = new Uint8Array(w * h), full = SOLID * 255;
    for (let i = 0; i < w * h; i++) cover[i] = D[i * 4 + 3];
    // a borda suave conta quando encosta num ponto cheio (sozinha, ela é o fim de uma sombra)
    const by = (x, y) => x >= 0 && y >= 0 && x < w && y < h && cover[y * w + x] >= full;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const a = cover[i];
      // o miolo não conta: o mais perto de quem está fora é sempre um ponto da beira
      if (a === 255 && x > 0 && y > 0 && x < w - 1 && y < h - 1 && cover[i - 1] === 255 && cover[i + 1] === 255 && cover[i - w] === 255 && cover[i + w] === 255) { f[i] = 1e12; continue; }
      f[i] = a >= full || (a > 4 && (by(x - 1, y) || by(x + 1, y) || by(x, y - 1) || by(x, y + 1))) ? 0 : 1e12;
    }
    const near = nearest(f, w, h);
    const [r, g, b, op] = rgb(fx.outlinec || '#ffffff'), gap = (fx.outlineg || 0) * s, wide = fx.outline * s, thin = Math.min(1, wide), end = gap + Math.max(1, wide);
    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      if (cover[i] === 255 || f[i] > (end + 2) * (end + 2)) continue;
      const x = i % w, y = (i - x) / w, a = cover[i] / 255;
      let t = Math.sqrt(f[i]) - cover[near[i]] / 255;
      // o ponto cheio mais perto nem sempre é o da borda mais perto: os dos vizinhos também contam (sem isso, a linha
      // fica com pontinhos onde a borda é quase reta)
      for (const d of [-4, -2, -1, 1, 2, 4]) {
        for (let v = 0; v < 2; v++) {
          const X = v ? x : x + d, Y = v ? y + d : y;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const n = near[Y * w + X];
          if (n < 0) continue;
          const nx = n % w, q = Math.hypot(nx - x, (n - nx) / w - y) - cover[n] / 255;
          if (q < t) t = q;
        }
      }
      t += 0.5;
      let k = clamp(end - t + 0.5, 0, 1) * thin * op;
      if (gap > 0) k *= clamp(t - gap + 0.5, 0, 1);
      if (k <= 0) continue;
      const out = a + k * (1 - a), u = (k * (1 - a)) / out;
      D[o] += (r - D[o]) * u; D[o + 1] += (g - D[o + 1]) * u; D[o + 2] += (b - D[o + 2]) * u;
      D[o + 3] = Math.round(out * 255);
    }
    T.ctx.putImageData(img, 0, 0);
  }

  // ---------- o ruído (sem sorteio: sempre o mesmo) ----------
  const H = (x, y, s) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 1, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, s) => {
    const X = Math.floor(x), Y = Math.floor(y);
    let u = x - X, v = y - Y;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (H(X, Y, s) * (1 - u) + H(X + 1, Y, s) * u) * (1 - v) + (H(X, Y + 1, s) * (1 - u) + H(X + 1, Y + 1, s) * u) * v;
  };
  const fbm = (x, y) => (vn(x, y, 0) * 4 + vn(x * 2, y * 2, 1) * 2 + vn(x * 4, y * 4, 2)) / 7;
  // o lugar de um valor do ruído na fila (de 0 a 1, repartido por igual): em dissolve=0.5 some metade
  let RANK = null;
  function rank(n) {
    if (!RANK) {
      const q = [];
      for (let i = 0; i < 8192; i++) q.push(fbm(H(i, 1, 9) * 400, H(i, 2, 9) * 400));
      q.sort((a, b) => a - b);
      RANK = new Float64Array(1026);
      for (let i = 0, k = 0; i <= 1024; i++) { while (k < q.length && q[k] < i / 1024) k++; RANK[i] = k / q.length; }
      RANK[1025] = 1;
    }
    const x = n * 1024, i = Math.floor(x);
    return RANK[i] + (RANK[i + 1] - RANK[i]) * (x - i);
  }

  // ---------- o sumiço em pedaços ----------
  // G: { inv: da tela para o desenho, s, box: a caixa da camada no desenho }
  function dissolve(T, fx, G) {
    // com um lado, o valor muda mais devagar de um ponto para o outro: a borda acesa fica com a mesma largura
    const EDGE = fx.dissolvedir ? 0.03 : 0.07;
    const { w, h } = T, t = Math.min(1, fx.dissolve);
    if (t >= 1) { T.ctx.clearRect(0, 0, w, h); return; }
    const img = T.ctx.getImageData(0, 0, w, h), D = img.data, m = G.inv, k = 1 / G.size, dir = fx.dissolvedir, B = G.box;
    const C1 = rgb(fx.dissolvec || '#ffb347'), C2 = rgb(fx.dissolvec2 || fx.dissolvec || '#ffb347');
    const W1 = w + 1, F = new Float32Array(W1 * (h + 1)).fill(-1);
    // o valor de um ponto: quem tem o menor some antes. Com um lado (dir), a distância até ele conta mais que o ruído
    const at = (x, y) => {
      const p = y * W1 + x;
      if (F[p] >= 0) return F[p];
      const px = T.x + x + 0.5, py = T.y + y + 0.5, X = m[0] * px + m[2] * py + m[4], Y = m[1] * px + m[3] * py + m[5];
      let n = rank(fbm(X * k, Y * k));
      if (dir) {
        const q = dir === 'down' ? (Y - B.y) / B.h : dir === 'up' ? 1 - (Y - B.y) / B.h : dir === 'right' ? (X - B.x) / B.w : 1 - (X - B.x) / B.w;
        n = n * 0.35 + 0.65 * clamp(q, 0, 1);
      }
      return (F[p] = n);
    };
    const cut = -EDGE + (1 + EDGE) * t;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!D[i + 3]) continue;
        const v = at(x, y), q = v - cut, g = Math.max(1e-4, Math.hypot(at(x + 1, y) - v, at(x, y + 1) - v));
        const a = clamp(q / g + 0.5, 0, 1);
        if (!a) { D[i + 3] = 0; continue; }
        const e = clamp((EDGE - q) / g + 0.5, 0, 1);
        if (e) { const u = clamp(q / EDGE, 0, 1); for (let j = 0; j < 3; j++) D[i + j] += (C2[j] * (1 - u) + C1[j] * u - D[i + j]) * e; }
        D[i + 3] *= a;
      }
    }
    T.ctx.putImageData(img, 0, 0);
  }

  // ---------- a ondulação ----------
  // Cada ponto lê a cor de um lugar vizinho. turn: quantas voltas a onda já deu (um número inteiro fecha o ciclo).
  // water: o de dentro ondula, e a margem fica parada; flag: o pano, preso de um lado; heat: tudo treme.
  const TAU = Math.PI * 2;
  function wave(T, fx, G) {
    const { w, h } = T, src = T.ctx.getImageData(0, 0, w, h), D = src.data, out = T.ctx.createImageData(w, h), O = out.data;
    const m = G.inv, M2 = G.mat, kind = fx.wavek || 'water', len = fx.wavel || 30, amp = fx.wave, p = G.turn, B = G.box, side = fx.waves || 'left';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = T.x + x + 0.5, py = T.y + y + 0.5, u = m[0] * px + m[2] * py + m[4], v = m[1] * px + m[3] * py + m[5], i = (y * w + x) * 4;
        let A = amp, dx = 0, dy = 0;
        if (kind === 'water') {
          if (!D[i + 3]) continue;
          // com reflect=, a onda nasce fraca na linha da água e cresce para longe dela
          if (fx.reflect !== undefined) A *= Math.min(1, 0.25 + Math.abs(v - fx.reflect) / (6 * len));
          dx = A * (Math.sin(TAU * (v / len + p)) + 0.5 * Math.sin(TAU * ((v / len) * 2.3 + u / (len * 5) - p)));
          dy = A * 0.25 * Math.sin(TAU * (u / (len * 3) + p));
        } else if (kind === 'flag') {
          const flat = side === 'left' || side === 'right', d = side === 'left' ? (u - B.x) / B.w : side === 'right' ? 1 - (u - B.x) / B.w : side === 'top' ? (v - B.y) / B.h : 1 - (v - B.y) / B.h;
          A *= clamp(d / 0.4, 0, 1);
          const along = (side === 'left' || side === 'top' ? 1 : -1) * (flat ? u - B.x : v - B.y), q = TAU * (along / len - p);
          if (flat) { dy = A * Math.sin(q); dx = A * 0.3 * Math.cos(q); } else { dx = A * Math.sin(q); dy = A * 0.3 * Math.cos(q); }
        } else {
          dx = A * Math.sin(TAU * (v / len + p) + 3 * vn(u / len, v / len, 1));
          dy = A * 0.4 * Math.sin(TAU * ((v / len) * 1.7 + p * 2 + u / len));
        }
        const X = x + M2[0] * dx + M2[2] * dy, Y = y + M2[1] * dx + M2[3] * dy, a = Math.floor(X), b = Math.floor(Y), fu = X - a, fv = Y - b;
        let R = 0, V = 0, Z = 0, S = 0;
        for (let c = 0; c < 4; c++) {
          const sx = a + (c & 1), sy = b + (c >> 1);
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
          const o = (sy * w + sx) * 4, k = D[o + 3] * (c & 1 ? fu : 1 - fu) * (c >> 1 ? fv : 1 - fv);
          R += D[o] * k; V += D[o + 1] * k; Z += D[o + 2] * k; S += k;
        }
        if (kind === 'water' && S < D[i + 3]) { const k = D[i + 3] - S; R += D[i] * k; V += D[i + 1] * k; Z += D[i + 2] * k; S += k; }
        if (!S) continue;
        O[i] = R / S; O[i + 1] = V / S; O[i + 2] = Z / S; O[i + 3] = kind === 'water' ? D[i + 3] : S;
      }
    }
    T.ctx.putImageData(out, 0, 0);
  }

  // T: a tela da camada ({ ctx, x, y, w, h }, com x, y na tela de fora); mat: do desenho para a tela de fora; o: { turn,
  // box: a caixa da camada na tela de fora, canvas: o tamanho do desenho }
  function apply(T, fx, mat, o) {
    const inv = W.geom.M.invert(mat), s = Math.sqrt(Math.abs(mat[0] * mat[3] - mat[1] * mat[2])) || 1;
    let box = { x: 0, y: 0, w: o.canvas.w, h: o.canvas.h };
    if (o.box) {
      const xs = [], ys = [];
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = o.box.x + a * o.box.w, Y = o.box.y + b * o.box.h; xs.push(inv[0] * X + inv[2] * Y + inv[4]); ys.push(inv[1] * X + inv[3] * Y + inv[5]); }
      box = { x: Math.min(...xs), y: Math.min(...ys) };
      box.w = Math.max(...xs) - box.x || 1;
      box.h = Math.max(...ys) - box.y || 1;
    }
    const G = { inv, mat, box, turn: o.turn || 0, size: fx.dissolves || Math.max(2, Math.max(o.canvas.w, o.canvas.h) / 24) };
    if (fx.wave) wave(T, fx, G);
    if (fx.outline > 0) outline(T, fx, s);
    if (fx.dissolve > 0) dissolve(T, fx, G);
  }

  W.pixfx = { apply, on, grow };
})(window.Weasel = window.Weasel || {});
