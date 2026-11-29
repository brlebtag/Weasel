#!/usr/bin/env node
/* Weasel — a versão em todos os lugares de uma vez (npm run versao). Cada etapa é uma versão, e ela aparece em três
   arquivos: o package.json, o package-lock.json (no começo e no pacote "") e os ?v= do index.html (que fazem o
   navegador buscar os arquivos novos).

     npm run versao 1.93.0       troca a versão nos três, depois de conferir que eles estão na mesma
     npm run versao -- --check   só confere que os três batem (o npm test roda); saída 1 se não batem
     npm run versao 1.93.0 -- --force   troca mesmo com os três diferentes, ou com uma versão menor (para consertar)

   --dir pasta: a pasta do Weasel (padrão: a pasta de onde o comando roda; os testes usam uma cópia). */
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const flag = (k) => args.includes(k);
const dirAt = args.indexOf('--dir');
const dir = dirAt >= 0 ? args[dirAt + 1] : process.cwd();
const want = args.find((a, i) => !a.startsWith('--') && !(dirAt >= 0 && i === dirAt + 1));
const fail = (msg, code) => { console.error(`versao: ${msg}`); process.exit(code === undefined ? 1 : code); };
const FILES = { pkg: path.join(dir, 'package.json'), lock: path.join(dir, 'package-lock.json'), html: path.join(dir, 'index.html') };
for (const f of Object.values(FILES)) if (!fs.existsSync(f)) fail(`não achei ${path.basename(f)} em ${dir} (rode da pasta do Weasel, ou use --dir)`, 2);

// onde a versão está em cada arquivo: o texto e as marcas achadas
const PKG = /("version":\s*")(\d+\.\d+\.\d+)(")/;
const LOCK_TOP = /^(\{\s*"name":\s*"[^"]*",\s*"version":\s*")(\d+\.\d+\.\d+)(")/;
const LOCK_PKG = /("":\s*\{\s*"name":\s*"[^"]*",\s*"version":\s*")(\d+\.\d+\.\d+)(")/;
const HTML = /\?v=(\d+\.\d+\.\d+)/g;
const text = { pkg: fs.readFileSync(FILES.pkg, 'utf8'), lock: fs.readFileSync(FILES.lock, 'utf8'), html: fs.readFileSync(FILES.html, 'utf8') };
const found = {
  pkg: (PKG.exec(text.pkg) || [])[2] || null,
  lockTop: (LOCK_TOP.exec(text.lock) || [])[2] || null,
  lockPkg: (LOCK_PKG.exec(text.lock) || [])[2] || null,
  html: [...text.html.matchAll(HTML)].map((m) => m[1]),
};
if (!found.pkg) fail('o package.json não tem "version"', 2);
if (!found.lockTop || !found.lockPkg) fail('não achei as duas versões do package-lock.json (no começo e no pacote "")', 2);
if (!found.html.length) fail('o index.html não tem nenhum ?v=', 2);

// as versões que não batem com a do package.json
const cur = found.pkg, htmlOther = [...new Set(found.html.filter((v) => v !== cur))];
const wrong = [];
if (found.lockTop !== cur || found.lockPkg !== cur) wrong.push(`package-lock.json em ${[...new Set([found.lockTop, found.lockPkg])].join(' e ')}`);
if (htmlOther.length) wrong.push(`index.html com ${found.html.filter((v) => v !== cur).length} de ${found.html.length} ?v= em ${htmlOther.join(', ')}`);
const where = `package.json, package-lock.json (2) e index.html (${found.html.length} ?v=)`;

if (flag('--check')) {
  if (wrong.length) fail(`as versões não batem: package.json em ${cur}, ${wrong.join('; ')}. Para acertar: npm run versao ${cur} -- --force`);
  console.log(`versão ${cur}: ${where} batem`);
  process.exit(0);
}

if (!want) fail('diga a versão nova: npm run versao 1.93.0 (ou --check, para só conferir)', 2);
if (!/^\d+\.\d+\.\d+$/.test(want)) fail(`"${want}" não é uma versão: use três números, como 1.93.0`, 2);
const force = flag('--force');
if (wrong.length && !force) fail(`as versões não batem (package.json em ${cur}, ${wrong.join('; ')}), e nada mudou. Para trocar todas: npm run versao ${want} -- --force`);
const num = (v) => v.split('.').map(Number), less = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
if (want === cur && !wrong.length) { console.log(`versão ${cur}: já está nos três (${where})`); process.exit(0); }
if (less(want, cur) && !force) fail(`${want} é menor que a versão de agora (${cur}), e nada mudou. Para voltar mesmo: npm run versao ${want} -- --force`);

const out = {
  pkg: text.pkg.replace(PKG, (m, a, v, b) => a + want + b),
  lock: text.lock.replace(LOCK_TOP, (m, a, v, b) => a + want + b).replace(LOCK_PKG, (m, a, v, b) => a + want + b),
  html: text.html.replace(HTML, `?v=${want}`),
};
for (const k of Object.keys(FILES)) if (out[k] !== text[k]) fs.writeFileSync(FILES[k], out[k]);
// o que mudou em cada arquivo (o que já estava na versão nova diz isso)
const say = (name, vs, n) => { const u = [...new Set(vs)]; console.log(u.length === 1 && u[0] === want ? `${name}: já estava em ${want}` : `${name}: ${u.join(' e ')} → ${want}${n ? ` (${n})` : ''}`); };
say('package.json', [cur]);
say('package-lock.json', [found.lockTop, found.lockPkg], '2');
say('index.html', found.html, `${found.html.length} ?v=`);
