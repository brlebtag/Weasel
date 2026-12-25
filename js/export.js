/* Weasel — exportação: PNG, JPG, GIF e WebP animados, vídeo MP4, SVG, sprite sheet (PNG + JSON) e SpriteFrames do Godot. */
(function (W) {
  'use strict';
  const S = W.scene;
  const BUILD = '__build__', ALL = '__all__', SEQ = '__seq__';
  // o endereço deste arquivo (com o ?v= da página): o worker da exportação, js/worker.js, fica ao lado dele
  const SELF = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : null;

  const frameIdx = (model, name) => {
    const a = name ? model.animMap.get(name) : null;
    return a ? Array.from({ length: a.frames }, (_, i) => i) : [0];
  };

  // Retângulo (em unidades do canvas) que contém tudo o que é desenhado nas animações dadas.
  // progress(fase, i, n): a cada quadro (a janela de exportar mostra a barra)
  // a caixa do que aparece nos quadros [[animação, quadro], …], nos pontos de uma pintura pequena: [x0, y0, x1, y1]
  const boxScale = (c) => Math.min(1, 640 / Math.max(c.w, c.h));
  function contentBox(model, list, progress) {
    const s = boxScale(model.canvas);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    let done = 0;
    for (const [name, f] of list) {
      if (progress) progress('recorte', ++done, list.length);
      const img = S.renderImage(model, S.makePose(model, name, f), { scale: s, transparent: true, screen: false });
      // a largura e a altura numa variável: no canvas da linha de comando, cada leitura de img.width é uma
      // chamada ao código nativo (100 vezes mais lenta que ler uma variável), e o laço passa por todos os pixels
      const w = img.width, h = img.height;
      const d = img.getContext('2d').getImageData(0, 0, w, h).data;
      // de fora para dentro: a linha do meio do retângulo que já se tem não precisa ser lida outra vez, só as pontas
      for (let y = 0; y < h; y++) {
        const row = y * w * 4 + 3;
        let a = 0;
        const enda = Math.min(w, y >= y0 && y <= y1 ? x0 : w);
        while (a < enda && !(d[row + a * 4] > 6)) a++;
        if (a >= w) continue;
        const inside = a < enda;
        let b = w - 1;
        const endb = inside ? a : Math.max(x1, -1);
        while (b > endb && !(d[row + b * 4] > 6)) b--;
        if (!inside && b <= endb) continue;
        if (inside && a < x0) x0 = a;
        if (b > x1 && d[row + b * 4] > 6) x1 = b;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    return [x0, y0, x1, y1];
  }
  function contentRect(model, names, margin, progress) {
    return boxRect(model, contentBox(model, names.flatMap((name) => frameIdx(model, name).map((f) => [name, f])), progress), margin);
  }
  // o recorte a partir da caixa, com a folga (margin)
  function boxRect(model, [x0, y0, x1, y1], margin) {
    const c = model.canvas, s = boxScale(c);
    if (x0 === Infinity) return { x: 0, y: 0, w: c.w, h: c.h };
    const m = margin || 0;
    const rx = Math.max(0, Math.floor(x0 / s) - m), ry = Math.max(0, Math.floor(y0 / s) - m);
    const rx2 = Math.min(c.w, Math.ceil((x1 + 1) / s) + m), ry2 = Math.min(c.h, Math.ceil((y1 + 1) / s) + m);
    return { x: rx, y: ry, w: rx2 - rx, h: ry2 - ry };
  }

  // Os quadros da folha já pintados pelas threads da linha de comando (cli/sheet-worker.js): modelo → chave → os pontos.
  // Quem não está aqui é pintado na hora.
  const READY = new WeakMap();
  const readyKey = (name, f, scale, r, transparent) => `${name}@${f}@${scale}@${r.x},${r.y},${r.w},${r.h}@${!!transparent}`;
  const readyOf = (model, name, f, scale, r, transparent) => { const m = READY.get(model); return (m && m.get(readyKey(name, f, scale, r, transparent))) || null; };
  // times: quanto tempo levou cada parte da exportação (--profile): Map nome → ms
  const timed = (times, name, fn) => { if (!times) return fn(); const t = performance.now(), r = fn(); times.set(name, (times.get(name) || 0) + performance.now() - t); return r; };

  const fullRect = (model) => ({ x: 0, y: 0, w: model.canvas.w, h: model.canvas.h });
  // o PNG/JPG de um canvas: o da página, o OffscreenCanvas (no worker da exportação) ou o da linha de comando
  const toBlob = (canvas, type, q) => (canvas.convertToBlob ? canvas.convertToBlob(q === undefined ? { type } : { type, quality: q })
    : canvas.toBlob ? new Promise((res) => canvas.toBlob(res, type, q))
      : Promise.resolve(new Blob([canvas.toBuffer(type)], { type })));
  const solidBg = (model) => { const bg = model.canvas.bg; return typeof bg === 'string' ? bg : bg && bg.stops ? bg.stops[0].c : '#ffffff'; };

  // As funções *Canvas / *Bytes / *Text não dependem do navegador: a linha de comando usa as mesmas.
  // a pose do quadro, com a expressão o.expr (uma expr do arquivo) por cima, como no filme
  const posed = (model, animName, frame, o) => { const p = S.makePose(model, animName, frame); return o && o.expr ? S.exprPose(model, p, { from: o.expr, to: o.expr, u: 1 }) : p; };
  // --maps: os mapas exatos dos sólidos (js/normal.js) da mesma imagem; o.maps: { want, range }. Devolve { nome: canvas }
  function mapCanvases(model, animName, frame, o) {
    const rect = o.rect || (o.trim ? contentRect(model, [animName || null], o.margin) : fullRect(model));
    return W.normal.solidMaps(model, posed(model, animName, frame, o), { scale: o.scale, rect, part: o.part, want: o.maps.want, range: o.maps.range, strength: model.godot ? model.godot.normal : 1 });
  }
  function imageCanvas(model, animName, frame, o) {
    const rect = o.rect || (o.trim ? contentRect(model, [animName || null], o.margin) : fullRect(model));
    return S.renderImage(model, posed(model, animName, frame, o), { scale: o.scale, rect, transparent: o.format !== 'jpg' && o.transparent, guides: o.guides, joints: o.joints, refs: o.refs, part: o.part, filter: o.filter, profile: o.profile });
  }

  // A diferença entre duas imagens do mesmo tamanho (os pontos RGBA de a e de b, w × h): os pontos que mudaram mais que
  // tol, em qualquer canal, em vermelho, e o resto clarinho, com o cinza de a. Devolve { changed, worst, box, canvas }:
  // quantos pontos mudaram, a maior diferença (de 0 a 255, em todos os pontos) e a caixa dos que mudaram, em pixels
  // ({ x0, y0, x1, y1 }, ou null). A linha de comando (--diff) e os testes (test/regress.js) usam.
  function diffImages(a, b, w, h, tol) {
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
    let changed = 0, worst = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let i = 0; i < a.length; i += 4) {
      let m = 0;
      for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(a[i + k] - b[i + k]));
      if (m > tol) {
        changed++;
        d[i] = 255; d[i + 1] = 0; d[i + 2] = 0;
        const p = i / 4, x = p % w, y = (p - x) / w;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      } else {
        const g = (a[i] + a[i + 1] + a[i + 2]) / 3;
        d[i] = d[i + 1] = d[i + 2] = 255 - (255 - g) * 0.25;
      }
      d[i + 3] = 255;
      if (m > worst) worst = m;
    }
    ctx.putImageData(img, 0, 0);
    return { changed, worst, box: changed ? { x0, y0, x1, y1 } : null, canvas: out };
  }

  // A régua (linha de comando --grid): a imagem img, feita do retângulo rect do arquivo, com uma linha fina a cada step
  // unidades do arquivo e uma mais forte a cada 5, e os números do arquivo numa faixa em cima e noutra à esquerda,
  // fora do desenho. A cor das linhas contrasta com a imagem: clara num desenho escuro e escura num claro (o
  // transparente conta como branco, como os visualizadores mostram). Se as linhas ficariam a menos de 4 pixels uma da
  // outra, o passo cresce (2, 5, 10 vezes…). Devolve { canvas, step } (o passo usado).
  function gridCanvas(img, rect, step) {
    const k = img.width / rect.w, mult = [1, 2, 5];
    const nice = (base, min) => { for (let p = 1; ; p *= 10) for (const m of mult) if (base * m * p * k >= min) return base * m * p; };
    const st = nice(step, 4);
    // a cor das linhas: pela média do brilho da imagem (uns 40 mil pontos, no máximo)
    const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data;
    let sum = 0, n = 0;
    const every = Math.max(1, Math.floor((img.width * img.height) / 40000)) * 4;
    for (let i = 0; i < d.length; i += every) { const a = d[i + 3] / 255; sum += (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * a + 255 * (1 - a); n++; }
    const ink = n && sum / n < 140 ? '255,255,255' : '0,0,0';
    // os números: a cada 1, 2, 5, 10… linhas, para caberem lado a lado
    const font = '11px ui-monospace, Menlo, Consolas, monospace';
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = font;
    const fmt = (v) => String(Math.round(v * 1000) / 1000);
    const xs = [], ys = [];
    for (let v = Math.ceil(rect.x / st) * st; v <= rect.x + rect.w + 1e-9; v += st) xs.push(v);
    for (let v = Math.ceil(rect.y / st) * st; v <= rect.y + rect.h + 1e-9; v += st) ys.push(v);
    const widest = Math.max(...[...xs, ...ys].map((v) => Math.ceil(probe.measureText(fmt(v)).width)), 8);
    const every5 = (v) => Math.abs(v / st / 5 - Math.round(v / st / 5)) < 1e-6;
    const label = nice(st, widest + 10);
    const labeled = (v) => Math.abs(v / label - Math.round(v / label)) < 1e-6;
    const top = 18, left = widest + 10;
    const out = document.createElement('canvas');
    out.width = left + img.width;
    out.height = top + img.height;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#eceef2';
    ctx.fillRect(0, 0, out.width, top);
    ctx.fillRect(0, 0, left, out.height);
    ctx.drawImage(img, left, top);
    const px = (v) => Math.round((v - rect.x) * k), py = (v) => Math.round((v - rect.y) * k);
    ctx.lineWidth = 1;
    for (const v of xs) {
      const x = left + Math.min(img.width - 1, px(v)) + 0.5;
      ctx.strokeStyle = `rgba(${ink},${every5(v) ? 0.55 : 0.22})`;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, out.height); ctx.stroke();
      ctx.strokeStyle = '#30343c';
      ctx.beginPath(); ctx.moveTo(x, labeled(v) ? top - 6 : top - 3); ctx.lineTo(x, top); ctx.stroke();
    }
    for (const v of ys) {
      const y = top + Math.min(img.height - 1, py(v)) + 0.5;
      ctx.strokeStyle = `rgba(${ink},${every5(v) ? 0.55 : 0.22})`;
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(out.width, y); ctx.stroke();
      ctx.strokeStyle = '#30343c';
      ctx.beginPath(); ctx.moveTo(labeled(v) ? left - 6 : left - 3, y); ctx.lineTo(left, y); ctx.stroke();
    }
    ctx.font = font;
    ctx.fillStyle = '#30343c';
    ctx.textBaseline = 'alphabetic';
    // um número que encostaria no anterior (perto da borda, onde ele é empurrado para dentro) fica de fora
    let after = -Infinity;
    for (const v of xs) {
      if (!labeled(v)) continue;
      const t = fmt(v), w = probe.measureText(t).width;
      const x = Math.max(left, Math.min(out.width - w, left + px(v) - w / 2));
      if (x < after + 4) continue;
      ctx.fillText(t, x, top - 7);
      after = x + w;
    }
    ctx.textBaseline = 'middle';
    after = -Infinity;
    for (const v of ys) {
      if (!labeled(v)) continue;
      const t = fmt(v), w = probe.measureText(t).width;
      const y = Math.max(top + 6, Math.min(out.height - 6, top + py(v)));
      if (y < after + 12) continue;
      ctx.fillText(t, left - 8 - w, y);
      after = y;
    }
    return { canvas: out, step: st };
  }

  // A trajetória (linha de comando --trajectory): o caminho dos pés (anim feet=) ou dos pontos em todos os quadros da
  // animação, numerado, por cima do personagem clarinho no quadro. A imagem mostra só a região dos caminhos,
  // ampliada (até uns 1200 px); a escala (o.scale) vale para os números, como na exportação. names = só esses pontos.
  function trajectoryCanvas(model, animName, frame, o, names) {
    const anim = model.animMap.get(animName);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of S.trajectories(model, anim, names)) for (const [x, y] of p.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    let rect = fullRect(model);
    if (x0 <= x1) {
      const pad = Math.max(20, 0.15 * Math.max(x1 - x0, y1 - y0));
      rect = { x: x0 - pad, y: y0 - pad * 1.6, w: x1 - x0 + 2 * pad, h: y1 - y0 + pad * 2.6 };
    }
    const z = Math.max(0.25, Math.min(8, 1200 / rect.w, 800 / rect.h)), band = 24, font = '13px ui-monospace, Menlo, Consolas, monospace';
    const img = S.renderImage(model, S.makePose(model, animName, frame), { scale: z, rect, transparent: true, guides: o.guides, joints: o.joints, screen: false });
    // em cima: a animação e quanto o personagem anda
    const g = S.gait(model, anim), title = `${animName}${g ? ': ' + S.gaitText(g, o.scale).head : ''}`;
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = font;
    const out = document.createElement('canvas');
    out.width = Math.max(img.width, Math.ceil(probe.measureText(title).width) + 16);
    out.height = img.height + band;
    const ctx = out.getContext('2d');
    if (!o.transparent) { ctx.fillStyle = solidBg(model); ctx.fillRect(0, 0, out.width, out.height); }
    ctx.globalAlpha = 0.35;
    ctx.drawImage(img, 0, band);
    ctx.globalAlpha = 1;
    ctx.setTransform(z, 0, 0, z, -rect.x * z, band - rect.y * z);
    S.drawTrajectory(ctx, model, anim, z, { names, frame });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#222222';
    ctx.fillText(title, 8, band / 2);
    return out;
  }

  // Folha de conferência (linha de comando --contact): os quadros em grade, cada um com o número no canto, e uma linha
  // por animação (no filme, por plano) com o nome no começo; uma animação longa quebra em mais linhas (o.cols). Embaixo
  // de cada quadro, as marcas: uma bolinha por pé do feet= (cheia no chão, vazia no ar, vermelha quando escorrega), o
  // nome dos eventos (em laranja, com um canto laranja no quadro) e, no filme, o tempo. O fundo é sempre claro: a folha
  // serve para conferir, não vai para o jogo.
  const CONTACT = { bg: '#f4f3ef', ink: '#222222', soft: '#6b6b6b', line: '#d3d0c8', event: '#ea580c', slip: '#dc2626', feet: ['#0d9488', '#2563eb', '#9333ea', '#65a30d', '#db2777', '#0891b2'] };
  const CONTACT_MAX = 16384;
  // rows: [{ title, info, cells: [{ img, num, feet: [{ c, on, slip }], events: [nomes], time }] }]; o.feet = os nomes
  // dos pés, na ordem das cores (para a legenda em cima)
  function contactGrid(rows, o) {
    const font = '11px ui-monospace, Menlo, Consolas, monospace', bold = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
    const probe = document.createElement('canvas').getContext('2d');
    const textW = (t, f) => { probe.font = f; return Math.ceil(probe.measureText(t).width); };
    const fit = (t, w) => { if (textW(t, font) <= w) return t; while (t.length > 1 && textW(t + '…', font) > w) t = t.slice(0, -1); return t + '…'; };
    const M = 14, gap = 8, sep = 16;
    const cw = Math.max(...rows.flatMap((r) => r.cells.map((c) => c.img.width)));
    const ch = Math.max(...rows.flatMap((r) => r.cells.map((c) => c.img.height)));
    const cols = Math.max(1, Math.min(o.cols, Math.max(...rows.map((r) => r.cells.length))));
    const labelW = Math.max(...rows.map((r) => Math.max(textW(r.title, bold), r.info ? textW(r.info, font) : 0))) + 18;
    // a legenda: a cor de cada pé e o que as marcas querem dizer
    const legend = [];
    (o.feet || []).forEach((name, i) => legend.push({ dot: CONTACT.feet[i % CONTACT.feet.length], text: name }));
    if (legend.length) legend.push({ text: 'cheia = no chão, vazia = no ar' }, { dot: CONTACT.slip, text: 'escorrega' });
    if (rows.some((r) => r.cells.some((c) => c.events && c.events.length))) legend.push({ flag: true, text: 'evento' });
    const legendW = legend.reduce((w, it) => w + (it.dot || it.flag ? 14 : 0) + textW(it.text, font) + 16, 0);
    // a altura de cada animação: as linhas da grade (o quadro e a faixa das marcas embaixo), e no mínimo o nome
    let y = M + (legend.length ? 26 : 0);
    const lay = rows.map((r) => {
      const feetH = r.cells.some((c) => c.feet && c.feet.length) ? 14 : 0;
      const textH = r.cells.some((c) => (c.events && c.events.length) || c.time) ? 15 : 0;
      const lineH = ch + 4 + feetH + textH, lines = Math.ceil(r.cells.length / cols);
      const L = { r, top: y, lineH, feetH };
      y += Math.max(lines * lineH + (lines - 1) * gap, r.info ? 34 : 18) + sep;
      return L;
    });
    const width = Math.max(M * 2 + labelW + cols * (cw + gap) - gap, M * 2 + legendW), height = y - sep + M;
    if (width > CONTACT_MAX || height > CONTACT_MAX) {
      const e = new Error(`a folha de conferência ficaria grande demais (${width}×${height}; o limite é ${CONTACT_MAX})`);
      e.big = true;
      throw e;
    }
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    ctx.fillStyle = CONTACT.bg;
    ctx.fillRect(0, 0, width, height);
    ctx.textBaseline = 'middle';
    const dot = (x, cy, c, fill) => {
      ctx.beginPath();
      ctx.arc(x, cy, fill ? 4.5 : 3.8, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = c; ctx.fill(); } else { ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke(); }
    };
    const flag = (x, fy, size) => { ctx.fillStyle = CONTACT.event; ctx.beginPath(); ctx.moveTo(x, fy); ctx.lineTo(x + size, fy); ctx.lineTo(x + size, fy + size); ctx.closePath(); ctx.fill(); };
    if (legend.length) {
      let x = M;
      const ly = M + 8;
      ctx.font = font;
      for (const it of legend) {
        if (it.dot) { dot(x + 5, ly, it.dot, true); x += 14; }
        if (it.flag) { flag(x, ly - 5, 10); x += 14; }
        ctx.fillStyle = CONTACT.soft;
        ctx.fillText(it.text, x, ly);
        x += textW(it.text, font) + 16;
      }
    }
    lay.forEach((L, k) => {
      const { r, top, lineH, feetH } = L;
      if (k) {
        ctx.strokeStyle = CONTACT.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(M, Math.round(top - sep / 2) + 0.5);
        ctx.lineTo(width - M, Math.round(top - sep / 2) + 0.5);
        ctx.stroke();
      }
      ctx.fillStyle = CONTACT.ink;
      ctx.font = bold;
      ctx.fillText(r.title, M, top + 9);
      if (r.info) { ctx.fillStyle = CONTACT.soft; ctx.font = font; ctx.fillText(r.info, M, top + 26); }
      r.cells.forEach((c, i) => {
        const x = M + labelW + (i % cols) * (cw + gap), cy = top + Math.floor(i / cols) * (lineH + gap);
        const w = c.img.width, h = c.img.height;
        ctx.drawImage(c.img, x, cy);
        const slip = c.feet && c.feet.some((f) => f.slip), ev = c.events && c.events.length;
        ctx.strokeStyle = slip ? CONTACT.slip : CONTACT.line;
        ctx.lineWidth = slip ? 2 : 1;
        if (slip) ctx.strokeRect(x - 1, cy - 1, w + 2, h + 2);
        else ctx.strokeRect(x - 0.5, cy - 0.5, w + 1, h + 1);
        // o número do quadro no canto
        ctx.font = font;
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(x, cy, textW(c.num, font) + 6, 15);
        ctx.fillStyle = CONTACT.ink;
        ctx.fillText(c.num, x + 3, cy + 8);
        if (ev) flag(x + w - 12, cy, 12);
        // embaixo: os pés, depois o tempo (filme) e os eventos
        let my = cy + h + 4;
        if (feetH) { (c.feet || []).forEach((f, j) => dot(x + 6 + j * 13, my + 6, f.slip ? CONTACT.slip : f.c, f.on || f.slip)); my += feetH; }
        let tx = x;
        if (c.time) { ctx.fillStyle = CONTACT.soft; const t = fit(c.time, w); ctx.fillText(t, tx, my + 6); tx += textW(t, font) + 6; }
        if (ev && tx < x + w - 8) { ctx.fillStyle = CONTACT.event; ctx.fillText(fit(c.events.join(', '), x + w - tx), tx, my + 6); }
      });
    });
    return out;
  }

  // A folha de conferência de um desenho: names = as animações, uma por linha. Todas com o mesmo recorte (para
  // comparar as posições), ampliadas até uns 160 px no lado maior; o.scale (-s) escolhe a escala. o.cols: padrão 12.
  // o.variants ([{ name, model }], a linha de comando com --variant all): cada animação ganha uma linha por variante,
  // uma embaixo da outra, no mesmo recorte e na mesma escala (o título diz a variante)
  function contactCanvas(model, names, o) {
    const vs = o.variants || [{ name: null, model }];
    let rect0 = null;
    for (const v of vs) {
      const r = contentRect(v.model, names, o.margin);
      if (!rect0) { rect0 = r; continue; }
      const x1 = Math.max(rect0.x + rect0.w, r.x + r.w), y1 = Math.max(rect0.y + rect0.h, r.y + r.h);
      rect0 = { x: Math.min(rect0.x, r.x), y: Math.min(rect0.y, r.y) };
      rect0.w = x1 - rect0.x; rect0.h = y1 - rect0.y;
    }
    const rect = W.art ? W.art.snapRect(model, rect0) : rect0;
    const z = o.scale || Math.max(0.1, Math.min(4, 160 / Math.max(rect.w, rect.h)));
    const feet = [];
    for (const name of names) { const g = S.gait(model, model.animMap.get(name)); if (g) for (const ft of g.feet) if (!feet.includes(ft.name)) feet.push(ft.name); }
    const rows = names.flatMap((name) => vs.map(({ name: vn, model }) => {
      const a = model.animMap.get(name), g = S.gait(model, a), slips = S.slipFrames(model, a);
      const cells = [];
      for (let f = 0; f < a.frames; f++) {
        // sem os efeitos de tela (oldfilm, vhs…), como na sprite sheet: a folha mostra o desenho
        const img = S.renderImage(model, S.makePose(model, name, f), { scale: z, rect, transparent: false, guides: o.guides, joints: o.joints, screen: false });
        cells.push({
          img, num: String(f), events: a.events.filter((e) => e.frame === f).map((e) => e.name),
          feet: g ? g.feet.map((ft) => ({ c: CONTACT.feet[feet.indexOf(ft.name) % CONTACT.feet.length], on: ft.on[f], slip: slips.get(ft.name).has(f) })) : [],
        });
      }
      return { title: vn ? `${name} · ${vn}` : name, info: `${a.frames} quadros, ${a.fps} fps${a.loop ? '' : ', once'}`, cells };
    }));
    return contactGrid(rows, { cols: o.cols || 12, feet });
  }

  // A folha de conferência de uma peça de interface (godot ui=, linha de comando --contact): uma linha por estado (a
  // pose parada e as variantes hover, pressed…), cada um em três tamanhos, esticado como o Godot estica (o 9-slice), com
  // as linhas do slice= tracejadas e, com fontc=, uma palavra na cor do texto daquele estado. As texturas saem como na
  // exportação (o.scale, e na pixel art small, 1 pixel por bloco); a folha amplia tudo junto para dar para ver.
  function uiContactCanvas(states, o) {
    const G = W.godot, m0 = states[0].model, g = m0.godot;
    const font = '11px ui-monospace, Menlo, Consolas, monospace', bold = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
    const probe = document.createElement('canvas').getContext('2d');
    const textW = (t, f) => { probe.font = f; return Math.ceil(probe.measureText(t).width); };
    const r = G.uiFiles(states, { base: 'x', scale: o.scale || 1 }), meta = r.meta, s = meta.scale;
    const tex = r.files.filter((f) => f.canvas);
    const q = (g.slice || [0, 0, 0, 0]).map((v) => v * s), pad = g.pad ? g.pad.map((v) => v * s) : q;
    const w = meta.w, h = meta.h, sep = g.ui === 'separator', tall = h > w;
    const sizes = sep ? (tall ? [[w, h], [w, 2 * h], [w, 3 * h]] : [[w, h], [2 * w, h], [3 * w, h]]) : [[w, h], [2 * w, h], [2 * w, 2 * h]];
    // a ampliação da folha: a maior célula com uns 320 px; na pixel art, um número inteiro
    const pixel = !!(m0.art && m0.art.style === 'pixel');
    let z = Math.max(0.25, Math.min(8, 320 / Math.max(...sizes.map(([a, b]) => Math.max(a, b)))));
    if (pixel) z = Math.max(1, Math.floor(z));
    const M = 14, gap = 16, LAB = 16, head = 44;
    const labelW = Math.max(...states.map((x, i) => Math.max(textW(x.state, bold), textW(i ? `variante ${x.state}` : 'a pose parada', font), meta.fonts[x.state] ? textW(`fontc ${meta.fonts[x.state]}`, font) : 0))) + 18;
    const cellsW = sizes.reduce((a, [sw]) => a + Math.round(sw * z) + gap, -gap), rowH = Math.max(...sizes.map(([, sh]) => Math.round(sh * z))) + LAB;
    const title = `ui=${g.ui}${g.slice ? ` · slice=${g.slice.join(',')}` : ' · sem slice= (estica tudo)'}${g.stretch !== 'stretch' ? ` · stretch=${g.stretch}` : ''} · ${w}×${h} px${s !== 1 ? ` (escala ${Math.round(s * 1000) / 1000})` : ''}`;
    const legend = '- - as linhas do slice=: os cantos não esticam, as bordas esticam num sentido e o meio nos dois';
    const width = Math.max(M * 2 + labelW + cellsW, M * 2 + textW(title, bold), M * 2 + textW(legend, font));
    const height = M + head + states.length * (rowH + gap) - gap + M;
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    ctx.fillStyle = CONTACT.bg;
    ctx.fillRect(0, 0, width, height);
    ctx.textBaseline = 'middle';
    ctx.font = bold;
    ctx.fillStyle = CONTACT.ink;
    ctx.fillText(title, M, M + 8);
    ctx.font = font;
    ctx.fillStyle = CONTACT.soft;
    ctx.fillText(legend, M, M + 26);
    const bg = typeof m0.canvas.bg === 'string' ? m0.canvas.bg : null;
    // a textura esticada no tamanho do Godot, e depois ampliada para a folha
    const cell = document.createElement('canvas'), cx = cell.getContext('2d');
    states.forEach((x, i) => {
      const y = M + head + i * (rowH + gap);
      ctx.font = bold;
      ctx.fillStyle = CONTACT.ink;
      ctx.fillText(x.state, M, y + 8);
      ctx.font = font;
      ctx.fillStyle = CONTACT.soft;
      ctx.fillText(i ? `variante ${x.state}` : 'a pose parada', M, y + 24);
      if (meta.fonts[x.state]) ctx.fillText(`fontc ${meta.fonts[x.state]}`, M, y + 38);
      let cx0 = M + labelW;
      for (const [sw, sh] of sizes) {
        const dw = Math.round(sw * z), dh = Math.round(sh * z);
        // o fundo: a cor do canvas, ou o xadrez (transparente)
        if (bg && bg !== 'none' && bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(cx0, y, dw, dh); }
        else {
          const k = 8;
          for (let yy = 0; yy < dh; yy += k) for (let xx = 0; xx < dw; xx += k) { ctx.fillStyle = ((xx + yy) / k) % 2 ? '#6b6f78' : '#7d818a'; ctx.fillRect(cx0 + xx, y + yy, Math.min(k, dw - xx), Math.min(k, dh - yy)); }
        }
        cell.width = sw;
        cell.height = sh;
        cx.clearRect(0, 0, sw, sh);
        cx.imageSmoothingEnabled = !pixel;
        G.drawNine(cx, tex[i].canvas, q, 0, 0, sw, sh, g.stretch);
        ctx.imageSmoothingEnabled = !pixel;
        ctx.drawImage(cell, 0, 0, sw, sh, cx0, y, dw, dh);
        ctx.imageSmoothingEnabled = true;
        // a palavra na cor do texto, no meio do conteúdo
        if (meta.fonts[x.state]) {
          const ch = (sh - pad[1] - pad[3]) * z, fs = Math.max(9, Math.min(16 * z, ch * 0.7));
          ctx.font = `bold ${Math.round(fs)}px sans-serif`;
          ctx.fillStyle = meta.fonts[x.state];
          ctx.textAlign = 'center';
          ctx.fillText('Texto', cx0 + (pad[0] + (sw - pad[0] - pad[2]) / 2) * z, y + (pad[1] + (sh - pad[1] - pad[3]) / 2) * z);
          ctx.textAlign = 'left';
        }
        // as linhas do slice=
        ctx.save();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        for (const lx of [q[0], sw - q[2]]) if (lx > 0 && lx < sw) { const px = Math.round(cx0 + lx * z) + 0.5; ctx.moveTo(px, y); ctx.lineTo(px, y + dh); }
        for (const ly of [q[1], sh - q[3]]) if (ly > 0 && ly < sh) { const py = Math.round(y + ly * z) + 0.5; ctx.moveTo(cx0, py); ctx.lineTo(cx0 + dw, py); }
        ctx.stroke();
        ctx.restore();
        ctx.font = font;
        ctx.fillStyle = CONTACT.soft;
        ctx.fillText(`${sw}×${sh}`, cx0, y + dh + 9);
        cx0 += dw + gap;
      }
    });
    return out;
  }

  // A folha de comparar vistas (linha de comando --compare): as vistas paradas lado a lado, na mesma escala, com uma
  // linha tracejada na altura de cada junta da vista principal. Em cada vista, a bolinha da junta: cheia, a desenhada
  // (side=x,y, back=x,y); vazia, onde ela cairia pelas peças (V.compare); com o quanto ela sai da linha, verde até 4
  // px, amarelo até 8, vermelho acima. Mais duas linhas, o alto e o chão das peças da principal, e em cada vista um
  // traço no alto e no chão dela. Com duas vistas, um terceiro painel com a segunda sobre a primeira (as costas
  // espelhadas). views: os nomes das vistas, a principal primeiro. o.scale (-s): a escala; sem ela, uns 420 px de altura.
  const CMP = { ok: '#16a34a', mid: '#d97706', bad: '#dc2626', line: '#9a968c', ref: '#4b5563' };
  // a cor pelo número que aparece (arredondado a meio pixel)
  const cmpColor = (d) => { const a = Math.round(Math.abs(d) * 2) / 2; return a <= 4 ? CMP.ok : a <= 8 ? CMP.mid : CMP.bad; };
  // o quanto a junta sai: em y; de costas, o maior de y e x
  const cmpOff = (r) => Math.max(Math.abs(r.dy), Math.abs(r.dx));
  const cmpNum = (d) => { const r = Math.round(d * 2) / 2; return (r > 0 ? '+' : r < 0 ? '−' : '') + String(Math.abs(r)).replace('.', ','); };
  // Várias folhas, uma embaixo da outra, cada uma com um título em cima (a linha de comando --compare --variant all:
  // uma folha de comparar vistas por variante). list: [{ title, canvas }]
  function stackCanvas(list) {
    const font = 'bold 13px ui-monospace, Menlo, Consolas, monospace', band = 26, M = 10;
    const width = Math.max(...list.map((x) => x.canvas.width)) + 2 * M, height = list.reduce((h, x) => h + band + x.canvas.height + M, M);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    ctx.fillStyle = CONTACT.bg;
    ctx.fillRect(0, 0, width, height);
    let y = M;
    list.forEach((x, i) => {
      if (i) { ctx.strokeStyle = CONTACT.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M, y - M / 2 + 0.5); ctx.lineTo(width - M, y - M / 2 + 0.5); ctx.stroke(); }
      ctx.fillStyle = CONTACT.ink;
      ctx.font = font;
      ctx.textBaseline = 'middle';
      ctx.fillText(x.title, M, y + band / 2);
      ctx.drawImage(x.canvas, M, y + band);
      y += band + x.canvas.height + M;
    });
    return out;
  }

  // o.frame = { anim, f }: as vistas de um quadro de animação (a animação base, aim: aim_down, aim_right, aim_up), e
  // não paradas (docs/planos/acertar-uma-pose.md, item 1): o recorte das peças à mostra, as linhas nas juntas da
  // principal naquele quadro, e o quanto cada junta das outras vistas sai delas
  function compareCanvas(model, views, o) {
    const V = model.views, main = V.main, others = views.filter((v) => v !== main);
    const font = '12px ui-monospace, Menlo, Consolas, monospace', bold = 'bold 13px ui-monospace, Menlo, Consolas, monospace', small = '11px ui-monospace, Menlo, Consolas, monospace';
    const fr = o.frame || null, M = W.geom.M;
    const poses = new Map(views.map((v) => [v, fr ? S.makePose(model, `${fr.anim}_${v}`, Math.min(fr.f, model.animMap.get(`${fr.anim}_${v}`).frames - 1)) : V.restPose(v)]));
    const jointsOf = (pose) => { const out = new Map(); for (const b of model.bones.values()) { const wm = pose.bones.get(b.name); if (wm) out.set(b.name, M.apply(S.viewShift(pose, b.name, wm), b.pivot[0], b.pivot[1])); } return out; };
    // o recorte: as peças de todas as vistas escolhidas, com uma margem (num quadro, as peças à mostra nele)
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    if (fr) for (const v of views) S.eachShown(model, poses.get(v), {}, (el, g) => { const bx = S.segsBox(g.segs); x0 = Math.min(x0, bx.x); y0 = Math.min(y0, bx.y); x1 = Math.max(x1, bx.x + bx.w); y1 = Math.max(y1, bx.y + bx.h); });
    else for (const v of views) for (const b of model.bones.values()) { const bx = V.boxOf(v, b.name); if (bx) { x0 = Math.min(x0, bx[0]); y0 = Math.min(y0, bx[1]); x1 = Math.max(x1, bx[2]); y1 = Math.max(y1, bx[3]); } }
    const c = model.canvas, mg = 12;
    const rect = x0 === Infinity ? fullRect(model) : { x: Math.max(0, Math.floor(x0 - mg)), y: Math.max(0, Math.floor(y0 - mg)), w: 0, h: 0 };
    if (x0 !== Infinity) { rect.w = Math.min(c.w, Math.ceil(x1 + mg)) - rect.x; rect.h = Math.min(c.h, Math.ceil(y1 + mg)) - rect.y; }
    const z = o.scale || Math.max(0.1, Math.min(6, 420 / rect.h));
    const PW = Math.round(rect.w * z), PH = Math.round(rect.h * z);
    // num quadro: cada junta da vista contra a mesma junta da principal, naquele quadro (de costas, o x espelhado)
    const J = fr ? new Map(views.map((v) => [v, jointsOf(poses.get(v))])) : null;
    const frameCmp = (v) => {
      const out = [], jm = J.get(main), jv = J.get(v);
      for (const b of model.bones.values()) {
        const ref = jm.get(b.name), at = jv.get(b.name);
        if (!ref || !at || !V.boxOf(v, b.name)) continue;
        out.push({ bone: b.name, ref, at, drawn: true, est: null, dy: at[1] - ref[1], dx: v === 'up' ? at[0] - (2 * V.rootX - ref[0]) : 0 });
      }
      return out;
    };
    const cmp = new Map(others.map((v) => [v, fr ? frameCmp(v) : V.compare(v)]));
    const panels = views.map((v) => ({ v, title: fr ? `${fr.anim}_${v}${v === main ? ' (a principal)' : ''}` : v === main ? `${v} (a principal)` : v, img: S.renderImage(model, poses.get(v), { scale: z, rect, transparent: false, screen: false, joints: !!o.joints }) }));
    if (views.length === 2 && others.length === 1) panels.push({ v: null, title: `${others[0]} sobre ${main}${others[0] === 'up' ? ' (espelhada)' : ''}`, over: others[0] });
    // as linhas: a altura de cada junta da principal; juntas a menos de 2 px da tela, uma linha só
    const lines = [];
    for (const b of model.bones.values()) {
      if (!V.boxOf(main, b.name)) continue;
      const jy = fr ? (J.get(main).get(b.name) || b.pivot)[1] : b.pivot[1];
      const y = (jy - rect.y) * z, l = lines.find((q) => Math.abs(q.y - y) < 2);
      if (l) l.names.push(b.name); else lines.push({ y, names: [b.name] });
    }
    // o alto do desenho e o chão: as pontas das peças, que não são juntas mas precisam bater (a cabeça mais curta)
    const ends = (v) => {
      let t = Infinity, bt = -Infinity, l = Infinity, r = -Infinity;
      for (const b of model.bones.values()) { const bx = V.boxOf(v, b.name); if (bx) { t = Math.min(t, bx[1]); bt = Math.max(bt, bx[3]); l = Math.min(l, bx[0]); r = Math.max(r, bx[2]); } }
      return t === Infinity ? null : { t, b: bt, l, r };
    };
    const mE = fr ? null : ends(main), edges = new Map();
    if (mE) {
      for (const [name, y] of [['alto', mE.t], ['chão', mE.b]]) {
        // a menos de 2 px do arquivo de uma junta, na linha dela
        const sy = (y - rect.y) * z, l = lines.find((q) => Math.abs(q.y - sy) < Math.max(2, 2 * z));
        if (l) l.names.push(name); else lines.push({ y: sy, names: [name] });
      }
      for (const v of others) {
        const e = ends(v);
        if (e) edges.set(v, [{ bone: 'alto', drawn: true, dy: e.t - mE.t, dx: 0, y: e.t, l: e.l, r: e.r }, { bone: 'chão', drawn: true, dy: e.b - mE.b, dx: 0, y: e.b, l: e.l, r: e.r }]);
      }
    }
    lines.sort((a, b) => a.y - b.y);
    const probe = document.createElement('canvas').getContext('2d');
    const textW = (t, f) => { probe.font = f; return Math.ceil(probe.measureText(t).width); };
    const LEFT = Math.min(220, Math.max(90, ...lines.map((l) => textW(l.names.join(' · '), small) + 16))), TOP = 76, GAP = 14;
    // embaixo: os números de cada vista, do maior para o menor
    const list = others.map((v) => ({ v, items: [...cmp.get(v).filter((r) => r.drawn || r.est), ...(edges.get(v) || [])].sort((a, b) => cmpOff(b) - cmpOff(a)) }));
    const LEG = fr
      ? [`● a junta de cada osso no quadro ${fr.f} de ${fr.anim}, em cada vista`, 'o número: o quanto sai da linha da principal, em px do arquivo (verde até 4, amarelo até 8, vermelho acima)']
      : ['● a junta desenhada (side=x,y, back=x,y)   ○ sem ela, onde a junta cairia pelas peças (uma pista)   ― o alto e o chão das peças', 'o número: o quanto sai da linha da principal, em px do arquivo (verde até 4, amarelo até 8, vermelho acima)'];
    const W2 = Math.max(LEFT + panels.length * (PW + GAP) + GAP, ...LEG.map((t) => textW(t, small) + 20)), wrapW = W2 - 24;
    const listLines = [];
    for (const { v, items } of list) {
      let row = [{ t: `${v} − ${main}: `, c: CONTACT.ink, f: bold }], w = textW(row[0].t, bold);
      for (const r of items) {
        const t = `${r.bone} ${r.drawn ? '' : '≈'}${cmpNum(r.dy)}${v === 'up' && Math.abs(r.dx) >= 0.5 ? ` (x ${cmpNum(r.dx)})` : ''}   `, tw = textW(t, font);
        if (w + tw > wrapW && row.length > 1) { listLines.push(row); row = [{ t: '   ', c: CONTACT.ink, f: font }]; w = textW('   ', font); }
        row.push({ t, c: cmpColor(cmpOff(r)), f: font });
        w += tw;
      }
      listLines.push(row);
    }
    const H2 = TOP + PH + 20 + listLines.length * 18 + 34;
    const out = document.createElement('canvas');
    out.width = W2;
    out.height = H2;
    const g = out.getContext('2d');
    g.fillStyle = CONTACT.bg;
    g.fillRect(0, 0, W2, H2);
    g.fillStyle = CONTACT.ink;
    g.font = bold;
    g.textBaseline = 'alphabetic';
    g.fillText(fr ? `Comparar vistas, ${fr.anim}, quadro ${fr.f}` : 'Comparar vistas, paradas', 10, 20);
    g.font = small;
    g.fillStyle = CONTACT.soft;
    LEG.forEach((t, i) => g.fillText(t, 10, 38 + i * 16));
    // os painéis
    panels.forEach((p, i) => {
      const px = LEFT + GAP + i * (PW + GAP);
      g.fillStyle = CONTACT.ink;
      g.font = bold;
      g.fillText(p.title, px, TOP - 4);
      if (p.img) g.drawImage(p.img, px, TOP);
      else {
        g.drawImage(panels[0].img, px, TOP);
        const top = panels.find((q) => q.v === p.over).img;
        g.save();
        g.globalAlpha = 0.45;
        if (p.over === 'up') { g.translate(px + ((V.rootX - rect.x) * z) * 2, TOP); g.scale(-1, 1); g.drawImage(top, 0, 0); } else g.drawImage(top, px, TOP);
        g.restore();
      }
      g.strokeStyle = CONTACT.line;
      g.lineWidth = 1;
      g.strokeRect(px - 0.5, TOP - 0.5, PW + 1, PH + 1);
    });
    // as linhas, de ponta a ponta, e os nomes na margem
    g.save();
    g.setLineDash([5, 4]);
    g.strokeStyle = CMP.line;
    g.lineWidth = 1;
    for (const l of lines) { g.beginPath(); g.moveTo(LEFT - 4, TOP + l.y + 0.5); g.lineTo(W2 - GAP, TOP + l.y + 0.5); g.stroke(); }
    g.restore();
    g.font = small;
    g.fillStyle = CONTACT.soft;
    let lastY = -Infinity;
    for (const l of lines) { const ty = Math.max(TOP + l.y + 4, lastY + 12); g.fillText(l.names.join(' · '), 8, ty); lastY = ty; }
    // as bolinhas
    const dot = (x, y, fill, ring, r) => { g.beginPath(); g.arc(x, y, r || 4, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = 1.6; g.strokeStyle = ring; g.stroke(); };
    panels.forEach((p, i) => {
      if (!p.v) return;
      const px = LEFT + GAP + i * (PW + GAP), at = (q) => [px + (q[0] - rect.x) * z, TOP + (q[1] - rect.y) * z];
      if (p.v === main) { for (const b of model.bones.values()) if (V.boxOf(main, b.name)) { const [x, y] = at(fr ? J.get(main).get(b.name) || b.pivot : b.pivot); dot(x, y, CMP.ref, '#ffffff', 3.5); } return; }
      g.font = small;
      // os números ao lado das bolinhas, sem cair um em cima do outro
      const placed = [];
      const free = (x, y, w) => !placed.some((q) => x < q[0] + q[2] && q[0] < x + w && Math.abs(q[1] - y) < 12);
      // o alto e o chão desta vista: um traço da largura das peças, com o número na ponta
      for (const e of edges.get(p.v) || []) {
        const [xl, y] = at([e.l, e.y]), [xr] = at([e.r, e.y]), col = cmpColor(e.dy);
        g.strokeStyle = col;
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(xl, y); g.lineTo(xr, y); g.stroke();
        if (Math.abs(e.dy) < 0.5) continue;
        const t = cmpNum(e.dy), tw = textW(t, small), ty = y + (e.bone === 'alto' ? -3 : 11);
        placed.push([xr + 3, ty, tw]);
        g.fillStyle = CONTACT.bg; g.globalAlpha = 0.8; g.fillRect(xr + 2, ty - 10, tw + 2, 13); g.globalAlpha = 1;
        g.fillStyle = col; g.fillText(t, xr + 3, ty);
      }
      for (const r of cmp.get(p.v)) {
        const q = r.drawn ? r.at : r.est;
        if (!q) continue;
        const [x, y] = at(q), col = cmpColor(cmpOff(r));
        if (Math.abs(r.dy) >= 0.5) { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, TOP + (r.ref[1] - rect.y) * z); g.stroke(); }
        if (r.drawn) dot(x, y, col, '#ffffff'); else dot(x, y, '#ffffff', col);
        if (cmpOff(r) < 0.5) continue;
        const t = `${r.drawn ? '' : '≈'}${cmpNum(r.dy)}`, tw = textW(t, small);
        let ty = y + 4;
        for (const k of [0, 12, -12, 24, -24, 36]) if (free(x + 7, y + 4 + k, tw)) { ty = y + 4 + k; break; }
        placed.push([x + 7, ty, tw]);
        g.fillStyle = CONTACT.bg;
        g.globalAlpha = 0.8;
        g.fillRect(x + 6, ty - 10, tw + 2, 13);
        g.globalAlpha = 1;
        g.fillStyle = col;
        g.fillText(t, x + 7, ty);
      }
    });
    // a lista
    let ly = TOP + PH + 30;
    for (const row of listLines) {
      let lx = 10;
      for (const s of row) { g.font = s.f; g.fillStyle = s.c; g.fillText(s.t, lx, ly); lx += textW(s.t, s.f); }
      ly += 18;
    }
    return out;
  }

  // O tempo embaixo dos quadros do filme, no jeito que o --time aceita: 0s, 0.5s, 12s, 1m05s
  function contactTime(t) {
    const r = Math.round(t * 100) / 100;
    if (r < 60) return `${r}s`;
    const m = Math.floor(r / 60), sec = Math.round((r - m * 60) * 100) / 100;
    return `${m}m${sec < 10 ? '0' : ''}${sec}s`;
  }

  // A folha de conferência de um filme: groups = [{ title, info, frames: [quadros do filme] }], uma linha por plano, com o
  // número do quadro no canto e o tempo embaixo. Cada quadro com uns 240 px no lado maior; o.scale (-s) escolhe a
  // escala. o.fps; o.subs e o.lang: as legendas desenhadas, como no PNG de um quadro. o.cols: padrão 8.
  function filmContactCanvas(model, groups, o) {
    const z = o.scale || Math.max(0.02, 240 / Math.max(model.canvas.w, model.canvas.h));
    const rows = groups.map((g) => ({
      title: g.title, info: g.info,
      cells: g.frames.map((f) => ({ img: W.film.renderFrame(model, f, { scale: z, transparent: false, subs: o.subs, lang: o.lang }), num: String(f), time: contactTime(f / o.fps) })),
    }));
    return contactGrid(rows, { cols: o.cols || 8 });
  }

  function svgText(model, animName, frame, o) {
    const rect = o.rect || (o.trim ? contentRect(model, [animName || null], o.margin) : fullRect(model));
    return W.svg.render(model, posed(model, animName, frame, o), { scale: o.scale, rect, transparent: o.transparent, guides: o.guides });
  }

  async function image(model, animName, frame, o) {
    const jpg = o.format === 'jpg';
    const cv = imageCanvas(model, animName, frame, o);
    return { canvas: cv, blob: await toBlob(cv, jpg ? 'image/jpeg' : 'image/png', jpg ? o.quality : undefined) };
  }

  function delays(n, fps) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(Math.round(((i + 1) * 100) / fps) - Math.round((i * 100) / fps));
    return out;
  }

  // ---------- as animações em GIF, WebP e vídeo ----------
  // A origem é uma animação, a pintura passo a passo (BUILD) ou uma sequência de animações (SEQ, com o texto em o.seq).

  // A sequência (na janela, ou o -a da linha de comando): os nomes na ordem, "idle walk*3 jump"; *3 repete 3 vezes.
  // Devolve [{ name, times }]; um nome que não existe dá erro com os que existem.
  function parseSeq(model, text) {
    const list = [];
    for (const tok of String(text || '').replace(/\s*\*\s*/g, '*').split(/[\s,]+/).filter(Boolean)) {
      const m = /^([^*]+)(?:\*(\d+))?$/.exec(tok);
      if (!m) throw new Error(`"${tok}" na sequência: escreva o nome da animação, ou nome*3 para repetir`);
      const times = m[2] ? parseInt(m[2], 10) : 1;
      if (!model.animMap.has(m[1])) throw new Error(`animação "${m[1]}" não existe${model.anims.length ? ` (tem: ${model.anims.map((a) => a.name).join(', ')})` : ''}`);
      if (times < 1 || times > 99) throw new Error(`"${tok}" na sequência: repita de 1 a 99 vezes`);
      list.push({ name: m[1], times });
    }
    if (!list.length) throw new Error('a sequência está vazia: escreva os nomes das animações na ordem (ex.: idle walk*3 jump)');
    return list;
  }
  // um -a com mais de uma animação (ou com *): é uma sequência
  const isSeq = (s) => /[\s,*]/.test(String(s || '').trim());

  // Os quadros de uma origem, cada um com a animação, o quadro e a posição no trecho dela (j, a fps quadros por
  // segundo; os tempos saem daí, sem erro de arredondamento). hold: quanto o último quadro fica parado (a pintura
  // pronta, 2 s); names: as animações (para o recorte); tag: o nome que vai no arquivo.
  function frameList(model, source, o) {
    if (source === BUILD) {
      const plan = S.buildPlan(model, { speed: o.speed || 1, guides: o.guides });
      const n = Math.ceil(plan.total * 20) + 1;
      return { build: plan, frames: Array.from({ length: n + 1 }, (_, i) => ({ name: null, f: 0, j: i, fps: 20, start: 0 })), hold: 2, names: [null], tag: 'pintura' };
    }
    const list = source === SEQ ? parseSeq(model, o.seq) : [{ name: source, times: 1 }];
    const frames = [];
    let start = 0;
    for (const it of list) {
      const a = it.name ? model.animMap.get(it.name) : null;
      const fps = a ? a.fps : 12;
      const idx = frameIdx(model, it.name);
      for (let k = 0; k < it.times; k++) {
        idx.forEach((f, j) => frames.push({ name: it.name, f, j, fps, start }));
        start += idx.length / fps;
      }
    }
    return { frames, hold: 0, names: [...new Set(list.map((x) => x.name))], tag: source === SEQ ? list.map((x) => x.name).join('-') : source };
  }
  // quanto cada quadro fica na tela, em 1/unit de segundo (GIF: centésimos; WebP: milésimos)
  function spans(list, unit) {
    const out = list.frames.map((x) => Math.round(((x.j + 1) * unit) / x.fps) - Math.round((x.j * unit) / x.fps));
    if (list.hold) out[out.length - 1] = Math.round(list.hold * unit);
    return out;
  }
  const rectFor = (model, list, o) => (o.trim ? contentRect(model, list.names, o.margin, o.progress) : fullRect(model));
  // Desenha o quadro i de uma lista; os que se repetem (walk*3) são desenhados uma vez só.
  function frameRenderer(model, list, o, rect) {
    const cache = new Map();
    const pose = list.build ? S.makePose(model, null, 0) : null;
    let last = null;
    return (i) => {
      const x = list.frames[i];
      if (list.build) {
        if (last && last.i === i) return last.cv;
        const bf = S.buildFilter(list.build, x.j / x.fps);
        const cv = S.renderImage(model, pose, {
          scale: o.scale, rect, transparent: o.transparent, filter: bf.filter,
          after: (ctx, s) => S.drawTrace(ctx, model, pose, list.build, bf.st, s),
        });
        last = { i, cv };
        return cv;
      }
      const key = `${x.name}\n${x.f}`;
      if (!cache.has(key)) cache.set(key, S.renderImage(model, S.makePose(model, x.name, x.f), { scale: o.scale, rect, transparent: o.transparent, guides: o.guides, joints: o.joints, refs: o.refs }));
      return cache.get(key);
    };
  }

  async function gifBytes(model, source, o) {
    const list = frameList(model, source, o);
    const draw = frameRenderer(model, list, o, rectFor(model, list, o));
    const frames = [];
    let preview = null;
    const n = list.frames.length;
    for (let i = 0; i < n; i++) {
      if (o.progress) o.progress('quadros', i + 1, n);
      const cv = draw(i);
      frames.push(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height));
      if (!preview || list.build) preview = cv;
    }
    await new Promise((r) => setTimeout(r, 0));
    const bytes = W.gif.encode(frames, { delay: spans(list, 100), loop: 0, transparent: o.transparent, dither: o.dither });
    return { bytes, width: frames[0].width, height: frames[0].height, frames: frames.length, preview, tag: list.tag };
  }

  // WebP animado: cores de verdade e transparência suave (o GIF tem 256 cores e transparência de 1 bit).
  // o.quality de 0 a 1 (1 = sem perdas). o.sticker: a figurinha do WhatsApp, 512 × 512 com fundo transparente, o
  // desenho centrado com 16 px de folga, e a qualidade baixa até o arquivo caber em 500 KB.
  const STICKER = 512, STICKER_MAX = 500 * 1000;
  async function webpBytes(model, source, o) {
    const list = frameList(model, source, o);
    const n = list.frames.length;
    let draw;
    if (o.sticker) {
      const rect = contentRect(model, list.names, 0, o.progress);
      const inner = frameRenderer(model, list, Object.assign({}, o, { scale: Math.min((STICKER - 32) / rect.w, (STICKER - 32) / rect.h), transparent: true }), rect);
      const boxed = new Map();
      draw = (i) => {
        const cv = inner(i);
        if (!boxed.has(cv)) {
          const out = document.createElement('canvas');
          out.width = out.height = STICKER;
          out.getContext('2d').drawImage(cv, Math.round((STICKER - cv.width) / 2), Math.round((STICKER - cv.height) / 2));
          boxed.set(cv, out);
        }
        return boxed.get(cv);
      };
    } else draw = frameRenderer(model, list, o, rectFor(model, list, o));
    const canvases = [];
    for (let i = 0; i < n; i++) {
      if (o.progress) o.progress('quadros', i + 1, n);
      canvases.push(draw(i));
    }
    const ms = spans(list, 1000);
    const encode = async (q) => {
      const memo = new Map();
      const frames = [];
      for (let i = 0; i < n; i++) {
        const cv = canvases[i];
        if (!memo.has(cv)) memo.set(cv, await W.webp.frameBytes(cv, q));
        frames.push({ bytes: memo.get(cv), width: cv.width, height: cv.height, ms: ms[i] });
      }
      return W.webp.encode(frames, { loop: 0, transparent: o.sticker || o.transparent });
    };
    let q = o.quality === undefined ? 0.92 : o.quality;
    let bytes = await encode(q);
    if (o.sticker) {
      for (const lower of [0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2]) {
        if (bytes.length <= STICKER_MAX) break;
        if (lower < q) { q = lower; bytes = await encode(q); }
      }
    }
    return { bytes, width: canvases[0].width, height: canvases[0].height, frames: n, quality: q, big: !!o.sticker && bytes.length > STICKER_MAX, preview: canvases[list.build ? n - 1 : 0], tag: list.tag };
  }

  // Os quadros de um vídeo: um ritmo fixo (o fps da animação; numa sequência com fps diferentes, um que sirva para
  // todas), com a animação (ou a sequência) repetida inteira até dar o.minLength segundos (a pintura não repete).
  // Os quadros saem num tamanho par (o H.264 pede), com o fundo do desenho; o.transparent só nos vídeos que guardam
  // transparência (o .mov e o .webm da linha de comando). frame(k) devolve o canvas do quadro k (de 0 a count-1).
  function videoFrames(model, source, o) {
    const list = frameList(model, source, o);
    const draw = frameRenderer(model, list, o, rectFor(model, list, o));
    const rates = [...new Set(list.frames.map((x) => x.fps))];
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const lcm = rates.every(Number.isInteger) ? rates.reduce((a, b) => (a * b) / gcd(a, b), 1) : 0;
    const fps = rates.length === 1 ? rates[0] : lcm && lcm <= 60 ? lcm : Math.max(...rates);
    const starts = list.frames.map((x) => x.start + x.j / x.fps);
    const end = list.frames[list.frames.length - 1];
    const cycle = list.hold ? starts[starts.length - 1] + list.hold : end.start + (end.j + 1) / end.fps;
    const cycles = list.build || !(o.minLength > 0) ? 1 : Math.max(1, Math.ceil(o.minLength / cycle - 1e-9));
    const perCycle = Math.max(1, Math.round(cycle * fps));
    // o quadro que aparece no instante k / fps (o último que já começou)
    const index = [];
    for (let k = 0, i = 0; k < perCycle; k++) {
      while (i + 1 < starts.length && starts[i + 1] <= k / fps + 1e-9) i++;
      index.push(i);
    }
    const first = draw(0);
    const width = first.width + (first.width % 2), height = first.height + (first.height % 2);
    let pad = null, padOf = null;
    const frame = (k) => {
      const cv = draw(index[k % perCycle]);
      if (cv.width === width && cv.height === height) return cv;
      if (padOf !== cv) {
        if (!pad) { pad = document.createElement('canvas'); pad.width = width; pad.height = height; }
        const ctx = pad.getContext('2d');
        ctx.clearRect(0, 0, width, height);
        if (!o.transparent) { ctx.fillStyle = solidBg(model); ctx.fillRect(0, 0, width, height); }
        ctx.drawImage(cv, 0, 0);
        padOf = cv;
      }
      return pad;
    };
    return { fps, count: perCycle * cycles, width, height, frame, cycles, seconds: (perCycle * cycles) / fps, tag: list.tag, index };
  }

  async function gif(model, source, o) {
    const r = await gifBytes(model, source, o);
    return Object.assign(r, { blob: new Blob([r.bytes], { type: 'image/gif' }) });
  }

  async function sheet(model, names, o) {
    const r = sheetCanvas(model, names, o);
    return Object.assign(r, { png: await toBlob(r.canvas, 'image/png') });
  }

  // O adesivo de uma variante (--overlay, docs/planos/personagem-com-equipamento.md, etapa 6): a folha da variante e a
  // da base, na mesma grade; o adesivo guarda só os pontos que mudam (o resto, transparente), com a cor e a
  // transparência que, pintadas por cima da base (source-over), dão a variante. Onde a variante é opaca, ou a base é
  // vazia, é o ponto da variante. Onde as duas são meio transparentes (a borda sobre o fundo vazio), a conta acha a
  // transparência a e a cor c com a + b·(1 − a) = v e c·a + base·b·(1 − a) = variante·v. Só não dá quando a variante é
  // mais transparente que a base (ela esconde alguma coisa): aí vale o ponto da variante, e conta em inexact.
  // A conferência (docs/planos/variantes-no-jogo.md, item 2): o adesivo pintado por cima da base, em números, contra a
  // variante. off: os pontos que ficam diferentes dela (mais de 2 de 255 em alguma cor ou na transparência); worst: a
  // maior diferença; extra: a maior transparência que sobra a mais (o que a variante apagou e continua lá).
  // Devolve { canvas, changed, inexact, off, worst, extra }.
  function overlayCanvas(base, vari) {
    const w = base.width, h = base.height;
    const B = base.getContext('2d').getImageData(0, 0, w, h).data, V = vari.getContext('2d').getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d'), img = ctx.createImageData(w, h), O = img.data;
    let changed = 0, inexact = 0, off = 0, worst = 0, extra = 0;
    for (let i = 0; i < V.length; i += 4) {
      if (B[i] === V[i] && B[i + 1] === V[i + 1] && B[i + 2] === V[i + 2] && B[i + 3] === V[i + 3]) continue;
      changed++;
      const b = B[i + 3] / 255, v = V[i + 3] / 255;
      if (V[i + 3] === 255 || B[i + 3] === 0 || v <= b) {
        if (v <= b && V[i + 3] !== 255 && B[i + 3] !== 0) inexact++;
        O[i] = V[i]; O[i + 1] = V[i + 1]; O[i + 2] = V[i + 2]; O[i + 3] = V[i + 3];
      } else {
        const a = (v - b) / (1 - b);
        for (let k = 0; k < 3; k++) O[i + k] = Math.max(0, Math.min(255, Math.round((V[i + k] * v - B[i + k] * b * (1 - a)) / a)));
        O[i + 3] = Math.round(a * 255);
      }
      // a conferência: o adesivo (em 8 bits, como fica no PNG) por cima da base
      const oa = O[i + 3] / 255, ra = oa + b * (1 - oa);
      let e = Math.abs(ra * 255 - V[i + 3]);
      for (let k = 0; k < 3; k++) {
        const c = ra > 0 ? (O[i + k] * oa + B[i + k] * b * (1 - oa)) / ra : 0;
        if (V[i + 3] > 0) e = Math.max(e, Math.abs(c - V[i + k]));
      }
      if (e > 2) off++;
      if (e > worst) worst = e;
      if (ra * 255 - V[i + 3] > extra) extra = ra * 255 - V[i + 3];
    }
    ctx.putImageData(img, 0, 0);
    return { canvas: out, changed, inexact, off, worst: Math.round(worst), extra: Math.round(extra) };
  }

  // Onde ficam alguns ossos numa pose (o --joints a,b e a faixa das vistas do editor; docs/planos/acertar-uma-pose.md e
  // posar-em-3d.md): o lugar de cada um é o meio das peças dele que aparecem na pose (a mão inteira, e não o pulso);
  // sem peça à mostra, a junta (joint: true). Com dois ou mais: a distância entre os dois primeiros, o quanto o segundo
  // está abaixo (dy) e, de frente e de costas, os braços cruzados (cross: 'lado', o primeiro passou para o outro lado do
  // segundo, contra a pose parada, de costas espelhado; 'coluna', os dois um em cima do outro). De lado, a ordem das
  // mãos é a profundidade, e não há conta
  function jointPlaces(model, pose, names) {
    const M = W.geom.M, box = new Map();
    S.eachShown(model, pose, {}, (el, g) => {
      if (!names.includes(el.bone)) return;
      const b = S.segsBox(g.segs), q = box.get(el.bone);
      if (!q) box.set(el.bone, [b.x, b.y, b.x + b.w, b.y + b.h]);
      else box.set(el.bone, [Math.min(q[0], b.x), Math.min(q[1], b.y), Math.max(q[2], b.x + b.w), Math.max(q[3], b.y + b.h)]);
    });
    return names.map((n) => {
      const q = box.get(n);
      if (q) return { n, p: [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], joint: false };
      const b = model.bones.get(n), wm = pose.bones.get(n);
      return { n, p: wm ? M.apply(S.viewShift(pose, n, wm), b.pivot[0], b.pivot[1]) : b.pivot, joint: true };
    });
  }
  function jointInfo(model, pose, names, restSide) {
    const at = jointPlaces(model, pose, names), out = { at, d: null, dy: null, cross: null };
    if (at.length < 2) return out;
    const [A, B] = at, VW = model.views;
    out.d = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
    out.dy = B.p[1] - A.p[1];
    if (restSide === undefined) { const r = jointPlaces(model, S.makePose(model, null, 0), names); restSide = Math.sign(r[1].p[0] - r[0].p[0]); }
    const a = pose.src ? pose.src.anim : pose.anim, view = (a && a.view) || (VW ? VW.main : null);
    const want = view === 'up' ? -restSide : view === 'down' || !VW ? restSide : 0, dx = B.p[0] - A.p[0];
    if (want && Math.abs(dx) > 2 && Math.sign(dx) !== want) out.cross = 'lado';
    else if (want && Math.abs(dx) <= 2 && Math.abs(out.dy) > 4) out.cross = 'coluna';
    return out;
  }

  function sheetCanvas(model, names, o) {
    const list = names.length ? names : [null];
    // art pixel … small: a folha sai com 1 pixel por bloco, e o recorte cai na grade do pixel art
    if (W.art && W.art.small(model)) o = Object.assign({}, o, { scale: W.art.smallScale(model, o.scale) });
    // o.rect: um recorte dado (o adesivo, --overlay: a base e as variantes na mesma grade)
    const rect0 = o.rect || (o.trim ? timed(o.times, 'achar o recorte', () => contentRect(model, list, o.margin, o.progress)) : fullRect(model));
    const rect = W.art ? W.art.snapRect(model, rect0) : rect0;
    const fw = Math.max(1, Math.round(rect.w * o.scale)), fh = Math.max(1, Math.round(rect.h * o.scale));
    const pad = o.padding || 0;
    const cells = [];
    list.forEach((name, row) => frameIdx(model, name).forEach((f, i) => cells.push({ name, f, i, row })));
    let cols, rows;
    if (o.layout === 'rows') {
      cols = Math.max(...list.map((n) => frameIdx(model, n).length));
      rows = list.length;
      cells.forEach((c) => { c.col = c.i; c.r = c.row; });
    } else {
      cols = o.cols > 0 ? o.cols : Math.ceil(Math.sqrt(cells.length));
      rows = Math.ceil(cells.length / cols);
      cells.forEach((c, k) => { c.col = k % cols; c.r = Math.floor(k / cols); });
    }
    for (const c of cells) { c.x = pad + c.col * (fw + pad); c.y = pad + c.r * (fh + pad); }
    const out = document.createElement('canvas');
    out.width = pad + cols * (fw + pad);
    out.height = pad + rows * (fh + pad);
    if (out.width > 16384 || out.height > 16384) throw new Error('a folha ficaria grande demais: diminua a escala');
    const ctx = out.getContext('2d');
    if (!o.transparent) { ctx.fillStyle = solidBg(model); ctx.fillRect(0, 0, out.width, out.height); }
    const json = { frames: {}, animations: {}, meta: {} };
    const tags = [], events = [];
    let flat = 0;
    for (const name of list) {
      const anim = name ? model.animMap.get(name) : null;
      const key = name || 'pose';
      const from = flat;
      json.animations[key] = [];
      for (const f of frameIdx(model, name)) {
        const c = cells[flat];
        if (o.progress) o.progress('quadros', flat + 1, cells.length);
        // a folha é para o jogo: sem os efeitos de tela
        const got = o.guides || o.joints ? null : readyOf(model, name, f, o.scale, rect, o.transparent);
        timed(o.times, 'pintar e montar a folha', () => {
          if (got) ctx.putImageData(got.image, c.x, c.y);
          else ctx.drawImage(S.renderImage(model, S.makePose(model, name, f), { scale: o.scale, rect, transparent: o.transparent, guides: o.guides, joints: o.joints, screen: false }), c.x, c.y);
        });
        const id = `${key}_${String(f).padStart(2, '0')}`;
        const root = model.unity ? model.unity.root : [rect.x + rect.w / 2, rect.y + rect.h];
        const fe = anim ? anim.events.filter((e) => e.frame === f).map((e) => e.name) : [];
        json.frames[id] = {
          frame: { x: c.x, y: c.y, w: fw, h: fh }, rotated: false, trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w: fw, h: fh }, sourceSize: { w: fw, h: fh },
          pivot: { x: round3((root[0] - rect.x) / rect.w), y: round3((root[1] - rect.y) / rect.h) },
          duration: Math.round(1000 / (anim ? anim.fps : 12)),
        };
        if (fe.length) json.frames[id].events = fe;
        if (model.boxes.size) json.frames[id].boxes = frameBoxes(model, S.makePose(model, name, f), rect, o.scale);
        if (model.points.size) json.frames[id].points = framePoints(model, S.makePose(model, name, f), rect, o.scale);
        for (const n of fe) events.push({ animation: key, frame: f, name: n });
        json.animations[key].push(id);
        flat++;
      }
      const tag = { name: key, from, to: flat - 1, direction: 'forward', fps: anim ? anim.fps : 12, loop: anim ? anim.loop : false };
      // anim feet=: quanto o personagem anda por segundo (px da folha) para os pés no chão não escorregarem
      const g = anim && S.gait(model, anim);
      if (g && g.speed !== null) tag.groundSpeed = round3(Math.abs(g.speed) * o.scale);
      tags.push(tag);
    }
    json.meta = {
      app: 'Weasel', version: '1.1', image: o.imageName || 'sprites.png', format: 'RGBA8888',
      size: { w: out.width, h: out.height }, scale: String(o.scale), frameSize: { w: fw, h: fh }, padding: pad,
      frameTags: tags, events, sourceRect: rect,
    };
    if (model.variant) json.meta.variant = model.variant;
    if (model.unity) {
      json.meta.unity = {
        pixelsPerUnit: round3(model.unity.unit * o.scale),
        pivotBottomLeft: { x: round3((model.unity.root[0] - rect.x) / rect.w), y: round3(1 - (model.unity.root[1] - rect.y) / rect.h) },
        collider: model.unity.collider,
      };
    }
    return { canvas: out, json: JSON.stringify(json, null, 2), frames: cells.length, fw, fh, cells, list, rect, scale: o.scale };
  }
  const round3 = (v) => Math.round(v * 1000) / 1000;
  // caixas ligadas no quadro, em pixels do quadro (centro, tamanho e rotação), para outros motores
  function frameBoxes(model, pose, rect, scale) {
    const out = [];
    for (const b of model.boxes.values()) {
      const st = S.boxState(model, pose, b);
      if (!st.on) continue;
      const o = { name: b.name, kind: b.kind, shape: b.shape, x: round3((st.cx - rect.x) * scale), y: round3((st.cy - rect.y) * scale) };
      if (b.shape === 'circle') o.r = round3(b.r * scale); else { o.w = round3(b.w * scale); o.h = round3(b.h * scale); }
      if (st.rot) o.rot = round3(st.rot);
      out.push(o);
    }
    return out;
  }

  // pontos de encaixe no quadro, em pixels do quadro, com a rotação do osso (graus)
  function framePoints(model, pose, rect, scale) {
    return [...model.points.values()].map((p) => {
      const st = S.pointState(model, pose, p);
      const o = { name: p.name, x: round3((st.x - rect.x) * scale), y: round3((st.y - rect.y) * scale) };
      if (st.rot) o.rot = round3(st.rot);
      return o;
    });
  }

  // SpriteFrames do Godot 4 (.tres) apontando para a folha; deixe o .png e o .tres na mesma pasta.
  const godotText = (model, r, imagePath, normalPath) => W.godot.spriteFramesText(model, r, imagePath, normalPath);

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  const kb = (n) => (n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());

  // ---------- a folha, o Godot, o GIF, o WebP e o vídeo de um desenho ----------
  // Desenham todos os quadros, por isso a janela de exportar os manda para o worker (js/worker.js), e a página não
  // trava; sem worker, rodam na própria página. Não usam a página: tudo o que a janela escolheu vem em o (anim: a
  // origem; seq: a sequência; minLength: a duração mínima do vídeo; sticker: a figurinha; normal, rig, scene e
  // mirror: as caixas do Godot; progress(fase, i, n): a barra).
  // Devolve os arquivos prontos (blob), a prévia (o blob da imagem principal) e o resumo.
  async function buildFiles(model, kind, o, suffix) {
    // a folha, o Godot e o SVG saem sem os efeitos de tela (oldfilm, vhs, crt, glitch): o aviso vai junto
    const screen = (info) => { const n = S.screenNote(model); return n ? `${info} · ${n}` : info; };
    const v = o.anim || '';
    if (kind === 'gif') {
      const x = await gif(model, v, o);
      return { files: [{ name: `${o.baseName}${suffix}_${x.tag}.gif`, blob: x.blob }], preview: x.blob, info: `${x.width} × ${x.height} px · ${x.frames} quadros · ${kb(x.blob.size)}` };
    }
    if (kind === 'webp') {
      const x = await webpBytes(model, v, o);
      const blob = new Blob([x.bytes], { type: 'image/webp' });
      const sticker = o.sticker ? ` · figurinha, qualidade ${Math.round(x.quality * 100)}%${x.big ? ' · passou de 500 KB: o WhatsApp pode recusar; use uma animação mais curta' : ''}` : '';
      return { files: [{ name: `${o.baseName}${suffix}_${x.tag}${o.sticker ? '_figurinha' : ''}.webp`, blob }], preview: blob, info: `${x.width} × ${x.height} px · ${x.frames} quadros · ${kb(blob.size)}${sticker}` };
    }
    if (kind === 'video') {
      // MP4 (H.264) pelo codificador do navegador; sem transparência
      const x = videoFrames(model, v, Object.assign({}, o, { transparent: false }));
      const r = await W.mp4.record(x.count, x.fps, x.width, x.height, x.frame, (i, n) => { if (o.progress) o.progress('video', i, n); });
      const secs = x.seconds.toFixed(1).replace('.', ',');
      return { files: [{ name: `${o.baseName}${suffix}_${x.tag}.mp4`, blob: r.blob }], preview: r.blob, video: true, info: `${x.width} × ${x.height} px · ${x.count} quadros a ${x.fps} fps · ${secs} s${x.cycles > 1 ? ` (${x.cycles} voltas)` : ''} · ${kb(r.blob.size)}` };
    }
    // o.maps (os mapas dos sólidos): qual mapa é o arquivo, para a prévia da janela
    const mapOf = (name) => (o.maps ? o.maps.want.find((k) => name.endsWith(`_${k}.png`)) : null) || null;
    const white = o.maps && o.maps.want.some((k) => k !== 'normal') ? ` · nos mapas, branco = ${o.maps.range || W.normal.mapRange(model)} unidades` : '';
    const names = v === ALL ? model.anims.map((a) => a.name) : [v || null];
    const tag = (v === ALL ? 'todas' : v || 'pose') + suffix;
    const png = async (f) => ({ name: f.name, blob: f.canvas ? await toBlob(f.canvas, 'image/png') : new Blob([f.text], { type: 'text/plain' }), png: !!f.canvas && !/_normal\.png$/.test(f.name), map: f.canvas ? mapOf(f.name) : null });
    // Godot com esqueleto de verdade (Bone2D): a folha de peças, o normal map, a cena e o ajudante
    const rig = !model.tileset && (o.rig || (model.godot && model.godot.rig === 'bones'));
    if (kind === 'godot' && rig) {
      const pkg = W.rig.packageFiles(model, { base: o.baseName + suffix, scale: o.scale, mirror: o.mirror, normal: o.normal, names });
      const files = await Promise.all(pkg.files.map(png));
      const main = pkg.files[0].canvas;
      const what = `esqueleto: ${pkg.bones} osso${pkg.bones === 1 ? '' : 's'} · ${pkg.rigid} peça${pkg.rigid === 1 ? '' : 's'} presas aos ossos${pkg.skinned ? ` · ${pkg.skinned} que dobra${pkg.skinned === 1 ? '' : 'm'}` : ''}${pkg.framed ? ` · ${pkg.framed} quadro a quadro` : ''}${pkg.boxes ? ` · ${pkg.boxes} caixa${pkg.boxes === 1 ? '' : 's'}` : ''}${pkg.points ? ` · ${pkg.points} ponto${pkg.points === 1 ? '' : 's'}` : ''}${pkg.mirrored.length ? ` · espelhadas: ${pkg.mirrored.join(', ')}` : ''}`;
      return { files, preview: files[0].blob, info: screen(`${main.width} × ${main.height} px · ${what}${pkg.notes.length ? ` · ${pkg.notes.join('; ')}` : ''}`) };
    }
    // Godot completo: cena, normal map, ajudante; ou o TileSet; ou a folha apertada (godot pack=tight)
    if (kind === 'godot' && (model.tileset || o.scene || o.normal || o.maps || (model.godot && model.godot.pack === 'tight'))) {
      const pkg = W.godot.packageFiles(model, { base: model.tileset || o.scene ? o.baseName + suffix : `${o.baseName}_${tag}`, scale: o.scale, normal: o.normal, maps: model.tileset ? null : o.maps, scene: o.scene, mirror: o.mirror, padding: o.padding, layout: o.layout, cols: o.cols, margin: o.margin, trim: o.trim || o.scene, names: model.tileset ? null : names, progress: o.progress });
      const files = await Promise.all(pkg.files.map(png));
      const main = pkg.files[0].canvas;
      const what = pkg.kind === 'tileset' ? `TileSet com ${pkg.tiles} blocos` : `${pkg.sheet.frames} quadros de ${pkg.sheet.fw} × ${pkg.sheet.fh}${o.scene ? ` · ${pkg.boxes} caixa${pkg.boxes === 1 ? '' : 's'}${pkg.points ? ` · ${pkg.points} ponto${pkg.points === 1 ? '' : 's'}` : ''}` : ''}${pkg.mirrored.length ? ` · espelhadas: ${pkg.mirrored.join(', ')}` : ''}`;
      return { files, preview: files[0].blob, info: screen(`${main.width} × ${main.height} px · ${what}${white}`) };
    }
    o.imageName = `${o.baseName}_${tag}.png`;
    const x = await sheet(model, names, o);
    const files = [{ name: o.imageName, blob: x.png, png: true }];
    if (o.maps) {
      const M = W.normal.mapSheets(model, x, Object.assign({ strength: model.godot ? model.godot.normal : 1, progress: o.progress }, o.maps));
      for (const k of o.maps.want) files.push({ name: `${o.baseName}_${tag}_${k}.png`, blob: await toBlob(M[k], 'image/png'), map: k });
    }
    if (kind === 'sheet') files.push({ name: `${o.baseName}_${tag}.json`, blob: new Blob([x.json], { type: 'application/json' }) });
    else files.push({ name: `${o.baseName}_${tag}.tres`, blob: new Blob([godotText(model, x, o.imageName)], { type: 'text/plain' }) });
    return { files, preview: x.png, info: screen(`${x.canvas.width} × ${x.canvas.height} px · ${x.frames} quadros de ${x.fw} × ${x.fh} · PNG ${kb(x.png.size)}${white}`) };
  }

  // os mapas entre os arquivos, para a prévia: [{ k, blob }]
  const mapFiles = (files) => files.filter((f) => f.map).map((f) => ({ k: f.map, blob: f.blob }));
  // Uma exportação da janela (folha, Godot, GIF, WebP ou vídeo): cada variante (parse(v) lê o desenho dela), num .zip quando sai
  // mais de um arquivo. all: todas as variantes (o "Só o PNG" não vale).
  async function exportJob(kind, o, parse, variants, all) {
    // godot ui=: todos os estados de uma vez (a pose parada e as variantes com o nome de um estado)
    if (kind === 'godot') {
      const m0 = parse(null);
      if (m0.godot && m0.godot.ui) return uiJob(m0, o, parse);
    }
    const files = [];
    let first = null;
    for (const v of variants) {
      const r = await buildFiles(parse(v), kind, Object.assign({}, o), v ? '_' + v : '');
      if (!first) first = r;
      files.push(...r.files);
    }
    let blob, name;
    if (files.length === 1) ({ blob, name } = files[0]);
    else {
      blob = W.zip(await Promise.all(files.map(async (f) => ({ name: f.name, data: await bytesOf(f.blob) }))));
      name = `${o.baseName}_${kind}${all ? '_variantes' : ''}.zip`;
    }
    const png = files.find((f) => f.png);
    return { blob, name, png: png && !all ? { blob: png.blob, name: png.name } : null, preview: first.preview, maps: mapFiles(first.files), video: !!first.video, info: first.info, count: files.length, names: files.map((f) => f.name) };
  }

  // A peça de interface (godot ui=) para o Godot: a imagem e o StyleBoxTexture de cada estado, num .zip
  async function uiJob(m0, o, parse) {
    const U = W.lang.GODOT_UI[m0.godot.ui], states = [{ state: U.states[0], model: m0 }];
    for (const st of U.states.slice(1)) if (m0.variants.includes(st)) states.push({ state: st, model: parse(st) });
    const r = W.godot.uiFiles(states, { base: o.baseName, scale: o.scale });
    const files = await Promise.all(r.files.map(async (f) => ({ name: f.name, blob: f.canvas ? await toBlob(f.canvas, 'image/png') : new Blob([f.text], { type: 'text/plain' }) })));
    const blob = W.zip(await Promise.all(files.map(async (f) => ({ name: f.name, data: await bytesOf(f.blob) }))));
    const g = m0.godot, sl = g.slice ? ` · slice ${g.slice.map((v) => Math.round(v * r.meta.scale * 1000) / 1000).join(',')}` : '';
    return { blob, name: `${o.baseName}_godot.zip`, png: null, preview: files[0].blob, video: false, info: `${r.meta.w} × ${r.meta.h} px · estilo do Godot (ui=${g.ui}): ${states.map((x) => x.state).join(', ')}${sl}`, count: files.length, names: files.map((f) => f.name) };
  }

  // ---------- janela de exportação ----------
  function setupDialog(app) {
    const dlg = document.getElementById('exportDlg');
    const $ = (id) => document.getElementById(id);
    let kind = 'png', result = null, busy = 0;

    dlg.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.kind; sync(); }));
    for (const id of ['expAnim', 'expVariant', 'expScale', 'expTransparent', 'expTrim', 'expMargin', 'expQuality', 'expLayout', 'expCols', 'expPad', 'expSpeed', 'expDither', 'expGodotScene', 'expNormal', 'expMirror', 'expRig', 'expBurn', 'expNleSplit', 'expNleExt', 'expNleDir', 'expSeq', 'expMinLen', 'expSticker', 'expVidFmt', 'expMapNormal', 'expMapHeight', 'expMapDepth', 'expMapRange']) {
      $(id).addEventListener('change', () => refresh());
    }
    // "Acrescentar": põe a animação escolhida no fim da sequência, sem precisar digitar
    $('expSeqAdd').addEventListener('change', () => {
      const name = $('expSeqAdd').value;
      if (!name) return;
      $('expSeq').value = `${$('expSeq').value.trim()} ${name}`.trim();
      $('expSeqAdd').value = '';
      refresh();
    });
    // a pasta do projeto (para o editor de vídeo achar os arquivos) fica guardada neste navegador
    try { $('expNleDir').value = localStorage.getItem('weasel.nleDir') || ''; } catch (e) { /* sem armazenamento */ }
    $('expNleDir').addEventListener('change', () => { try { localStorage.setItem('weasel.nleDir', $('expNleDir').value.trim()); } catch (e) { /* sem armazenamento */ } });
    $('expDownload').addEventListener('click', () => save(false));
    $('expDownloadPng').addEventListener('click', () => save(true));

    const isSheet = () => kind === 'sheet' || kind === 'godot';
    // as animações (uma, a sequência ou a pintura) em GIF, WebP ou vídeo
    const isAnim = () => kind === 'gif' || kind === 'webp' || kind === 'video';
    // a folha, o Godot, o GIF, o WebP e o vídeo de um desenho desenham todos os quadros: vão para o worker
    const isJob = () => !isFilm() && (isSheet() || isAnim());
    const isFrame = () => kind === 'png' || kind === 'jpg' || kind === 'svg' || kind === 'txt';
    const isFilm = () => !!app.model().film;
    // os mapas dos sólidos: só com uma camada solid, no PNG, na folha e no Godot por quadros
    const MAPS = [['normal', 'expMapNormal', 'a normal'], ['height', 'expMapHeight', 'a altura'], ['depth', 'expMapDepth', 'a grossura']];
    const canMap = () => {
      const m = app.model();
      if (m.film || !(kind === 'png' || isSheet()) || !m.layers.some((l) => l.solid && l.items.length)) return false;
      return kind !== 'godot' || !(m.tileset || (m.godot && (m.godot.ui || m.godot.rig === 'bones')) || $('expRig').checked);
    };
    const mapsOf = () => {
      const want = canMap() ? MAPS.filter(([, id]) => $(id).checked).map(([k]) => k) : [], n = parseFloat($('expMapRange').value);
      return want.length ? { want, range: n > 0 ? n : null } : null;
    };
    // a prévia: a imagem de cor ou um dos mapas que saíram
    let views = new Map();
    function setViews(preview, maps) {
      for (const u of views.values()) URL.revokeObjectURL(u);
      views = new Map((maps || []).map((m) => [m.k, URL.createObjectURL(m.blob)]));
      const s = $('expMapView'), was = s.value;
      s.innerHTML = '';
      for (const [k, t] of [['', 'a cor'], ...MAPS.filter(([k]) => views.has(k)).map(([k, , t]) => [k, t])]) { const o = document.createElement('option'); o.value = k; o.textContent = t; s.appendChild(o); }
      s.value = views.has(was) ? was : '';
      $('expImg').dataset.cor = preview;
      if (s.value) $('expImg').src = views.get(s.value);
    }
    $('expMapView').addEventListener('change', () => { const img = $('expImg'); img.src = views.get($('expMapView').value) || img.dataset.cor; });
    // o .txt sai do art ascii (num filme, de um quadro todo em ascii)
    const ascii = (m) => (m.film ? W.art.has(m) : !!(m.art && m.art.style === 'ascii'));
    // filme: GIF, vídeo e sequência só são gerados quando a pessoa pede (podem ser muitos quadros)
    const heavy = () => isFilm() && (kind === 'gif' || kind === 'video' || kind === 'seq');

    function sync() {
      const film = isFilm();
      dlg.querySelectorAll('[data-kind]').forEach((b) => { b.hidden = b.dataset.for === 'ascii' ? !ascii(app.model()) : b.dataset.for === (film ? 'draw' : 'film'); });
      if (dlg.querySelector(`[data-kind="${kind}"]`).hidden) kind = 'png';
      dlg.querySelectorAll('[data-kind]').forEach((b) => b.classList.toggle('on', b.dataset.kind === kind));
      dlg.querySelectorAll('[data-show]').forEach((el) => { el.hidden = !el.dataset.show.split(' ').includes(kind); });
      dlg.querySelectorAll('[data-hide="film"]').forEach((el) => { if (film) el.hidden = true; else if (!el.dataset.show) el.hidden = false; });
      dlg.querySelectorAll('[data-only="film"]').forEach((el) => { if (!film) el.hidden = true; });
      $('expTransparent').closest('label').hidden = kind === 'nle' || kind === 'subs';
      const model = app.model();
      const sel = $('expAnim');
      const prev = sel.value;
      sel.innerHTML = '';
      const add = (s, v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); };
      if (film) {
        const tl = W.film.timeline(model), st = app.state();
        if (kind === 'png' || kind === 'jpg' || kind === 'txt') {
          const loc = W.film.locate(model, st.frame);
          add(sel, '', `Quadro atual — ${W.film.timecode(st.frame, tl.fps)}${loc ? ` (${loc.entry.name})` : ''}`);
        } else {
          add(sel, '', `Filme inteiro — ${tl.frames} quadros`);
          tl.entries.forEach((e, i) => add(sel, String(i), `${i + 1}. ${e.name} — ${e.frames} quadros`));
          sel.value = [prev, st.shot].find((v) => v !== undefined && [...sel.options].some((o) => o.value === v)) || '';
        }
      } else if (isFrame()) {
        const st = app.state();
        add(sel, '', st.anim ? `Quadro atual — ${st.anim}, quadro ${st.frame + 1}` : 'Pose parada (sem animação)');
      } else {
        for (const a of model.anims) add(sel, a.name, `${a.name} — ${a.frames} quadros, ${a.fps} fps`);
        if (isAnim() && model.anims.length) add(sel, SEQ, 'Sequência de animações');
        if (isAnim()) add(sel, BUILD, 'Pintura passo a passo (como no vídeo)');
        const seqAdd = $('expSeqAdd');
        seqAdd.innerHTML = '';
        add(seqAdd, '', '+ animação');
        for (const a of model.anims) add(seqAdd, a.name, a.name);
        if (isSheet() && model.anims.length > 1) add(sel, ALL, 'Todas as animações');
        if (!model.anims.length && isSheet()) add(sel, '', 'Pose parada');
        const want = [prev, isSheet() && model.anims.length > 1 ? ALL : '', app.state().anim].find((v) => v && [...sel.options].some((o) => o.value === v));
        if (want) sel.value = want;
      }
      const vs = $('expVariant'), vprev = vs.value;
      vs.innerHTML = '';
      const variants = app.variants();
      add(vs, '', 'padrão');
      for (const v of variants) add(vs, v, v);
      if (variants.length) add(vs, ALL, 'todas (num .zip)');
      vs.value = [vprev, app.variant()].find((v) => v !== undefined && [...vs.options].some((o) => o.value === v)) || '';
      $('expVariantWrap').hidden = !variants.length;
      refresh();
    }

    // Gera os arquivos de uma variante (os quadros soltos e o filme; a folha, o Godot e o GIF estão no buildFiles).
    async function produce(model, o, suffix) {
      const base = o.baseName + suffix;
      // o SVG sai sem os efeitos de tela (oldfilm, vhs, crt, glitch): o aviso vai junto
      const screen = (info) => { const n = S.screenNote(model); return n ? `${info} · ${n}` : info; };
      const st = app.state();
      if (model.film && kind === 'nle') {
        // linha do tempo para o editor de vídeo (EDL, FCPXML) e as legendas, apontando para os vídeos
        // renderizados (com os nomes que a linha de comando dá) e para os sons na pasta do projeto
        const tl = W.film.timeline(model), v = $('expAnim').value, e = v !== '' ? tl.entries[+v] : null;
        const from = e ? e.start : 0, to = e ? e.start + e.frames : tl.frames;
        const ext = $('expNleExt').value, dir = $('expNleDir').value.trim().replace(/[\\/]+$/, '');
        const sep = dir.includes('\\') ? '\\' : '/';
        const at = (f) => (dir ? dir + sep + f.replace(/[\\/]+/g, sep) : f);
        const tag = (x) => '_' + x.name.replace(/[\\/]+/g, '-');
        const name = base + (e ? tag(e) : '');
        const videos = $('expNleSplit').value === 'shots'
          ? (e ? [e] : tl.entries).map((x) => ({ file: at(`${base}${tag(x)}.${ext}`), start: x.start, frames: x.frames }))
          : [{ file: at(`${name}.${ext}`), start: from, frames: to - from }];
        const pl = W.nle.plan(model, { from, to, videos, scale: o.scale, audioPath: (c) => at(c.a.file) });
        const files = [
          { name: name + '.fcpxml', blob: new Blob([W.nle.fcpxml(pl, name)], { type: 'application/xml' }) },
          { name: name + '.edl', blob: new Blob([W.nle.edl(pl, name)], { type: 'text/plain' }) },
        ];
        for (const lang of W.film.langs(model)) {
          const list = W.film.subtitles(model, from / tl.fps, to / tl.fps, lang);
          if (list.length) files.push({ name: `${name}${lang === model.film.lang ? '' : '.' + lang}.srt`, blob: new Blob([W.audio.srt(list)], { type: 'text/plain' }) });
        }
        // prévia: a própria linha do tempo, só do trecho
        const cv = document.createElement('canvas');
        Object.defineProperty(cv, 'clientWidth', { value: 720 });
        const none = () => {};
        W.timelineView(cv, { model: () => model, frame: () => from, setFrame: none, range: () => [from, to], editable: () => false, lineOf: () => -1, gotoLine: none, edit: none, open: none, hint: none }).draw();
        const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
        return { files, preview: cv.toDataURL(), info: `${n(videos.length, 'vídeo', 'vídeos')} · ${n(pl.audio.length, 'som', 'sons')} em ${n(pl.lanes, 'trilha', 'trilhas')} · ${n(pl.markers.length, 'marcador', 'marcadores')}` };
      }
      if (model.film && kind === 'subs') {
        // legendas do trecho escolhido, em .srt e .vtt (uma língua por arquivo)
        const tl = W.film.timeline(model), v = $('expAnim').value, e = v !== '' ? tl.entries[+v] : null;
        const from = e ? e.start / tl.fps : 0, to = e ? (e.start + e.frames) / tl.fps : tl.duration;
        const tag = e ? '_' + e.name.replace(/[\\/]+/g, '-') : '';
        const files = [];
        let count = 0;
        for (const lang of W.film.langs(model)) {
          const list = W.film.subtitles(model, from, to, lang);
          if (!list.length) continue;
          count += list.length;
          const name = `${base}${tag}${lang === model.film.lang ? '' : '.' + lang}`;
          files.push({ name: name + '.srt', blob: new Blob([W.audio.srt(list)], { type: 'text/plain' }) }, { name: name + '.vtt', blob: new Blob([W.audio.vtt(list)], { type: 'text/vtt' }) });
        }
        if (!files.length) throw new Error('não há legendas nesse trecho (use sub ou text= num audio)');
        const first = tl.subs.find((s) => s.end > from && s.start < to);
        const cv = W.film.renderFrame(model, Math.round(Math.max(first.start, from) * tl.fps), { scale: Math.min(0.5, o.scale), subs: true, lang: first.lang });
        return { files, preview: cv.toDataURL(), info: `${count} legenda${count > 1 ? 's' : ''} · ${W.film.langs(model).join(', ')}` };
      }
      if (kind === 'txt') {
        const cv = model.film ? W.film.renderFrame(model, st.frame, { scale: o.scale }) : imageCanvas(model, st.anim, st.frame, Object.assign({}, o, { transparent: false }));
        if (!cv.artText) throw new Error('o .txt sai quando o quadro inteiro está em art ascii');
        const blob = new Blob([cv.artText], { type: 'text/plain' });
        return { files: [{ name: `${base}.txt`, blob }], preview: cv.toDataURL(), info: `${cv.artText.split('\n').length - 1} linhas de letras · ${kb(blob.size)}` };
      }
      if (model.film) {
        const cv = W.film.renderFrame(model, st.frame, { scale: o.scale, transparent: o.transparent, subs: o.burn });
        const blob = await toBlob(cv, kind === 'jpg' ? 'image/jpeg' : 'image/png', kind === 'jpg' ? o.quality : undefined);
        return { files: [{ name: `${base}_${String(st.frame).padStart(5, '0')}.${kind}`, blob }], preview: cv.toDataURL(), info: `${cv.width} × ${cv.height} px · quadro ${st.frame} · ${kb(blob.size)}` };
      }
      if (kind === 'png' || kind === 'jpg') {
        const x = await image(model, st.anim, st.frame, o);
        const files = [{ name: `${base}.${kind}`, blob: x.blob, png: kind === 'png' }];
        let white = '';
        if (o.maps) {
          const M = mapCanvases(model, st.anim, st.frame, o);
          for (const k of o.maps.want) files.push({ name: `${base}_${k}.png`, blob: await toBlob(M[k], 'image/png'), map: k });
          if (o.maps.want.some((k) => k !== 'normal')) white = ` · nos mapas, branco = ${o.maps.range || W.normal.mapRange(model)} unidades`;
        }
        return { files, preview: x.canvas.toDataURL(), info: `${x.canvas.width} × ${x.canvas.height} px · ${kb(x.blob.size)}${white}` };
      }
      if (kind === 'svg') {
        const s = svgText(model, st.anim, st.frame, o);
        const blob = new Blob([s], { type: 'image/svg+xml' });
        return { files: [{ name: `${base}.svg`, blob }], previewUrl: URL.createObjectURL(blob), info: screen(`SVG vetorial · ${kb(blob.size)}${model.art ? ` · sem o estilo (art ${model.art.style})` : ''}`) };
      }
      throw new Error(`exportação desconhecida "${kind}"`);
    }

    // ---------- o worker da exportação ----------
    // Um por vez: mudar uma opção, trocar o tipo ou fechar a janela o encerra na hora (stopJob). Sem worker (navegador
    // sem OffscreenCanvas, ou a página aberta como arquivo), o trabalho roda na página, como antes.
    const workerUrl = SELF ? SELF.replace(/export\.js(?=[?#]|$)/, 'worker.js') : null;
    let useWorker = !!workerUrl && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined';
    let stopJob = null;
    const cancelJob = () => { if (stopJob) stopJob(); };
    const PHASES = { recorte: 'Medindo o recorte', quadros: 'Desenhando', normal: 'Normal map', mapas: 'Mapas do volume', video: 'Gravando o vídeo' };
    function progress(phase, i, n) {
      const p = $('expProg');
      p.hidden = false;
      p.max = n;
      p.value = i;
      $('expInfo').textContent = `${PHASES[phase] || 'Gerando'}: quadro ${i} de ${n}…`;
    }
    function runJob(o, variants, all) {
      cancelJob();
      const p = $('expProg');
      p.hidden = false;
      p.removeAttribute('value');
      if (!useWorker) return exportJob(kind, o, (v) => app.parseFor(v), variants, all);
      const src = app.source();
      return new Promise((res, rej) => {
        let w;
        try { w = new Worker(workerUrl); } catch (e) { useWorker = false; res(runJob(o, variants, all)); return; }
        const end = () => { w.terminate(); if (stopJob === stop) stopJob = null; };
        const stop = () => { end(); res(null); };
        stopJob = stop;
        w.onmessage = (e) => {
          const m = e.data;
          // a janela fechou (sem depender do evento close, que nem todo navegador entrega na hora): para tudo
          if (!dlg.open) { stop(); $('expProg').hidden = true; return; }
          if (m.type === 'progress') { if (stopJob === stop) progress(m.phase, m.i, m.n); return; }
          end();
          if (m.type === 'done') res(m.result); else rej(new Error(m.message));
        };
        // o worker não abriu (sem OffscreenCanvas, scripts bloqueados…): faz na página
        w.onerror = (e) => { e.preventDefault(); end(); useWorker = false; res(runJob(o, variants, all)); };
        w.postMessage({ kind, o, text: src.text, file: src.file, files: src.files, variants, all });
      });
    }

    // mostra o resultado: a prévia, o resumo e os botões de baixar
    function show(r, transparent) {
      result = { blob: r.blob, name: r.name, png: r.png };
      const img = $('expImg');
      if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
      img.dataset.url = r.previewUrl || '';
      // o vídeo aparece num <video>, tocando sem parar; o resto (o GIF e o WebP animados também) numa imagem
      showVideo(r.video ? r.previewUrl : null);
      if (!r.video) { img.src = r.previewUrl || r.preview; setViews(img.src, r.maps); }
      img.classList.toggle('checker', transparent);
      $('expInfo').textContent = r.info + (r.count > 1 ? ` · ${r.count} arquivos no .zip` : '');
      $('expDownload').textContent = r.count > 1 ? 'Baixar .zip' : `Baixar .${r.name.split('.').pop()}`;
      $('expDownload').disabled = false;
      $('expDownloadPng').disabled = !r.png;
    }

    function showVideo(url) {
      const vid = $('expVid');
      $('expImg').hidden = !!url;
      vid.hidden = !url;
      if (url) { vid.src = url; vid.play().catch(() => {}); } else if (vid.getAttribute('src')) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
    }

    async function refresh() {
      const film = isFilm(), src = $('expAnim').value, maps = mapsOf();
      $('expMapsWrap').hidden = !canMap();
      $('expMapRangeWrap').hidden = !maps || !maps.want.some((k) => k !== 'normal');
      $('expMapViewWrap').hidden = !maps;
      $('expMapRange').placeholder = String(W.normal.mapRange(app.model()));
      $('expDownloadPng').hidden = !isSheet() && !maps;
      $('expSpeedWrap').hidden = !(isAnim() && src === BUILD);
      // a sequência: o campo e o "Acrescentar"; começa com a animação do editor
      const seq = !film && isAnim() && src === SEQ;
      $('expSeqWrap').hidden = $('expSeqAddWrap').hidden = !seq;
      if (seq && !$('expSeq').value.trim()) $('expSeq').value = app.state().anim || app.model().anims[0].name;
      // a figurinha tem tamanho e fundo certos; o vídeo e o JPG não têm transparência
      const sticker = kind === 'webp' && $('expSticker').checked;
      $('expTransparent').disabled = kind === 'jpg' || kind === 'video' || sticker;
      $('expScale').disabled = $('expTrim').disabled = $('expMargin').disabled = sticker;
      const my = ++busy;
      cancelJob();
      result = null;
      $('expProg').hidden = true;
      $('expInfo').textContent = 'Gerando…';
      $('expDownload').disabled = $('expDownloadPng').disabled = true;
      await new Promise((r) => setTimeout(r, 30));
      if (my !== busy) return;
      const o = {
        scale: parseFloat($('expScale').value), transparent: $('expTransparent').checked && kind !== 'jpg' && kind !== 'video',
        trim: $('expTrim').checked, margin: parseInt($('expMargin').value, 10) || 0, quality: parseInt($('expQuality').value, 10) / 100,
        layout: $('expLayout').value, cols: parseInt($('expCols').value, 10) || 0, padding: parseInt($('expPad').value, 10) || 0,
        speed: parseFloat($('expSpeed').value) || 1, baseName: app.baseName(), format: kind, dither: $('expDither').checked, burn: $('expBurn').checked,
        seq: $('expSeq').value, minLength: parseFloat($('expMinLen').value) || 0, sticker, vfmt: $('expVidFmt').value, maps,
      };
      if (heavy()) {
        // prévia do primeiro quadro; o resto só quando clicar
        try {
          const model = app.model(), tl = W.film.timeline(model), frames = filmFrames(model, $('expAnim').value);
          const cv = W.film.renderFrame(model, frames[0], { scale: o.scale, transparent: o.transparent && kind !== 'video', subs: o.burn });
          const img = $('expImg');
          if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
          img.dataset.url = '';
          showVideo(null);
          img.src = cv.toDataURL();
          img.classList.toggle('checker', o.transparent && kind !== 'video');
          $('expInfo').textContent = `${cv.width} × ${cv.height} px · ${frames.length} quadros · ${W.film.timecode(frames.length, tl.fps)} (min:seg:quadro)`;
          $('expDownload').textContent = { gif: 'Gerar GIF', video: `Gravar vídeo .${o.vfmt}`, seq: 'Gerar .zip' }[kind];
          $('expDownload').disabled = false;
          result = { lazy: true, o, frames, sel: $('expAnim').value };
        } catch (e) {
          $('expInfo').textContent = 'Não deu para exportar: ' + e.message;
        }
        return;
      }
      const vsel = $('expVariant').value;
      const variants = vsel === ALL ? ['', ...app.variants()] : [vsel];
      try {
        if (isJob()) {
          // a folha, o Godot, o GIF, o WebP e o vídeo: no worker (a página não trava), com a barra de progresso
          const r = await runJob(Object.assign(o, { anim: src, normal: $('expNormal').checked, rig: $('expRig').checked, scene: $('expGodotScene').checked, mirror: $('expMirror').checked }), variants, vsel === ALL);
          if (my !== busy || !r) return;
          $('expProg').hidden = true;
          show(Object.assign(r, { previewUrl: URL.createObjectURL(r.preview) }), o.transparent);
          return;
        }
        const all = [];
        let first = null;
        for (const v of variants) {
          const r = await produce(app.parseFor(v), Object.assign({}, o), v ? '_' + v : '');
          if (my !== busy) return;
          if (!first) first = r;
          all.push(...r.files);
        }
        let blob, name;
        if (all.length === 1) { blob = all[0].blob; name = all[0].name; } else {
          blob = W.zip(await Promise.all(all.map(async (f) => ({ name: f.name, data: await bytesOf(f.blob) }))));
          name = `${o.baseName}_${kind === 'godot' ? 'godot' : kind === 'sheet' ? 'sheet' : kind === 'nle' ? 'editor' : kind}${vsel === ALL ? '_variantes' : ''}.zip`;
        }
        if (my !== busy) return;
        const png = all.find((f) => f.png);
        show({ blob, name, png: png && vsel !== ALL ? png : null, info: first.info, maps: mapFiles(first.files), count: all.length, previewUrl: first.previewUrl, preview: first.preview }, o.transparent);
      } catch (e) {
        if (my !== busy) return;
        $('expProg').hidden = true;
        $('expInfo').textContent = 'Não deu para exportar: ' + e.message;
      }
    }

    function filmFrames(model, v) {
      const tl = W.film.timeline(model), e = v !== '' ? tl.entries[+v] : null;
      const a = e ? e.start : 0, n = e ? e.frames : tl.frames;
      return Array.from({ length: n }, (_, i) => a + i);
    }
    // GIF, vídeo ou sequência de um filme, com progresso; fechar a janela cancela
    async function generate(r) {
      const my = ++busy;
      const model = app.model(), tl = W.film.timeline(model), o = r.o, n = r.frames.length;
      const e = r.sel !== '' ? tl.entries[+r.sel] : null;
      const base = o.baseName + (e ? '_' + e.name.replace(/[\\/]+/g, '-') : '');
      const cancelled = () => my !== busy || !dlg.open;
      const prog = (i) => { $('expInfo').textContent = `Gerando quadro ${i} de ${n}…`; };
      const btn = $('expDownload');
      btn.disabled = true;
      const t0 = performance.now();
      try {
        let blob, name;
        if (kind === 'video') {
          const first = W.film.renderFrame(model, r.frames[0], { scale: o.scale });
          const w = first.width + (first.width % 2), h = first.height + (first.height % 2);
          const pad = document.createElement('canvas');
          pad.width = w;
          pad.height = h;
          const px = pad.getContext('2d');
          // MP4 (H.264, toca no WhatsApp e no celular) ou WebM (VP9)
          const record = o.vfmt === 'webm' ? W.webm.record : W.mp4.record;
          const out = await record(n, tl.fps, w, h, (i) => {
            px.fillStyle = '#000';
            px.fillRect(0, 0, w, h);
            px.drawImage(W.film.renderFrame(model, r.frames[i], { scale: o.scale, subs: o.burn }), 0, 0);
            return pad;
          }, prog, cancelled);
          if (!out) return;
          blob = out.blob;
          name = `${base}.${o.vfmt === 'webm' ? 'webm' : 'mp4'}`;
        } else if (kind === 'seq') {
          const files = [];
          for (let i = 0; i < n; i++) {
            if (cancelled()) return;
            const cv = W.film.renderFrame(model, r.frames[i], { scale: o.scale, transparent: o.transparent, subs: o.burn });
            files.push({ name: `${o.baseName}_${String(r.frames[i]).padStart(5, '0')}.png`, data: await bytesOf(await toBlob(cv, 'image/png')) });
            prog(i + 1);
            if (i % 4 === 3) await W.webm.yieldTask();
          }
          blob = W.zip(files);
          name = `${base}_png.zip`;
        } else {
          const frames = [];
          for (let i = 0; i < n; i++) {
            if (cancelled()) return;
            const cv = W.film.renderFrame(model, r.frames[i], { scale: o.scale, transparent: o.transparent, subs: o.burn });
            frames.push(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height));
            prog(i + 1);
            if (i % 4 === 3) await W.webm.yieldTask();
          }
          blob = new Blob([W.gif.encode(frames, { delay: delays(n, tl.fps), loop: 0, transparent: o.transparent, dither: o.dither })], { type: 'image/gif' });
          name = `${base}.gif`;
        }
        if (cancelled()) return;
        download(blob, name);
        $('expInfo').textContent = `${name} · ${kb(blob.size)} · ${n} quadros em ${((performance.now() - t0) / 1000).toFixed(1)}s`;
      } catch (err) {
        if (my === busy) $('expInfo').textContent = 'Não deu para exportar: ' + err.message;
      } finally {
        if (my === busy) btn.disabled = false;
      }
    }

    function save(pngOnly) {
      if (!result) return;
      if (result.lazy) { generate(result); return; }
      if (pngOnly && result.png) download(result.png.blob, result.png.name);
      else download(result.blob, result.name);
    }

    dlg.addEventListener('close', () => { busy++; cancelJob(); $('expProg').hidden = true; $('expVid').pause(); });
    return {
      open(k) {
        kind = k || kind;
        const m = app.model();
        if (m.film) $('expBurn').checked = !!m.film.burn;
        dlg.showModal();
        sync();
      },
    };
  }

  // ---------- as miniaturas dos estilos de arte (o painel Acabamento e estilo, js/ui-style.js) ----------
  // Feitas no worker (js/worker.js), para não travar a página; sem worker, na página.
  // O art que o painel muda: o do desenho; no filme, o do plano do quadro (quando ele tem um art próprio) ou o do
  // filme todo. { level: 'file', 'shot' ou 'film', line (-1: a linha ainda não existe), art (o lido, ou null), shot }
  function artTarget(m, frame) {
    if (!m.film) {
      let line = -1;
      for (const [l, r] of m.byLine) if (r && r.st && r.st.cmd === 'art' && (line < 0 || l < line)) line = l;
      const r = line >= 0 ? m.byLine.get(line) : null;
      return { level: 'file', line, art: r && r.art ? r.art : null };
    }
    const loc = W.film.locate(m, frame), shot = loc && loc.entry.owner === m && !loc.entry.shot.implicit ? loc.entry.shot : null;
    if (shot && shot.art !== undefined) return { level: 'shot', line: shot.art.line, art: shot.art, shot };
    const fa = m.film.art;
    return { level: 'film', line: fa ? fa.line : -1, art: fa || null, shot };
  }
  // o art de um estilo com as opções padrão (o do arquivo, com as opções dele, fica na miniatura do estilo de agora)
  const artDefaults = new Map();
  function artDefault(style) {
    if (!artDefaults.has(style)) {
      let a = null;
      try { a = W.lang.parse(`canvas 8 8\nart ${style}`, {}).art || null; } catch (e) { a = null; }
      artDefaults.set(style, a);
    }
    return artDefaults.get(style);
  }
  // A miniatura de um estilo (none: sem estilo), w × h pixels: o desenho inteiro quando cabe; num desenho grande, um
  // pedaço do meio com no máximo 480 pixels de largura (no filme, 720), para o estilo aparecer. O art é trocado só
  // enquanto desenha (o desenho é feito na hora, e a troca volta antes de qualquer outro ler o modelo).
  // o: { w, h, frame, pose (no desenho) }
  function artThumb(m, style, o) {
    const tg = artTarget(m, o.frame || 0), cur = tg.art ? tg.art.style : 'none';
    const a = style === cur ? tg.art : style === 'none' ? null : artDefault(style);
    const w = o.w, h = o.h, c = m.canvas;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const x = out.getContext('2d');
    const draw = () => {
      if (!m.film) {
        const s = Math.max(w / c.w, h / c.h, w / 480), rw = w / s, rh = h / s;
        const rect = { x: (c.w - rw) / 2, y: (c.h - rh) / 2, w: rw, h: rh };
        const img = S.renderImage(m, o.pose || S.makePose(m, null, 0), { scale: s, rect, art: !!a, guides: false });
        x.drawImage(img, 0, 0, w, h);
        return;
      }
      const s = Math.max(w / c.w, h / c.h, w / 720);
      const img = W.film.renderFrame(m, o.frame || 0, { scale: s, art: true });
      const cw = Math.min(w, img.width), ch = Math.min(h, img.height);
      x.drawImage(img, (img.width - cw) / 2, (img.height - ch) / 2, cw, ch, (w - cw) / 2, (h - ch) / 2, cw, ch);
    };
    if (!m.film) {
      const sv = m.art;
      m.art = a || undefined;
      try { draw(); } finally { m.art = sv; }
      return out;
    }
    const f = m.film, NONE = { style: 'none', key: '' };
    if (tg.level === 'shot') {
      const sv = tg.shot.art;
      tg.shot.art = a || NONE;
      try { draw(); } finally { tg.shot.art = sv; }
      return out;
    }
    const sv = [f.art, m.art, f.hasArt];
    f.art = a || NONE;
    m.art = a || undefined;
    f.hasArt = true;
    try { draw(); } finally { f.art = sv[0]; m.art = sv[1]; f.hasArt = sv[2]; }
    return out;
  }

  W.exporter = { READY, readyKey, readyOf, timed, contentBox, boxRect, imageCanvas, mapCanvases, gridCanvas, diffImages, overlayCanvas, jointPlaces, jointInfo, trajectoryCanvas, contactCanvas, uiContactCanvas, compareCanvas, stackCanvas, cmp: { color: cmpColor, num: cmpNum, off: cmpOff, colors: CMP }, filmContactCanvas, contactTime, svgText, gifBytes, webpBytes, videoFrames, frameList, parseSeq, isSeq, sheetCanvas, godotText, image, gif, sheet, contentRect, buildFiles, exportJob, download, setupDialog, BUILD, ALL, SEQ, solidBg, artTarget, artThumb };
})(window.Weasel = window.Weasel || {});
