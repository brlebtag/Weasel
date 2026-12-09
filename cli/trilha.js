/* Weasel — a trilha do Ferret: um audio com um arquivo .ferret (a música por código, irmã do Weasel).
   O Weasel chama o Ferret, que grava o WAV numa pasta de cache ao lado do filme (.weasel-cache/ferret/). O nome do
   WAV é o md5 do texto da música somado à versão do Ferret: a mesma música dá o mesmo som, então o cache nunca
   fica velho, e na segunda vez nada é calculado. Com loop= no arrange, o Ferret grava também o _loop.wav, que
   emenda em si mesmo.

   Onde está o Ferret: a variável WEASEL_FERRET (a pasta do Ferret, ou o cli/ferret.js dela); sem ela, uma pasta
   Ferret ao lado da do Weasel. Usado pela linha de comando (cli/media.js) e pelo servidor (cli/web.js). */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HELP = 'ponha a pasta do Ferret ao lado da do Weasel, ou diga onde ela está com a variável WEASEL_FERRET (ex.: WEASEL_FERRET=C:/projetos/Ferret)';

// o cli/ferret.js do Ferret, ou null
function findFerret() {
  const env = process.env.WEASEL_FERRET;
  const cands = env ? [env] : [path.join(ROOT, '..', 'Ferret')];
  for (const c of cands) {
    const p = path.resolve(c);
    if (/\.js$/i.test(p) && fs.existsSync(p)) return p;
    const js = path.join(p, 'cli', 'ferret.js');
    if (fs.existsSync(js)) return js;
  }
  return null;
}

function ferretVersion(js) {
  try { return JSON.parse(fs.readFileSync(path.join(path.dirname(js), '..', 'package.json'), 'utf8')).version || '?'; } catch (e) { return '?'; }
}

// Grava (ou acha no cache) a música de um .ferret. Devolve { wav, songSec, loop: { wav, sec } | null, sections, … }
// ou { error }: o erro da música como o Ferret escreve (arquivo:linha:coluna erro: …).
function render(file, cacheDir) {
  const js = findFerret();
  if (!js) return { error: `${path.basename(file)}: não achei o Ferret, que grava a música dos arquivos .ferret: ${HELP}` };
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return { error: `não consegui ler ${path.basename(file)} (${e.code || e.message})` }; }
  const version = ferretVersion(js);
  const key = crypto.createHash('md5').update(`${text}\n${version}`).digest('hex');
  const wav = path.join(cacheDir, `${key}.wav`), meta = path.join(cacheDir, `${key}.json`);
  if (fs.existsSync(meta) && fs.existsSync(wav)) {
    try { const doc = JSON.parse(fs.readFileSync(meta, 'utf8')); if (!doc.loop || fs.existsSync(doc.loop.wav)) return doc; } catch (e) { /* grava de novo */ }
  }
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    // a pasta do cache não vai para o git
    const ign = path.join(path.dirname(cacheDir), '.gitignore');
    if (path.basename(path.dirname(cacheDir)) === '.weasel-cache' && !fs.existsSync(ign)) fs.writeFileSync(ign, '*\n');
  } catch (e) { return { error: `não consegui criar a pasta do cache ${cacheDir} (${e.code || e.message})` }; }
  const r = spawnSync(process.execPath, [js, file, '-o', wav, '--json', '-q'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let out = null;
  try { out = JSON.parse(r.stdout); } catch (e) { /* sem JSON: o erro vem no stderr */ }
  if (r.error || !out) return { error: `${path.basename(file)}: o Ferret falhou${r.status !== null ? ` (${r.status})` : ''}: ${((r.stderr || '') + (r.error ? r.error.message : '')).trim() || 'sem mensagem'}` };
  if (out.error) {
    const e = out.error;
    return { error: `${e.file || path.basename(file)}:${e.line}:${e.col}: ${e.text}`, ferret: true };
  }
  if (!out.wav) return { error: `${path.basename(file)} só tem efeitos (sfx): o audio precisa de uma música, com song e arrange` };
  const doc = {
    wav, version, songSec: out.wav.songSec, tailSec: out.wav.tailSec, tempo: out.wav.tempo, meter: out.wav.meter, barSec: out.wav.barSec,
    sections: out.wav.sections || [], loop: out.loop ? { wav: path.resolve(out.loop.path), sec: out.loop.sec, fromBar: out.loop.fromBar } : null,
    warnings: (out.warnings || []).length,
  };
  fs.writeFileSync(meta, JSON.stringify(doc, null, 1));
  return doc;
}

module.exports = { findFerret, render, HELP };
