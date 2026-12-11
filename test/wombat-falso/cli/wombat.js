#!/usr/bin/env node
/* Um Wombat de mentira, para os testes do diagrama (test/regress.js, _diagrama): responde como o cli/wombat.js do
   Wombat (wombat diagrama.wombat -o x.svg --text-curves --json -q), sem arrumar caixas. Desenha um SVG de 80×50 com um
   fundo claro, uma caixa e uma linha (só formas, sem texto, como o --text-curves). Com a palavra "quebrado" no texto,
   devolve dois erros, na linha 2 e na 3; com "torto", um aviso. WOMBAT_FALSO_CONTA: um arquivo onde cada chamada
   escreve uma linha (para ver o cache). */
'use strict';
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2), file = args[0], out = args[args.indexOf('-o') + 1];
if (process.env.WOMBAT_FALSO_CONTA) fs.appendFileSync(process.env.WOMBAT_FALSO_CONTA, `${path.basename(file)} ${args.includes('--text-curves') ? 'curvas' : 'texto'}\n`);
const text = fs.readFileSync(file, 'utf8'), name = path.basename(file);
const say = (doc, code) => { console.log(JSON.stringify(doc, null, 2)); process.exitCode = code; };
if (text.includes('quebrado')) {
  const e = (line) => ({ file: name, line, col: 1, text: `"quebrado" does not start a statement` });
  say({ file: name, version: '0.0.0-teste', errors: [e(2), e(3)], warnings: [] }, 1);
} else {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50" viewBox="0 0 80 50"><rect width="80" height="50" fill="#ffffff"/><rect x="10" y="10" width="30" height="20" rx="3" fill="#e8f0ff" stroke="#334" stroke-width="1.5"/><path d="M40 20H70V40" fill="none" stroke="#c33" stroke-width="2"/></svg>\n');
  const warnings = text.includes('torto') ? [{ file: name, line: 1, col: 1, text: 'two boxes overlap' }] : [];
  say({ picture: out, file: name, kind: 'free', width: 80, height: 50, version: '0.0.0-teste', warnings }, 0);
}
