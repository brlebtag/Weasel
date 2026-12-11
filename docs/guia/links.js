/* Weasel — os links "✎ Abrir na página" do guia (a regra está em js/guia-link.js). O gerar.js chama:
   - pageHas(): os arquivos que a página já tem (os exemplos de js/examples.js e os sons deles);
   - linkFor(...): o link de um bloco, ou { why } quando ele usa um arquivo que a página não tem;
   - applyLinks(text, links): o capítulo com os links escritos (ou trocados) logo depois de cada bloco;
   - checkLinks(text, links): os blocos cujo link não abre exatamente o código esperado.
   O link compara o código aberto, e não os bytes comprimidos: outro Node pode comprimir de outro jeito. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
require('../../cli/runtime');
require('../../js/guia-link.js');
const L = globalThis.Weasel.guiaLink;

const ROOT = path.join(__dirname, '..', '..');

// os exemplos que a página tem: { files: Set de 'cavaleiro.weasel'…, media: Set de 'som/grilos.wav'… }
function pageHas() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'examples.js'), 'utf8'), ctx);
  const W = ctx.window.Weasel;
  return { files: new Set(W.examples.map((e) => e.file + '.weasel')), media: new Set(Object.keys(W.exampleMedia || {})) };
}

const pack = (s) => zlib.deflateRawSync(Buffer.from(s, 'utf8'), { level: 9 }).toString('base64url');
const unpack = (s) => zlib.inflateRawSync(Buffer.from(s, 'base64url')).toString('utf8');

// o link de um bloco. asked: os nomes que o bloco pediu ao ler (include, actor) e os sons (audio); virt: os arquivos
// do capítulo (<!-- arquivo -->); has: o pageHas(). Devolve { url, name, code, files } ou { why }
function linkFor(code, name, asked, virt, has) {
  const files = {};
  for (const n of asked.files) {
    if (virt.has(n)) files[n] = virt.get(n);
    else if (!has.files.has(n) && !has.files.has(n + '.weasel')) return { why: `usa ${n}, que a página não tem` };
  }
  for (const n of asked.media) if (!has.media.has(n)) return { why: `usa o som ${n}, que a página não tem` };
  for (const t of [code, ...Object.values(files)]) {
    const m = /^\s*ref\s+\S+\s+"([^"]+)"/m.exec(t);
    if (m) return { why: `usa a imagem ${m[1]}` };
  }
  const extra = Object.keys(files).length ? `&junto=${pack(JSON.stringify(files))}` : '';
  return { url: `${L.PAGE}#codigo=${pack(code)}&nome=${encodeURIComponent(name)}${extra}`, name, code, files };
}

// o que um link leva: { code, name, files } (ou null, se não abre)
function readLink(url) {
  const m = /#codigo=([A-Za-z0-9_-]+)&nome=([^&)\s]*)(?:&junto=([A-Za-z0-9_-]+))?$/.exec(url);
  if (!m) return null;
  try { return { code: unpack(m[1]), name: decodeURIComponent(m[2]), files: m[3] ? JSON.parse(unpack(m[3])) : {} }; } catch (e) { return null; }
}

// onde cada bloco do capítulo termina, e o link que já está escrito depois dele: [{ end, link: { from, to, url } | null }]
const BLOCK = /((?:<!--\s*(?:gerar|conferir|arquivo|aviso)\b[^>]*-->\s*\n)+)```weasel\n([\s\S]*?)\n```/g;
const AFTER = new RegExp(`^\\n\\n\\[${L.TEXT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\((\\S+)\\)`);
function spots(text) {
  const out = [];
  let m;
  BLOCK.lastIndex = 0;
  while ((m = BLOCK.exec(text))) {
    const end = m.index + m[0].length;
    const a = AFTER.exec(text.slice(end));
    out.push({ end, link: a ? { from: end, to: end + a[0].length, url: a[1] } : null });
  }
  return out;
}

// o capítulo com os links: links[i] é o link do bloco i (ou null, sem link)
function applyLinks(text, links) {
  const sp = spots(text);
  let out = '', at = 0;
  sp.forEach((s, i) => {
    out += text.slice(at, s.end);
    if (links[i] && links[i].url) out += `\n\n[${L.TEXT}](${links[i].url})`;
    at = s.link ? s.link.to : s.end;
  });
  return out + text.slice(at);
}

// os problemas: [{ i (o bloco), msg }]
function checkLinks(text, links) {
  const out = [];
  spots(text).forEach((s, i) => {
    const want = links[i] && links[i].url ? links[i] : null;
    if (!want && s.link) { out.push({ i, msg: 'o bloco tem um link "Abrir na página" que não devia ter: rode npm run docs' }); return; }
    if (want && !s.link) { out.push({ i, msg: 'falta o link "Abrir na página" depois do bloco: rode npm run docs' }); return; }
    if (!want) return;
    const got = readLink(s.link.url);
    if (!got || got.code !== want.code || got.name !== want.name || JSON.stringify(got.files) !== JSON.stringify(want.files)) out.push({ i, msg: 'o link "Abrir na página" não abre o código deste bloco: rode npm run docs' });
  });
  return out;
}

module.exports = { pageHas, linkFor, readLink, applyLinks, checkLinks };
