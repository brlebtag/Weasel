/* Weasel — a janela Arquivo › Versões anteriores…: as versões guardadas do arquivo aberto (js/store.js), da mais nova para
   a mais velha, cada uma com a imagem dela, e os arquivos excluídos, que dá para trazer de volta. */
(function (W) {
  'use strict';
  const A = W.app, V = W.versions, dlg = document.getElementById('versionsDlg');
  if (!A || !V || !dlg) return;
  const st = A.st, body = dlg.querySelector('.ver-list'), BIG = 250000;
  const when = (t) => {
    const d = new Date(t), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), n = Math.round((day(new Date()) - day(d)) / 864e5);
    const hour = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${n === 0 ? 'hoje' : n === 1 ? 'ontem' : d.toLocaleDateString('pt-BR')}, ${hour}`;
  };
  // o que mudou para o código de agora: as linhas que só uma das duas tem
  const diff = (a, b) => {
    const count = (t) => { const m = new Map(); for (const l of t.split('\n')) if (l.trim()) m.set(l, (m.get(l) || 0) + 1); return m; };
    const x = count(a), y = count(b);
    let n = 0;
    for (const [l, k] of x) n += Math.max(0, k - (y.get(l) || 0));
    for (const [l, k] of y) n += Math.max(0, k - (x.get(l) || 0));
    return n;
  };
  function picture(box, file, src) {
    if (src.length > BIG) { box.textContent = 'grande demais para a prévia'; return; }
    try {
      const m = A.parseText(src, file), w = m.film ? 1920 : m.canvas.w, h = m.film ? 1080 : m.canvas.h, k = Math.min(1, 220 / w, 130 / h);
      box.textContent = '';
      box.appendChild(m.film ? W.film.renderFrame(m, W.film.timeline(m).frames >> 1, { scale: k }) : W.scene.renderImage(m, W.scene.makePose(m, null, 0), { scale: k }));
    } catch (e) { box.textContent = 'sem prévia'; }
  }
  let turn = 0;
  function row(v, label, buttons) {
    const r = document.createElement('div');
    r.className = 'ver-row';
    r.innerHTML = '<div class="ver-pic">…</div><div class="ver-info"><b></b><small></small></div>';
    r.querySelector('b').textContent = label;
    const n = v.src.split('\n').length, d = v.gone ? 0 : diff(v.src, A.editor.value);
    r.querySelector('small').textContent = `${n} linha${n > 1 ? 's' : ''}${v.gone ? '' : d ? ` · ${d} diferente${d > 1 ? 's' : ''} das de agora` : ' · igual ao de agora'}`;
    for (const [text, run] of buttons) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', run);
      r.appendChild(b);
    }
    body.appendChild(r);
    return [r.querySelector('.ver-pic'), v];
  }
  async function open() {
    const me = ++turn, file = st.current;
    dlg.querySelector('h2').textContent = `Versões anteriores de ${file}`;
    body.innerHTML = '';
    if (!dlg.open) dlg.showModal();
    let list = [], all = [];
    try { await V.ready(); list = await V.of(A.versionKey(file)); all = A.isDir() ? [] : await V.all(); } catch (e) { body.innerHTML = '<p class="ver-none">Este navegador não guarda as versões.</p>'; return; }
    if (me !== turn) return;
    const pics = [];
    for (const v of list.reverse()) {
      pics.push(row(v, when(v.at), [
        ['Voltar a esta', () => { V.keep(A.versionKey(file), A.editor.value); A.editor.replaceRange(0, A.editor.value.length, v.src, { select: [0, 0] }); dlg.close(); A.hint(`${file} voltou ao de ${when(v.at)}. Ctrl+Z desfaz, e o de antes também ficou guardado nas versões.`, 4200); }],
        ['Abrir uma cópia', () => { dlg.close(); A.openCopy(file, v.src); }],
      ]));
    }
    if (!list.length) body.insertAdjacentHTML('beforeend', '<p class="ver-none">Ainda não há versões deste arquivo. A primeira entra quando você muda alguma coisa: é o arquivo como estava ao abrir.</p>');
    // os excluídos: a última versão de cada arquivo que não está mais na lista
    const gone = new Map();
    for (const v of all) if (!v.file.startsWith('pasta:') && !st.files.has(v.file)) gone.set(v.file, v);
    if (gone.size) {
      body.insertAdjacentHTML('beforeend', '<h3>Arquivos excluídos</h3>');
      for (const v of [...gone.values()].sort((a, b) => b.at - a.at).slice(0, 20)) pics.push(row(Object.assign({ gone: true }, v), `${v.file} · ${when(v.at)}`, [
        ['Trazer de volta', () => { dlg.close(); A.openFile(v.file, v.src); A.hint(`${v.file} está de volta.`, 2600); }],
      ]));
    }
    // as imagens, uma por vez, para a janela não travar
    for (const [box, v] of pics) { await new Promise((r) => setTimeout(r, 0)); if (me !== turn || !dlg.open) return; picture(box, v.gone ? v.file : file, v.src); }
  }
  dlg.addEventListener('close', () => { turn++; });
  A.openVersions = open;
})(window.Weasel = window.Weasel || {});
