/* Weasel — editor de código: textarea transparente sobre um <pre> colorido, com números de linha e histórico próprio. */
(function (W) {
  'use strict';
  const L = W.lang;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const FLAG_WORDS = new Set(['guide', 'hidden', 'once', 'loop', 'game', 'flat', 'bold', 'italic', 'linear', 'radial', 'box', 'canvas', 'lit', 'unlit', 'point', 'spot', 'dir', 'hatch', 'dots', 'cross', 'noise', 'stain', 'speck', 'wood']);

  function valueClass(v) {
    if (v.includes('{')) return 'expr';
    if (v[0] === '"') return 'str';
    if (L.HEX.test(v)) return 'col';
    if (v.split(',').every((p) => L.NUM.test(p))) return 'num';
    return 'val';
  }

  function highlightLine(text) {
    const sp = L.splitLine(text);
    const spans = [];
    const cmd = sp.words[0] && sp.words[0].text;
    sp.words.forEach((w, i) => {
      if (i === 0) { const g = L.KEYWORDS[w.text]; spans.push([w.from, w.to, g ? 'kw-' + g : 'bad']); return; }
      // o = do atributo fica fora das chaves: em {i>=12}, o = é da conta
      const eq = w.text[0] === '"' ? -1 : L.topIndex(w.text, '=');
      if (eq > 0) {
        const v = w.text.slice(eq + 1);
        spans.push([w.from, w.from + eq, 'attr'], [w.from + eq, w.from + eq + 1, 'op']);
        if (v) spans.push([w.from + eq + 1, w.to, valueClass(v), L.HEX.test(v) ? v : null]);
      } else if (w.text.includes('{')) spans.push([w.from, w.to, 'expr']);
      else if (w.text[0] === '"') spans.push([w.from, w.to, 'str']);
      else if (w.text.split(',').every((p) => L.NUM.test(p))) spans.push([w.from, w.to, 'num']);
      else if (FLAG_WORDS.has(w.text)) spans.push([w.from, w.to, 'flag']);
      else spans.push([w.from, w.to, i === 1 ? 'name' : 'val']);
    });
    if (sp.colon >= 0) spans.push([sp.colon, sp.colon + 1, 'op']);
    for (const p of sp.points) {
      if (cmd === 'gradient') {
        const at = p.text.lastIndexOf('@'), c = at > 0 ? p.text.slice(0, at) : p.text;
        spans.push([p.from, p.from + c.length, L.HEX.test(c) ? 'col' : 'val', L.HEX.test(c) ? c : null]);
        if (at > 0) spans.push([p.from + at, p.to, 'num']);
      } else if (p.text.includes('{')) spans.push([p.from, p.to, 'expr']);
      else {
        // x,y@osso[:peso]: o @ e o peso como operador e número, o osso como nome
        const at = p.text.indexOf('@'), t = at >= 0 ? p.text.slice(0, at) : p.text, end = p.from + t.length;
        if (t.endsWith('!')) spans.push([p.from, end - 1, 'pt'], [end - 1, end, 'corner']);
        else if (t.includes('~')) { const ti = t.indexOf('~'); spans.push([p.from, p.from + ti, 'pt'], [p.from + ti, end, 'tan']); } else spans.push([p.from, end, 'pt']);
        if (at >= 0) {
          const c = p.text.indexOf(':', at), stop = c >= 0 ? p.from + c : p.to;
          spans.push([end, end + 1, 'op'], [end + 1, stop, 'name']);
          if (c >= 0) spans.push([stop, stop + 1, 'op'], [stop + 1, p.to, 'num']);
        }
      }
    }
    if (sp.comment !== null) spans.push([sp.commentAt, text.length, 'com']);
    spans.sort((a, b) => a[0] - b[0]);
    let html = '', pos = 0;
    for (const [f, t, c, swatch] of spans) {
      if (f > pos) html += esc(text.slice(pos, f));
      const style = swatch ? ` style="--sw:${swatch}"` : '';
      html += `<span class="${c}${swatch ? ' sw' : ''}"${style}>${esc(text.slice(f, t))}</span>`;
      pos = t;
    }
    return html + esc(text.slice(pos));
  }

  class History {
    constructor() { this.stack = []; this.i = -1; this.key = null; this.time = 0; }
    reset(s) { this.stack = [s]; this.i = 0; this.key = null; }
    push(s, key) {
      const now = Date.now();
      if (key && key === this.key && now - this.time < 900 && this.i === this.stack.length - 1 && this.i > 0) this.stack[this.i] = s;
      else {
        this.stack.splice(this.i + 1);
        this.stack.push(s);
        // até 400 passos e até 100 MB (cada passo é o arquivo inteiro), sempre com alguns para trás
        let size = this.stack.reduce((n, t) => n + t.length * 2, 0);
        while (this.stack.length > 400 || (size > 1e8 && this.stack.length > 10)) size -= this.stack.shift().length * 2;
        this.i = this.stack.length - 1;
      }
      this.key = key; this.time = now;
    }
    undo() { if (this.i > 0) { this.key = null; return this.stack[--this.i]; } return null; }
    redo() { if (this.i < this.stack.length - 1) { this.key = null; return this.stack[++this.i]; } return null; }
  }

  class Editor {
    constructor(root, opts) {
      this.opts = opts || {};
      root.classList.add('ed');
      root.innerHTML = '<div class="ed-gutter"><div class="ed-gin"></div></div><div class="ed-body"><div class="ed-found" aria-hidden="true"></div><pre class="ed-hl" aria-hidden="true"></pre><textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="Código do desenho"></textarea></div>';
      this.gutter = root.querySelector('.ed-gin');
      this.hl = root.querySelector('.ed-hl');
      this.ta = root.querySelector('.ed-ta');
      this.foundEl = root.querySelector('.ed-found');
      this.found = [];
      this.errors = [];
      this.hist = new History();
      this.curLine = -1;
      this.lines = [];
      const ta = this.ta;
      this.pop = document.createElement('div');
      this.pop.className = 'ed-pop';
      this.pop.hidden = true;
      root.querySelector('.ed-body').appendChild(this.pop);
      this.items = [];
      this.sel = 0;
      ta.addEventListener('input', (e) => {
        this._changed('type');
        if (e.inputType === 'insertText' && /[\w.=@-]/.test(e.data || '')) this._suggest(false);
        else if (e.inputType && e.inputType.startsWith('delete') && !this.pop.hidden) this._suggest(false);
        else this._closePop();
      });
      ta.addEventListener('scroll', () => { this._sync(); this._closePop(); });
      // o código mudou de tamanho (janela, divisória): podem aparecer linhas que ainda não foram pintadas
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this._sync()).observe(ta);
      ta.addEventListener('keydown', (e) => this._key(e));
      ta.addEventListener('blur', () => setTimeout(() => this._closePop(), 150));
      ta.addEventListener('mousedown', (e) => this._altDown(e));
      for (const ev of ['keyup', 'mouseup', 'focus', 'select']) ta.addEventListener(ev, () => this._caret());
      ta.addEventListener('mousedown', () => requestAnimationFrame(() => this._caret()));
      document.addEventListener('selectionchange', () => { if (document.activeElement === ta) this._caret(); });
      this.pop.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const row = e.target.closest('[data-i]');
        if (row) this._accept(+row.dataset.i);
      });
    }

    // ---------- medidas do texto (fonte monoespaçada) ----------
    _metrics() {
      const cs = getComputedStyle(this.ta);
      const font = `${cs.fontSize} ${cs.fontFamily}`;
      if (!this._m || this._m.font !== font) {
        const c = (Editor._measure = Editor._measure || document.createElement('canvas').getContext('2d'));
        c.font = font;
        this._m = { font, cw: c.measureText('0').width, lh: parseFloat(cs.lineHeight) || 21, pl: parseFloat(cs.paddingLeft) || 12, pt: parseFloat(cs.paddingTop) || 10 };
      }
      return this._m;
    }

    _posFromMouse(e) {
      const m = this._metrics(), r = this.ta.getBoundingClientRect();
      const x = e.clientX - r.left + this.ta.scrollLeft - m.pl, y = e.clientY - r.top + this.ta.scrollTop - m.pt;
      return { line: Math.floor(y / m.lh), col: Math.max(0, Math.round(x / m.cw - 0.25)) };
    }

    // Alt+arrastar num número muda o valor; Alt+clique numa cor #hex abre o seletor de cor.
    _altDown(e) {
      if (!e.altKey || e.button !== 0) return;
      const { line, col } = this._posFromMouse(e);
      const text = this.lines[line];
      if (text === undefined) return;
      let mm;
      const hexRx = /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])/g;
      while ((mm = hexRx.exec(text))) {
        if (col >= mm.index && col <= mm.index + mm[0].length && [4, 5, 7, 9].includes(mm[0].length)) { e.preventDefault(); this._pickColor(line, mm.index, mm[0], e); return; }
      }
      const numRx = /-?\d+(\.\d+)?/g;
      while ((mm = numRx.exec(text))) {
        if (mm.index > 0 && /[\w#.]/.test(text[mm.index - 1])) continue;
        if (col >= mm.index && col <= mm.index + mm[0].length) { e.preventDefault(); this._scrub(line, mm.index, mm[0], e); return; }
      }
    }

    _scrub(line, from, text, e) {
      const start = parseFloat(text), dec = (text.split('.')[1] || '').length, step = Math.pow(10, -dec);
      const off0 = this.lineStart(line) + from, x0 = e.clientX, key = 'scrub' + Date.now();
      let len = text.length;
      document.body.classList.add('scrubbing');
      const move = (ev) => {
        const d = Math.round((ev.clientX - x0) / 3) * step * (ev.shiftKey ? 10 : 1);
        let s = (start + d).toFixed(dec);
        if (Number(s) === 0) s = (0).toFixed(dec);
        this.replaceRange(off0, off0 + len, s, { key, select: [off0 + s.length, off0 + s.length] });
        len = s.length;
      };
      const up = () => {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        document.body.classList.remove('scrubbing');
      };
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    }

    _pickColor(line, from, hex, e) {
      if (!this.colorInput) {
        this.colorInput = document.createElement('input');
        this.colorInput.type = 'color';
        Object.assign(this.colorInput.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0', border: '0', padding: '0' });
        document.body.appendChild(this.colorInput);
      }
      const inp = this.colorInput;
      Object.assign(inp.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
      const h = hex.slice(1);
      const full = h.length <= 4 ? h.slice(0, 3).split('').map((c) => c + c).join('') : h.slice(0, 6);
      const alpha = h.length === 8 ? h.slice(6) : h.length === 4 ? h[3] + h[3] : '';
      inp.value = '#' + full.toLowerCase();
      const off0 = this.lineStart(line) + from, key = 'color' + Date.now();
      let len = hex.length;
      inp.oninput = () => {
        const s = inp.value + alpha;
        this.replaceRange(off0, off0 + len, s, { key, select: [off0 + s.length, off0 + s.length] });
        len = s.length;
      };
      try { if (inp.showPicker) inp.showPicker(); else inp.click(); } catch (err) { inp.click(); }
    }

    // ---------- autocompletar ----------
    _suggest(force) {
      const ta = this.ta;
      if (!this.opts.complete || ta.selectionStart !== ta.selectionEnd) return this._closePop();
      const c = this.caret();
      const lineText = this.lines[c.line] || '';
      const before = lineText.slice(0, c.col);
      const word = /[\w.-]*$/.exec(before)[0];
      if (!force && !word && !before.endsWith('=') && !before.endsWith('@')) return this._closePop();
      const low = word.toLowerCase();
      const items = this.opts.complete({ text: lineText, before, word, line: c.line })
        .filter((it) => it.label.toLowerCase().startsWith(low) && it.label !== word)
        .slice(0, 40);
      if (!items.length) return this._closePop();
      this.items = items;
      this.word = word;
      this.sel = 0;
      const m = this._metrics();
      this.pop.style.left = Math.max(0, m.pl + (c.col - word.length) * m.cw - ta.scrollLeft) + 'px';
      this.pop.style.top = m.pt + (c.line + 1) * m.lh - ta.scrollTop + 2 + 'px';
      this._renderPop();
      this.pop.hidden = false;
    }

    _renderPop() {
      this.pop.innerHTML = this.items.map((it, i) => `<div data-i="${i}" class="${i === this.sel ? 'on' : ''}"><span>${esc(it.label)}</span>${it.detail ? `<small>${esc(it.detail)}</small>` : ''}</div>`).join('');
      const on = this.pop.children[this.sel];
      if (on) on.scrollIntoView({ block: 'nearest' });
    }

    _closePop() { this.pop.hidden = true; this.items = []; }

    _accept(i) {
      const it = this.items[i];
      if (!it) return;
      const off = this.ta.selectionStart;
      const text = it.insert || it.label;
      this.replaceRange(off - this.word.length, off, text, {});
      this._closePop();
      if (text.endsWith('=') || text.endsWith('.')) this._suggest(true);
    }

    get popOpen() { return !this.pop.hidden && this.items.length > 0; }

    // O texto fica guardado: ler ta.value copia o texto inteiro a cada vez (num arquivo de 1 MB, ~0,15 ms), e o app
    // lê o código muitas vezes por tecla. Toda mudança passa pelo _take (o input do navegador, setValue, _restore,
    // replaceRange, Tab, comentar, duplicar), que guarda o texto novo.
    get value() { return this._v !== undefined ? this._v : this.ta.value; }

    _take() {
      this._v = this.ta.value;
      this._st = null;
    }

    setValue(v, fresh) {
      this.ta.value = v;
      this._take();
      this.ta.setSelectionRange(0, 0);
      if (fresh) this.hist.reset(this._snap());
      else this.hist.push(this._snap(), null);
      this.ta.scrollTop = 0;
      this._render();
      this._emit();
    }

    _snap() { return { v: this.value, s: this.ta.selectionStart, e: this.ta.selectionEnd }; }

    _restore(s) {
      if (!s) return;
      this.ta.value = s.v;
      this._take();
      this.ta.setSelectionRange(s.s, s.e);
      this._render();
      this._emit();
    }

    _changed(key) {
      this._take();
      this.hist.push(this._snap(), key);
      this._render();
      this._emit();
    }

    _emit() {
      if (this.opts.onChange) this.opts.onChange(this.value);
      this._caret(true);
    }

    replaceRange(start, end, text, o) {
      o = o || {};
      const ta = this.ta;
      ta.setRangeText(text, start, end, 'end');
      if (o.select) ta.setSelectionRange(o.select[0], o.select[1]);
      this._changed(o.key || null);
    }

    // onde começa cada linha (refeita quando o texto muda): o painel Camadas pede milhares de linhas por pintura
    _starts() {
      if (this._st) return this._st;
      const v = this.value, st = [0];
      for (let i = v.indexOf('\n'); i >= 0; i = v.indexOf('\n', i + 1)) st.push(i + 1);
      return (this._st = st);
    }

    lineStart(line) {
      const st = this._starts();
      return line <= 0 ? 0 : line < st.length ? st[line] : this.value.length;
    }

    caret() {
      const st = this._starts(), off = this.ta.selectionStart;
      // a última linha que começa em off ou antes
      let a = 0, b = st.length - 1;
      while (a < b) { const m = (a + b + 1) >> 1; if (st[m] <= off) a = m; else b = m - 1; }
      return { line: a, col: off - st[a], offset: off };
    }

    goto(line, col) {
      this.ta.focus();
      this.reveal(line, col);
    }

    // como o goto, mas sem levar o foco para o código: escolher no desenho mostra a linha, e as teclas continuam lá
    reveal(line, col) {
      const off = this.lineStart(line) + (col || 0);
      this.ta.setSelectionRange(off, off);
      const cs = getComputedStyle(this.ta);
      const lh = parseFloat(cs.lineHeight) || 20;
      const top = line * lh, view = this.ta.clientHeight;
      if (top < this.ta.scrollTop || top > this.ta.scrollTop + view - lh * 2) this.ta.scrollTop = Math.max(0, top - view / 3);
      const ctx = (Editor._measure = Editor._measure || document.createElement('canvas').getContext('2d'));
      ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
      const left = (col || 0) * ctx.measureText('0').width, wide = this.ta.clientWidth - 40;
      if (left < this.ta.scrollLeft || left > this.ta.scrollLeft + wide) this.ta.scrollLeft = Math.max(0, left - wide / 2);
      this._caret(true);
    }

    // põe o cursor sem levar o foco para o código (clique num ponto do desenho: as teclas continuam no desenho)
    place(line, col) {
      const off = this.lineStart(line) + (col || 0);
      this.ta.setSelectionRange(off, off);
      this._caret(true);
    }

    // desfazer e refazer com o foco fora do código (no desenho)
    undo() { this._restore(this.hist.undo()); }
    redo() { this._restore(this.hist.redo()); }

    // os erros só trocam a marca das linhas: o texto colorido continua o mesmo
    setErrors(errors) {
      this.errors = errors;
      this.errLines = null;
      this._marks();
    }

    _caret(force) {
      const c = this.caret();
      if (!force && c.line === this._lastLine && c.col === this._lastCol) return;
      this._lastLine = c.line; this._lastCol = c.col;
      if (c.line !== this.curLine) { this.curLine = c.line; this._marks(); }
      if (this.opts.onCaret) this.opts.onCaret(c);
    }

    // ---------- texto colorido ----------
    // Só as linhas que aparecem na tela (mais uma margem em cima e embaixo) são pintadas; rolar pinta as
    // outras. Num arquivo de milhares de linhas, cada mudança (e cada texto novo na página) não obriga o
    // navegador a refazer o layout de todas elas.
    _render() {
      this.lines = this.value.split('\n');
      this.curLine = this.caret().line;
      this._paint(true);
      this._sync();
    }

    // pinta a faixa [first, last) se a parte que aparece saiu dela (ou sempre, com force)
    _paint(force) {
      const m = this._metrics(), ta = this.ta, n = this.lines.length;
      const top = Math.max(0, Math.floor((ta.scrollTop - m.pt) / m.lh));
      const rows = Math.ceil((ta.clientHeight || 1200) / m.lh) + 1, end = Math.min(n, top + rows);
      if (!force && this.first !== undefined && top >= this.first && end <= this.last) return;
      const MARGIN = 40;
      this.first = Math.max(0, top - MARGIN);
      this.last = Math.min(n, end + MARGIN);
      let hl = '', gut = '';
      for (let i = this.first; i < this.last; i++) {
        hl += `<div class="l">${highlightLine(this.lines[i]) || ' '}</div>`;
        gut += `<div class="g">${i + 1}</div>`;
      }
      this.hl.innerHTML = hl;
      this.gutter.innerHTML = gut;
      this.hl.style.paddingTop = this.gutter.style.paddingTop = m.pt + this.first * m.lh + 'px';
      this.marks = [];
      this._marks();
      this._foundPaint();
    }

    // os achados da busca (js/ui-find.js): list = [começo, fim] de cada um, cur = o de agora
    setFound(list, cur) { if (!list.length && !this.found.length) return; this.found = list; this.foundCur = cur; this._foundPaint(); }
    _foundPaint() {
      if (!this.found.length) { if (this.foundEl.firstChild) this.foundEl.innerHTML = ''; return; }
      const m = this._metrics(), st = this._starts(), a = st[this.first] || 0, b = this.last < st.length ? st[this.last] : this.value.length + 1;
      let h = '', line = this.first;
      this.found.forEach(([s, e], i) => {
        if (s < a || s >= b) return;
        while (line + 1 < st.length && st[line + 1] <= s) line++;
        h += `<i${i === this.foundCur ? ' class="cur"' : ''} style="left:${m.pl + (s - st[line]) * m.cw}px;top:${m.pt + line * m.lh}px;width:${(e - s) * m.cw}px"></i>`;
      });
      this.foundEl.innerHTML = h;
    }

    // as linhas com erro ou aviso: linha → { level, msg } (o pior nível, as mensagens juntas)
    _errs() {
      if (this.errLines) return this.errLines;
      const out = new Map();
      for (const e of this.errors) {
        const cur = out.get(e.line);
        if (!cur) out.set(e.line, { level: e.level, msg: e.msg });
        else { if (cur.level === 'warn' && e.level === 'error') cur.level = 'error'; cur.msg += '\n' + e.msg; }
      }
      return (this.errLines = out);
    }

    // as marcas das linhas pintadas: a do cursor, erro ou aviso (e a mensagem no número da linha)
    _marks() {
      if (this.first === undefined) return;
      const errs = this._errs(), hl = this.hl.children, gut = this.gutter.children;
      for (let i = this.first; i < this.last; i++) {
        const e = errs.get(i), cls = (e ? ' ' + e.level : '') + (i === this.curLine ? ' cur' : ''), k = i - this.first;
        if (this.marks[k] === cls) continue;
        this.marks[k] = cls;
        if (hl[k]) hl[k].className = 'l' + cls;
        if (gut[k]) { gut[k].className = 'g' + cls; if (e) gut[k].title = e.msg; else gut[k].removeAttribute('title'); }
      }
    }

    _sync() {
      if (this.lines.length) this._paint(false);
      const x = this.ta.scrollLeft, y = this.ta.scrollTop;
      this.foundEl.style.transform = this.hl.style.transform = `translate(${-x}px, ${-y}px)`;
      this.gutter.style.transform = `translateY(${-y}px)`;
    }

    _key(e) {
      const ta = this.ta, mod = e.ctrlKey || e.metaKey;
      if (this.popOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          this.sel = (this.sel + (e.key === 'ArrowDown' ? 1 : -1) + this.items.length) % this.items.length;
          this._renderPop();
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); this._accept(this.sel); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._closePop(); return; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') this._closePop();
      }
      if (mod && e.code === 'Space') { e.preventDefault(); this._suggest(true); return; }
      if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        this._restore(e.shiftKey ? this.hist.redo() : this.hist.undo());
        return;
      }
      if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); this._restore(this.hist.redo()); return; }
      if (e.key === 'Tab' && !mod) {
        e.preventDefault();
        if (e.shiftKey) return;
        ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
        this._changed('type');
        return;
      }
      if (mod && e.key === '/') { e.preventDefault(); this._toggleComment(); return; }
      if (mod && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); this._duplicate(); return; }
      requestAnimationFrame(() => this._caret());
    }

    _lineRange() {
      const v = this.value, s = this.ta.selectionStart, e = this.ta.selectionEnd;
      const a = v.lastIndexOf('\n', s - 1) + 1;
      let b = v.indexOf('\n', e > s && v[e - 1] === '\n' ? e - 1 : e);
      if (b < 0) b = v.length;
      return [a, b];
    }

    _toggleComment() {
      const [a, b] = this._lineRange();
      const block = this.value.slice(a, b).split('\n');
      const all = block.filter((l) => l.trim()).every((l) => /^\s*#/.test(l));
      const out = block.map((l) => (!l.trim() ? l : all ? l.replace(/^(\s*)# ?/, '$1') : '# ' + l)).join('\n');
      this.ta.setRangeText(out, a, b, 'select');
      this._changed(null);
    }

    _duplicate() {
      const [a, b] = this._lineRange();
      const text = this.value.slice(a, b);
      const s = this.ta.selectionStart - a, e = this.ta.selectionEnd - a;
      // opts.duplicate pode mudar a cópia (o app dá nomes novos): { text, at(posição na original) → posição na cópia }
      const copy = (this.opts.duplicate && this.opts.duplicate(text)) || { text, at: (i) => i };
      this.ta.setRangeText(text + '\n' + copy.text, a, b, 'end');
      this.ta.setSelectionRange(b + 1 + copy.at(s), b + 1 + copy.at(e));
      this._changed(null);
    }
  }

  W.Editor = Editor;
})(window.Weasel = window.Weasel || {});
