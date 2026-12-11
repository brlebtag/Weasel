/* Weasel — o diagrama do Wombat: um actor com um arquivo .wombat (o diagrama por código, irmão do Weasel).
   O Weasel chama o Wombat, que desenha o SVG numa pasta de cache ao lado do filme (.weasel-cache/wombat/). O nome do
   SVG é o md5 do texto do diagrama somado à versão do Wombat: o mesmo diagrama dá o mesmo desenho, então o cache nunca
   fica velho, e na segunda vez nada é calculado. Um .wombat não lê outro arquivo, então o texto basta.

   O SVG sai com --text-curves: as letras viram contornos, e o desenho não depende das fontes do computador.

   Onde está o Wombat: a variável WEASEL_WOMBAT (a pasta do Wombat, ou o cli/wombat.js dela); sem ela, uma pasta
   Wombat ao lado da do Weasel. Usado pela linha de comando (cli/media.js) e pelo servidor (cli/web.js). */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HELP = 'ponha a pasta do Wombat ao lado da do Weasel, ou diga onde ela está com a variável WEASEL_WOMBAT (ex.: WEASEL_WOMBAT=C:/projetos/Wombat)';

// o cli/wombat.js do Wombat, ou null
function findWombat() {
  const env = process.env.WEASEL_WOMBAT;
  const cands = env ? [env] : [path.join(ROOT, '..', 'Wombat')];
  for (const c of cands) {
    const p = path.resolve(c);
    if (/\.js$/i.test(p) && fs.existsSync(p)) return p;
    const js = path.join(p, 'cli', 'wombat.js');
    if (fs.existsSync(js)) return js;
  }
  return null;
}

function wombatVersion(js) {
  try { return JSON.parse(fs.readFileSync(path.join(path.dirname(js), '..', 'package.json'), 'utf8')).version || '?'; } catch (e) { return '?'; }
}

// um aviso ou erro do Wombat como texto: arquivo:linha:coluna: texto
const said = (e, file) => (typeof e === 'string' ? e : `${path.basename(e.file || file)}:${e.line}${e.col ? ':' + e.col : ''}: ${e.text || e.message || ''}`);

// Desenha (ou acha no cache) o diagrama de um .wombat. Devolve { svg (o caminho), w, h, version, warnings: [texto] }
// ou { error }: o erro do diagrama como o Wombat escreve (arquivo:linha:coluna: …).
function render(file, cacheDir) {
  const js = findWombat();
  if (!js) return { error: `${path.basename(file)}: não achei o Wombat, que desenha os diagramas dos arquivos .wombat: ${HELP}` };
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return { error: `não consegui ler ${path.basename(file)} (${e.code || e.message})` }; }
  const version = wombatVersion(js);
  const key = crypto.createHash('md5').update(`${text}\n${version}`).digest('hex');
  const svg = path.join(cacheDir, `${key}.svg`), meta = path.join(cacheDir, `${key}.json`);
  if (fs.existsSync(meta) && fs.existsSync(svg)) {
    try { return JSON.parse(fs.readFileSync(meta, 'utf8')); } catch (e) { /* desenha de novo */ }
  }
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    // a pasta do cache não vai para o git
    const ign = path.join(path.dirname(cacheDir), '.gitignore');
    if (path.basename(path.dirname(cacheDir)) === '.weasel-cache' && !fs.existsSync(ign)) fs.writeFileSync(ign, '*\n');
  } catch (e) { return { error: `não consegui criar a pasta do cache ${cacheDir} (${e.code || e.message})` }; }
  const r = spawnSync(process.execPath, [js, file, '-o', svg, '--text-curves', '--json', '-q'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let out = null;
  try { out = JSON.parse(r.stdout); } catch (e) { /* sem JSON: o erro vem no stderr */ }
  if (r.error || !out) return { error: `${path.basename(file)}: o Wombat falhou${r.status !== null ? ` (${r.status})` : ''}: ${((r.stderr || '') + (r.error ? r.error.message : '')).trim() || 'sem mensagem'}` };
  if (out.errors && out.errors.length) {
    const more = out.errors.length > 1 ? ` (e mais ${out.errors.length - 1} erro${out.errors.length > 2 ? 's' : ''})` : '';
    return { error: said(out.errors[0], file) + more, wombat: true };
  }
  if (!fs.existsSync(svg) || !(out.width > 0) || !(out.height > 0)) return { error: `${path.basename(file)}: o Wombat não desenhou o diagrama` };
  const doc = { svg, w: out.width, h: out.height, version, warnings: (out.warnings || []).map((w) => said(w, file)) };
  fs.writeFileSync(meta, JSON.stringify(doc, null, 1));
  return doc;
}

module.exports = { findWombat, render, HELP };
