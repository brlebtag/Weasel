#!/usr/bin/env node
/* Weasel — npm run editor: abre o index.html direto do disco num navegador sem janela (o Edge do Windows, ou o Chrome) e
   usa o editor de verdade: abre cada exemplo, compara a tela com o desenho e com a imagem do Node, dá zoom, digita,
   desfaz, exporta e abre as outras vistas. Qualquer erro na página conta como falha. Não usa dependências: o Node
   (22 ou mais novo) conversa com o navegador pelo protocolo dele. Sem navegador ou com um Node antigo, ele diz que
   pulou e termina bem. Fica à parte do npm test.

     npm run editor                      todos os exemplos
     npm run editor -- coruja            só os exemplos com esse nome
     npm run editor -- --foto x.png      também salva uma foto da janela no fim
     NAVEGADOR=caminho npm run editor    outro navegador (Edge, Chrome ou Chromium) */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
const RAW = process.argv.slice(2), part = (RAW.find((a) => a.startsWith('--parte=')) || '').slice(8).split('/').map(Number);
const args = RAW.filter((a) => !a.startsWith('--parte=')), fi = args.indexOf('--foto'), photo = fi >= 0 ? args[fi + 1] : null;
const only = args.filter((a, i) => !a.startsWith('-') && (fi < 0 || i !== fi + 1));

function browser() {
  const env = process.env, list = [env.NAVEGADOR];
  for (const p of [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean)) list.push(path.join(p, 'Microsoft/Edge/Application/msedge.exe'), path.join(p, 'Google/Chrome/Application/chrome.exe'));
  list.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  return list.find((p) => p && fs.existsSync(p));
}
const skip = (why) => { console.log(`editor: pulei o teste: ${why}`); process.exit(0); };
const exe = browser();
if (typeof WebSocket === 'undefined') skip('precisa do Node 22 ou mais novo');
if (!exe) skip('não achei o Edge nem o Chrome (use NAVEGADOR=caminho)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const problems = [];
let done = 0;
const ok = (cond, name, msg) => { if (cond) done++; else { problems.push(`${name}: ${msg}`); console.log(`  FALHOU ${name}: ${msg}`); } };

// ---------- o que roda dentro da página ----------
const IN_PAGE = `(() => {
  const W = window.Weasel, A = W.app, S = W.scene, frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const read = (cv) => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
  const T = window.WTeste = {
    async wait(n) { for (let i = 0; i < (n || 3); i++) await frame(); },
    quiet() { Object.assign(A.st.show, { guides: false, boxes: false, bones: false, onion: false, traj: false, refs: false, rulers: false }); A.selectNone(); A.draw(); },
    render(k) { const m = A.st.model; return m.film ? W.film.renderFrame(m, A.st.frame, { scale: k }) : S.renderImage(m, A.pose(), { scale: k, transparent: true }); },
    // a tela contra o desenho pintado à parte, no mesmo tamanho: a diferença média e quanto do desenho não é liso
    async screen(z) {
      T.quiet();
      const v = A.st.view, m = A.st.model, st = document.getElementById('view'), dpr = st.width / st.clientWidth;
      if (z) { v.auto = false; v.x = st.clientWidth / 2 - (st.clientWidth / 2 - v.x) * (z / v.z); v.y = st.clientHeight / 2 - (st.clientHeight / 2 - v.y) * (z / v.z); v.z = z; }
      A.draw();
      await T.wait(3);
      for (let i = 0; i < 100 && document.getElementById('heavyInfo').textContent === 'pintando…'; i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 260)); // o zoom pinta liso depois de uma pausa
      const a = read(st), k = v.z * dpr, cw = m.canvas.w * k, ch = m.canvas.h * k;
      if (cw * ch > 3e7) return { skip: true };
      const b = document.createElement('canvas');
      b.width = st.width; b.height = st.height;
      const x = b.getContext('2d');
      const img = T.render(k);
      const ox = Math.round(v.x * dpr), oy = Math.round(v.y * dpr);
      x.drawImage(img, v.x * dpr, v.y * dpr);
      const q = x.getImageData(0, 0, b.width, b.height);
      let n = 0, sum = 0, lo = 255, hi = 0, bad = 0, lo2 = 255, hi2 = 0;
      const x0 = Math.max(4, ox + 4), y0 = Math.max(4, oy + 4), x1 = Math.min(a.width - 4, ox + cw - 4), y1 = Math.min(a.height - 4, oy + ch - 4);
      for (let y = y0; y < y1; y += 2) for (let X = x0; X < x1; X += 2) {
        const i = (Math.floor(y) * a.width + Math.floor(X)) * 4;
        if (q.data[i + 3] < 255) continue; // sem fundo, a tela mostra o xadrez
        const d = Math.max(Math.abs(a.data[i] - q.data[i]), Math.abs(a.data[i + 1] - q.data[i + 1]), Math.abs(a.data[i + 2] - q.data[i + 2]));
        n++; sum += d; if (d > 40) bad++;
        const g = a.data[i] + a.data[i + 1] + a.data[i + 2]; lo = Math.min(lo, g / 3); hi = Math.max(hi, g / 3);
        const h = q.data[i] + q.data[i + 1] + q.data[i + 2]; lo2 = Math.min(lo2, h / 3); hi2 = Math.max(hi2, h / 3);
      }
      return { n, mean: n ? sum / n : 0, bad: n ? bad / n : 0, flat: hi - lo < 3 && hi2 - lo2 > 6, z: v.z };
    },
    small() {
      const m = A.st.model, k = Math.min(1, 240 / Math.max(m.canvas.w, m.canvas.h)), cv = m.film ? W.film.renderFrame(m, 0, { scale: k }) : S.renderImage(m, S.makePose(m, null, 0), { scale: k });
      return { k, url: cv.toDataURL('image/png') };
    },
  };
  return true;
})()`;

async function main() {
  const t0 = Date.now();
  const { W, createCanvas, loadImage } = require('../cli/runtime');
  require('../js/examples.js');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-editor-'));
  const p = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-gpu', '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  let ws = null;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) await sleep(100);
    if (!fs.existsSync(portFile)) throw new Error('o navegador não abriu');
    await sleep(100);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
    let page = null;
    for (let i = 0; i < 50 && !page; i++) { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); if (!page) await sleep(100); }
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('não consegui falar com o navegador')); });
    let id = 0;
    const calls = new Map(), errors = [];
    let loaded = null;
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id) { const c = calls.get(m.id); calls.delete(m.id); if (m.error) c[1](new Error(m.error.message)); else c[0](m.result); return; }
      if (m.method === 'Page.loadEventFired' && loaded) loaded();
      if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
      if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
    };
    const send = (method, params) => new Promise((r, j) => { calls.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params: params || {} })); });
    const run = async (code) => {
      const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
      return r.result.value;
    };
    const noErrors = (name) => { ok(!errors.length, name, `erro na página: ${errors[0]}`); errors.length = 0; };
    // key: uma tecla de verdade (o navegador recebe como se fosse do teclado)
    const key = async (k, code, mod) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, modifiers: mod || 0, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : { Escape: 27, Enter: 13 }[k] || 0 }); };
    await send('Page.enable');
    await send('Runtime.enable');
    const open = () => new Promise((r) => { loaded = r; send('Page.navigate', { url: pathToFileURL(path.join(ROOT, 'index.html')).href }); });
    await open();
    await run(IN_PAGE);
    ok(await run('!!document.getElementById("view").width'), 'abrir', 'a tela do desenho não apareceu');
    noErrors('abrir');
    const API = { run, send, key, ok, noErrors, open: async () => { await open(); await run(IN_PAGE); }, sleep, W };

    // cada exemplo: abre sem erro, a tela mostra o desenho (de perto e de longe), e a imagem é a do Node
    const list = W.examples.filter((x) => !only.length || only.some((o) => x.file.includes(o))).filter((x, i) => part.length < 2 || i % part[1] === part[0]);
    for (const x of list) {
      console.log(x.file);
      await run(`(async () => { Weasel.app.openExample(${JSON.stringify(x.id)}); await WTeste.wait(4); if (Weasel.app.isFilm()) { Weasel.app.st.frame = Weasel.film.timeline(Weasel.app.st.model).frames >> 1; Weasel.app.draw(); } })()`);
      ok(await run('Weasel.app.st.model.errors.filter((e) => e.level === "error").length') === 0, x.file, 'o código abriu com erro');
      noErrors(x.file);
      for (const z of [0, 3]) {
        const s = await run(`WTeste.screen(${z})`);
        if (s.skip || !s.n) continue;
        ok(!s.flat && s.mean < 6 && s.bad < 0.03, `${x.file}, zoom ${s.z.toFixed(2)}`, s.flat ? 'a tela saiu lisa' : `a tela não bate com o desenho (diferença média ${s.mean.toFixed(1)}, ${(s.bad * 100).toFixed(1)}% dos pontos longe)`);
      }
      const b = await run('WTeste.small()'), im = await loadImage(Buffer.from(b.url.split(',')[1], 'base64'));
      const dir = path.join(ROOT, 'exemplos'), dirs = new Map();
      const m = W.lang.parse(x.src, { file: x.file + '.weasel', resolve: (n) => { const f = path.resolve(dirs.get(n) || dir, n); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; }, media: require('../cli/media').makeMediaResolver(() => dir) });
      const cv = m.film ? W.film.renderFrame(m, 0, { scale: b.k }) : W.scene.renderImage(m, W.scene.makePose(m, null, 0), { scale: b.k });
      const c = createCanvas(im.width, im.height), g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      ok(im.width === cv.width && im.height === cv.height, `${x.file}, tamanho`, `${im.width}×${im.height} no navegador e ${cv.width}×${cv.height} no Node`);
      if (im.width === cv.width && im.height === cv.height) {
        const p1 = g.getImageData(0, 0, im.width, im.height).data, p2 = cv.getContext('2d').getImageData(0, 0, im.width, im.height).data;
        let sum = 0;
        for (let i = 0; i < p1.length; i++) sum += Math.abs(p1[i] - p2[i]);
        ok(sum / p1.length < 3, `${x.file}, navegador e Node`, `a imagem é diferente da do Node (diferença média ${(sum / p1.length).toFixed(1)})`);
      }
    }
    if (!only.length && !part[0]) for (const [name, f] of require('./editor-casos')) { console.log(name); try { await f(API); } catch (e) { ok(false, name, e.message.split('\n')[0]); } noErrors(name); }
    if (photo) fs.writeFileSync(photo, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
    await send('Browser.close').catch(() => {});
  } finally {
    if (ws) try { ws.close(); } catch (e) { /* já fechou */ }
    if (p.exitCode === null) { await Promise.race([new Promise((r) => p.on('exit', r)), sleep(3000)]); if (p.exitCode === null) p.kill(); }
    await sleep(200);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* o navegador ainda segura um arquivo */ }
  }
  console.log('');
  console.log(`${problems.length ? `${problems.length} falha(s)` : 'tudo certo'} no editor · ${done} conferidos · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(problems.length ? 1 : 0);
}
// os exemplos divididos em três navegadores ao mesmo tempo, cada um com o seu armazenamento
async function split(n) {
  const t0 = Date.now(), all = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((r) => {
    const c = spawn(process.execPath, [__filename, ...args.filter((a, k) => i === 0 || fi < 0 || (k !== fi && k !== fi + 1)), `--parte=${i}/${n}`]);
    let out = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { out += d; });
    c.on('close', (code) => r({ code, out }));
  })));
  let count = 0, bad = 0;
  for (const a of all) {
    const m = /^(?:(\d+) falha|tudo certo).*· (\d+) conferidos.*$/m.exec(a.out);
    if (m) { bad += +(m[1] || 0); count += +m[2]; }
    console.log(a.out.replace(/\n\n?(\d+ falha|tudo certo).*\s*$/, ''));
  }
  console.log(`\n${bad ? `${bad} falha(s)` : all.some((a) => a.code) ? 'o teste parou no meio' : 'tudo certo'} no editor · ${count} conferidos · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(Math.max(...all.map((a) => a.code)));
}
(only.length || part.length > 1 ? main() : split(3)).catch((e) => { console.error(`editor: ${e.message}`); process.exit(3); });
