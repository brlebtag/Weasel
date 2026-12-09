#!/usr/bin/env node
/* Um Ferret de mentira, para os testes da trilha (test/regress.js, _trilha): responde como o cli/ferret.js do Ferret
   (ferret musica.ferret -o x.wav --json -q), sem fazer música. Grava um WAV pequeno com um tom (2 s de música e
   0,5 s de cauda, 8 kHz) e, com loop= no texto, o _loop.wav (1,5 s, do compasso 2). Com a palavra "quebrada" no
   texto, devolve um erro na linha 2; sem "arrange", só efeitos. FERRET_FALSO_CONTA: um arquivo onde cada chamada
   escreve uma linha (para ver o cache). */
'use strict';
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2), file = args[0], out = args[args.indexOf('-o') + 1];
if (process.env.FERRET_FALSO_CONTA) fs.appendFileSync(process.env.FERRET_FALSO_CONTA, `${path.basename(file)}\n`);
const text = fs.readFileSync(file, 'utf8'), name = path.basename(file);
const say = (doc, code) => { console.log(JSON.stringify(doc, null, 2)); process.exitCode = code; };
if (text.includes('quebrada')) say({ file: name, warnings: [], error: { file: name, line: 2, col: 1, text: 'não conheço "quebrada"' } }, 1);
else if (!text.includes('arrange')) say({ file: name, warnings: [], efeitos: [] }, 0);
else {
  const RATE = 8000;
  const wav = (secs, hz) => {
    const n = Math.round(secs * RATE), b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
    b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin((2 * Math.PI * hz * i) / RATE)), 44 + i * 2);
    return b;
  };
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, wav(2.5, 440));
  const doc = { file: name, warnings: [], wav: { path: out, songSec: 2, tailSec: 0.5, lufs: -16, peak: -1, tempo: 120, meter: '4/4', bars: 4, barSec: 2 / 4, sections: [{ name: 'intro', bar: 1, bars: 1, sec: 0 }, { name: 'a', bar: 2, bars: 3, sec: 0.5 }] } };
  if (text.includes('loop=')) {
    const lp = out.replace(/\.wav$/i, '_loop.wav');
    fs.writeFileSync(lp, wav(1.5, 660));
    doc.loop = { path: lp, sec: 1.5, fromBar: 2, seamOk: true };
  }
  say(doc, 0);
}
