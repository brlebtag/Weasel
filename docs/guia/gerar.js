#!/usr/bin/env node
/* Weasel — imagens do guia. Um bloco ```weasel com o comentário <!-- gerar: img/nome.png opções -->
   logo antes vira imagem pela linha de comando (as opções são as do weasel: -a quica, --guides…);
   pode haver mais de um "gerar" antes do mesmo bloco. Com <!-- conferir -->, o bloco só é lido.
   Os exemplos rodam como se estivessem em exemplos/, então include e actor acham os arquivos de lá.
   Com <!-- arquivo: rosto.weasel -->, o bloco também vira esse arquivo para os exemplos seguintes do
   mesmo capítulo (um personagem que o filme do bloco de baixo usa como ator). Com <!-- aviso: texto -->, o exemplo pode
   dar o aviso que contém aquele texto, de propósito (um exemplo do que dá errado); sem a marca, nenhum aviso vale,
   também os do --check (uma forma fora do canvas, escondida, menor que o bloco, o texto sem contraste).

     npm run docs                       gera todas as imagens
     node docs/guia/gerar.js formas     só os capítulos cujo nome contém "formas"
     node docs/guia/gerar.js --links    só escreve os links "Abrir na página" (sem fazer as imagens)
     node docs/guia/gerar.js --check    só confere que os exemplos rodam sem erro nem aviso a mais (vai no npm test)

   Depois de cada bloco, um link "✎ Abrir na página" leva o código (e os arquivos <!-- arquivo --> que ele usa) para a
   página do Weasel (docs/guia/links.js e js/guia-link.js). O npm run docs escreve os links; o --check confere que cada
   um abre o código do seu bloco. Um bloco que usa um arquivo que a página não tem (uma imagem, um .weasel fora dos
   exemplos do menu) fica sem link.

   Nos dois casos, também roda as conferências do conferir.js: a referência tem todo comando e toda opção do código,
   as funções e a linha de comando estão completas, e os links entre os capítulos levam a títulos que existem.
*/
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { blocks, resolver, expectedWarnings } = require('./blocos');
const { lookWarnings } = require('../../cli/avisos');
const { spawnSync } = require('child_process');
const { W } = require('../../cli/runtime');
const { makeMediaResolver } = require('../../cli/media');
const links = require('./links');
const HAS = links.pageHas();
let noLink = 0, linked = 0;

const GUIA = __dirname;
const ROOT = path.join(GUIA, '..', '..');
const EX = path.join(ROOT, 'exemplos');
const CLI = path.join(ROOT, 'cli', 'weasel.js');

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const LINKS_ONLY = args.includes('--links'); // só escreve os links, sem fazer as imagens de novo
const only = args.filter((a) => !a.startsWith('--'));

// ---------- a página dos atalhos (24-atalhos.md), escrita a partir de js/keys.js ----------
// A mesma lista mostra a folha do editor (Ajuda › Atalhos do teclado). Com --check, a página precisa estar igual à
// que sairia agora; sem, ela é escrita de novo. Nos dois casos, toda tecla dos menus, das ações das linhas do tempo e
// toda letra de ferramenta precisam estar na lista.
require(path.join(ROOT, 'js', 'keys.js'));
const KEYS_MD = '24-atalhos.md';
function keysPage() {
  const K = W.keys, out = [];
  const keyText = (it) => K.list(it.k).map((k) => '`' + k + '`').join(' ou ') + (it.mac ? ` (no Mac, ${K.list(it.mac).map((k) => '`' + k + '`').join(' ou ')})` : '');
  const nav = '[← O editor](23-editor.md) · [Índice](README.md) · [Próximo: Problemas comuns →](25-problemas.md)';
  out.push('# 24. Atalhos do teclado', '', nav, '');
  out.push('<!-- Esta página é escrita pelo npm run docs a partir de js/keys.js. Para mudar um atalho, mude a lista. -->', '');
  out.push('Esta é a lista de todos os atalhos do editor. No editor, a mesma lista fica em **Ajuda › Atalhos do teclado** (**Shift+F1** ou **Ctrl+?**), com uma busca em cima.', '');
  out.push(K.intro, '', K.macNote, '');
  for (const g of K.groups) {
    out.push(`## ${g.title}`, '');
    if (g.note) out.push(g.note, '');
    out.push('| Tecla | O que faz | Onde vale |', '|---|---|---|');
    for (const it of g.items) out.push(`| ${keyText(it)} | ${it.d} | ${it.w || g.where || 'no desenho'} |`);
    out.push('');
  }
  out.push(nav, '');
  return out.join('\n');
}
function keysProblems() {
  const K = W.keys, all = new Set(), tools = new Map(), probs = [];
  for (const g of K.groups) for (const it of g.items) { for (const k of K.list(it.k)) all.add(k); if (it.tool) tools.set(it.tool, it); }
  const src = (f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  const shell = src('ui-shell.js');
  for (const m of shell.matchAll(/\{ id: '(\w+)', key: '((?:\\\\|[^'])*)'(, shift: true)?/g)) {
    if (!m[2]) continue;
    const label = (m[3] ? 'Shift+' : '') + m[2].replace(/\\\\/g, '\\').toUpperCase(), it = tools.get(m[1]);
    if (!it) probs.push(`a ferramenta "${m[1]}" (${label}) não está em js/keys.js`);
    else if (it.k !== label) probs.push(`a ferramenta "${m[1]}" é ${label}, e js/keys.js diz ${it.k}`);
  }
  for (const f of ['ui-shell.js', 'ui-symbols.js']) {
    // a tecla entre aspas simples ou duplas (a do Ctrl+' tem uma aspa simples dentro)
    for (const m of src(f).matchAll(/label: '([^']*)', key: (?:'([^']+)'|"([^"]+)")/g)) { const key = m[2] || m[3]; if (!all.has(key)) probs.push(`a tecla ${key} do menu "${m[1]}" (${f}) não está em js/keys.js`); }
  }
  for (const f of ['ui-anim.js', 'ui-film.js']) {
    for (const m of src(f).matchAll(/<kbd>([^<]+)<\/kbd>/g)) if (m[1] !== 'clique' && !all.has(m[1])) probs.push(`a tecla ${m[1]} (${f}) não está em js/keys.js`);
  }
  return probs;
}
let keysBad = 0;
for (const p of keysProblems()) { keysBad++; console.log(`atalhos: ${p}`); }
// a referência (todo comando e toda opção), as funções, a linha de comando e os links entre os capítulos
for (const p of require('./conferir').all(W, fs.readdirSync(GUIA).filter((f) => /\.md$/.test(f)))) { keysBad++; console.log(p); }
if (!only.length || only.some((o) => KEYS_MD.includes(o))) {
  const file = path.join(GUIA, KEYS_MD), page = keysPage();
  const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
  if (CHECK) { if (now !== page) { keysBad++; console.log(`${KEYS_MD}: a página está velha (rode npm run docs)`); } } else if (now !== page) fs.writeFileSync(file, page);
}

// Os blocos de cada capítulo, com as ordens que vêm antes deles: o blocks e o resolver estão em blocos.js.
const files = fs.readdirSync(GUIA).filter((f) => /\.md$/.test(f)).sort().filter((f) => !only.length || only.some((o) => f.includes(o)));
let bad = keysBad, made = 0, checked = 0;
const used = new Set();
// arquivos dos blocos <!-- arquivo: … -->: a linha de comando roda numa cópia de exemplos/ com eles dentro
let tmp = null;
const workDir = (virt) => {
  if (!virt.size) return EX;
  if (!tmp) { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-guia-')); fs.cpSync(EX, tmp, { recursive: true }); }
  for (const [name, code] of virt) fs.writeFileSync(path.join(tmp, name), code);
  return tmp;
};
for (const f of files) {
  const virt = new Map();
  const chapterLinks = [];
  let k = 0;
  for (const b of blocks(path.join(GUIA, f))) {
    checked++;
    k++;
    // o link do bloco leva só os arquivos de antes dele (um <!-- arquivo --> é o próprio bloco, que vai como o código)
    const before = new Map(virt);
    const own = b.jobs.find((j) => j.kind === 'arquivo');
    for (const j of b.jobs) if (j.kind === 'arquivo') virt.set(j.rest.trim(), b.code);
    const fromEx = resolver(EX);
    // os nomes que o bloco pede ao ser lido: eles dizem se o link precisa levar arquivos, ou se não dá para ter link
    const asked = { files: [], media: [] };
    const mediaEx = makeMediaResolver(() => EX);
    const po = {
      file: 'guia.weasel',
      resolve: (name, from) => { if (!asked.files.includes(name)) asked.files.push(name); return virt.has(name) ? virt.get(name) : fromEx(name, from); },
      media: (name, from) => { if (!asked.media.includes(name)) asked.media.push(name); return mediaEx(name, from); },
    };
    const model = W.lang.parse(b.code, po);
    // os avisos da linguagem e os do --check (o que não aparece); um aviso de propósito leva <!-- aviso: texto -->
    const warns = [...model.errors];
    if (!model.errors.some((e) => e.level === 'error')) warns.push(...lookWarnings(model, b.code, (variant) => W.lang.parse(b.code, Object.assign({}, po, { variant }))));
    const lk = links.linkFor(b.code, own ? own.rest.trim().replace(/\.weasel$/, '') : `guia-${f.replace(/\.md$/, '')}-${k}`, asked, before, HAS);
    chapterLinks.push(lk.url ? lk : null);
    if (lk.url) linked++; else noLink++;
    for (const p of expectedWarnings(warns, b.jobs)) {
      bad++;
      console.log(`${f}:${p.line === null ? b.line : b.line + p.line}: ${p.msg}`);
    }
    for (const j of b.jobs) {
      if (j.kind !== 'gerar') continue;
      const [out, ...opts] = j.rest.split(/\s+/).filter(Boolean);
      if (!out) { bad++; console.log(`${f}:${b.line}: gerar sem o nome da imagem`); continue; }
      used.add(path.normalize(out));
      if (!b.text.includes(`(${out})`)) console.log(`${f}:${b.line}: aviso: a imagem ${out} não aparece no texto`);
      if (CHECK || LINKS_ONLY) continue;
      const r = spawnSync(process.execPath, [CLI, '-', '-o', path.join(GUIA, out), '--quiet', ...opts], { cwd: workDir(virt), input: b.code, encoding: 'utf8' });
      if (r.status !== 0) { bad++; console.log(`${f}:${b.line}: ${out} falhou\n${r.stderr || r.stdout}`); } else made++;
    }
  }
  // os links "Abrir na página": o --check confere, o npm run docs escreve
  const file = path.join(GUIA, f), text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (CHECK) {
    const bl = blocks(file);
    for (const p of links.checkLinks(text, chapterLinks)) { bad++; console.log(`${f}:${bl[p.i].line}: ${p.msg}`); }
  } else {
    const next = links.applyLinks(text, chapterLinks);
    if (next !== text) fs.writeFileSync(file, next);
  }
}
// imagens que nenhum bloco gera mais (o .json de uma sprite sheet vem junto com o .png dela)
if (!only.length && fs.existsSync(path.join(GUIA, 'img'))) {
  const bases = new Set([...used].map((u) => u.replace(/\.[^.]+$/, '')));
  for (const img of fs.readdirSync(path.join(GUIA, 'img'))) {
    if (!bases.has(path.normalize(`img/${img}`).replace(/\.[^.]+$/, ''))) console.log(`aviso: img/${img} não é gerada por nenhum exemplo`);
  }
}
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
console.log(`guia: ${linked} links "Abrir na página", ${noLink} blocos sem link (usam um arquivo que a página não tem)`);
console.log(CHECK ? `guia: ${checked} exemplos conferidos, ${bad} problema(s)` : `guia: ${made} imagens, ${checked} exemplos, ${bad} problema(s)`);
process.exit(bad ? 1 : 0);
