/* Weasel — pinta os sólidos (layer … solid) de alguns quadros numa thread separada. Cada quadro é calculado só a partir
   do número dele, então a ordem das threads não muda nada: a linha de comando guarda as imagens prontas e a exportação
   de sempre as encontra na hora (js/solid.js, CACHE). */
'use strict';
const fs = require('fs');
const path = require('path');
const { parentPort, workerData } = require('worker_threads');
const { W } = require('./runtime');
const { src, name, dir, variant, sets, scale, list } = workerData;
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
const model = W.lang.parse(src, { file: name, resolve, image: () => true, variant, set: sets });
for (const [anim, f] of list) {
  W.solid.onRaster = (key, cv) => {
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, buf = d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength);
    parentPort.postMessage({ key, w: cv.width, h: cv.height, buf }, [buf]);
  };
  W.scene.renderImage(model, W.scene.makePose(model, anim, f), { scale, transparent: true, art: false });
}
parentPort.postMessage({ end: true });
