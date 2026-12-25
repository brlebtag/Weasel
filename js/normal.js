/* Weasel — normal maps para a luz 2D do Godot. Cada forma vira um relevo: alta no meio, caindo em curva
   até a borda, apoiada no que ela cobre (o olho fica em cima da cabeça). Como na cor, a forma
   de cima cobre a de baixo: a borda do que ficou escondido não deixa marca. A inclinação desse relevo
   vira a cor da normal (convenção OpenGL, Y para cima, que é a que o Godot usa). */
(function (W) {
  'use strict';
  const S = W.scene;
  const NOPROPS = {};

  let maskCv = null;
  function maskCtx(w, h) {
    if (!maskCv) maskCv = document.createElement('canvas');
    if (maskCv.width !== w || maskCv.height !== h) { maskCv.width = w; maskCv.height = h; }
    const x = maskCv.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, w, h);
    return x;
  }

  // Distância euclidiana exata de cada pixel de dentro até a borda (Felzenszwalb & Huttenlocher):
  // uma passada por coluna e outra por linha, com o envelope de parábolas.
  const FAR = 1e10;
  function edt1d(f, n, d, v, z) {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  }
  function distance(inside, w, h) {
    const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const g = new Float64Array(w * h);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = inside[y * w + x] ? FAR : 0;
      edt1d(f, h, d, v, z);
      for (let y = 0; y < h; y++) g[y * w + x] = d[y];
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) f[x] = g[y * w + x];
      edt1d(f, w, d, v, z);
      for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]);
    }
    return out;
  }
  // desfoque de caixa (duas passadas, por linha e por coluna), para tirar o vinco do meio das formas.
  // A passada por coluna anda linha a linha com uma soma por coluna (acc), na mesma ordem de contas de uma coluna
  // por vez, mas lendo a memória em sequência.
  function boxBlur(a, w, h, r) {
    if (r < 1) return;
    const k = 2 * r + 1, W1 = w - 1, H1 = h - 1;
    const tmp = new Float32Array(w);
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += a[o + (x < 0 ? 0 : x > W1 ? W1 : x)];
      for (let x = 0; x < w; x++) {
        tmp[x] = acc / k;
        const xa = x + r + 1, xs = x - r;
        acc += a[o + (xa > W1 ? W1 : xa)] - a[o + (xs < 0 ? 0 : xs)];
      }
      for (let x = 0; x < w; x++) a[o + x] = tmp[x];
    }
    const acc = new Float64Array(w), out = new Float32Array(w * h);
    for (let y = -r; y <= r; y++) {
      const o = (y < 0 ? 0 : y > H1 ? H1 : y) * w;
      for (let x = 0; x < w; x++) acc[x] += a[o + x];
    }
    for (let y = 0; y < h; y++) {
      const o = y * w, ya = y + r + 1, ys = y - r;
      const oa = (ya > H1 ? H1 : ya) * w, os = (ys < 0 ? 0 : ys) * w;
      for (let x = 0; x < w; x++) {
        out[o + x] = acc[x] / k;
        acc[x] += a[oa + x] - a[os + x];
      }
    }
    a.set(out);
  }

  // Preenche os pontos sem valor (peso 0) com valores suaves vindos dos que têm (push-pull: média em
  // pirâmide e volta interpolando), para a forma de cima se apoiar no que ela cobre.
  function fillHoles(v, wt, w, h) {
    const levels = [{ v, wt, w, h }];
    for (let L = levels[0]; L.w > 1 || L.h > 1; L = levels[levels.length - 1]) {
      const w2 = Math.ceil(L.w / 2), h2 = Math.ceil(L.h / 2);
      const v2 = new Float32Array(w2 * h2), t2 = new Float32Array(w2 * h2);
      for (let y = 0; y < L.h; y++) {
        for (let x = 0; x < L.w; x++) {
          const i = y * L.w + x, j = (y >> 1) * w2 + (x >> 1);
          v2[j] += L.v[i] * L.wt[i];
          t2[j] += L.wt[i];
        }
      }
      for (let j = 0; j < v2.length; j++) {
        if (t2[j] > 0) v2[j] /= t2[j];
        t2[j] = Math.min(1, t2[j]);
      }
      levels.push({ v: v2, wt: t2, w: w2, h: h2 });
    }
    for (let k = levels.length - 2; k >= 0; k--) {
      const F = levels[k], C = levels[k + 1];
      for (let y = 0; y < F.h; y++) {
        const cy = Math.min(C.h - 1, Math.max(0, (y + 0.5) / 2 - 0.5)), y0 = Math.floor(cy), y1 = Math.min(C.h - 1, y0 + 1), fy = cy - y0;
        for (let x = 0; x < F.w; x++) {
          const i = y * F.w + x;
          if (F.wt[i] >= 1) continue;
          const cx = Math.min(C.w - 1, Math.max(0, (x + 0.5) / 2 - 0.5)), x0 = Math.floor(cx), x1 = Math.min(C.w - 1, x0 + 1), fx = cx - x0;
          const c = (C.v[y0 * C.w + x0] * (1 - fx) + C.v[y0 * C.w + x1] * fx) * (1 - fy) + (C.v[y1 * C.w + x0] * (1 - fx) + C.v[y1 * C.w + x1] * fx) * fy;
          F.v[i] = F.v[i] * F.wt[i] + c * (1 - F.wt[i]);
          F.wt[i] = 1;
        }
      }
    }
    return v;
  }

  // Altura (em pixels da imagem) de cada ponto do quadro. sel = { items, layers }: só essas peças (o esqueleto do
  // Godot faz um normal map por peça).
  function heights(model, pose, rect, s, strength, sel) {
    const Wd = Math.max(1, Math.round(rect.w * s)), Hd = Math.max(1, Math.round(rect.h * s));
    const H = new Float32Array(Wd * Hd);
    const x = maskCtx(Wd, Hd);
    const flatInk = model.finish.style === 'flat';
    x.fillStyle = x.strokeStyle = '#ffffff';
    x.lineJoin = 'round';
    x.lineCap = 'round';
    // o relevo de cada forma, guardado para o contorno que vem em outra camada (inkon=) usar o mesmo
    const surfaces = new Map();
    // o que o caminho pinta na caixa (b): o preenchimento, o contorno ou os dois, como transparência 0..1
    const paint = (path, b, fill, lw) => {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(b.x0, b.y0, b.bw, b.bh);
      x.setTransform(s, 0, 0, s, -rect.x * s, -rect.y * s);
      if (fill) x.fill(path);
      if (lw > 0) { x.lineWidth = lw; x.stroke(path); }
      const img = x.getImageData(b.x0, b.y0, b.bw, b.bh).data;
      const a = new Float32Array(b.bw * b.bh);
      for (let i = 0; i < a.length; i++) a[i] = img[i * 4 + 3] / 255;
      return a;
    };
    // uma parte (el, na pose pz) da camada: o relevo dela cobre o que está embaixo
    const one = (layer, it, el, pz) => {
      // camadas de sombreado (clip, dentro de outra forma) e o que não recebe luz (unlit) não fazem relevo
      if (layer.clip || layer.unlit || (sel && sel.layers ? !sel.layers.has(layer) || layer.hidden || layer.guide : !S.layerVisible(layer, pz, { guides: false }))) return;
      const lp = pz.lprops.get(layer.name) || NOPROPS;
      if (lp.show === 0 || layer.opacity * (lp.opacity !== undefined ? lp.opacity : 1) <= 0.02) return;
      if (sel && sel.items && !sel.items.has(it)) return;
      // a forma recortada noutra (clip= na forma) é sombreado, como a camada com clip=: não faz relevo
      if (el.hidden || el.clipBase || el.emit || el.type === 'emitter' || el.type === 'text') return;
      const pr = pz.props.get(el.id) || NOPROPS;
      if (pr.show === 0 || el.opacity * (pr.opacity !== undefined ? pr.opacity : 1) <= 0.02 || (pr.draw !== undefined && pr.draw <= 0.02)) return;
      const g = S.geometry(model, pz, el);
      if (!g.segs.length) return;
      // o contorno é parte da forma, também quando vem em outra camada (inkon=)
      let lw = 0;
      if (el.closed) { const ink = pr.ink !== undefined ? pr.ink : el.ink; if (ink > 0 && !flatInk) lw = ink; } else lw = el.limb ? Math.max(el.limb[0], el.limb[1]) : pr.w !== undefined ? pr.w : el.w;
      if (!el.closed && !(lw > 0)) return;
      const path = S.pathOf(g);
      let sf = surfaces.get(el);
      if (sf === undefined) {
        sf = surface(path, el.closed, lw, S.segsBox(g.segs));
        surfaces.set(el, sf);
      }
      if (!sf) return;
      // a parte desta camada (preenchimento, contorno ou os dois) cobre o que está embaixo
      const a = it.part === 'fill' ? paint(path, sf, true, 0) : it.part === 'ink' ? paint(path, sf, false, lw) : sf.whole;
      for (let j = 0; j < sf.bh; j++) {
        for (let i = 0; i < sf.bw; i++) {
          const q = j * sf.bw + i;
          if (!a[q]) continue;
          const p = (sf.y0 + j) * Wd + sf.x0 + i;
          H[p] += (sf.z[q] - H[p]) * a[q];
        }
      }
    };
    // a virada (anim … turn): as partes como o quadro as desenha, cada uma na pose da vista que a carrega
    if (pose.turn && !(sel && sel.items)) for (const d of S.turnDraws(model, pose)) one(d.it.layer, d.it, d.el, d.sp);
    else for (const layer of S.orderLayers(model, pose)) for (const it of S.orderItems(layer.items, pose)) one(layer, it, it.el, pose);
    return { H, Wd, Hd };

    // o relevo da forma inteira: a superfície em que ela se apoia, sem as bordas escondidas, mais um
    // meio círculo que sobe da borda (null = pequena demais para ter relevo)
    function surface(path, fill, lw, bb) {
      const x0 = Math.max(0, Math.floor((bb.x - lw - rect.x) * s) - 3), y0 = Math.max(0, Math.floor((bb.y - lw - rect.y) * s) - 3);
      const x1 = Math.min(Wd, Math.ceil((bb.x + bb.w + lw - rect.x) * s) + 3), y1 = Math.min(Hd, Math.ceil((bb.y + bb.h + lw - rect.y) * s) + 3);
      if (x1 - x0 < 1 || y1 - y0 < 1) return null;
      const b = { x0, y0, bw: x1 - x0, bh: y1 - y0 }, n = b.bw * b.bh;
      const whole = paint(path, b, fill, lw);
      const inside = new Uint8Array(n);
      for (let q = 0; q < n; q++) inside[q] = whole[q] > 0.5 ? 1 : 0;
      const d = distance(inside, b.bw, b.bh);
      let R = 0;
      for (let q = 0; q < n; q++) if (d[q] > R) R = d[q];
      if (R < 0.5) return null;
      // perfil de meio círculo (sobe rápido na borda e achata no meio), suavizado
      const hb = new Float32Array(n);
      for (let q = 0; q < n; q++) { const t = Math.min(1, d[q] / R); hb[q] = R * Math.sqrt(1 - (1 - t) * (1 - t)); }
      const rb = Math.round(R * 0.18);
      boxBlur(hb, b.bw, b.bh, rb);
      boxBlur(hb, b.bw, b.bh, rb);
      // a base: o que a forma cobre bem junto da borda dela, continuado para o miolo (o que fica
      // escondido no meio, como a borda de outra forma, não conta; o que está ao lado também não)
      const base = new Float32Array(n), wt = new Float32Array(n);
      for (let j = 0; j < b.bh; j++) {
        for (let i = 0; i < b.bw; i++) {
          const q = j * b.bw + i;
          if (inside[q] && d[q] <= 1.5) { base[q] = H[(y0 + j) * Wd + x0 + i]; wt[q] = 1; }
        }
      }
      fillHoles(base, wt, b.bw, b.bh);
      boxBlur(base, b.bw, b.bh, Math.max(1, rb));
      boxBlur(base, b.bw, b.bh, Math.max(1, rb));
      const z = new Float32Array(n);
      for (let q = 0; q < n; q++) z[q] = base[q] + hb[q] * strength;
      return Object.assign(b, { whole, z });
    }
  }

  // Normal map de um quadro. alpha: os pixels do quadro colorido (a transparência é copiada dele).
  function frame(model, pose, o) {
    if (!o.noArt && model.art && model.art.style === 'pixel') return pixelFrame(model, pose, o, model.art.size);
    const s = o.scale || 1, rect = o.rect;
    const { H, Wd, Hd } = heights(model, pose, rect, s, o.strength !== undefined ? o.strength : 1, o.items || o.layers ? { items: o.items, layers: o.layers } : null);
    const out = document.createElement('canvas');
    out.width = Wd;
    out.height = Hd;
    const oc = out.getContext('2d');
    const im = oc.createImageData(Wd, Hd), D = im.data, A = o.alpha;
    // inclinação pelo filtro de Sobel, com os vizinhos presos à borda da imagem (linhas r0, r1, r2; colunas xl, x, xr).
    // Onde o quadro colorido é transparente, o ponto fica 0,0,0,0: a tela guarda a cor multiplicada pela
    // transparência, então a cor desse ponto se perderia de qualquer jeito.
    const W1 = Wd - 1, H1 = Hd - 1;
    for (let y = 0; y < Hd; y++) {
      const r0 = (y > 0 ? y - 1 : 0) * Wd, r1 = y * Wd, r2 = (y < H1 ? y + 1 : H1) * Wd;
      for (let x = 0; x < Wd; x++) {
        const i = r1 + x;
        if (A && A[i * 4 + 3] === 0) continue;
        const xl = x > 0 ? x - 1 : 0, xr = x < W1 ? x + 1 : W1;
        const gx = (H[r0 + xr] + 2 * H[r1 + xr] + H[r2 + xr] - H[r0 + xl] - 2 * H[r1 + xl] - H[r2 + xl]) / 8;
        const gy = (H[r2 + xl] + 2 * H[r2 + x] + H[r2 + xr] - H[r0 + xl] - 2 * H[r0 + x] - H[r0 + xr]) / 8;
        const l = Math.sqrt(gx * gx + gy * gy + 1);
        D[i * 4] = Math.round(((-gx / l) * 0.5 + 0.5) * 255);
        D[i * 4 + 1] = Math.round(((gy / l) * 0.5 + 0.5) * 255); // Y para cima: o lado de cima da forma fica verde
        D[i * 4 + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
        D[i * 4 + 3] = A ? A[i * 4 + 3] : 255;
      }
    }
    oc.putImageData(im, 0, 0);
    return out;
  }

  // Pixel art (art pixel): o relevo é calculado com detalhe (pelo menos 4 pontos por bloco) e cada bloco da
  // grade (a mesma do art, presa à origem do canvas) fica com a média das inclinações dele.
  function pixelFrame(model, pose, o, size) {
    const s = o.scale || 1, rect = o.rect, f = Math.max(1, Math.ceil(4 / (size * s) - 1e-9));
    const hi = frame(model, pose, Object.assign({}, o, { scale: s * f, alpha: null, noArt: true }));
    const hw = hi.width, hh = hi.height, hd = hi.getContext('2d').getImageData(0, 0, hw, hh).data;
    const Wd = Math.max(1, Math.round(rect.w * s)), Hd = Math.max(1, Math.round(rect.h * s));
    const out = document.createElement('canvas');
    out.width = Wd;
    out.height = Hd;
    const oc = out.getContext('2d');
    const im = oc.createImageData(Wd, Hd), D = im.data, A = o.alpha;
    // o bloco de cada coluna e linha da imagem (pelo centro do pixel, em unidades do canvas)
    const colB = new Int32Array(Wd), rowB = new Int32Array(Hd);
    for (let x = 0; x < Wd; x++) colB[x] = Math.floor((rect.x + (x + 0.5) / s) / size);
    for (let y = 0; y < Hd; y++) rowB[y] = Math.floor((rect.y + (y + 0.5) / s) / size);
    const cache = new Map();
    const blockN = (bx, by) => {
      const key = bx * 65536 + by;
      let n = cache.get(key);
      if (n) return n;
      const x0 = Math.max(0, Math.floor((bx * size - rect.x) * s * f)), x1 = Math.min(hw, Math.ceil(((bx + 1) * size - rect.x) * s * f));
      const y0 = Math.max(0, Math.floor((by * size - rect.y) * s * f)), y1 = Math.min(hh, Math.ceil(((by + 1) * size - rect.y) * s * f));
      let nx = 0, ny = 0, nz = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * hw + x) * 4;
          nx += hd[i] / 127.5 - 1; ny += hd[i + 1] / 127.5 - 1; nz += hd[i + 2] / 127.5 - 1;
        }
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      n = nz > 0 ? [nx / l, ny / l, nz / l] : [0, 0, 1];
      cache.set(key, n);
      return n;
    };
    for (let y = 0; y < Hd; y++) {
      for (let x = 0; x < Wd; x++) {
        const n = blockN(colB[x], rowB[y]), i = (y * Wd + x) * 4;
        D[i] = Math.round((n[0] * 0.5 + 0.5) * 255);
        D[i + 1] = Math.round((n[1] * 0.5 + 0.5) * 255);
        D[i + 2] = Math.round((n[2] * 0.5 + 0.5) * 255);
        D[i + 3] = A ? A[i + 3] : 255;
      }
    }
    oc.putImageData(im, 0, 0);
    return out;
  }

  // Normal map da sprite sheet inteira, na mesma arrumação (r = resultado de exporter.sheetCanvas).
  function sheet(model, r, o) {
    const out = document.createElement('canvas');
    out.width = r.canvas.width;
    out.height = r.canvas.height;
    const ctx = out.getContext('2d');
    const color = r.canvas.getContext('2d');
    r.cells.forEach((c, i) => {
      if (o && o.progress) o.progress('normal', i + 1, r.cells.length);
      const got = W.exporter && W.exporter.readyOf(model, c.name, c.f, r.scale, r.rect, true);
      if (got && got.normal) { ctx.putImageData(got.normal, c.x, c.y); return; }
      const alpha = color.getImageData(c.x, c.y, r.fw, r.fh).data;
      const n = frame(model, S.makePose(model, c.name, c.f), { rect: r.rect, scale: r.scale, strength: o && o.strength, alpha });
      ctx.drawImage(n, c.x, c.y);
    });
    return out;
  }

  // ---------- os mapas exatos dos sólidos (--maps) ----------
  // As camadas solid têm o volume de verdade: a normal, a altura e a grossura saem dele, e não do desenho.
  // o = { rect, scale, part, want: ['normal', 'height', 'depth'], range, strength }. Devolve { nome: canvas }.
  // Com um estilo (art), a silhueta é a da imagem de cor; na pixel art, cada bloco leva o valor do meio dele.
  const mapRange = (model) => Math.max(model.canvas.w, model.canvas.h);
  function solidMaps(model, pose, o) {
    const A = model.art, pix = A && A.style === 'pixel', range = o.range || mapRange(model), out = {};
    const plain = Object.assign({}, model, { art: pix ? { style: 'pixel', size: A.size, small: A.small, palette: 'free', dither: null, line: A.line } : null });
    const paint = (m, map) => S.withMap(map, () => S.renderImage(m, pose, { scale: o.scale, rect: o.rect, part: o.part, transparent: true, noPost: true, screen: false }));
    const shape = A ? paint(model, { kind: 'cor' }) : null, sd = shape && shape.getContext('2d').getImageData(0, 0, shape.width, shape.height).data;
    for (const kind of o.want) {
      const cv = paint(plain, { kind, want: o.want, range });
      if (sd) fit(cv, sd);
      out[kind] = cv;
    }
    // as outras camadas (sem volume) entram na normal com o relevo deduzido do desenho, por baixo dos sólidos
    if (out.normal && !o.part && model.layers.some((l) => !l.solid && !l.guide && !l.hidden && l.items.length)) {
      const n = frame(model, pose, { rect: o.rect, scale: o.scale, strength: o.strength, alpha: o.alpha });
      n.getContext('2d').drawImage(out.normal, 0, 0);
      out.normal = n;
    }
    return out;
  }
  // a silhueta da imagem de cor (sd) no mapa: um ponto dela sem valor leva o do vizinho mais perto
  function fit(cv, sd) {
    const w = cv.width, h = cv.height, x = cv.getContext('2d'), im = x.getImageData(0, 0, w, h), D = im.data, N = w * h, src = new Int32Array(N).fill(-1), Q = [];
    for (let p = 0; p < N; p++) if (D[p * 4 + 3] >= 128) { src[p] = p; Q.push(p); }
    for (let i = 0; i < Q.length; i++) {
      const p = Q[i], u = p % w;
      for (const q of [u ? p - 1 : -1, u < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < N && src[q] < 0) { src[q] = src[p]; Q.push(q); }
    }
    const O = new Uint8ClampedArray(D.length);
    for (let p = 0; p < N; p++) {
      if (!sd[p * 4 + 3] || src[p] < 0) continue;
      const s = src[p] * 4;
      O[p * 4] = D[s]; O[p * 4 + 1] = D[s + 1]; O[p * 4 + 2] = D[s + 2]; O[p * 4 + 3] = sd[p * 4 + 3];
    }
    D.set(O);
    x.putImageData(im, 0, 0);
  }
  // os mapas da folha inteira, na mesma arrumação
  function mapSheets(model, r, o) {
    const out = {}, color = r.canvas.getContext('2d');
    for (const k of o.want) { out[k] = document.createElement('canvas'); out[k].width = r.canvas.width; out[k].height = r.canvas.height; }
    r.cells.forEach((c, i) => {
      if (o.progress) o.progress('normal', i + 1, r.cells.length);
      const m = solidMaps(model, S.makePose(model, c.name, c.f), Object.assign({}, o, { rect: r.rect, scale: r.scale, alpha: color.getImageData(c.x, c.y, r.fw, r.fh).data }));
      for (const k of o.want) out[k].getContext('2d').drawImage(m[k], c.x, c.y);
    });
    return out;
  }

  W.normal = { frame, sheet, solidMaps, mapSheets, mapRange };
})(window.Weasel = window.Weasel || {});
