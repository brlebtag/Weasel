/* Weasel — os avisos do que não aparece (o --check e o --info da linha de comando, o npm run corpus e o conferidor
   do guia): uma forma fora do canvas, escondida inteira atrás de outras, menor que o bloco da pixel art, e o texto da
   interface (godot ui=) sem contraste. As contas são do W.scene.unseen e do W.godot.uiContrast; aqui elas viram
   avisos no formato dos erros do parse, com o tipo (kind: fora, escondida, pequena, contraste). */
'use strict';
const { W } = require('./runtime');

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
  for (const u of W.scene.unseen(model)) {
    const p = at(u.el), who = p.name ? `a forma "${p.name}"` : `a forma (${u.el.type})`, copies = u.count > 1 ? ` (as ${u.count} cópias)` : '';
    let msg;
    if (u.kind === 'fora') msg = `${who}${copies} fica fora do canvas${anims}: não aparece na imagem. Confira a posição: o canvas vai de 0,0 a ${C.w},${C.h}`;
    else if (u.kind === 'escondida') msg = `${who}${copies} fica escondida inteira atrás de "${u.by.name || u.by.type}" (${lineOf(u.by)})${anims}: não aparece. Escreva a forma depois dela (a linha de baixo pinta por cima), ou numa camada de cima`;
    else msg = `${who}${copies} é menor que o bloco da pixel art (${model.art.size}×${model.art.size}): pode sumir ou virar um ponto só. Aumente a forma, ou use um size= menor no art`;
    out.push({ line: p.line, from: p.from, to: p.to, msg: p.pre + msg, level: 'warn', kind: u.kind });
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

module.exports = { lookWarnings };
