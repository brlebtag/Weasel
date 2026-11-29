/* Weasel — ler um GIF animado, quadro a quadro, para o --diff … --frames comparar com outro GIF. Sem dependências: o
   LZW, as paletas, o entrelaçado, a cor transparente e o descarte de cada quadro (o js/gif.js grava só a parte que
   muda, por cima do quadro de antes). Cada quadro sai montado na tela inteira, em RGBA, com a pausa dele.

     decodeGif(buffer) → { width, height, frames: [{ data: Uint8Array (RGBA), delay (centésimos de segundo) }] } */
'use strict';

function lzw(data, minCode, n) {
  const out = new Uint8Array(n);
  const clear = 1 << minCode, end = clear + 1;
  let size = minCode + 1, next = end + 1;
  const prefix = new Int32Array(4096), suffix = new Uint8Array(4096), len = new Uint16Array(4096);
  for (let i = 0; i < clear; i++) { prefix[i] = -1; suffix[i] = i; len[i] = 1; }
  let bit = 0, prev = -1, o = 0;
  const read = () => { let v = 0; for (let i = 0; i < size; i++, bit++) if (data[bit >> 3] & (1 << (bit & 7))) v |= 1 << i; return v; };
  const emit = (c) => { const L = len[c]; let k = c; for (let i = L - 1; i >= 0; i--) { if (o + i < n) out[o + i] = suffix[k]; k = prefix[k]; } o += L; };
  const first = (c) => { while (prefix[c] !== -1) c = prefix[c]; return suffix[c]; };
  while (bit + size <= data.length * 8 && o < n) {
    const c = read();
    if (c === clear) { size = minCode + 1; next = end + 1; prev = -1; continue; }
    if (c === end) break;
    if (prev === -1) { emit(c); prev = c; continue; }
    if (c < next) { if (next < 4096) { prefix[next] = prev; suffix[next] = first(c); len[next] = len[prev] + 1; next++; } emit(c); }
    else { if (next < 4096) { prefix[next] = prev; suffix[next] = first(prev); len[next] = len[prev] + 1; next++; } emit(next - 1); }
    prev = c;
    if (next === 1 << size && size < 12) size++;
  }
  return out;
}

function decodeGif(buf) {
  if (buf.length < 13 || buf.toString('latin1', 0, 3) !== 'GIF') throw new Error('não é um GIF');
  let p = 6;
  const W = buf.readUInt16LE(p), H = buf.readUInt16LE(p + 2), flags = buf[p + 4];
  p += 7;
  let gct = null;
  if (flags & 0x80) { const n = 3 * (1 << ((flags & 7) + 1)); gct = buf.subarray(p, p + n); p += n; }
  const screen = new Uint8Array(W * H * 4), frames = [];
  let gce = { disp: 0, trans: -1, delay: 0 };
  while (p < buf.length) {
    const b = buf[p++];
    if (b === 0x3b) break;
    if (b === 0x21) {
      const label = buf[p++];
      if (label === 0xf9) { const f = buf[p + 1]; gce = { disp: (f >> 2) & 7, trans: f & 1 ? buf[p + 4] : -1, delay: buf.readUInt16LE(p + 2) }; }
      while (buf[p]) p += buf[p] + 1;
      p++;
      continue;
    }
    if (b !== 0x2c) throw new Error(`um bloco que não é de GIF (${b}) no byte ${p - 1}`);
    const x = buf.readUInt16LE(p), y = buf.readUInt16LE(p + 2), w = buf.readUInt16LE(p + 4), h = buf.readUInt16LE(p + 6), f = buf[p + 8];
    p += 9;
    let ct = gct;
    if (f & 0x80) { const n = 3 * (1 << ((f & 7) + 1)); ct = buf.subarray(p, p + n); p += n; }
    const minCode = buf[p++], chunks = [];
    while (buf[p]) { chunks.push(buf.subarray(p + 1, p + 1 + buf[p])); p += buf[p] + 1; }
    p++;
    const idx = lzw(Buffer.concat(chunks), minCode, w * h);
    const before = gce.disp === 3 ? screen.slice() : null;
    const rows = [];
    if (f & 0x40) { for (const [s, st] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let r = s; r < h; r += st) rows.push(r); } else for (let r = 0; r < h; r++) rows.push(r);
    for (let i = 0; i < h; i++) {
      const sy = y + rows[i];
      if (sy >= H) continue;
      for (let cx = 0; cx < w; cx++) {
        const k = idx[i * w + cx], sx = x + cx;
        if (k === gce.trans || sx >= W || !ct) continue;
        const o = (sy * W + sx) * 4;
        screen[o] = ct[k * 3]; screen[o + 1] = ct[k * 3 + 1]; screen[o + 2] = ct[k * 3 + 2]; screen[o + 3] = 255;
      }
    }
    frames.push({ data: screen.slice(), delay: gce.delay });
    if (gce.disp === 2) for (let ry = 0; ry < h; ry++) for (let cx = 0; cx < w; cx++) { const sx = x + cx, sy = y + ry; if (sx < W && sy < H) screen.fill(0, (sy * W + sx) * 4, (sy * W + sx) * 4 + 4); }
    if (before) screen.set(before);
    gce = { disp: 0, trans: -1, delay: 0 };
  }
  return { width: W, height: H, frames };
}

module.exports = { decodeGif };
