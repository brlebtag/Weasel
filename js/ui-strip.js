/* Weasel — a faixa das vistas (Exibir › Vistas lado a lado; etapa 2 do plano docs/planos/posar-em-3d.md).
   Num arquivo com camadas view= (três vistas), uma faixa embaixo do desenho mostra cada vista desenhada no quadro do
   player (walk_down, walk_right, walk_up), lado a lado e na mesma escala, e acompanha o arraste dos ossos (o posar das
   vistas e o Testar ossos): a pose que serve de frente e quebra de lado aparece na hora, sem trocar de vista. Com dois
   ossos escolhidos na barra da faixa (as mãos), cada vista diz a distância entre eles e avisa dos braços cruzados: a
   mesma conta do --joints a,b da linha de comando (X.jointInfo, js/export.js). A faixa só mostra: nada aqui escreve no
   código. Ligada ou não, e os dois ossos, ficam guardados no navegador. */
(function (W) {
  'use strict';
  const A = W.app, S = W.scene, X = W.exporter;
  if (!A || !S || !X || !X.jointInfo) return;
  const st = A.st;
  const stage = document.getElementById('stage');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const n1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const NAMES = { down: 'de frente', up: 'de costas', right: 'de lado', left: 'do outro lado', down_right: '3/4 de frente', down_left: '3/4 de frente, do outro lado', up_right: '3/4 de costas', up_left: '3/4 de costas, do outro lado' };
  const KEY = 'weasel.strip';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  let on = !!saved.on, pair = Array.isArray(saved.pair) ? saved.pair.slice(0, 2) : ['', ''];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ on, pair })); } catch (e) { /* sem armazenamento: fica só nesta aba */ } };

  // ---------- a faixa ----------
  const root = document.createElement('div');
  root.className = 'vstrip';
  root.hidden = true;
  root.innerHTML = '<div class="vstrip-bar"><b>Vistas</b><span class="vstrip-what"></span>'
    + '<label title="Dois ossos: a faixa diz a distância entre eles em cada vista e avisa dos braços cruzados (como o --joints a,b)">mãos <select class="vstrip-a"></select> e <select class="vstrip-b"></select></label>'
    + '<button class="vstrip-x" title="Fechar (Exibir › Vistas lado a lado)">×</button></div><div class="vstrip-row"></div>';
  stage.appendChild(root);
  const what = root.querySelector('.vstrip-what'), row = root.querySelector('.vstrip-row');
  const selA = root.querySelector('.vstrip-a'), selB = root.querySelector('.vstrip-b');
  root.querySelector('.vstrip-x').addEventListener('click', () => toggle(false));
  for (const [i, sel] of [[0, selA], [1, selB]]) sel.addEventListener('change', () => { pair[i] = sel.value; save(); paint(true); });
  // a faixa não deixa o clique passar para o desenho
  root.addEventListener('pointerdown', (e) => e.stopPropagation());

  const model = () => (A.isFilm() ? null : A.model());
  const hasViews = () => { const m = model(); return !!(m && m.views && m.views.p3 && !A.defPreview()); };

  // a lista de ossos das duas caixas (e, na primeira vez, as mãos, se houver ossos com mao/hand no nome)
  let bonesKey = '';
  function fillBones(m) {
    const names = [...m.bones.keys()], k = names.join('|');
    if (k === bonesKey) return;
    bonesKey = k;
    if (!pair[0] && !pair[1]) {
      const hands = names.filter((n) => /^(mao|hand)/i.test(n));
      if (hands.length >= 2) pair = [hands.find((n) => /D$|R$|right/i.test(n)) || hands[0], hands.find((n) => /E$|L$|left/i.test(n)) || hands[1]];
    }
    const opts = (cur) => `<option value="">—</option>${names.map((n) => `<option${n === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}`;
    selA.innerHTML = opts(pair[0]);
    selB.innerHTML = opts(pair[1]);
  }

  // o recorte: todas as vistas da animação, em todos os quadros (a faixa não pula de um quadro para o outro); sem
  // animação, as peças de cada vista parada
  let rectMemo = null;
  function rectOf(m, V, base, views) {
    const k = `${base || ''}|${views.join(',')}`;
    if (rectMemo && rectMemo.m === m && rectMemo.k === k) return rectMemo.r;
    let r;
    if (base) r = X.contentRect(m, views.map((v) => `${base}_${v}`).filter((n) => m.animMap.has(n)), 6);
    else {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const v of views) S.eachShown(m, V.restPose(v), {}, (el, g) => { const b = S.segsBox(g.segs); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
      r = x0 === Infinity ? { x: 0, y: 0, w: m.canvas.w, h: m.canvas.h } : { x: Math.floor(x0 - 6), y: Math.floor(y0 - 6), w: Math.ceil(x1 - x0 + 12), h: Math.ceil(y1 - y0 + 12) };
    }
    rectMemo = { m, k, r };
    return r;
  }
  // o lado de cada mão na pose parada (a conta dos braços cruzados)
  let sideMemo = null;
  function restSide(m, names) {
    const k = names.join('|');
    if (sideMemo && sideMemo.m === m && sideMemo.k === k) return sideMemo.s;
    const r = X.jointPlaces(m, S.makePose(m, null, 0), names), s = Math.sign(r[1].p[0] - r[0].p[0]);
    sideMemo = { m, k, s };
    return s;
  }

  // ---------- pintar ----------
  const panels = new Map(); // vista -> { box, cv, cap }
  let lastKey = '';
  function paint(force) {
    const m = model();
    if (!on || !hasViews() || st.view3d || st.compare) { root.hidden = true; return; }
    root.hidden = false;
    const V = m.views, an = st.anim ? m.animMap.get(st.anim) : null, base = an && an.viewOf ? an.viewOf : null;
    const views = V.drawn.slice();
    fillBones(m);
    const names = pair.filter((n) => n && m.bones.has(n)), two = names.length === 2 && names[0] !== names[1];
    const key = `${st.current}|${m.lineCount}|${st.anim}|${st.frame}|${JSON.stringify([...st.bt.vals])}|${names.join(',')}|${root.clientWidth}|${window.devicePixelRatio || 1}`;
    if (!force && key === lastKey && panels.size) return;
    lastKey = key;
    what.textContent = base ? ` ${base}, quadro ${Math.round(st.frame)}${st.bt.vals.size ? ' (com o osso mexido)' : ''}` : ' paradas (escolha uma animação no player)';
    const rect = rectOf(m, V, base, views);
    // a escala: a altura da faixa, sem passar da largura (as vistas lado a lado)
    const H = 132, gap = 10, availW = Math.max(120, row.clientWidth - gap * (views.length + 1));
    const z = Math.max(0.05, Math.min(H / rect.h, availW / views.length / rect.w)), dpr = window.devicePixelRatio || 1;
    const PW = Math.round(rect.w * z), PH = Math.round(rect.h * z);
    for (const [v, p] of panels) if (!views.includes(v)) { p.box.remove(); panels.delete(v); }
    const side = two ? restSide(m, names) : 0;
    views.forEach((v) => {
      let p = panels.get(v);
      if (!p) {
        const box = document.createElement('div');
        box.className = 'vstrip-panel';
        box.innerHTML = `<canvas></canvas><div class="vstrip-cap"></div>`;
        row.appendChild(box);
        p = { box, cv: box.querySelector('canvas'), cap: box.querySelector('.vstrip-cap') };
        panels.set(v, p);
      }
      row.appendChild(p.box); // na ordem das vistas
      const pose = A.viewPose(v);
      if (!pose) return;
      const img = S.renderImage(m, pose, { scale: z * dpr, rect, transparent: false, screen: false });
      p.cv.width = img.width;
      p.cv.height = img.height;
      p.cv.style.width = `${PW}px`;
      p.cv.style.height = `${PH}px`;
      p.cap.style.maxWidth = `${Math.max(PW + 16, 120)}px`;
      const g = p.cv.getContext('2d');
      g.drawImage(img, 0, 0);
      const shown = v === (st.anim && an && an.view) || (!base && v === V.main);
      p.box.classList.toggle('on', !!shown);
      let cap = `<span class="vstrip-v">${esc(NAMES[v] || v)}</span>`;
      if (two) {
        const J = X.jointInfo(m, pose, names, side), at = (q) => [(q[0] - rect.x) * z * dpr, (q[1] - rect.y) * z * dpr];
        const [a, b] = J.at.map((x) => at(x.p));
        g.lineWidth = 2.2 * dpr;
        g.strokeStyle = J.cross ? '#e5484d' : '#2f9e6e';
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        for (const q of [a, b]) { g.beginPath(); g.arc(q[0], q[1], 4.5 * dpr, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.stroke(); }
        const dy = J.dy, h = Math.abs(dy) < 0.5 ? 'mesma altura' : `${names[1]} ${n1(Math.abs(dy))} ${dy > 0 ? 'abaixo' : 'acima'}`;
        cap += ` ${n1(J.d)} px · ${esc(h)}`;
        if (J.cross) cap += ` · <span class="vstrip-bad">${J.cross === 'lado' ? 'trocaram de lado' : 'uma em cima da outra'}: os braços se cruzam?</span>`;
      }
      p.cap.innerHTML = cap;
    });
  }
  // o desenho redesenha muito (cada passo do arraste): a faixa pinta uma vez por quadro de tela
  let queued = false;
  // (com a página escondida, o requestAnimationFrame não roda: o setTimeout garante a pintura)
  const schedule = () => {
    if (queued) return;
    queued = true;
    const run = () => { if (!queued) return; queued = false; paint(false); };
    requestAnimationFrame(run);
    setTimeout(run, 80);
  };
  A.on('draw', schedule);
  A.on('model', () => { rectMemo = null; sideMemo = null; bonesKey = ''; schedule(); });
  A.on('bonetest', schedule);
  A.on('compare', schedule);
  window.addEventListener('resize', schedule);

  function toggle(v) {
    on = v === undefined ? !on : !!v;
    save();
    if (on && !hasViews()) A.hint('A faixa das vistas é para um desenho com camadas view= (três vistas).', 2800);
    paint(true);
  }
  W.strip = { on: () => on, toggle };
  schedule();
})(window.Weasel = window.Weasel || {});
