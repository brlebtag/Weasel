/* Weasel — Mover o desenho no papel (etapa 5 de docs/planos/personagem-com-equipamento.md): regrava o código com tudo
   dx,dy pixels para o lado e para baixo, como o --simplify regrava os pontos. Serve à linha de comando (--move).
   Trabalha no texto, linha a linha (W.lang.splitLine), e só troca os números das posições:
   - um número vira o número mais o deslocamento (50 → 90); uma {conta} ganha a soma no fim ({cx+20} → {cx+20+40});
     assim as cópias de um repeat e as contas com let andam todas, e nenhum let muda;
   - o que é relativo fica: o tamanho, o raio, as alças das curvas (~dx,dy), os deslocamentos das key, a direção da
     luz dir, o gradient com box e o que está dentro de um def (quem anda é o use);
   - o include não muda: o que vem dele fica no lugar (W.move.text devolve os include, para avisar).
   O que anda: os pontos do shape, stroke, line e stamp; a posição do ellipse, rect, text, emitter, use, ref, point, box e da
   luz point e spot; os pontos do gradient sem box; o pivot= (bone, cloth e layer), o root= (godot e unity), o tip=,
   o side=, o back= e o lat= do bone; o hip= e o foot= (stroke e ik); o espelho do mirror=; o horizon=, o ground= e o reflect= da camada. */
(function (W) {
  'use strict';
  const L = W.lang;

  // o primeiro x,y da linha (a posição): depois do nome, antes das opções
  const FIRST_PAIR = new Set(['ellipse', 'rect', 'text', 'emitter', 'use', 'ref', 'point', 'box']);
  const POINTS = new Set(['shape', 'stroke', 'line', 'stamp']);
  const OPEN = new Set(['def', 'repeat', 'group']);

  // número arredondado sem lixo de vírgula flutuante (0.1 + 0.2), sem -0
  const fmt = (v) => { const r = Math.round(v * 1e6) / 1e6; return String(Object.is(r, -0) ? 0 : r); };
  const plain = (t) => /^-?(\d+\.?\d*|\.\d+)$/.test(t);
  // um número do código mais d: o número, ou a conta com a soma no fim; null se não for nenhum dos dois
  function plus(t, d) {
    if (!d) return t;
    if (plain(t)) return fmt(Number(t) + d);
    if (/^\{.*\}$/.test(t)) {
      // a soma vai no fim; com uma comparação ou um ? :, que pegam menos que o +, a conta vai entre parênteses
      const e = t.slice(1, -1);
      return `{${/[?:<>=!&|]/.test(e) ? `(${e})` : e}${d < 0 ? '-' : '+'}${fmt(Math.abs(d))}}`;
    }
    return null;
  }
  // as partes de uma lista separada por vírgula, fora das chaves e dos parênteses
  function parts(t) {
    const out = [];
    let depth = 0, at = 0;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '{' || c === '(') depth++;
      else if (c === '}' || c === ')') depth--;
      else if (c === ',' && depth === 0) { out.push(t.slice(at, i)); at = i + 1; }
    }
    out.push(t.slice(at));
    return out;
  }
  const isPair = (t) => !t.includes('=') && !t.startsWith('"') && parts(t).length >= 2;

  // Desloca o texto todo. canvas: { w, h } (os padrões que dependem do papel: o mirror= sem @ espelha no meio dele, o
  // iso sem origem, o pivô e o horizonte do chão e da camada que gira em 3D). Devolve
  // { text, lines: quantas linhas mudaram, warns: [{ line, msg }], includes: [{ line, file }] }.
  // As camadas: numa camada iso, as formas estão no mapa (quem anda é a origem, o iso=); numa camada que gira em 3D
  // (floor, yaw=, pitch=, ou uma key camada.yaw= ou .pitch=), o giro é em volta do pivot= (e o chão vai até o
  // horizon=): sem eles na linha, os padrões entram escritos, já deslocados, e a camada gira igual.
  function text(src, dx, dy, canvas) {
    const rows = src.split('\n'), warns = [], includes = [], CW = canvas.w, CH = canvas.h;
    let changed = 0, depth = 0, iso = false;
    rows.forEach((raw, i) => {
      const cr = raw.endsWith('\r'), t = cr ? raw.slice(0, -1) : raw;
      const sp = L.splitLine(t), w = sp.words;
      if (!w.length) return;
      const cmd = w[0].text;
      // dentro de um def, tudo é relativo ao use
      if (depth > 0) {
        if (OPEN.has(cmd)) depth++;
        else if (cmd === 'end') depth--;
        return;
      }
      if (cmd === 'def') { depth = 1; return; }
      if (cmd === 'include') { const f = w[1] && w[1].text.replace(/^"|"$/g, ''); if (f) includes.push({ line: i, file: f }); return; }
      const ed = [], warn = (msg) => warns.push({ line: i, msg });
      const opt = (k) => w.find((x) => x.text.startsWith(k + '='));
      const end = sp.code.replace(/\s+$/, '').length;
      // um x,y (ou só um x, ou só um y): troca cada parte que tem deslocamento
      const shift = (from, tok, ds, what) => {
        const ps = parts(tok), out = [];
        for (let k = 0; k < ps.length; k++) {
          const d = ds[k];
          if (d === undefined) { out.push(ps[k]); continue; }
          const v = plus(ps[k], d);
          if (v === null) { warn(`${what}: "${ps[k]}" não é um número nem uma {conta}; ficou como estava`); return; }
          out.push(v);
        }
        const nt = out.join(',');
        if (nt !== tok) ed.push([from, from + tok.length, nt]);
      };
      if (cmd === 'layer') {
        const name = w[1] ? w[1].text : '', word = w.find((x) => x.text === 'iso');
        iso = !!(word || opt('iso'));
        if (word) ed.push([word.from, word.to, `iso=${fmt(CW / 2 + dx)},${fmt(dy)}`]);
        const floor = w.some((x) => x.text === 'floor');
        const keyed = !!name && new RegExp(`(^|\\s)${name.replace(/-/g, '\\-')}\\.(yaw|pitch)=`, 'm').test(src);
        if ((floor || opt('yaw') || opt('pitch') || opt('dirs') || keyed) && !opt('pivot') && (dx || dy)) ed.push([end, end, ` pivot=${fmt(CW / 2 + dx)},${fmt((floor ? CH : CH / 2) + dy)}`]);
        if (floor && !opt('horizon') && dy) ed.push([end, end, ` horizon=${fmt(CH * 0.3 + dy)}`]);
      }
      // numa camada iso, as formas e as cópias estão no mapa: não andam
      const onMap = iso && (POINTS.has(cmd) || FIRST_PAIR.has(cmd));
      // os pontos depois do ":" (x,y antes do !, do ~, do @ e do ^)
      if (onMap) { /* fica no mapa */ } else if (POINTS.has(cmd)) {
        for (const p of sp.points) {
          const m = /^[^!~@^]*/.exec(p.text)[0];
          if (m) shift(p.from, m, [dx, dy], `o ponto ${p.text}`);
        }
      } else if (FIRST_PAIR.has(cmd) || (cmd === 'light' && !w.some((x) => x.text === 'dir'))) {
        const p = w.slice(1).find((x) => isPair(x.text));
        if (p) shift(p.from, p.text, [dx, dy], 'a posição');
        // um use sem posição está em 0,0: ganha a posição do deslocamento, logo depois do nome do componente
        // (use braco bone=bracoD → use braco 0,120 bone=bracoD; docs/planos/chefe-grande.md, item 1)
        else if (cmd === 'use' && w[1] && (dx || dy)) ed.push([w[1].to, w[1].to, ` ${fmt(dx)},${fmt(dy)}`]);
      } else if (cmd === 'gradient' && !w.some((x) => x.text === 'box')) {
        for (const p of w.slice(1)) if (isPair(p.text)) shift(p.from, p.text, [dx, dy], 'o ponto do gradient');
      }
      // as opções
      for (const a of w.slice(1)) {
        const eq = a.text.indexOf('=');
        if (eq <= 0) continue;
        const k = a.text.slice(0, eq), v = a.text.slice(eq + 1), at = a.from + eq + 1;
        if (k === 'pivot' && (cmd === 'bone' || cmd === 'cloth' || cmd === 'layer')) shift(at, v, [dx, dy], 'o pivot=');
        else if (k === 'root' && (cmd === 'godot' || cmd === 'unity')) shift(at, v, [dx, dy], 'o root=');
        else if (cmd === 'bone' && (k === 'tip' || k === 'side' || k === 'back')) shift(at, v, [dx, dy], `o ${k}=`);
        else if (cmd === 'bone' && k === 'lat') shift(at, v, [dx], 'o lat=');
        else if (cmd === 'bone' && k === 'round') shift(at, v, [undefined, dx, dy], 'o round=');
        else if (k === 'iso' && cmd === 'layer') shift(at, v, [dx, dy], 'o iso=');
        else if (k === 'hip' && cmd === 'stroke') shift(at, v, [dx, dy], 'o hip=');
        else if (k === 'foot' && (cmd === 'stroke' || cmd === 'ik')) {
          const ps = parts(v);
          // foot=chão,x: o x anda; foot=x,y: os dois
          if (ps.length === 2 && /^[A-Za-z_]/.test(ps[0])) shift(at, v, [undefined, dx], 'o foot='); else shift(at, v, [dx, dy], 'o foot=');
        } else if (k === 'horizon' && cmd === 'layer') shift(at, v, [dy], 'o horizon=');
        else if (k === 'reflect' && cmd === 'layer') shift(at, v, [dy], 'o reflect=');
        else if (k === 'ground' && cmd === 'layer') shift(at, v, [dy], 'o ground=');
        else if (k === 'mirror' && !onMap && (POINTS.has(cmd) || cmd === 'ellipse' || cmd === 'rect' || cmd === 'text')) {
          const m = /^([^@]+)(@(y?)(.*))?$/.exec(v);
          if (!m) continue;
          if (!m[2]) { if (dx) ed.push([at, at + v.length, `${m[1]}@${fmt(CW / 2 + dx)}`]); continue; }
          const d = m[3] ? dy : dx, nv = plus(m[4], d);
          if (nv === null) warn(`o mirror=: "${m[4]}" não é um número nem uma {conta}; ficou como estava`);
          else if (nv !== m[4]) ed.push([at, at + v.length, `${m[1]}@${m[3]}${nv}`]);
        }
      }
      if (!ed.length) return;
      ed.sort((a, b) => b[0] - a[0]);
      let out = t;
      for (const [a, b, s] of ed) out = out.slice(0, a) + s + out.slice(b);
      rows[i] = out + (cr ? '\r' : '');
      changed++;
    });
    return { text: rows.join('\n'), lines: changed, warns, includes };
  }

  W.move = { text };
})(window.Weasel = window.Weasel || {});
