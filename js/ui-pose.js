/* Weasel — o painel Pose (etapa 4 do plano docs/planos/posar-em-3d.md). Num arquivo com camadas view= (três vistas),
   com uma animação das vistas no player, parado, a coluna da direita ganha esta parte:
   - Só nesta vista: o arraste dos ossos escreve em 2D, numa key … view= da vista mostrada (a mira de frente com as
     duas mãos), em vez do 3D da animação base;
   - as poses com nome (os expr do arquivo): Pôr neste quadro escreve key F expr=nome na animação base; Guardar
     transforma as key deste quadro (a do 3D e as de cada vista) num expr novo, antes da anim.
   Tudo vira linhas no código, com um Ctrl+Z para cada gesto (as contas ficam em js/app.js, A.pose3). */
(function (W) {
  'use strict';
  const A = W.app;
  if (!A || !A.pose3) return;
  const P = A.pose3;
  const dock = document.getElementById('dock');
  if (!dock) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const VIEW = { down: 'de frente', up: 'de costas', right: 'de lado', left: 'do outro lado', down_right: 'na 3/4 de frente', down_left: 'na 3/4 de frente do outro lado', up_right: 'na 3/4 de costas', up_left: 'na 3/4 de costas do outro lado' };

  const sec = document.createElement('section');
  sec.className = 'dk-sec pose-sec';
  sec.dataset.sec = 'pose';
  sec.hidden = true;
  sec.innerHTML = `<div class="dk-head"><b>Pose</b><span class="dk-what"></span></div>
    <div class="dk-body">
      <label class="pp-chk pose-only" title="O arraste dos ossos escreve em 2D, numa key … view= desta vista, e não o 3D da animação base (as outras vistas não mudam)"><input type="checkbox"> <span>Só nesta vista</span></label>
      <div class="pp-note pose-onlynote" hidden></div>
      <div class="pose-k">Poses com nome (<code>expr</code>)</div>
      <div class="pose-list"></div>
      <div class="pp-row pose-save"><input class="pp-in pose-name" placeholder="nome (ex.: mira)" spellcheck="false"><button type="button" class="pose-savebtn" title="Guarda as key deste quadro (a do 3D e as de cada vista) como um expr novo, antes da anim">Guardar</button></div>
      <small class="pp-note">Pôr escreve <code>key</code> com <code>expr=nome</code> neste quadro; o resto da linha vale por cima. Guardar faz o contrário: a pose deste quadro vira um <code>expr</code>.</small>
    </div>`;
  const bt = dock.querySelector('.bt-sec');
  dock.insertBefore(sec, bt ? bt.nextSibling : dock.firstChild);
  const what = sec.querySelector('.dk-what'), only = sec.querySelector('.pose-only input'), onlyText = sec.querySelector('.pose-only span');
  const onlyNote = sec.querySelector('.pose-onlynote'), list = sec.querySelector('.pose-list'), nameIn = sec.querySelector('.pose-name');
  only.addEventListener('change', () => { P.onlyView(only.checked); fill(); });
  sec.querySelector('.pose-savebtn').addEventListener('click', () => { if (P.save(nameIn.value.trim())) nameIn.value = ''; });
  nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (P.save(nameIn.value.trim())) nameIn.value = ''; } e.stopPropagation(); });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-expr]'); if (b) P.apply(b.dataset.expr); });

  let shown = null;
  function fill() {
    const c = P.ctx();
    if (sec.hidden !== !c) { sec.hidden = !c; if (W.props && W.props.sync) W.props.sync(); }
    if (!c) return;
    what.textContent = ` ${c.base}, quadro ${c.frame}`;
    only.checked = !!P.onlyView();
    onlyText.textContent = `Só nesta vista (${VIEW[c.view] || c.view})`;
    onlyNote.hidden = !only.checked;
    onlyNote.textContent = only.checked ? `O arraste escreve key ${c.frame} view=${c.view} em ${c.base}: só ${VIEW[c.view] || c.view} muda. O anel do yaw fica desligado.` : '';
    const key = c.exprs.join('|');
    if (key !== shown) {
      shown = key;
      list.innerHTML = c.exprs.length
        ? c.exprs.map((n) => `<div class="pp-row pose-item"><code>${esc(n)}</code><button type="button" data-expr="${esc(n)}" title="Escreve expr=${esc(n)} na key deste quadro, na animação base">Pôr neste quadro</button></div>`).join('')
        : '<small class="pp-note">Nenhum <code>expr</code> no arquivo: pose um quadro e guarde-o abaixo.</small>';
    }
  }
  A.on('draw', fill);
  A.on('model', fill);
  fill();
})(window.Weasel = window.Weasel || {});
