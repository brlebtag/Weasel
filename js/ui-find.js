/* Weasel — duas buscas:
   - Buscar e trocar no código (Ctrl+F com o foco no código, ou Editar › Buscar e trocar no código…): a barra em cima do
     código. Trocar todos é uma edição só: um Ctrl+Z desfaz tudo.
   - Buscar um comando (Ctrl+K, em qualquer lugar): digita "alinhar" e aparecem os itens dos menus e as ferramentas, com
     o lugar e a tecla de cada um; Enter faz. A lista vem dos próprios menus (js/ui-shell.js, W.commands). */
(function (W) {
  'use strict';
  const A = W.app, $ = (id) => document.getElementById(id);
  if (!A) return;
  const ed = A.editor, ta = ed.ta;

  // ---------- buscar e trocar no código ----------
  const bar = $('findBar'), box = document.querySelector('.code'), q = $('findQ'), r = $('findR'), info = $('findN');
  let hits = [], cur = -1;
  const re = () => {
    if (!q.value) return null;
    const esc = q.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), word = $('findWord').checked;
    // a palavra inteira: "perna" não acha "pernaE" nem "perna-2"
    return new RegExp(word ? `(?<![\\p{L}\\p{N}_-])${esc}(?![\\p{L}\\p{N}_-])` : esc, $('findCase').checked ? 'gu' : 'giu');
  };
  function scan(from) {
    const x = re();
    hits = x ? [...ed.value.matchAll(x)].map((m) => [m.index, m.index + m[0].length]) : [];
    const at = from === undefined ? ta.selectionStart : from;
    cur = hits.findIndex((h) => h[0] >= at);
    if (cur < 0) cur = hits.length ? 0 : -1;
    paint();
  }
  function paint() {
    ed.setFound(bar.hidden ? [] : hits, cur);
    info.textContent = !q.value ? '' : hits.length ? `${cur + 1} de ${hits.length}` : 'nada';
    for (const id of ['findPrev', 'findNext', 'findOne', 'findAll']) $(id).disabled = !hits.length;
  }
  // mostra o achado: rola o código até ele e o deixa escolhido, sem tirar o foco da busca
  function show() {
    if (cur < 0) return;
    const [a, b] = hits[cur], line = ed.value.slice(0, a).split('\n').length - 1;
    ed.reveal(line, a - ed.lineStart(line));
    ta.setSelectionRange(a, b);
    paint();
  }
  function step(d) { if (hits.length) { cur = (cur + d + hits.length) % hits.length; show(); } }
  function open() {
    if (A.st.layout === 'design') A.setLayout('split');
    const s = ed.value.slice(ta.selectionStart, ta.selectionEnd);
    if (s && !s.includes('\n')) q.value = s;
    bar.hidden = false;
    box.classList.add('finding');
    scan();
    q.focus();
    q.select();
  }
  function close() { bar.hidden = true; box.classList.remove('finding'); hits = []; paint(); ta.focus(); }
  function one() {
    if (cur < 0) return;
    const [a, b] = hits[cur], at = a + r.value.length;
    ed.replaceRange(a, b, r.value);
    scan(at);
    if (hits.length) show();
  }
  function all() {
    if (!hits.length) return;
    const v = ed.value, n = hits.length, caret = ta.selectionStart;
    let out = '', at = 0;
    for (const [a, b] of hits) { out += v.slice(at, a) + r.value; at = b; }
    out += v.slice(at);
    const c = Math.min(caret, out.length);
    ed.replaceRange(0, v.length, out, { select: [c, c] });
    scan();
    A.hint(`${n} troca${n > 1 ? 's' : ''}. Um Ctrl+Z desfaz ${n > 1 ? 'todas' : 'a troca'}.`, 3000);
  }
  q.addEventListener('input', () => { scan(); if (hits.length) show(); });
  for (const id of ['findCase', 'findWord']) $(id).addEventListener('change', () => { scan(); q.focus(); });
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    if (e.target === r) one(); else step(e.shiftKey ? -1 : 1);
  });
  $('findPrev').addEventListener('click', () => step(-1));
  $('findNext').addEventListener('click', () => step(1));
  $('findOne').addEventListener('click', one);
  $('findAll').addEventListener('click', all);
  $('findClose').addEventListener('click', close);
  // o código mudou (digitado, desfeito, outro arquivo): os achados são outros
  A.on('model', () => { if (!bar.hidden) scan(); });

  // ---------- buscar um comando ----------
  const dlg = $('cmdDlg'), cq = $('cmdQ'), out = $('cmdList');
  const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let list = [], shown = [], sel = 0;
  function filter() {
    const words = fold(cq.value).split(/\s+/).filter(Boolean);
    // primeiro os que têm as palavras no nome (e no começo dele); depois, no lugar ou na explicação
    const score = (c) => {
      let s = 0;
      for (const w of words) {
        if (c.name.startsWith(w)) s += 4; else if (c.name.includes(' ' + w)) s += 3; else if (c.name.includes(w)) s += 2;
        else if (c.text.includes(w)) s += 1; else return -1;
      }
      return s;
    };
    shown = list.map((c, i) => ({ c, i, s: score(c) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, 60).map((x) => x.c);
    sel = Math.max(0, shown.findIndex((c) => c.ok));
    out.innerHTML = '';
    shown.forEach((c, i) => {
      const row = document.createElement('div');
      row.className = 'cmd-row' + (c.ok ? '' : ' dis');
      row.innerHTML = `${c.icon || '<span class="i"></span>'}<span class="lb"></span><small></small><span class="kb"></span>`;
      row.querySelector('.lb').textContent = c.label;
      row.querySelector('small').textContent = c.where;
      row.querySelector('.kb').textContent = c.key || '';
      row.addEventListener('mousemove', () => { if (sel !== i) { sel = i; mark(); } });
      row.addEventListener('click', () => { sel = i; run(); });
      out.appendChild(row);
    });
    if (!shown.length) out.innerHTML = '<p class="cmd-none">Nenhum comando com esse nome.</p>';
    mark();
  }
  function mark() { [...out.children].forEach((el, i) => { el.classList.toggle('hot', i === sel); if (i === sel && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }); }
  function run() {
    const c = shown[sel];
    if (!c || !c.ok) return;
    dlg.close(); // o foco volta para onde estava
    c.run();
  }
  function commands() {
    if (dlg.open) { dlg.close(); return; }
    list = W.commands().map((c) => Object.assign(c, { name: fold(c.label), text: fold(`${c.where} ${c.label} ${c.tip || ''} ${c.key || ''}`) }));
    cq.value = '';
    dlg.showModal();
    filter();
    cq.focus();
  }
  cq.addEventListener('input', filter);
  dlg.addEventListener('mousedown', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; mark(); } }
    if (e.key === 'Enter') { e.preventDefault(); run(); }
  });

  document.addEventListener('keydown', (e) => {
    const mod = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey, k = e.key.toLowerCase(), t = e.target;
    if (mod && k === 'k' && !(t.closest && t.closest('dialog') && t.closest('dialog') !== dlg)) { e.preventDefault(); e.stopPropagation(); commands(); return; }
    if (mod && k === 'f' && (t === ta || bar.contains(t))) { e.preventDefault(); e.stopPropagation(); open(); return; }
    if (e.key === 'F3' && !bar.hidden) { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
  }, true);
  A.openFind = open;
  A.openCommands = commands;
})(window.Weasel = window.Weasel || {});
