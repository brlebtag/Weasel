/* Weasel — pinta alguns quadros da folha de sprites (e o normal map deles) numa thread separada. Cada quadro é calculado
   só a partir do número dele, então a ordem das threads não muda nada: a linha de comando guarda os quadros prontos em
   W.exporter.READY, e a exportação de sempre os encontra na hora. Dois pedidos: o recorte (box) e a pintura (paint). */
'use strict';
const fs = require('fs');
const path = require('path');
const { parentPort, workerData } = require('worker_threads');
const { W } = require('./runtime');
const { makeMediaResolver } = require('./media');
const { src, name, dir, variants, sets, artLast, bg } = workerData;
const dirs = new Map([[name, dir]]);
const resolve = (file, from) => {
  const p = path.resolve(dirs.get(from) || dir, file);
  try {
    const t = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
    dirs.set(file, path.dirname(p));
    return t;
  } catch (e) {
    return null;
  }
};
const media = makeMediaResolver((from) => dirs.get(from) || dir, null, { header: true, cues: {} });
const models = new Map();
const modelOf = (v) => {
  if (!models.has(v)) {
    const m = W.lang.parse(src, { file: name, resolve, media, image: () => true, variant: v, artLast, set: sets });
    if (bg) m.canvas.bg = bg;
    models.set(v, m);
  }
  return models.get(v);
};
const X = W.exporter;
parentPort.on('message', (job) => {
  try {
    if (job.kind === 'box') { parentPort.postMessage({ box: X.contentBox(modelOf(variants[job.v]), job.list) }); return; }
    const m = modelOf(variants[job.v]), [anim, f] = job.frame, pose = W.scene.makePose(m, anim, f), o = job.o;
    const cv = W.scene.renderImage(m, pose, { scale: o.scale, rect: o.rect, transparent: o.transparent, screen: false });
    const w = cv.width, h = cv.height, copy = (d) => d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength);
    const d = cv.getContext('2d').getImageData(0, 0, w, h).data, buf = copy(d), out = { w, h, buf }, move = [buf];
    if (o.normal) {
      const n = W.normal.frame(m, W.scene.makePose(m, anim, f), { rect: o.rect, scale: o.scale, strength: o.strength, alpha: d });
      out.normal = copy(n.getContext('2d').getImageData(0, 0, n.width, n.height).data);
      move.push(out.normal);
    }
    parentPort.postMessage(out, move);
  } catch (e) {
    parentPort.postMessage({ error: e.message });
  }
});
