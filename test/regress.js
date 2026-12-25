#!/usr/bin/env node
/* Weasel — testes de regressão: renderiza os exemplos e compara com as imagens e textos de
   referência em test/ref/. Garante que mudanças novas (filme, etc.) não mexem no que já existe
   (sprite sheets, Godot, SVG, poses, variantes). Os arquivos de test/casos/ testam uma função
   cada (pontos de encaixe, peças das variantes, ordem de pintura, desenhar aos poucos, transições,
   imagens guia).

     npm test                      compara tudo
     npm run test:update           regrava as referências (só depois de conferir que a mudança é desejada)
     node test/regress.js coruja   só os casos cujo nome contém "coruja"
     node test/regress.js -j 1     um caso de cada vez (sem -j, vários ao mesmo tempo)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { W, createCanvas, loadImage } = require('../cli/runtime');
const { makeMediaResolver } = require('../cli/media');
require('../js/examples.js');
require('../js/timeline.js');
const X = W.exporter;

const ROOT = path.join(__dirname, '..');
const EX = path.join(ROOT, 'exemplos');
const CASES = path.join(__dirname, 'casos');
const REF = path.join(__dirname, 'ref');
const OUT = path.join(__dirname, 'out');
const CLI = path.join(ROOT, 'cli', 'weasel.js');

const args = process.argv.slice(2);
const UPDATE = args.includes('--update');
const STRICT = args.includes('--strict');
// -j 4: quantos casos ao mesmo tempo (sem isso, conforme o computador, até 8; -j 1 roda um de cada vez)
const ji = args.indexOf('-j'), JOBS = ji >= 0 ? Math.max(1, parseInt(args[ji + 1], 10) || 1) : 0;
const only = args.filter((a, i) => !a.startsWith('-') && (ji < 0 || i !== ji + 1));

// Um pixel conta como diferente se algum canal mudar mais que TOL; o caso falha se mais de
// MAXFRAC dos pixels mudarem (antialiasing e fontes variam um pouco entre sistemas).
const TOL = STRICT ? 0 : 16;
const MAXFRAC = STRICT ? 0 : 0.0002;

const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
const results = { ok: 0, fail: 0, new: 0, updated: 0 };
const failures = [];

function resolver(dir) {
  const dirs = new Map();
  return (name, from) => {
    const p = path.resolve(dirs.get(from) || dir, name);
    try {
      const t = fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
      dirs.set(name, path.dirname(p));
      return t;
    } catch (e) {
      return null;
    }
  };
}
function load(file, variant) {
  const src = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const dir = path.dirname(file);
  return W.lang.parse(src, { file: path.basename(file), resolve: resolver(dir), media: makeMediaResolver(() => dir), variant: variant || null });
}

const norm = (s) => String(s).replace(/\r\n/g, '\n');

async function pixels(buf) {
  const img = await loadImage(buf);
  const c = createCanvas(img.width, img.height);
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  return x.getImageData(0, 0, img.width, img.height);
}

function record(ok, name, msg) {
  if (ok) { results.ok++; return; }
  results.fail++;
  failures.push(`${name}: ${msg}`);
  console.log(`  ${paint('31;1', 'FALHOU')} ${name} — ${msg}`);
}

// Compara (ou grava) um resultado. kind: 'png' (canvas) ou 'text'.
async function check(group, file, kind, actual) {
  const name = `${group}/${file}`;
  const refFile = path.join(REF, group, file);
  const outFile = path.join(OUT, group, file);
  const data = kind === 'png' ? actual.toBuffer('image/png') : Buffer.from(norm(actual));
  const exists = fs.existsSync(refFile);
  if (UPDATE || !exists) {
    fs.mkdirSync(path.dirname(refFile), { recursive: true });
    const same = exists && (kind === 'png' ? false : norm(fs.readFileSync(refFile, 'utf8')) === norm(actual));
    if (!same) fs.writeFileSync(refFile, data);
    if (!exists) { results.new++; console.log(`  ${paint('36', 'nova')}   ${name}`); } else results.updated++;
    return;
  }
  if (kind === 'text') {
    const ref = norm(fs.readFileSync(refFile, 'utf8'));
    const act = norm(actual);
    if (ref === act) return record(true);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, data);
    const a = ref.split('\n'), b = act.split('\n');
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return record(false, name, `texto diferente na linha ${i + 1}:\n      ref: ${(a[i] || '').slice(0, 140)}\n      novo: ${(b[i] || '').slice(0, 140)}\n      (saída em ${path.relative(ROOT, outFile)})`);
  }
  const ref = await pixels(fs.readFileSync(refFile));
  const act = actual.getContext('2d').getImageData(0, 0, actual.width, actual.height);
  if (ref.width !== act.width || ref.height !== act.height) {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, data);
    return record(false, name, `tamanho mudou: ${ref.width}×${ref.height} → ${act.width}×${act.height}`);
  }
  // a mesma conta do --diff da linha de comando (js/export.js, diffImages)
  const D = X.diffImages(ref.data, act.data, ref.width, ref.height, TOL), diff = D.changed, worst = D.worst;
  const total = ref.width * ref.height;
  if (diff <= Math.max(STRICT ? 0 : 3, total * MAXFRAC)) return record(true);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, data);
  fs.writeFileSync(outFile.replace(/\.png$/, '.diff.png'), D.canvas.toBuffer('image/png'));
  return record(false, name, `${diff} pixels diferentes (${((diff / total) * 100).toFixed(3)}%, maior diferença ${worst}); veja ${path.relative(ROOT, outFile.replace(/\.png$/, '.diff.png'))}`);
}

// ---------- casos ----------
// prefix: o nome do grupo em test/ref (os casos de teste ficam como caso_nome); svg: SVG do meio de cada animação
async function drawingCases(file, prefix, svg) {
  const group = (prefix || '') + path.basename(file, '.weasel');
  const model = load(file);
  console.log(paint('1', group));
  const errs = model.errors.filter((e) => e.level === 'error');
  record(!errs.length, `${group}/parse`, `${errs.length} erro(s): ${errs.slice(0, 3).map((e) => `linha ${e.line + 1}: ${e.msg}`).join('; ')}`);

  // resumo do modelo pela própria linha de comando (também testa a CLI)
  const info = spawnSync(process.execPath, [CLI, file, '--info', '--quiet'], { encoding: 'utf8', env: Object.assign({}, process.env, { NO_COLOR: '1' }) });
  await check(group, 'info.txt', 'text', info.stdout + (info.status ? `\n[saída ${info.status}] ${info.stderr}` : ''));

  const o = { scale: 0.5, transparent: false, trim: false, margin: 8, format: 'png' };
  await check(group, 'pose.png', 'png', X.imageCanvas(model, null, 0, o));
  for (const v of model.variants) await check(group, `pose_${v}.png`, 'png', X.imageCanvas(load(file, v), null, 0, o));
  await check(group, 'pose.svg', 'text', X.svgText(model, null, 0, { scale: 0.5, transparent: false }));
  // art ascii: as letras do .txt (o mesmo que weasel arquivo.weasel -o pose.txt)
  if (model.art && model.art.style === 'ascii') await check(group, 'pose.txt', 'text', X.imageCanvas(model, null, 0, o).artText);

  // imagens guia (ref): ficam fora de tudo acima; com --refs, a linha de comando desenha por baixo
  if (model.refs.length) {
    fs.mkdirSync(OUT, { recursive: true });
    const shots = [['com_guias.png', []]].concat(model.anims.map((a) => [`com_guias_${a.name}.png`, ['-a', a.name, '--frame', String(Math.floor(a.frames / 2))]]));
    for (const [name, extra] of shots) {
      const out = path.join(OUT, `${group}_${name}`);
      const r = spawnSync(process.execPath, [CLI, file, '--refs', '-s', '0.5', '--quiet', '-o', out, ...extra], { encoding: 'utf8' });
      if (r.status) { record(false, `${group}/${name}`, r.stderr.trim()); continue; }
      const img = await loadImage(fs.readFileSync(out));
      const c = createCanvas(img.width, img.height);
      c.getContext('2d').drawImage(img, 0, 0);
      await check(group, name, 'png', c);
    }
  }

  // um molde com volume (exemplos/pessoa.weasel) tem centenas de quadros pesados: em vez da folha inteira (1min30), a
  // tira do quadro do meio de cada animação, na diagonal, e do andar em todas as direções
  if (model.layers.some((l) => l.dirs) && model.anims.reduce((n, a) => n + a.frames, 0) > 150) {
    const L = model.anims.filter((a) => a.name.endsWith('_down_right') || a.name.startsWith('andar_')), w = Math.round(model.canvas.w * 0.6), h = Math.round(model.canvas.h * 0.6);
    const c = createCanvas(w * L.length, h), x = c.getContext('2d');
    L.forEach((a, i) => x.drawImage(X.imageCanvas(model, a.name, Math.floor(a.frames / 2), { scale: 0.6, transparent: true }), i * w, 0));
    await check(group, 'tira.png', 'png', c);
    return;
  }

  // cada quadro de cada animação, numa sprite sheet pequena, com o JSON e o .tres do Godot
  // (escala pelo total de pixels, para as referências não pesarem no repositório)
  const names = model.anims.length ? model.anims.map((a) => a.name) : [null];
  const nFrames = model.anims.reduce((n, a) => n + a.frames, 0) || 1;
  const scale = Math.min(0.3, Math.round(Math.sqrt(900000 / (nFrames * model.canvas.w * model.canvas.h)) * 100) / 100);
  const so = { scale, transparent: true, trim: true, margin: 4, layout: 'rows', cols: 0, padding: 2, imageName: `${group}.png`, format: 'sheet' };
  const r = X.sheetCanvas(model, names, so);
  if (!model.finish.grain) await check(group, 'sheet.png', 'png', r.canvas);
  else {
    // granulado é ruído puro (não comprime): a folha sai sem os acabamentos, que já são
    // conferidos nas imagens maiores
    const c = createCanvas(r.canvas.width, r.canvas.height);
    const x = c.getContext('2d');
    const rect = JSON.parse(r.json).meta.sourceRect;
    for (const cell of r.cells) x.drawImage(W.scene.renderImage(model, W.scene.makePose(model, cell.name, cell.f), { scale, rect, transparent: true, noPost: true }), cell.x, cell.y);
    await check(group, 'sheet_sem_acabamento.png', 'png', c);
  }
  await check(group, 'sheet.json', 'text', r.json);
  await check(group, 'godot.tres', 'text', X.godotText(model, r, `${group}.png`));
  // godot pack=tight (1.121.0): a folha apertada e o .tres dela, com o region e o margin de cada pedaço
  if (model.godot && model.godot.pack === 'tight') {
    const T = W.godot.tightPack(r, [r.canvas]);
    await check(group, 'apertada.png', 'png', T.canvases[0]);
    await check(group, 'apertada.tres', 'text', W.godot.spriteFramesText(model, r, `${group}.png`, null, T));
  }

  // um quadro do meio de cada animação em tamanho maior (pega detalhe que a folha pequena perde)
  for (const a of model.anims) await check(group, `${a.name}_meio.png`, 'png', X.imageCanvas(model, a.name, Math.floor(a.frames / 2), o));
  if (svg) for (const a of model.anims) await check(group, `${a.name}_meio.svg`, 'text', X.svgText(model, a.name, Math.floor(a.frames / 2), { scale: 0.5, transparent: false }));
  // a trajetória dos pés (anim feet=), como no --trajectory da linha de comando
  for (const a of model.anims) if (a.feet && a.feet.length) await check(group, `${a.name}_trajetoria.png`, 'png', X.trajectoryCanvas(model, a.name, 0, { scale: 0.5, transparent: false }));

  // a interface no Godot (godot ui=): o StyleBoxTexture de cada estado e o tema só com a peça (as imagens são as poses)
  if (model.godot && model.godot.ui) {
    const U = W.lang.GODOT_UI[model.godot.ui], states = [{ state: U.states[0], model }];
    for (const s of U.states.slice(1)) if (model.variants.includes(s)) states.push({ state: s, model: load(file, s) });
    const r = W.godot.uiFiles(states, { base: group, scale: 1 });
    for (const f of r.files) if (!f.canvas) await check(group, `ui_${f.state}.tres`, 'text', f.text);
    await check(group, 'ui_tema.tres', 'text', W.godot.themeText([{ meta: r.meta, dir: '', file: group }]).text);
  } else if (model.boxes.size || model.unity || model.godot || model.tileset) {
    // pacote do Godot (cena, TileSet, normal map) para quem tem caixas, unity, godot ou tileset
    const pkg = W.godot.packageFiles(model, { base: group, scale: model.tileset ? 1 : 0.3, normal: true, mirror: true });
    for (const f of pkg.files) {
      if (f.name === 'weasel_anim.gd') await check('_godot', 'weasel_anim.gd', 'text', f.text);
      else if (f.canvas && /_normal\.png$/.test(f.name)) {
        // só o primeiro quadro (normal map não comprime bem); o tileset vai inteiro
        let cv = f.canvas;
        if (pkg.sheet) {
          const c = pkg.sheet.cells[0];
          cv = createCanvas(pkg.sheet.fw, pkg.sheet.fh);
          cv.getContext('2d').drawImage(f.canvas, c.x, c.y, pkg.sheet.fw, pkg.sheet.fh, 0, 0, pkg.sheet.fw, pkg.sheet.fh);
        }
        await check(group, 'pacote_normal.png', 'png', cv);
      }
      else if (!f.canvas) await check(group, `pacote${path.extname(f.name)}`, 'text', f.text);
    }
  }

  // Godot com esqueleto de verdade (godot rig=bones): a folha de peças e a cena
  if (model.godot && model.godot.rig === 'bones') {
    const pkg = W.rig.packageFiles(model, { base: group, scale: 0.5, mirror: true });
    for (const f of pkg.files) {
      if (f.name.endsWith('_normal.png')) await check(group, 'esqueleto_normal.png', 'png', f.canvas);
      else if (f.name.endsWith('.png')) await check(group, 'esqueleto.png', 'png', f.canvas);
      else if (f.name.endsWith('.tscn')) await check(group, 'esqueleto.tscn', 'text', f.text);
    }
    // os avisos do esqueleto (1.122.0: a peça que o giro 3D achata, docs/planos/chefe-grande.md, item 4)
    if (pkg.notes.length) await check(group, 'esqueleto_avisos.txt', 'text', pkg.notes.join('\n') + '\n');
  }

  // ordem da pintura passo a passo
  const plan = W.scene.buildPlan(model, { speed: 1 });
  await check(group, 'pintura.txt', 'text', plan.order.map((p) => `${p.el.type} ${p.el.name || '-'} @${p.start.toFixed(3)} +${p.dur.toFixed(3)}`).join('\n') + `\ntotal ${plan.total.toFixed(3)}\n`);
}

// Filme: a linha do tempo em texto (onde cada ator está, que quadro da animação toca, para onde a
// câmera olha) e alguns quadros prontos numa folha.
async function filmCases(file, prefix) {
  const group = (prefix || '') + path.basename(file, '.weasel');
  const model = load(file);
  console.log(paint('1', group));
  const errs = model.errors.filter((e) => e.level === 'error');
  record(!errs.length, `${group}/parse`, `${errs.length} erro(s): ${errs.slice(0, 3).map((e) => `linha ${e.line + 1}: ${e.msg}`).join('; ')}`);
  const info = spawnSync(process.execPath, [CLI, file, '--info', '--quiet'], { encoding: 'utf8', env: Object.assign({}, process.env, { NO_COLOR: '1' }) });
  await check(group, 'info.txt', 'text', info.stdout + (info.status ? `\n[saída ${info.status}] ${info.stderr}` : ''));

  const tl = W.film.timeline(model);
  const r2 = (v) => Math.round(v * 100) / 100;
  const lines = [`quadros ${tl.frames} fps ${tl.fps}`];
  for (let f = 0; f < tl.frames; f += 6) {
    const fs2 = W.film.frameState(model, f);
    const c = fs2.cam;
    const who = fs2.who.filter((w) => !w.stage).map((w) => `${w.ac.name}=${r2(w.x)},${r2(w.y)}${w.anim ? ` ${w.anim}#${w.animFrame}` : ''}${w.flip[0] < 0 ? ' flip' : ''}${w.show ? '' : ' oculto'}${w.opacity < 1 ? ` op${r2(w.opacity)}` : ''}${w.morph ? ` (metamorfose ${w.morph.A.ac.name}->${w.morph.B.ac.name} ${r2(w.morph.u)})` : ''}`);
    lines.push(`${String(f).padStart(4)} ${W.film.timecode(f, tl.fps)} ${fs2.entry.name} cam=${r2(c.x)},${r2(c.y)} z${r2(c.zoom)}${c.sx || c.sy ? ` tremor ${r2(c.sx)},${r2(c.sy)}` : ''}${c.fade ? ` fade${r2(c.fade)}` : ''} | ${who.join(' | ')}`);
  }
  await check(group, 'linha_do_tempo.txt', 'text', lines.join('\n') + '\n');

  // sons, bocas e legendas
  const som = [];
  for (const c of tl.audios) som.push(`som ${c.a.name} ${c.start.toFixed(3)}-${c.end.toFixed(3)}${c.a.lips ? ` boca de ${c.a.lips}: ${(W.film.cuesOf(c.a) || []).map((q) => q.value + '@' + q.start).join(' ')}` : ''}`);
  for (const lang of W.film.langs(model)) som.push(`legendas (${lang})`, W.audio.srt(W.film.subtitles(model, 0, tl.duration, lang)));
  await check(group, 'som.txt', 'text', som.join('\n') + '\n');

  // linha do tempo para o editor de vídeo: um vídeo por plano e os sons, com caminhos relativos
  const dir = path.dirname(file);
  const pl = W.nle.plan(model, {
    videos: tl.entries.map((e) => ({ file: `${group}_${e.name.replace(/[^\w.-]+/g, '_')}.mov`, start: e.start, frames: e.frames })),
    audioPath: (c) => (c.media && c.media.path ? path.relative(dir, c.media.path).split(path.sep).join('/') : null),
    scale: 0.5,
  });
  await check(group, 'editor.edl', 'text', W.nle.edl(pl, group));
  await check(group, 'editor.fcpxml', 'text', W.nle.fcpxml(pl, group));

  // a linha do tempo do editor (planos, forma de onda dos sons, bocas e legendas)
  const tcv = createCanvas(10, 10);
  Object.assign(tcv, { clientWidth: 900, style: {}, addEventListener() {} });
  const noop = () => {};
  W.timelineView(tcv, { model: () => model, frame: () => Math.floor(tl.frames / 2), setFrame: noop, range: () => [0, tl.frames], editable: (ow) => ow === model, lineOf: () => -1, gotoLine: noop, edit: noop, open: noop, hint: noop }).draw();
  await check(group, 'linha_do_tempo.png', 'png', tcv);

  const picks = [0.08, 0.2, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95].map((k) => Math.floor(tl.frames * k));
  const imgs = picks.map((f) => W.film.renderFrame(model, f, { scale: 0.2, subs: true }));
  const w = imgs[0].width, h = imgs[0].height;
  const sheet = createCanvas(w * 3, h * 3), x = sheet.getContext('2d');
  imgs.forEach((c, i) => x.drawImage(c, (i % 3) * w, Math.floor(i / 3) * h));
  await check(group, 'quadros.png', 'png', sheet);

  // art: o quadro do meio de cada plano maior (na folha pequena o estilo some), e as letras quando o
  // quadro é todo ascii
  if (W.art.has(model)) {
    for (const e of tl.entries) {
      const img = W.film.renderFrame(model, e.start + Math.floor(e.frames / 2), { scale: 0.5 });
      const id = e.name.replace(/[^\w.-]+/g, '_');
      await check(group, `estilo_${id}.png`, 'png', img);
      if (img.artText) await check(group, `estilo_${id}.txt`, 'text', img.artText);
    }
  }
}

// at … morph=: a metamorfose (test/casos/metamorfose.weasel). Confere os erros e avisos de morph=, dur=, pairs= e
// born=, o casamento com e sem pairs= e born=, quem aparece em cada quadro (os dois atores viram um só durante a troca,
// e no fim um some e o outro aparece) e que, no começo da troca, o quadro é igual ao da aranha sozinha.
async function morphCase() {
  console.log(paint('1', '_metamorfose'));
  const src = fs.readFileSync(path.join(CASES, 'metamorfose.weasel'), 'utf8');
  const parse = (s) => W.lang.parse(s, { file: 'metamorfose.weasel', resolve: resolver(CASES) });
  const msgs = (s) => parse(s).errors.map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`);
  const line = 'at 0.5s aranha.pos=130,140 aranha.morph=jacare dur=1.5s pairs=abdomen->corpo born=focinho->cabeca';
  const head = 'at 0.5s aranha.pos=130,140 aranha.morph=jacare';
  // as variações (menos a da troca em cima da outra) ficam sem a volta do jacaré para aranha, que só repetiria os avisos
  const one = src.replace(/\r?\nat 2\.25s jacare\.morph=aranha dur=0\.5s/, '');
  const lines = [];
  for (const [what, a, b] of [
    ['dur= com +', line, `${head} dur=+1.5s`],
    ['dur= zero', line, `${head} dur=0s`],
    ['dur= sem morph=', line, 'at 0.5s aranha.pos=130,140 dur=1.5s'],
    ['pairs= e born= sem morph=', line, 'at 0.5s aranha.pos=130,140 pairs=abdomen->corpo born=focinho->cabeca'],
    ['ator que não existe', line, 'at 0.5s aranha.morph=sapo'],
    ['o mesmo ator', line, 'at 0.5s aranha.morph=aranha'],
    ['pairs= com dois pontos', line, `${head} pairs=abdomen:corpo`],
    ['pairs= ao contrário', line, `${head} pairs=corpo->abdomen`],
    ['born= de uma parte que não existe', line, `${head} born=nariz->cabeca`],
    ['born= com a outra parte no mesmo ator', line, `${head} born=focinho->rabo`],
    ['jacaré sem hidden', ' anim=anda hidden', ' anim=anda'],
    ['uma troca em cima da outra', 'at 2.25s jacare.morph=aranha dur=0.5s', 'at 1.5s jacare.morph=aranha dur=0.5s'],
    ['sem dur= (1s)', line, `${head} pairs=abdomen->corpo`],
  ]) lines.push(`${what}: ${msgs((what === 'uma troca em cima da outra' ? src : one).replace(a, b)).join(' | ') || 'nenhum aviso'}`);
  lines.push(`o arquivo: ${msgs(src).join(' | ') || 'nenhum aviso'}`);

  const pn = W.scene.partName, list = (xs) => xs.map(([x, y]) => `${pn(x)}->${pn(y)}`).join(', ') || '-';
  for (const [what, txt] of [['o arquivo', src], ['sem pairs= e born=', src.replace(' pairs=abdomen->corpo born=focinho->cabeca', '')]]) {
    const m = parse(txt), sh = m.film.shots[0];
    for (const mo of sh.morphs) {
      const p = W.film.morphPlan(sh, mo);
      lines.push(`plano (${what}) ${mo.from}->${mo.to} em ${mo.t}s, ${mo.dur}s: vira ${list(p.pairs)} · nascem ${list(p.born)} · somem ${list(p.gone)}`);
    }
  }
  const m = parse(src), sh = m.film.shots[0], r2 = (v) => Math.round(v * 100) / 100;
  const keys = (n) => (sh.tracks.get(`actor:${n}.show`) || { keys: [] }).keys.map((k) => `${k.t}s=${k.v}`).join(' ') || '-';
  lines.push(`show: aranha ${keys('aranha')} · jacare ${keys('jacare')}`);
  const free = (t) => parse(t.replace('film fps=8 dur=3s', 'film fps=8')).film.shots[0].dur;
  lines.push(`sem o dur= do film: o filme vai até o fim da última metamorfose (${free(src)}s; sem ela, ${free(src.replace(' jacare.morph=aranha dur=0.5s', ' aranha.pos=130,140'))}s)`);
  for (const f of [3, 4, 7, 10, 15, 16, 18, 19, 22, 23]) {
    const st = W.film.frameState(m, f);
    lines.push(`#${f} ${r2(f / 8)}s: ${st.who.filter((w) => !w.stage && w.show).map((w) => (w.morph ? `${w.morph.A.ac.name}->${w.morph.B.ac.name} u=${r2(w.morph.u)} depth ${r2(w.depth)} (${w.ac.name} na frente)` : w.ac.name)).join(', ')}`);
  }
  // no começo da troca (u=0), o desenho é o da aranha sozinha (o jacaré escondido, sem metamorfose)
  const solo = parse(src.replace(' aranha.morph=jacare dur=1.5s pairs=abdomen->corpo born=focinho->cabeca', '').replace('at 2.25s jacare.morph=aranha dur=0.5s', 'at 2.25s aranha.pos=130,140'));
  const px = (mm, f) => { const c = W.film.renderFrame(mm, f, { scale: 1 }); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
  const A = px(m, 4), B = px(solo, 4);
  let diff = 0, big = 0;
  for (let i = 0; i < A.length; i += 4) {
    const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]));
    if (d > 2) diff++;
    if (d > 40) big++;
  }
  lines.push(`#4 (u=0) contra a aranha sozinha: ${diff} pixels diferentes, ${big} muito diferentes`);
  await check('_metamorfose', 'metamorfose.txt', 'text', lines.join('\n') + '\n');
}

// som: os .wav dos exemplos são os do gerador, a leitura de WAV (8/16/24 bits, float, estéreo), o lip sync
// automático, as bocas do Rhubarb (.json e .tsv) e as legendas
async function audioCase() {
  console.log(paint('1', '_audio'));
  const lines = [];
  for (const [name, gen] of Object.entries(W.exampleMedia)) {
    const disk = fs.readFileSync(path.join(EX, name));
    const made = Buffer.from(gen());
    record(disk.equals(made), `_audio/${name}`, 'o arquivo em exemplos/ não é o que o gerador (js/examples.js) faz: gere de novo');
    lines.push(`${name}: ${made.length} bytes, sha ${crypto.createHash('sha256').update(made).digest('hex').slice(0, 16)}`);
  }
  // o mesmo som em vários formatos de WAV dá (quase) as mesmas amostras
  const rate = 8000, n = 400, sig = Float32Array.from({ length: n }, (_, i) => 0.6 * Math.sin(i / 7) * Math.min(1, i / 50));
  const wav = (bits, fmt, ch) => {
    const bps = bits / 8, buf = Buffer.alloc(44 + n * bps * ch);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * bps * ch, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
    buf.writeUInt16LE(fmt, 20); buf.writeUInt16LE(ch, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * bps * ch, 28); buf.writeUInt16LE(bps * ch, 32); buf.writeUInt16LE(bits, 34);
    buf.write('data', 36); buf.writeUInt32LE(n * bps * ch, 40);
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
      const o = 44 + (i * ch + c) * bps, v = sig[i];
      if (fmt === 3) buf.writeFloatLE(v, o);
      else if (bits === 8) buf.writeUInt8(Math.round(v * 127 + 128), o);
      else if (bits === 16) buf.writeInt16LE(Math.round(v * 32767), o);
      else buf.writeIntLE(Math.round(v * 8388607), o, 3);
    }
    return buf;
  };
  for (const [bits, fmt, ch] of [[8, 1, 1], [16, 1, 2], [24, 1, 1], [32, 3, 2]]) {
    const w = W.audio.parseWav(wav(bits, fmt, ch));
    let err = 0;
    for (let i = 0; i < n; i++) err = Math.max(err, Math.abs(w.mono[i] - sig[i]));
    record(err < 0.02 && w.frames === n && w.sampleRate === rate, `_audio/wav${bits}${fmt === 3 ? 'f' : ''}x${ch}`, `erro máximo ${err.toFixed(4)}, ${w.frames} amostras`);
  }
  const fala = W.audio.parseWav(fs.readFileSync(path.join(EX, 'som/coruja_fala.wav')));
  lines.push('lip sync automático: ' + W.audio.lipCues(fala.mono, fala.sampleRate).map((c) => `${c.value}@${c.start}-${c.end}`).join(' '));
  const json = '{"metadata":{"duration":1.2},"mouthCues":[{"start":0.00,"end":0.2,"value":"X"},{"start":0.2,"end":0.5,"value":"D"},{"start":0.5,"end":0.7,"value":"g"},{"start":0.7,"end":1.2,"value":"X"}]}';
  const tsv = '0.00\tX\n0.20\tD\n0.50\tG\n0.70\tX\n';
  const fromJson = W.audio.parseCues(json), fromTsv = W.audio.parseCues(tsv);
  lines.push('rhubarb json: ' + fromJson.map((c) => `${c.value}@${c.start}-${c.end}`).join(' '), 'rhubarb tsv: ' + fromTsv.map((c) => `${c.value}@${c.start}-${c.end}`).join(' '));
  lines.push('boca em 0.3s / 0.6s / 2s: ' + [0.3, 0.6, 2].map((t) => W.audio.cueAt(fromJson, t)).join(' '));
  const subs = [{ start: 0.5, end: 2.25, text: 'Olá' }, { start: 3661.2, end: 3662, text: 'linha 1\nlinha 2' }];
  lines.push(W.audio.srt(subs), W.audio.vtt(subs));
  await check('_audio', 'audio.txt', 'text', lines.join('\n') + '\n');
}

// a trilha do Ferret (audio "x.ferret", cli/trilha.js), com um Ferret de mentira (test/ferret-falso, pela
// WEASEL_FERRET): o cache ao lado do filme (com o .gitignore), a segunda vez sem chamar o Ferret, as peças do loop
// (a música uma vez, depois o _loop.wav, com a troca de 20 ms) e as mensagens: erro na música, só efeitos, loop sem
// loop= e o Ferret que falta. Sem ffmpeg: a mistura em si foi medida à mão (docs/planos/trilha-do-ferret.md).
// o diagrama do Wombat num filme (actor com um .wombat; cli/diagrama.js), com um Wombat de mentira (test/wombat-falso):
// o cache e o .gitignore, a segunda vez sem chamar o Wombat, o diagrama que muda, a imagem (com a câmera perto, o SVG
// desenhado em degraus maiores fica nítido), os avisos e as mensagens de erro
async function diagramaCase() {
  console.log(paint('1', '_diagrama'));
  const dir = path.join(OUT, '_diagrama_tmp'), lines = [];
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  const conta = path.join(dir, 'chamadas.txt'), fake = path.join(__dirname, 'wombat-falso');
  const env = Object.assign({}, process.env, { NO_COLOR: '1', WEASEL_WOMBAT: fake, WOMBAT_FALSO_CONTA: conta });
  const diag = { loja: 'diagram free\n', torto: 'diagram free\ntorto\n', quebrado: 'diagram free\nquebrado\nquebrado\n' };
  for (const [n, t] of Object.entries(diag)) fs.writeFileSync(path.join(dir, 'docs', n + '.wombat'), t);
  const film = (n, extra) => {
    const f = path.join(dir, n + '.weasel');
    fs.writeFileSync(f, `film fps=4\ncanvas 120 80 bg=#20242c\nactor d "docs/${n}.wombat" 20,15${extra || ''}\nshot a dur=1s\nshot perto dur=1s\nat 0s camera.zoom=3 camera.x=60 camera.y=35\n`);
    return f;
  };
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^\s/.test(l)).map((l) => l.split(dir + path.sep).join('').split(dir.split(path.sep).join('/') + '/').join(''));
  const run = (args, e) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: e || env });
  const calls = () => (fs.existsSync(conta) ? fs.readFileSync(conta, 'utf8').trim().split('\n') : []);
  const loja = film('loja');
  lines.push('loja.weasel --check:', ...say(run([loja, '--check'])), `chamadas do Wombat: ${calls().length} (${calls()[0]})`);
  const cache = path.join(dir, '.weasel-cache');
  lines.push(`cache: ${fs.readdirSync(path.join(cache, 'wombat')).map((f) => f.replace(/^[0-9a-f]{32}/, '<md5>')).sort().join(', ')}; .gitignore: ${JSON.stringify(fs.readFileSync(path.join(cache, '.gitignore'), 'utf8'))}`);
  run([loja, '--check']);
  lines.push(`de novo: chamadas do Wombat: ${calls().length} (o cache serviu)`);
  fs.writeFileSync(path.join(dir, 'docs', 'loja.wombat'), diag.loja + '# mudou\n');
  run([loja, '--check']);
  lines.push(`o diagrama mudou: chamadas do Wombat: ${calls().length}`);
  // os quadros: o diagrama no tamanho dele, e com a câmera 3 vezes mais perto (o SVG desenhado 4 vezes maior)
  for (const [fr, png] of [[0, 'longe.png'], [4, 'perto.png']]) {
    const out = path.join(dir, png);
    const r = run([loja, '-o', out, '--frame', String(fr)]);
    if (r.status !== 0) lines.push(`${png}: ${say(r).join(' ')}`);
    const { loadImage } = require('../cli/runtime');
    const img = await loadImage(fs.readFileSync(out)), c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_diagrama', png, 'png', c);
  }
  // o ator pela linguagem: o desenho do tamanho do diagrama, com a camada "diagrama"
  const old = process.env.WEASEL_WOMBAT;
  process.env.WEASEL_WOMBAT = fake;
  try {
    const { makeMediaResolver } = require('../cli/media');
    const m = W.lang.parse(fs.readFileSync(loja, 'utf8'), { file: 'loja.weasel', media: makeMediaResolver(() => dir) });
    const ac = m.film.actors[0];
    lines.push(`o ator: ${ac.model.canvas.w}×${ac.model.canvas.h}, camadas ${ac.model.layers.map((L) => L.name).join(', ')}, a imagem ${ac.model.layers[0].picture.w}×${ac.model.layers[0].picture.h}`);
  } finally {
    if (old === undefined) delete process.env.WEASEL_WOMBAT; else process.env.WEASEL_WOMBAT = old;
  }
  for (const [n, extra] of [['torto', ''], ['quebrado', ''], ['loja', ' anim=andar']]) {
    const r = run([film(n, extra), '--check']);
    lines.push(`${n}.weasel${extra} --check: saída ${r.status}`, ...say(r));
  }
  const r = run([loja, '--check'], Object.assign({}, env, { WEASEL_WOMBAT: path.join(dir, 'nada') }));
  lines.push(`sem o Wombat: saída ${r.status}`, ...say(r).map((l) => l.replace(/WEASEL_WOMBAT=\S+\)/, 'WEASEL_WOMBAT=…)')));
  film('falta');
  lines.push('um .wombat que não existe:', ...say(run([path.join(dir, 'falta.weasel'), '--check'])));
  await check('_diagrama', 'diagrama.txt', 'text', lines.join('\n') + '\n');
}

// o link "Abrir na página" do guia (js/guia-link.js): ler o endereço, abrir o código e os arquivos que vêm junto, e o
// nome na lista (o mesmo texto só abre; um exemplo que você mudou fica, e o do link entra como (2))
async function guiaLinkCase() {
  console.log(paint('1', '_guialink'));
  require('../js/guia-link.js');
  const G = W.guiaLink, zlib = require('zlib'), lines = [];
  const pack = (s) => zlib.deflateRawSync(Buffer.from(s, 'utf8')).toString('base64url');
  const code = 'canvas 300 200\r\ninclude "rosto.weasel"\nellipse bola 150,100 60 c=#ff6b4a';
  const url = `#codigo=${pack(code)}&nome=guia-02-formas%203&junto=${pack(JSON.stringify({ 'rosto.weasel': 'circle a 1,1 1', '../fora.weasel': 'x' }))}`;
  const l = G.parseLink(url);
  lines.push(`parseLink: nome "${l.name}", junto ${l.extra ? 'sim' : 'não'}`);
  const got = await G.decodeLink(l);
  lines.push(`código: ${JSON.stringify(got.code)}`);
  lines.push(`junto: ${[...got.files.keys()].join(', ')} (um nome com pasta não entra)`);
  for (const h of ['', '#', '#abrir=x', '#codigo=a b', `#codigo=${pack(code)}`]) lines.push(`parseLink(${JSON.stringify(h)}): ${JSON.stringify(G.parseLink(h))}`);
  for (const bad of ['AAAA', '@@@@'.replace(/@/g, 'Z')]) {
    try { await G.decodeLink({ data: bad, extra: null }); lines.push(`${bad}: abriu (não devia)`); } catch (e) { lines.push(`${bad}: ${e.message}`); }
  }
  try { await G.decodeLink({ data: pack('x'.repeat(G.LINK_MAX + 1)), extra: null }); } catch (e) { lines.push(`grande: ${e.message}`); }
  const files = new Map([['cavaleiro.weasel', 'a']]);
  const name = (n, t) => { const r = G.fromLink(files, n, t); if (r.add) files.set(r.name, t); return `${r.name}${r.add ? ' (novo)' : ' (só abre)'}`; };
  lines.push(`fromLink: ${name('guia-02-formas-3', 'um')}; de novo: ${name('guia-02-formas-3', 'um')}; mudado: ${name('guia-02-formas-3', 'dois')}; mudado de novo: ${name('guia-02-formas-3', 'três')}; o (2) de novo: ${name('guia-02-formas-3', 'dois')}`);
  lines.push(`nomes: ${G.cleanName('a/b:c')}, ${G.cleanName('.x')}, ${G.cleanName('')}, ${G.cleanName('rosto.weasel')}`);
  lines.push(`usados: ${G.usedNames('include "rosto.weasel"\nactor c "coruja.weasel" 1,1\naudio f "som/coruja_fala.wav"\nref r "foto.png"\ntext t "olá" 1,1').join(', ')}`);
  await check('_guialink', 'guialink.txt', 'text', lines.join('\n') + '\n');
}

async function trilhaCase() {
  console.log(paint('1', '_trilha'));
  const dir = path.join(OUT, '_trilha'), lines = [];
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'musica'), { recursive: true });
  const conta = path.join(dir, 'chamadas.txt'), fake = path.join(__dirname, 'ferret-falso');
  const env = Object.assign({}, process.env, { NO_COLOR: '1', WEASEL_FERRET: fake, FERRET_FALSO_CONTA: conta });
  const music = { fase: 'song\narrange intro a loop=a\n', sem_loop: 'song\narrange intro a\n', quebrada: 'song\nquebrada\narrange a\n', efeitos: 'sfx moeda\n' };
  for (const [n, t] of Object.entries(music)) fs.writeFileSync(path.join(dir, 'musica', n + '.ferret'), t);
  const film = (n, extra) => { const f = path.join(dir, n + '.weasel'); fs.writeFileSync(f, `film fps=10\ncanvas 40 30\naudio trilha "musica/${n}.ferret"${extra || ''}\nshot a dur=6s\n`); return f; };
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^\s/.test(l)).map((l) => l.split(dir + path.sep).join('').split(dir.split(path.sep).join('/') + '/').join(''));
  const run = (args, e) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: e || env });
  const calls = () => (fs.existsSync(conta) ? fs.readFileSync(conta, 'utf8').trim().split('\n').length : 0);
  const fase = film('fase', ' loop');
  lines.push('fase.weasel --check:', ...say(run([fase, '--check'])), `chamadas do Ferret: ${calls()}`);
  const cache = path.join(dir, '.weasel-cache');
  lines.push(`cache: ${fs.readdirSync(path.join(cache, 'ferret')).map((f) => f.replace(/^[0-9a-f]{32}/, '<md5>')).sort().join(', ')}; .gitignore: ${JSON.stringify(fs.readFileSync(path.join(cache, '.gitignore'), 'utf8'))}`);
  run([fase, '--check']);
  lines.push(`de novo: chamadas do Ferret: ${calls()} (o cache serviu)`);
  fs.writeFileSync(path.join(dir, 'musica', 'fase.ferret'), music.fase + '# mudou\n');
  run([fase, '--check']);
  lines.push(`a música mudou: chamadas do Ferret: ${calls()}`);
  // as peças: a música até o fim dela (2 s), depois o loop; a partir dos 3 s, só o loop, no meio dele
  const old = process.env.WEASEL_FERRET;
  process.env.WEASEL_FERRET = fake;
  try {
    const { makeMediaResolver } = require('../cli/media');
    const media = makeMediaResolver(() => dir);
    const m = W.lang.parse(fs.readFileSync(fase, 'utf8'), { file: 'fase.weasel', media });
    const piece = (c) => `${/_loop\.wav$/.test(c.media.path) ? 'loop' : 'música'} at=${+c.at.toFixed(4)} offset=${+c.offset.toFixed(4)} dur=${+c.dur.toFixed(4)}${c.loop ? ' loop' : ''}${c.fadeIn ? ` entra=${c.fadeIn}` : ''}${c.fadeOut ? ` sai=${c.fadeOut}` : ''}${c.exact ? ' exato' : ''}`;
    lines.push(`troca em ${m.film.audios[0].media.loopAt} s`);
    for (const [a, b] of [[0, 6], [3, 6], [1, 1.5]]) lines.push(`de ${a} a ${b} s: ${W.film.audioClips(m, a, b).map(piece).join(' | ')}`);
  } finally {
    if (old === undefined) delete process.env.WEASEL_FERRET; else process.env.WEASEL_FERRET = old;
  }
  for (const [n, extra] of [['sem_loop', ' loop'], ['quebrada', ''], ['efeitos', '']]) {
    const r = run([film(n, extra), '--check']);
    lines.push(`${n}.weasel --check: saída ${r.status}`, ...say(r));
  }
  const r = run([fase, '--check'], Object.assign({}, env, { WEASEL_FERRET: path.join(dir, 'nada') }));
  lines.push(`sem o Ferret: saída ${r.status}`, ...say(r).map((l) => l.replace(/WEASEL_FERRET=\S+\)/, 'WEASEL_FERRET=…)')));
  await check('_trilha', 'trilha.txt', 'text', lines.join('\n') + '\n');
}

// codificador de GIF com quadros sintéticos: o mesmo resultado em qualquer máquina
async function gifCase() {
  console.log(paint('1', '_gif'));
  const frames = [];
  for (let f = 0; f < 6; f++) {
    const c = createCanvas(64, 48);
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#203060');
    g.addColorStop(1, '#f0c040');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 48);
    x.fillStyle = '#e04040';
    x.fillRect(4 + f * 8, 10, 12, 12);
    frames.push(x.getImageData(0, 0, 64, 48));
  }
  // os pixels de entrada passam pelo canvas: o hash deles entra no texto para separar
  // "o canvas mudou" de "o codificador mudou"
  const inHash = crypto.createHash('sha256').update(Buffer.concat(frames.map((f) => Buffer.from(f.data.buffer)))).digest('hex').slice(0, 16);
  const plain = W.gif.encode(frames, { delay: frames.map(() => 8), loop: 0 });
  const dith = W.gif.encode(frames, { delay: frames.map(() => 8), loop: 0, dither: true });
  const h = (b) => crypto.createHash('sha256').update(Buffer.from(b)).digest('hex').slice(0, 16);
  await check('_gif', 'gif.txt', 'text', `entrada ${inHash}\nnormal ${h(plain)} ${plain.length}\npontilhado ${h(dith)} ${dith.length}\n`);
}

// prévia do def (editor): o def sozinho em 0,0 com outros valores, sem mexer no desenho nem nos erros do código
async function previewCase() {
  console.log(paint('1', '_previa'));
  const src = [
    'canvas 300 200 bg=#e8eef4',
    'palette pele=#e0b080',
    'gradient ceu linear 0,0 0,40 : #88ccff #ffffff',
    'def bola r=20 c=pele cor2=red fundo=ceu',
    '  ellipse corpo 0,0 {r} c=c ink=2',
    '  rect nariz {r},0 10,6 c=cor2 cut=furo',
    '  ellipse furo {r+5},3 2',
    '  use olho 0,{-r/2}',
    '  rect placa -10,{r+4} 20,8 c=fundo',
    'end',
    'def olho t=4',
    '  ellipse o 0,0 {t} c=black',
    'end',
    'use bola 100,100 r=30',
    '',
  ].join('\n');
  const opts = (preview) => ({ file: 'previa.weasel', resolve: () => null, preview });
  const plain = W.lang.parse(src, opts(null));
  const m = W.lang.parse(src, opts({ def: 'bola', params: { r: '40', cor2: 'blue' } }));
  const errs = (x) => x.errors.map((e) => `${e.line}:${e.msg}`).join('|');
  record(errs(m) === errs(plain) && m.elements.length === plain.elements.length && m.layers.length === plain.layers.length, '_previa/desenho', 'a prévia mudou o desenho ou os erros do código');
  record(m.defs.get('bola').uses === 1 && m.defs.get('olho').uses === 1, '_previa/uses', 'a prévia contou como use');
  const P = m.preview, lines = [`def ${P.def} na linha ${P.line + 1}`];
  for (const q of P.params) lines.push(`  ${q.key}=${q.text} (${q.kind}, padrão ${q.def}${q.changed ? ', mudou' : ''}) → ${q.value === undefined ? '-' : q.value}`);
  for (const el of P.elements) lines.push(`  ${el.type} ${el.name} linha ${el.line + 1}${el.use !== undefined ? ` (use da linha ${el.use + 1})` : ''}${el.xf ? ` xf ${el.xf.map((v) => +v.toFixed(2)).join(',')}` : ''}${el.cuts ? ` cut ${el.cuts.map((c) => c.name).join(',')}` : ''}`);
  for (const i of [4, 5, 7]) {
    const rec = m.byLine.get(i);
    lines.push(`  alças da linha ${i + 1}${rec.el && P.elements.includes(rec.el) ? ' (da prévia)' : rec.use ? ' (use)' : ''}: ${rec.handles.map((h) => `${h.kind}${h.fixed ? '!' : ''} ${+h.x.toFixed(2)},${+h.y.toFixed(2)}`).join(' · ')}`);
  }
  const bad = W.lang.parse(src, opts({ def: 'bola', params: { c: 'xyzzy' } }));
  lines.push(`cor errada: ${bad.errors.length} erro(s) no código; na prévia: ${bad.preview.errors.map((e) => `linha ${e.line + 1}: ${e.msg}`).join(' · ')}`);
  await check('_previa', 'previa.txt', 'text', lines.join('\n') + '\n');
  await check('_previa', 'previa.png', 'png', W.scene.renderImage(P.model, W.scene.makePose(P.model, null, 0), { rect: { x: -60, y: -50, w: 130, h: 110 }, scale: 2 }));
}

// contas dentro de {}: as de antes dão o mesmo resultado; as novas (smoothstep, comparações, c ? a : b e mod), os
// erros delas e o leitor da linha (o = de dentro das chaves não vira atributo)
async function exprCase() {
  console.log(paint('1', '_contas'));
  const vars = new Map([['i', 12], ['f', 0], ['r', 80], ['cx', 200]]);
  const run = (s) => { try { return String(+W.lang.evalExpr(s, vars).toFixed(6)); } catch (e) { return `erro: ${e.message}`; } };
  const old = [['200+40', '240'], ['r*1.5', '120'], ['10/4', '2.5'], ['2+3*4', '14'], ['(2+3)*4', '20'], ['7%3', '1'], ['-7%3', '-1'], ['(f-3)%12', '-3'],
    ['2^3', '8'], ['-2^2', '-4'], ['cx-20', '180'], ['lerp(100,300,0.25)', '150'], ['dist(0,0,30,40)', '50'], ['atan2(1,1)', '45'], ['clamp(r,10,50)', '50'],
    ['round(2.5)', '3'], ['rand(3)', '0.763092'], ['rand(7,-4,4)', '-3.34165']];
  const bad = old.filter(([s, want]) => run(s) !== want);
  record(!bad.length, '_contas/antigas', bad.map(([s]) => `{${s}} deu ${run(s)}`).join('; '));
  const novas = ['smoothstep(10,20,5)', 'smoothstep(10,20,15)', 'smoothstep(10,20,25)', 'smoothstep(10,20,i)', 'smoothstep(20,10,12)', 'smoothstep(5,5,4)', 'smoothstep(5,5,5)',
    'i<12', 'i<=12', 'i>12', 'i>=12', 'i==12', 'i!=12', '1+2<4', '1<2==1', 'i<6 ? 0 : 30', 'i<13 ? 0 : 30', '0 ? 1 : 2 ? 3 : 4', '1 ? 2 : 3+10', 'max(i>5 ? 3 : 1, 2)', '(i>=12)*5',
    'mod(-3,12)', 'mod(f-3,12)', 'mod(-7,3)', 'mod(7,3)', 'mod(7.5,2)',
    'i=12', '1 ? 2', 'i<', 'mod(5)', 'smoothstep(1,2)', 'mod(5,0)'];
  const lines = novas.map((s) => `{${s}} → ${run(s)}`);
  const src = 'canvas 100 100\nlet a={3>=2 ? 10 : 20} b={mod(-1,4)}\nrect r {a},{b} 10,10 opacity={a!=10 ? 1 : 0.5}\nrepeat i 0..{a>5 ? 2 : 0}\nellipse e {i*10},{i==1 ? 50 : 0} 3\nend\n';
  const m = W.lang.parse(src, { file: 'contas.weasel', resolve: () => null });
  const R = m.named.get('r')[0], E = m.named.get('e') || [];
  lines.push('', `no arquivo: ${m.errors.length} erro(s); rect r em ${R.xy} opacity ${R.opacity}; ${E.length} ellipse e em ${E.map((e) => e.center.join(',')).join(' ')}`);
  await check('_contas', 'contas.txt', 'text', lines.join('\n') + '\n');
}

// --overlay (1.99.0): o adesivo de cada variante. O boneco do recorte_forma ganha duas variantes: armado (mostra o
// escudo, que tem hidden e fica entre peças do corpo) e noite (só troca cores). (1) A conta: em cada variante, o
// adesivo pintado por cima da folha base (source-over, em números) dá a folha da variante, ponto a ponto; (2) a
// linha de comando: a cena do Godot com os nós Adesivo_ e as pistas deles, a folha e os erros; (3) a cena e o
// adesivo do armado ficam como referência. Conferido também no Godot 4.7.2 (fora do npm test): veja o plano.
async function overlayCase() {
  console.log(paint('1', '_adesivo'));
  const lines = [], dir = path.join(OUT, '_adesivo');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'boneco.weasel');
  // 1.102.0 (docs/planos/variantes-no-jogo.md, item 2): mais uma variante, apagada, que esconde um brilho meio
  // transparente que passa do corpo (a lanterna apagada): o adesivo não tem como apagar, e a conferência do
  // --overlay diz quanto sobra; a conta daqui (feita à parte) tem de bater com a dele
  fs.writeFileSync(file, fs.readFileSync(path.join(CASES, 'recorte_forma.weasel'), 'utf8').replace('godot root=60,100 rig=bones', 'godot root=60,100') + 'layer luz view=down\nellipse brilho 82,40 16 c=#ffe08a90 bone=braco\nvariant armado show=escudoF\nvariant noite roupa=#2a3550 roupaS=#1c2540 pele=#a08070\nvariant apagada hide=brilho\n');
  const base = load(file), names = base.anims.map((a) => a.name);
  const models = [base, load(file, 'armado'), load(file, 'noite'), load(file, 'apagada')];
  let rect = null;
  for (const m of models) {
    const r = X.contentRect(m, names, 8);
    if (!rect) { rect = r; continue; }
    const x1 = Math.max(rect.x + rect.w, r.x + r.w), y1 = Math.max(rect.y + rect.h, r.y + r.h);
    rect = { x: Math.min(rect.x, r.x), y: Math.min(rect.y, r.y) };
    rect.w = x1 - rect.x; rect.h = y1 - rect.y;
  }
  const opts = { scale: 1, transparent: true, trim: true, margin: 8, layout: 'grid', cols: 0, padding: 2, rect };
  const rb = X.sheetCanvas(base, names, opts), B = rb.canvas.getContext('2d').getImageData(0, 0, rb.canvas.width, rb.canvas.height).data;
  for (const v of ['armado', 'noite', 'apagada']) {
    const rv = X.sheetCanvas(load(file, v), names, opts), ov = X.overlayCanvas(rb.canvas, rv.canvas);
    const Vd = rv.canvas.getContext('2d').getImageData(0, 0, rv.canvas.width, rv.canvas.height).data, O = ov.canvas.getContext('2d').getImageData(0, 0, rv.canvas.width, rv.canvas.height).data;
    let off = 0, worst = 0;
    for (let i = 0; i < Vd.length; i += 4) {
      const a = O[i + 3] / 255, b = B[i + 3] / 255, oa = a + b * (1 - a);
      let e = Math.abs(oa * 255 - Vd[i + 3]);
      for (let k = 0; k < 3; k++) if (Vd[i + 3]) { const c = oa ? (O[i + k] * a + B[i + k] * b * (1 - a)) / oa : 0; e = Math.max(e, Math.abs(c - Vd[i + k])); }
      if (e > 2) off++;
      if (e > worst) worst = e;
    }
    lines.push(`${v}: o adesivo muda ${ov.changed} pontos (${ov.inexact} sem conta exata); por cima da base, ${off} pontos saem diferentes da variante (mais de 2 de 255), o pior ${Math.round(worst)}; a conferência do --overlay diz ${ov.off}, até ${ov.worst}, transparência a mais ${ov.extra}`);
    await check('_adesivo', `adesivo_${v}.png`, 'png', ov.canvas);
  }
  // (2) a linha de comando
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  const run = (args) => { const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT }); lines.push('', `${args.join(' ').replace(rel(dir), 'DIR')}: saída ${r.status}`, ...say(r)); return r; };
  run([rel(file), '--overlay', '-o', rel(path.join(dir, 'cena', 'boneco.tscn'))]);
  const scene = fs.readFileSync(path.join(dir, 'cena', 'boneco.tscn'), 'utf8');
  lines.push(`na cena: ${(scene.match(/\[node name="Adesivo_/g) || []).length} nós Adesivo_, ${(scene.match(/Adesivo_armado:frame/g) || []).length} pistas Adesivo_armado:frame, ${(scene.match(/visible = false/g) || []).length} escondidos`);
  await check('_adesivo', 'boneco.tscn', 'text', scene);
  run([rel(file), '--overlay', '--variant', 'noite', '-f', 'sheet', '-o', rel(path.join(dir, 'folha', 'boneco.png'))]);
  lines.push(`arquivos da folha: ${fs.readdirSync(path.join(dir, 'folha')).sort().join(', ')}`);
  // 1.103.0 (variantes-no-jogo.md, etapa 3): a soma de variantes (a+b, na ordem) e o adesivo da combinação
  const sum = (v) => load(file, v);
  const hid = (m, n) => m.elements.filter((e) => e.name === n).every((e) => e.hidden);
  lines.push('', `armado+apagada: o escudo ${hid(sum('armado+apagada'), 'escudoF') ? 'escondido' : 'aparece'}, o brilho ${hid(sum('armado+apagada'), 'brilho') ? 'escondido' : 'aparece'}; apagada+armado igual: ${hid(sum('apagada+armado'), 'brilho') && !hid(sum('apagada+armado'), 'escudoF')}; noite+armado: roupa ${sum('noite+armado').palette.get('roupa')}, model.variant ${sum('noite+armado').variant}`);
  fs.writeFileSync(path.join(dir, 'conflito.weasel'), fs.readFileSync(file, 'utf8') + 'variant dia roupa=#7aa0d0\n');
  lines.push(`noite+dia (as duas trocam a roupa): ${W.lang.parse(fs.readFileSync(path.join(dir, 'conflito.weasel'), 'utf8'), { file: 'x', variant: 'noite+dia' }).errors.filter((e) => /na soma/.test(e.msg)).map((e) => e.msg).join(' | ')}; a roupa fica ${W.lang.parse(fs.readFileSync(path.join(dir, 'conflito.weasel'), 'utf8'), { file: 'x', variant: 'noite+dia' }).palette.get('roupa')}`);
  run([rel(file), '--overlay', '--variant', 'armado+noite', '-o', rel(path.join(dir, 'soma', 'boneco.tscn'))]);
  // 1.104.0 (etapa 4): a variante com a palavra sheet sai como folha inteira (com o normal map dela), sem adesivo;
  // na cena, ela fica no metadata/folhas do AnimationPlayer, e o variante() troca a folha do Sprite
  const inteira = path.join(dir, 'inteira.weasel'), idir = path.join(dir, 'inteira');
  fs.writeFileSync(inteira, fs.readFileSync(file, 'utf8').replace('variant apagada hide=brilho', 'variant apagada sheet hide=brilho'));
  lines.push('', `com sheet: variantSheets ${[...load(inteira).variantSheets].join(', ')}`);
  run([rel(inteira), '--overlay', '-o', rel(path.join(idir, 'boneco.tscn'))]);
  const isc = fs.readFileSync(path.join(idir, 'boneco.tscn'), 'utf8');
  lines.push(`na cena: ${(isc.match(/\[node name="Adesivo_/g) || []).length} nós Adesivo_; ${(isc.match(/metadata\/folhas = \{[^}]*\}/) || ['sem folhas'])[0].replace(/\n/g, ' ')}; ${/metadata\/folha_base = ExtResource\("1_frames"\)/.test(isc) ? 'com' : 'sem'} folha_base`);
  lines.push(`arquivos: ${fs.readdirSync(idir).sort().join(', ')}`);
  const fimg = await loadImage(fs.readFileSync(path.join(idir, 'boneco_apagada.png'))), fc = createCanvas(fimg.width, fimg.height);
  fc.getContext('2d').drawImage(fimg, 0, 0);
  await check('_adesivo', 'folha_apagada.png', 'png', fc);
  run([rel(inteira), '--overlay', '--variant', 'apagada', '-f', 'sheet', '-o', rel(path.join(dir, 'inteira_folha', 'boneco.png'))]);
  run([rel(inteira), '--overlay', '--variant', 'apagada+armado', '-f', 'sheet', '-o', rel(path.join(dir, 'inteira_soma', 'boneco.png'))]);
  // 1.108.0 (docs/planos/avisos-do-adesivo.md, itens 1 a 3): o aviso diz onde e se se vê (as linhas acima já
  // mostram), e o one-of=: das variantes do mesmo grupo, o jogo liga uma por vez, e os pares delas ficam de fora
  const grupo = path.join(dir, 'grupo.weasel');
  fs.writeFileSync(grupo, fs.readFileSync(file, 'utf8').replace('variant armado show=escudoF', 'variant armado one-of=roupa show=escudoF').replace('variant noite roupa=', 'variant noite one-of=roupa roupa='));
  lines.push('', `one-of: os grupos ${JSON.stringify([...load(grupo).variantGroups])}; avisos: ${load(grupo).errors.map((e) => e.msg).join(' | ') || 'nenhum'}`);
  const pg = (src) => W.lang.parse(src, { file: 'x', variant: 'x' });
  const gp = pg('canvas 20 20\npalette a=#f00 one-of=#00f\nrect r 0,0 5,5 c=a\nvariant x one-of=#fff\n');
  lines.push(`com uma cor "one-of" na palette: ${gp.errors.map((e) => e.msg).join(' | ')}; a cor fica ${gp.palette.get('one-of')}; os grupos ${JSON.stringify([...gp.variantGroups])}`);
  lines.push(`dois grupos para a mesma variante: ${pg('canvas 20 20\nvariant x one-of=a\nvariant x one-of=b\n').errors.map((e) => e.msg).join(' | ')}`);
  run([rel(grupo), '--overlay', '-o', rel(path.join(dir, 'grupo', 'boneco.tscn'))]);
  // 1.105.0 (etapa 5): o --diff entre duas folhas PNG, quadro a quadro pela grade do JSON (a da base serve para a folha
  // da variante, que não tem JSON); a mesma folha montada com outra grade (--cols 3, com o JSON dela) dá o mesmo
  const fd = path.join(dir, 'inteira_folha');
  run([rel(path.join(fd, 'boneco.png')), '--diff', rel(path.join(fd, 'boneco_apagada.png'))]);
  run([rel(path.join(fd, 'boneco.png')), '--diff', rel(path.join(fd, 'boneco.png'))]);
  run([rel(inteira), '--variant', 'apagada', '-f', 'sheet', '--cols', '3', '-o', rel(path.join(dir, 'outra_grade', 'apagada.png'))]);
  run([rel(path.join(fd, 'boneco.png')), '--diff', rel(path.join(dir, 'outra_grade', 'apagada.png')), '-o', rel(path.join(dir, 'outra_grade', 'dif.png'))]);
  fs.copyFileSync(path.join(fd, 'boneco_apagada.png'), path.join(dir, 'solta.png'));
  run([rel(path.join(dir, 'solta.png')), '--diff', rel(path.join(fd, 'boneco.png'))]);
  run([rel(path.join(dir, 'solta.png')), '--diff', rel(path.join(dir, 'outra_grade', 'apagada.png'))]);
  run([rel(path.join(dir, 'solta.png')), '--diff', rel(path.join(fd, 'boneco.png')), '--variant', 'apagada']);
  // 1.109.0 (avisos-do-adesivo.md, item 4): a folha da cena tem o .tres, e não o JSON: a grade vem dele; uma folha com
  // .tres contra uma com JSON se compara pelo nome dos quadros; de exportações diferentes, nenhum quadro se compara
  run([rel(path.join(dir, 'inteira', 'boneco.png')), '--diff', rel(path.join(dir, 'inteira', 'boneco_apagada.png'))]);
  run([rel(path.join(dir, 'cena', 'boneco.png')), '--diff', rel(path.join(dir, 'inteira', 'boneco.png'))]);
  run([rel(path.join(fd, 'boneco.png')), '--diff', rel(path.join(dir, 'inteira', 'boneco_apagada.png')), '--quiet']);
  // 1.121.0 (chefe-grande.md, item 3): godot pack=tight. A cena, os adesivos e a folha inteira saem apertados, e o
  // --diff (que lê o margin do .tres) diz que cada folha dá os mesmos quadros da grade, também o normal map (com a
  // grade da base ao lado dele); o mesmo no -f godot
  const apertada = path.join(dir, 'apertada.weasel'), adir = path.join(dir, 'apertada'), gdir = path.join(dir, 'apertada_godot'), ggrid = path.join(dir, 'grade_godot');
  fs.writeFileSync(apertada, fs.readFileSync(inteira, 'utf8').replace('godot root=60,100', 'godot root=60,100 pack=tight'));
  lines.push('');
  run([rel(apertada), '--overlay', '-o', rel(path.join(adir, 'boneco.tscn'))]);
  // o normal map com a grade da base ao lado (numa pasta à parte, para não mudar a lista de arquivos da inteira)
  const ndir = path.join(dir, 'grade_normal');
  fs.mkdirSync(ndir, { recursive: true });
  fs.copyFileSync(path.join(idir, 'boneco_normal.png'), path.join(ndir, 'boneco_normal.png'));
  fs.copyFileSync(path.join(idir, 'boneco.tres'), path.join(ndir, 'boneco_normal.tres'));
  fs.copyFileSync(path.join(adir, 'boneco.tres'), path.join(adir, 'boneco_normal.tres'));
  for (const f of ['boneco', 'boneco_armado', 'boneco_noite', 'boneco_apagada', 'boneco_normal']) run([rel(path.join(adir, `${f}.png`)), '--diff', rel(path.join(f === 'boneco_normal' ? ndir : idir, `${f}.png`))]);
  await check('_adesivo', 'apertada_armado.tres', 'text', fs.readFileSync(path.join(adir, 'boneco_armado.tres'), 'utf8'));
  run([rel(apertada), '--overlay', '-f', 'godot', '-o', rel(path.join(gdir, 'boneco.png'))]);
  run([rel(inteira), '--overlay', '-f', 'godot', '--quiet', '-o', rel(path.join(ggrid, 'boneco.png'))]);
  for (const f of ['boneco', 'boneco_armado', 'boneco_apagada']) run([rel(path.join(gdir, `${f}.png`)), '--diff', rel(path.join(ggrid, `${f}.png`))]);
  run([rel(file), '--variant', 'armado+sumiu', '-o', 'x.png']);
  for (const args of [[rel(file), '--overlay', '-o', 'x.gif'], [rel(file), '--overlay', '--rig', '-o', 'x.tscn'], [rel(file), '--overlay', '--variant', 'dia', '-o', 'x.png'], ['test/casos/vistas_chao.weasel', '--overlay', '-o', 'x.tscn']]) run(args);
  await check('_adesivo', 'adesivo.txt', 'text', lines.join('\n') + '\n');
}

// --move dx,dy (1.98.0, js/move.js): (1) em todos os exemplos e casos de teste (menos os filmes e os com erro), o
// desenho movido 17,40 num canvas 17,40 maior é o de antes, deslocado: a pose parada e o meio de até 6 animações, pixel
// a pixel (só conta uma diferença de cor acima de 100; o serrilhado das bordas fica de fora). Os que mudam são os
// presos ao papel (estilos de art, pattern, efeitos de tela, a grade da pixel art), os sólidos (o detalhe segue o tamanho do papel), o include que desenha e a
// perspectiva padrão, que depende do tamanho do papel; a lista fica no texto. (2) As linhas que mudam em casos
// escolhidos (contas, iso, chão, pivô de camada, mirror=, round=) e (3) as mensagens e os erros da linha de comando.
async function moveCase() {
  console.log(paint('1', '_mover'));
  const lines = [], DX = 17, DY = 40;
  const files = [];
  for (const d of [EX, CASES]) for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.weasel')).sort()) files.push(path.join(d, f));
  let same = 0;
  for (const file of files) {
    const m1 = load(file);
    if (m1.film || m1.tileset || m1.errors.some((e) => e.level === 'error')) continue;
    const src = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
    const r = W.move.text(src, DX, DY, m1.canvas);
    const big = r.text.replace(/^(\s*canvas\s+)(\d+)\s+(\d+)/m, (s, a, w, h) => `${a}${+w + DX} ${+h + DY}`);
    const m2 = W.lang.parse(big, { file: path.basename(file), resolve: resolver(path.dirname(file)), media: makeMediaResolver(() => path.dirname(file)) });
    const bad = m2.errors.filter((e) => e.level === 'error');
    if (bad.length) { lines.push(`${path.basename(file)}: erro depois de mover: ${bad[0].msg}`); continue; }
    const W0 = m1.canvas.w, H0 = m1.canvas.h;
    let worst = 0, where = '';
    for (const [a, f] of [[null, 0], ...m1.anims.slice(0, 6).map((x) => [x.name, Math.floor(x.frames / 2)])]) {
      const d1 = X.imageCanvas(m1, a, f, {}).getContext('2d').getImageData(0, 0, W0, H0).data, d2 = X.imageCanvas(m2, a, f, {}).getContext('2d').getImageData(DX, DY, W0, H0).data;
      let n = 0;
      for (let i = 0; i < d1.length; i += 4) { let mm = 0; for (let k = 0; k < 4; k++) mm = Math.max(mm, Math.abs(d1[i + k] - d2[i + k])); if (mm > 100) n++; }
      if (n > worst) { worst = n; where = a || 'pose'; }
    }
    if (!worst) same++;
    else lines.push(`${path.relative(ROOT, file).split(path.sep).join('/')}: ${worst} pontos mudam (em ${where})`);
  }
  lines.push(`iguais, deslocados: ${same}`);
  // (2) as linhas que mudam
  const show = (what, src, dx, dy, canvas) => {
    const r = W.move.text(src, dx, dy, canvas || { w: 200, h: 100 }), a = src.split('\n'), b = r.text.split('\n');
    lines.push('', `${what} (--move ${dx},${dy}): ${r.lines} linha(s)`);
    a.forEach((t, i) => { if (t !== b[i]) lines.push(`  - ${t}`, `  + ${b[i]}`); });
    for (const w of r.warns) lines.push(`  aviso: linha ${w.line + 1}: ${w.msg}`);
    for (const inc of r.includes) lines.push(`  include na linha ${inc.line + 1}: ${inc.file}`);
  };
  show('contas', 'let cx=10\nellipse a {cx+5},{cx*2} 4\nshape s : {alto>0 ? 1 : 2},3! 4,5~1,1 6,7@osso\nrect r -2.5,0.1 10,10\nuse canto {i*12},0 rot=30', 3, -0.2);
  show('def, repeat e include', 'include "tema.weasel"\ndef canto\n  ellipse e 0,0 3\n  repeat k 0..2\n    rect r {k*4},0 2,2\n  end\nend\nrepeat i 0..3\nellipse b {i*10},5 2\nend\nkey 0 osso=5,5', 10, 0);
  show('ossos, jogo e luz', 'bone b pivot=10,20 tip=10,40,5 side=12,18 back=10,19 lat=8 round=30,10,10\ncloth c pivot=1,2\ngodot root=50,90\nunity root=50,90 collider=10,10,2,2\nbox golpe hit circle 30,30 8\npoint mao 4,4 bone=b\nlight sol point 100,10\nlight lua dir -1,-1\nstroke perna w=3 limb hip=10,10 foot=chao,30 bones=a,b\nik k bones=a,b,c foot=5,5', 5, 7);
  show('camadas', 'layer chao floor\nlayer chao2 floor pivot=100,100 horizon=20\nlayer gira yaw=30\nlayer roda\nlayer mapa iso\nrect m 0,0 10,10\nlayer mapa2 iso=50,10\nellipse e 3,3 2\nlayer cima\nellipse f 3,3 2\nkey 0 roda.pitch=20', 4, 6, { w: 200, h: 100 });
  show('gradient e mirror', 'gradient g linear 0,0 100,0 : #000 #fff\ngradient h linear 0,0 0,1 box : #000 #fff\ngradient r radial 50,50 20 60,40 : #000 #fff\nshape asaD mirror=asaE@80\nshape asaB mirror=asaC@y30\nellipse olhoD mirror=olhoE\ntext t 1,2 "a,b" size=8', 10, 5, { w: 200, h: 100 });
  // (3) a linha de comando
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), dir = path.join(OUT, '_mover');
  fs.mkdirSync(dir, { recursive: true });
  const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  const run = (args) => { const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT }); lines.push('', `${args.join(' ')}: saída ${r.status}`, ...say(r)); return r; };
  run(['exemplos/guarda3d.weasel', '--move', '0,40', '-o', rel(path.join(dir, 'guarda.weasel'))]);
  run(['exemplos/noite.weasel', '--move', '10,10', '-o', rel(path.join(dir, 'noite.weasel'))]);
  run(['test/casos/estilo_pixel.weasel', '--move', '3,0', '-o', rel(path.join(dir, 'pixel.weasel'))]);
  run(['test/casos/estilo_pixel.weasel', '--move', '8,-4', '-o', rel(path.join(dir, 'pixel8.weasel'))]);
  for (const args of [['exemplos/guarda3d.weasel', '--move', '40'], ['exemplos/guarda3d.weasel', '--move', '0,40', '-o', 'x.png'], ['exemplos/filme.weasel', '--move', '1,1'], ['test/casos/3d_tiles.weasel', '--move', '1,1'], ['exemplos/guarda3d.weasel', '--move', '1,1', '--simplify', '1'], ['exemplos/guarda3d.weasel', '--move', '1,1', '-o', 'exemplos/guarda3d.weasel']]) run(args);
  await check('_mover', 'mover.txt', 'text', lines.join('\n') + '\n');
}

// o Simplificar (js/simplify.js; o menu Objeto › Caminho › Simplificar, o Lápis, o Pincel e o --simplify): a conta
// de cada trecho é a mesma do geom.smoothSegs; formas com muitos pontos ficam com poucos e dentro da tolerância
// (medida aqui, nos dois sentidos); os cantos ganham !; os pontos que ficam não mudam (com o @osso); à mão livre; e as
// linhas que a troca de forma usa
async function simplifyCase() {
  console.log(paint('1', '_simplificar'));
  const G = W.geom, Sm = W.simplify, L = W.lang;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let bad = 0;
  for (let t = 0; t < 200; t++) {
    const n = 2 + Math.floor(rnd() * 7), closed = rnd() < 0.5, smooth = rnd() < 0.2 ? 0 : 0.5 + rnd();
    const P = Array.from({ length: n }, () => {
      const o = { x: rnd() * 200, y: rnd() * 200, corner: rnd() < 0.2 };
      if (rnd() < 0.25) { o.tan = [rnd() * 40 - 20, rnd() * 40 - 20]; o.corner = false; if (rnd() < 0.5) o.tin = [rnd() * 40 - 20, rnd() * 40 - 20]; }
      return o;
    });
    G.smoothSegs(P, closed, smooth).forEach((s, j) => { if (Sm.span(P, closed, 0.36 * smooth, j).some((v, i) => Math.abs(v - s[i]) > 1e-9)) bad++; });
  }
  record(!bad, '_simplificar/trecho', `${bad} trecho(s) diferentes do geom.smoothSegs`);
  // a curva de uma linha, em pontos densos, e o maior afastamento entre duas
  const dense = (text) => {
    const sp = L.splitLine(text), pts = sp.points.map(L.parsePoint), cmd = sp.words[0].text, sw = sp.words.find((w) => w.text.startsWith('smooth=')), smooth = sw ? Number(sw.text.slice(7)) : 1;
    const segs = cmd === 'line' || smooth <= 0 ? G.polySegs(pts, cmd === 'shape') : G.smoothSegs(pts, cmd === 'shape', smooth), out = [];
    for (const s of segs) for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; out.push([u * u * u * s[0] + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t * t * t * s[6], u * u * u * s[1] + 3 * u * u * t * s[3] + 3 * u * t * t * s[5] + t * t * t * s[7]]); }
    return out;
  };
  const d2 = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]); };
  const far = (A, B) => { let m = 0; for (const p of A) { let d = Infinity; for (let i = 0; i + 1 < B.length; i++) d = Math.min(d, d2(p, B[i], B[i + 1])); m = Math.max(m, d); } return m; };
  const f1 = (v) => Math.round(v * 10) / 10;
  const circ = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `${f1(cx + r * Math.cos(a))},${f1(cy + r * Math.sin(a))}`; }).join(' ');
  const star = [];
  for (let i = 0; i < 10; i++) {
    const a0 = (i / 10) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / 10) * Math.PI * 2 - Math.PI / 2, r0 = i % 2 ? 50 : 120, r1 = i % 2 ? 120 : 50;
    const p0 = [200 + r0 * Math.cos(a0), 200 + r0 * Math.sin(a0)], p1 = [200 + r1 * Math.cos(a1), 200 + r1 * Math.sin(a1)];
    for (let j = 0; j < 30; j++) star.push(`${f1(p0[0] + ((p1[0] - p0[0]) * j) / 30)},${f1(p0[1] + ((p1[1] - p0[1]) * j) / 30)}`);
  }
  const bean = Array.from({ length: 600 }, (_, i) => { const a = (i / 600) * Math.PI * 2, r = 150 + 40 * Math.sin(2 * a) + 15 * Math.cos(5 * a); return `${f1(200 + r * Math.cos(a))},${f1(200 + r * Math.sin(a) * 0.7)}`; }).join(' ');
  const wave = Array.from({ length: 150 }, (_, i) => `${f1(20 + i * 2.4)},${f1(230 + 20 * Math.sin(i / 12))}`).join(' ');
  const zig = Array.from({ length: 60 }, (_, i) => `${i * 5},${f1(100 + (i % 10 < 5 ? i % 10 : 10 - (i % 10)) * 10)}`).join(' ');
  const LINES = [
    ['círculo de 120', 'shape c c=red : ' + circ(200, 200, 80, 120), 1.5],
    ['círculo de 120, tolerância 0.3', 'shape c c=red : ' + circ(200, 200, 80, 120), 0.3],
    ['estrela de 300 (pontas lisas)', 'shape s c=red : ' + star.join(' '), 1.5],
    ['feijão de 600', 'shape f c=red : ' + bean, 1.5],
    ['onda (stroke)', 'stroke o w=4 : ' + wave, 1],
    ['onda com smooth=0.5', 'stroke o w=4 smooth=0.5 : ' + wave, 1],
    ['zigue-zague (line)', 'line z w=2 : ' + zig, 0.5],
    ['quadrado de cantos com pontos no meio (smooth=0)', 'shape q c=red smooth=0 : 0,0 50,0 100,0 100,50 100,100 50,100 0,100 0,50', 0.5],
    ['preso a ossos', 'stroke r w=4 : 220,180 230,165 240,150 250,140~0,-30~30,0@b 260,150@b 270,160@b 280,165@b 290,170@b # rabo', 1.5],
    ['com alças', 'shape a c=red : 0,0~20,0 50,-5 100,0~20,0 100,100 50,105 0,100', 2],
    ['poucos pontos', 'shape t c=red : 0,0 10,0 10,10', 1],
    ['contas', 'shape t c=red : 0,0 {a},0 10,10 5,5', 1],
    ['membro', 'stroke perna limb=8,6 hip=0,0 foot=10,40', 1],
    ['retângulo', 'rect r 0,0 10,10', 1],
  ];
  const lines = [];
  for (const [what, text, tol] of LINES) {
    const r = Sm.line(text, tol);
    if (r.why) { lines.push(`${what}: ${r.why}${r.minor ? ' (minor)' : ''}`); continue; }
    const e = Math.max(far(dense(text), dense(r.text)), far(dense(r.text), dense(text)));
    record(e <= tol * 1.02, `_simplificar/${what}`, `afastou ${e.toFixed(3)} com tolerância ${tol}`);
    lines.push(`${what}: ${r.before} → ${r.after} pontos (tolerância ${tol}; cantos novos: ${r.corners.length})`, `  ${r.text}`);
  }
  // à mão livre: uma espiral e um quadrado tremidos
  const spiral = [], sq = [];
  for (let i = 0; i < 600; i++) { const a = i / 40, r = 10 + i * 0.2; spiral.push([Math.round(200 + r * Math.cos(a) + (rnd() - 0.5)), Math.round(200 + r * Math.sin(a) + (rnd() - 0.5))]); }
  for (const [a, b] of [[[50, 50], [250, 50]], [[250, 50], [250, 250]], [[250, 250], [50, 250]], [[50, 250], [50, 52]]]) for (let i = 0; i < 80; i++) sq.push([Math.round(a[0] + ((b[0] - a[0]) * i) / 80 + (rnd() - 0.5)), Math.round(a[1] + ((b[1] - a[1]) * i) / 80 + (rnd() - 0.5))]);
  const fmt = (pts) => pts.map((p) => `${f1(p.x)},${f1(p.y)}${p.corner ? '!' : ''}`).join(' ');
  lines.push('', `espiral à mão (600 pontos do mouse, tolerância 2): ${fmt(Sm.freehand(spiral, false, 2))}`);
  lines.push(`quadrado à mão (fechado, tolerância 2): ${fmt(Sm.freehand(sq, true, 2))}`);
  lines.push('', `usos de gota: ${Sm.uses('shape gota c=#123\nkey 0 b=0 gota.shape=gota2\n# gota.shape=x\nmouth boca A=gota B=gota22\nat 1s x.y.shape=gota\nshape gotas c=#1 : 0,0', 'gota').map((i) => i + 1).join(', ')}`);
  await check('_simplificar', 'simplificar.txt', 'text', lines.join('\n') + '\n');
}

// as operações entre formas (js/pathops.js: o Pathfinder, o Pincel de bolha e a Borracha do editor): os cantos das
// retas saem exatos, a área bate com a conta e os pontos que a borracha não tocou continuam os mesmos
async function pathsCase() {
  console.log(paint('1', '_caminhos'));
  const G = W.geom, P = W.pathops;
  const f2 = (v) => String(Number(v.toFixed(2)));
  const show = (pts) => pts.map((p) => `${f2(p.x)},${f2(p.y)}${p.corner ? '!' : ''}${p.frozen ? `~${p.tin.map(f2)}~${p.tan.map(f2)}` : ''}${p.tag ? '#' + p.tag.i : ''}`).join(' ');
  const rectRing = (x, y, w, h) => P.ring(G.rectSegs(x, y, w, h, 0, 0), 1, null, true);
  const circRing = (cx, cy, r) => P.ring(G.ellipseSegs(cx, cy, r, r, 0), 1, null, true);
  // a área da curva que sai (a curva lisa do Weasel pelos pontos), menos os furos
  const areaOf = (pts) => { const segs = G.smoothSegs(pts, true, 1), f = G.flatten(segs, 0.2); let a = 0; for (let i = 0; i + 3 < f.length; i += 2) a += f[i] * f[i + 3] - f[i + 2] * f[i + 1]; return Math.abs(a / 2); };
  const total = (r) => r.pieces.reduce((s, pc) => s + areaOf(pc.outer) - pc.holes.reduce((t, h) => t + areaOf(h), 0), 0);
  const O = { cell: 0.4, tol: 0.5 };
  const U = (b) => b.some((x) => x), MINUS = (b) => b[0] && !b.slice(1).some((x) => x), INTER = (b) => b.every((x) => x), XOR = (b) => b.filter((x) => x).length % 2 === 1;
  const pi = Math.PI, lines = [];
  // a área de dois círculos de raio r a d de distância (a lente do meio)
  const lens = (r, d) => 2 * r * r * Math.acos(d / (2 * r)) - (d / 2) * Math.sqrt(4 * r * r - d * d);
  const CASES = [
    ['retângulo menos retângulo', [{ rings: [rectRing(0, 0, 100, 60)] }, { rings: [rectRing(70, 30, 60, 60)] }], null, MINUS, 6000 - 900],
    ['retângulo mais retângulo', [{ rings: [rectRing(0, 0, 100, 60)] }, { rings: [rectRing(70, 30, 60, 60)] }], null, U, 6000 + 3600 - 900],
    ['excluir (dois retângulos)', [{ rings: [rectRing(0, 0, 100, 60)] }, { rings: [rectRing(50, 30, 100, 60)] }], null, XOR, 12000 - 2 * 1500],
    ['retângulo e círculo: interseção', [{ rings: [rectRing(0, 0, 100, 60)] }, { rings: [circRing(100, 60, 30)] }], null, INTER, (pi * 900) / 4],
    ['furo no meio', [{ rings: [rectRing(0, 0, 100, 60)] }, { rings: [circRing(50, 30, 15)] }], null, MINUS, 6000 - pi * 225],
    ['dois círculos unidos', [{ rings: [circRing(0, 0, 30)] }, { rings: [circRing(40, 0, 30)] }], null, U, 2 * pi * 900 - lens(30, 40)],
    ['furo que já existia, com borracha longe dele', [{ rings: [rectRing(0, 0, 100, 60)], holes: [circRing(30, 30, 10)] }], { path: [[100, 30]], r: 10 }, MINUS, 6000 - pi * 100 - (pi * 100) / 2],
  ];
  for (const [what, items, brush, keep, want] of CASES) {
    const r = P.combine(items, brush, keep, O), a = total(r);
    record(Math.abs(a - want) <= want * 0.01, `_caminhos/${what}`, `área ${a.toFixed(1)}, a conta dá ${want.toFixed(1)}`);
    lines.push(`${what}: ${r.pieces.length} pedaço(s), área ${a.toFixed(0)} (a conta: ${want.toFixed(0)})`);
    for (const pc of r.pieces) { lines.push(`  ${show(pc.outer)}`); pc.holes.forEach((h, j) => lines.push(`  furo${pc.holeSrc[j] ? ' (é um anel de antes, inteiro)' : ''}: ${show(h)}`)); }
  }
  // um shape de 6 pontos: a borracha numa ponta e o pincel; os pontos longe ficam como estavam
  const pts = [[0, 0], [60, -10], [120, 0], [130, 50], [60, 70], [-10, 50]].map(([x, y], i) => ({ x, y, corner: i === 0 }));
  const shapeItem = () => ({ rings: [P.ring(G.smoothSegs(pts, true, 1), 1, pts.map((p, i) => ({ i, corner: p.corner })), true)] });
  for (const [what, brush, keep, stay] of [
    ['shape com borracha na ponta', { path: [[125, 20], [140, 40]], r: 12 }, (b) => b[0] && !b[1], [0, 1, 2, 3, 4, 5]],
    ['shape com pincel de bolha', { path: [[125, 20], [160, 40]], r: 10 }, (b) => b[0] || b[1], [0, 1, 2, 3, 4, 5]],
    ['shape cortado em dois', { path: [[60, -30], [60, 90]], r: 8 }, (b) => b[0] && !b[1], [0, 2, 3, 5]],
    ['sem tocar', { path: [[300, 300]], r: 5 }, (b) => b[0], [0, 1, 2, 3, 4, 5]],
  ]) {
    const r = P.combine([shapeItem()], brush, keep, O);
    const got = new Set(r.pieces.flatMap((pc) => pc.outer.filter((p) => p.tag && !p.frozen).map((p) => p.tag.i)));
    const froz = new Set(r.pieces.flatMap((pc) => pc.outer.filter((p) => p.tag && p.frozen).map((p) => p.tag.i)));
    const lost = stay.filter((i) => !got.has(i) && !froz.has(i));
    record(!lost.length, `_caminhos/${what}`, `os pontos ${lost.join(', ')} sumiram`);
    lines.push(`${what}: ${r.pieces.length} pedaço(s)`);
    for (const pc of r.pieces) lines.push(`  ${show(pc.outer)}`);
  }
  // ---- a etapa 5b: os caminhos exatos (a curva que fica é a mesma de antes) ----
  // como o código escreve cada ponto (pathops.settle): = o texto de antes, ! canto, ~ as alças
  const showN = (N, md) => N.map((p, i) => `${f2(p.x)},${f2(p.y)}${md[i].keep ? '=' : md[i].corner ? '!' : md[i].auto ? '' : `~${md[i].tin.map(f2)}~${md[i].tan.map(f2)}`}${p.tag ? '#' + p.tag.i : ''}`).join(' ');
  // a curva que o código dá com esses pontos (o que o desenho faz com eles)
  const rebuild = (N, md, closed) => G.smoothSegs(N.map((p, i) => {
    const m = md[i], t = p.tag;
    if (m.keep) return { x: p.x, y: p.y, corner: !!(t && t.corner), tan: t && t.tan, tin: t && t.tin };
    if (m.corner) return { x: p.x, y: p.y, corner: true };
    if (m.auto) return { x: p.x, y: p.y };
    return { x: p.x, y: p.y, tan: m.tan, tin: m.tin };
  }), closed, 1);
  // o quanto a curva a sai de fora da curva b (amostras de a, o ponto de b mais perto)
  const off = (a, b) => { let w = 0; for (const s of a) for (let j = 0; j <= 20; j++) { const t = j / 20, u = 1 - t; w = Math.max(w, P.nearestOn(b, u * u * u * s[0] + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t * t * t * s[6], u * u * u * s[1] + 3 * u * u * t * s[3] + 3 * u * t * t * s[5] + t * t * t * s[7]).d); } return w; };
  const sp = [[0, 0], [50, 30], [100, 0], [150, 30]].map(([x, y]) => ({ x, y }));
  const ss = G.smoothSegs(sp, false, 1), stags = sp.map((p, i) => ({ i }));
  // a Tesoura num stroke: os dois pedaços juntos são o traço de antes
  {
    const q = P.normPos(ss, false, P.nearestOn(ss, 75, 10)), n = ss.length;
    const Ns = [P.subPath(ss, false, stags, { i: 0, t: 0 }, q), P.subPath(ss, false, stags, q, { i: n - 1, t: 1 })];
    const md = Ns.map((N) => P.settle(N, false, 1)), back = Ns.flatMap((N, k) => rebuild(N, md[k], false));
    const e = Math.max(off(back, ss), off(ss, back));
    record(e < 1e-6, '_caminhos/tesoura num stroke', `a curva mudou ${e.toFixed(4)}`);
    lines.push('tesoura num stroke:');
    Ns.forEach((N, k) => lines.push(`  ${showN(N, md[k])}`));
    // e o Juntar dos dois pedaços (as pontas no mesmo lugar viram um ponto)
    const [A0, B0] = Ns, J = A0.slice(0, -1).concat([Object.assign({}, A0[A0.length - 1], { tan: B0[0].tan })], B0.slice(1)), mj = P.settle(J, false, 1);
    const ej = Math.max(off(rebuild(J, mj, false), ss), off(ss, rebuild(J, mj, false)));
    record(ej < 1e-6, '_caminhos/juntar de volta', `a curva mudou ${ej.toFixed(4)}`);
    lines.push(`juntar de volta: ${showN(J, mj)}`);
  }
  // a Borracha num stroke: o corte no lugar exato, e o resto da curva igual
  {
    const runs = P.outside(ss, P.near([[50, 0], [50, 60]], 10), 0.5);
    const Ns = runs.map((r) => P.subPath(ss, false, stags, P.normPos(ss, false, r.a), P.normPos(ss, false, r.b)));
    const md = Ns.map((N) => P.settle(N, false, 1)), back = Ns.flatMap((N, k) => rebuild(N, md[k], false));
    const ends = Ns.length === 2 ? [Ns[0][Ns[0].length - 1].x, Ns[1][0].x] : [];
    record(Ns.length === 2 && Math.abs(ends[0] - 40) < 0.6 && Math.abs(ends[1] - 60) < 0.6 && off(back, ss) < 1e-6, '_caminhos/stroke cortado', `${Ns.length} pedaços, pontas em ${ends.map(f2).join(' e ')}`);
    lines.push(`stroke cortado: ${Ns.length} pedaços`);
    Ns.forEach((N, k) => lines.push(`  ${showN(N, md[k])}`));
  }
  // a Tesoura numa forma: dois cliques na borda de um retângulo; a reta entre eles divide a área ao meio
  {
    const rs = G.rectSegs(0, 0, 100, 60, 0, 0), rt = [0, 1, 2, 3].map((i) => ({ i, corner: true }));
    const a = P.normPos(rs, true, P.nearestOn(rs, 30, -1)), b = P.normPos(rs, true, P.nearestOn(rs, 70, 61));
    const Ns = [[a, b], [b, a]].map(([x, y]) => { const N = P.subPath(rs, true, rt, x, y), f = N[0], l = N[N.length - 1], v = [(f.x - l.x) / 3, (f.y - l.y) / 3]; f.tin = v; l.tan = v.slice(); return P.growNodes(N, true, 3); });
    const ar = Ns.map((N) => Math.abs(P.nodesArea(N)));
    record(Math.abs(ar[0] - 3000) < 1 && Math.abs(ar[1] - 3000) < 1, '_caminhos/tesoura numa forma', `áreas ${ar.map((x) => x.toFixed(1)).join(' e ')}`);
    lines.push('tesoura num retângulo:');
    Ns.forEach((N) => lines.push(`  ${showN(N, P.settle(N, true, 1))}`));
  }
  // a Faca atravessando um círculo e um retângulo: dois pedaços cada, e os dois lados do corte com os mesmos pontos
  {
    const raw = [];
    for (let x = 20; x <= 205; x += 5) raw.push([x, 95 + 10 * Math.sin(x / 30)]);
    const kp = W.simplify.freehand(raw, false, 2);
    const sq = [[40, 40], [160, 40], [160, 140], [40, 140]].map(([x, y]) => ({ x, y, corner: true }));
    for (const [what, it, want] of [
      ['faca num retângulo', { rings: [P.ring(G.smoothSegs(sq, true, 1), 1, sq.map((p, i) => ({ i, corner: true })), true)] }, 12000],
      ['faca num círculo', { rings: [circRing(140, 110, 50)] }, pi * 2500],
    ]) {
      const pcs = P.knife([it], kp, { cell: 0.4, tol: 0.5, smooth: 1 })[0] || [];
      const cut = pcs.map((pc) => new Set(pc.outer.filter((p) => p.corner && !p.tag).map((p) => `${f2(p.x)},${f2(p.y)}`)));
      const shared = cut.length === 2 ? [...cut[0]].filter((k) => cut[1].has(k)).length : 0;
      const a = pcs.reduce((s, pc) => s + areaOf(pc.outer), 0);
      record(pcs.length === 2 && shared >= 2 && Math.abs(a - want) <= want * 0.01, `_caminhos/${what}`, `${pcs.length} pedaços, ${shared} cantos em comum, área ${a.toFixed(0)} (a conta: ${want.toFixed(0)})`);
      lines.push(`${what}: ${pcs.length} pedaços, área ${a.toFixed(0)}`);
      for (const pc of pcs) lines.push(`  ${show(pc.outer)}`);
    }
  }
  // o Construtor de formas: dois círculos, três regiões; juntar a lente com a da esquerda e apagar a lente
  {
    const R = P.regions([{ rings: [circRing(0, 0, 30)] }, { rings: [circRing(40, 0, 30)] }], { cell: 0.4 });
    const big = R.regs.filter((r) => r.n >= 4).map((r) => r.sig).sort().join(',');
    const lensId = P.regionAt(R, 20, 0), leftId = P.regionAt(R, -10, 0);
    const lz = lens(30, 40), all = 2 * pi * 900 - lz;
    const m = P.regionsApply(R, [lensId, leftId], true, { tol: 0.5, smooth: 1 });
    const am = m.merged.reduce((s, pc) => s + areaOf(pc.outer), 0), ar = m.items[1] ? m.items[1].reduce((s, pc) => s + areaOf(pc.outer), 0) : 0;
    const e = P.regionsApply(R, [lensId], false, { tol: 0.5, smooth: 1 });
    const ae = e.items.map((x) => (x ? x.reduce((s, pc) => s + areaOf(pc.outer), 0) : 0));
    const ok = big === '1,2,3' && Math.abs(am - pi * 900) < pi * 9 && m.items[0] && !m.items[0].length && Math.abs(ar - (pi * 900 - lz)) < pi * 9 && ae.every((x) => Math.abs(x - (pi * 900 - lz)) < pi * 9);
    record(ok, '_caminhos/construtor de formas', `regiões ${big}, juntou ${am.toFixed(0)}, sobrou ${ar.toFixed(0)}, apagando a lente ${ae.map((x) => x.toFixed(0)).join(' e ')} (a conta: ${(pi * 900).toFixed(0)}, ${(pi * 900 - lz).toFixed(0)}; tudo ${all.toFixed(0)})`);
    lines.push(`construtor de formas: regiões ${big}; juntar a lente e a esquerda: ${m.merged.length} forma, área ${am.toFixed(0)}; a da direita fica com ${ar.toFixed(0)}; apagar a lente: ${ae.map((x) => x.toFixed(0)).join(' e ')}`);
  }
  await check('_caminhos', 'caminhos.txt', 'text', lines.join('\n') + '\n');
}

// a janela de exportar (folha, Godot e GIF): o mesmo trabalho que o worker do navegador faz (exportJob, js/worker.js),
// com os nomes dos arquivos e o resumo; a folha sai igual à da função de sempre
async function jobCase() {
  console.log(paint('1', '_janela'));
  const src = fs.readFileSync(path.join(CASES, 'contas.weasel'), 'utf8');
  const parse = (v) => W.lang.parse(src, { file: 'contas.weasel', resolve: () => null, variant: v || null });
  const base = { scale: 1, transparent: true, trim: true, margin: 8, layout: 'rows', cols: 0, padding: 2, baseName: 'contas', speed: 1, dither: false };
  const ticks = {};
  const progress = (p, i, n) => { ticks[p] = (ticks[p] || 0) + 1; if (i > n || i < 1) ticks.fora = (ticks.fora || 0) + 1; };
  const lines = [];
  const jobs = [['sheet', { anim: 'pisca' }], ['godot', { anim: 'pisca', normal: true, scene: true, mirror: true }], ['godot', { anim: 'pisca', normal: false, scene: false }], ['gif', { anim: 'pisca' }], ['gif', { anim: X.BUILD }]];
  for (const [kind, extra] of jobs) {
    const r = await X.exportJob(kind, Object.assign({}, base, extra, { format: kind, progress }), parse, [''], false);
    lines.push(`${kind} ${JSON.stringify(extra)}: ${r.name} · ${r.info}${r.png ? ` · só o PNG: ${r.png.name}` : ''}`, `  ${r.names.join(' ')}`);
  }
  lines.push(`avisos de progresso: ${Object.entries(ticks).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  await check('_janela', 'janela.txt', 'text', lines.join('\n') + '\n');
  const r = await X.exportJob('sheet', Object.assign({}, base, { anim: 'pisca', format: 'sheet' }), parse, [''], false);
  const direct = X.sheetCanvas(parse(''), ['pisca'], Object.assign({}, base, { imageName: 'contas_pisca.png' }));
  record(Buffer.from(await r.png.blob.arrayBuffer()).equals(direct.canvas.toBuffer('image/png')), '_janela/folha', 'a folha da janela não é a da função de sempre');
}

// as animações em GIF, WebP e vídeo: a sequência (idle walk*3), os tempos de cada quadro, o ritmo do vídeo,
// o WebP animado (e a figurinha), o MP4 montado em volta de quadros de mentira e o .webp da linha de comando
async function animCase() {
  console.log(paint('1', '_animado'));
  const model = load(path.join(EX, 'furao.weasel'));
  const lines = [];
  const seq = 'idle_down walk_down*2';
  lines.push('sequência: ' + JSON.stringify(X.parseSeq(model, 'idle_down  walk_down * 2, attack_down')));
  for (const bad of ['', 'nada', 'walk_down*0', 'walk_down*x']) {
    try { X.parseSeq(model, bad); lines.push(` "${bad}": sem erro`); } catch (e) { lines.push(` "${bad}": ${e.message}`); }
  }
  lines.push('é sequência: ' + ['walk_down', 'idle_down walk_down', 'walk_down*2', 'a,b', ''].map((s) => `"${s}" ${X.isSeq(s)}`).join(', '));
  const o = { scale: 0.5, transparent: true, trim: true, margin: 8, quality: 0.92, seq };
  const list = X.frameList(model, X.SEQ, o);
  lines.push(`quadros da sequência: ${list.frames.length} (${list.frames.map((x) => x.name + ':' + x.f).filter((_, i) => i % 4 === 0).join(' ')}) · nome ${list.tag}`);
  const build = X.frameList(model, X.BUILD, o);
  lines.push(`pintura: ${build.frames.length} quadros, o último fica ${build.hold} s`);
  for (const [min, src] of [[3, X.SEQ], [0, X.SEQ], [5, 'attack_down'], [3, X.BUILD]]) {
    const v = X.videoFrames(model, src, Object.assign({}, o, { minLength: min, transparent: false }));
    lines.push(`vídeo ${src === X.SEQ ? 'sequência' : src === X.BUILD ? 'pintura' : src} (mínimo ${min} s): ${v.width}×${v.height}, ${v.count} quadros a ${v.fps} fps, ${v.seconds} s, ${v.cycles} volta(s); primeira volta: ${v.index.slice(0, 30).join(',')}${v.index.length > 30 ? '…' : ''}`);
  }
  const wp = await X.webpBytes(model, X.SEQ, o);
  const p = W.webp.parse(wp.bytes);
  lines.push(`webp: ${p.width}×${p.height}, flags ${p.flags}, repete ${p.loop}, ${p.frames.length} quadros; ms ${p.frames.map((f) => f.ms).join(',')}; peças ${p.frames[0].parts.join('+')}; flags dos quadros ${[...new Set(p.frames.map((f) => f.flags))].join(',')}`);
  const st = await X.webpBytes(model, 'attack_down', Object.assign({}, o, { sticker: true }));
  const sp = W.webp.parse(st.bytes);
  lines.push(`figurinha: ${sp.width}×${sp.height}, flags ${sp.flags}, ${sp.frames.length} quadros, cabe em 500 KB: ${st.bytes.length <= 500000}, grande: ${st.big}`);
  // sem perdas e sem transparência: o primeiro quadro do WebP animado é o mesmo do WebP de um quadro só (a montagem
  // não mexe na imagem que o codificador fez)
  const exact = await X.webpBytes(model, 'walk_down', Object.assign({}, o, { quality: 1, transparent: false }));
  const first = await pixels(Buffer.from(exact.bytes));
  const want = X.imageCanvas(model, 'walk_down', 0, Object.assign({}, o, { transparent: false, rect: X.contentRect(model, ['walk_down'], o.margin) }));
  const single = await pixels(want.toBuffer('image/webp', 100));
  record(first.width === want.width && Buffer.from(first.data).equals(Buffer.from(single.data)), '_animado/webp', 'o primeiro quadro do WebP animado não é o do WebP de um quadro só');
  // o MP4 em volta de quadros de mentira: 6 quadros, o 3º fora de ordem (como um B-frame)
  const fake = [0, 2, 1, 3, 4, 5].map((k, i) => ({ data: new Uint8Array(10 + i).fill(i + 1), us: Math.round((k * 1e6) / 12), key: i === 0 || i === 4 }));
  const mp4 = new Uint8Array(await W.mp4.mux(fake, { width: 64, height: 48, fps: 12, description: new Uint8Array([1, 100, 0, 31, 255, 225]) }).arrayBuffer());
  const tree = (l) => l.map((b) => b.type + (b.kids ? '(' + tree(b.kids) + ')' : '')).join(' ');
  const flat = [];
  const walk = (l) => l.forEach((b) => { flat.push(b); if (b.kids) walk(b.kids); });
  walk(W.mp4.boxes(mp4));
  const dv = new DataView(mp4.buffer);
  const get = (t) => flat.find((b) => b.type === t);
  // um número de 32 bits de uma caixa: 0 = versão e flags, 1 = quantos, 2… = a tabela
  const u32 = (t, k) => dv.getUint32(get(t).at + 8 + 4 * k);
  lines.push(`mp4: ${tree(W.mp4.boxes(mp4))}`);
  lines.push(`  stts ${u32('stts', 2)}×${u32('stts', 3)} · stss ${u32('stss', 2)},${u32('stss', 3)} · ctts ${Array.from({ length: 6 }, (_, k) => u32('ctts', 3 + 2 * k)).join(',')} · elst começa em ${u32('elst', 3)} · tamanhos ${Array.from({ length: 6 }, (_, k) => u32('stsz', 3 + k)).join(',')} · os quadros começam no mdat: ${u32('stco', 2) === get('mdat').at + 8}`);
  // o .webp da linha de comando (não precisa do ffmpeg) e os avisos de uso
  const dir = path.join(OUT, '_animado');
  fs.mkdirSync(dir, { recursive: true });
  const cli = (...a) => {
    const r = spawnSync(process.execPath, [CLI, path.join(EX, 'furao.weasel'), '--quiet', ...a], { encoding: 'utf8', env: Object.assign({}, process.env, { NO_COLOR: '1' }) });
    return (r.stderr || '').split('\n')[0].trim() || `ok (${r.status})`;
  };
  lines.push(`cli webp: ${cli('-a', seq, '-s', '0.25', '-o', path.join(dir, 'seq.webp'))}`);
  const cw = W.webp.parse(new Uint8Array(fs.readFileSync(path.join(dir, 'seq.webp'))));
  lines.push(`  ${cw.width}×${cw.height}, ${cw.frames.length} quadros`);
  lines.push(`cli png com sequência: ${cli('-a', seq, '-o', path.join(dir, 'x.png'))}`);
  lines.push(`cli figurinha em gif: ${cli('-a', 'walk_down', '--sticker', '-o', path.join(dir, 'x.gif'))}`);
  lines.push(`cli --min-length em webp: ${cli('-a', 'walk_down', '--min-length', '2s', '-o', path.join(dir, 'x.webp'))}`);
  // o -o precisa de uma extensão conhecida, que combine com o -f; senão, erro e nada salvo (antes: um PNG chamado
  // x.bmp, um GIF chamado x.png)
  for (const [what, ...a] of [['-o x.bmp', '-o', 'x.bmp'], ['-o sem extensão', '-o', 'x'], ['-o x.weasel', '-o', 'x.weasel'], ['-f build -o x.png', '-f', 'build', '-o', 'x.png'], ['-f gif -o x.png', '-f', 'gif', '-o', 'x.png'], ['-f godot -o x.json', '-f', 'godot', '-o', 'x.json']]) {
    const out = path.join(dir, a[a.length - 1]);
    a[a.length - 1] = out;
    if (fs.existsSync(out)) fs.unlinkSync(out);
    lines.push(`cli ${what}: ${cli(...a)}${fs.existsSync(out) ? ' (salvou!)' : ''}`);
  }
  // dash=: só zeros desliga o tracejado (sem aviso); um negativo avisa e a linha sai cheia (antes, a exportação
  // parava com "Make line dash path effect failed")
  lines.push(`dash: ${['0', '0,0', '-3', '4,0'].map((d) => {
    const m = W.lang.parse(`canvas 60 30\nline l w=3 dash=${d} : 5,15 55,15`);
    X.imageCanvas(m, null, 0, {});
    return `${d} → ${m.elements[0].dash ? m.elements[0].dash.join(',') : 'cheia'}${m.errors.length ? ` (${m.errors.map((e) => e.level).join(',')})` : ''}`;
  }).join(' · ')}`);
  await check('_animado', 'animado.txt', 'text', lines.join('\n') + '\n');
}

// blend= no at do filme: a troca de animação misturada (test/casos/mistura.weasel). Confere os avisos, que fora
// da mistura tudo fica igual ao corte seco, o giro pelo lado mais curto, a cor, a opacidade que só uma animação
// muda e a troca de forma (morph) indo aos poucos.
async function blendCase() {
  console.log(paint('1', '_mistura'));
  const file = path.join(CASES, 'mistura.weasel'), src = fs.readFileSync(file, 'utf8');
  const parse = (s) => W.lang.parse(s, { file: 'mistura.weasel', resolve: resolver(CASES) });
  const lines = [];
  const warns = (s) => parse(s).errors.filter((e) => /blend/.test(e.msg)).map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`);
  for (const [what, from, to] of [
    ['sem anim= na linha', 'at 1.8s b.anim=parado blend=0.8s', 'at 1.8s b.pos=180,190 blend=0.8s'],
    ['com +', 'blend=1s ease=linear', 'blend=+1s ease=linear'],
    ['zero', 'blend=1s ease=linear', 'blend=0s ease=linear'],
  ]) lines.push(`${what}: ${warns(src.replace(from, to)).join(' | ') || 'nenhum aviso'}`);
  lines.push(`o arquivo: ${warns(src).join(' | ') || 'nenhum aviso'}`);
  const m = parse(src), cut = parse(src.replace(/ blend=[\d.]+s/g, ''));
  const s = m.film.shots[0], sc = cut.film.shots[0];
  const state = (sh, n, t) => W.film.actorState(sh, sh.actorMap.get(n), t);
  const sig = (st) => [...st.pose.bones.values()].map((mm) => mm.map((x) => x.toFixed(3)).join(',')).join('|');
  // fora das janelas de mistura, a pose é a mesma do corte seco
  const outside = Object.entries({ a: [0, 0.4, 1.6, 2.5], b: [0.4, 1.0, 1.7, 2.9], c: [0.4, 0.9, 2.1, 2.9] }).flatMap(([n, ts]) => ts.map((t) => sig(state(s, n, t)) === sig(state(sc, n, t))));
  lines.push(`fora da mistura igual ao corte seco: ${outside.every(Boolean)} (${outside.length} poses)`);
  const r1 = (v) => Math.round(v * 10) / 10;
  for (const t of [0.5, 0.75, 1.0, 1.25, 1.5]) {
    const st = state(s, 'a', t), pr = st.pose.props, el = (n) => m.film.shots[0].actorMap.get('a').model.named.get(n)[0];
    const boca = pr.get(el('boca').id) || {}, tronco = pr.get(el('tronco').id) || {}, chapeu = pr.get(el('chapeu').id) || {};
    const sh = boca.shape ? `${boca.shape.from.name}→${boca.shape.to.name} ${r1(boca.shape.t)}` : 'parada';
    lines.push(`a ${t}s: ${st.anim}#${st.animFrame} braço ${st.pose.vals ? r1(st.pose.vals.get('braco')[2]) : '-'}° tronco ${tronco.c || 'azul'} chapéu ${chapeu.opacity !== undefined ? r1(chapeu.opacity) : 1} boca ${sh}`);
  }
  for (const t of [1.0, 1.25, 1.5, 1.75, 2.0]) {
    const st = state(s, 'c', t);
    lines.push(`c ${t}s (da pose solta, linear): ${st.anim || 'sem animação'} braço ${st.pose.vals ? r1(st.pose.vals.get('braco')[2]) : '-'}°`);
  }
  for (const t of [1.8, 2.0, 2.2, 2.4, 2.6, 2.8]) {
    const st = state(s, 'b', t);
    lines.push(`b ${t}s (mistura dentro de mistura): ${st.anim}#${st.animFrame} braço ${st.pose.vals ? r1(st.pose.vals.get('braco')[2]) : '-'}°`);
  }
  await check('_mistura', 'mistura.txt', 'text', lines.join('\n') + '\n');
}

// at … phase e tocar(acao, dir, true): a troca na mesma fase da passada (test/casos/fase.weasel). Confere os avisos,
// onde fica o meio do apoio de cada animação (e as fases da cena do Godot), os quadros dos atores em volta das trocas
// (pelos pés, do jeito de sempre, pela fração do ciclo e de volta com blend=) e o ajudante do Godot com as funções novas.
async function phaseCase() {
  console.log(paint('1', '_fase'));
  const src = fs.readFileSync(path.join(CASES, 'fase.weasel'), 'utf8');
  const parse = (s) => W.lang.parse(s, { file: 'fase.weasel', resolve: resolver(CASES) });
  const lines = [];
  const warns = (s) => parse(s).errors.map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`);
  const last = 'at 1s a.anim=anda_right phase blend=0.5s';
  for (const [what, to] of [
    ['sem anim= na linha', 'at 1s a.pos=60,190 phase'],
    ['para uma que toca uma vez', 'at 1s a.anim=pulo phase'],
    ['a de antes toca uma vez', 'at 1s a.anim=pulo\nat 1.5s a.anim=anda_right phase'],
    ['anim=none', 'at 1s a.anim=none phase'],
    ['sem animação antes', 'actor d "fase_boneco.weasel" 300,100\nat 1s d.anim=anda_right phase'],
    ['outra palavra solta', 'at 1s a.anim=anda_right fase'],
    ['ator sem arquivo (só o erro do arquivo)', 'actor d "nao_existe.weasel" 300,100\nat 1s d.anim=anda_right phase blend=0.5s'],
  ]) lines.push(`${what}: ${warns(src.replace(last, to)).join(' | ') || 'nenhum aviso'}`);
  lines.push(`o arquivo: ${warns(src).join(' | ') || 'nenhum aviso'}`);

  const m = parse(src), s = m.film.shots[0], boneco = s.actorMap.get('a').model;
  lines.push(`meio do apoio (quadro): ${boneco.anims.map((a) => `${a.name} ${W.scene.feetPhase(boneco, a)}`).join(', ')}`);
  lines.push(`godot: ${W.godot.phasesProp(boneco, W.godot.playerAnims(boneco, true)).replace(/\n/g, ' ')}`);
  const state = (n, t) => W.film.actorState(s, s.actorMap.get(n), t);
  for (const n of ['a', 'b', 'c']) lines.push(`${n}: ${[0, 0.2, 0.25, 0.3, 0.5, 0.95, 1, 1.25, 1.5, 1.75].map((t) => { const st = state(n, t); return `${t}s ${st.anim}#${st.animFrame}`; }).join(' · ')}`);
  // sem nenhum phase, os quadros são os de sempre (a troca recomeça do quadro 0)
  const plain = parse(src.replace(/ phase/g, '')), sp = plain.film.shots[0];
  const sig = (st) => `${st.anim}#${st.animFrame}`;
  const same = ['b'].every((n) => [0, 0.3, 0.6, 1.2, 1.9].every((t) => sig(W.film.actorState(sp, sp.actorMap.get(n), t)) === sig(state(n, t))));
  lines.push(`b (sem phase) igual com e sem os phase dos outros: ${same}`);
  const gd = W.godot.SCRIPT;
  lines.push(`ajudante: ${['func tocar(acao: String, dir := Vector2.ZERO, mesma_fase := false)', 'func quadros(', 'func fps(', 'func mostrar_quadro(', 'func misturar(acao: String, valor: float, dir := Vector2.ZERO)', '@export var fases'].map((t) => `${t.split('(')[0]} ${gd.includes(t) ? 'sim' : 'não'}`).join(', ')}`);
  await check('_fase', 'fase.txt', 'text', lines.join('\n') + '\n');
}

// trocar() no Godot: a linha transicoes = {…} das cenas (por quadros e com esqueleto, com o lado espelhado) para o
// ajudante achar as peças de transição (test/casos/transicao_pecas.weasel), nenhuma linha sem transições, e o
// ajudante com o trocar() e as funções que ele usa.
async function swapCase() {
  console.log(paint('1', '_trocar'));
  const parse = (name, swap) => {
    let src = fs.readFileSync(path.join(CASES, name), 'utf8');
    if (swap) src = src.replace(swap[0], swap[1]);
    return W.lang.parse(src, { file: name, resolve: resolver(CASES) });
  };
  // a linha transicoes é a última da cena (no nó do AnimationPlayer)
  const block = (text) => { const i = text.indexOf('\ntransicoes = {'); return i < 0 ? 'nenhuma' : text.slice(i).trim(); };
  const lines = [];
  const m = parse('transicao_pecas.weasel');
  const sheet = X.sheetCanvas(m, m.anims.map((a) => a.name), { scale: 0.2, transparent: true, trim: true, margin: 2, layout: 'rows', cols: 0, padding: 2, imageName: 't.png', format: 'sheet' });
  lines.push('por quadros:', block(W.godot.sceneText(m, sheet, { framesPath: 't.tres', scriptPath: 'weasel_anim.gd', mirror: true })));
  const bones = parse('transicao_pecas.weasel', ['godot body=character root=60,110', 'godot body=character root=60,110 rig=bones']);
  lines.push('com esqueleto:', block(W.rig.packageFiles(bones, { base: 't', scale: 0.5, mirror: true }).files.find((x) => x.name.endsWith('.tscn')).text));
  const plain = parse('transicao_pecas.weasel', [/anim (to_idle|after_attack) from=.*\n/g, '']);
  lines.push(`sem transições: ${W.godot.transProp(plain, W.godot.playerAnims(plain, true)) || 'nenhuma linha'}`);
  const gd = W.godot.SCRIPT;
  lines.push(`ajudante: ${['func trocar(acao: String, dir := Vector2.ZERO, mistura := 0.2)', '@export var transicoes', 'func _fim_da_peca(', 'func _por_quadros(', 'func _aplicar_discretas(', 'play_backwards('].map((t) => `${t.split('(')[0]} ${gd.includes(t) ? 'sim' : 'não'}`).join(', ')}`);
  await check('_trocar', 'trocar.txt', 'text', lines.join('\n') + '\n');
}

// --contact: a folha de conferência pela linha de comando. Num desenho (test/casos/passada.weasel), os quadros
// numerados, uma linha por animação, com os eventos, os pés no chão e o escorregão do escorrega_right; num filme
// (exemplos/filme.weasel), uma linha por plano, um quadro a cada segundo (o intervalo automático) com o tempo
// embaixo. O texto guarda o que a linha de comando escreveu (sem o caminho e o tamanho do arquivo) e os erros.
async function contactCase() {
  console.log(paint('1', '_conferencia'));
  fs.mkdirSync(OUT, { recursive: true });
  const env = Object.assign({}, process.env, { NO_COLOR: '1' });
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l) && !/^\s/.test(l) && !/: aviso: /.test(l))
    .map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  const lines = [];
  // com --variant all (1.97.0): todas as variantes numa folha só, uma linha (ou uma faixa, no --compare) por variante
  const vfile = path.join(OUT, '_conferencia_variantes.weasel');
  fs.writeFileSync(vfile, fs.readFileSync(path.join(CASES, 'recorte_forma.weasel'), 'utf8') + 'variant noite roupa=#2a3550 pele=#a08070 show=escudoF\nvariant ferido pele=#e09090\n');
  for (const [name, args] of [['passada.png', [path.join(CASES, 'passada.weasel'), '--contact', '-s', '0.4']], ['filme.png', [path.join(EX, 'filme.weasel'), '--contact', '-s', '0.05']], ['variantes.png', [vfile, '--contact', '--variant', 'all', '-s', '0.6']], ['comparar_variantes.png', [vfile, '--compare', '--variant', 'all', '-s', '1']]]) {
    const out = path.join(OUT, `_conferencia_${name}`);
    const r = spawnSync(process.execPath, [CLI, ...args, '-o', out], { encoding: 'utf8', env });
    lines.push(`${name}:`, ...say(r));
    if (r.status) { record(false, `_conferencia/${name}`, r.stderr.trim()); continue; }
    const img = await loadImage(fs.readFileSync(out));
    const c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_conferencia', name, 'png', c);
  }
  for (const args of [[path.join(EX, 'cavaleiro.weasel'), '--contact=2'], [path.join(EX, 'cavaleiro.weasel'), '--contact', '-f', 'gif'], [path.join(EX, 'filme.weasel'), '--contact=abc'], [path.join(EX, 'filme.weasel'), '--contact', '--shots']]) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env });
    lines.push(`${path.basename(args[0])} ${args.slice(1).join(' ')}: saída ${r.status}`, ...say(r));
  }
  await check('_conferencia', 'conferencia.txt', 'text', lines.join('\n') + '\n');
}

// weasel build: o pacote de teste (test/casos/pacote/: um tema, um botão com variante, um ícone com três export, um
// rosto com expressão e uma peça com erro). Confere o relatório (sem o tempo), os arquivos que saíram, a folha
// (_folha.png) e o pacote inteiro com --art (a versão em pixel art, sem a folha). As peças com erro não param o build,
// e ele sai com 1.
async function packCase() {
  console.log(paint('1', '_pacote'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' });
  const pack = path.join(CASES, 'pacote'), lines = [];
  const list = (dir) => {
    const out = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out.push(path.relative(dir, p).split(path.sep).join('/')); } };
    if (fs.existsSync(dir)) walk(dir);
    return out.sort();
  };
  for (const [name, extra] of [['pacote', []], ['pacote_pixel', ['--art', 'pixel size=2', '--no-sheet']]]) {
    const out = path.join(OUT, '_' + name);
    fs.rmSync(out, { recursive: true, force: true });
    const r = spawnSync(process.execPath, [CLI, 'build', pack, '-o', out, ...extra], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`weasel build ${extra.join(' ')}: saída ${r.status}`);
    lines.push(...(r.stdout + r.stderr).split(/\r?\n/).filter(Boolean).map((l) => l.split(path.sep).join('/').replace(/ · \d+(\.\d+)? s$/, ' · (tempo)')));
    lines.push('arquivos:', ...list(out).map((f) => '  ' + f), '');
    if (name === 'pacote' && fs.existsSync(path.join(out, '_folha.png'))) {
      const img = await loadImage(fs.readFileSync(path.join(out, '_folha.png')));
      const c = createCanvas(img.width, img.height);
      c.getContext('2d').drawImage(img, 0, 0);
      await check('_pacote', 'folha.png', 'png', c);
    }
  }
  await check('_pacote', 'pacote.txt', 'text', lines.join('\n') + '\n');
}

// godot ui= (test/casos/interface/: botões, painéis, uma barra e duas divisórias, com um tema incluído): o build com o
// tema do Godot (_tema.tres), a folha de conferência de um botão (--contact) e as mensagens da linha de comando.
async function uiCase() {
  console.log(paint('1', '_interface'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' });
  const pack = path.join(CASES, 'interface'), out = path.join(OUT, '_interface'), lines = [];
  fs.rmSync(out, { recursive: true, force: true });
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.split(path.sep).join('/').replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, '').replace(/ · \d+(\.\d+)? s$/, ' · (tempo)'));
  const r = spawnSync(process.execPath, [CLI, 'build', pack, '-o', out, '--no-sheet'], { encoding: 'utf8', env, cwd: ROOT });
  lines.push(`weasel build: saída ${r.status}`, ...say(r));
  const list = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else list.push(path.relative(out, p).split(path.sep).join('/')); } };
  if (fs.existsSync(out)) walk(out);
  lines.push('arquivos:', ...list.sort().map((f) => '  ' + f), '');
  if (fs.existsSync(path.join(out, '_tema.tres'))) await check('_interface', 'tema.tres', 'text', fs.readFileSync(path.join(out, '_tema.tres'), 'utf8'));
  const talisma = path.join(pack, 'src', 'botoes', 'talisma.weasel');
  const shot = path.join(OUT, '_interface_conferencia.png');
  const c = spawnSync(process.execPath, [CLI, talisma, '--contact', '-o', shot], { encoding: 'utf8', env });
  lines.push('--contact:', ...say(c));
  if (!c.status) {
    const img = await loadImage(fs.readFileSync(shot));
    const cv = createCanvas(img.width, img.height);
    cv.getContext('2d').drawImage(img, 0, 0);
    await check('_interface', 'conferencia.png', 'png', cv);
  }
  const runs = [
    [talisma, '-f', 'tscn'],
    [talisma, '-f', 'godot', '-o', path.join(OUT, '_x.png')],
    [talisma, '-f', 'godot', '--variant', 'hover', '-o', path.join(OUT, '_x.tres')],
    [talisma, '--contact=2'],
    [talisma, '--info'],
    ['-e', 'canvas 96 48;godot ui=botao slice=1,2,3', '--check'],
    ['-e', 'canvas 96 48;art pixel size=4;variant hover;variant azul;godot ui=panel slice=10,60 pad=-2 fontc=#fff stretch=x body=static default', '--check'],
    ['-e', 'canvas 96 48;godot slice=10 fontc=#fff default', '--check'],
    ['-e', 'canvas 100 20;godot ui=progress slice=8', '--check'],
    ['-e', 'canvas 12 160;godot ui=separator slice=0,24', '--check'],
  ];
  for (const a of runs) {
    const x = spawnSync(process.execPath, [CLI, ...a], { encoding: 'utf8', env });
    lines.push(`${a.map((v) => path.basename(v)).join(' ')}: saída ${x.status}`, ...say(x).filter((l) => !/^\s+\d* \|/.test(l)));
  }
  await check('_interface', 'interface.txt', 'text', lines.join('\n') + '\n');
}

// --vary e --set (test/casos/opcoes.weasel): a folha de opções (pontas × sorteio) e a das variantes, a de tamanhos (--sizes), o --set no
// --info; e as mensagens da etapa 4 do pacote de assets: palette strict, rough=, corner=, join= e o if= do repeat.
async function optionsCase() {
  console.log(paint('1', '_opcoes'));
  fs.mkdirSync(OUT, { recursive: true });
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), file = path.join(CASES, 'opcoes.weasel'), lines = [];
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l) && !/^\s/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  for (const [name, args] of [['opcoes.png', ['--vary', 'pontas=4..6', '--vary', 'seed=0,1']], ['variantes.png', ['--vary', 'variant=all', '-t']], ['tamanhos.png', ['--sizes', '64,16']], ['leitura.png', ['--review', '--variant', 'all']], ['leitura_jogo.png', ['--review', '-s', '0.5']]]) {
    const out = path.join(OUT, `_opcoes_${name}`);
    const r = spawnSync(process.execPath, [CLI, file, ...args, '-o', out], { encoding: 'utf8', env });
    lines.push(`${args.join(' ')}:`, ...say(r));
    if (r.status) { record(false, `_opcoes/${name}`, r.stderr.trim()); continue; }
    const img = await loadImage(fs.readFileSync(out));
    const c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_opcoes', name, 'png', c);
  }
  const runs = [
    [file, '--set', 'pontas=7', '--set', 'nada=1', '--info'],
    [file, '--vary', 'raio=1.5..3', '-o', path.join(OUT, '_x.png')],
    [file, '--vary', 'raio=10,20', '-f', 'gif'],
    [file, '--review', '--sizes', '32'],
    [file, '--review', '-f', 'gif'],
    [file, '--sizes', '32,0'],
    [file, '--sizes', '32', '--vary', 'raio=1,2'],
    ['-e', 'canvas 60 60;palette strict ouro=#c9a75a;layer l glow=#ffffff,6;rect r 0,0 60,60 c=#ff0000 inkc=ouro ink=2;def d cor=#123456;rect q 0,0 5,5 c=cor;end;use d 0,0 cor=wheat;gradient g linear 0,0 0,1 box : #fff #000', '--check'],
    ['-e', 'canvas 60 60;rect a 0,0 60,60 corner=notch;rect b 0,0 60,60 r=6 corner=x;shape s join=pointy ink=2 weight=1 join=miter : 0,0 9,0 9,9;rect c 0,0 9,9 rough=a,b;rect d 0,0 9,9 rough=200;ellipse e 9,9 3 boil=2', '--check'],
    ['-e', 'canvas 60 60;repeat i 0..9 if={i%3==0};ellipse e{i} {i*6},30 2;end;repeat j 0..3 if={nada};ellipse f{j} 1,1 1;end', '--check'],
    ['-e', 'canvas 60 60;repeat i 0..9 if={i%3==0};ellipse e{i} {i*6},30 2;end', '--info'],
  ];
  for (const args of runs) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env });
    lines.push(`${args.map((a) => path.basename(a)).join(' ')}: saída ${r.status}`, ...say(r).filter((l) => !/^(canvas|camadas|formas|componentes|  )/.test(l) || /^formas/.test(l)));
  }
  await check('_opcoes', 'opcoes.txt', 'text', lines.join('\n') + '\n');
}

// -a "parado andar" na folha e no Godot (1.159.0): as animações que saem em cada arquivo, as transições que vão junto só
// com as duas pontas, o nome do arquivo sem -o e as mensagens de erro.
async function pickCase() {
  console.log(paint('1', '_escolha'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), dir = path.join(OUT, '_escolha'), lines = [];
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const trans = path.join(CASES, 'transicao_pecas.weasel'), furao = path.join(EX, 'furao.weasel');
  const names = (f) => [...fs.readFileSync(f, 'utf8').matchAll(/"name": &?"([^"]+)",\n?"speed"|&"([a-z_0-9]+)": SubResource/g)].map((m) => m[1] || m[2]);
  for (const [file, ...a] of [[trans, '-f', 'godot', '-a', 'walk idle'], [trans, '-f', 'godot', '-a', 'idle_right,walk'], [trans, '-f', 'godot', '-a', 'walk'], [trans, '-f', 'godot', '-a', 'walk idle attack_right after_attack_right'],
    [furao, '-f', 'godot', '-a', 'walk'], [furao, '-f', 'godot', '-a', 'walk_down all'], [furao, '-f', 'tscn', '-a', 'attack'], [furao, '-f', 'tscn', '--rig', '-a', 'walk'], [furao, '-f', 'sheet', '-a', 'walk*2'], [furao, '-f', 'sheet', '-a', 'nada idle'], [furao, '-f', 'tscn', '-a', 'nada'], [furao, '-f', 'png', '-a', 'walk_down idle_down']]) {
    for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f));
    const r = spawnSync(process.execPath, [CLI, file, ...a, '-s', '0.1', '--quiet'], { encoding: 'utf8', env, cwd: dir });
    const made = fs.readdirSync(dir).sort();
    lines.push(`${path.basename(file)} ${a.join(' ')}: saída ${r.status}`, ...r.stderr.split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => '  ' + l));
    for (const f of made) lines.push(`  ${f}${/\.(tres|tscn)$/.test(f) ? ': ' + names(path.join(dir, f)).join(', ') : ''}`);
  }
  for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f));
  await check('_escolha', 'escolha.txt', 'text', lines.join('\n') + '\n');
}

// a folha e o Godot em threads (1.169.0): com -j 3 (cli/sheet-worker.js) saem os mesmos arquivos do -j 1, byte a byte
async function threadsCase() {
  console.log(paint('1', '_threads'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), T = path.join(CASES, 'folha_apertada.weasel'), P = path.join(CASES, 'variante_desfeita.weasel'), K = path.join(EX, 'cavaleiro.weasel');
  const runs = [[T, '-o', 'x.tscn'], [P, '-o', 'x.tscn', '--overlay'], [P, '-o', 'x.png', '-f', 'sheet', '--overlay'], [K, '-o', 'x.png', '-f', 'sheet', '--normal', '-s', '0.3', '--bg', '#335577'], [K, '-o', 'x.png', '-f', 'sheet', '-t', '-s', '0.5', '--art', 'pixel size=4 small'], [path.join(EX, 'guarda3d.weasel'), '-o', 'x.tscn', '-s', '0.3', '-a', 'walk']];
  await Promise.all(runs.map(async ([file, ...a], n) => {
    const dirs = await Promise.all([1, 3].map((j) => new Promise((done) => {
      const dir = path.join(OUT, '_threads', `${n}_${j}`);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      const p = spawn(process.execPath, [CLI, file, ...a, '-j', String(j), ...(j > 1 ? ['--profile'] : ['--quiet'])], { env, cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
      let err = '', out = '';
      p.stdout.on('data', (d) => { out += d; });
      p.stderr.on('data', (d) => { err += d; });
      p.on('close', (code) => done({ dir, code, err, out }));
    })));
    const name = `_threads/${path.basename(file)} ${a.slice(2).join(' ')}`, [A, B] = dirs, la = fs.readdirSync(A.dir).sort(), lb = fs.readdirSync(B.dir).sort();
    if (A.code || B.code || !la.length) { record(false, name, A.err || B.err || 'nada foi gravado'); return; }
    if (!/3 threads/.test(B.out)) { record(false, name, 'as threads não pintaram os quadros'); return; }
    const bad = la.join() !== lb.join() ? 'os arquivos não são os mesmos' : la.filter((f) => !fs.readFileSync(path.join(A.dir, f)).equals(fs.readFileSync(path.join(B.dir, f)))).join(', ');
    record(!bad, name, bad && `com -j 3 sai diferente do -j 1: ${bad}`);
  }));
}

// --at (1.87.0): as formas num ponto ou numa caixa, com o arquivo e a linha (test/casos/ponto/: um include com def,
// repeat, inkon=, uma camada guia, uma variante e uma animação com osso), e as mensagens de erro.
async function atCase() {
  console.log(paint('1', '_ponto'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), file = path.join(CASES, 'ponto', 'ponto.weasel'), lines = [];
  const runs = [
    ['--at', '15,15', '--at', '9.6,15', '--at', '90,25', '--at', '80,25'],
    ['--at', '60,40'],
    ['--at', '60,40', '--guides'],
    ['--at', '40,25', '-a', 'anda', '--frame', '3'],
    ['--at', '30,40..75,60'],
    ['--at', '200,10', '--at', '150,90..160,95'],
    ['--at', '90,25', '--variant', 'noite'],
    ['--at', '40,25', '-a', 'anda', '--frame', '9'],
    ['--at', '1,2,3'],
    ['--at', '5,5', '--variant', 'all'],
  ];
  for (const args of runs) {
    const r = spawnSync(process.execPath, [CLI, file, ...args], { encoding: 'utf8', env });
    lines.push(`${args.join(' ')}: saída ${r.status}`, ...(r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)));
  }
  const r = spawnSync(process.execPath, [CLI, '-e', 'film fps=12 dur=1s', '--at', '1,1'], { encoding: 'utf8', env });
  lines.push(`-e film --at 1,1: saída ${r.status}`, ...r.stderr.split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)));
  await check('_ponto', 'ponto.txt', 'text', lines.join('\n') + '\n');
}

// --grid (1.88.0): a régua por cima da imagem (o passo padrão, o do bloco da pixel art, o --trim e o passo que cresce)
// e as mensagens de erro.
// Só um pedaço, só algumas camadas e o tempo de cada uma (1.154.0; docs/planos/pintura-realista.md): o --crop dá os
// mesmos pontos da imagem inteira, com o desfoque, a sombra, o brilho, a vinheta e o grão do que está em volta.
async function cropCase() {
  console.log(paint('1', '_pedaco'));
  fs.mkdirSync(OUT, { recursive: true });
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), file = path.join(OUT, '_pedaco.weasel'), lines = [];
  fs.writeFileSync(file, 'canvas 400 300 bg=#446688\nfinish bloom=0.4 vignette=0.6 grain=0.3\nlayer fundo blur=6 shadow=#000000,10,12,14\nrect r 120,90 90,70 c=#ffcc66\nlayer longe blur=30 blend=multiply\nellipse e 20,20 60 c=#aa3333\nlayer frente\nrect s 60,180 260,40 c=#ffffff\nstroke t w=8 c=#222222 taper=1,1 opacity=0.5 : 90,70 160,120 230,90\n');
  const m = W.lang.parse(fs.readFileSync(file, 'utf8'), {}), pose = W.scene.makePose(m, null, 0);
  const full = W.scene.renderImage(m, pose, { scale: 2 });
  for (const part of [{ x: 100, y: 70, w: 80, h: 60 }, { x: -20, y: -20, w: 100, h: 100 }, { x: 300.3, y: 200.7, w: 500, h: 500 }]) {
    const c = W.scene.renderImage(m, pose, { scale: 2, part }), p = c.piece;
    const a = full.getContext('2d').getImageData(p.x, p.y, c.width, c.height).data, b = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let worst = 0;
    for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
    lines.push(`pedaço ${part.x},${part.y},${part.w},${part.h}: ${c.width}×${c.height} em ${p.x},${p.y}; ${worst <= 2 ? 'igual ao da imagem inteira' : `diferente (até ${worst})`}`);
  }
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  for (const [name, args] of [['pedaco.png', ['--crop', '100,70,80,60', '-s', '2', '--grid']], ['camadas.png', ['--layers', 'frente,longe', '-t']]]) {
    const out = path.join(OUT, `_pedaco_${name}`), r = spawnSync(process.execPath, [CLI, file, ...args, '-o', out], { encoding: 'utf8', env });
    lines.push(`${args.join(' ')}: saída ${r.status}`, ...say(r));
    if (r.status) { record(false, `_pedaco/${name}`, r.stderr.trim()); continue; }
    const img = await loadImage(fs.readFileSync(out)), c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_pedaco', name, 'png', c);
  }
  // 1.181.0 (mapas-de-luz.md, item 2): --split, um arquivo por camada, com o mesmo recorte; a camada com hidden sai
  // quando está no --layers. E a linha export com layers= e split, no build
  const pk = path.join(OUT, '_split'), src = path.join(pk, 'src'), peca = path.join(src, 'peca.weasel');
  fs.rmSync(pk, { recursive: true, force: true });
  fs.mkdirSync(src, { recursive: true });
  fs.writeFileSync(peca, 'canvas 64 64 bg=#ffffff\npalette pedra=#7d7466\nlayer cor\nrect c 8,8 40,48 c=pedra\nlayer nrm hidden\nrect n 8,8 40,48 c=#8080ff\nlayer alt hidden\nellipse a 40,32 12 c=#909090\nvariant neve pedra=#dde6ee\nexport "mapa.png" layers=cor,nrm split\n');
  for (const args of [['--split'], ['--split', '--layers', 'cor,nrm,alt', '--trim', '-t', '--variant', 'all']]) {
    const r = spawnSync(process.execPath, [CLI, peca, ...args, '-o', path.join(pk, 'x.png')], { encoding: 'utf8', env });
    lines.push(`${args.join(' ')}: saída ${r.status}`, ...say(r).map((l) => l.replace(/^salvo /, 'salvo ')), ...fs.readdirSync(pk).filter((f) => f.endsWith('.png')).sort());
  }
  const pb = spawnSync(process.execPath, [CLI, 'build', pk, '--no-sheet'], { encoding: 'utf8', env });
  lines.push(`build com split: saída ${pb.status}`, ...fs.readdirSync(path.join(pk, 'assets')).sort());
  for (const n of ['cor', 'nrm', 'alt']) {
    const f = path.join(pk, `x_${n}.png`);
    if (!fs.existsSync(f)) { record(false, `_pedaco/x_${n}.png`, 'não saiu'); continue; }
    const img = await loadImage(fs.readFileSync(f)), c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_pedaco', `split_${n}.png`, 'png', c);
  }
  // os tempos mudam a cada vez: ficam só os nomes, em ordem alfabética
  const prof = spawnSync(process.execPath, [CLI, file, '--profile'], { encoding: 'utf8', env });
  lines.push(`--profile: saída ${prof.status}`, ...say(prof).map((l) => l.replace(/\d+(,\d)? m?s\b/, '…').replace(/ +\d+%/, '').replace(/ +/g, ' ')).sort());
  const x = path.join(OUT, '_x.png');
  for (const args of [['--crop', '1,2,3'], ['--crop', '900,0,10,10', '-o', x], ['--crop', '0,0,9,9', '--trim', '-o', x], ['--layers', 'nada', '-o', x], ['--crop', '0,0,9,9', '-o', path.join(OUT, '_x.svg')], ['--profile', '--sizes', '32'], ['--split', '--profile'], ['--layers', 'frente', '--contact', '-o', x]]) {
    const r = spawnSync(process.execPath, [CLI, file, ...args], { encoding: 'utf8', env });
    lines.push(`${args.map((a) => path.basename(a)).join(' ')}: saída ${r.status}`, ...say(r));
  }
  await check('_pedaco', 'pedaco.txt', 'text', lines.join('\n') + '\n');
}

// 1.183.0 (mapas-de-luz.md, item 3): --maps, a normal, a altura e a grossura exatas de um desenho com layer … solid. A
// conta de uma esfera e de um cilindro com a câmera a 45 graus, os arquivos de cada formato e os erros
async function mapsCase() {
  console.log(paint('1', '_mapas'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), lines = [], dir = path.join(OUT, '_mapas'), S = W.scene;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const maps = (src, k) => {
    const m = W.lang.parse(src, { file: 'x' }), M = W.normal.solidMaps(m, S.makePose(m, null, 0), { scale: k, want: ['normal', 'height', 'depth'], range: 100 }), D = { w: M.normal.width, h: M.normal.height };
    for (const n of ['normal', 'height', 'depth']) D[n] = M[n].getContext('2d').getImageData(0, 0, D.w, D.h).data;
    return D;
  };
  const say = (ok, what) => lines.push(`${what}: ${ok ? 'bate com a conta' : 'NÃO bate com a conta'}`);
  let D = maps('canvas 100 100\nlayer a solid ground=80\nellipse b 50,50 30 c=#ff0000', 2), en = 0, eh = 0, ed = 0;
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) {
    const X = (x + 0.5) / 2 - 50, Y = (y + 0.5) / 2 - 50, r2 = X * X + Y * Y, z = Math.sqrt(900 - r2), i = (y * D.w + x) * 4;
    if (r2 > 27 * 27) continue;
    en = Math.max(en, Math.abs(D.normal[i] - (X / 60 + 0.5) * 255), Math.abs(D.normal[i + 1] - (-Y / 60 + 0.5) * 255));
    eh = Math.max(eh, Math.abs(D.height[i] / 2.55 - (30 - Y)));
    ed = Math.max(ed, Math.abs(D.depth[i] / 2.55 - 2 * z));
  }
  say(en < 3, 'esfera, normal'); say(eh < 1, 'esfera, altura'); say(ed < 1.5, 'esfera, grossura');
  D = maps('canvas 100 100\nlayer a solid ground=70 pitch=-45 pivot=50,70\nshape b solid=lathe c=#ff0000 : 30,30! 70,30! 70,70! 30,70!', 2);
  eh = ed = 0;
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) {
    const X = (x + 0.5) / 2 - 50, f = Math.sqrt(400 - X * X), alt = (70 - (y + 0.5) / 2) / Math.SQRT1_2 + f, i = (y * D.w + x) * 4;
    if (Math.abs(X) > 18 || alt < 1.5 || alt > 38.5) continue;
    eh = Math.max(eh, Math.abs(D.height[i] / 2.55 - alt));
    ed = Math.max(ed, Math.abs(D.depth[i] / 2.55 - 2 * f));
  }
  say(eh < 1, 'cilindro a 45 graus, altura'); say(ed < 1.5, 'cilindro a 45 graus, grossura');
  const gente = 'test/casos/solido_gente.weasel', solido = 'test/casos/solido.weasel';
  for (const [file, ...args] of [[solido, '-t', '--maps', 'normal,height,depth', '-o', 'peca.png'], [solido, '-t', '--art', 'pixel size=2 outline', '--maps', 'normal,height', '-o', 'pixel.png'], [gente, '-f', 'sheet', '-a', 'andar', '-t', '--maps', 'normal,height', '--maps-range', '120', '-o', 'folha.png'], [gente, '-a', 'andar', '--maps', 'depth,normal', '-o', 'cena.tscn'],
    [solido, '--maps', 'fundo', '-o', 'x.png'], [solido, '--maps', 'height', '-o', 'x.svg'], [solido, '--maps', 'height', '--split', '-o', 'x.png'], [solido, '--maps-range', '9', '-o', 'x.png'], ['exemplos/bola.weasel', '--maps', 'normal', '-o', 'x.png']]) {
    const a = args.slice(); a[a.length - 1] = path.join(dir, a[a.length - 1]);
    const r = spawnSync(process.execPath, [CLI, file, ...a], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`${args.join(' ')}: saída ${r.status}`, ...(r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel|^na memória/.test(l)).map((l) => l.replace(/ · \d+(\.\d+)? (KB|MB)$/, '').replace(/^salvo \S*?([^\\/\s]+)(\s)/, 'salvo $1$2')));
  }
  for (const f of ['peca_normal', 'peca_height', 'peca_depth', 'pixel_normal', 'pixel_height', 'folha_height', 'cena_normal']) {
    const p = path.join(dir, `${f}.png`);
    if (!fs.existsSync(p)) { record(false, `_mapas/${f}.png`, 'não saiu'); continue; }
    const img = await loadImage(fs.readFileSync(p)), c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_mapas', `${f}.png`, 'png', c);
  }
  await check('_mapas', 'mapas.txt', 'text', lines.join('\n') + '\n');
}

async function gridCase() {
  console.log(paint('1', '_regua'));
  fs.mkdirSync(OUT, { recursive: true });
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), file = path.join(CASES, 'ponto', 'ponto.weasel'), lines = [];
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  for (const [name, args] of [
    ['regua.png', [file, '--grid', '-s', '3']],
    ['regua_recorte.png', [file, '--grid=5', '-s', '3', '--trim', '2', '-a', 'anda', '--frame', '3']],
    ['regua_pixel.png', [file, '--grid', '-s', '2', '--art', 'pixel size=4']],
    ['regua_densa.png', [file, '--grid=1']],
  ]) {
    const out = path.join(OUT, `_regua_${name}`);
    const r = spawnSync(process.execPath, [CLI, ...args, '-o', out], { encoding: 'utf8', env });
    lines.push(`${args.slice(1).join(' ')}: saída ${r.status}`, ...say(r));
    if (r.status) { record(false, `_regua/${name}`, r.stderr.trim()); continue; }
    const img = await loadImage(fs.readFileSync(out));
    const c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_regua', name, 'png', c);
  }
  for (const args of [[file, '--grid', '-o', path.join(OUT, '_x.svg')], [file, '--grid', '--contact', '-o', path.join(OUT, '_x.png')], [file, '--grid', '--vary', 'variant=all'], ['-e', 'film fps=12 dur=1s', '--grid', '-o', path.join(OUT, '_x.png')]]) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env });
    lines.push(`${args.map((a) => path.basename(a)).join(' ')}: saída ${r.status}`, ...say(r));
  }
  await check('_regua', 'regua.txt', 'text', lines.join('\n') + '\n');
}

// --diff (1.89.0): o desenho contra uma cópia mudada (o traço mais grosso), contra ele mesmo, contra uma imagem (do mesmo
// tamanho e de outro), a imagem da diferença com a régua, e as mensagens de erro. Os caminhos são relativos à raiz.
async function diffCase() {
  console.log(paint('1', '_diferenca'));
  const dir = path.join(OUT, '_dif');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['ponto.weasel', 'tema.weasel']) fs.copyFileSync(path.join(CASES, 'ponto', f), path.join(dir, f));
  const outra = path.join(dir, 'ponto.weasel');
  fs.writeFileSync(outra, fs.readFileSync(outra, 'utf8').replace('stroke risco w=2', 'stroke risco w=3').replace('ellipse bola{i} {20+i*30},50 6', 'ellipse bola{i} {20+i*30},51 6'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), lines = [], rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
  const file = rel(path.join(CASES, 'ponto', 'ponto.weasel')), other = rel(outra), png = rel(path.join(dir, 'antes.png'));
  const say = (r) => (r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, ''));
  const run = (args) => { const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT }); lines.push(`${args.join(' ')}: saída ${r.status}`, ...say(r)); return r; };
  run([file, '--diff', other]);
  run([file, '--diff', other, '-a', 'anda', '--frame', '3', '--variant', 'noite']);
  run([file, '--diff', file]);
  run([file, '-s', '2', '--quiet', '-o', png]);
  run([file, '--diff', png, '-s', '2']);
  run([file, '--diff', png]);
  const out = path.join(dir, 'mudou.png');
  if (!run([file, '--diff', other, '-s', '3', '--grid', '-o', rel(out)]).status) {
    const img = await loadImage(fs.readFileSync(out));
    const c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    await check('_diferenca', 'mudou.png', 'png', c);
  }
  for (const args of [[file, '--diff', 'nao_existe.weasel'], [file, '--diff', 'package.json'], [file, '--diff', other, '-o', rel(path.join(dir, 'x.svg'))], [file, '--diff', other, '--contact'], [file, '--diff', other, '--variant', 'all'], ['-e', 'film fps=12 dur=1s', '--diff', other]]) run(args);
  // --frames (1.93.0): a animação inteira contra a cópia, contra o GIF de antes (o mesmo e o da cópia) e os erros
  const gif = rel(path.join(dir, 'antes.gif'));
  run([file, '--diff', other, '-a', 'anda', '--frames']);
  run([file, '-a', 'anda', '--quiet', '-o', gif]);
  run([file, '--diff', gif, '-a', 'anda', '--frames']);
  run([other, '--diff', gif, '-a', 'anda', '--frames', '-o', rel(path.join(dir, 'quadro.png'))]);
  lines.push(`imagens gravadas: ${fs.readdirSync(dir).filter((f) => /^quadro_\d+\.png$/.test(f)).sort().join(', ')}`);
  run([file, '--diff', gif]);
  run([file, '--diff', gif, '-a', 'anda', '--frames', '--frame', '1']);
  run([file, '--diff', png, '-a', 'anda', '--frames']);
  // --frames sem -a (1.97.0): todas as animações; uma que só existe num dos dois arquivos vira aviso
  run([file, '--diff', other, '--frames']);
  run([file, '--diff', file, '--frames']);
  run([file, '--diff', other, '--frames', '--variant', 'noite', '-o', rel(path.join(dir, 'todas.png'))]);
  lines.push(`imagens gravadas: ${fs.readdirSync(dir).filter((f) => /^todas_/.test(f)).sort().join(', ')}`);
  const mais = path.join(dir, 'mais.weasel');
  fs.writeFileSync(mais, fs.readFileSync(path.join(CASES, 'ponto', 'ponto.weasel'), 'utf8') + '\nanim nova frames=2\n');
  fs.copyFileSync(path.join(CASES, 'ponto', 'tema.weasel'), path.join(dir, 'tema.weasel'));
  run([file, '--diff', rel(mais), '--frames']);
  run([file, '--diff', other, '--frames', '--frame', '1']);
  await check('_diferenca', 'diferenca.txt', 'text', lines.join('\n') + '\n');
}

// Os avisos do que não aparece (1.90.0), no --check e no --info: a forma fora do canvas e a escondida (também num
// include e nas cópias de um componente), a menor que o bloco da pixel art e o texto da interface sem contraste; e o
// que não avisa: a cópia de um repeat que só em parte sai do canvas, a forma que a animação mostra, opacity=0, a
// forma de cima meio transparente ou com cut=, a camada zsort e o cenário de filme (depth=).
async function unseenCase() {
  console.log(paint('1', '_naoaparece'));
  const env = Object.assign({}, process.env, { NO_COLOR: '1' }), lines = [];
  const C = 'canvas 120 80 bg=#dddddd;';
  const runs = [
    ['o sol atrás do céu e a lua fora', [C + 'ellipse sol 90,30 10 c=#ffd34d;rect ceu 0,0 120,80 c=#8fc9ee;ellipse lua 400,30 10 c=#ffffff', '--check']],
    ['o mesmo, no --info', [C + 'ellipse sol 90,30 10 c=#ffd34d;rect ceu 0,0 120,80 c=#8fc9ee', '--info']],
    ['repeat: todas as cópias fora, e uma fileira que só em parte sai', [C + 'repeat i 0..3;ellipse longe {200+i*10},30 3 c=#000000;end;repeat j 0..9;ellipse fila {j*20},60 3 c=#000000;end', '--check']],
    ['a porta cobre o vão, mas a animação abre', [C + 'rect vao 30,20 20,30 c=#000000;bone dobra pivot=20,10;rect porta 20,10 40,50 c=#884422 bone=dobra;anim abre frames=3;key 2 dobra=0,0,90', '--check']],
    ['opacity=0, de cima meio transparente, de cima com cut=', [C + 'rect a 10,10 20,20 c=#ff0000 opacity=0;rect b 40,10 20,20 c=#ff0000;rect c 30,0 50,40 c=#0000ff80;rect d 80,10 20,20 c=#00ff00;ellipse furo 90,20 3 hidden;rect e 70,0 40,40 c=#333333 cut=furo', '--check']],
    ['com camadas, a forma fora avisa (o depth= de toda camada é 1)', [C + 'layer fundo;rect ceu 0,0 120,80 c=#8fc9ee;layer frente;ellipse lua 400,30 10 c=#ffffff', '--check']],
    ['zsort e cenário de filme', [C + 'layer cabeca zsort;ellipse orelha 60,40 5 c=#000000;ellipse cranio 60,40 20 c=#f0c090;layer longe depth=3;rect morro 200,40 50,40 c=#447744', '--check']],
    ['pixel art: menores que o bloco', [C + 'art pixel size=8;rect corpo 8,8 48,48 c=#333355;ellipse olho 30,30 2 c=#ffffff;repeat i 0..3;ellipse ponto {10+i*12},50 1.5 c=#ffffff;end', '--check']],
    ['pixel art: o degradê com a cor de outra peça', ['canvas 120 80;art pixel size=4;gradient alt linear 0,0 120,0 : #000000@0 #ffffff@1;rect mapa 0,0 120,40 c=alt;rect pedra 0,40 120,40 c=#7d7466', '--check']],
    ['o mesmo com palette=free', ['canvas 120 80;art pixel size=4 palette=free;gradient alt linear 0,0 120,0 : #000000@0 #ffffff@1;rect mapa 0,0 120,40 c=alt;rect pedra 0,40 120,40 c=#7d7466', '--check']],
    ['pixel art pelo --art', [C + 'rect corpo 8,8 48,48 c=#333355;ellipse olho 30,30 2 c=#ffffff', '--check', '--art', 'pixel size=6']],
    ['o texto da interface', [C + 'palette ink=#555555 fundo=#444444;variant hover fundo=#f0f0f0;godot ui=button slice=8 fontc=ink;rect r 0,0 120,80 c=fundo', '--check']],
    ['com erro no código, só o erro', [C + 'ellipse lua 400,30 10 c=#ffffff;rect x', '--check']],
  ];
  for (const [what, args] of runs) {
    const r = spawnSync(process.execPath, [CLI, '-e', ...args], { encoding: 'utf8', env });
    lines.push(`${what}: saída ${r.status}`, ...(r.stderr + r.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l) && !/^(canvas|camadas|formas|componentes|ossos|animações|  )/.test(l)));
  }
  const r = spawnSync(process.execPath, [CLI, 'test/casos/naoaparece/principal.weasel', '--check'], { encoding: 'utf8', env, cwd: ROOT });
  lines.push(`include e componente: saída ${r.status}`, ...(r.stderr + r.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  // 1.124.0 (recorte-e-ordem.md, item 1): a forma escrita entre a base e a recortada (clip= na forma) fica por cima
  // dela; o trilho, fora da parte recortada, e a luz, recortada também, não avisam
  const ro = spawnSync(process.execPath, [CLI, 'test/casos/recorte_ordem.weasel', '--check'], { encoding: 'utf8', env, cwd: ROOT });
  lines.push(`a ordem do clip=: saída ${ro.status}`, ...(ro.stderr + ro.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  // 1.125.0 (variante-que-se-desfaz.md): o show= que mostra uma forma numa camada escondida pela própria variante (o
  // nome que é forma e camada) ou por um layer … hidden; na soma festa+noite, a noite esconde a camada da luz
  // 1.126.0 (filme-longo-lenda-homens-sombras.md, itens 2 e 5): a opacity=0 na linha com uma key (ou at) que muda a
  // opacity: ela nunca aparece; e a camada do filme atrás do ator da mesma distância (com front, ela aparece)
  const fdir = path.join(OUT, '_naoaparece');
  fs.mkdirSync(fdir, { recursive: true });
  fs.writeFileSync(path.join(fdir, 'cenario.weasel'), 'canvas 320 180 bg=none\nrect chao 0,0 320,180 c=#806040\n');
  fs.writeFileSync(path.join(fdir, 'agua.weasel'), 'film fps=24 dur=1s\ncanvas 320 180 bg=#000000\nactor cen "cenario.weasel" 0,0\nlayer agua\nrect lago 100,100 120,40 c=#3070c0\nlayer letreiro front\ntext t 160,40 "OLA" size=30 c=#ffffff opacity=0\nat 0.5s t.opacity=1\n');
  fs.writeFileSync(path.join(fdir, 'agua_front.weasel'), fs.readFileSync(path.join(fdir, 'agua.weasel'), 'utf8').replace('layer agua\n', 'layer agua front\n'));
  for (const args of [['-e', 'canvas 100 60;layer a;text t 50,30 "OLA" size=20 c=#fff opacity=0;anim x frames=4;key 3 t.opacity=1', '--check'], ['-e', 'canvas 100 60;layer a opacity=0;rect r 0,0 50,50 c=#f00;anim x frames=2;key 1 a.opacity=1', '--check'], [path.relative(ROOT, path.join(fdir, 'agua.weasel')).split(path.sep).join('/'), '--check'], [path.relative(ROOT, path.join(fdir, 'agua_front.weasel')).split(path.sep).join('/'), '--check']]) {
    const rv = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`${args.join(' ').replace(/test\/out\/_naoaparece\//g, 'DIR/')}: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)).map((l) => l.replace(/test\/out\/_naoaparece\//g, 'DIR/')));
  }
  // 1.150.0 (pose-2d-sem-sobras.md, itens 1 a 3): a mão que ainda desfaz o encurtamento do 3D de um braço em 2D (e a
  // mesma key com a mão, sem aviso); a forma da variante numa camada escondida que uma animação mostra (sem aviso) e
  // que nenhuma mostra; os quadros sem nada (no começo, no meio; no fim de uma once, não avisa)
  const braco = (mais) => `canvas 120 120;views tilt=30;bone tronco pivot=60,60;bone braco parent=tronco pivot=60,40;bone mao parent=braco pivot=60,70 shorten=off;layer f view=down;rect a 55,40 10,32 c=#446 bone=braco;ellipse m 60,76 6 c=#c96 bone=mao;layer l view=right;rect a2 55,40 10,32 c=#446 bone=braco;ellipse m2 60,76 6 c=#c96 bone=mao;anim mira frames=4;key 0 braco.pitch=80;key 0 view=down braco=0,0,20${mais}`;
  const rolo = 'canvas 60 60;layer corpo;rect c 10,10 40,40 c=#446;layer rolo hidden;ellipse r 30,30 20 c=#446;rect pe_cabra 28,10 4,40 c=#ccc hidden;variant armado show=pe_cabra';
  const some = (key, fim) => `canvas 60 60;layer a;rect c 10,10 40,40 c=#446;anim x frames=6 once;${key}${fim || ''}`;
  for (const code of [braco(''), braco(' mao=0,0,0'), rolo, `${rolo};anim gira frames=4 once;key 0 corpo.show=0 rolo.show=1`, some('key 3 a.show=0', ';key 5 a.show=1'), some('key 0 a.show=1;key 2 a.show=0;key 3 a.show=1'), some('key 0 a.show=1;key 4 a.show=0')]) {
    const rv = spawnSync(process.execPath, [CLI, '-e', code, '--check'], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`-e ${code} --check: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  }
  // 1.151.0 (pose-2d-sem-sobras.md, item 4): os avisos do weld=; pelo osso e pela forma, e no use
  const solda = (r) => `canvas 80 80;bone p pivot=40,40;bone vazio pivot=40,40;layer f;${r}`, duas = 'ellipse a 30,40 14 c=#446 ink=3 bone=p;';
  for (const code of [solda(`${duas}ellipse b 48,40 14 c=#446 ink=3 weld=p`), solda(`${duas}ellipse b 48,40 14 c=#446 weld=a`), solda(`${duas}ellipse b 48,40 14 c=#446 ink=3 weld=nada`), solda(`${duas}ellipse b 48,40 14 c=#446 ink=3 weld=vazio`), solda(`ellipse a 30,40 14 c=#446;ellipse b 48,40 14 c=#446 ink=3 weld=a`), solda(`${duas}layer g;ellipse b 48,40 14 c=#446 ink=3 weld=a`), `def olho;ellipse o 0,0 5 c=#fff;end;${solda(`${duas}use olho 48,40 weld=a`)}`, solda('ellipse a 30,40 14 c=#446 inshadow=#000,1,x'), solda('ellipse a 30,40 14 c=#446 inlight=#fff,1,2,-3'), solda('ellipse a 30,40 14 ink=2 inshadow=#000')]) {
    const rv = spawnSync(process.execPath, [CLI, '-e', code, '--check'], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`-e ${code} --check: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  }
  // 1.127.0 (terrenos-no-tileset.md, etapa 1): os avisos do terrain= e do match= do tile
  // 1.132.0 (curvas-sob-medida.md): o ease= com quatro números; a conta contra o CSS (o ease padrão dá 0,8024 na
  // metade; o ease-in, 0,3154); e os erros (um número que falta, o tempo fora de 0 a 1, uma palavra desconhecida)
  const G = W.geom;
  lines.push(`a curva do CSS: ease(0.5) = ${G.bezierEase(0.25, 0.1, 0.25, 1)(0.5).toFixed(4)}, ease-in(0.5) = ${G.bezierEase(0.42, 0, 1, 1)(0.5).toFixed(4)}, ease-in-out(0.5) = ${G.bezierEase(0.42, 0, 0.58, 1)(0.5).toFixed(4)}, 0,0,1,1 (0.3) = ${G.bezierEase(0, 0, 1, 1)(0.3).toFixed(4)}`);
  for (const code of ['canvas 60 20;bone b pivot=10,10;anim a frames=4;key 0 b=0 ease=0.6,,0.2,1;key 3 b=10', 'canvas 60 20;bone b pivot=10,10;anim a frames=4;key 0 b=0 ease=1.5,0,0.2,1;key 3 b=10', 'canvas 60 20;bone b pivot=10,10;anim a frames=4;key 0 b=0 ease=suave;key 3 b=10']) {
    const rv = spawnSync(process.execPath, [CLI, '-e', code, '--check'], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`-e ${code} --check: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  }
  // 1.133.0 (pose-com-ik.md): a conta de dois ossos do ik, separada para o Alt+arrasto do editor (W.scene.ik2). Gira a
  // raiz em volta de H e o meio em volta do novo K: a ponta chega ao alvo; longe demais, estica na direção dele
  {
    const rot = (p, c, a) => [c[0] + (p[0] - c[0]) * Math.cos(a) - (p[1] - c[1]) * Math.sin(a), c[1] + (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)];
    const H = [60, 40], K = [60, 90], T = [60, 140];
    for (const [G, bend] of [[[110, 100], 1], [[110, 100], -1], [[30, 60], 1], [[200, 40], 1]]) {
      const r = W.scene.ik2(H, K, T, G, bend), K1 = rot(K, H, r.da), T1 = rot(rot(T, H, r.da), K1, r.db);
      lines.push(`ik2 alvo ${G} bend=${bend}: a ponta em ${T1.map((v) => v.toFixed(2))}, o meio em ${K1.map((v) => v.toFixed(2))}`);
    }
  }
  // 1.134.0 (pose-com-ik.md): o --reach acha os giros do ombro e do cotovelo e diz a key; o --joints confere a mão
  for (const alvo of ['mao=110,100', 'mao=250,40', 'cotovelo=10,10']) {
    const rv = spawnSync(process.execPath, [CLI, path.join(CASES, 'alcance.weasel'), '-a', 'pega', '--frame', '0', '--reach', alvo, '--joints', 'mao', '-o', path.join(OUT, '_alcance.png')], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`--reach ${alvo}: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^salvo /.test(l)));
  }
  // 1.128.0 (etapa 2): a linha terrain cria os 13 blocos; o caso terreno_atalho (uma linha) dá o mesmo TileSet do caso
  // terreno (os 13 tiles à mão); e os avisos dela
  const tsOf = (f) => { const m = W.lang.parse(fs.readFileSync(path.join(CASES, f), 'utf8'), { file: f }); return W.godot.tilesetText(m, { scale: 1, imagePath: 'x.png' }).text; };
  lines.push(`terreno_atalho (terrain laje 0,0 solid) dá o mesmo TileSet do terreno (13 tiles à mão): ${tsOf('terreno_atalho.weasel') === tsOf('terreno.weasel')}`);
  for (const code of ['canvas 80 48;tileset size=16;terrain chao 1,0', 'canvas 80 48;tileset size=16;terrain chao 0,0 layout=47', 'canvas 80 48;tileset size=16;tile chao_n 1,0 terrain=chao match=e;terrain chao 0,0', 'canvas 80 48;tileset size=16;tile chao_n 4,2;terrain chao 0,0', 'canvas 80 48;terrain chao 0,0']) {
    const rv = spawnSync(process.execPath, [CLI, '-e', code, '--check'], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`-e ${code} --check: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  }
  for (const code of ['canvas 32 16;tileset size=16;rect a 0,0 32,16 c=#888;tile a 0,0 match=e', 'canvas 32 16;tileset size=16;rect a 0,0 32,16 c=#888;tile a 0,0 terrain=chao match=ne,s,leste', 'canvas 32 16;tileset size=16,8 iso;rect a 0,0 32,16 c=#888;tile a 0,0 terrain=chao match=all', 'canvas 32 16;tileset size=16;rect a 0,0 32,16 c=#888;tile a 0,0 terrain=1chao']) {
    const rv = spawnSync(process.execPath, [CLI, '-e', code, '--check'], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`-e ${code} --check: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  }
  for (const args of [['test/casos/variante_desfeita.weasel', '--check'], ['test/casos/variante_desfeita.weasel', '--variant', 'festa+noite', '--check']]) {
    const rv = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`${args.slice(1).join(' ')}: saída ${rv.status}`, ...(rv.stderr + rv.stdout).split(/\r?\n/).filter((l) => l && !/^\s+\d* ?\|/.test(l)));
  }
  await check('_naoaparece', 'naoaparece.txt', 'text', lines.join('\n') + '\n');
}

// O --godot-check (1.91.0), sem o Godot: o projeto que ele monta (as peças talisma e vida do pacote de teste da
// interface), a comparação do que o Godot diria com o que o tema devia dar, como ele acha o executável numa pasta, e as
// mensagens de erro do build. A conferência de verdade precisa do Godot: fica fora do npm test.
async function godotCheckCase() {
  console.log(paint('1', '_godot_conferir'));
  const GC = require('../cli/godot-check');
  const src = path.join(CASES, 'interface', 'src'), lines = [];
  const pieces = [];
  for (const rel of ['botoes/talisma.weasel', 'barras/vida.weasel']) {
    const file = path.join(src, rel), dir = path.dirname(file), text = fs.readFileSync(file, 'utf8');
    const parse = (variant) => W.lang.parse(text, { file: path.basename(file), resolve: (n) => { try { return fs.readFileSync(path.resolve(dir, n), 'utf8'); } catch (e) { return null; } }, variant });
    const model = parse(null), U = W.lang.GODOT_UI[model.godot.ui], states = [{ state: U.states[0], model }];
    for (const st of U.states.slice(1)) if (model.variants.includes(st)) states.push({ state: st, model: parse(st) });
    const base = path.basename(file, '.weasel');
    pieces.push({ meta: W.godot.uiFiles(states, { base, scale: 1, type: base }).meta, file: rel, dir: path.join(OUT, '_gc', 'assets', path.dirname(rel)) });
  }
  const files = GC.godotProject(pieces, 'res://ui/_tema.tres');
  for (const f of ['project.godot', 'main.tscn', 'main.gd']) lines.push(`---- ${f}`, files[f].trimEnd());
  // o que o Godot diria: o talisma certo, menos o hover (que achou o normal) e o hover_pressed (que faltou); a vida certa
  const said = ['WEASEL|Talisma|normal|StyleBoxTexture|res://ui/botoes/talisma.tres', 'WEASEL|Talisma|hover|StyleBoxTexture|res://ui/botoes/talisma.tres',
    'WEASEL|Talisma|pressed|StyleBoxTexture|res://ui/botoes/talisma_pressed.tres', 'WEASEL|Talisma|disabled|StyleBoxTexture|res://ui/botoes/talisma_disabled.tres',
    'WEASEL|Talisma|focus|StyleBoxTexture|res://ui/botoes/talisma_focus.tres', 'WEASEL|Vida|background|StyleBoxTexture|res://ui/barras/vida.tres',
    'WEASEL|Vida|fill|StyleBoxTexture|res://ui/barras/vida_fill.tres', 'WEASEL|fim'].join('\n');
  const assets = path.join(OUT, '_gc', 'assets');
  lines.push('---- a comparação', ...GC.compare(pieces, said, (p) => { const d = path.relative(assets, p.dir).split(path.sep).join('/'); return d ? d + '/' : ''; }).map((x) => `${x.name} (${x.type}): ${x.ok} certos${x.wrong.map((w) => `; ${w.state}: achou ${w.got}, devia ${w.want}`).join('')}`));
  // achar o Godot: numa pasta (o _console.exe primeiro), o .exe com o _console.exe do lado, e o que não existe
  const gd = path.join(OUT, '_gc', 'Godot_v4.7.2-stable_win64.exe');
  fs.mkdirSync(gd, { recursive: true });
  for (const f of ['Godot_v4.7.2-stable_win64.exe', 'Godot_v4.7.2-stable_win64_console.exe', 'leia.txt']) fs.writeFileSync(path.join(gd, f), '');
  const show = (r) => (!r ? 'nada' : r.error ? `erro: ${r.error.replace(OUT, 'test/out').split(path.sep).join('/')}` : path.basename(r.exe));
  lines.push('---- achar o Godot', `a pasta: ${show(GC.findGodot(gd))}`, `o .exe: ${show(GC.findGodot(path.join(gd, 'Godot_v4.7.2-stable_win64.exe')))}`, `o que não existe: ${show(GC.findGodot(path.join(OUT, '_gc', 'nada.exe')))}`);
  // as mensagens do build (sem a variável WEASEL_GODOT)
  const env = Object.assign({}, process.env, { NO_COLOR: '1' });
  delete env.WEASEL_GODOT;
  const pack = path.join('test', 'casos', 'interface'), o = path.join('test', 'out', '_gc', 'x');
  lines.push('---- o build');
  for (const args of [['--godot-check'], ['--godot-check', '--watch', '--godot', gd], ['--godot', gd], ['--godot-check', '--godot', 'nao/existe.exe'], ['--depois']]) {
    const r = spawnSync(process.execPath, [CLI, 'build', pack, '-o', o, ...args], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`${args.map((a) => (a === gd ? '<pasta do Godot>' : a)).join(' ')}: saída ${r.status}`, ...r.stderr.split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)));
  }
  // 1.106.0 (variantes-no-jogo.md, etapa 6): o --godot-check de uma cena, sem o Godot: o weasel_check.gd ao lado da
  // cena (o mesmo de cli/), o comando para rodar no projeto (uma pasta com project.godot) e as mensagens de erro. A
  // conferência de verdade, no Godot 4.7.2, fica fora do npm test (veja o plano)
  lines.push('---- a cena (weasel cena.tscn --godot-check)');
  const cdir = path.join(OUT, '_gc', 'cena'), proj = path.join(OUT, '_gc', 'projeto'), pdir = path.join(proj, 'personagens');
  fs.mkdirSync(pdir, { recursive: true });
  fs.writeFileSync(path.join(proj, 'project.godot'), 'config_version=5\n');
  const sh = (s) => s.split(ROOT).join('<raiz>').split(path.sep).join('/');
  const cli = (args) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`${args.map((x) => (x === gd ? '<pasta do Godot>' : x)).join(' ')}: saída ${r.status}`, ...sh(r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l) && !/^salvo /.test(l)));
  };
  const rc = 'test/out/_gc/cena/boneco.tscn', rp = 'test/out/_gc/projeto/personagens/boneco.tscn';
  cli(['test/casos/recorte_forma.weasel', '-o', rc, '--godot-check', '--quiet']);
  lines.push(`o weasel_check.gd gravado é o de cli/: ${fs.readFileSync(path.join(cdir, 'weasel_check.gd'), 'utf8') === fs.readFileSync(path.join(ROOT, 'cli', 'weasel_check.gd'), 'utf8')}`);
  cli(['test/casos/recorte_forma.weasel', '-o', rp, '--quiet']);
  cli([rp, '--godot-check']);
  for (const args of [[rc], [rc, '--godot', gd], ['test/casos/recorte_forma.weasel', '--godot-check'], ['test/casos/recorte_forma.weasel', '-o', 'x.png', '--godot-check'], [rc, '--godot-check', '-a', 'golpe'], [rc, '--godot-check', '--godot', 'nao/existe.exe'], ['nao_existe.tscn', '--godot-check']]) cli(args);
  // 1.123.0 (tileset-no-godot.md, item 1): o TileSet também se confere. Exportado de um .weasel, o comando leva os
  // nomes dos tile (nomes=…); um .tres pronto, não. Um .tres que não é TileSet, e o -o x.tres sem tileset, são erros
  lines.push('', '---- o TileSet (weasel blocos.weasel -o blocos.tres --godot-check)');
  const rt = 'test/out/_gc/projeto/blocos/blocos.tres';
  cli(['test/casos/3d_tiles.weasel', '-o', rt, '--godot-check', '--quiet']);
  cli([rt, '--godot-check']);
  for (const args of [['test/casos/recorte_forma.weasel', '-o', 'x.tres', '--godot-check'], ['test/ref/caso_folha_apertada/godot.tres', '--godot-check'], ['nao_existe.tres', '--godot-check']]) cli(args);
  // 1.130.0 (foto-no-godot.md, etapa 1): o --foto sem o --godot-check é erro; sem o Godot, ele diz que precisa dele. A
  // foto de verdade (com janela, no Godot 4.7.2) fica fora do npm test, como o resto do --godot-check
  lines.push('', '---- a foto (--godot-check --foto)');
  for (const args of [[rc, '--foto'], [rc, '--godot-check', '--foto']]) cli(args);
  lines.push(`o weasel_foto.gd existe ao lado do weasel_check.gd: ${fs.existsSync(path.join(ROOT, 'cli', 'weasel_foto.gd'))}`);
  await check('_godot_conferir', 'godot_conferir.txt', 'text', lines.join('\n') + '\n');
}

// npm run versao (tools/versao.js, 1.92.1), numa cópia de mentira dos três arquivos: conferir, trocar, a versão pela
// metade (o --check pega, a troca recusa, o --force conserta), a versão menor e a que não é versão.
async function versionCase() {
  console.log(paint('1', '_versao'));
  const dir = path.join(OUT, '_versao');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const write = (pkg, lock, html) => {
    fs.writeFileSync(path.join(dir, 'package.json'), `{\n  "name": "weasel",\n  "version": "${pkg}",\n  "dependencies": {\n    "@napi-rs/canvas": "1.0.11"\n  }\n}\n`);
    fs.writeFileSync(path.join(dir, 'package-lock.json'), `{\n  "name": "weasel",\n  "version": "${lock[0]}",\n  "lockfileVersion": 3,\n  "packages": {\n    "": {\n      "name": "weasel",\n      "version": "${lock[1]}"\n    },\n    "node_modules/@napi-rs/canvas": {\n      "version": "1.0.11"\n    }\n  }\n}\n`);
    fs.writeFileSync(path.join(dir, 'index.html'), html.map((v, i) => `<script src="js/f${i}.js?v=${v}"></script>`).join('\n') + '\n');
  };
  const lines = [];
  const run = (what, a) => {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'versao.js'), ...a, '--dir', dir], { encoding: 'utf8' });
    lines.push(`${what}: saída ${r.status}`, ...(r.stdout + r.stderr).split(/\r?\n/).filter(Boolean).map((l) => l.split(dir).join('<pasta>')));
  };
  write('1.2.3', ['1.2.3', '1.2.3'], ['1.2.3', '1.2.3', '1.2.3']);
  run('conferir', ['--check']);
  run('trocar', ['1.3.0']);
  run('conferir de novo', ['--check']);
  lines.push(`a dependência do lock ficou: ${/"node_modules\/@napi-rs\/canvas": \{\s*"version": "1\.0\.11"/.test(fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8')) ? '1.0.11' : 'MUDOU'}`);
  write('1.3.1', ['1.3.0', '1.3.0'], ['1.3.1', '1.3.0', '1.3.0']);
  run('pela metade: conferir', ['--check']);
  run('pela metade: trocar', ['1.3.1']);
  run('pela metade: --force', ['1.3.1', '--force']);
  run('depois do --force', ['--check']);
  run('a mesma', ['1.3.1']);
  run('menor', ['1.2.0']);
  run('não é versão', ['1.4']);
  run('sem a versão', []);
  fs.rmSync(path.join(dir, 'index.html'));
  run('sem o index.html', ['--check']);
  await check('_versao', 'versao.txt', 'text', lines.join('\n') + '\n');
}

// npm run corpus (tools/corpus.js, 1.92.2): só alguns desenhos (--only), sem os tempos: os avisos com a linha certa (de
// um arquivo, de um include e de um exemplo do guia), a medida de test/corpus_medida.js com a soma, e os erros.
async function corpusCase() {
  console.log(paint('1', '_corpus'));
  const lines = [];
  const run = (a) => {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'corpus.js'), ...a, '--no-time'], { encoding: 'utf8', cwd: ROOT });
    lines.push(`${a.join(' ')}: saída ${r.status}`, ...(r.stdout + r.stderr).split(/\r?\n/).filter(Boolean));
  };
  run(['--only', 'naoaparece']);
  run(['--only', '01-primeiros']);
  run(['--only', 'ponto', '--each', 'test/corpus_medida.js']);
  run(['--only', 'ponto', '--quiet']);
  run(['--only', 'nada_com_esse_nome']);
  run(['--each', 'nao_existe.js']);
  run(['--antes', 'nao-existe-esse-commit']);
  run(['--antes', 'HEAD', '--each', 'test/corpus_medida.js']);
  await check('_corpus', 'corpus.txt', 'text', lines.join('\n') + '\n');
}

// O desenho pesado (1.152.0; docs/planos/desenho-pesado-no-editor.md): 3000 traços afinados e transparentes. Com uma
// tela do tamanho da imagem para cada um, levava 15 s; com a do tamanho do traço, menos de 1 s. O limite é folgado.
async function heavyCase() {
  console.log(paint('1', '_pesado'));
  const p = 'rand(i+k*1000)*1500', q = 'rand(i+k*1000+9000)*1500';
  const code = `canvas 1600 1600 bg=#fff;repeat k 0..2;repeat i 0..999;stroke w=6 c=#3a2a20 opacity=0.5 taper=1,0 : {${p}},{${q}} {${p}+30},{${q}+40} {${p}+20},{${q}+80};end;end`;
  const m = W.lang.parse(code.replace(/;/g, '\n'), {}), t = Date.now();
  W.scene.renderImage(m, W.scene.makePose(m, null, 0), { scale: 1 });
  const s = (Date.now() - t) / 1000;
  await check('_pesado', 'pesado.txt', 'text', `erros: ${m.errors.length}; traços: ${m.elements.length}\npintado em menos de 6 s: ${s < 6 ? 'sim' : `não (${s.toFixed(1)} s)`}\n`);
}

// A marca <!-- aviso: … --> do guia (docs/guia/blocos.js, 1.92.3): o aviso esperado passa, o que sobra é problema, a
// marca sem aviso também, um erro nunca é esperado, e uma marca vazia avisa.
async function guideWarnCase() {
  console.log(paint('1', '_guia_avisos'));
  const { expectedWarnings } = require('../docs/guia/blocos');
  const w = (msg, line, level) => ({ msg, line, level: level || 'warn' });
  const mark = (t) => ({ kind: 'aviso', rest: t });
  const cases = [
    ['o aviso esperado', [w('a forma "lua" fica fora do canvas', 1)], [mark('"lua" fica fora do canvas')]],
    ['um aviso a mais', [w('a forma "lua" fica fora do canvas', 1), w('o pé afunda no chão', 4)], [mark('"lua" fica fora')]],
    ['a marca sem o aviso', [], [{ kind: 'gerar', rest: 'img/x.png' }, mark('o pé afunda')]],
    ['um erro com a marca', [w('esperado o tamanho', 2, 'error')], [mark('esperado o tamanho')]],
    ['a marca vazia', [w('qualquer aviso', 0)], [mark('')]],
    ['sem marca e sem aviso', [], [{ kind: 'conferir', rest: '' }]],
  ];
  const lines = cases.map(([what, warns, jobs]) => `${what}: ${expectedWarnings(warns, jobs).map((p) => `[${p.line === null ? 'bloco' : `l${p.line + 1}`}] ${p.msg}`).join(' | ') || 'nenhum problema'}`);
  await check('_guia_avisos', 'guia_avisos.txt', 'text', lines.join('\n') + '\n');
}

// anim … from= to=: as peças de transição da sprite sheet (test/casos/transicao_pecas.weasel). Confere os erros
// e avisos, que as animações de antes saem iguais com e sem transições, as peças (nomes, de onde partem, o peso,
// a animação que vale para only=), o once com every= e o Godot (sem loop; com esqueleto, espelhadas).
async function transCase() {
  console.log(paint('1', '_transicao'));
  const src = fs.readFileSync(path.join(CASES, 'transicao_pecas.weasel'), 'utf8');
  const parse = (s) => W.lang.parse(s, { file: 'transicao_pecas.weasel', resolve: () => null });
  const lines = [];
  const msgs = (s) => parse(s).errors.map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`);
  const tail = 'anim to_idle from=walk to=idle frames=3 every=4';
  for (const [what, to] of [
    ['sem to=', 'anim to_idle from=walk'],
    ['from= que não existe', 'anim to_idle from=run to=idle'],
    ['to= que não existe (nome exato)', 'anim to_idle from=walk_right to=sleep'],
    ['uma direção sem o to=', 'anim to_idle from=walk to=idle\nanim walk_up frames=8 fps=12'],
    ['loop', 'anim to_idle from=walk to=idle loop'],
    ['key na transição', 'anim to_idle from=walk to=idle\nkey 0 corpo=0,0,5'],
    ['nome de peça repetido', 'anim to_idle from=walk to=idle every=4\nanim to_idle_0_right frames=2'],
    ['every= sem from=', 'anim pisca frames=4 every=2'],
    ['mix= com from=', 'anim to_idle from=walk to=idle mix=walk_right,idle_right bones=cabeca'],
    ['from= uma peça', 'anim to_idle from=walk to=idle every=4\nanim de_novo from=to_idle_0_right to=idle_down'],
  ]) lines.push(`${what}: ${msgs(src.replace(tail, to)).join(' | ') || 'nenhum aviso'}`);
  lines.push(`o arquivo: ${msgs(src).join(' | ') || 'nenhum aviso'}`);

  const m = parse(src), plain = parse(src.replace(tail, '').replace('anim after_attack from=attack_right to=idle_right frames=3', ''));
  const sig = (p) => [...p.bones.values()].map((mm) => mm.map((x) => x.toFixed(4)).join(',')).join('|') + JSON.stringify([...p.props]);
  const same = plain.anims.every((a) => Array.from({ length: a.frames }, (_, f) => f).every((f) => sig(W.scene.makePose(m, a.name, f)) === sig(W.scene.makePose(plain, a.name, f))));
  lines.push(`as ${plain.anims.length} animações de antes saem iguais com as transições: ${same}`);
  lines.push(`animações: ${m.anims.map((a) => a.blendOf ? `${a.name} (${a.blendOf.from.name}→${a.blendOf.to.name}, depois do quadro ${a.blendOf.start}, ${a.frames} quadros a ${a.fps} fps)` : a.name).join(', ')}`);
  const r2 = (v) => Math.round(v * 100) / 100;
  for (const name of ['to_idle_4_right', 'after_attack_5_right']) {
    const a = m.animMap.get(name);
    for (let j = 0; j < a.frames; j++) {
      const p = W.scene.makePose(m, name, j), v = p.vals;
      lines.push(`  ${name}#${j}: vale ${p.src.anim.name}#${p.src.frame} · corpo ${v.get('corpo').map(r2).join(',')} · cabeça ${r2(v.get('cabeca')[2])}° · pé ${r2(v.get('pe')[2])}° · poeira ${W.scene.layerVisible(m.layerMap.get('poeira'), p, {}) ? 'sim' : 'não'} · golpe ${W.scene.boxState(m, p, m.boxes.get('golpe')).on ? 'ligado' : 'desligado'}`);
    }
  }
  const ev = parse(src.replace('anim after_attack from=attack_right to=idle_right frames=3', 'anim after_attack from=attack_right to=idle_right frames=3 every=2'));
  lines.push(`once com every=2: ${ev.anims.filter((a) => a.trans === 'after_attack').map((a) => a.name).join(', ')}`);
  lines.push(`fps=: ${parse(src.replace(tail, tail + ' fps=24')).animMap.get('to_idle_0_right').fps}`);
  const sheet = X.sheetCanvas(m, m.anims.map((a) => a.name), { scale: 0.2, transparent: true, trim: true, margin: 2, layout: 'rows', cols: 0, padding: 2, imageName: 't.png', format: 'sheet' });
  const tres = X.godotText(m, sheet, 't.png');
  lines.push(`godot (quadros): ${[...tres.matchAll(/"loop": (\w+),\n"name": &"(\w+)"/g)].map((x) => `${x[2]} ${x[1] === 'true' ? 'loop' : 'uma vez'}`).join(', ')}`);
  const bones = parse(src.replace('godot body=character root=60,110', 'godot body=character root=60,110 rig=bones'));
  const tscn = W.rig.packageFiles(bones, { base: 't', scale: 0.5, mirror: true }).files.find((f) => f.name.endsWith('.tscn')).text;
  lines.push(`godot (esqueleto): ${[...tscn.matchAll(/resource_name = "(\w+)"\nlength = ([\d.]+)\n(loop_mode = 1)?/g)].filter((x) => x[1] !== 'RESET').map((x) => `${x[1]} ${x[2]}s${x[3] ? ' loop' : ''}`).join(', ')}`);
  await check('_transicao', 'transicao.txt', 'text', lines.join('\n') + '\n');
}

// anim … from= to= turn: a virada (test/casos/virada.weasel). Confere os erros e avisos de turn, pairs= e born=, o
// plano (as partes que viram outras, as que nascem e as que somem) com e sem pairs= e born=, que sem turn a linha
// é a transição de antes, o andamento de cada quadro da peça e o Godot com esqueleto (a peça "virada" aparece só
// nas peças da virada; as outras se escondem nelas).
async function turnCase() {
  console.log(paint('1', '_virada'));
  const src = fs.readFileSync(path.join(CASES, 'virada.weasel'), 'utf8');
  const parse = (s) => W.lang.parse(s, { file: 'virada.weasel', resolve: () => null });
  const msgs = (s) => parse(s).errors.map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`);
  const line = 'anim vira from=idle_right to=idle_down frames=4 every=4 turn pairs=olhoL->olhoE born=olhoD->cabecaL';
  const head = 'anim vira from=idle_right to=idle_down frames=4';
  const lines = [];
  for (const [what, to] of [
    ['turn sem from=', 'anim vira frames=4 turn'],
    ['pairs= e born= sem from=', 'anim vira frames=4 pairs=olhoL->olhoE born=olhoD->cabecaL'],
    ['pairs= sem turn', `${head} pairs=olhoL->olhoE`],
    ['pairs= com dois pontos', `${head} turn pairs=olhoL:olhoE`],
    ['pairs= sem a seta', `${head} turn pairs=olhoL`],
    ['pairs= com uma parte que não está na vista', `${head} turn pairs=olhoX->olhoE`],
    ['pairs= ao contrário', `${head} turn pairs=olhoE->olhoL`],
    ['born= de uma parte das duas vistas', `${head} turn born=sombra->cabecaL`],
    ['born= de uma parte que não existe', `${head} turn born=asa->cabecaL`],
    ['born= com a outra parte na mesma vista', `${head} turn born=olhoD->cabeca`],
    ['opção desconhecida', `${head} virar`],
  ]) lines.push(`${what}: ${msgs(src.replace(line, to)).join(' | ') || 'nenhum aviso'}`);
  lines.push(`o arquivo: ${msgs(src).join(' | ') || 'nenhum aviso'}`);

  const pn = W.scene.partName, list = (xs) => xs.map(([x, y]) => `${pn(x)}->${pn(y)}`).join(', ') || '-';
  for (const [what, s] of [['o arquivo', src], ['sem pairs= e born=', src.replace(' pairs=olhoL->olhoE born=olhoD->cabecaL', '')]]) {
    const m = parse(s), p = W.scene.turnPlan(m, m.anims.find((a) => a.blendOf && a.blendOf.turn));
    lines.push(`plano (${what}): vira ${list(p.pairs)} · nascem ${list(p.born)} · somem ${list(p.gone)}`);
  }
  const plain = parse(src.replace(' turn pairs=olhoL->olhoE born=olhoD->cabecaL', ''));
  lines.push(`sem turn: ${plain.anims.filter((a) => a.blendOf).map((a) => `${a.name} ${a.blendOf.turn ? 'virada' : 'transição'}`).join(', ')}`);
  const m = parse(src), r2 = (v) => Math.round(v * 100) / 100;
  for (const a of m.anims.filter((x) => x.blendOf)) {
    lines.push(`${a.name}: ${Array.from({ length: a.frames }, (_, f) => { const p = W.scene.makePose(m, a.name, f); return p.turn ? `#${f} t=${r2(p.turn.t)} (${p.turn.A.anim.name}#${p.turn.A.frame} → ${p.turn.B.anim.name}#${p.turn.B.frame})` : `#${f} sem virada`; }).join(', ')}`);
  }
  // Godot com esqueleto: a faixa visible da peça "virada" e a de uma peça presa a um osso, em cada animação
  const pkg = W.rig.packageFiles(m, { base: 't', scale: 0.5, mirror: true });
  const tscn = pkg.files.find((f) => f.name.endsWith('.tscn')).text;
  lines.push(`godot (esqueleto): ${pkg.framed} quadro a quadro, ${pkg.rigid} presas aos ossos; ${pkg.notes.join(' | ')}`);
  const node = (re) => (tscn.match(re) || [])[1];
  const turnNode = node(/\[node name="(virada_\d+)" type="Sprite2D"/), boneNode = node(/\[node name="(cabeca\w*)" type="Sprite2D"/);
  for (const b of tscn.split('\n\n').filter((x) => x.startsWith('[sub_resource type="Animation"'))) {
    const vis = (n) => {
      const i = (b.match(new RegExp(`tracks/(\\d+)/path = NodePath\\("Visual/Pecas/${n}:visible"\\)`)) || [])[1];
      if (i === undefined) return 'sem faixa';
      const k = b.slice(b.indexOf(`tracks/${i}/keys`));
      return `${k.match(/"times": PackedFloat32Array\(([^)]*)\)/)[1]} → ${k.match(/"values": \[([^\]]*)\]/)[1]}`;
    };
    lines.push(`  ${b.match(/resource_name = "(\w+)"/)[1]}: ${turnNode} ${vis(turnNode)} · ${boneNode} ${vis(boneNode)}`);
  }
  await check('_virada', 'virada.txt', 'text', lines.join('\n') + '\n');
}

// layer … mirror= (1.101.0): as cópias de test/casos/costas_espelho.weasel (o que entrou, o que o hide= tirou, o furo e
// a base da sombra copiados, cada peça no osso dela, a espada espelhada em volta da raiz), o herói de exemplos com as
// costas feitas assim (os quadros de costas contra os desenhados à mão: só a ordem do escudo e as peças do rosto
// mudam) e as mensagens (a camada que não existe, a que vem depois, o hide= de uma forma que não está lá, o hide= sem
// mirror=, o eixo errado).
async function mirrorLayerCase() {
  console.log(paint('1', '_costas_espelho'));
  const lines = [], m = load(path.join(CASES, 'costas_espelho.weasel'));
  const cs = m.elements.filter((e) => e.mirrorLayer), by = (n, list) => (list || cs).find((e) => e.name === n);
  lines.push(`cópias: ${cs.map((e) => `${e.name}(${e.bone})`).join(', ')}; o hide= tirou: ${['olhoD', 'olhoE'].filter((n) => !by(n)).join(', ')}`);
  lines.push(`o furo do tronco copiado é o furo copiado: ${by('tronco').cuts.every((h) => h.mirrorLayer)}; a base da sombra copiada é o tronco copiado: ${by('troncoS').clipBase === by('tronco')}; a ordem na camada: ${m.layerMap.get('costas').items.map((it) => it.el.name).join(', ')}`);
  const g = W.scene.segsBox(W.scene.geometry(m, W.scene.makePose(m, null, 0), by('espada')).segs), gf = W.scene.segsBox(W.scene.geometry(m, W.scene.makePose(m, null, 0), by('espada', m.elements.filter((e) => !e.mirrorLayer))).segs);
  lines.push(`a espada de frente vai de x=${gf.x} a ${gf.x + gf.w}; a cópia, de x=${g.x} a ${g.x + g.w} (espelho em x=60, a raiz)`);
  const msgs = (src) => W.lang.parse(src, { file: 'x' }).errors.map((e) => `${e.level}: ${e.msg}`).join(' | ') || 'nenhum';
  const C = 'canvas 40 40\nlayer a\nrect r 0,0 5,5\n';
  for (const [what, src] of [
    ['a camada que não existe', C + 'layer b mirror=nada\n'],
    ['a fonte depois', 'canvas 40 40\nlayer b mirror=a\nlayer a\nrect r 0,0 5,5\n'],
    ['hide= de uma forma que não está lá', C + 'layer b mirror=a hide=r,s\n'],
    ['hide= sem mirror=', C + 'layer b hide=r\n'],
    ['o eixo errado', C + 'layer b mirror=a@y10\n'],
    ['o eixo em x=10', C + 'layer b mirror=a@10\n'],
    // 1.107.0 (variantes-no-jogo.md, etapa 7): copy=, a lista do que a cópia leva
    ['copy= de um nome que não está lá', C + 'layer b mirror=a copy=r,s\n'],
    ['copy= sem mirror=', C + 'layer b copy=r\n'],
    ['hide= de uma forma fora do copy=', C + 'rect q 9,9 3,3\nlayer b mirror=a copy=r hide=q\n'],
  ]) lines.push(`${what}: ${msgs(src)}`);
  // copy=: os braços (use braco, o nome do componente leva as formas dele) e a espada; o rosto, a faixa e o botão ficam
  const mc = load(path.join(CASES, 'costas_copia.weasel')), cc = mc.elements.filter((e) => e.mirrorLayer);
  lines.push(`copy=braco,espada: ${cc.map((e) => `${e.name}(${e.useDef || 'solta'}, ${e.bone})`).join(', ')}; a ordem na camada: ${mc.layerMap.get('costas').items.map((it) => it.el.name).join(', ')}`);
  // a raiz é o root= do godot, mesmo escrito depois das camadas (e não o meio do canvas)
  const mr = W.lang.parse('canvas 100 40\nlayer a\nrect r 10,0 4,4\nlayer b mirror=a\ngodot root=30,40\n', { file: 'x' });
  lines.push(`com godot root=30,40 depois das camadas, a cópia do rect em x=10 (4 de largura) vai para x=${W.scene.segsBox(W.scene.geometry(mr, W.scene.makePose(mr, null, 0), mr.elements.find((e) => e.mirrorLayer)).segs).x} (espelho em 30)`);
  // o herói: as costas pela frente espelhada, contra as desenhadas à mão
  const src = fs.readFileSync(path.join(EX, 'heroi3d.weasel'), 'utf8').replace(/\r\n/g, '\n').split('\n');
  const a = src.findIndex((l) => l.startsWith('layer costas')), b = src.findIndex((l, i) => i > a && l.startsWith('# ----------'));
  const keep = src.slice(a + 1, b).filter((l) => /^(ellipse (escudoC|orelhaDc|orelhaEc|nuca|no)|shape (cabeloC|pontasC)|stroke faixaC) /.test(l));
  const hero = [...src.slice(0, a), 'layer costas view=up mirror=frente hide=pontas,rosto,cabelo,faixa,olhoD,olhoE,boca,orelhaD,orelhaE,escudo,bossa,fivela', ...keep, '', ...src.slice(b)].join('\n');
  const mh = W.lang.parse(hero, { file: 'heroi3d.weasel' }), mo = W.lang.parse(src.join('\n'), { file: 'heroi3d.weasel' });
  lines.push(`herói: a camada de costas tinha ${b - a - 1} linhas e ficou com ${keep.length + 1}; avisos: ${mh.errors.map((e) => e.msg).join(' | ') || 'nenhum'}`);
  for (const [an, f] of [['idle_up', 0], ['walk_up', 2], ['attack_up', 3]]) {
    const p = X.imageCanvas(mh, an, f, {}).getContext('2d').getImageData(0, 0, 160, 160).data, q = X.imageCanvas(mo, an, f, {}).getContext('2d').getImageData(0, 0, 160, 160).data;
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 100) n++;
    lines.push(`  ${an} ${f}: ${n} pontos diferentes das costas desenhadas à mão`);
  }
  await check('_costas_espelho', 'espelho.txt', 'text', lines.join('\n') + '\n');
}

// views lateral=flat (1.100.0): o herói de exemplos/heroi3d.weasel ganha a mira (os dois braços para a frente e para o
// meio, até as mãos se encontrarem). A distância de altura entre as mãos em cada vista, com lateral=tilt (a conta de
// sempre) e com lateral=flat; sem a palavra, igual a lateral=tilt (nada muda); de frente e de costas, as duas contas
// dão o mesmo, quadro a quadro; e a folha da mira com lateral=flat, como referência.
// --compare -a e --joints a,b (1.110.0, docs/planos/acertar-uma-pose.md, itens 1 e 2): as vistas de um quadro lado a
// lado (a imagem fica como referência), onde fica cada osso e a distância entre os dois, num quadro, em todos os
// quadros (--frames) e nas vistas paradas, e as mensagens de erro
async function poseCase() {
  console.log(paint('1', '_pose'));
  const lines = [], dir = path.join(OUT, '_pose');
  fs.mkdirSync(dir, { recursive: true });
  const env = Object.assign({}, process.env, { NO_COLOR: '1' });
  const run = (args) => {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env, cwd: ROOT });
    lines.push(`${args.join(' ')}: saída ${r.status}`, ...(r.stdout + r.stderr).split(/\r?\n/).filter((l) => l && !/^Use "weasel/.test(l)).map((l) => l.replace(/^salvo \S+\s+/, 'salvo ').replace(/ · \d+(\.\d+)? (KB|MB)$/, '')), '');
    return r;
  };
  const c = 'test/casos/recorte_forma.weasel', o = (n) => 'test/out/_pose/' + n;
  run([c, '--compare', '-a', 'golpe', '--frame', '2', '--joints', 'braco,escudo', '-o', o('vistas.png')]);
  const img = await loadImage(fs.readFileSync(path.join(dir, 'vistas.png'))), cv = createCanvas(img.width, img.height);
  cv.getContext('2d').drawImage(img, 0, 0);
  run([c, '--compare', '-a', 'golpe_right', '--frame', '4', '-o', o('vistas4.png'), '--quiet']);
  run([c, '-a', 'golpe_right', '--frames', '--joints=braco,escudo', '-o', o('q.png'), '--quiet']);
  run([c, '--compare', '--joints', 'braco', '-o', o('parada.png'), '--quiet']);
  run([c, '-a', 'golpe_down', '--frame', '1', '--joints', 'braco', '-o', o('um.png'), '--quiet']);
  // 1.111.0 (item 3): o --key soma uma key ao quadro, sem mexer no arquivo; na animação das vistas, vale nas geradas
  run([c, '--compare', '-a', 'golpe', '--frame', '2', '--key', 'braco=0,0,-60', '--joints', 'braco', '-o', o('key.png')]);
  run([c, '-a', 'golpe_right', '--frame', '2', '--key', 'braco=0,0,-60', '--joints', 'braco', '-o', o('key1.png')]);
  for (const args of [[c, '-a', 'golpe', '--frame', '2', '--key', 'mao=0,0,10', '-o', o('x.png')], [c, '--key', 'braco=1', '-o', o('x.png')], [c, '-a', 'golpe', '--key', '2 braco=1', '-o', o('x.png')], [c, '-a', 'nada', '--key', 'braco=1', '-o', o('x.png')]]) run(args);
  for (const args of [[c, '--compare', '-a', 'nada', '-o', o('x.png')], [c, '--compare', '-a', 'golpe', '--frame', '9', '-o', o('x.png')], [c, '--joints', 'mao', '-o', o('x.png')], [c, '--joints=mao.d', '-o', o('x.png')]]) run(args);
  // 1.112.0 (item 5): a key … view= (o caso key_vista desenha as imagens) e os avisos de quem a usa no lugar errado
  const base = fs.readFileSync(path.join(CASES, 'recorte_forma.weasel'), 'utf8');
  const warns = (extra) => W.lang.parse(base + extra, { file: 'x' }).errors.filter((e) => /view/.test(e.msg)).map((e) => e.msg).join(' | ') || 'nenhum';
  for (const [what, extra] of [['numa vista que o desenho não tem', 'key 2 view=up braco=0,0,9\n'], ['um nome que não é vista', 'key 2 view=lado braco=0,0,9\n'], ['com uma propriedade', 'key 2 view=down braco.pitch=9\n'], ['numa animação escrita à mão', 'anim golpe_right frames=2 fps=8\nkey 0 view=right braco=0,0,9\n'], ['com a vista escrita à mão', 'key 2 view=down braco=0,0,9\nanim golpe_down frames=2 fps=8\nkey 0 braco=0,0,9\n']]) lines.push(`key view= ${what}: ${warns(extra)}`);
  lines.push(`key view= sem vistas: ${W.lang.parse('canvas 50 50\nbone b pivot=10,10\nrect r 0,0 5,5 bone=b\nanim a frames=2\nkey 0 view=down b=0,0,9\n', { file: 'x' }).errors.map((e) => e.msg).join(' | ')}`, '');
  const kv = W.lang.parse(fs.readFileSync(path.join(CASES, 'key_vista.weasel'), 'utf8'), { file: 'x' });
  const rot = (an, f) => Math.round(W.scene.makePose(kv, an, f).bones.get('braco') ? Math.atan2(W.scene.makePose(kv, an, f).bones.get('braco')[1], W.scene.makePose(kv, an, f).bones.get('braco')[0]) * 180 / Math.PI : NaN);
  lines.push(`key_vista: o giro do braço em golpe_right, quadros 0 a 5: ${[0, 1, 2, 3, 4, 5].map((f) => rot('golpe_right', f)).join(', ')}; em golpe_down (o 3D): ${[0, 2, 4].map((f) => rot('golpe_down', f)).join(', ')}`, '');
  // os braços cruzados: de frente, as mãos trocadas de lado (uma key view=down que as troca) e uma em cima da outra
  const maos = 'canvas 120 110\ngodot root=60,100\nbone corpo pivot=60,100\nbone mD parent=corpo pivot=40,60\nbone mE parent=corpo pivot=80,60\nlayer frente view=down\nrect t 50,40 20,60 bone=corpo\nellipse dm 40,70 5 bone=mD\nellipse em 80,70 5 bone=mE\nlayer lado view=right\nrect tl 52,40 16,60 bone=corpo\nellipse dml 60,70 5 bone=mD\nanim mira frames=2\nkey 0 mD.pitch=0\n';
  fs.writeFileSync(path.join(dir, 'troca.weasel'), maos + 'key 0 view=down mD=50,0 mE=-50,0\n');
  fs.writeFileSync(path.join(dir, 'coluna.weasel'), maos + 'key 0 view=down mD=20,0 mE=-20,10\n');
  run(['test/out/_pose/troca.weasel', '-a', 'mira_down', '--joints', 'mD,mE', '-o', o('troca.png'), '--quiet']);
  run(['test/out/_pose/coluna.weasel', '-a', 'mira_down', '--joints', 'mD,mE', '-o', o('coluna.png'), '--quiet']);
  // 1.113.0 (docs/planos/pose-com-nome.md): o expr na key. O golpe com key 2 expr=ergue (o caso expr_key) sai igual,
  // ponto a ponto, ao golpe com as linhas escritas (o caso key_vista); e os avisos
  const ka = W.lang.parse(fs.readFileSync(path.join(CASES, 'key_vista.weasel'), 'utf8'), { file: 'x' }), kb = W.lang.parse(fs.readFileSync(path.join(CASES, 'expr_key.weasel'), 'utf8'), { file: 'x' });
  let same = 0, all = 0;
  for (const an of ['golpe_down', 'golpe_right']) for (let f = 0; f < 6; f++) {
    const p = X.imageCanvas(ka, an, f, { transparent: true }), q = X.imageCanvas(kb, an, f, { transparent: true });
    all++;
    if (p.toBuffer('image/png').equals(q.toBuffer('image/png'))) same++;
  }
  lines.push(`expr na key: o golpe com key 2 expr=ergue igual ao escrito em ${same} de ${all} quadros; as expressões: ${[...kb.exprs.values()].map((e) => `${e.name} (${e.parts.map((p) => p.view || 'sem view').join(', ')})`).join('; ')}; avisos: ${kb.errors.map((e) => e.msg).join(' | ') || 'nenhum'}`);
  const ew = (extra) => W.lang.parse(base + extra, { file: 'x' }).errors.filter((e) => /expr|express|view/.test(e.msg)).map((e) => e.msg).join(' | ') || 'nenhum';
  for (const [what, extra] of [
    ['a expressão que não existe', 'anim x frames=2\nkey 0 expr=nada\n'],
    ['duas linhas sem view=', 'expr a braco=0,0,9\nexpr a braco=0,0,8\n'],
    ['duas partes da mesma vista', 'expr a view=right braco=0,0,9\nexpr a view=right braco=0,0,8\n'],
    ['uma propriedade na parte de uma vista', 'expr a view=right braco.pitch=9\n'],
    ['uma vista que não existe', 'expr a view=lado braco=0,0,9\n'],
    ['expr= numa key view=', 'expr a braco=0,0,9\nanim x frames=2\nkey 0 view=right expr=a\n'],
  ]) lines.push(`expr: ${what}: ${ew(extra)}`);
  lines.push(`um osso chamado expr: ${W.lang.parse('canvas 50 50\nbone expr pivot=10,10\nrect r 0,0 5,5 bone=expr\nexpr a expr=0,0,9\nanim x frames=2\nkey 0 expr=0,0,5\n', { file: 'x' }).errors.map((e) => e.msg).join(' | ')}`, '');
  run([c, '-a', 'golpe_right', '--frame', '2', '--key', 'expr=nada', '-o', o('x.png')]);
  await check('_pose', 'vistas.png', 'png', cv);
  await check('_pose', 'pose.txt', 'text', lines.join('\n'));
}

async function lateralCase() {
  console.log(paint('1', '_vistas_lateral'));
  const lines = [];
  const src = fs.readFileSync(path.join(EX, 'heroi3d.weasel'), 'utf8').replace(/\r\n/g, '\n') + '\nanim mira frames=4 fps=8 once\nkey 0 bracoD.pitch=0 bracoE.pitch=0\nkey 3 bracoD.pitch=80 bracoD.yaw=50 bracoE.pitch=80 bracoE.yaw=-50\n';
  const parse = (mode) => W.lang.parse(mode ? src.replace('views tilt=30', `views tilt=30 lateral=${mode}`) : src, { file: 'heroi3d.weasel' });
  const S = W.scene, M = W.geom.M, models = { sem: parse(null), tilt: parse('tilt'), flat: parse('flat') };
  for (const k of ['tilt', 'flat']) {
    const m = models[k], out = [];
    for (const L of m.layers.filter((l) => l.view)) {
      const pose = S.makePose(m, `mira_${L.view}`, 3);
      const hand = (b) => { const el = L.items.map((it) => it.el).find((e) => e.bone === b && /^mao/.test(e.name || '')); if (!el) return M.apply(pose.bones.get(b), 81, 112); const g = S.segsBox(S.geometry(m, pose, el).segs); return [g.x + g.w / 2, g.y + g.h / 2]; };
      const d = hand('bracoD'), e = hand('bracoE');
      out.push(`${L.view} ${(Math.round(Math.abs(d[1] - e[1]) * 10) / 10).toFixed(1)}`);
    }
    lines.push(`lateral=${k}: a diferença de altura entre as mãos na mira: ${out.join(' · ')}`);
  }
  lines.push(`avisos: ${[...models.sem.errors, ...models.flat.errors].map((e) => e.msg).join(' | ') || 'nenhum'}`);
  const px = (m, a, f) => X.imageCanvas(m, a, f, {}).getContext('2d').getImageData(0, 0, 160, 160).data;
  const same = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  let semIgual = 0, frenteIgual = 0, total = 0, frente = 0;
  for (const an of models.sem.anims) for (let f = 0; f < an.frames; f++) {
    total++;
    if (same(px(models.sem, an.name, f), px(models.tilt, an.name, f))) semIgual++;
    if (/_(down|up)$/.test(an.name)) { frente++; if (same(px(models.tilt, an.name, f), px(models.flat, an.name, f))) frenteIgual++; }
  }
  lines.push(`sem a palavra, igual a lateral=tilt: ${semIgual} de ${total} quadros; de frente e de costas, lateral=flat igual a lateral=tilt: ${frenteIgual} de ${frente} quadros`);
  lines.push(`--info: ${(spawnSync(process.execPath, [CLI, '-e', 'canvas 40 40;views lateral=flat;layer a view=down;bone b pivot=20,30;rect r 10,10 20,20 bone=b', '--info'], { encoding: 'utf8' }).stdout.split(/\r?\n/).find((l) => l.startsWith('vistas')) || '?')}`);
  lines.push(`lateral= errado: ${W.lang.parse('canvas 40 40\nviews lateral=torto\nlayer a view=down\nrect r 0,0 5,5', { file: 'x' }).errors.map((e) => `${e.level}: ${e.msg}`).join(' | ')}`);
  await check('_vistas_lateral', 'lateral.txt', 'text', lines.join('\n') + '\n');
  await check('_vistas_lateral', 'mira_flat.png', 'png', X.sheetCanvas(models.flat, models.flat.anims.filter((a) => a.viewOf === 'mira').map((a) => a.name), { scale: 1, transparent: false, trim: true, margin: 6, layout: 'grid', cols: 0, padding: 2 }).canvas);
}

// Uma camada hidden nas três vistas (o que só uma variante mostra, como a armadura) não muda o desenho base: as medidas
// das vistas (a profundidade, a grossura, para onde o osso aponta, o chão, a ordem que troca) e todos os quadros das
// animações geradas saem iguais aos do guarda sem a camada (exemplos/guarda3d.weasel), e a cabeça com turns não ganha
// cópias da camada escondida numa camada que aparece. Com a variante que mostra a camada, ela aparece (etapa 1 de
// docs/planos/personagem-com-equipamento.md).
async function hiddenViewCase() {
  console.log(paint('1', '_vistas_escondida'));
  const lines = [];
  const base = fs.readFileSync(path.join(EX, 'guarda3d.weasel'), 'utf8').replace(/\r\n/g, '\n');
  const extra = [
    '',
    '# a armadura: só a variante armado mostra (as peças grandes mudariam a grossura, o chão e a ordem)',
    'layer armadura view=down hidden',
    'ellipse armOmbro 97,90 24,12 c=#888888 bone=bracoE',
    'ellipse armElmo 80,60 30,16 c=#888888 bone=cabeca',
    'ellipse armBota 73,214 16,8 c=#888888 bone=pernaD',
    'layer armaduraL view=right hidden',
    'ellipse armElmoL 84,60 30,16 c=#888888 bone=cabeca',
    'variant armado show=armadura,armaduraL',
  ].join('\n') + '\n';
  const parse = (src, variant) => W.lang.parse(src, { file: 'guarda3d.weasel', variant: variant || null });
  const mA = parse(base), mB = parse(base + extra), mV = parse(base + extra, 'armado');
  const errs = (m) => m.errors.map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`).join(' | ') || 'nenhum';
  lines.push(`avisos: sem a camada ${errs(mA)} · com a camada ${errs(mB)}`);
  const map = (mp) => JSON.stringify([...mp]);
  for (const [what, f] of [['profundidade', (m) => map(m.views.depth)], ['grossura', (m) => map(m.views.thick)], ['aponta', (m) => map(m.views.aim)], ['ordem troca', (m) => JSON.stringify(m.views.swaps)], ['chão', (m) => map(m.views.ground)]]) {
    const cmp = (m) => (f(mA) === f(m) ? 'igual' : `MUDOU (${f(mA)} → ${f(m)})`);
    lines.push(`${what}: com a camada ${cmp(mB)} · com a variante armado ${cmp(mV)}`);
  }
  const clones = (m) => m.elements.filter((e) => e.vclone && e.vclone.of.layer.ownHidden && !e.layer.ownHidden).map((e) => `${e.vclone.of.name} em ${e.layer.name}`);
  const inHidden = mB.elements.filter((e) => e.vclone && e.layer.ownHidden).map((e) => `${e.vclone.of.name} em ${e.layer.name} (${e.vclone.view})`);
  lines.push(`cópias do turns da camada escondida numa camada que aparece: ${clones(mB).join(', ') || 'nenhuma'}; com a variante: ${clones(mV).join(', ') || 'nenhuma'}`);
  lines.push(`cópias do turns dentro das camadas escondidas: ${inHidden.join(', ') || 'nenhuma'}`);
  const px = (m, a, f) => X.imageCanvas(m, a, f, {}).getContext('2d').getImageData(0, 0, 160, 240).data;
  let frames = 0, changed = 0, shown = 0;
  for (const an of mA.anims) {
    if (!mB.anims.some((b) => b.name === an.name)) { lines.push(`a animação ${an.name} sumiu com a camada`); continue; }
    for (let f = 0; f < an.frames; f++) {
      const a = px(mA, an.name, f), b = px(mB, an.name, f), v = px(mV, an.name, f);
      let same = true, other = false;
      for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) same = false; if (a[i] !== v[i]) other = true; }
      frames++;
      if (!same) changed++;
      if (other) shown++;
    }
  }
  lines.push(`quadros das ${mA.anims.length} animações: ${changed} de ${frames} mudaram com a camada escondida; com a variante armado, a armadura aparece em ${shown}`);
  // 1.101.1 (docs/planos/variantes-no-jogo.md, item 1): formas hidden numa camada que aparece, soltas e dentro de um
  // def posto com use … bone=, também não mudam o desenho base: a ponta do osso, o chão e a ordem ficam sem elas
  const front = base.indexOf('layer frente view=down'), cut = base.indexOf('\n', front) + 1;
  const forms = {
    'uma arma hidden comprida no braço': 'shape arma c=#888 hidden bone=bracoE : 97,84 99,84 99,200 97,200',
    'uma luva hidden pequena no braço': 'ellipse luva2 97,120 6 c=#888 hidden bone=bracoE',
    'um def só com formas hidden, num use com bone=': 'use rifle 95,84 bone=bracoE',
  };
  for (const [what, line] of Object.entries(forms)) {
    const srcF = base.replace('layer frente view=down', 'def rifle\n  shape cano c=#888 hidden : 0,0 4,0 4,110 0,110\nend\nlayer frente view=down').slice(0, cut + 'def rifle\n  shape cano c=#888 hidden : 0,0 4,0 4,110 0,110\nend\n'.length) + line + '\n' + base.slice(cut);
    const mF = parse(srcF);
    let n = 0;
    for (const an of mA.anims) for (let f = 0; f < an.frames; f++) { const a = px(mA, an.name, f), b = px(mF, an.name, f); for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { n++; break; } }
    const eq = (k) => (map(mA.views[k]) === map(mF.views[k]) ? 'igual' : 'MUDOU');
    lines.push(`${what}: grossura ${eq('thick')}, chão ${eq('ground')}, ordem troca ${JSON.stringify(mA.views.swaps) === JSON.stringify(mF.views.swaps) ? 'igual' : 'MUDOU'}; ${n} de ${frames} quadros mudaram; avisos ${errs(mF)}`);
  }
  await check('_vistas_escondida', 'escondida.txt', 'text', lines.join('\n') + '\n');
}

// Três vistas (js/views.js, etapa 1a de docs/planos/tres-vistas.md): (1) a vista principal de uma animação sem
// osso.z= é a animação 2D de sempre, pixel a pixel (exemplos/furao3d.weasel contra o mesmo furão só com a frente e
// only=); (2) com os dois lados desenhados, o Godot não espelha nada (test/casos/vistas.weasel), e com só o direito,
// o _left sai espelhado; (3) o sway= gira em volta do lugar do osso em cada vista (a mão não sai do lugar); (4) uma
// animação escrita à mão numa vista (walk_up) gira em volta do lugar do osso nessa vista e conta como walk (only=).
async function viewsCase() {
  console.log(paint('1', '_vistas'));
  const lines = [];
  const furao = fs.readFileSync(path.join(EX, 'furao3d.weasel'), 'utf8').replace(/\r\n/g, '\n');
  const m3 = W.lang.parse(furao, { file: 'furao3d.weasel' });
  // o mesmo furão em 2D: só a camada da frente (only=idle,pose), sem views, sem as outras vistas e sem o walk (osso.z=)
  const cut = (src, from, to) => src.slice(0, src.indexOf(from)) + src.slice(src.indexOf(to));
  const flatOf = (src) => { const s = cut(src, 'layer costas view=up', '# ---------- o jogo'); return s.slice(0, s.indexOf('# anda:')).replace('views tilt=30\n', '').replace('layer frente view=down', 'layer frente only=idle,pose').replace(/ side=\d+/g, ''); };
  // sem escala, a vista principal é a animação 2D pixel a pixel
  const noScale = (src) => src.replace('corpo=0,1.5,0,1.03,0.97', 'corpo=0,1.5');
  const m3s = W.lang.parse(noScale(furao), { file: 'furao3d.weasel' }), m2s = W.lang.parse(flatOf(noScale(furao)), { file: 'furao2d.weasel' });
  let diff = 0;
  for (let f = 0; f < 8; f++) {
    const a = X.imageCanvas(m3s, 'idle_down', f, {}).getContext('2d').getImageData(0, 0, 160, 160).data, b = X.imageCanvas(m2s, 'idle', f, {}).getContext('2d').getImageData(0, 0, 160, 160).data;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) { diff++; break; }
  }
  lines.push(`idle_down sem escala contra o 2D: ${diff ? `${diff} quadro(s) diferente(s)` : 'iguais nos 8 quadros'}; avisos do 2D: ${m2s.errors.length}`);
  // com a escala do corpo, a profundidade estica junto (a cauda, 22 px atrás, sobe um pouco de frente)
  const m2 = W.lang.parse(flatOf(furao), { file: 'furao2d.weasel' });
  let most = 0, who = '';
  for (let f = 0; f < 8; f++) {
    const a = W.scene.makePose(m3, 'idle_down', f).bones, b = W.scene.makePose(m2, 'idle', f).bones;
    for (const [n, bn] of m2.bones) {
      const p = W.geom.M.apply(a.get(n), bn.pivot[0], bn.pivot[1]), q = W.geom.M.apply(b.get(n), bn.pivot[0], bn.pivot[1]), d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d > most + 1e-9) { most = d; who = `${n}, quadro ${f}`; }
    }
  }
  lines.push(`idle_down com escala contra o 2D: no máximo ${most.toFixed(2)} px (${who})`);
  // o Godot: o que sai espelhado
  const two = load(path.join(CASES, 'vistas.weasel'));
  const flips = (m) => W.godot.playerAnims(m, true).filter((p) => p.flip).map((p) => p.name);
  lines.push(`Godot com os dois lados: ${W.godot.playerAnims(two, true).map((p) => p.name).filter((n) => !n.startsWith('para_')).join(' ')} · espelhadas: ${flips(two).join(' ') || 'nenhuma'}`);
  lines.push(`Godot só com o direito: espelhadas ${flips(m3).join(' ') || 'nenhuma'}`);
  // o sway= e a animação escrita à mão
  const src = (sway) => [
    'canvas 120 120', 'godot root=60,100', 'bone corpo pivot=60,100', `bone mao parent=corpo pivot=80,80${sway ? ' sway=10,1' : ''}`,
    'layer frente view=down', 'ellipse tronco 60,80 14,20 bone=corpo', 'ellipse maoF 80,80 5 bone=mao',
    'layer lado view=right', 'ellipse troncoL 60,80 10,20 bone=corpo', 'ellipse maoL 66,80 5 bone=mao',
    'layer costas view=up', 'ellipse troncoC 60,80 14,20 bone=corpo', 'ellipse maoC 40,80 5 bone=mao',
    'box golpe hit rect 76,76 8,8 bone=mao only=walk', 'point mira 84,80 bone=mao',
    'anim walk frames=4 fps=8', 'key 0 mao=0,0 mao.z=8', 'key 2 mao=0,-4 mao.z=-8', 'key 4 mao=0,0 mao.z=8',
    'anim walk_up frames=4 fps=8', 'key 0 mao=0,0,0', 'key 2 mao=0,0,40', 'key 4 mao=0,0,0',
  ].join('\n');
  const hand = (m) => {
    const out = [];
    for (const n of ['walk_down', 'walk_right', 'walk_up']) for (let f = 0; f < 4; f++) {
      const P = W.scene.makePose(m, n, f), a = m.animMap.get(n), b = m.bones.get('mao'), o = a.voff ? a.voff.get('mao') : [0, 0];
      out.push(W.geom.M.apply(P.bones.get('mao'), b.pivot[0] + o[0], b.pivot[1] + o[1]).map((x) => (Math.round(x * 100) / 100).toString()).join(','));
    }
    return out;
  };
  const ms = W.lang.parse(src(true), { file: 's.weasel' }), mn = W.lang.parse(src(false), { file: 's.weasel' });
  const hs = hand(ms), hn = hand(mn);
  lines.push(`a mão (walk_down, walk_right, walk_up): ${hs.join(' ')}`);
  lines.push(`com sway= e sem: ${hs.every((x, i) => x === hn[i]) ? 'no mesmo lugar' : 'DIFERENTE'}`);
  const box = (n, f) => { const q = W.scene.boxState(ms, W.scene.makePose(ms, n, f), ms.boxes.get('golpe')); return `${q.on ? 'ligada' : 'desligada'} em ${Math.round(q.cx)},${Math.round(q.cy)}`; };
  const pt = (n, f) => { const q = W.scene.pointState(ms, W.scene.makePose(ms, n, f), ms.points.get('mira')); return `${Math.round(q.x)},${Math.round(q.y)}`; };
  lines.push(`caixa golpe (only=walk): walk_down#2 ${box('walk_down', 2)} · walk_right#2 ${box('walk_right', 2)} · walk_up#2 ${box('walk_up', 2)}`);
  lines.push(`ponto mira: walk_down#2 ${pt('walk_down', 2)} · walk_right#2 ${pt('walk_right', 2)} · walk_up#2 ${pt('walk_up', 2)}`);
  lines.push(`a ordem em walk_down: ${[0, 1, 2, 3].map((f) => { const L = ms.layerMap.get('frente'); return W.scene.orderItems(L.items, W.scene.makePose(ms, 'walk_down', f)).map((it) => it.el.name).join('<'); }).join(' · ')}`);
  lines.push(`avisos: ${ms.errors.map((e) => `[l${e.line + 1}] ${e.msg}`).join(' | ') || '—'}`);
  // etapa 1b: (5) o pitch da espada no attack do furão, em cada vista (a lâmina no quadro 2); (6) a escala das keys
  // geradas fica positiva (entre os quadros a espada gira, e não some), também na transição para o idle; (7) o skew
  // do Bone2D no Godot (rig=bones) refaz a matriz do Weasel
  const S = W.scene;
  const blade = (mm, n, f, el) => { const bb = S.segsBox(S.geometry(mm, S.makePose(mm, n, f), mm.elements.find((e) => e.name === el)).segs); return [bb.x, bb.y, bb.x + bb.w, bb.y + bb.h].map(Math.round).join(','); };
  lines.push(`attack, quadro 2, a lâmina: down ${blade(m3, 'attack_down', 2, 'laminaF')} · right ${blade(m3, 'attack_right', 2, 'laminaL')} · up ${blade(m3, 'attack_up', 2, 'laminaC')}`);
  const mt = W.lang.parse(furao + '\nanim para from=attack to=idle frames=2\n', { file: 'furao3d.weasel' });
  const least = (mm, names, bone) => Math.min(...names.map((n) => { const a = mm.animMap.get(n); let lo = Infinity; for (let f = 0; f < a.frames * 4; f++) { const mx = S.makePose(mm, n, f / 4).bones.get(bone); lo = Math.min(lo, Math.hypot(mx[0], mx[1])); } return lo; }));
  const minSx = (mm, n, bone) => Math.min(...mm.animMap.get(n).tracks.get(bone).map((k) => k.v[3])).toFixed(2);
  lines.push(`attack, a menor escala x da espada nas keys: down ${minSx(m3, 'attack_down', 'espada')} · right ${minSx(m3, 'attack_right', 'espada')} · up ${minSx(m3, 'attack_up', 'espada')}`);
  lines.push(`o comprimento da espada a cada 1/4 de quadro (attack e a transição para o idle): no mínimo ${least(mt, ['attack_down', 'attack_right', 'attack_up', ...mt.anims.filter((a) => a.name.startsWith('para_')).map((a) => a.name)], 'espada').toFixed(2)}`);
  const gd = load(path.join(CASES, 'vistas_giro.weasel'));
  let worst = 0, sheared = 0;
  for (const a of gd.anims) for (const [, tr] of a.tracks) for (const k of tr) {
    const v = k.v;
    if (!v[5]) continue;
    sheared++;
    const r = (v[2] * Math.PI) / 180, sg = v[4] < 0 ? -1 : 1, sy = sg * Math.hypot(v[5], v[4]), sk = Math.atan2(-v[5] * sg, v[4] * sg);
    const godot = [Math.cos(r) * v[3], Math.sin(r) * v[3], -Math.sin(r + sk) * sy, Math.cos(r + sk) * sy], weasel = W.geom.M.mul(W.geom.M.rotate(v[2]), [v[3], 0, v[5], v[4], 0, 0]);
    for (let i = 0; i < 4; i++) worst = Math.max(worst, Math.abs(godot[i] - weasel[i]));
  }
  lines.push(`skew no Godot contra a matriz do Weasel (vistas_giro, ${sheared} keys inclinadas): erro máximo ${worst < 1e-9 ? 'menos de 1e-9' : worst.toExponential(2)}`);
  // (8) shorten= no bone (1.80.0): o comprimento da lâmina no attack (o diâmetro da forma, contra o quadro 0), a cada
  // 1/4 de quadro. Sem shorten=, de 10% a 1,4 vez; off, o tamanho do desenho; 0.6 e 0.6,1.2, os limites do osso
  const diam = (mm, n, f, el) => {
    const P = [];
    for (const sg of S.geometry(mm, S.makePose(mm, n, f), mm.elements.find((e) => e.name === el)).segs) for (let i = 0; i + 1 < sg.length; i += 2) if (typeof sg[i] === 'number') P.push([sg[i], sg[i + 1]]);
    let d = 0;
    for (const a of P) for (const b of P) d = Math.max(d, Math.hypot(a[0] - b[0], a[1] - b[1]));
    return d;
  };
  for (const sh of ['', ' shorten=off', ' shorten=0.6', ' shorten=0.6,1.2']) {
    const mm = W.lang.parse(furao.replace(/^(bone espada[^\n]*)/m, '$1' + sh), { file: 'furao3d.weasel' });
    lines.push(`a lâmina no attack, ${sh ? sh.trim() : 'sem shorten='}: ${[['attack_down', 'laminaF'], ['attack_right', 'laminaL'], ['attack_up', 'laminaC']].map(([n, el]) => {
      const rest = diam(mm, n, 0, el);
      let lo = Infinity, hi = 0;
      for (let f = 0; f < mm.animMap.get(n).frames * 4; f++) { const r = diam(mm, n, f / 4, el) / rest; lo = Math.min(lo, r); hi = Math.max(hi, r); }
      return `${n.slice(7)} ${lo.toFixed(2)}…${hi.toFixed(2)}`;
    }).join(' · ')}${mm.errors.length ? ` (avisos: ${mm.errors.length})` : ''}`);
  }
  // (9) a junta desenhada (1.81.0): a cabeça e a orelha desenhadas 10 px mais altas de lado e 3 à direita e 6 acima de
  // costas, com side=x,y e back=x,y. Girando (o corpo gira, estica e anda; a cabeça e a orelha com pitch e yaw), a
  // fresta em cada junta (onde o filho põe a junta dele, menos onde o pai a leva) fica a mesma do desenho alinhado;
  // sem o y, as peças giram em volta do ponto errado. Parado, as peças ficam onde foram desenhadas.
  const juntaSrc = (dy, bx, by, withY) => [
    'canvas 120 120', 'godot root=60,110', 'views tilt=30',
    'bone corpo pivot=60,110 tip=60,70',
    `bone cabeca parent=corpo pivot=60,72 tip=60,40 side=64${withY ? `,${72 + dy} back=${60 + bx},${72 + by}` : ''}`,
    `bone orelha parent=cabeca pivot=52,44 tip=48,30 side=58${withY ? `,${44 + dy} back=${68 + bx},${44 + by}` : ''}`,
    'layer frente view=down', 'ellipse corpoF 60,88 20,18 bone=corpo', 'ellipse cabecaF 60,56 17,15 bone=cabeca', 'ellipse orelhaF 50,38 5,8 bone=orelha',
    'layer lado view=right', 'ellipse corpoL 60,88 17,18 bone=corpo', `ellipse cabecaL 64,${56 + dy} 15,15 bone=cabeca`, `ellipse orelhaL 58,${38 + dy} 5,8 bone=orelha`,
    'layer costas view=up', 'ellipse corpoC 60,88 20,18 bone=corpo', `ellipse cabecaC ${60 + bx},${56 + by} 17,15 bone=cabeca`, `ellipse orelhaC ${70 + bx},${38 + by} 5,8 bone=orelha`,
    'anim walk frames=4 fps=8',
    'key 0 corpo=0,0,0 corpo.z=0 cabeca=0,0,0 cabeca.pitch=0 cabeca.yaw=0 orelha=0,0,0 orelha.pitch=0 orelha.yaw=0',
    'key 2 corpo=0,-3,12,1.05,0.95 corpo.z=6 cabeca=0,0,-15 cabeca.pitch=-30 cabeca.yaw=25 orelha.pitch=40 orelha.yaw=-20',
    'key 4 corpo=0,0,0 corpo.z=0 cabeca=0,0,0 cabeca.pitch=0 cabeca.yaw=0 orelha=0,0,0 orelha.pitch=0 orelha.yaw=0',
  ].join('\n');
  const mA = W.lang.parse(juntaSrc(0, 0, 0, false), { file: 'junta.weasel' }), mB = W.lang.parse(juntaSrc(-10, 3, -6, true), { file: 'junta.weasel' }), mC = W.lang.parse(juntaSrc(-10, 3, -6, false), { file: 'junta.weasel' });
  // J: a junta desenhada do filho (a do mB, nos dois desenhados mais altos; sem o y, as peças se encontram ali)
  const gapOf = (mm, mj, n, f, child, parent) => {
    const P = S.makePose(mm, n, f), o = mj.animMap.get(n).voff.get(child), b = mm.bones.get(child), J = [b.pivot[0] + o[0], b.pivot[1] + o[1]];
    const p = W.geom.M.apply(P.bones.get(child), J[0], J[1]), q = W.geom.M.apply(P.bones.get(parent), J[0], J[1]);
    return [p[0] - q[0], p[1] - q[1]];
  };
  const gapDiff = (mm, mj) => {
    let most = 0, open = 0;
    for (const n of ['walk_right', 'walk_up']) for (let f = 0; f <= 16; f++) for (const [c, p] of [['cabeca', 'corpo'], ['orelha', 'cabeca']]) {
      const a = gapOf(mA, mA, n, f / 4, c, p), b = gapOf(mm, mj, n, f / 4, c, p);
      most = Math.max(most, Math.hypot(a[0] - b[0], a[1] - b[1]));
      open = Math.max(open, Math.hypot(a[0], a[1]));
    }
    return { most, open };
  };
  const gB = gapDiff(mB, mB), gC = gapDiff(mC, mB);
  lines.push(`junta desenhada, a fresta no pescoço e na orelha contra a do desenho alinhado (walk_right e walk_up, a cada 1/4 de quadro): com side=x,y e back=x,y ${gB.most < 1e-6 ? 'a mesma' : `até ${gB.most.toFixed(3)} px a mais`} (a do 3D chega a ${gB.open.toFixed(2)} px); sem o y, até ${gC.most.toFixed(1)} px a mais`);
  const center = (mm, n, el) => { const bb = S.segsBox(S.geometry(mm, S.makePose(mm, n, 0), mm.elements.find((e) => e.name === el)).segs); return `${Math.round((bb.x + bb.w / 2) * 100) / 100},${Math.round((bb.y + bb.h / 2) * 100) / 100}`; };
  lines.push(`junta desenhada, parado (quadro 0): cabecaL ${center(mB, 'walk_right', 'cabecaL')} · orelhaL ${center(mB, 'walk_right', 'orelhaL')} · cabecaC ${center(mB, 'walk_up', 'cabecaC')} · orelhaC ${center(mB, 'walk_up', 'orelhaC')}`);
  lines.push(`junta desenhada, o --info: ${mB.views.joints.map((j) => `${j.bone} ${j.view} ${j.dx},${j.dy}`).join(' · ')}; avisos com o y: ${mB.errors.length}; sem o y: ${mC.errors.map((e) => `[l${e.line + 1}] ${e.msg.slice(0, 50)}…`).join(' | ') || '—'}`);
  const px = (cv, x, y) => [...cv.getContext('2d').getImageData(x, y, 1, 1).data.slice(0, 3)].join(',');
  lines.push(`--joints: o pescoço de lado (64,62) ${px(X.imageCanvas(mB, 'walk_right', 0, { joints: true }), 64, 62)}, o corpo (60,110) ${px(X.imageCanvas(mB, 'walk_right', 0, { joints: true }), 60, 110)}; sem --joints, o pescoço ${px(X.imageCanvas(mB, 'walk_right', 0, {}), 64, 62)}`);
  // (10) a Comparar vistas (V.compare e o --compare): com o y, a junta desenhada; sem ele, a pista pelas peças
  // (o lugar do pivô na caixa da frente, levado para a caixa da vista) acha os 10 px de lado e os 6 (e 3 em x) de costas
  const cmpLine = (mm, v) => mm.views.compare(v).filter((r) => r.drawn || r.est).map((r) => `${r.bone} ${r.drawn ? 'desenhada' : 'pelas peças'} ${Math.round(r.dy * 10) / 10}${v === 'up' ? ` (x ${Math.round(r.dx * 10) / 10})` : ''}`).join(' · ');
  lines.push(`comparar, com o y: right ${cmpLine(mB, 'right')} | up ${cmpLine(mB, 'up')}`);
  lines.push(`comparar, sem o y: right ${cmpLine(mC, 'right')} | up ${cmpLine(mC, 'up')}`);
  const shown = (v) => ['frente', 'lado', 'costas'].filter((n) => S.layerVisible(mC.layerMap.get(n), mC.views.restPose(v), {})).join(',');
  lines.push(`comparar, as camadas à mostra na pose parada: down ${shown('down')} · right ${shown('right')} · up ${shown('up')}`);
  await check('_vistas', 'comparar.png', 'png', X.compareCanvas(mC, ['down', 'right', 'up'], {}));
  await check('_vistas', 'vistas.txt', 'text', lines.join('\n') + '\n');
}

// Testar giro do editor: scene.spinPose() gira ossos na pose parada, só na tela (test/casos/pinos.weasel, com um ik
// de pé no chão e um de braço com alvo). Sem giro, é a pose parada; girando o corpo, o pé fica no chão e o braço vai
// atrás do alvo (girando para cima, o quadril sobe além do alcance e o pé sai do chão); na raiz e no meio de um ik, a
// perna fica onde o ik manda e só o pé gira junto (o editor nem deixa girar esses dois); o giro da ponta gira só a ponta.
async function spinCase() {
  console.log(paint('1', '_giro'));
  const m = load(path.join(CASES, 'pinos.weasel')), S = W.scene, r1 = (v) => Math.round(v * 10) / 10;
  const ap = (mm, p) => [mm[0] * p[0] + mm[2] * p[1] + mm[4], mm[1] * p[0] + mm[3] * p[1] + mm[5]];
  const at = (pose, n) => ap(pose.bones.get(n), m.bones.get(n).pivot).map(r1).join(',');
  const ang = (pose, n) => { const mm = pose.bones.get(n); return r1((Math.atan2(mm[1], mm[0]) * 180) / Math.PI); };
  const box = (pose, name) => { const el = m.elements.find((e) => e.name === name), bb = S.segsBox(S.geometry(m, pose, el).segs); return [bb.x, bb.y, bb.x + bb.w, bb.y + bb.h].map(Math.round).join(','); };
  const rest = S.makePose(m, null, 0), lines = [];
  const same = (a, b) => [...m.bones.keys()].every((n) => a.bones.get(n).every((v, k) => Math.abs(v - b.bones.get(n)[k]) < 1e-9));
  lines.push(`sem giro, igual à pose parada: ${same(S.spinPose(m, new Map()), rest) && same(S.spinPose(m, null), rest)}`);
  for (const [what, spins] of [
    ['parada', []],
    ['corpo 30', [['corpo', 30]]],
    ['corpo -25', [['corpo', -25]]],
    ['coxa 40 (raiz do ik)', [['coxa', 40]]],
    ['canela 40 (meio do ik)', [['canela', 40]]],
    ['pe -40 (ponta do ik)', [['pe', -40]]],
    ['alvo 90 (o alvo gira no pivô)', [['alvo', 90]]],
    ['corpo 30 e pe -40', [['corpo', 30], ['pe', -40]]],
  ]) {
    const p = S.spinPose(m, new Map(spins));
    lines.push(`${what}: ${['corpo', 'coxa', 'canela', 'pe', 'ombro', 'cotovelo', 'mao'].map((n) => `${n} ${at(p, n)}`).join(' · ')} · giro do pe ${ang(p, 'pe')} · bicho ${box(p, 'bicho')} · braco ${box(p, 'braco')}`);
  }
  await check('_giro', 'giro.txt', 'text', lines.join('\n') + '\n');
}

// speed=auto (test/casos/velocidade.weasel): os avisos (mais rápido que 3× a passada, andar com uma animação sem feet=)
// e os erros, o quadro da animação de cada ator ao longo do plano (reto, acelerando e parando, de ré, no morro, no
// teto, sem passada e ligado no meio) e o pé no chão: com o ator a 2× a passada, ele fica parado no palco com
// speed=auto e escorrega com speed=1.
async function speedCase() {
  console.log(paint('1', '_velocidade'));
  const src = fs.readFileSync(path.join(CASES, 'velocidade.weasel'), 'utf8');
  const parse = (t) => W.lang.parse(t, { file: 'velocidade.weasel', resolve: resolver(CASES) });
  const msgs = (t) => parse(t).errors.map((e) => `${e.level} linha ${e.line + 1}: ${e.msg}`);
  const lines = [`o arquivo: ${msgs(src).join(' | ') || 'nenhum aviso'}`];
  for (const [what, a, b] of [
    ['f parado (sem feet=, sem andar: sem aviso)', 'at 3s f.x=200 ease=linear', 'at 3s f.opacity=1'],
    ['e sem o disparo', 'at 1.5s e.x=400 ease=linear', 'at 1.5s e.x=130 ease=linear'],
    ['speed= errado', 'scale=0.3 anim=anda_right speed=auto\nactor b', 'scale=0.3 anim=anda_right speed=rapido\nactor b'],
    ['lag=auto na câmera', 'at 1s g.speed=auto', 'at 1s camera.lag=auto'],
    ['o disparo depois de ligar o auto no at', 'at 3s g.x=175 ease=linear', 'at 2s g.x=175 ease=linear\nat 2.5s g.x=470 ease=linear'],
    ['dois shots (o aviso diz qual)', 'film fps=12 dur=3s', 'film fps=12\nshot dois dur=1s\nshot um dur=3s'],
  ]) lines.push(`${what}: ${msgs(src.replace(a, b)).join(' | ') || 'nenhum aviso'}`);

  const m = parse(src), sh = m.film.shots[0], r2 = (v) => Math.round(v * 100) / 100;
  for (const n of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
    const ac = sh.actorMap.get(n);
    lines.push(`${n}: ${[0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3].map((t) => { const q = W.film.actorState(sh, ac, t); return `${t}s #${q.animFrame}`; }).join(' · ')}`);
  }
  // o pé no chão: com a a 72 px/s (2× a passada de 36 px/s no palco), quanto o pé que está no chão nos dois quadros
  // seguidos anda no palco, no máximo
  const slip = (txt) => {
    const mm = parse(txt), tl = W.film.timeline(mm);
    let max = 0, pairs = 0, prev = null;
    for (let fr = 0; fr < tl.frames; fr++) {
      const w = W.film.frameState(mm, fr).who.find((x) => x.ac && x.ac.name === 'a'), g = W.scene.gait(w.model, w.model.animMap.get(w.anim));
      const feet = g.feet.map((ft) => { const p = W.scene.pointState(w.model, w.pose, w.model.points.get(ft.name)); return { on: ft.on[w.animFrame], x: W.geom.M.apply(w.mat, p.x, p.y)[0] }; });
      if (prev) feet.forEach((ft, k) => { if (ft.on && prev[k].on) { pairs++; max = Math.max(max, Math.abs(ft.x - prev[k].x)); } });
      prev = feet;
    }
    return `${r2(max)} px (${pairs} pares de quadros com o pé no chão)`;
  };
  const fast = src.replace('at 3s a.x=175 ease=linear', 'at 3s a.x=256 ease=linear');
  lines.push(`pé no chão, a a 2× a passada: com speed=auto anda ${slip(fast)}; com speed=1, ${slip(fast.replace('scale=0.3 anim=anda_right speed=auto\nactor b', 'scale=0.3 anim=anda_right\nactor b'))}`);
  await check('_velocidade', 'velocidade.txt', 'text', lines.join('\n') + '\n');
}

// Os avisos da 1.67.13 (docs/planos/problemas-achados.md, seções 3 e 4): o que cada caso diz, e que o aviso não
// muda a imagem (com a opção avisada e sem ela, todos os quadros da primeira animação saem iguais, byte a byte).
// Os de include não avisam: trocar o finish, o let ou o ambient do outro arquivo é de propósito.
async function warnCase() {
  console.log(paint('1', '_avisos'));
  const C = 'canvas 200 120 bg=#406080\n', F = 'film fps=12 dur=2s\n';
  const base = 'palette pele=#f0c090 line=#000000\nambient c=#ffffff power=0.6\nlight l point 30,30 power=2\n';
  const inc = { 'base.weasel': 'finish game\nlet r=10\nambient c=#ff0000 power=0.2\npalette pele=#f0c090\n' };
  const V3 = 'canvas 120 120\ngodot root=60,100\nbone corpo pivot=60,100\nbone mao parent=corpo pivot=80,80\n';
  const cases = [
    ['osso.z sem vistas', C + 'bone b pivot=50,50\nanim a frames=2\nkey 0 b.z=4'],
    ['views sem view=', C + 'views tilt=20\nellipse e 50,50 5'],
    ['view= com only=, angle= fora da diagonal e vista desconhecida', V3 + 'layer f view=down only=a\nellipse t 60,80 14,20 bone=corpo\nlayer c view=up angle=30\nellipse tc 60,80 14,20 bone=corpo\nlayer x view=frente\nellipse tx 60,80 4\nanim a frames=2'],
    ['vistas: costas trocadas, alturas e pé afundando', V3 + 'layer f view=down\nellipse t 60,80 14,20 bone=corpo\nellipse m 80,80 5 bone=mao\nlayer l view=right\nellipse tl 60,95 10,20 bone=corpo\nellipse ml 66,80 5 bone=mao\nlayer c view=up\nellipse tc 60,80 14,20 bone=corpo\nellipse mc 78,80 5 bone=mao\nanim a frames=2\nkey 1 corpo=0,4'],
    ['vistas: sem a principal', 'canvas 120 120\nbone corpo pivot=60,100\nlayer c view=up\nellipse tc 60,80 14,20 bone=corpo\nanim a frames=2\nkey 1 corpo=0,0,20'],
    ['vistas: o giro e o ik', V3 + 'layer f view=down\nellipse t 60,80 14,20 bone=corpo\nellipse m 80,80 5 bone=mao\nlayer l view=right\nellipse tl 60,80 10,20 bone=corpo\nellipse ml 66,80 5 bone=mao\nbone dedo parent=mao pivot=88,80\nbone unha parent=dedo pivot=94,80\nbone alvo pivot=92,70\nik dedo bones=mao,dedo,unha target=alvo\nanim a frames=2\nkey 1 mao=0,0,20'],
    ['vistas: o 3D numa animação escrita à mão', V3 + 'layer f view=down\nellipse t 60,80 14,20 bone=corpo\nellipse m 80,80 5 bone=mao\nlayer l view=right\nellipse tl 60,80 10,20 bone=corpo\nellipse ml 66,80 5 bone=mao\nanim a_right frames=2\nkey 1 mao.pitch=30 mao.z=4 corpo.yaw=10'],
    ['vistas: side=x,y e back= num jogo de plataforma', 'canvas 120 120\ngodot root=60,100\nbone corpo pivot=60,100 side=60,90 back=60,90\nlayer r view=right\nellipse tr 60,80 10,20 bone=corpo\nanim a frames=2\nkey 1 corpo=0,0,10', 'canvas 120 120\ngodot root=60,100\nbone corpo pivot=60,100 side=60\nlayer r view=right\nellipse tr 60,80 10,20 bone=corpo\nanim a frames=2\nkey 1 corpo=0,0,10'],
    ['vistas: back= sem a vista de costas', 'canvas 120 120\ngodot root=60,100\nbone corpo pivot=60,100\nbone mao parent=corpo pivot=80,80 back=40,76\nlayer f view=down\nellipse t 60,80 14,20 bone=corpo\nellipse m 80,80 5 bone=mao\nlayer l view=right\nellipse tl 60,80 10,20 bone=corpo\nellipse ml 66,80 5 bone=mao\nanim a frames=2\nkey 1 mao=0,0,20', 'canvas 120 120\ngodot root=60,100\nbone corpo pivot=60,100\nbone mao parent=corpo pivot=80,80\nlayer f view=down\nellipse t 60,80 14,20 bone=corpo\nellipse m 80,80 5 bone=mao\nlayer l view=right\nellipse tl 60,80 10,20 bone=corpo\nellipse ml 66,80 5 bone=mao\nanim a frames=2\nkey 1 mao=0,0,20'],
    ['shorten= fora da faixa',C + 'bone a pivot=50,50 shorten=0\nbone b pivot=50,50 shorten=0.5,0.8\nbone c pivot=50,50 shorten=talvez\nbone d pivot=50,50 shorten=off\nbone e pivot=50,50 shorten=0.6,1.2\nellipse k 50,50 10 bone=a', C + 'bone a pivot=50,50\nbone b pivot=50,50\nbone c pivot=50,50\nbone d pivot=50,50 shorten=off\nbone e pivot=50,50 shorten=0.6,1.2\nellipse k 50,50 10 bone=a'],
    ['vistas: dois lados com uma diagonal só, walk_left sem vista e rig=bones', 'canvas 120 120\ngodot root=60,100 rig=bones\nbone corpo pivot=60,100\nlayer f view=down\nellipse t 60,80 14,20 bone=corpo\nlayer r view=right\nellipse tr 62,80 10,20 bone=corpo\nlayer l view=left\nellipse tl 58,80 10,20 bone=corpo\nlayer d view=down_right\nellipse td 61,80 12,20 bone=corpo\nanim a frames=2\nanim b_up frames=2'],
    ['cut no stroke', C + 'ellipse furo 50,50 10 hidden\nstroke s w=4 cut=furo : 10,10 90,90', C + 'ellipse furo 50,50 10 hidden\nstroke s w=4 : 10,10 90,90'],
    ['bold na ellipse', C + 'ellipse e 50,50 10 bold', C + 'ellipse e 50,50 10'],
    ['cloth no text', C + 'bone b pivot=50,50\ncloth pano pivot=50,50 bone=b\ntext t 50,50 "oi" cloth=pano', C + 'bone b pivot=50,50\ncloth pano pivot=50,50 bone=b\ntext t 50,50 "oi"'],
    ['~ na line', C + 'line l w=2 : 10,10 50,80~10,0 90,10', C + 'line l w=2 : 10,10 50,80 90,10'],
    ['ink negativo', C + 'ellipse e 50,50 10 ink=-2', C + 'ellipse e 50,50 10 ink=0'],
    ['taper 2', C + 'stroke s w=4 taper=0,2 : 10,10 90,90', C + 'stroke s w=4 taper=0,1 : 10,10 90,90'],
    ['variant com nome novo', C + 'palette pele=#f0c090\nvariant noite pela=#806040\nellipse e 50,50 10 c=pele'],
    ['ground sem vistas', C + 'bone b pivot=50,50\nellipse e 50,50 5 bone=b\nanim a frames=2 ground\nkey 1 b=0,5', C + 'bone b pivot=50,50\nellipse e 50,50 5 bone=b\nanim a frames=2\nkey 1 b=0,5'],
    ['ground= com outra palavra', C + 'bone b pivot=50,50\nellipse e 50,50 5 bone=b\nanim a frames=2 ground=sempre\nkey 1 b=0,5'],
    ['ground escrito à mão numa vista e numa transição', V3 + 'layer f view=down\nellipse t 60,80 14,20 bone=corpo\nlayer l view=right\nellipse tl 60,80 10,20 bone=corpo\nanim walk frames=2\nkey 1 corpo=0,5\nanim idle frames=2\nanim walk_right frames=2 ground\nkey 1 corpo=0,3\nanim para from=walk to=idle frames=2 ground'],
    ['pattern com nome da palette', C + 'palette grade=#ff0000\npattern grade hatch c=#000000\nrect r 10,10 30,30 c=grade'],
    ['gradient fora de 0 a 1', C + 'gradient g linear 0,0 0,100 : #ff0000@-0.2 #0000ff@1.5\nrect r 10,10 30,30 c=g', C + 'gradient g linear 0,0 0,100 : #ff0000@0 #0000ff@1\nrect r 10,10 30,30 c=g'],
    ['gradient fora de ordem', C + 'gradient g linear 0,0 0,100 : #ff0000@0.8 #0000ff@0.2\nrect r 10,10 30,30 c=g', C + 'gradient g linear 0,0 0,100 : #ff0000@0.8 #0000ff@0.8\nrect r 10,10 30,30 c=g'],
    ['dots com cross e w', C + 'pattern p dots cross w=3 c=#000000\nrect r 10,10 60,60 c=p', C + 'pattern p dots c=#000000\nrect r 10,10 60,60 c=p'],
    ['hatch com r', C + 'pattern p hatch r=3 c=#000000\nrect r 10,10 60,60 c=p', C + 'pattern p hatch c=#000000\nrect r 10,10 60,60 c=p'],
    ['layer base depois das formas', C + 'ellipse e 50,50 10\nlayer base\nellipse f 80,50 10'],
    ['finish com duas palavras', C + 'finish game flat\nellipse e 50,50 10', C + 'finish game\nellipse e 50,50 10'],
    ['dois finish', C + 'finish game pixel=2\nfinish flat bloom=1\nellipse e 50,50 10'],
    ['finish depois do include', 'include "base.weasel"\n' + C + 'finish flat\nellipse e 50,50 10 c=pele'],
    ['glow, tint e trail fora da faixa', C + 'layer l glow=#ffffff,12,9 tint=#ff0000,3 trail=4,0.99\nellipse e 50,50 10'],
    ['cast fora da faixa', C + base + 'line chao w=1 : 0,100 200,100\nlayer l cast=chao,3,-2\nellipse e 50,50 10', C + base + 'line chao w=1 : 0,100 200,100\nlayer l cast=chao,1,0\nellipse e 50,50 10'],
    ['emit 99', C + 'ellipse e 50,50 10 emit=#ffffff,99', C + 'ellipse e 50,50 10 emit=#ffffff,10'],
    ['let repetido', C + 'let r=10\nellipse e 50,50 {r}\nlet r=30'],
    ['let depois do include', 'include "base.weasel"\n' + C + 'let r=30\nellipse e 50,50 {r}'],
    ['let pi e a-b', C + 'let pi=3 a-b=5\nellipse e 50,50 {pi}'],
    ['rand(x,a) e número a mais', C + 'ellipse e 50,50 {rand(10,20)}\nellipse f 80,50 {sin(1,2)*10+10}'],
    ['def sem =', C + 'def x semvalor\nellipse e 0,0 10\nend\nuse x 50,50'],
    ['use com o tipo errado', C + 'palette line=#000000\nlet alto=10\ndef arvore\nellipse e 0,0 10\nend\nuse arvore 60,60 line=9 alto=#ff0000'],
    ['use com o tipo certo', C + 'palette line=3\ndef arvore\nellipse e 0,0 10 ink=line\nend\nuse arvore 60,60 line=9'],
    ['turn=nao e turn sem path', C + 'stroke caminho w=1 hidden : 10,10 90,90\nbone b pivot=50,50 path=caminho turn=nao\nbone c pivot=50,50 turn=1'],
    ['membro com target e foot, e bone', C + 'line chao w=1 : 0,100 200,100\nbone a pivot=150,20\nstroke perna w=4 limb=4 hip=50,20 foot=chao,50 target=a bone=a : 50,20 50,50 50,80'],
    ['luz dir com radius, glow, aim, cone e bone', C + 'bone b pivot=50,50\nlight sol dir 0.5,1 radius=50 glow=30 aim=40 cone=20 bone=b power=1.5\nellipse e 100,60 30 c=#e0c080', C + 'bone b pivot=50,50\nlight sol dir 0.5,1 power=1.5\nellipse e 100,60 30 c=#e0c080'],
    ['dois ambient e lit', C + 'ambient c=#ff0000 power=0.2\nambient c=#ffffff power=0.8\nlayer l lit\nellipse e 100,60 30 c=#e0c080', C + 'ambient c=#ffffff power=0.8\nlayer l\nellipse e 100,60 30 c=#e0c080'],
    ['ambient depois do include', 'include "base.weasel"\n' + C + 'ambient c=#ffffff power=0.8\nellipse e 100,60 30 c=pele'],
    ['rim só com ambient', C + 'ambient c=#ffffff power=0.5\nlayer l rim=#ffffff,6\nellipse e 100,60 30 c=#e0c080', C + 'ambient c=#ffffff power=0.5\nlayer l\nellipse e 100,60 30 c=#e0c080'],
    ['key de luz e de camada fora da faixa', C + 'light l point 50,50 power=1\nlayer k\nellipse e 50,50 10\nanim a frames=4\nkey 0\nkey 3 l.power=30 l.cone=999 k.brightness=-5'],
    ['key c no emitter', C + 'emitter fx 100,60 rate=40 life=1 speed=40 size=4 c=#ffffff\nanim a frames=6\nkey 0\nkey 5 fx.c=#ff0000', C + 'emitter fx 100,60 rate=40 life=1 speed=40 size=4 c=#ffffff\nanim a frames=6\nkey 0\nkey 5'],
    ['expr com camada e ordem', C + 'layer l\nellipse e 50,50 10\nellipse f 60,50 10\nexpr feliz l.opacity=0.5 e.above=f'],
    ['tileset size=1', C + 'tileset size=1\nrect r 0,0 10,10'],
    ['horizon abaixo do pivô', C + 'layer chao floor pivot=100,40 horizon=60\nrect r 0,60 200,60 c=#40a040', C + 'layer chao\nrect r 0,60 200,60 c=#40a040'],
    ['halftone color com angle', C + 'art halftone color angle=30\nellipse e 50,50 30 c=#c04040', C + 'art halftone color\nellipse e 50,50 30 c=#c04040'],
    ['at camera.zoom, lag e fog=none', F + 'at 0.5s camera.zoom=500 camera.lag=50 camera.fog=none'],
    ['audio e sub com +', F + 'audio som "x.wav" at=+1s\nsub 0.5s "oi" dur=+1s'],
    ['nome com acento', C + 'ellipse chaminé 50,50 20\nlayer céu'],
    ['layer dentro de def', C + 'def x\nlayer l\nellipse e 0,0 10\nend'],
  ];
  const lines = [];
  for (const [id, src, clean] of cases) {
    const parse = (s) => W.lang.parse(s, { file: 't.weasel', resolve: (n) => (n in inc ? inc[n] : null), media: () => true });
    const m = parse(src);
    lines.push(`${id}: ${m.errors.map((e) => `[${e.level === 'warn' ? 'aviso' : 'erro'} l${e.line + 1}] ${e.msg}`).join(' | ') || '—'}`);
    if (!clean) continue;
    const c = parse(clean), anim = m.anims.length ? m.anims[0].name : null, n = anim ? m.animMap.get(anim).frames : 1;
    let same = !c.errors.length;
    for (let f = 0; f < n && same; f++) same = Buffer.compare(X.imageCanvas(m, anim, f, {}).toBuffer('image/png'), X.imageCanvas(c, anim, f, {}).toBuffer('image/png')) === 0;
    lines.push(`  imagem sem a opção avisada: ${same ? 'igual' : 'DIFERENTE'} (${n} quadro${n > 1 ? 's' : ''})`);
  }
  await check('_avisos', 'avisos.txt', 'text', lines.join('\n') + '\n');
}

// o Traçado de imagem (js/trace.js; weasel imagem.png): uma imagem feita aqui, pixel a pixel (sem canvas, então igual
// em toda máquina), com um degradê, um anel (buraco), um triângulo (cantos), uma sombra semitransparente e uma linha
// fina. O traçado tem de ser o mesmo sempre (k-means com semente fixa), sem erros, e ficar perto da imagem (ΔE médio 2,3
// sobre cinza, hoje); o CLI tem de dar o mesmo traçado que o módulo. (Uma linha fina que cruza a sombra sai quebrada,
// igual no protótipo em Python: por isso a linha daqui passa longe dela.)
async function traceCase() {
  console.log(paint('1', '_tracado'));
  const Wd = 120, Hd = 90, SS = 4;
  const hexc = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const inTri = (x, y, [a, b, c]) => {
    const s = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const d1 = s(a, b), d2 = s(b, c), d3 = s(c, a);
    return (d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0);
  };
  const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y); };
  // as camadas, de baixo para cima: [cor RGB, alfa] num ponto (ou null)
  const layers = [
    (x, y) => ((x - 60) / 42) ** 2 + ((y - 81) / 6) ** 2 <= 1 ? [[0, 0, 0], 0.35] : null,
    (x, y) => (x >= 10 && x <= 80 && y >= 10 && y <= 60 ? [hexc('#2f6fd0').map((v, i) => v + (hexc('#7fe0ff')[i] - v) * (x - 10) / 70), 1] : null),
    (x, y) => { const r = Math.hypot(x - 88, y - 42); return r <= 22 && r >= 9 ? [hexc('#e63946'), 1] : null; },
    (x, y) => (inTri(x, y, [[18, 52], [40, 18], [54, 52]]) ? [hexc('#ffd23f'), 1] : null),
    (x, y) => (segDist(x, y, [6, 70], [114, 50]) <= 0.7 ? [hexc('#1d1d2b'), 1] : null),
  ];
  const data = new Uint8ClampedArray(Wd * Hd * 4);
  for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
    const acc = [0, 0, 0, 0];
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const sx = x + (i + 0.5) / SS, sy = y + (j + 0.5) / SS;
      let r = 0, g = 0, b = 0, a = 0;                  // pré-multiplicado
      for (const L of layers) { const v = L(sx, sy); if (!v) continue; const [c, al] = v; r = c[0] * al + r * (1 - al); g = c[1] * al + g * (1 - al); b = c[2] * al + b * (1 - al); a = al + a * (1 - al); }
      acc[0] += r; acc[1] += g; acc[2] += b; acc[3] += a;
    }
    const a = acc[3] / (SS * SS), p = (y * Wd + x) * 4;
    if (a > 0) for (let c = 0; c < 3; c++) data[p + c] = Math.round(acc[c] / (SS * SS) / a);
    data[p + 3] = Math.round(a * 255);
  }
  const res = W.trace.trace({ width: Wd, height: Hd, data });
  const text = W.trace.file(res, { header: ['imagem sintética do teste'] });
  await check('_tracado', 'tracado.weasel', 'text', text);
  const st = res.stats;
  record(st.gradients >= 1 && st.translucent >= 1 && /cut=_hole1/.test(text) && /!/.test(text), '_tracado/partes', `faltou uma parte: ${JSON.stringify(st)}, cut=${/cut=/.test(text)}, cantos=${/!/.test(text)}`);
  const m = W.lang.parse(text, { file: 'tracado.weasel' });
  record(!m.errors.length, '_tracado/erros', m.errors.map((e) => e.msg || e.message).join('; '));
  // o render contra a imagem, os dois sobre cinza 50%: ΔE (CIE76) médio na união das silhuetas
  const rend = X.imageCanvas(m, null, 0, { transparent: true }).getContext('2d').getImageData(0, 0, Wd, Hd).data;
  const lab = (r, g, b) => {
    const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, R = f(r), G = f(g), B = f(b);
    const h = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    const X1 = h((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047), Y1 = h(0.2126729 * R + 0.7151522 * G + 0.0721750 * B), Z1 = h((0.0193339 * R + 0.1191920 * G + 0.9503041 * B) / 1.08883);
    return [116 * Y1 - 16, 500 * (X1 - Y1), 200 * (Y1 - Z1)];
  };
  const onGray = (d, p) => { const a = d[p + 3] / 255; return lab(...[0, 1, 2].map((c) => d[p + c] * a + 128 * (1 - a))); };
  let sum = 0, cnt = 0, both = 0;
  for (let p = 0; p < data.length; p += 4) {
    const ao = data[p + 3] > 127, ar = rend[p + 3] > 127;
    if (!ao && !ar) continue;
    const A = onGray(data, p), B = onGray(rend, p);
    sum += Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    cnt++;
    if (ao && ar) both++;
  }
  const dE = sum / cnt, iou = both / cnt;
  record(dE < 3 && iou > 0.97, '_tracado/fidelidade', `ΔE médio ${dE.toFixed(2)} (limite 3), IoU ${iou.toFixed(3)} (mínimo 0,97)`);
  // o CLI: a imagem num PNG, traçada pelo comando, dá o mesmo desenho que o módulo sobre os mesmos pixels
  const dir = path.join(OUT, '_tracado');
  fs.mkdirSync(dir, { recursive: true });
  const cv = createCanvas(Wd, Hd), cx = cv.getContext('2d'), id = cx.createImageData(Wd, Hd);
  id.data.set(data);
  cx.putImageData(id, 0, 0);
  const png = path.join(dir, 'sintetica.png'), wsl = path.join(dir, 'sintetica.weasel');
  fs.writeFileSync(png, cv.toBuffer('image/png'));
  const r = spawnSync(process.execPath, [CLI, png, '-o', wsl, '--force', '--quiet'], { encoding: 'utf8' });
  const body = (t) => t.slice(t.indexOf('\ncanvas ')).replace(/^ref .*\n/m, '');
  const again = W.trace.file(W.trace.trace(await pixels(fs.readFileSync(png))), {});
  record(r.status === 0 && fs.existsSync(wsl) && body(fs.readFileSync(wsl, 'utf8')) === body('\n' + again), '_tracado/cli', `o CLI deu outro traçado (saída ${r.status}): ${(r.stderr || '').trim().slice(0, 200)}`);
  // sem fundo (noBg; --no-bg): a mesma imagem sobre um fundo chapado e opaco. O fundo sai (com a cor dele), o desenho
  // posto sobre essa cor fica perto da imagem, e fora da figura quase nada é pintado; o furo do anel é um bolsão de
  // fundo fechado dentro da figura e fica pintado, de propósito. Na imagem transparente não há fundo para tirar: noBg
  // não muda nada. O CLI dá o mesmo traçado, com "# sem fundo:" no topo.
  const BG = [244, 239, 230];
  const flat = new Uint8ClampedArray(data.length);
  for (let p = 0; p < data.length; p += 4) {
    const a = data[p + 3] / 255;
    for (let c = 0; c < 3; c++) flat[p + c] = Math.round(data[p + c] * a + BG[c] * (1 - a));
    flat[p + 3] = 255;
  }
  const nb = W.trace.trace({ width: Wd, height: Hd, data: flat }, { noBg: true });
  const textNb = W.trace.file(nb, { header: ['imagem sintética do teste, sobre um fundo chapado, sem o fundo'] });
  await check('_tracado', 'tracado_sem_fundo.weasel', 'text', textNb);
  const mNb = W.lang.parse(textNb, { file: 'tracado_sem_fundo.weasel' });
  const rNb = X.imageCanvas(mNb, null, 0, { transparent: true }).getContext('2d').getImageData(0, 0, Wd, Hd).data;
  let sNb = 0, outside = 0, painted = 0, pocket = 0, kept = 0;
  for (let p = 0; p < flat.length; p += 4) {
    const a = rNb[p + 3] / 255, B = lab(...[0, 1, 2].map((c) => rNb[p + c] * a + BG[c] * (1 - a)));
    const A2 = lab(flat[p], flat[p + 1], flat[p + 2]);
    sNb += Math.hypot(A2[0] - B[0], A2[1] - B[1], A2[2] - B[2]);
    const q = p / 4, ring = Math.hypot((q % Wd) + 0.5 - 88, Math.floor(q / Wd) + 0.5 - 42);
    if (ring < 7.5) { pocket++; if (rNb[p + 3] > 127) kept++; } else if (data[p + 3] < 8 && ring > 9.5) { outside++; if (rNb[p + 3] > 127) painted++; }
  }
  const dNb = sNb / (Wd * Hd), bgOk = !!nb.bg && hexc(nb.bg).every((v, i) => Math.abs(v - BG[i]) <= 2);
  record(bgOk && dNb < 2 && painted < 0.02 * outside && kept > 0.9 * pocket, '_tracado/sem-fundo', `fundo ${nb.bg} (era ${BG}), ΔE médio ${dNb.toFixed(2)} (limite 2), pintado fora da figura ${painted} de ${outside} px, o furo do anel ${kept} de ${pocket} px`);
  const plain = W.trace.trace({ width: Wd, height: Hd, data }, { noBg: true });
  record(plain.bg === null && W.trace.file(plain, { header: ['imagem sintética do teste'] }) === text, '_tracado/sem-fundo-transparente', `noBg mudou a imagem transparente (fundo ${plain.bg})`);
  const pngNb = path.join(dir, 'sintetica_fundo.png'), wslNb = path.join(dir, 'sintetica_fundo.weasel');
  id.data.set(flat);
  cx.putImageData(id, 0, 0);
  fs.writeFileSync(pngNb, cv.toBuffer('image/png'));
  const rn = spawnSync(process.execPath, [CLI, pngNb, '-o', wslNb, '--no-bg', '--force', '--quiet'], { encoding: 'utf8' });
  const outNb = fs.existsSync(wslNb) ? fs.readFileSync(wslNb, 'utf8') : '';
  const againNb = W.trace.file(W.trace.trace(await pixels(fs.readFileSync(pngNb)), { noBg: true }), {});
  record(rn.status === 0 && outNb.includes(`\n# sem fundo: ${nb.bg}\n`) && body(outNb) === body('\n' + againNb), '_tracado/cli-sem-fundo', `o CLI com --no-bg deu outro traçado (saída ${rn.status}): ${(rn.stderr || '').trim().slice(0, 200)}`);
  // uma peça para um personagem (1.80.0): --out-scale 0.5 --prefix pe --bones coxa,canela. O canvas e a ref pela
  // metade; cada número das formas e dos degradês é a metade do traçado de 1:1 (as formas com duas casas, os degradês
  // com uma); todo nome com o prefixo (pe_color1, pe_gradient1, _pe_hole1) e todo shape com bones=; e o arquivo abre
  // sozinho, sem erro, com os ossos de mentira.
  const wslP = path.join(dir, 'sintetica_peca.weasel');
  const rp = spawnSync(process.execPath, [CLI, png, '-o', wslP, '--out-scale', '0.5', '--prefix', 'pe', '--bones', 'coxa,canela', '--force', '--quiet'], { encoding: 'utf8' });
  const outP = fs.existsSync(wslP) ? fs.readFileSync(wslP, 'utf8').replace(/\r\n/g, '\n') : '';
  const drawn = (t) => t.split('\n').filter((l) => /^(shape|gradient) /.test(l));
  const nums = (l) => (l.match(/-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?/g) || []).flatMap((p) => p.split(',').map(Number));
  const full = drawn(again), half = drawn(outP);
  // os arredondamentos: 0,005 nas formas (duas casas) e 0,05 nos degradês (uma), nos dois arquivos
  let worstP = 0;
  const sameCount = full.length === half.length && full.every((l, i) => nums(l).length === nums(half[i]).length);
  if (sameCount) full.forEach((l, i) => { const a = nums(l), b = nums(half[i]), k = l.startsWith('gradient ') ? 0.08 : 0.01; a.forEach((v, j) => { worstP = Math.max(worstP, Math.abs(v / 2 - b[j]) / k); }); });
  const mP = W.lang.parse(outP, { file: 'sintetica_peca.weasel' });
  const named = !/(?<![\w-])_?(color|gradient|hole)\d/.test(half.join('\n') + outP.split('\n').filter((l) => l.startsWith('palette ')).join('\n'));
  const okP = rp.status === 0 && outP.includes(`\ncanvas ${Wd / 2} ${Hd / 2} bg=none\n`) && /\nref original "sintetica\.png" scale=0\.5 hidden\n/.test(outP)
    && sameCount && worstP <= 1 && named && /cut=_pe_hole1 /.test(outP) && /c=pe_gradient1 /.test(outP)
    && half.filter((l) => l.startsWith('shape ')).every((l) => / bones=coxa,canela : /.test(l)) && /\nbone coxa pivot=/.test(outP) && /\nbone canela parent=coxa pivot=/.test(outP) && !mP.errors.length;
  record(okP, '_tracado/cli-peca', `saída ${rp.status}, ${half.length} de ${full.length} linhas, diferença máxima ${worstP.toFixed(2)} do arredondamento (limite 1), nomes ${named ? 'com o prefixo' : 'SEM o prefixo'}, erros: ${mP.errors.map((e) => e.msg).join('; ') || 'nenhum'} ${(rp.stderr || '').trim().slice(0, 200)}`);
}

// os casos do nome próprio: _gif, _audio…
const NAMED = {
  _gif: gifCase,
  _audio: audioCase,
  _trilha: trilhaCase,
  _guialink: guiaLinkCase,
  _diagrama: diagramaCase,
  _previa: previewCase,
  _contas: exprCase,
  _janela: jobCase,
  _animado: animCase,
  _mistura: blendCase,
  _transicao: transCase,
  _fase: phaseCase,
  _trocar: swapCase,
  _virada: turnCase,
  _metamorfose: morphCase,
  _giro: spinCase,
  _vistas: viewsCase,
  _vistas_escondida: hiddenViewCase,
  _vistas_lateral: lateralCase,
  _pose: poseCase,
  _costas_espelho: mirrorLayerCase,
  _velocidade: speedCase,
  _conferencia: contactCase,
  _pacote: packCase,
  _escolha: pickCase,
  _threads: threadsCase,
  _opcoes: optionsCase,
  _interface: uiCase,
  _simplificar: simplifyCase,
  _mover: moveCase,
  _adesivo: overlayCase,
  _caminhos: pathsCase,
  _avisos: warnCase,
  _ponto: atCase,
  _pedaco: cropCase,
  _mapas: mapsCase,
  _regua: gridCase,
  _diferenca: diffCase,
  _naoaparece: unseenCase,
  _godot_conferir: godotCheckCase,
  _versao: versionCase,
  _corpus: corpusCase,
  _pesado: heavyCase,
  _guia_avisos: guideWarnCase,
  _tracado: traceCase,
};

// a lista de casos a rodar: { id, name, run }
function jobList() {
  const list = [], want = (n) => !only.length || only.some((o) => n.includes(o));
  const dir = (d, prefix, svg) => {
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.weasel')).sort()) {
      if (!want(f)) continue;
      const p = path.join(d, f);
      list.push({ id: (prefix || '') + f, run: () => (load(p).film ? filmCases(p, prefix) : drawingCases(p, prefix, svg)) });
    }
  };
  dir(EX, undefined, undefined);
  dir(CASES, 'caso_', true);
  for (const [n, run] of Object.entries(NAMED)) if (want(n)) list.push({ id: n, run });
  return list;
}

// Em paralelo (1.160.0): cada processo pede um caso por vez, e o de hoje (este) mostra o resultado na ordem da lista.
// Os mais demorados da última vez (test/out/tempos.json) vão primeiro, para nenhum ficar sozinho no fim.
const CHILD = process.env.WEASEL_TESTE === '1';
async function child() {
  const jobs = new Map(jobList().map((j) => [j.id, j.run]));
  process.on('message', async (id) => {
    if (id === null) process.exit(0);
    const lines = [], log = console.log, t0 = Date.now();
    Object.assign(results, { ok: 0, fail: 0, new: 0, updated: 0 });
    console.log = (...a) => lines.push(a.join(' '));
    let err = null;
    try { await jobs.get(id)(); } catch (e) { err = String(e && e.stack ? e.stack : e); }
    console.log = log;
    process.send({ id, lines, results: Object.assign({}, results), err, ms: Date.now() - t0 });
  });
  process.send({ ready: true });
}
async function parallel(jobs, n) {
  const { fork } = require('child_process'), file = path.join(OUT, 'tempos.json');
  let last = {};
  try { last = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* a primeira vez */ }
  const queue = jobs.map((j) => j.id).sort((a, b) => (last[b] || 1e9) - (last[a] || 1e9)), done = new Map();
  let next = 0, crash = null;
  const show = () => {
    while (next < jobs.length && done.has(jobs[next].id)) {
      const r = done.get(jobs[next++].id);
      for (const l of r.lines) console.log(l);
      if (r.err) { crash = crash || r.err; console.error(r.err); }
      for (const k of Object.keys(results)) results[k] += r.results[k];
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, () => new Promise((end) => {
    const p = fork(__filename, args, { env: Object.assign({}, process.env, { WEASEL_TESTE: '1' }) });
    let now = null;
    const give = () => { now = queue.length ? queue.shift() : null; p.send(now); };
    p.on('message', (m) => {
      if (m.ready) return give();
      done.set(m.id, m);
      last[m.id] = m.ms;
      show();
      give();
    });
    p.on('exit', () => {
      // o processo caiu no meio de um caso: o caso conta como falha, e os outros processos seguem
      if (now !== null && !done.has(now)) { done.set(now, { lines: [], results: { ok: 0, fail: 1, new: 0, updated: 0 }, err: `${now}: o processo do teste caiu` }); show(); }
      end();
    });
  })));
  if (next < jobs.length) crash = crash || 'os processos dos testes caíram antes do fim';
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(last));
  if (crash) { console.error(crash); process.exit(3); }
}

async function main() {
  const t0 = Date.now(), jobs = jobList(), n = JOBS || Math.max(1, Math.min(8, require('os').cpus().length - 1));
  // --tudo (o npm test): a conferência do guia roda ao mesmo tempo
  const guide = args.includes('--tudo') ? new Promise((end) => {
    const p = require('child_process').spawn(process.execPath, [path.join(ROOT, 'docs', 'guia', 'gerar.js'), '--check']);
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => end({ code, out }));
  }) : null;
  if (n > 1 && jobs.length > 1) await parallel(jobs, n);
  else for (const j of jobs) await j.run();
  const g = guide && await guide;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('');
  if (g) console.log(g.out.trimEnd());
  if (UPDATE) console.log(`referências regravadas (${results.updated} conferidas, ${results.new} novas) em ${secs}s`);
  else console.log(`${results.fail ? paint('31;1', `${results.fail} falha(s)`) : paint('32;1', 'tudo igual')} · ${results.ok} conferidos${results.new ? ` · ${results.new} referências novas` : ''} · ${secs}s`);
  if (results.fail) {
    console.log('\nSe a mudança foi de propósito, confira as imagens em test/out/ e rode "npm run test:update".');
    process.exit(1);
  }
  if (g && g.code) process.exit(1);
}

(CHILD ? child() : main()).catch((e) => { console.error(e); process.exit(3); });
