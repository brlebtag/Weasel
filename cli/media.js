/* Weasel — sons na linha de comando: acha o arquivo (relativo ao arquivo que usa), lê o .wav (o lip sync
   automático precisa das amostras) e pergunta a duração dos outros formatos (.mp3, .ogg…) ao ffprobe. */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { W } = require('./runtime');
// a ponte com o Ferret só carrega quando um audio usa um .ferret
let trilhaMod = null;
const trilha = () => trilhaMod || (trilhaMod = require('./trilha'));
// e a ponte com o Wombat, quando um actor usa um .wombat
let diagramaMod = null;
const diagrama = () => diagramaMod || (diagramaMod = require('./diagrama'));

let probeBin;
function probeDuration(file) {
  if (probeBin === undefined) {
    probeBin = null;
    for (const bin of [process.env.WEASEL_FFPROBE, 'ffprobe'].filter(Boolean)) {
      const r = spawnSync(bin, ['-version'], { encoding: 'utf8' });
      if (!r.error && r.status === 0) { probeBin = bin; break; }
    }
  }
  if (!probeBin) return null;
  const r = spawnSync(probeBin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  const d = parseFloat(r.stdout);
  return Number.isFinite(d) ? d : null;
}

// só o cabeçalho de um .wav, lido aos pedaços (sem carregar as amostras)
function wavHeader(p) {
  const fd = fs.openSync(p, 'r');
  try {
    const at = (o, n) => {
      const b = Buffer.alloc(n);
      return b.subarray(0, fs.readSync(fd, b, 0, n, o));
    };
    return W.audio.wavInfo(at, fs.fstatSync(fd).size);
  } finally {
    fs.closeSync(fd);
  }
}

// dirOf(arquivo que usa) → pasta onde procurar; onFile(caminho) é avisado de cada som achado (--watch).
// opts.header (as threads do filme): do .wav, só o cabeçalho; as bocas do lip sync automático chegam prontas em
// opts.cues (caminho → deixas), calculadas uma vez só por quem abriu as threads (20 minutos de som a 48 kHz são
// 230 MB de amostras em cada thread).
function makeMediaResolver(dirOf, onFile, opts) {
  opts = opts || {};
  const cache = new Map();
  const media = (name, from) => {
    const p = path.resolve(dirOf(from), name);
    if (cache.has(p)) return cache.get(p);
    let info = null;
    if (/\.ferret$/i.test(p) && fs.existsSync(p)) {
      // a trilha do Ferret: o WAV gravado no cache, ao lado do arquivo que usa o audio (cli/trilha.js)
      if (onFile) onFile(p);
      const t = trilha().render(p, path.join(dirOf(from), '.weasel-cache', 'ferret'));
      if (t.error) info = { error: t.error };
      else {
        const read = (w) => Object.assign(opts.header ? wavHeader(w) : W.audio.parseWav(fs.readFileSync(w)), { path: w });
        info = read(t.wav);
        info.ferret = { songSec: t.songSec, tempo: t.tempo, meter: t.meter, barSec: t.barSec, sections: t.sections, warnings: t.warnings };
        // loop: a música inteira uma vez (com a introdução), depois o _loop.wav, que emenda em si mesmo
        // a troca é no fim da música: onde o loop começa (o compasso dele) mais o tamanho do _loop.wav (o songSec do
        // Ferret vem arredondado, e a troca uns 70 pontos antes estala)
        if (t.loop) { info.loop = read(t.loop.wav); info.loopAt = (t.loop.fromBar - 1) * t.barSec + info.loop.duration; }
      }
      cache.set(p, info);
      return info;
    }
    if (fs.existsSync(p)) {
      try {
        info = opts.header ? wavHeader(p) : W.audio.parseWav(fs.readFileSync(p));
      } catch (e) {
        info = { kind: 'other', duration: probeDuration(p), mono: null };
      }
      info.path = p;
      if (opts.cues && opts.cues[p]) info.autoCues = opts.cues[p];
      if (onFile) onFile(p);
    }
    cache.set(p, info);
    return info;
  };
  // o diagrama do Wombat de um actor (cli/diagrama.js): o SVG gravado no cache, ao lado do arquivo que usa o ator.
  // { svg (o texto), w, h, warnings } ou { error }; null quando o arquivo não existe
  const diagrams = new Map();
  media.diagram = (name, from) => {
    const p = path.resolve(dirOf(from), name);
    if (diagrams.has(p)) return diagrams.get(p);
    let info = null;
    if (fs.existsSync(p)) {
      if (onFile) onFile(p);
      const d = diagrama().render(p, path.join(dirOf(from), '.weasel-cache', 'wombat'));
      info = d.error ? { error: d.error } : { svg: fs.readFileSync(d.svg, 'utf8'), w: d.w, h: d.h, warnings: d.warnings, path: d.svg };
    }
    diagrams.set(p, info);
    return info;
  };
  return media;
}

module.exports = { makeMediaResolver, probeDuration };
