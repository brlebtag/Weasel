/* Weasel — os exemplos do guia: os blocos ```weasel com as marcas <!-- gerar: … -->, <!-- conferir -->,
   <!-- arquivo: … --> e <!-- aviso: … --> logo antes (o docs/guia/gerar.js explica cada uma). O gerar.js (as imagens e a conferência do
   guia) e o tools/corpus.js (o npm run corpus) acham os exemplos do mesmo jeito. */
'use strict';
const fs = require('fs');
const path = require('path');

// include e actor: os arquivos a partir da pasta dada (a de exemplos/), e os do include a partir de quem inclui
function resolver(dir) {
  const dirs = new Map();
  return (name, from) => {
    const p = path.resolve(dirs.get(from) || dir, name);
    try {
      const t = fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
      dirs.set(name, path.dirname(p));
      return t;
    } catch (e) {
      return null;
    }
  };
}

// os blocos de um capítulo: { code, line (a primeira linha do código), jobs: [{ kind, rest }], text }
function blocks(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const out = [];
  const re = /((?:<!--\s*(?:gerar|conferir|arquivo|aviso)\b[^>]*-->\s*\n)+)```weasel\n([\s\S]*?)\n```/g;
  let m;
  while ((m = re.exec(text))) {
    const jobs = [...m[1].matchAll(/<!--\s*(gerar|conferir|arquivo|aviso)\b:?\s*([^>]*?)\s*-->/g)].map((d) => ({ kind: d[1], rest: d[2] }));
    const line = text.slice(0, m.index + m[1].length).split('\n').length + 1;
    out.push({ code: m[2], line, jobs, text });
  }
  return out;
}

// Os avisos de um exemplo contra as marcas <!-- aviso: texto --> dele: cada aviso precisa conter o texto de uma marca, e
// cada marca precisa achar um aviso (o guia não promete um aviso que não sai). Um erro nunca é esperado. warns: os
// erros e avisos ({ level, msg, line }); devolve os problemas: [{ line (a do aviso, ou null), msg }].
function expectedWarnings(warns, jobs) {
  const marks = jobs.filter((j) => j.kind === 'aviso').map((j) => ({ text: j.rest.trim(), hit: false }));
  const out = [];
  for (const e of warns) {
    const m = e.level !== 'error' && marks.find((x) => x.text && e.msg.includes(x.text));
    if (m) m.hit = true;
    else out.push({ line: e.line, msg: `${e.level === 'error' ? 'erro' : 'aviso'}: ${e.msg}` });
  }
  for (const m of marks) if (!m.hit) out.push({ line: null, msg: m.text ? `o aviso esperado "${m.text}" não saiu` : 'a marca <!-- aviso: … --> está sem o texto do aviso' });
  return out;
}

module.exports = { blocks, resolver, expectedWarnings };
