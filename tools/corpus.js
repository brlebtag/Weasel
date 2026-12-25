#!/usr/bin/env node
/* Weasel — npm run corpus: o --check em todos os desenhos do repositório, com o tempo de cada um. Os desenhos são os
   exemplos (exemplos/), os casos de teste (test/casos/, com as subpastas) e os exemplos do guia (os blocos com as
   marcas do docs/guia/gerar.js; um <!-- arquivo: … --> vale para os exemplos seguintes do mesmo capítulo). Serve para
   medir uma conta nova, como o protótipo dos avisos do que não aparece (1.90.0) foi medido.

     npm run corpus                          os erros e os avisos de cada desenho, e o resumo
     npm run corpus -- --only vistas         só os desenhos com esse texto no nome
     npm run corpus -- --quiet               só o resumo
     npm run corpus -- --each medida.js      também a medida do arquivo, em cada desenho (veja abaixo)
     npm run corpus -- --antes HEAD~1        pinta cada desenho com o Weasel de agora e com o desse commit, e diz quais
                                             mudaram, em quantos pontos e quanto (HEAD: antes do que não foi enviado)
     npm run corpus -- --no-time             sem os tempos (os testes usam, para a saída sair sempre igual)

   A medida (--each): um arquivo .js com module.exports = (d) => …, chamado para cada desenho com
   d = { name, src, model, parse, warnings, W }. Ele devolve as linhas a mostrar (uma lista de textos) ou
   { lines, sum: { nome: número } }; as somas aparecem no fim. */
'use strict';
const fs = require('fs');
const path = require('path');
const { W } = require('../cli/runtime');
const { makeMediaResolver } = require('../cli/media');
const { lookWarnings } = require('../cli/avisos');
const { blocks, resolver } = require('../docs/guia/blocos');
const antes = require('./antes');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const only = opt('--only'), eachFile = opt('--each'), before = opt('--antes'), quiet = args.includes('--quiet'), noTime = args.includes('--no-time');
const fail = (msg) => { console.error(`corpus: ${msg}`); process.exit(2); };
if (args.includes('--antes') && !before) fail('--antes pede um commit: --antes HEAD');
if (before && eachFile) fail('use --antes ou --each, não os dois');
let each = null;
if (eachFile) {
  const p = path.resolve(eachFile);
  if (!fs.existsSync(p)) fail(`não achei "${eachFile}"`);
  each = require(p);
  if (typeof each !== 'function') fail(`"${eachFile}" precisa de module.exports = (d) => …`);
}

// os desenhos: { name, group, src, file, dir, resolve, lineAt }
const list = [];
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const fileItem = (p, group) => {
  const dir = path.dirname(p), res = resolver(dir);
  list.push({ name: rel(p), group, src: fs.readFileSync(p, 'utf8').replace(/^﻿/, ''), file: path.basename(p), dir, resolve: res, fresh: () => resolver(dir), lineAt: (l) => l + 1 });
};
const EX = path.join(ROOT, 'exemplos');
for (const f of fs.readdirSync(EX).filter((x) => x.endsWith('.weasel')).sort()) fileItem(path.join(EX, f), 'exemplos');
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.weasel')) fileItem(p, 'casos de teste');
  }
};
walk(path.join(ROOT, 'test', 'casos'));
const GUIA = path.join(ROOT, 'docs', 'guia');
for (const f of fs.readdirSync(GUIA).filter((x) => x.endsWith('.md')).sort()) {
  const virt = new Map(), fromEx = resolver(EX);
  for (const b of blocks(path.join(GUIA, f))) {
    for (const j of b.jobs) if (j.kind === 'arquivo') virt.set(j.rest.trim(), b.code);
    const v = new Map(virt);
    list.push({ name: `docs/guia/${f}:${b.line}`, group: 'exemplos do guia', src: b.code, file: 'guia.weasel', dir: EX, resolve: (n, from) => (v.has(n) ? v.get(n) : fromEx(n, from)), fresh: () => { const r = resolver(EX); return (n, from) => (v.has(n) ? v.get(n) : r(n, from)); }, lineAt: (l) => b.line + l, guide: true });
  }
}

const todo = only ? list.filter((d) => d.name.includes(only)) : list;
if (!todo.length) fail(only ? `nenhum desenho com "${only}" no nome` : 'nenhum desenho');
if (process.env.WEASEL_ANTES) { antes.worker(todo); return; }
if (before) {
  antes.compare(todo, before, __filename, args, quiet).then((r) => { if (r.fail) fail(r.fail); });
  return;
}
const count = { erro: 0, linguagem: 0, fora: 0, escondida: 0, pequena: 0, contraste: 0, ordem: 0, vazio: 0, degrade: 0 }, sums = new Map(), groups = new Map();
let total = 0, slow = { ms: -1, name: '' };
for (const d of todo) {
  groups.set(d.group, (groups.get(d.group) || 0) + 1);
  const t0 = Date.now();
  // as imagens guia (ref): conferidas nos arquivos, como na linha de comando; no guia, não (como no gerar.js)
  const o = { file: d.file, resolve: d.resolve, media: makeMediaResolver(() => d.dir), image: d.guide ? undefined : (f) => fs.existsSync(path.resolve(d.dir, f)) };
  const parse = (variant) => W.lang.parse(d.src, Object.assign({}, o, { variant: variant || null }));
  const model = parse(null);
  const warnings = [...model.errors];
  if (!model.errors.some((e) => e.level === 'error')) warnings.push(...lookWarnings(model, d.src, parse));
  const ms = Date.now() - t0;
  total += ms;
  if (ms > slow.ms) slow = { ms, name: d.name };
  for (const e of warnings) {
    if (e.level === 'error') count.erro++; else count[e.kind || 'linguagem']++;
    if (!quiet) console.log(`${d.name.replace(/:\d+$/, '')}:${d.lineAt(e.line)}: ${e.level === 'error' ? 'erro' : 'aviso'}: ${e.msg}`);
  }
  if (each) {
    const r = each({ name: d.name, src: d.src, model, parse, warnings, W });
    const lines = Array.isArray(r) ? r : r && r.lines ? r.lines : [];
    if (!quiet) for (const l of lines) console.log(`${d.name}: ${l}`);
    if (r && r.sum) for (const [k, n] of Object.entries(r.sum)) sums.set(k, (sums.get(k) || 0) + n);
  }
}
const n = (k, s, p) => `${count[k]} ${count[k] === 1 ? s : p}`;
const avisos = count.linguagem + count.fora + count.escondida + count.pequena + count.contraste + count.ordem + count.vazio + count.degrade;
if (!quiet) console.log('');
console.log(`${todo.length} desenho${todo.length === 1 ? '' : 's'} (${[...groups].map(([g, k]) => `${k} ${g}`).join(', ')})${noTime ? '' : `, ${(total / 1000).toFixed(1).replace('.', ',')} s; o mais lento: ${slow.name}, ${slow.ms} ms`}`);
console.log(`${n('erro', 'erro', 'erros')}; ${avisos} aviso${avisos === 1 ? '' : 's'}: ${count.linguagem} da linguagem, ${count.fora} fora do canvas, ${count.escondida} escondida${count.escondida === 1 ? '' : 's'}, ${count.pequena} menor${count.pequena === 1 ? '' : 'es'} que o bloco, ${count.contraste} de texto sem contraste, ${count.degrade} de degradê na pixel art, ${count.ordem} da ordem do clip=, ${count.vazio} de quadro${count.vazio === 1 ? '' : 's'} sem nada`);
if (sums.size) console.log(`a medida: ${[...sums].map(([k, v]) => `${k} ${Math.round(v * 1000) / 1000}`).join(' · ')}`);
