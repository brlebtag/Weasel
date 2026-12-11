#!/usr/bin/env node
/* Weasel — servidor local do editor web (npm run web). Só usa o Node, sem dependências:
   serve a pasta do projeto e mostra os endereços (localhost, IPv4 e na rede), clicáveis no terminal.

     npm run web                        http://localhost:5317/
     npm run web -- --port 8080         outra porta
     npm run web -- --dir vitoriano/    o editor abre os .weasel dessa pasta (lê e grava no disco, e recarrega
                                        o que muda lá), e a galeria das peças em /galeria

   Com --dir, o editor pergunta a lista em /__dir/info; sem ela (GitHub Pages, o arquivo aberto direto), ele usa os
   arquivos guardados no navegador, como sempre. Gravar só vale do próprio computador (o celular na rede só vê).
*/
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const VERSION = require(path.join(ROOT, 'package.json')).version;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.weasel': 'text/plain; charset=utf-8', '.tsv': 'text/plain; charset=utf-8', '.srt': 'text/plain; charset=utf-8', '.vtt': 'text/vtt; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.m4a': 'audio/mp4', '.flac': 'audio/flac',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.zip': 'application/zip',
};
const IMAGES = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];

const args = process.argv.slice(2);
let port = 5317;
const pi = args.indexOf('--port');
if (pi >= 0) port = Number(args[pi + 1]);
if (!Number.isInteger(port) || port < 1 || port > 65535) { console.error('weasel: use --port com um número de 1 a 65535'); process.exit(2); }
// --dir: a pasta cujos arquivos o editor abre
let DIR = null;
const di = args.indexOf('--dir');
if (di >= 0) {
  if (!args[di + 1]) { console.error('weasel: use --dir <pasta>'); process.exit(2); }
  DIR = path.resolve(args[di + 1]);
  if (!fs.existsSync(DIR) || !fs.statSync(DIR).isDirectory()) { console.error(`weasel: não achei a pasta "${args[di + 1]}"`); process.exit(2); }
}
const SKIP = new Set(['.git', 'node_modules']);

// ---------- a pasta (--dir) ----------
// os arquivos da pasta (com as subpastas), pelo caminho dentro dela, com /
function listFiles(dir, test) {
  const out = [];
  const walk = (d) => {
    let list;
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of list.sort((a, b) => a.name.localeCompare(b.name))) {
      if (SKIP.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile() && test(e.name)) out.push(path.relative(DIR, p).split(path.sep).join('/'));
    }
  };
  walk(dir);
  return out;
}
// o caminho p (dentro da pasta, com /) no disco; null se sai dela
function inDir(p) {
  if (!p || typeof p !== 'string' || /^[\\/]|^[A-Za-z]:/.test(p)) return null;
  const f = path.resolve(DIR, p);
  const r = path.relative(DIR, f);
  return !r || r.startsWith('..') || path.isAbsolute(r) ? null : f;
}
// gravar só do próprio computador
const local = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
// as peças exportadas: assets/ (se existe) ou a pasta inteira; a peça de cada imagem é o .weasel de src/ com o mesmo
// caminho (sem os sufixos _variante e _expressao, tirados um a um até achar)
function images() {
  const base = fs.existsSync(path.join(DIR, 'assets')) ? path.join(DIR, 'assets') : DIR;
  const pre = path.relative(DIR, base).split(path.sep).join('/');
  return listFiles(base, (n) => IMAGES.includes(path.extname(n).toLowerCase()) && !n.startsWith('_')).map((p) => {
    const st = fs.statSync(path.join(DIR, p));
    let rest = (pre ? p.slice(pre.length + 1) : p).replace(/\.[^.]+$/, ''), src = null;
    for (const top of [rest, rest.replace(/^pixel\//, '')]) {
      let r = top;
      for (;;) {
        if (fs.existsSync(path.join(DIR, 'src', r + '.weasel'))) { src = `src/${r}.weasel`; break; }
        if (fs.existsSync(path.join(DIR, r + '.weasel'))) { src = `${r}.weasel`; break; }
        if (!/_[^_/]+$/.test(r)) break;
        r = r.replace(/_[^_/]+$/, '');
      }
      if (src) break;
    }
    return { path: p, group: path.dirname(pre ? p.slice(pre.length + 1) : p).split(path.sep).join('/'), size: st.size, mtime: Math.round(st.mtimeMs), src };
  });
}
// as mudanças na pasta, para o editor e a galeria (Server-Sent Events)
const clients = new Set();
if (DIR) {
  const timers = new Map();
  const changed = (name) => {
    if (!name) return;
    const p = name.split(path.sep).join('/');
    if (p.split('/').some((x) => SKIP.has(x))) return;
    clearTimeout(timers.get(p));
    timers.set(p, setTimeout(() => {
      timers.delete(p);
      const msg = `data: ${JSON.stringify({ path: p, gone: !fs.existsSync(path.join(DIR, p)) })}\n\n`;
      for (const res of clients) res.write(msg);
    }, 120));
  };
  try { fs.watch(DIR, { recursive: true }, (ev, name) => changed(name)); } catch (e) {
    // sem recursive (Linux com Node antigo): uma vigia por pasta
    const dirs = new Set([DIR]);
    for (const p of listFiles(DIR, () => true)) dirs.add(path.dirname(path.join(DIR, p)));
    for (const d of dirs) fs.watch(d, (ev, name) => changed(name && path.relative(DIR, path.join(d, name))));
  }
  // um comentário de vez em quando, para a conexão não cair
  setInterval(() => { for (const res of clients) res.write(': ainda aqui\n\n'); }, 20000).unref();
}

function dirApi(req, res, rel, q) {
  const json = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
  const send = (code, msg) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(msg); };
  if (rel === '/__dir/info') {
    const files = {};
    for (const p of listFiles(DIR, (n) => /\.weasel$/i.test(n))) files[p] = fs.readFileSync(path.join(DIR, p), 'utf8').replace(/^﻿/, '');
    return json(200, { name: path.basename(DIR), files, local: local(req) });
  }
  if (rel === '/__dir/images') return json(200, { name: path.basename(DIR), images: images() });
  if (rel === '/__dir/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(': conectado\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  const f = inDir(q.get('p'));
  // a trilha do Ferret (audio "musica.ferret"): o servidor chama o Ferret e serve o WAV, guardado no cache da pasta
  // (cli/trilha.js); com loop=1, o _loop.wav. X-Ferret-Loop-Start diz onde o loop começa na música, em segundos
  if (rel === '/__dir/ferret') {
    if (!f || !/\.ferret$/i.test(f)) return send(403, 'só os .ferret da pasta');
    if (!fs.existsSync(f)) return send(404, 'não achei');
    const t = require('./trilha').render(f, path.join(DIR, '.weasel-cache', 'ferret'));
    if (t.error) return send(422, t.error);
    const wav = q.get('loop') ? t.loop && t.loop.wav : t.wav;
    if (!wav) return send(404, 'esta música não tem loop=');
    fs.stat(wav, (err, st) => {
      if (err) return send(500, 'o WAV sumiu do cache');
      res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': st.size, 'Cache-Control': 'no-store', 'X-Ferret-Loop-Start': t.loop ? String((t.loop.fromBar - 1) * t.barSec) : '' });
      fs.createReadStream(wav).pipe(res);
    });
    return;
  }
  // o diagrama do Wombat de um actor (cli/diagrama.js): { svg, w, h, warnings }, ou 422 com o erro do diagrama
  if (rel === '/__dir/wombat') {
    if (!f || !/\.wombat$/i.test(f)) return send(403, 'só os .wombat da pasta');
    if (!fs.existsSync(f)) return send(404, 'não achei');
    const d = require('./diagrama').render(f, path.join(DIR, '.weasel-cache', 'wombat'));
    if (d.error) return send(422, d.error);
    let svg;
    try { svg = fs.readFileSync(d.svg, 'utf8'); } catch (e) { return send(500, 'o SVG sumiu do cache'); }
    const body = Buffer.from(JSON.stringify({ svg, w: d.w, h: d.h, warnings: d.warnings }));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
    res.end(body);
    return;
  }
  if (rel === '/__dir/raw' || rel === '/__dir/file') {
    if (!f) return send(403, 'fora da pasta');
    if (req.method === 'PUT') {
      if (rel !== '/__dir/file' || !/\.weasel$/i.test(f)) return send(403, 'só grava .weasel');
      if (!local(req)) return send(403, 'gravar só do próprio computador');
      const chunks = [];
      let size = 0;
      req.on('data', (c) => { size += c.length; if (size <= 16 * 1024 * 1024) chunks.push(c); });
      req.on('end', () => {
        if (size > 16 * 1024 * 1024) return send(413, 'arquivo grande demais');
        try {
          fs.mkdirSync(path.dirname(f), { recursive: true });
          fs.writeFileSync(f, Buffer.concat(chunks));
          send(200, 'gravado');
        } catch (e) { send(500, `não consegui gravar (${e.code || e.message})`); }
      });
      return;
    }
    fs.stat(f, (err, st) => {
      if (err || !st.isFile()) return send(404, 'não achei');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(f).pipe(res);
    });
    return;
  }
  return send(404, 'não achei');
}

// a galeria: as peças exportadas em grade, por pasta; ela se atualiza a cada mudança em assets/, e um clique abre a
// peça no editor
const GALLERY = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Galeria</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { color-scheme: dark; --fundo: #3a3f4b; }
  body { margin: 0; font: 14px/1.4 system-ui, sans-serif; background: #22252c; color: #e6e8ee; }
  header { position: sticky; top: 0; display: flex; gap: 16px; align-items: center; padding: 10px 18px; background: #1b1d23; border-bottom: 1px solid #33363f; z-index: 1; }
  header h1 { font-size: 16px; margin: 0; }
  header .n { color: #9aa0ad; }
  header label { color: #c4c8d2; }
  main { padding: 6px 18px 40px; }
  h2 { font-size: 14px; color: #c4c8d2; margin: 22px 0 8px; }
  .grid { display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end; }
  .card { background: var(--fundo); border-radius: 6px; padding: 10px; cursor: pointer; border: 1px solid transparent; }
  .card:hover { border-color: #6a8cff; }
  .card.novo { border-color: #ffb000; }
  .card img { display: block; max-width: 360px; max-height: 360px; image-rendering: auto; }
  body.pixel .card img { image-rendering: pixelated; }
  .card .nome { margin-top: 6px; font-size: 12px; color: #dfe3ea; }
  .card .info { font-size: 11px; color: #9aa0ad; }
  .vazio { color: #9aa0ad; margin-top: 30px; }
</style></head>
<body>
<header><h1>Galeria — <span id="pasta"></span></h1><span class="n" id="n"></span>
<label>fundo <select id="fundo"><option value="#3a3f4b">escuro</option><option value="#f4efe6">claro</option><option value="#ffffff">branco</option><option value="xadrez">xadrez</option></select></label>
<label><input type="checkbox" id="pixel"> pixels nítidos</label>
<label>zoom <select id="zoom"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label></header>
<main id="main"></main>
<script>
  const main = document.getElementById('main');
  let seen = new Map();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  async function load() {
    const r = await fetch('/__dir/images', { cache: 'no-store' });
    const d = await r.json();
    document.getElementById('pasta').textContent = d.name;
    document.title = 'Galeria — ' + d.name;
    document.getElementById('n').textContent = d.images.length + (d.images.length === 1 ? ' imagem' : ' imagens');
    if (!d.images.length) { main.innerHTML = '<p class="vazio">Nenhuma imagem ainda. Rode <code>weasel build</code> na pasta.</p>'; return; }
    const groups = new Map();
    for (const im of d.images) { if (!groups.has(im.group)) groups.set(im.group, []); groups.get(im.group).push(im); }
    const z = +document.getElementById('zoom').value;
    let h = '';
    for (const [g, list] of groups) {
      h += '<h2>' + esc(g === '.' ? '(raiz)' : g) + '</h2><div class="grid">';
      for (const im of list) {
        const novo = seen.size && seen.get(im.path) !== im.mtime;
        h += '<div class="card' + (novo ? ' novo' : '') + '" data-src="' + esc(im.src || '') + '" title="' + esc(im.src ? 'abrir ' + im.src + ' no editor' : im.path) + '">' +
          '<img src="/__dir/raw?p=' + encodeURIComponent(im.path) + '&t=' + im.mtime + '" alt="' + esc(im.path) + '" data-kb="' + kb(im.size) + '">' +
          '<div class="nome">' + esc(im.path.split('/').pop()) + '</div><div class="info"></div></div>';
      }
      h += '</div>';
    }
    main.innerHTML = h;
    // o tamanho de cada imagem (vezes o zoom) e as medidas embaixo, quando ela chega
    for (const img of main.querySelectorAll('img')) {
      const done = () => { img.style.width = img.naturalWidth * z + 'px'; img.parentNode.querySelector('.info').textContent = img.naturalWidth + '×' + img.naturalHeight + ' · ' + img.dataset.kb; };
      if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done);
    }
    seen = new Map(d.images.map((im) => [im.path, im.mtime]));
  }
  main.addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c && c.dataset.src) window.open('/?abrir=' + encodeURIComponent(c.dataset.src), 'weasel-editor'); });
  const fundo = document.getElementById('fundo');
  fundo.addEventListener('change', () => {
    const v = fundo.value;
    document.documentElement.style.setProperty('--fundo', v === 'xadrez' ? 'repeating-conic-gradient(#8a8f99 0 25%, #c4c8d2 0 50%) 0 0 / 16px 16px' : v);
  });
  document.getElementById('pixel').addEventListener('change', (e) => document.body.classList.toggle('pixel', e.target.checked));
  document.getElementById('zoom').addEventListener('change', load);
  let t = null;
  const ev = new EventSource('/__dir/events');
  ev.onmessage = (e) => { const p = JSON.parse(e.data).path; if (/\\.(png|jpe?g|gif|webp|svg)$/i.test(p)) { clearTimeout(t); t = setTimeout(load, 300); } };
  load();
</script>
</body></html>`;

const server = http.createServer((req, res) => {
  const send = (code, msg) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(msg); };
  let rel, q;
  try { const u = new URL(req.url, 'http://x'); rel = decodeURIComponent(u.pathname); q = u.searchParams; } catch (e) { return send(400, 'endereço inválido'); }
  if (rel.startsWith('/__dir/')) {
    // sem --dir, o editor pergunta e ouve "sem pasta" (um 404 apareceria como erro no console)
    if (!DIR && rel === '/__dir/info') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end('{"dir":false}'); }
    if (!DIR) return send(404, 'sem pasta (abra com npm run web -- --dir <pasta>)');
    return dirApi(req, res, rel, q);
  }
  if (rel === '/galeria' && DIR) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(GALLERY);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'só GET');
  let file = path.join(ROOT, rel);
  // nada fora da pasta do projeto
  if (path.relative(ROOT, file).startsWith('..')) return send(403, 'fora do projeto');
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) { file = path.join(file, 'index.html'); st = fs.existsSync(file) && fs.statSync(file); }
    if (err || !st || !st.isFile()) return send(404, `não achei ${rel}`);
    // sem cache: o editor mostra na hora o que mudou nos arquivos
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

// link clicável: o texto já é o endereço (os terminais o reconhecem) e, onde dá, vai também como hiperlink (OSC 8)
const tty = process.stdout.isTTY && process.env.TERM !== 'dumb';
const link = (url) => (tty ? `\x1b]8;;${url}\x1b\\${url}\x1b]8;;\x1b\\` : url);
const bold = (s) => (tty && !process.env.NO_COLOR ? `\x1b[1m${s}\x1b[0m` : s);

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`weasel: a porta ${port} já está em uso (o editor já está aberto? use npm run web -- --port ${port + 1})`);
  else console.error(`weasel: ${e.message}`);
  process.exit(1);
});
// como antes: escuta em todos os endereços, então outro aparelho da rede também abre
server.listen(port, () => {
  // o endereço na rede de casa (192.168…, depois 10…, depois 172.16–31…), para abrir no celular
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  const lan = [/^192\.168\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./].map((re) => ips.find((ip) => re.test(ip))).find(Boolean);
  // o navegador guarda os arquivos por endereço: localhost e 127.0.0.1 não veem os mesmos
  console.log(`${bold(`Weasel ${VERSION}`)} — editor em ${link(`http://localhost:${port}/`)}`);
  console.log(`  IPv4:    ${link(`http://127.0.0.1:${port}/`)}`);
  if (lan) console.log(`  na rede: ${link(`http://${lan}:${port}/`)}`);
  if (DIR) {
    const n = listFiles(DIR, (x) => /\.weasel$/i.test(x)).length;
    console.log(`  pasta:   ${DIR} (${n} arquivo${n === 1 ? '' : 's'} .weasel; o editor lê e grava lá)`);
    console.log(`  galeria: ${link(`http://localhost:${port}/galeria`)}`);
  }
  console.log('  Ctrl+C para parar');
});
