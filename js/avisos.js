/* Weasel — os avisos do que não aparece (o --check e o --info da linha de comando, o editor, o npm run corpus e o
   conferidor do guia): uma forma fora do canvas, escondida inteira atrás de outras, menor que o bloco da pixel art, um quadro de
   animação sem nada, e o texto da interface (godot ui=) sem contraste. As contas são do W.scene (unseen, emptyFrames) e
   do W.godot.uiContrast; aqui elas viram avisos no formato dos erros do parse, com o tipo (kind: fora, escondida,
   pequena, degrade, vazio, contraste). */
(function (W) {
'use strict';

// Os avisos do que não aparece (o --check e o --info), no formato dos erros do parse: a linha do arquivo principal, as
// colunas do nome da forma, e o arquivo:linha no começo da mensagem quando a forma vem de um include.
function lookWarnings(model, src, parse) {
  const out = [], L = model.srcLines, main = model.srcMain, mainLines = src.split(/\r?\n/);
  const at = (el) => {
    const r = L[el.line];
    if (!r || r.file === main) {
      const w = W.lang.splitLine(r ? r.text : '').words, t = w[1] && !/^-?[\d{]/.test(w[1].text) ? w[1] : w[0];
      return { line: r ? r.line : el.line, from: t ? t.from : 0, to: t ? t.to : 0, pre: '', name: t && t !== w[0] ? t.text : null };
    }
    const w = W.lang.splitLine(r.text).words, inc = W.lang.splitLine(mainLines[r.main] || '').words[1];
    return { line: r.main, from: inc ? inc.from : 0, to: inc ? inc.to : 0, pre: `${r.file}:${r.line + 1}: `, name: w[1] && !/^-?[\d{]/.test(w[1].text) ? w[1].text : null };
  };
  const lineOf = (el) => { const r = L[el.line]; return r ? (r.file === main ? `linha ${r.line + 1}` : `linha ${r.line + 1} de ${r.file}`) : '?'; };
  const C = model.canvas, anims = model.anims.length ? ', em todos os quadros' : '';
  // num filme: a camada que fica atrás dos atores da mesma distância em todos os planos (W.film.hiddenLayers)
  if (model.film) {
    for (const Ly of W.film.hiddenLayers(model)) {
      const p = at(Ly), d = Ly.depth !== undefined && Ly.depth !== null ? Ly.depth : 1;
      out.push({ line: p.line, from: p.from, to: p.to, msg: `${p.pre}a camada "${Ly.name}" não aparece em nenhum plano: na mesma distância (depth=${d}), a camada fica atrás dos atores, e um ator cobre tudo o que ela desenha. Ponha front na linha (layer ${Ly.name} front), ou um depth= menor que o do ator`, level: 'warn', kind: 'escondida' });
    }
    return out;
  }
  for (const u of W.scene.unseen(model)) {
    const p = at(u.el), who = p.name ? `a forma "${p.name}"` : `a forma (${u.el.type})`, copies = u.count > 1 ? ` (as ${u.count} cópias)` : '';
    let msg;
    if (u.kind === 'fora') msg = `${who}${copies} fica fora do canvas${anims}: não aparece na imagem. Confira a posição: o canvas vai de 0,0 a ${C.w},${C.h}`;
    else if (u.kind === 'escondida') msg = `${who}${copies} fica escondida inteira atrás de "${u.by.name || u.by.type}" (${lineOf(u.by)})${anims}: não aparece. Escreva a forma depois dela (a linha de baixo pinta por cima), ou numa camada de cima`;
    else msg = `${who}${copies} é menor que o bloco da pixel art (${model.art.size}×${model.art.size}): pode sumir ou virar um ponto só. Aumente a forma, ou use um size= menor no art`;
    out.push({ line: p.line, from: p.from, to: p.to, msg: p.pre + msg, level: 'warn', kind: u.kind });
  }
  // art pixel: um degradê que sai com a cor de outra peça
  for (const g of W.art.strayGradients(model)) {
    const p = at(g.el);
    out.push({ line: p.line, from: p.from, to: p.to, msg: `${p.pre}o degradê "${g.name}" perde os tons na pixel art: uns ${Math.round(g.part * 10) * 10}% dele saem com a cor ${g.c}, que é de outra peça. Para pontilhar, use dither=bayer no art; para manter todos os tons (um mapa de altura, por exemplo), palette=free`, level: 'warn', kind: 'degrade' });
  }
  // os quadros de uma animação em que nada aparece. As vistas da mesma animação com os mesmos quadros: um aviso só
  const empties = new Map();
  for (const x of W.scene.emptyFrames(model)) {
    const k = `${x.anim.line}|${x.frames.join(',')}|${x.late.map((l) => l.name).join(',')}`;
    if (!empties.has(k)) empties.set(k, { names: [], x });
    empties.get(k).names.push(x.anim.name);
  }
  const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}` : list[0]);
  for (const { names, x } of empties.values()) {
    const p = at(x.anim), runs = [];
    for (const f of x.frames) { const r = runs[runs.length - 1]; if (r && r[1] === f - 1) r[1] = f; else runs.push([f, f]); }
    const where = and(runs.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a} e ${b}` : `${a} a ${b}`)));
    const why = x.late.length
      ? `${and(x.late.map((l) => `${l.name}.show=0 na key ${l.frame}`))} ${x.late.length > 1 ? 'valem' : 'vale'} desde o começo, porque não há key antes. Ponha ${x.late.map((l) => `${l.name}.show=1`).join(' ')} na key 0`
      : 'confira os show=0, os opacity=0 e os hidden dessa animação';
    out.push({ line: p.line, from: p.from, to: p.to, msg: `${p.pre}${and(names)}, quadro${x.frames.length > 1 ? 's' : ''} ${where}: nada aparece na imagem: ${why}`, level: 'warn', kind: 'vazio' });
  }
  // clip= na forma: uma forma escrita entre a base e a recortada fica por cima da recortada (W.scene.clipOrder). As
  // cópias de um repeat ou de um use dão a mesma linha: um aviso por linha da forma do meio, com as recortadas que ela
  // cobre (uma vez cada linha)
  const byMid = new Map();
  for (const c of W.scene.clipOrder(model)) {
    const k = `${c.el.line}|${c.base.line}`;
    if (!byMid.has(k)) byMid.set(k, { el: c.el, base: c.base, kids: new Map() });
    const g = byMid.get(k);
    if (!g.kids.has(c.kid.line)) g.kids.set(c.kid.line, c.kid);
  }
  for (const { el, base: b, kids } of byMid.values()) {
    const p = at(el), who = p.name ? `a forma "${p.name}"` : `a forma (${el.type})`, base = b.name || b.type;
    const names = [...kids.values()].map((k) => `"${k.name || k.type}" (${lineOf(k)})`);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}` : names[0];
    out.push({ line: p.line, from: p.from, to: p.to, msg: `${p.pre}${who} fica por cima de ${list}, que ${names.length > 1 ? 'vêm' : 'vem'} depois dela no arquivo: o que é recortado em "${base}" (clip=${base}) é pintado logo depois da base (${lineOf(b)}), e não na linha em que está escrito. Escreva esta forma antes da base, ou numa camada de cima, ou recorte-a também (clip=${base})`, level: 'warn', kind: 'ordem' });
  }
  // o texto da interface (godot ui=button ou progress, com fontc=) sobre o meio do desenho, em cada estado
  const g = model.godot;
  if (g && g.ui && g.fontc && W.godot.UI[g.ui] && W.godot.UI[g.ui].font) {
    const U = W.lang.GODOT_UI[g.ui], states = [{ state: U.states[0], model }];
    for (const st of U.states.slice(1)) if (model.variants.includes(st)) states.push({ state: st, model: parse(st) });
    const w = W.lang.splitLine(mainLines[g.line] || '').words, t = w.find((x) => x.text.startsWith('fontc=')) || w[0];
    for (const c of W.godot.uiContrast(states)) {
      if (c.ratio >= 3) continue;
      const r = String(Math.round(c.ratio * 10) / 10).replace('.', ',');
      out.push({ line: g.line, from: t ? t.from : 0, to: t ? t.to : 0, msg: `o texto (fontc=, ${c.text}) quase não se lê no estado ${c.state}: o contraste com o meio do desenho (${c.back}) é ${r} para 1, e o mínimo é 3. Escolha uma cor de texto mais clara ou mais escura`, level: 'warn', kind: 'contraste' });
    }
  }
  return out;
}

W.avisos = { lookWarnings };
})(window.Weasel = window.Weasel || {});
