/* Weasel — a parte --antes do npm run corpus (1.160.0): pinta cada desenho com o Weasel de agora e com o de um commit
   do git, e compara os pontos. O Weasel de antes (js/ e cli/) é copiado do git para test/out/antes/, e os dois ficam
   abertos no mesmo processo. De cada desenho, a pose e até três animações, num quadro perto do meio; de um filme, três
   quadros. Uma folha de imagem à parte mostra os que mais mudaram (test/out/antes/mudou.png). */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync, fork } = require('child_process');

const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'test', 'out', 'antes');

// copia js/ e cli/ do commit; devolve a pasta e o nome curto dele, ou null (não existe)
function checkout(ref) {
  const git = (a, o) => spawnSync('git', a, Object.assign({ cwd: ROOT, maxBuffer: 1 << 28 }, o));
  const id = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { encoding: 'utf8' });
  if (id.status) return null;
  const sha = id.stdout.trim(), dir = path.join(OUT, sha.slice(0, 10));
  if (!fs.existsSync(path.join(dir, 'pronto'))) {
    const files = git(['ls-tree', '-r', '--name-only', sha, 'js', 'cli'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    for (const f of files) {
      const p = path.join(dir, f);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, git(['show', `${sha}:${f}`]).stdout);
    }
    fs.writeFileSync(path.join(dir, 'pronto'), '');
  }
  return { dir, short: sha.slice(0, 7) };
}

// o Weasel de antes, ao lado do de agora
function load(dir) {
  const now = globalThis.Weasel;
  delete globalThis.Weasel;
  const W = require(path.join(dir, 'cli', 'runtime.js')).W, media = require(path.join(dir, 'cli', 'media.js')).makeMediaResolver;
  globalThis.Weasel = now;
  return { W, media };
}

// os quadros a comparar: [{ label, cv }]
function shots(W, m) {
  const out = [];
  if (m.film) {
    const n = W.film.timeline(m).frames, side = Math.min(1, 480 / Math.max(m.canvas.w, m.canvas.h));
    for (const f of [...new Set([Math.floor(n / 6), Math.floor(n / 2), Math.floor((n * 5) / 6)])]) out.push({ label: `quadro ${f}`, cv: W.film.renderFrame(m, f, { scale: side }) });
    return out;
  }
  const scale = Math.min(1, 700 / Math.max(m.canvas.w, m.canvas.h));
  const at = m.anims.length > 3 ? [0, m.anims.length >> 1, m.anims.length - 1].map((i) => m.anims[i]) : m.anims;
  for (const a of [null, ...at]) out.push({ label: a ? `${a.name}, quadro ${Math.floor(a.frames / 3)}` : 'a pose', cv: W.scene.renderImage(m, W.scene.makePose(m, a ? a.name : null, a ? Math.floor(a.frames / 3) : 0), { scale }) });
  return out;
}

// um desenho: { name, msg, lines: [{ label, changed, total, worst, png }] }
function one(d, now, old, png) {
  const make = (e) => e.W.lang.parse(d.src, { file: d.file, resolve: d.fresh(), media: e.media(() => d.dir), variant: null });
  const r = { name: d.name, lines: [] };
  let a, b;
  try { const m = make(old); if (!m.canvas || m.errors.some((e) => e.level === 'error')) return Object.assign(r, { skip: true }); a = shots(old.W, m); } catch (e) { return Object.assign(r, { skip: true }); }
  try {
    const m = make(now), bad = m.errors.find((e) => e.level === 'error');
    if (bad) return Object.assign(r, { msg: `agora dá erro: ${bad.msg}` });
    b = shots(now.W, m);
  } catch (e) { return Object.assign(r, { msg: `agora não pinta: ${e.message}` }); }
  if (a.length !== b.length) return Object.assign(r, { msg: `mudou o número de quadros comparados (${a.length} e ${b.length})` });
  a.forEach((p, i) => {
    const q = b[i], w = p.cv.width, h = p.cv.height;
    if (w !== q.cv.width || h !== q.cv.height) { r.lines.push({ label: p.label, size: `${w}×${h} e ${q.cv.width}×${q.cv.height}` }); return; }
    const x = p.cv.getContext('2d').getImageData(0, 0, w, h).data, y = q.cv.getContext('2d').getImageData(0, 0, w, h).data;
    let changed = 0, worst = 0, sum = 0;
    for (let k = 0; k < x.length; k += 4) {
      // um ponto transparente não tem cor: só a transparência conta
      const m = x[k + 3] || y[k + 3] ? Math.max(Math.abs(x[k] - y[k]), Math.abs(x[k + 1] - y[k + 1]), Math.abs(x[k + 2] - y[k + 2]), Math.abs(x[k + 3] - y[k + 3])) : 0;
      if (m) { changed++; sum += m; if (m > worst) worst = m; }
    }
    if (!changed) return;
    const line = { label: p.label, changed, total: w * h, worst, sum };
    if (png && worst > 8) line.png = [p.cv, q.cv].map((c) => c.toBuffer('image/png').toString('base64'));
    r.lines.push(line);
  });
  return r;
}

// a folha dos que mais mudaram: antes, agora
async function sheet(rows, file) {
  const { createCanvas, loadImage } = require('../cli/runtime');
  const S = 260, cols = 3, W = cols * (S * 2 + 30), H = Math.ceil(rows.length / cols) * (S + 34);
  const cv = createCanvas(W, Math.max(1, H)), c = cv.getContext('2d');
  c.fillStyle = '#8a8f98';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < rows.length; i++) {
    const X = (i % cols) * (S * 2 + 30) + 10, Y = Math.floor(i / cols) * (S + 34);
    c.fillStyle = '#111';
    c.font = '13px sans-serif';
    c.fillText(`${rows[i].name} (${rows[i].label})`.slice(-78), X, Y + 18);
    for (let k = 0; k < 2; k++) {
      const im = await loadImage(Buffer.from(rows[i].png[k], 'base64')), z = Math.min(S / im.width, S / im.height);
      c.drawImage(im, X + k * (S + 4), Y + 26, im.width * z, im.height * z);
    }
  }
  fs.writeFileSync(file, cv.toBuffer('image/png'));
}

// todos os desenhos, divididos entre os processos: cada um pede o próximo
async function compare(items, ref, script, args, quiet) {
  const old = checkout(ref);
  if (!old) return { fail: `não achei "${ref}" no git: use um commit, como HEAD ou HEAD~1` };
  const n = Math.max(1, Math.min(8, require('os').cpus().length - 1, items.length)), res = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise((end) => {
    const p = fork(script, args, { env: Object.assign({}, process.env, { WEASEL_ANTES: old.dir }) });
    let now = -1;
    const give = () => { now = next < items.length ? next++ : -1; p.send(now); };
    p.on('message', (m) => { if (!m.ready) res[now] = m; give(); });
    p.on('exit', () => { if (now >= 0 && !res[now]) res[now] = { name: items[now].name, msg: 'o processo caiu', lines: [] }; end(); });
  })));
  const moved = res.filter((r) => r && !r.skip && (r.msg || r.lines.length)), skip = res.filter((r) => !r || r.skip).length;
  const pct = (l) => ((l.changed / l.total) * 100).toFixed(l.changed / l.total < 0.01 ? 2 : 1).replace('.', ',');
  if (!quiet) for (const r of moved) {
    if (r.msg) console.log(`${r.name}: ${r.msg}`);
    for (const l of r.lines) console.log(`${r.name}: ${l.label}: ${l.size ? `o tamanho mudou, ${l.size}` : `${l.changed} pontos (${pct(l)}%), até ${l.worst}`}`);
  }
  const best = moved.map((r) => r.lines.filter((l) => l.png).sort((a, b) => b.sum / b.total - a.sum / a.total)[0] && Object.assign({ name: r.name }, r.lines.filter((l) => l.png).sort((a, b) => b.sum / b.total - a.sum / a.total)[0])).filter(Boolean).sort((a, b) => b.sum / b.total - a.sum / a.total).slice(0, 24);
  const file = path.join(OUT, 'mudou.png');
  if (best.length) await sheet(best, file);
  if (!quiet && moved.length) console.log('');
  const tiny = moved.filter((r) => !r.msg && r.lines.every((l) => l.worst <= 8)).length;
  console.log(`comparado com ${ref} (${old.short}): ${items.length - skip - moved.length} iguais, ${moved.length} ${moved.length === 1 ? 'mudou' : 'mudaram'}${tiny ? ` (${tiny} em até 8 níveis de cor)` : ''}${skip ? `, ${skip} de fora (não abriam no Weasel de antes)` : ''}`);
  if (best.length) console.log(`os que mais mudaram, antes e agora: ${path.relative(ROOT, file).split(path.sep).join('/')}`);
  return { moved: moved.length };
}

// o processo que pinta
function worker(items) {
  const { W } = require('../cli/runtime'), now = { W, media: require('../cli/media').makeMediaResolver }, old = load(process.env.WEASEL_ANTES);
  process.on('message', (i) => { if (i < 0) process.exit(0); process.send(one(items[i], now, old, true)); });
  process.send({ ready: true });
}

module.exports = { compare, worker };
