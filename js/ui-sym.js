/* Weasel — Exibir › Simetria: desenhar um lado e ver o outro na hora. Um eixo em pé na tela; o que você desenha ganha,
   logo abaixo no código, uma linha com mirror=nome@x, que é a mesma forma do outro lado. Como o espelho é da linguagem,
   mexer na forma depois mexe nos dois lados. O punho no alto do eixo o leva para outro lugar (um clique duplo volta ao
   meio do desenho). O eixo de cada arquivo fica guardado neste navegador, e não entra no código. */
(function (W) {
  'use strict';
  const A = W.app;
  if (!A) return;
  const st = A.st, view = document.getElementById('view'), COLOR = '#22b8a6', KEY = 'weasel.sym';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  let all = read(), drag = null;
  const valid = () => !!st.model && !A.isFilm() && !st.view3d && !st.compare;
  const on = () => valid() && !!all[st.current];
  const axis = () => { const s = all[st.current]; return s && Number.isFinite(s.x) ? s.x : st.model.canvas.w / 2; };
  function save(v) {
    all = read();
    if (v) all[st.current] = v; else delete all[st.current];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* sem espaço: vale até recarregar */ }
    A.draw();
  }
  const DRAWS = new Set(['pencil', 'brush', 'blob', 'pen', 'curve', 'rect', 'ellipse', 'polygon', 'star', 'line']);
  const half = (x) => Math.round(x * 2) / 2;
  W.sym = {
    on,
    toggle() {
      if (!valid()) return;
      if (on()) { save(null); A.hint('Simetria desligada. As formas espelhadas ficam.', 2200); } else { save({}); A.hint('Simetria: o que você desenhar de um lado aparece do outro. Arraste o punho no alto do eixo para mudá-lo de lugar.', 4200); }
    },
    // a linha do espelho de uma forma nova (nome e pl, os do addLine), ou '' quando não há
    line(pl, cmd, name) {
      if (!on() || !['shape', 'stroke', 'line', 'ellipse', 'rect'].includes(cmd)) return '';
      // dentro de um def, o eixo nas coordenadas dele; virado de lado, não há um x para escrever
      const a = pl.local([axis(), 0]), b = pl.local([axis(), 100]);
      if (Math.abs(a[0] - b[0]) > 0.01) return '';
      return `${pl.indent}${cmd} ${name}_m mirror=${name}@${half(a[0])}`;
    },
    // a prévia do arraste, do outro lado
    preview(ctx, paint) {
      if (!on() || !DRAWS.has(st.tool)) return;
      ctx.save();
      ctx.transform(-1, 0, 0, 1, 2 * axis(), 0);
      ctx.globalAlpha = 0.5;
      paint();
      ctx.restore();
    },
  };
  // o punho: na tela, no alto do eixo (abaixo das réguas)
  const TOP = 34;
  const at = (e) => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onGrip = (e) => { if (!on()) return false; const [x, y] = at(e); return Math.hypot(x - (st.view.x + axis() * st.view.z), y - TOP) < 11; };
  A.addOverlay((ctx, z, dpr) => {
    if (!on()) return;
    const x = Math.round(st.view.x + axis() * z) + 0.5;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = ctx.fillStyle = COLOR;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(x, TOP);
    ctx.lineTo(x, view.clientHeight);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, TOP, 8, 0, 7);
    ctx.fill();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 2, TOP - 3); ctx.lineTo(x - 5, TOP); ctx.lineTo(x - 2, TOP + 3);
    ctx.moveTo(x + 2, TOP - 3); ctx.lineTo(x + 5, TOP); ctx.lineTo(x + 2, TOP + 3);
    ctx.stroke();
  });
  view.addEventListener('pointerdown', (e) => { if (e.button === 0 && onGrip(e)) { e.preventDefault(); e.stopImmediatePropagation(); drag = { x: axis(), n: axis() }; } }, true);
  view.addEventListener('dblclick', (e) => { if (onGrip(e)) { e.preventDefault(); e.stopImmediatePropagation(); save({}); A.hint('O eixo voltou ao meio do desenho.', 1800); } }, true);
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    e.stopImmediatePropagation();
    drag.n = half((at(e)[0] - st.view.x) / st.view.z);
    all[st.current] = { x: drag.n };
    A.hint(`eixo em x=${drag.n}`, 900);
    A.draw();
  }, true);
  window.addEventListener('pointerup', (e) => { if (!drag) return; e.stopImmediatePropagation(); const d = drag; drag = null; if (d.n !== d.x) save({ x: d.n }); }, true);
})(window.Weasel = window.Weasel || {});
