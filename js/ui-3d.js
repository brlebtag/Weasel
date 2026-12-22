/* Weasel — a vista Camadas em 3D (etapa 1b do plano docs/planos/interface-illustrator.md, seção 11.2) e, no filme,
   a vista do palco (Palco em 3D, seção 13 do mesmo plano).
   No desenho, cada linha do painel Camadas (uma forma, um use, um include) vira uma peça: uma tela pintada pelo próprio
   drawScene, só com aquela linha, posta num plano no espaço. As camadas se afastam umas das outras (e, se quiser,
   as formas dentro de cada camada), e a câmera gira em volta. A escolha é a mesma do desenho e do código (clicar numa
   peça escolhe a linha dela).
   No filme, cada camada do palco e cada ator vira uma placa, pintada como sai no quadro do player (W.film.stageOf),
   na distância do depth= dela. A câmera do filme é uma pirâmide, e olhar por ela (Da câmera) mostra o quadro.
   Num arquivo com camadas view= (três vistas, docs/planos/tres-vistas.md, etapa 2), a vista é a Vistas em 3D: cada
   vista desenhada vira uma placa de pé em volta do personagem (pintada com o quadro gerado dela, acompanhando o
   player), e o boneco que o Weasel montou em 3D (js/views.js) é desenhado num SVG por cima: o osso, o pivô com a cor
   de onde veio a profundidade, a grossura medida e o chão. Clicar num osso escolhe o osso e mostra o caminho da ponta.
   Nada aqui muda o desenho nem o filme: é só um jeito de olhar. */
(function (W) {
  'use strict';
  const A = W.app, S = W.scene;
  if (!A || !S) return;
  const st = A.st;
  // o modelo que a vista mostra: o desenho (ou a prévia de um def) ou, no filme, o arquivo do filme
  const cur = () => (A.isFilm() ? st.model : A.model());
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const DEG = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const EYE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.9"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8z" opacity=".45"/><path d="M2.5 13.5 13.5 2.5"/></svg>';
  const BG = '\u0000fundo';
  const MARGIN = 0.25; // a placa do filme passa do quadro um quarto de cada lado: o que a câmera não pega
  const TOP = 46; // a altura da barrinha de cima, com as margens
  const MAX_PIECES = 1500; // acima disso, as camadas com mais linhas viram uma peça só (ver build)
  // o blend= da camada (o modo do canvas) no mix-blend-mode da peça
  const CSS_BLEND = new Set(['multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity']);
  const blendOf = (b) => (CSS_BLEND.has(b) ? b : b === 'lighter' ? 'plus-lighter' : '');

  // ---------- a tela ----------
  const root = document.createElement('div');
  root.className = 'v3';
  root.hidden = true;
  root.innerHTML = `<div class="v3-space"></div><div class="v3-labels"></div>
<svg class="v3-cam" aria-hidden="true"></svg>
    <div class="v3-bar" role="toolbar" aria-label="Camadas em 3D">
      <button type="button" data-go="explode" data-only="draw" title="Afasta as camadas e gira um pouco">Explodir</button>
      <button type="button" data-go="out" data-only="film" title="Olha o palco de fora, um pouco de lado e de cima, com a câmera do filme">Por fora</button>
      <button type="button" data-go="out" data-only="views" title="Olha o boneco de fora, um pouco de lado e de cima, com as vistas desenhadas em volta">Por fora</button>
      <button type="button" data-go="top" data-only="views" title="Olha de cima: para onde a espada vai, o quanto o pé avança">De cima</button>
      <span class="v3-vbtns" data-only="views"></span>
      <button type="button" data-go="game" data-only="views" title="Olha com a câmera do jogo (a inclinação do views tilt=), na vista que o player está tocando">Câmera do jogo</button>
      <button type="button" data-go="front" data-only="draw" title="Olha de frente, sem girar (Ctrl+0)">De frente</button>
      <button type="button" data-go="front" data-only="film" title="Olha pela câmera do filme: é o quadro do player (Ctrl+0)">Da câmera</button>
      <button type="button" data-go="side" data-only="draw film" title="Olha quase de lado">De lado</button>
      <button type="button" data-go="join" data-only="draw" title="Junta as camadas de volta, de frente">Juntar</button>
      <label data-only="film" title="Aperta as distâncias para caber tudo. Toda à direita, elas são as de verdade: a profundidade 12 fica 12 vezes mais longe da câmera que o plano da ação (1). Da câmera, o quadro não muda.">Distâncias <input type="range" class="v3-dist" min="0.25" max="1" step="0.01"></label>
      <label data-only="draw film"><span data-only="draw">Camadas</span><span data-only="film">Mesma distância</span> <input type="range" class="v3-gap" min="0" max="100" step="1"></label>
      <label data-only="draw" title="Quanto as formas de uma mesma camada se afastam umas das outras">Formas <input type="range" class="v3-gapf" min="0" max="100" step="1"></label>
      <label data-only="draw film"><input type="checkbox" class="v3-frames" checked> <span data-only="draw">Molduras e nomes</span><span data-only="film">Molduras, nomes e câmera</span></label>
      <label data-only="views" title="As vistas desenhadas em volta do boneco (só aparece a virada para quem olha)"><input type="checkbox" class="v3-plates" checked> Vistas desenhadas</label><label data-only="views" title="Com um osso escolhido, nas placas, o que segue ele (o osso, os filhos e as formas presas a eles) fica aceso, e o resto, apagado"><input type="checkbox" class="v3-lit" checked> Acender o osso</label>
      <button type="button" class="ic v3-close" title="Fechar a vista 3D" aria-label="Fechar">✕</button>
    </div>
    <div class="v3-info" hidden></div>`;
  stage.insertBefore(root, $('view').nextSibling);
  const space = root.querySelector('.v3-space'), labelBox = root.querySelector('.v3-labels'), info = root.querySelector('.v3-info');
  const gapIn = root.querySelector('.v3-gap'), gapFIn = root.querySelector('.v3-gapf'), framesIn = root.querySelector('.v3-frames'), distIn = root.querySelector('.v3-dist');
  const camSvg = root.querySelector('.v3-cam');
  const platesIn = root.querySelector('.v3-plates'), vbtns = root.querySelector('.v3-vbtns'), litIn = root.querySelector('.v3-lit');
  const z3d = $('z3d');

  // ---------- o estado ----------
  // a câmera olha para o meio da pilha (mais pan), de longe (dist; no desenho, sempre D); F é a lente (o zoom: F/dist
  // é a escala no meio). No filme, gap é o quanto se afastam as placas na mesma distância e gamma aperta as distâncias.
  const cam = { yaw: 0, pitch: 0, F: 1, dist: 1, pan: [0, 0, 0], gap: 0, gapF: 0, gamma: 1 };
  let open = false, film = false, dims = null, lays = [], pieces = [], bg = null, order = [], built = null, hot = null, dimFn = null;
  let anim = 0, timer = 0, resTimer = 0, busyUntil = 0, hiddenVer = 0;
  const hidden = new Set(); // camadas escondidas só aqui (pelo olho); vale enquanto a página estiver aberta
  // Vistas em 3D: views liga o modo; VW guarda o modelo, o esqueleto (m.views), a animação base e o quadro; solo é a
  // vista alinhada por um botão (só a placa dela aparece, até girar com o mouse)
  let views = false, VW = null, solo = null;
  const hasViews = () => { if (A.isFilm()) return false; const m = A.model(); return !!(m && m.views && m.views.p3); };
  const modeNow = () => (A.isFilm() ? 'film' : hasViews() ? 'views' : 'draw');

  // ---------- as peças ----------
  function newCanvas(cls) {
    const c = document.createElement('canvas');
    c.className = cls || '';
    space.appendChild(c);
    return c;
  }
  // a resolução das telas: a da tela do computador no zoom atual (com degraus, para não repintar a cada passo)
  function quantK() {
    if (!dims) return 1;
    const k = clamp((window.devicePixelRatio || 1) * cam.F / cam.dist, 0.25, 3);
    return Math.pow(2, Math.round(Math.log2(k) * 2) / 2);
  }
  // a caixa do que a linha pinta: a das curvas com uma folga; o que espalha (efeitos, partículas, luz) usa o papel
  function boxOf(m, pose, els, wide, limit) {
    if (wide) return limit;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const pad0 = 8 + 0.02 * dims.size;
    for (const el of els) {
      if (el.type === 'emitter' || el.emit) return limit;
      const g = S.geometry(m, pose, el);
      if (!g || !g.segs || !g.segs.length) return limit;
      const b = S.segsBox(g.segs), pad = pad0 + 4 * (Number(el.ink) || 0) + 2 * (Number(el.w) || 0);
      x0 = Math.min(x0, b.x - pad); y0 = Math.min(y0, b.y - pad);
      x1 = Math.max(x1, b.x + b.w + pad); y1 = Math.max(y1, b.y + b.h + pad);
    }
    x0 = Math.max(x0, limit.x); y0 = Math.max(y0, limit.y);
    x1 = Math.min(x1, limit.x + limit.w); y1 = Math.min(y1, limit.y + limit.h);
    if (!(x1 > x0 && y1 > y0)) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function sizeCanvas(p, k, cap) {
    const b = p.box;
    k = Math.min(k, 4096 / b.w, 4096 / b.h, Math.sqrt((cap || 12e6) / (b.w * b.h)));
    const w = Math.max(1, Math.ceil(b.w * k)), h = Math.max(1, Math.ceil(b.h * k)), c = p.cv;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    c.style.width = `${w / k}px`;
    c.style.height = `${h / k}px`;
    p.k = k; p.cw = w / k; p.ch = h / k; p.alpha = null;
    const x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, w, h);
    x.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
    return x;
  }
  function paint(p, m, pose, lighting, k, limit) {
    const draw = () => S.drawScene(sizeCanvas(p, k), m, pose, { background: false, glows: false, layers: new Set([p.layer]), items: new Set(p.items), lighting });
    draw();
    // se a folga não bastou (algo encosta na borda), pinta de novo com a caixa grande
    if (p.box !== limit && touchesEdge(p.cv)) { p.box = limit; draw(); }
  }
  function touchesEdge(c) {
    const x = c.getContext('2d'), w = c.width, h = c.height;
    const strips = [x.getImageData(0, 0, w, 1), x.getImageData(0, h - 1, w, 1), x.getImageData(0, 0, 1, h), x.getImageData(w - 1, 0, 1, h)];
    for (const s of strips) for (let i = 3; i < s.data.length; i += 4) if (s.data[i]) return true;
    return false;
  }

  // o papel (o do desenho, ou o da prévia de um def; no filme, o quadro) e as medidas que saem dele. E é a distância
  // do olho da câmera do filme até o plano da ação (a profundidade 1).
  function setDims() {
    const m = cur(), paper = film ? { x: 0, y: 0, w: m.canvas.w, h: m.canvas.h } : A.paper(), size = Math.max(paper.w, paper.h);
    if (!dims || dims.paper.w !== paper.w || dims.paper.h !== paper.h) {
      if (film) gapIn.max = String(Math.max(1, Math.round(0.5 * size)));
      else gapIn.max = gapFIn.max = String(Math.max(1, Math.round(size / 4)));
    }
    // outro papel (outro arquivo, a prévia de um def): o zoom fica o mesmo
    if (dims && dims.size !== size) { cam.F *= size / dims.size; cam.dist *= size / dims.size; }
    // nas Vistas em 3D, a câmera fica mais longe (quase sem perspectiva), para o boneco cair em cima do desenho
    dims = { paper, size, D: (views ? 6 : 2.6) * size, E: 2.6 * size };
    if (!film) cam.dist = dims.D;
    return paper;
  }
  function build() {
    const m = cur();
    if (!m) { clear(); return; }
    if (film) { buildFilm(m); return; }
    if (views) { buildViews(m); return; }
    const pose = A.pose(), paper = setDims();
    const k = quantK(), lighting = S.sceneLights(m, pose);
    const limit = { x: paper.x - paper.w / 2, y: paper.y - paper.h / 2, w: paper.w * 2, h: paper.h * 2 };
    const tree = A.layerTree(m), lineOf = new Map(), layerLine = new Map();
    for (const t of tree) {
      layerLine.set(t.layer, t.line);
      for (const kd of t.kids) for (const el of kd.els) lineOf.set(el, kd);
    }
    const old = new Map(pieces.map((p) => [p.id, p]));
    const next = [], nextLays = [], todo = [];
    for (const L of S.orderLayers(m, pose)) {
      if (!S.layerVisible(L, pose, { guides: st.show.guides })) continue;
      const lp = pose.lprops.get(L.name) || {};
      if (lp.show === 0) continue;
      const lay = { layer: L, key: L.name, name: L.name, line: layerLine.has(L) ? layerLine.get(L) : -1, eye: !hidden.has(L.name), pieces: [], z: 0, s: 1, o: [0, 0] };
      nextLays.push(lay);
      if (!lay.eye) continue;
      let items = S.orderItems(L.items, pose);
      if ((L.zsort || L.solid) && m.has3d) items = S.zSort(m, pose, items);
      // uma peça por linha do painel Camadas, na ordem em que a camada pinta
      const groups = new Map();
      for (const it of items) {
        const el = it.el, pr = S.propsOf(pose, el);
        if ((el.hidden && !pr.reveal) || pr.show === 0) continue;
        const kd = lineOf.get(el), id = `${L.name}|${kd ? 'l' + kd.line : 'e' + el.id}`;
        let g = groups.get(id);
        if (!g) { g = { id, kid: kd || null, items: [], els: [] }; groups.set(id, g); }
        g.items.push(it);
        if (!g.els.includes(el)) g.els.push(el);
      }
      todo.push({ L, lp, lay, groups: [...groups.values()] });
    }
    // Peças demais travam o navegador (cada uma é uma tela em 3D: 1.500 giram lisas, 3.600 não). Passando de
    // MAX_PIECES, as camadas com mais linhas (um traçado de imagem, por exemplo) viram uma peça só, a camada inteira.
    let total = todo.reduce((s, t) => s + t.groups.length, 0);
    for (const t of [...todo].sort((a, b) => b.groups.length - a.groups.length)) {
      if (total <= MAX_PIECES || t.groups.length < 2) break;
      total -= t.groups.length - 1;
      // a linha de cada forma, para o clique achar a forma de cima (e o painel Camadas acender a peça)
      const owner = new Map();
      for (const g of t.groups) if (g.kid) for (const el of g.els) owner.set(el, g.kid.line);
      t.lay.whole = t.groups.length;
      t.groups = [{ id: `${t.L.name}|*`, kid: null, whole: new Set(owner.values()), owner, items: t.groups.flatMap((g) => g.items), els: t.groups.flatMap((g) => g.els) }];
    }
    for (const { L, lp, lay, groups } of todo) {
      const wide = !!(S.layerFx(L, lp) || L.trail || (L.cast && lighting));
      for (const g of groups) {
        const box = boxOf(m, pose, g.els, wide, limit);
        if (!box) continue;
        let p = old.get(g.id);
        if (p) old.delete(g.id);
        else p = { id: g.id, cv: newCanvas() };
        Object.assign(p, { layer: L, lay, kid: g.kid, line: g.kid ? g.kid.line : -1, items: g.items, els: g.els, box, whole: g.whole || null, owner: g.owner || null });
        paint(p, m, pose, lighting, k, limit);
        const bl = blendOf(L.blend);
        if (p.cv.style.mixBlendMode !== bl) p.cv.style.mixBlendMode = bl;
        lay.pieces.push(p);
        next.push(p);
      }
    }
    for (const p of old.values()) { p.cv.width = 0; p.cv.remove(); }
    pieces = next;
    lays = nextLays;
    // o fundo: o papel com o bg= (ou o xadrez, sem bg=)
    const bx = bgCanvas(paper, k);
    if (m.canvas.bg) S.fillBg(bx, m, pose, paper);
    bg.cv.classList.toggle('checker', !m.canvas.bg);
    built = { m, key: buildKey(), k };
    makeFrames();
    syncSel();
    applyDim();
  }
  function bgCanvas(paper, k) {
    if (!bg) bg = { id: BG, key: BG, bg: true, cv: newCanvas('v3-bg'), frame: null, s: 1, o: [0, 0] };
    bg.box = paper;
    bg.eye = !hidden.has(BG);
    bg.cv.hidden = !bg.eye;
    return sizeCanvas(bg, Math.min(k, 1), film ? 4e6 : 0);
  }
  const fmtD = (d) => String(Math.round(d * 100) / 100);
  // No filme: uma placa para cada grupo de camadas que o quadro pinta junto (as de um ator, ou as do palco, na mesma
  // profundidade), com a câmera do quadro. A placa é o quadro mais a margem, em pixels do quadro.
  function buildFilm(m) {
    const P = setDims(), k = quantK(), a = MARGIN;
    let sg = null;
    try { sg = W.film.stageOf(m, st.frame); } catch (er) { sg = null; }
    const box = { x: -a * P.w, y: -a * P.h, w: P.w * (1 + 2 * a), h: P.h * (1 + 2 * a) };
    const groups = sg ? sg.groups : [], per = new Map();
    for (const g of groups) per.set(g.w, (per.get(g.w) || 0) + 1);
    // as linhas só valem quando o plano é deste arquivo (numa cena de outro arquivo, elas são de lá)
    const local = !!sg && sg.fs.owner === m;
    const old = new Map(pieces.map((p) => [p.id, p])), ids = new Set();
    const next = [], nextLays = [];
    for (const g of groups) {
      const w = g.w, names = [...g.layers].map((L) => L.name), many = per.get(w) > 1 && names.length;
      let name, what, line = -1;
      if (w.stage) {
        name = names.join(', ') || 'luzes';
        what = names.length ? `${names.length > 1 ? 'camadas' : 'camada'} ${name} do palco` : 'os halos das lâmpadas do palco';
        if (local && names.length) line = [...g.layers][0].line;
      } else {
        const an = w.morph ? `${w.morph.A.ac.name} → ${w.morph.B.ac.name}` : w.ac.name;
        name = many ? `${an} › ${names.join(', ')}` : an;
        what = `${w.morph ? 'a metamorfose' : 'o ator'} ${an}${many ? ` (${names.join(', ')})` : ''}`;
        if (local) line = w.ac.line;
      }
      let id = (w.stage ? 'l:' : 'a:') + name;
      while (ids.has(id)) id += "'";
      ids.add(id);
      const dt = g.screen ? 'tela' : fmtD(g.d);
      const lay = { key: '\u0001' + id, name: `${name} · ${dt}`, line, eye: !hidden.has('\u0001' + id), pieces: [], d: g.d, screen: g.screen, z: 0, s: 1, o: [0, 0] };
      nextLays.push(lay);
      if (!lay.eye || !sg) continue;
      let p = old.get(id);
      if (p) old.delete(id);
      else p = { id, cv: newCanvas() };
      Object.assign(p, { lay, box, line, ac: w.stage ? null : w.ac, layer: null, layerNames: w.stage ? names : [], items: null, els: null, kid: null,
        info: `${what} · ${g.screen ? 'na tela (screen)' : 'profundidade ' + dt}${line >= 0 ? ` · linha ${line + 1}` : ''}` });
      const x = sizeCanvas(p, k, 4e6);
      sg.paint(x, g, [p.k, 0, 0, p.k, -box.x * p.k, -box.y * p.k]);
      const bl = names.length === 1 ? blendOf([...g.layers][0].blend) : '';
      if (p.cv.style.mixBlendMode !== bl) p.cv.style.mixBlendMode = bl;
      lay.pieces.push(p);
      next.push(p);
    }
    for (const p of old.values()) { p.cv.width = 0; p.cv.remove(); }
    pieces = next;
    lays = nextLays;
    // o fundo do quadro (o bg= do filme), atrás de tudo
    const bx = bgCanvas(P, k);
    if (sg && sg.hasBg) sg.paintBg(bx, [bg.k, 0, 0, bg.k, 0, 0]);
    bg.cv.classList.toggle('checker', !(sg && sg.hasBg));
    built = { m, key: buildKey(), k };
    makeFrames();
    syncSel();
    applyDim();
  }

  // ---------- Vistas em 3D ----------
  // Uma placa por vista desenhada: o papel, pintado só com as camadas dessa vista, na pose da animação gerada dela
  // (walk_right para a vista right) no quadro do player; sem animação (ou numa que não sai de uma base), o desenho
  // parado. O boneco usa o mundo da animação base (o 3D de js/views.js) no mesmo quadro.
  function buildViews(m) {
    const V = m.views, P = setDims(), k = quantK();
    const an = st.anim ? m.animMap.get(st.anim) : null;
    const baseName = an ? an.viewOf || (an.aliases && an.aliases[0]) || null : null;
    const gen = baseName ? m.anims.find((a) => a.viewOf === baseName && a.baseAnim) : null;
    const ban = gen ? gen.baseAnim : null, rest = S.makePose(m, null, 0);
    const lit = litIn.checked && VW && VW.m === m && VW.chosen && m.bones.has(VW.chosen) ? VW.chosen : null;
    const old = new Map(pieces.map((p) => [p.id, p])), next = [];
    for (const v of V.drawn) {
      const id = 'v:' + v;
      let p = old.get(id);
      if (p) old.delete(id);
      else p = { id, cv: newCanvas('v3-plate') };
      const name = baseName && m.animMap.has(`${baseName}_${v}`) ? `${baseName}_${v}` : null;
      const pose = name ? (testing() && A.viewPose ? A.viewPose(v) : S.makePose(m, name, st.frame)) : rest;
      const layers = new Set(m.layers.filter((L) => L.view === v && !L.hidden));
      Object.assign(p, { view: v, anim: name, box: P, layer: null, lay: null, line: -1, items: null, els: null, kid: null, layerNames: [...layers].map((L) => L.name) });
      const x = sizeCanvas(p, k, 4e6);
      if (m.canvas.bg) S.fillBg(x, m, pose, P);
      p.cv.classList.toggle('checker', !m.canvas.bg);
      S.drawScene(x, m, pose, { background: false, glows: false, layers });
      // o osso escolhido aceso (docs/planos/osso-que-nao-muda.md, item 3): o resto fica atrás de um véu branco, e o que
      // segue o osso é pintado de novo por cima, como no Testar ossos
      if (lit && A.boneFamily) {
        const fam = A.boneFamily(m, lit);
        x.save();
        x.fillStyle = 'rgba(255,255,255,.62)';
        x.fillRect(P.x, P.y, P.w, P.h);
        x.restore();
        S.drawScene(x, m, pose, { background: false, glows: false, layers, filter: (el) => A.followsBone(el, fam) });
      }
      next.push(p);
    }
    for (const p of old.values()) { p.cv.width = 0; p.cv.remove(); }
    pieces = next;
    lays = [];
    const f = ban ? ((Math.round(st.frame) % ban.frames) + ban.frames) % ban.frames : 0;
    const same = VW && VW.m === m && VW.ban === ban;
    VW = { m, V, ban, base: baseName, frame: f, Wf: ban ? V.world(ban, f, testing() ? st.bt.vals : undefined) : null, worlds: same ? VW.worlds : null, chosen: VW ? VW.chosen : null, hover: VW ? VW.hover : null, hits: [], lines: new Map([...m.bones.values()].map((b) => [b.line, b.name])) };
    if (VW.chosen && !m.bones.has(VW.chosen)) VW.chosen = null;
    built = { m, key: buildKey(), k };
    syncSel();
  }
  // o nome de cada vista (os botões e as placas)
  function viewName(v, V) {
    const both = V.drawn.includes('right') && V.drawn.includes('left');
    return { down: 'de frente', up: 'de costas', right: both || V.main === 'right' ? 'direita' : 'de lado', left: 'esquerda', down_right: '3/4', down_left: '3/4 esquerda', up_right: '3/4 de costas', up_left: '3/4 de costas, esquerda' }[v] || v;
  }
  const fmtN = (v) => { const s = String(Math.round(v * 10) / 10); return (s === '-0' ? '0' : s).replace('.', ','); };
  // o ângulo de uma vista: o medido (ou o angle=) nas diagonais, o da direção nas outras
  const angText = (v, V) => `${fmtN(V.angles[v] ? V.angles[v].deg : W.views.ANG[v])}°`;
  // O meio de tudo (O, a raiz na altura do meio do papel) e a distância das placas até ele (g: passa da metade do
  // papel, para as placas de frente e de lado não se cortarem). Cada placa cresce (plateOf, s): ela fica atrás do
  // boneco, e crescida assim cai em cima dele quando a vista olha alinhada com ela.
  function viewGeo() {
    const V = VW.V, P = dims.paper, O = [V.rootX, P.y + P.h / 2, 0];
    const g = Math.max(V.rootX - P.x, P.x + P.w - V.rootX) + 0.04 * dims.size;
    return { O, g };
  }
  // A placa da vista v: N aponta para quem olha por ela (de frente, +z), R é a direita da vista. As diagonais ficam
  // mais longe (1,5 vez), atrás do canto entre a frente e o lado, para não cortar as outras placas.
  function plateOf(v, G) {
    const P = dims.paper, a = VW.V.ang[v] * DEG, N = [-Math.sin(a), 0, Math.cos(a)], R = [Math.cos(a), 0, Math.sin(a)];
    const g = v.includes('_') ? 1.5 * G.g : G.g, s = (cam.dist + g) / cam.dist;
    const C = [G.O[0] - g * N[0], G.O[1], G.O[2] - g * N[2]], dx = (P.x - VW.V.rootX) * s, dy = (P.y - G.O[1]) * s;
    return { N, R, C, s, P0: [C[0] + dx * R[0], C[1] + dy, C[2] + dx * R[2]], ax: [s * R[0], 0, s * R[2]], ay: [0, s, 0] };
  }
  // A matriz de uma placa em qualquer direção: o ponto (u, v) da placa é P0 + u·ax + v·ay (o matOf é o caso de ax e
  // ay no plano do desenho).
  function matAx(B, P0, ax, ay) {
    const o = [P0[0] - B.C[0], P0[1] - B.C[1], P0[2] - B.C[2]], { r, u, f, cx, cy, F } = B, w3 = dot(f, o);
    if (w3 <= 0) return null;
    const M = [F * dot(r, ax) + cx * dot(f, ax), F * dot(r, ay) + cx * dot(f, ay), F * dot(r, o) + cx * w3,
      F * dot(u, ax) + cy * dot(f, ax), F * dot(u, ay) + cy * dot(f, ay), F * dot(u, o) + cy * w3,
      dot(f, ax), dot(f, ay), w3];
    for (let i = 0; i < 9; i++) M[i] /= w3;
    return M;
  }
  // um segmento em 3D no SVG, cortado onde passa perto demais da câmera
  const depthOf = (B, a) => dot([a[0] - B.C[0], a[1] - B.C[1], a[2] - B.C[2]], B.f);
  const ptS = (q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  function seg3(B, a, b, near) {
    near = near || 1;
    const da = depthOf(B, a), db = depthOf(B, b), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    if (da < near && db < near) return '';
    if (da < near) a = mix(a, b, (near - da) / (db - da));
    else if (db < near) b = mix(b, a, (near - db) / (da - db));
    const p = project(B, a[0], a[1], a[2]), q = project(B, b[0], b[1], b[2]);
    return p && q ? `M${ptS(p)}L${ptS(q)}` : '';
  }
  // O quanto a placa aparece: só as duas vistas entre as quais quem olha está (girando da frente para o lado, com
  // uma 3/4 desenhada: a frente e a 3/4, depois a 3/4 e o lado), apagando nos últimos 5 graus, e só viradas para
  // quem olha. Alinhada por um botão, só aquela.
  function plateAlpha(v, dir) {
    if (solo) return v === solo ? 1 : 0;
    const V = VW.V, pl = plateOf(v, viewGeo()), face = clamp((dot(dir, pl.N) - 0.12) / 0.3, 0, 1);
    if (face <= 0 || V.drawn.length < 2) return face;
    const th = Math.atan2(-dir[0], dir[2]) / DEG, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
    const d = wrap(th - V.ang[v]);
    // a vista desenhada mais perto para o lado em que quem olha está
    let lim = 360;
    for (const w of V.drawn) {
      if (w === v) continue;
      const o = wrap(V.ang[w] - V.ang[v]);
      if (d >= 0 ? o > 0 : o < 0) lim = Math.min(lim, Math.abs(o));
    }
    return face * clamp((lim - Math.abs(d)) / Math.min(5, lim / 2), 0, 1);
  }
  function renderViews() {
    const B = basis(), P = dims.paper;
    space.style.setProperty('--v3px', `${(cam.dist / cam.F).toFixed(3)}px`);
    if (!VW) { camSvg.textContent = ''; return; }
    const G = viewGeo(), list = [];
    for (const p of pieces) {
      const t = plateOf(p.view, G), a = platesIn.checked ? plateAlpha(p.view, B.dir) : 0;
      const M = a > 0 ? matAx(B, t.P0, t.ax, t.ay) : null, ok = !!M && inFront(M, P.w, P.h);
      p.cv.style.visibility = ok ? '' : 'hidden';
      if (ok) { p.cv.style.transform = css3d(M); p.cv.style.opacity = a < 1 ? a.toFixed(3) : ''; }
      p.M = M;
      p.vis = ok;
      p.alpha = null;
      list.push({ p, d: depthOf(B, t.C), a: ok ? a : 0, t });
    }
    // as placas mais longe primeiro
    list.sort((x, y) => y.d - x.d);
    list.forEach((it, i) => { it.p.cv.style.zIndex = String(i + 1); });
    order = [];
    drawSkel(B, G, list);
    showZoom();
  }
  // as cores da bolinha: de onde veio a profundidade do osso (verde: lida das vistas; azul: side= ou lat=;
  // vermelho: do pai ou adivinhada, sem peça)
  function srcClass(from) {
    if (from === 'side=' || from === 'lat=') return 'v3-src-set';
    if (/^(lado|esquerda|os dois lados|diagonal|par de)/.test(from)) return 'v3-src-read';
    return 'v3-src-guess';
  }
  // o mundo de cada quadro da animação base (para o caminho da ponta), guardado enquanto ela não muda
  function worldsOf() {
    if (!VW.ban) return null;
    if (!VW.worlds) { VW.worlds = []; for (let f = 0; f < VW.ban.frames; f++) VW.worlds.push(VW.V.world(VW.ban, f)); }
    return VW.worlds;
  }
  // O boneco no SVG: o chão (uma grade na altura do pé), a grossura medida (cinza), o osso (vermelho), a ligação com
  // o pai, a bolinha do pivô e, no osso escolhido, o caminho da ponta na animação (amarelo, com o número do quadro).
  function drawSkel(B, G, plates) {
    const V = VW.V, m = VW.m, Wf = VW.Wf, sc = (a) => B.F / Math.max(1e-6, depthOf(B, a));
    const pr = (a) => (depthOf(B, a) > 1 ? project(B, a[0], a[1], a[2]) : null);
    let html = '';
    // os nomes das placas, embaixo de cada uma; a placa que não aparece (de cima, ou virada para o outro lado) deixa
    // o pé dela no chão, com o nome
    if (plates) for (const it of plates) {
      const P = dims.paper, t = it.t, name = `${esc(viewName(it.p.view, V))} (${angText(it.p.view, V)})`;
      if (it.a >= 0.3) {
        const q = pr([t.C[0], t.C[1] + (P.y + P.h - G.O[1]) * t.s + (14 * cam.dist) / cam.F, t.C[2]]);
        if (q) html += `<text class="v3-vname" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" text-anchor="middle" style="opacity:${it.a.toFixed(2)}">${name}</text>`;
      }
      const fo = 1 - it.a;
      if (fo < 0.05 || solo) continue;
      const l0 = (P.x - V.rootX) * t.s, l1 = (P.x + P.w - V.rootX) * t.s;
      const a = [t.C[0] + l0 * t.R[0], V.floor, t.C[2] + l0 * t.R[2]], b = [t.C[0] + l1 * t.R[0], V.floor, t.C[2] + l1 * t.R[2]];
      html += `<path class="v3-foot" style="opacity:${fo.toFixed(2)}" d="${seg3(B, a, b)}"/>`;
      const q = pr([t.C[0] - (8 * cam.dist * t.N[0]) / cam.F, V.floor, t.C[2] - (8 * cam.dist * t.N[2]) / cam.F]);
      if (q) html += `<text class="v3-vname" x="${q[0].toFixed(1)}" y="${(q[1] + 4).toFixed(1)}" text-anchor="middle" style="opacity:${fo.toFixed(2)}">${name}</text>`;
    }
    // o chão: um quadrado em volta da raiz, do tamanho das placas
    const step = [5, 10, 20, 25, 50, 100, 200].find((s) => s >= G.g / 5) || 200, n = Math.floor(G.g / step), y = V.floor;
    let grid = '';
    for (let i = -n; i <= n; i++) {
      grid += seg3(B, [V.rootX + i * step, y, -n * step], [V.rootX + i * step, y, n * step]);
      grid += seg3(B, [V.rootX - n * step, y, i * step], [V.rootX + n * step, y, i * step]);
    }
    html += `<path class="v3-grid" d="${grid}"/>`;
    // cada osso: onde ficam o pivô, a ponta e o bastão das peças (a grossura) neste quadro
    const at = (w, p) => (w ? V.apply(w, p) : p), add = (P, u, t) => [P[0] + u[0] * t, P[1] + u[1] * t, P[2] + u[2] * t];
    const bones = [...m.bones.values()].map((b) => {
      const P = V.p3.get(b.name), d = V.dir.get(b.name), w = Wf && Wf.get(b.name);
      return { b, w, d, piv: at(w, P), tip: at(w, add(P, d.u, d.L)), P };
    });
    const byName = new Map(bones.map((o) => [o.b.name, o]));
    // A grossura: o bastão de cada osso (do começo ao fim das peças dele) em 5 pontos, cada um com a meia largura
    // medida. O corte do osso é uma elipse (de lado a lado, a do desenho de frente; de frente para trás, a do lado), e
    // a largura na tela é a dela na direção que cruza o osso na tela. As pontas recolhem o raio, para o cinza acabar
    // onde as peças acabam (um osso que aponta para quem olha vira um círculo).
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : null; };
    const halfW = (bd, h) => {
      const n = unit(cross(bd, B.f)) || B.r, e2 = unit([-bd[2] * bd[0], -bd[2] * bd[1], 1 - bd[2] * bd[2]]) || [1, 0, 0], e1 = cross(bd, e2);
      return Math.hypot(h[0] * dot(e1, n), h[1] * dot(e2, n));
    };
    let body = '';
    for (const o of bones) {
      const { P, d, w } = o, pts = [];
      for (let i = 0; i <= 4; i++) pts.push(at(w, add(P, d.u, d.s0 + ((d.s1 - d.s0) * i) / 4)));
      if (pts.some((p) => depthOf(B, p) < 1)) continue;
      const bd = unit([pts[4][0] - pts[0][0], pts[4][1] - pts[0][1], pts[4][2] - pts[0][2]]) || [0, 1, 0];
      const q = pts.map((p) => project(B, p[0], p[1], p[2])), r = pts.map((p, i) => halfW(bd, V.thickAt(o.b.name, i / 4)) * sc(p));
      const ex = q[4][0] - q[0][0], ey = q[4][1] - q[0][1], Ls = Math.hypot(ex, ey);
      if (Ls < 1e-3) { body += `<circle cx="${q[0][0].toFixed(1)}" cy="${q[0][1].toFixed(1)}" r="${Math.max(...r).toFixed(1)}"/>`; continue; }
      const c0 = Math.min(r[0], Ls / 2) / Ls, c4 = 1 - Math.min(r[4], Ls / 2) / Ls, s = (i) => c0 + ((c4 - c0) * i) / 4;
      const Q = q.map((_, i) => [q[0][0] + ex * s(i), q[0][1] + ey * s(i)]);
      for (let i = 0; i < 4; i++) body += `<path d="M${ptS(Q[i])}L${ptS(Q[i + 1])}" stroke-width="${Math.max(1, r[i] + r[i + 1]).toFixed(1)}"/>`;
    }
    html += `<g class="v3-body">${body}</g>`;
    // de longe para perto: a ligação com o pai, o osso e a bolinha
    const hits = [];
    bones.sort((a, b) => depthOf(B, b.piv) - depthOf(B, a.piv));
    let links = '', sticks = '', dots = '';
    for (const o of bones) {
      const par = o.b.parent && byName.get(o.b.parent);
      if (par) links += seg3(B, par.piv, o.piv);
      const s = seg3(B, o.piv, o.tip);
      if (s) sticks += `<path d="${s}"/>`;
      const q = pr(o.piv), qt = pr(o.tip);
      if (!q) continue;
      const on = o.b.name === VW.chosen || o.b.name === VW.hover, dep = V.depth.get(o.b.name);
      dots += `<circle class="v3-dot ${srcClass(dep ? dep.from : '')}${on ? ' on' : ''}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${on ? 6 : 4.5}"/>`;
      if (on) dots += `<text class="v3-bname" x="${(q[0] + 9).toFixed(1)}" y="${(q[1] - 7).toFixed(1)}">${esc(o.b.name)}</text>`;
      hits.push({ name: o.b.name, line: o.b.line, q, qt, d: depthOf(B, o.piv) });
    }
    html += `<path class="v3-link" d="${links}"/><g class="v3-bone">${sticks}</g>${dots}`;
    // os anéis do osso escolhido (docs/planos/posar-em-3d.md, etapa 3): com uma animação no player, parado, três
    // anéis em volta do pivô, cada um no plano do giro dele, no espaço do pai: o giro (azul, em volta do eixo z do
    // osso), o pitch (vermelho, o eixo x depois do yaw) e o yaw (verde, o eixo de pé do pai). Arrastar um anel muda
    // aquele ângulo (é a ordem da conta do js/views.js: yaw · pitch · giro). Num jogo de plataforma, o giro e o pitch
    // são o mesmo eixo: fica o pitch
    VW.rings = [];
    const can = VW.ban && Wf && !st.playing && A.pose3 && A.pose3.ctx(), ch0 = VW.chosen && byName.get(VW.chosen);
    if (can && ch0) {
      const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], D = Math.PI / 180;
      const mvv = (Mx, v) => [0, 1, 2].map((i) => Mx[i][0] * v[0] + Mx[i][1] * v[1] + Mx[i][2] * v[2]);
      const mmm = (X, Y) => X.map((r) => [0, 1, 2].map((j) => r[0] * Y[0][j] + r[1] * Y[1][j] + r[2] * Y[2][j]));
      const rX = (d) => { const c = Math.cos(d * D), s = Math.sin(d * D); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
      const rY = (d) => { const c = Math.cos(d * D), s = Math.sin(d * D); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
      const tv = A.pose3.vals(ch0.b.name), par = ch0.b.parent && Wf.get(ch0.b.parent), PQ = par ? par.Q : I3;
      const axes = [['yaw', mvv(PQ, [0, 1, 0])], ['pitch', mvv(mmm(PQ, rY(tv.yaw || 0)), [1, 0, 0])]];
      if (V.main !== 'right') axes.push(['rot', mvv(mmm(PQ, mmm(rY(tv.yaw || 0), rX(tv.pitch || 0))), [0, 0, 1])]);
      const R = (34 * cam.dist) / cam.F, c = pr(ch0.piv);
      let rings = '';
      for (const [k, ax0] of axes) {
        const ax = unit(ax0);
        if (!ax || !c) continue;
        const e1 = unit(cross(ax, Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), e2 = cross(ax, e1);
        const pts = [];
        for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2, p = [0, 1, 2].map((j) => ch0.piv[j] + R * (Math.cos(t) * e1[j] + Math.sin(t) * e2[j])); const q = pr(p); if (q) pts.push(q); }
        if (pts.length < 10) continue;
        const ring = { k, ax, e1, e2, piv: ch0.piv, R, c, pts, bone: ch0.b.name };
        VW.rings.push(ring);
        rings += `<path class="v3-ring v3-ring-${k}${VW.ringHot === k ? ' on' : ''}" d="M${pts.map(ptS).join('L')}Z"/>`;
      }
      html += `<g class="v3-rings">${rings}</g>`;
    }
    VW.hits = hits;
    // o caminho da ponta do osso escolhido
    const ch = VW.chosen && byName.get(VW.chosen), ws = ch && worldsOf();
    if (ch && ws && ws.length > 1) {
      const pts = ws.map((Wq) => at(Wq.get(ch.b.name), add(ch.P, ch.d.u, ch.d.L)));
      let path = '';
      for (let i = 0; i < pts.length; i++) if (i + 1 < pts.length || VW.ban.loop) path += seg3(B, pts[i], pts[(i + 1) % pts.length]);
      let marks = '';
      pts.forEach((p, i) => {
        const q = pr(p);
        if (!q) return;
        const now = i === VW.frame;
        marks += `<circle class="v3-pdot${now ? ' now' : ''}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${now ? 5 : 3}"/><text class="v3-pnum" x="${(q[0] + 6).toFixed(1)}" y="${(q[1] + 4).toFixed(1)}">${i}</text>`;
      });
      html += `<path class="v3-path" d="${path}"/>${marks}`;
    }
    camSvg.innerHTML = html;
  }
  // o osso no ponto da tela: a bolinha mais perto (até 10 px), senão o traço do osso (até 5 px); empate, o mais perto
  function boneAt(sx, sy) {
    if (!VW) return null;
    let best = null, bd = Infinity;
    for (const h of VW.hits) {
      let d = Math.hypot(h.q[0] - sx, h.q[1] - sy);
      if (d > 10 && h.qt) {
        const ex = h.qt[0] - h.q[0], ey = h.qt[1] - h.q[1], L2 = ex * ex + ey * ey, t = L2 > 1e-6 ? clamp(((sx - h.q[0]) * ex + (sy - h.q[1]) * ey) / L2, 0, 1) : 0;
        const ds = Math.hypot(h.q[0] + ex * t - sx, h.q[1] + ey * t - sy);
        d = ds <= 5 ? 10 + ds : Infinity;
      }
      if (d === Infinity || d > 15) continue;
      // o mais perto de quem olha ganha nos empates (as bolinhas foram desenhadas de longe para perto)
      if (d < bd - 0.5 || (Math.abs(d - bd) <= 0.5 && h.d < best.d)) { bd = d; best = h; }
    }
    return best;
  }
  // o anel no ponto da tela (até 6 px do traço dele), ou null
  function ringAt(sx, sy) {
    if (!VW || !VW.rings || !VW.rings.length) return null;
    let best = null, bd = 6;
    for (const r of VW.rings) for (let i = 0; i + 1 < r.pts.length; i++) {
      const a = r.pts[i], b = r.pts[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey;
      const t = L2 > 1e-9 ? clamp(((sx - a[0]) * ex + (sy - a[1]) * ey) / L2, 0, 1) : 0, d = Math.hypot(a[0] + ex * t - sx, a[1] + ey * t - sy);
      if (d < bd) { bd = d; best = r; }
    }
    return best;
  }
  // o ângulo (graus) do ponto da tela no plano do anel, em volta do eixo dele (de e1 para e2, a mão direita). De
  // perfil (o anel quase uma linha), o arraste anda ao longo da linha
  function ringAngle(r, B, sx, sy, grab) {
    const p = (a) => project(B, a[0], a[1], a[2]), c = p(r.piv), at = (e) => { const q = p([0, 1, 2].map((j) => r.piv[j] + r.R * e[j])); return q ? [q[0] - c[0], q[1] - c[1]] : [0, 0]; };
    const s1 = at(r.e1), s2 = at(r.e2), det = s1[0] * s2[1] - s1[1] * s2[0], mx = sx - c[0], my = sy - c[1];
    const rs = Math.max(Math.hypot(...s1), Math.hypot(...s2), 1);
    if (Math.abs(det) > 0.12 * rs * rs) {
      const a = (mx * s2[1] - my * s2[0]) / det, b = (s1[0] * my - s1[1] * mx) / det;
      return { deg: Math.atan2(b, a) / (Math.PI / 180), flat: false };
    }
    // de perfil: a tangente no ponto em que o anel foi pego, em pixels por grau
    const g = grab || { a: 0 }, t = g.a * (Math.PI / 180), tx = -Math.sin(t) * s1[0] + Math.cos(t) * s2[0], ty = -Math.sin(t) * s1[1] + Math.cos(t) * s2[1], tl = Math.hypot(tx, ty) || 1;
    return { deg: g.a + ((mx * tx + my * ty) / tl / rs) / (Math.PI / 180), flat: true };
  }
  // O que um osso mexe (docs/planos/osso-que-nao-muda.md): as peças dele em cada vista desenhada (as das camadas
  // view= dela; as das camadas sem view=, na principal) e os ossos filhos, com as peças deles. Guardado por modelo
  function bonePieces(m, name) {
    const memo = m._bonePieces || (m._bonePieces = new Map());
    if (memo.has(name)) return memo.get(name);
    const V = m.views, sub = [], walk = (n) => { for (const b of m.bones.values()) if (b.parent === n) { sub.push(b.name); walk(b.name); } };
    walk(name);
    const per = new Map(V.drawn.map((v) => [v, 0])), subs = new Set(sub);
    let own = 0, kids = 0;
    for (const el of m.elements) {
      if (el.vclone || !el.layer || el.layer.guide) continue;
      if (el.bone === name) { own++; const v = el.layer.view || V.main; if (per.has(v)) per.set(v, per.get(v) + 1); } else if (subs.has(el.bone)) kids++;
    }
    const r = { per, own, sub, kids };
    memo.set(name, r);
    return r;
  }
  // o texto da barra: as peças de cada vista, ou, sem peças, os filhos que ele mexe
  function piecesText(m, name) {
    const V = m.views, r = bonePieces(m, name);
    if (r.own) return `peças: ${[...r.per].map(([v, n]) => `${viewName(v, V)} ${n}`).join(', ')}`;
    if (!r.sub.length) return 'sem peças e sem filhos: girá-lo não muda o desenho';
    return `sem peças: mexe nos filhos (${r.sub.slice(0, 4).join(', ')}${r.sub.length > 4 ? ', …' : ''}: ${r.kids} peça${r.kids === 1 ? '' : 's'})`;
  }
  // no arraste de um anel: as vistas em que o osso segue uma key … view= desta animação (lá a pose 3D não aparece),
  // e, quando nada do osso e dos filhos está à mostra neste quadro, isso
  function dragNotes(bone) {
    const m = VW.m, V = VW.V, notes = [], vks = VW.ban && VW.ban.viewKeys;
    if (vks) for (const [v, vk] of vks) if (vk.tracks.has(bone) && V.drawn.includes(v)) notes.push(`${viewName(v, V)}, segue a key … view=${v}${vk.a && vk.a.key === 'expr' ? ` (o expr ${vk.a.text})` : ''}: lá não muda`);
    const set = new Set([bone, ...bonePieces(m, bone).sub]);
    let shown = 0;
    for (const v of V.drawn) { const pose = A.viewPose && A.viewPose(v); if (pose) S.eachShown(m, pose, {}, (el) => { if (set.has(el.bone)) shown++; }); }
    if (!shown) notes.push(`nada à mostra segue ${bone} neste quadro`);
    return notes;
  }
  function hoverBone(h) {
    const name = h ? h.name : null;
    if (name !== VW.hover) { VW.hover = name; render(); }
    if (!h) { info.hidden = true; return; }
    const V = VW.V, dep = V.depth.get(name), aim = V.aim.get(name), z = dep ? (dep.z !== undefined ? dep.z : dep.lat - V.rootX) : 0;
    info.textContent = `osso ${name} · ${V.main === 'right' ? 'de lado a lado' : 'profundidade'} ${fmtN(z)} (${dep ? dep.from : '?'})${aim ? ` · aponta: ${aim}` : ''} · linha ${h.line + 1} · ${piecesText(VW.m, name)} · clique escolhe`;
    info.hidden = false;
  }
  function chooseBone(h) {
    VW.chosen = h ? h.name : null;
    if (h && h.line >= 0 && st.caret.line !== h.line) A.editor.reveal(h.line, 0);
    render();
    if (litIn.checked) schedule();
  }
  function clear() {
    for (const p of pieces) { p.cv.width = 0; p.cv.remove(); }
    pieces = [];
    lays = [];
    if (bg) { bg.cv.width = 0; bg.cv.remove(); bg = null; }
    space.querySelectorAll('.v3-frame').forEach((f) => f.remove());
    labelBox.textContent = '';
    built = null;
    hot = null;
    VW = null;
  }
  // (girando um osso pelos anéis, o teste também: as placas e o boneco acompanham o arraste)
  const testing = () => !!(A.pose3 && A.pose3.testing());
  const buildKey = () => [st.anim, st.frame, st.show.guides, st.variant, hiddenVer, quantK(), testing() ? JSON.stringify([...st.bt.vals]) : '', views && litIn.checked && VW ? VW.chosen || '' : ''].join('|');

  // as molduras (o papel de cada camada) e os nomes, com o olho
  function makeFrames() {
    space.querySelectorAll('.v3-frame').forEach((f) => f.remove());
    labelBox.textContent = '';
    const P = dims.paper;
    const add = (lay, name, n, key) => {
      const f = document.createElement('div');
      f.className = 'v3-frame';
      f.style.width = `${P.w}px`;
      f.style.height = `${P.h}px`;
      space.appendChild(f);
      const l = document.createElement('div');
      l.className = 'v3-label' + (lay.eye ? '' : ' off');
      l.innerHTML = `<button type="button" class="v3-eye" data-key="${esc(key)}" title="${lay.eye ? 'Esconder' : 'Mostrar'} só aqui na vista 3D (${film ? 'o filme' : 'o desenho'} não muda)">${lay.eye ? EYE : EYE_OFF}</button><span></span>`;
      l.querySelector('span').textContent = n === null ? name : `${name} · ${n}`;
      labelBox.appendChild(l);
      lay.frame = f;
      lay.label = l;
    };
    add(bg, 'fundo', null, BG);
    for (const lay of lays) add(lay, lay.name, film ? null : !lay.eye ? '—' : lay.whole ? `${lay.whole} numa peça` : lay.pieces.length, lay.key);
  }
  labelBox.addEventListener('click', (e) => {
    const b = e.target.closest('.v3-eye');
    if (!b) return;
    const k = b.dataset.key;
    if (hidden.has(k)) hidden.delete(k); else hidden.add(k);
    hiddenVer++;
    rebuild();
  });
  labelBox.addEventListener('mousedown', (e) => e.preventDefault());

  // ---------- a câmera ----------
  // A câmera fica a D do alvo, na direção dir (yaw gira em volta do eixo de cima, pitch sobe). r e u são a direita e
  // o "para baixo" da tela; f é para onde ela olha. x vai para a direita, y para baixo e z sai da tela (as camadas de
  // cima ficam mais perto de quem olha de frente).
  function layoutZ() {
    if (film) return layoutFilm();
    let z = 0;
    lays.forEach((lay, i) => {
      if (i) z += cam.gap;
      lay.z = z;
      lay.pieces.forEach((p, j) => { if (j) z += cam.gapF; p.z = z; });
    });
    if (bg) bg.z = lays.length ? -Math.max(cam.gap, cam.gapF) : 0;
    return { z0: bg ? bg.z : 0, z1: z };
  }
  // No filme, o olho da câmera fica em z = E, olhando para o plano da ação (z = 0). A placa na profundidade d fica a
  // Z = E·d^gamma do olho (gamma 1: as distâncias de verdade), crescida Z/E em volta do meio do quadro: assim, vista do
  // olho, ela cai em cima do quadro. As placas da mesma profundidade se afastam gap umas das outras, em direção à câmera
  // (no máximo até a metade do caminho para a próxima); as da tela (screen) ficam na metade do caminho entre o olho e a
  // placa mais perto; o fundo, atrás da mais longe.
  function layoutFilm() {
    const E = dims.E, P = dims.paper, Zof = (d) => E * Math.pow(d, cam.gamma);
    const set = (l, Z) => { l.Z = Z; l.s = Z / E; l.z = E - Z; l.o = [(P.w / 2) * (1 - l.s), (P.h / 2) * (1 - l.s)]; for (const p of l.pieces || []) p.z = l.z; };
    const far = lays.filter((l) => !l.screen), near = lays.filter((l) => l.screen), runs = [];
    for (const l of far) { const r = runs[runs.length - 1]; if (r && r.d === l.d) r.list.push(l); else runs.push({ d: l.d, list: [l] }); }
    runs.forEach((r, j) => {
      const Zd = Zof(r.d), nx = runs[j + 1], lim = nx ? (Zd + Zof(nx.d)) / 2 : Zd / 2;
      const step = r.list.length > 1 ? Math.min(cam.gap, (Zd - lim) / r.list.length) : 0;
      r.list.forEach((l, n) => set(l, Zd - n * step));
    });
    const Zn = far.length ? Math.min(...far.map((l) => l.Z)) : E, Zs = 0.5 * Math.min(Zn, E);
    const stepS = near.length > 1 ? Math.min(cam.gap, Zs / (2 * near.length)) : 0;
    near.forEach((l, n) => set(l, Zs - n * stepS));
    const Zf = far.length ? Math.max(...far.map((l) => l.Z)) : E;
    if (bg) set(bg, Zf + Math.max(cam.gap, 0.04 * E));
    return { z0: bg ? bg.z : E - Zf, z1: E };
  }
  // c: a câmera (cam, ou uma de mentira para as contas dos jeitos de olhar)
  function basis(c) {
    c = c || cam;
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const dir = [sy * cp, -sp, cy * cp], r = [cy, 0, -sy];
    const u = [dir[1] * r[2] - dir[2] * r[1], dir[2] * r[0] - dir[0] * r[2], dir[0] * r[1] - dir[1] * r[0]];
    const f = [-dir[0], -dir[1], -dir[2]];
    const zz = views ? { z0: 0, z1: 0 } : layoutZ(), P = dims.paper, D = c.dist;
    // no filme, o alvo fica no plano da ação: de frente, sem pan e com dist = E, a câmera de olhar é o olho do filme;
    // nas Vistas em 3D, na raiz (o eixo em volta do qual as vistas giram), na altura do meio do papel
    const T = film ? [P.w / 2 + c.pan[0], P.h / 2 + c.pan[1], c.pan[2]]
      : views && VW ? [VW.V.rootX + c.pan[0], P.y + P.h / 2 + c.pan[1], c.pan[2]]
        : [P.x + P.w / 2 + c.pan[0], P.y + P.h / 2 + c.pan[1], (zz.z0 + zz.z1) / 2 + c.pan[2]];
    const C = [T[0] + D * dir[0], T[1] + D * dir[1], T[2] + D * dir[2]];
    // o meio da vista fica no espaço abaixo da barrinha de cima
    return { r, u, f, C, T, dir, F: c.F, cx: space.clientWidth / 2, cy: (TOP + space.clientHeight) / 2 };
  }
  // A matriz que leva um ponto (u, v) da peça (em pixels do desenho, a partir do canto x, y, na altura z) para a
  // tela, com a perspectiva: X/W, Y/W. É a matrix3d do CSS (a linha do z fica parada, para ela ter inversa).
  // s: a peça crescida s vezes (as placas do filme)
  function matOf(B, x, y, z, s) {
    const o = [x - B.C[0], y - B.C[1], z - B.C[2]], F = B.F, { r, u, f, cx, cy } = B;
    const w3 = dot(f, o);
    if (w3 <= 0) return null;
    const M = [F * r[0] + cx * f[0], F * r[1] + cx * f[1], F * dot(r, o) + cx * w3,
      F * u[0] + cy * f[0], F * u[1] + cy * f[1], F * dot(u, o) + cy * w3,
      f[0], f[1], w3];
    if (s && s !== 1) for (const i of [0, 1, 3, 4, 6, 7]) M[i] *= s;
    for (let i = 0; i < 9; i++) M[i] /= w3;
    return M;
  }
  const css3d = (M) => `matrix3d(${M[0]},${M[3]},0,${M[6]},${M[1]},${M[4]},0,${M[7]},0,0,1,0,${M[2]},${M[5]},0,${M[8]})`;
  // os quatro cantos têm de estar na frente da câmera (e não colados nela)
  function inFront(M, w, h) {
    const near = 0.05;
    return M[8] > near && M[6] * w + M[8] > near && M[7] * h + M[8] > near && M[6] * w + M[7] * h + M[8] > near;
  }
  function project(B, x, y, z) {
    const q = [x - B.C[0], y - B.C[1], z - B.C[2]], d = dot(q, B.f);
    if (d <= 1e-6) return null;
    return [B.cx + B.F * dot(q, B.r) / d, B.cy + B.F * dot(q, B.u) / d];
  }
  // o quanto a vista está de lado (0: de frente, 1: girada mais de uns 8 graus)
  const sideOf = (B) => clamp((Math.acos(clamp(B.dir[2], -1, 1)) / DEG - 1.5) / 6, 0, 1);
  // os cantos do quadro na placa l
  const quadOf = (l) => { const P = dims.paper; return [[0, 0], [P.w, 0], [P.w, P.h], [0, P.h]].map((c) => [l.o[0] + c[0] * l.s, l.o[1] + c[1] * l.s, l.z]); };
  // A câmera do filme: a pirâmide do olho até o quadro na placa mais longe, o quadro no plano da ação e, de frente, o
  // que fica fora do quadro escurecido (assim, Da câmera é o quadro do player).
  function drawCam(B, side) {
    if (!film) { if (camSvg.firstChild) camSvg.textContent = ''; return; }
    const P = dims.paper, E = dims.E, near = 1, w = space.clientWidth, h = space.clientHeight;
    const depth = (a) => dot([a[0] - B.C[0], a[1] - B.C[1], a[2] - B.C[2]], B.f);
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const pt = (q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    const seg = (a, b) => {
      const da = depth(a), db = depth(b);
      if (da < near && db < near) return '';
      if (da < near) a = mix(a, b, (near - da) / (db - da));
      else if (db < near) b = mix(b, a, (near - db) / (da - db));
      const p = project(B, a[0], a[1], a[2]), q = project(B, b[0], b[1], b[2]);
      return p && q ? `M${pt(p)}L${pt(q)}` : '';
    };
    const act = [[0, 0, 0], [P.w, 0, 0], [P.w, P.h, 0], [0, P.h, 0]], far = bg ? quadOf(bg) : act, eye = [P.w / 2, P.h / 2, E];
    let html = '';
    if (side < 0.995) {
      const q = act.map((c) => (depth(c) > near ? project(B, c[0], c[1], c[2]) : null));
      if (q.every(Boolean)) html += `<path class="v3-matte" style="opacity:${(1 - side).toFixed(3)}" d="M0 0H${w}V${h}H0Z M${q.map(pt).join('L')}Z"/>`;
    }
    if (side > 0.005 && framesIn.checked) {
      let rays = '', frame = '';
      for (let i = 0; i < 4; i++) { rays += seg(eye, far[i]) + seg(far[i], far[(i + 1) % 4]); frame += seg(act[i], act[(i + 1) % 4]); }
      const e = depth(eye) > near ? project(B, eye[0], eye[1], eye[2]) : null;
      html += `<g style="opacity:${side.toFixed(3)}"><path class="v3-ray" d="${rays}"/><path class="v3-act" d="${frame}"/>${e ? `<circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="4"/><text x="${(e[0] + 8).toFixed(1)}" y="${(e[1] + 4).toFixed(1)}">câmera</text>` : ''}</g>`;
    }
    camSvg.innerHTML = html;
  }

  function render() {
    if (!open || !dims || !space.clientWidth) return;
    if (views) { renderViews(); return; }
    const B = basis(), P = dims.paper;
    space.style.setProperty('--v3px', `${(cam.dist / cam.F).toFixed(3)}px`);
    // o canto (x, y) da placa l (no desenho, s = 1 e sem deslocar)
    const mat = (l, x, y, z) => matOf(B, l.o[0] + x * l.s, l.o[1] + y * l.s, z, l.s);
    const place = (el, M, w, h) => {
      const ok = !!M && inFront(M, w, h);
      el.style.visibility = ok ? '' : 'hidden';
      if (ok) el.style.transform = css3d(M);
      return ok;
    };
    // a ordem de pintura: os planos mais longe da câmera primeiro (todos são paralelos, então basta o z)
    const list = [];
    if (bg) { bg.M = mat(bg, P.x, P.y, bg.z); bg.vis = bg.eye && place(bg.cv, bg.M, P.w, P.h); list.push({ el: bg.cv, z: bg.z, n: -2 }); }
    let n = 0;
    for (const lay of lays) {
      const M = mat(lay, P.x, P.y, lay.z);
      if (lay.frame) {
        place(lay.frame, M, P.w, P.h);
        if (film) lay.frame.style.borderWidth = `${(cam.dist / cam.F / lay.s).toFixed(3)}px`;
        list.push({ el: lay.frame, z: lay.z, n: n - 0.5 });
      }
      for (const p of lay.pieces) {
        p.M = mat(lay, p.box.x, p.box.y, p.z);
        p.vis = place(p.cv, p.M, p.cw, p.ch);
        p.n = n;
        list.push({ el: p.cv, z: p.z, n: n++, p });
      }
    }
    if (bg && bg.frame) { place(bg.frame, bg.M, P.w, P.h); list.push({ el: bg.frame, z: bg.z, n: -1 }); }
    const cz = B.C[2];
    list.sort((a, b) => Math.abs(b.z - cz) - Math.abs(a.z - cz) || a.n - b.n);
    order = [];
    list.forEach((it, i) => { it.el.style.zIndex = String(i + 1); if (it.p) order.push(it.p); });
    // as molduras e os nomes aparecem quando as camadas se afastam (no filme, quando a vista sai de frente)
    const side = film ? sideOf(B) : 0;
    const sep = Math.max(cam.gap, cam.gapF), fo = framesIn.checked ? (film ? side : clamp(sep / (0.02 * dims.size), 0, 1)) : 0;
    space.style.setProperty('--v3frame', fo.toFixed(3));
    labelBox.hidden = fo < 0.05;
    if (!labelBox.hidden) {
      // cada nome no canto do papel da camada; os que cairiam em cima de outro (mais perto da câmera) ficam
      // escondidos até as camadas se afastarem mais
      const all = [bg, ...lays].filter((l) => l && l.label).sort((a, b) => Math.abs(a.z - cz) - Math.abs(b.z - cz));
      const taken = [];
      for (const lay of all) {
        const q = project(B, lay.o[0] + P.x * lay.s, lay.o[1] + P.y * lay.s, lay.z), l = lay.label;
        if (!lay.lw) lay.lw = l.offsetWidth || 80;
        const r = q && { x: Math.round(q[0]), y: Math.round(q[1]) - 22, w: lay.lw, h: 20 };
        const ok = !!r && r.y > TOP - 4 && !taken.some((t) => r.x < t.x + t.w + 2 && t.x < r.x + r.w + 2 && r.y < t.y + t.h + 1 && t.y < r.y + r.h + 1);
        l.style.visibility = ok ? '' : 'hidden';
        if (!ok) continue;
        l.style.transform = `translate(${r.x}px, ${r.y}px)`;
        taken.push(r);
      }
      labelBox.style.opacity = fo.toFixed(3);
    }
    drawCam(B, side);
    showZoom();
    if (document.activeElement !== gapIn) gapIn.value = String(Math.round(cam.gap));
    if (document.activeElement !== gapFIn) gapFIn.value = String(Math.round(cam.gapF));
  }
  function showZoom() {
    const z = $('zoomPct');
    if (!z || !dims) return;
    const t = Math.round((cam.F / cam.dist) * 100) + '%';
    if (z.textContent !== t) z.textContent = t;
  }

  // ---------- os jeitos de olhar (com uma passagem suave) ----------
  function fitF(rotated) {
    const P = dims.paper, w = space.clientWidth || 800, h = Math.max(80, (space.clientHeight || 600) - TOP);
    return dims.D * Math.min((w * 0.86) / P.w, (h * 0.86) / P.h) * (rotated ? 0.78 : 1);
  }
  // No filme: de fora, girado yaw e pitch, de longe o bastante para a pilha inteira (e o olho) caber na vista
  function fitStage(yaw, pitch) {
    const zz = layoutZ(), L = Math.max(1, zz.z1 - zz.z0);
    const t = { yaw, pitch, pan: [0, 0, (zz.z0 + zz.z1) / 2], dist: Math.max(dims.E, 1.4 * L), F: 1 };
    const P = dims.paper, pts = [[P.w / 2, P.h / 2, dims.E]];
    for (const l of [bg, ...lays]) if (l) pts.push(...quadOf(l));
    return fitPts(t, pts);
  }
  // a câmera t (já girada) com o pan e a lente que põem os pontos pts no meio da vista, cabendo
  function fitPts(t, pts) {
    const w = space.clientWidth || 800, h = Math.max(80, (space.clientHeight || 600) - TOP);
    // duas passadas para pôr o meio do que se vê no meio da vista; a terceira acha a lente
    for (let pass = 0; pass < 3; pass++) {
      const B = basis(t);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of pts) {
        const q = project(B, p[0], p[1], p[2]);
        if (!q) continue;
        x0 = Math.min(x0, q[0] - B.cx); x1 = Math.max(x1, q[0] - B.cx);
        y0 = Math.min(y0, q[1] - B.cy); y1 = Math.max(y1, q[1] - B.cy);
      }
      if (!(x1 > x0 && y1 > y0)) break;
      if (pass < 2) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; for (let i = 0; i < 3; i++) t.pan[i] += (mx * B.r[i] + my * B.u[i]) * t.dist; }
      else t.F = Math.min((w * 0.86) / (x1 - x0), (h * 0.86) / (y1 - y0));
    }
    return t;
  }
  // Nas Vistas em 3D: de fora (um pouco de lado, entre a frente e a vista de lado, e de cima), de cima, alinhada com
  // uma vista desenhada (só a placa dela aparece; Ctrl+0 é a principal) ou com a câmera do jogo (a inclinação do
  // tilt=, na vista que o player está tocando). De fora e de cima, a lente cabe as placas que aparecem e o chão.
  function presetViews(name) {
    const V = VW && VW.V;
    if (!V) return {};
    const align = (v, pitch) => ({ yaw: -V.ang[v] * DEG, pitch: pitch || 0, F: fitF(false), pan: [0, 0, 0], dist: dims.D, solo: v });
    if (name === 'front') return align(V.main);
    if (name.startsWith('view:')) return align(name.slice(5));
    if (name === 'game') {
      const an = st.anim && VW.m.animMap.get(st.anim), v = an && (an.view || W.views.dirOf(an.name));
      return align(v && V.ang[v] !== undefined ? v : V.main, V.tilt * DEG);
    }
    solo = null;
    const yaw = name === 'top' ? 0 : V.main === 'right' ? -60 * DEG : -40 * DEG, pitch = name === 'top' ? 89.9 * DEG : 18 * DEG;
    const t = { yaw, pitch, pan: [0, 0, 0], dist: dims.D, F: 1 }, G = viewGeo(), P = dims.paper, pts = [];
    // o chão e as placas que aparecem dali
    for (const x of [-1, 1]) for (const z of [-1, 1]) pts.push([V.rootX + x * G.g, V.floor, z * G.g]);
    const sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(pitch), dir = [sy * cp, -Math.sin(pitch), cy * cp];
    for (const v of V.drawn) {
      const pl = plateOf(v, G);
      if (!platesIn.checked || plateAlpha(v, dir) <= 0) continue;
      for (const [u, w] of [[0, 0], [P.w, 0], [P.w, P.h], [0, P.h]]) pts.push([pl.P0[0] + u * pl.ax[0], pl.P0[1] + w * pl.ay[1], pl.P0[2] + u * pl.ax[2]]);
    }
    return Object.assign(fitPts(t, pts), { solo: null });
  }
  function presetOf(name) {
    if (views) return presetViews(name);
    if (film) {
      if (name === 'front') return { yaw: 0, pitch: 0, F: fitF(false), pan: [0, 0, 0], dist: dims.E };
      if (name === 'out' || name === 'explode') return fitStage(38 * DEG, 16 * DEG);
      if (name === 'side') return fitStage(72 * DEG, 6 * DEG);
      return {};
    }
    const size = dims.size, nl = lays.length, np = lays.reduce((s, l) => s + l.pieces.length, 0);
    const gaps = () => (nl > 1
      ? { gap: clamp((0.9 * size) / nl, 0.03 * size, 0.12 * size), gapF: 0 }
      : { gap: 0.06 * size, gapF: clamp((0.6 * size) / Math.max(1, np), 2, 0.12 * size) });
    const max = size / 4;
    const cap = (o) => { if (o.gap !== undefined) o.gap = Math.min(o.gap, max); if (o.gapF !== undefined) o.gapF = Math.min(o.gapF, max); return o; };
    if (name === 'explode') return cap(Object.assign({ yaw: 45 * DEG, pitch: 18 * DEG, F: fitF(true), pan: [0, 0, 0] }, gaps()));
    if (name === 'side') return cap(Object.assign({ yaw: 68 * DEG, pitch: 6 * DEG, F: fitF(true), pan: [0, 0, 0] }, cam.gap || cam.gapF ? {} : gaps()));
    if (name === 'front') return { yaw: 0, pitch: 0, F: fitF(false), pan: [0, 0, 0] };
    if (name === 'join') return { yaw: 0, pitch: 0, F: fitF(false), pan: [0, 0, 0], gap: 0, gapF: 0 };
    return {};
  }
  function go(name, ms) {
    if (!dims) return;
    stopAnim();
    // o giro volta para perto de zero antes (para não dar voltas inteiras)
    cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw));
    const to = presetOf(name), from = { yaw: cam.yaw, pitch: cam.pitch, F: cam.F, dist: cam.dist, pan: cam.pan.slice(), gap: cam.gap, gapF: cam.gapF };
    // pelo caminho mais curto (a esquerda, a 270°, fica a -90°)
    if (to.yaw !== undefined) to.yaw = from.yaw + Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
    if (to.solo !== undefined) solo = to.solo;
    const dur = ms === undefined ? 950 : ms, t0 = performance.now();
    const step = () => {
      const t = dur ? clamp((performance.now() - t0) / dur, 0, 1) : 1, s = smooth(t);
      for (const k of ['yaw', 'pitch', 'gap', 'gapF']) if (to[k] !== undefined) cam[k] = from[k] + (to[k] - from[k]) * s;
      // o zoom anda em escala (multiplicando), como o olho espera
      if (to.F !== undefined) cam.F = from.F * Math.pow(to.F / from.F, s);
      if (to.dist !== undefined) cam.dist = from.dist * Math.pow(to.dist / from.dist, s);
      if (to.pan) cam.pan = from.pan.map((v, i) => v + (to.pan[i] - v) * s);
      render();
      if (t < 1) anim = requestAnimationFrame(step); else { anim = 0; afterZoom(); }
    };
    if (!dur) step(); else anim = requestAnimationFrame(step);
  }
  function stopAnim() { if (anim) cancelAnimationFrame(anim); anim = 0; }
  root.querySelector('.v3-bar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) go(b.dataset.go);
  });
  root.querySelector('.v3-bar').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  root.querySelector('.v3-close').addEventListener('click', () => A.set3d(false));
  gapIn.addEventListener('input', () => { stopAnim(); cam.gap = +gapIn.value; render(); });
  gapFIn.addEventListener('input', () => { stopAnim(); cam.gapF = +gapFIn.value; render(); });
  framesIn.addEventListener('change', render);
  platesIn.addEventListener('change', render);
  litIn.addEventListener('change', () => schedule());
  distIn.addEventListener('input', () => { stopAnim(); cam.gamma = +distIn.value; render(); });

  // o zoom: no ponto (sx, sy) da tela, que fica parado
  function zoomAt(sx, sy, f) {
    if (!dims) return;
    stopAnim();
    const F2 = clamp(cam.F * f, cam.dist * 0.02, cam.dist * 32);
    const B = basis(), ox = sx - B.cx, oy = sy - B.cy, s = cam.dist * (1 / cam.F - 1 / F2);
    for (let i = 0; i < 3; i++) cam.pan[i] += (ox * B.r[i] + oy * B.u[i]) * s;
    cam.F = F2;
    render();
    afterZoom();
  }
  // parou de mexer no zoom: repinta as telas na resolução nova
  function afterZoom() {
    clearTimeout(resTimer);
    resTimer = setTimeout(() => { if (open && built && built.k !== quantK()) schedule(); }, 250);
  }

  // ---------- o mouse ----------
  function localXY(e) { const r = space.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function alphaAt(p, u, v) {
    if (!p.alpha) { const c = p.cv; p.alpha = { w: c.width, h: c.height, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }; }
    const a = p.alpha, k = p.k, rr = clamp(Math.round((2 * k * cam.dist) / cam.F / (p.lay.s || 1)), 0, 4);
    const px = Math.floor(u * k), py = Math.floor(v * k);
    let best = 0;
    for (let y = py - rr; y <= py + rr; y += rr || 1) for (let x = px - rr; x <= px + rr; x += rr || 1) {
      if (x < 0 || y < 0 || x >= a.w || y >= a.h) continue;
      best = Math.max(best, a.d[(y * a.w + x) * 4 + 3]);
    }
    return best;
  }
  // a peça no ponto da tela: da mais perto para a mais longe, onde a tela dela tem tinta
  function hitAt(sx, sy) {
    for (let i = order.length - 1; i >= 0; i--) {
      const p = order[i], M = p.M;
      // no filme, a placa sem linha e sem ator (os halos das lâmpadas) não pega o clique de quem está atrás
      if (!p.vis || !M || (dimFn && !dimFn(p)) || (film && p.line < 0 && !p.ac)) continue;
      const a1 = M[0] - sx * M[6], b1 = M[1] - sx * M[7], c1 = sx * M[8] - M[2];
      const a2 = M[3] - sy * M[6], b2 = M[4] - sy * M[7], c2 = sy * M[8] - M[5];
      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < 1e-12) continue;
      const u = (c1 * b2 - c2 * b1) / det, v = (a1 * c2 - a2 * c1) / det;
      if (u < 0 || v < 0 || u >= p.cw || v >= p.ch || M[6] * u + M[7] * v + M[8] <= 0) continue;
      if (alphaAt(p, u, v) > 16) { p.uv = [u, v]; return p; }
    }
    return null;
  }
  function setHot(p) {
    if (p === hot) return;
    if (hot) hot.cv.classList.remove('hot');
    hot = p;
    if (p) {
      p.cv.classList.add('hot');
      if (film) info.textContent = p.info;
      else {
        const kd = p.kid, what = kd ? `${kd.type}${kd.name ? ' ' + kd.name : ''}` : p.els[0].type;
        if (p.whole) info.textContent = `camada ${p.layer.name} · ${p.whole.size} linhas numa peça só (são peças demais para separar) · clique escolhe a forma`;
        else info.textContent = `${what} · camada ${p.layer.name}${p.line >= 0 ? ` · linha ${p.line + 1}` : ''}`;
      }
      info.hidden = false;
    } else info.hidden = true;
  }
  let drag = null, hoverRaf = 0, lastMove = null;
  space.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    if (e.button === 1) e.preventDefault();
    try { space.setPointerCapture(e.pointerId); } catch (err) { /* um toque já solto */ }
    stopAnim();
    const pan = !!st.space || e.button === 1 || st.tool === 'hand';
    if (st.space) st.space.panned = true;
    drag = { x: e.clientX, y: e.clientY, mode: pan ? 'pan' : st.tool === 'zoom' ? 'zoom' : 'orbit', moved: false, yaw: cam.yaw, pitch: cam.pitch, pan: cam.pan.slice(), B: basis() };
    if (pan) space.classList.add('grabbing');
    // um anel do osso escolhido: o arraste gira o osso (não a câmera)
    const q0 = !pan && views && VW ? localXY(e) : null, rg = q0 && ringAt(q0[0], q0[1]);
    if (rg && A.pose3.begin(rg.bone)) {
      const tv = A.pose3.vals(rg.bone), a0 = ringAngle(rg, drag.B, q0[0], q0[1]);
      drag.mode = 'ring';
      drag.ring = rg;
      drag.a0 = a0.deg;
      drag.prev = a0.deg;
      drag.turn = 0;
      drag.v = tv.v.slice();
      drag.val0 = rg.k === 'rot' ? tv.v[2] : tv[rg.k] || 0;
      drag.notes = dragNotes(rg.bone);
      info.textContent = `${rg.bone} · ${{ rot: 'giro', pitch: 'pitch', yaw: 'yaw' }[rg.k]} ${fmtN(drag.val0)}° · arraste em volta (Shift: de 15 em 15)${drag.notes.length ? ` · ${drag.notes.join(' · ')}` : ''}`;
      info.hidden = false;
    }
  });
  space.addEventListener('pointermove', (e) => {
    if (!drag) {
      lastMove = e;
      if (!hoverRaf) hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; if (lastMove && !drag) { const q = localXY(lastMove); if (views) { if (VW) { const rg = ringAt(q[0], q[1]), k = rg ? rg.k : null; if (k !== VW.ringHot) { VW.ringHot = k; render(); } if (rg) { info.textContent = `${rg.bone} · anel do ${{ rot: 'giro', pitch: 'pitch', yaw: 'yaw' }[rg.k]}: arraste em volta para girar (escreve a key ao soltar)`; info.hidden = false; } else hoverBone(boneAt(q[0], q[1])); } } else setHot(hitAt(q[0], q[1])); } });
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 3) {
      drag.moved = true;
      if (views) { if (VW && VW.hover) hoverBone(null); } else setHot(null);
      if (drag.mode === 'orbit') { space.classList.add('grabbing'); solo = null; }
    }
    if (!drag.moved) return;
    if (drag.mode === 'ring') {
      const q = localXY(e), r = drag.ring, a = ringAngle(r, drag.B, q[0], q[1], { a: drag.a0 }).deg;
      // sem pular uma volta: o ângulo anda desde o último ponto
      let da = a - drag.prev;
      while (da > 180) da -= 360;
      while (da < -180) da += 360;
      drag.turn += da;
      drag.prev = a;
      let val = drag.val0 + drag.turn;
      if (e.shiftKey) val = Math.round(val / 15) * 15;
      val = Math.round(val * 10) / 10;
      if (r.k === 'rot') { const v = drag.v.slice(); v[2] = val; A.pose3.set(r.bone, { v }); } else A.pose3.set(r.bone, { [r.k]: val });
      info.textContent = `${r.bone} · ${{ rot: 'giro', pitch: 'pitch', yaw: 'yaw' }[r.k]} ${fmtN(val)}° (${drag.turn >= 0 ? '+' : ''}${fmtN(val - drag.val0)})${drag.notes.length ? ` · ${drag.notes.join(' · ')}` : ''} · solte para escrever a key`;
      info.hidden = false;
      return;
    }
    if (drag.mode === 'orbit') {
      // arrastar para a direita gira o desenho para a direita (a câmera vai para a esquerda); nas Vistas em 3D, dá
      // para olhar de cima de tudo (o De cima)
      const pm = (views ? 89.9 : 85) * DEG;
      cam.yaw = drag.yaw - dx * 0.4 * DEG;
      cam.pitch = clamp(drag.pitch + dy * 0.4 * DEG, -pm, pm);
    } else if (drag.mode === 'pan') {
      const s = cam.dist / cam.F, B = drag.B;
      for (let i = 0; i < 3; i++) cam.pan[i] = drag.pan[i] - (dx * B.r[i] + dy * B.u[i]) * s;
    }
    render();
  });
  const endDrag = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    space.classList.remove('grabbing');
    if (d.mode === 'ring') { A.pose3.end(); info.hidden = true; return; }
    if (d.moved || !e || e.type === 'pointercancel') return;
    const q = localXY(e);
    if (d.mode === 'zoom') { zoomAt(q[0], q[1], e.altKey ? 0.8 : 1.25); return; }
    if (d.mode !== 'orbit') return;
    if (views) { if (VW) chooseBone(boneAt(q[0], q[1])); return; }
    const p = hitAt(q[0], q[1]);
    if (film) { if (p) pickPlate(p); return; }
    const line = p ? (p.whole ? lineIn(p) : p.line) : -1;
    if (line >= 0) A.pickLine(line, e.shiftKey);
    else if (!e.shiftKey) A.selectNone();
  };
  // na peça que é a camada inteira, a linha da forma de cima no ponto do clique (como o clique no desenho)
  let pickCtx = null;
  function lineIn(p) {
    const m = cur(), pose = A.pose(), x = p.box.x + p.uv[0], y = p.box.y + p.uv[1];
    const ctx = pickCtx || (pickCtx = document.createElement('canvas').getContext('2d'));
    ctx.lineJoin = ctx.lineCap = 'round';
    for (let i = p.items.length - 1; i >= 0; i--) {
      const it = p.items[i], el = it.el, g = S.geometry(m, pose, el);
      if (!g || !g.segs || !g.segs.length || !p.owner.has(el)) continue;
      const path = S.pathOf(g), open = el.type === 'stroke' || el.type === 'line';
      ctx.lineWidth = (open ? el.w || 1 : el.ink || 0) + 2;
      if ((!open && it.part !== 'ink' && ctx.isPointInPath(path, x, y)) || ctx.isPointInStroke(path, x, y)) return p.owner.get(el);
    }
    return -1;
  }
  space.addEventListener('pointerup', endDrag);
  space.addEventListener('pointercancel', endDrag);
  space.addEventListener('pointerleave', () => { if (drag) return; if (views) { if (VW && VW.hover) hoverBone(null); } else setHot(null); });
  space.addEventListener('wheel', (e) => {
    e.preventDefault();
    const q = localXY(e), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(q[0], q[1], Math.exp(-dy * 0.0015));
  }, { passive: false });
  function syncCursor() {
    space.dataset.tool = st.tool;
  }

  // ---------- a escolha e o painel Camadas ----------
  // No filme, clicar numa placa escolhe o ator (o painel Filme mostra ele) e leva o código à linha dele, ou à da camada
  // do palco. Uma cena de outro arquivo não tem linha aqui.
  function pickPlate(p) {
    if (p.ac && W.filmUi) W.filmUi.choose(p.ac.name);
    if (p.line >= 0 && st.caret.line !== p.line) A.editor.reveal(p.line, 0);
    syncSel();
  }
  function syncSel() {
    // nas Vistas em 3D, o osso escolhido segue o cursor do código (numa linha bone)
    if (views) {
      const name = VW && VW.lines.get(st.caret.line);
      if (name && name !== VW.chosen) { VW.chosen = name; if (dims) render(); if (litIn.checked) schedule(); }
      return;
    }
    if (film) {
      const ch = W.filmUi ? W.filmUi.chosen() : '';
      for (const p of pieces) p.cv.classList.toggle('sel', (!!p.ac && p.ac.name === ch) || (p.line >= 0 && p.line === st.caret.line));
      return;
    }
    const sel = new Set(A.selected());
    for (const p of pieces) p.cv.classList.toggle('sel', sel.has(p.line) || (p.lay.line >= 0 && sel.has(p.lay.line)) || (!!p.whole && [...sel].some((l) => p.whole.has(l))));
  }
  function applyDim() {
    if (views) return;
    for (const p of pieces) p.cv.classList.toggle('dim', !!dimFn && !dimFn(p));
    if (bg) bg.cv.classList.toggle('dim', !!dimFn);
  }
  const lpanel = $('layerPanel');
  if (lpanel) {
    lpanel.addEventListener('mouseover', (e) => {
      if (!open) return;
      const el = e.target.closest('.lp-el[data-line]'), ly = e.target.closest('.lp-layer[data-name]');
      if (el) { const line = +el.dataset.line; dimFn = (p) => p.line === line || (!!p.whole && p.whole.has(line)); } else if (ly) { const name = ly.dataset.name; dimFn = (p) => (p.layer ? p.layer.name === name : !!p.layerNames && p.layerNames.includes(name)); } else dimFn = null;
      applyDim();
    });
    lpanel.addEventListener('mouseleave', () => { if (!dimFn) return; dimFn = null; applyDim(); });
  }

  // ---------- quando repintar ----------
  // O desenho mudou (código, quadro do player, chaves): as telas são pintadas de novo, no máximo na metade do tempo
  // (se pintar custa 80 ms, espera 80 ms antes da próxima; tocando, a vista pula quadros em vez de travar).
  function schedule() {
    if (timer) return;
    const wait = Math.max(0, busyUntil - performance.now());
    timer = setTimeout(() => requestAnimationFrame(() => { timer = 0; rebuild(); }), wait);
  }
  function rebuild() {
    if (!open) return;
    const t0 = performance.now();
    build();
    render();
    busyUntil = performance.now() + (performance.now() - t0);
  }
  A.on('draw', () => {
    if (!open) return;
    syncSel();
    if (!built || built.m !== cur() || built.key !== buildKey()) schedule();
  });
  // no filme, as distâncias começam apertadas quando a mais longe passa de 4 vezes a mais perto
  function gammaFor() {
    const ds = lays.filter((l) => !l.screen && l.d > 0).map((l) => l.d), r = Math.max(1, ...ds) / Math.min(1, ...ds);
    return r > 4 ? Math.round(clamp(Math.log(4) / Math.log(r), 0.25, 1) * 100) / 100 : 1;
  }
  // os botões das vistas desenhadas (um para cada; o título diz a camada e o ângulo)
  function fillViewButtons() {
    const m = cur(), V = m && m.views;
    vbtns.textContent = '';
    if (!V) return;
    for (const v of V.drawn) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.go = 'view:' + v;
      const n = viewName(v, V);
      b.textContent = n[0].toUpperCase() + n.slice(1);
      const a = V.angles[v];
      b.title = `Alinha com a vista view=${v} (${angText(v, V)}${a ? (a.from === 'medido' ? ', medido no desenho' : a.from === 'angle=' ? ', do angle=' : ', o padrão') : ''}): as bolinhas têm que cair em cima das peças${v === V.main ? ' (Ctrl+0)' : ''}`;
      vbtns.appendChild(b);
    }
  }
  function openView() {
    open = true;
    film = A.isFilm();
    views = !film && hasViews();
    solo = null;
    root.hidden = false;
    root.dataset.mode = film ? 'film' : views ? 'views' : 'draw';
    root.querySelector('.v3-bar').setAttribute('aria-label', film ? 'Palco em 3D' : views ? 'Vistas em 3D' : 'Camadas em 3D');
    if (views) fillViewButtons();
    gapIn.parentNode.title = film ? 'Quanto se afastam as placas que estão na mesma profundidade (o palco e os atores no plano da ação, por exemplo). Da câmera, o quadro não muda.' : 'Quanto as camadas se afastam umas das outras, em pixels do desenho';
    framesIn.parentNode.title = film ? 'As molduras do quadro em cada placa, os nomes e a câmera do filme' : 'As molduras do papel e os nomes das camadas';
    if (z3d) z3d.classList.add('on');
    hot = null;
    dimFn = null;
    if (!cur()) return;
    // a câmera antes das telas, para elas já saírem na resolução certa
    setDims();
    Object.assign(cam, { yaw: 0, pitch: 0, pan: [0, 0, 0], gap: film ? Math.round(0.04 * dims.size) : 0, gapF: 0, dist: dims.D, gamma: 1 });
    cam.F = fitF(false);
    build();
    if (film) { cam.gamma = gammaFor(); distIn.value = String(cam.gamma); }
    syncCursor();
    render();
    // abre de frente e se abre em leque (no filme e nas vistas, vai para fora)
    setTimeout(() => { if (open) go(film || views ? 'out' : 'explode', 1100); }, 120);
    A.hint(film ? 'O palco: cada camada e cada ator na distância do depth= · Da câmera é o quadro · arraste para girar · clique escolhe'
      : views ? 'As vistas desenhadas em volta do boneco que o Weasel montou em 3D · arraste para girar · clique num osso mostra o caminho da ponta'
        : 'Arraste para girar · Espaço ou a Mão movem · a roda aproxima · clique escolhe', 3600);
  }
  function closeView() {
    open = false;
    stopAnim();
    clearTimeout(timer);
    timer = 0;
    root.hidden = true;
    info.hidden = true;
    if (z3d) z3d.classList.remove('on');
    clear();
    camSvg.textContent = '';
    dims = null;
    views = false;
  }
  A.on('view3d', () => { if (st.view3d && !open) openView(); else if (!st.view3d && open) closeView(); });
  A.on('tool', syncCursor);
  // do desenho para o filme (ou para um arquivo com vistas, ou o contrário) com a vista aberta: ela começa de novo,
  // do jeito certo
  const TITLE_DRAW = z3d ? z3d.title : '', TITLE_FILM = 'Palco em 3D: as camadas e os atores do filme, cada um na distância do depth=, com a câmera';
  const TITLE_VIEWS = 'Vistas em 3D: as vistas desenhadas em volta do boneco que o Weasel montou em 3D';
  const syncButton = () => {
    if (!z3d) return;
    const mode = modeNow();
    z3d.title = mode === 'film' ? TITLE_FILM : mode === 'views' ? TITLE_VIEWS : TITLE_DRAW;
    z3d.setAttribute('aria-label', mode === 'film' ? 'Palco em 3D' : mode === 'views' ? 'Vistas em 3D' : 'Camadas em 3D');
  };
  A.on('model', () => {
    syncButton();
    if (open && root.dataset.mode !== modeNow()) { closeView(); openView(); }
    else if (open && views) { const m = cur(); if (m && m.views && vbtns.childElementCount !== m.views.drawn.length) fillViewButtons(); }
  });
  syncButton();
  if (z3d) {
    z3d.addEventListener('mousedown', (e) => e.preventDefault());
    z3d.addEventListener('click', () => A.set3d(!st.view3d));
  }
  if (window.ResizeObserver) new ResizeObserver(() => render()).observe(space);
  A.register3d({
    zoom: (f) => zoomAt(space.clientWidth / 2, space.clientHeight / 2, f),
    fit: () => go('front', 600),
    // 100%: um pixel do desenho, um da tela, no meio da pilha (no filme, onde a vista está olhando)
    actual: () => { if (!dims) return; stopAnim(); cam.F = cam.dist; if (!film) cam.pan = [0, 0, 0]; render(); afterZoom(); },
  });
  // para conferir no navegador (com o painel escondido, o requestAnimationFrame não roda)
  W.view3d = {
    go: (name) => go(name, 0),
    rebuild,
    state: () => ({ film, views, solo, cam: JSON.parse(JSON.stringify(cam)), plates: lays.map((l) => ({ name: l.name, z: Math.round(l.z), s: +l.s.toFixed(3), line: l.line, n: l.pieces.length })), bg: bg ? { z: Math.round(bg.z), s: bg.s } : null,
      vplates: views ? pieces.map((p) => ({ view: p.view, anim: p.anim, vis: p.vis, op: p.cv.style.opacity || '1' })) : null,
      bones: views && VW ? VW.hits.map((h) => ({ name: h.name, x: Math.round(h.q[0]), y: Math.round(h.q[1]) })) : null, chosen: VW ? VW.chosen : null, base: VW ? VW.base : null, frame: VW ? VW.frame : null }),
    hit: (x, y) => { if (views) { const h = boneAt(x, y); return h ? h.name : null; } const p = hitAt(x, y); return p ? p.info || p.id : null; },
  };
})(window.Weasel = window.Weasel || {});
