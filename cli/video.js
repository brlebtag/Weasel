/* Weasel — filmes na linha de comando: vídeo (mp4, mov, webm, mkv) pelo ffmpeg, sequência de PNG/JPG,
   GIF e quadros soltos; render em paralelo com threads. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { Worker } = require('worker_threads');
const { W } = require('./runtime');
const { packFrame, unpackKeys } = require('./gifframe');

const VIDEO = ['mp4', 'mov', 'webm', 'mkv'];
// quantas imagens comprimem ao mesmo tempo com canvas.encode: o tamanho do grupo de threads do libuv (4, se ninguém mudou)
const ENCODES = Math.max(1, +process.env.UV_THREADPOOL_SIZE || 4);

// tempo dado na linha de comando: 2s, 2, 1.5s, 500ms, 48f, 1m30s ou código de tempo 00:01:12 (min:seg:quadro)
function parseTime(s, fps) {
  const t = String(s).trim();
  let m;
  if ((m = /^(?:(\d+):)?(\d+):(\d+):(\d+)$/.exec(t))) return (Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3])) + Number(m[4]) / fps;
  if ((m = /^(\d+(?:\.\d+)?)ms$/.exec(t))) return Number(m[1]) / 1000;
  if ((m = /^(\d+(?:\.\d+)?)m(?:(\d+(?:\.\d+)?)s?)?$/.exec(t))) return Number(m[1]) * 60 + Number(m[2] || 0);
  if ((m = /^(\d+(?:\.\d+)?)f$/.exec(t))) return Number(m[1]) / fps;
  if ((m = /^(\d+(?:\.\d+)?)s?$/.exec(t))) return Number(m[1]);
  return NaN;
}

function findFfmpeg(custom) {
  for (const bin of [custom, process.env.WEASEL_FFMPEG, 'ffmpeg'].filter(Boolean)) {
    const r = spawnSync(bin, ['-hide_banner', '-version'], { encoding: 'utf8' });
    if (!r.error && r.status === 0) return bin;
  }
  return null;
}

// Os sons de um trecho como entradas do ffmpeg e o filtro que os mistura: cada som cortado (from=, dur=),
// com volume, atrasado até o lugar dele e somado aos outros. first = número da primeira entrada de som.
// O silêncio do fim vai só até dur: um apad sem fim deixa o ffmpeg produzir som à frente do vídeo
// enquanto o x264 segura quadros (preset slow), e a memória e o arquivo crescem sem parar.
function audioMix(clips, first, dur) {
  const inputs = [], parts = [];
  clips.forEach((c, i) => {
    if (c.loop) inputs.push('-stream_loop', '-1');
    inputs.push('-i', c.media.path);
    // exact (as duas peças da trilha do Ferret com loop): no ponto exato, para a troca da música para o loop não
    // estalar; os outros sons ficam no milissegundo, como sempre
    const dl = c.exact ? `${Math.round(c.at * 48000)}S` : Math.round(c.at * 1000), nd = c.exact ? 6 : 4;
    parts.push(`[${first + i}:a]atrim=start=${c.offset.toFixed(nd)}:duration=${c.dur.toFixed(nd)},asetpts=PTS-STARTPTS,${c.fadeIn ? `afade=t=in:st=0:d=${c.fadeIn.toFixed(6)},` : ''}${c.fadeOut ? `afade=t=out:st=${(c.dur - c.fadeOut).toFixed(6)}:d=${c.fadeOut.toFixed(6)},` : ''}volume=${c.vol},aformat=sample_rates=48000:channel_layouts=stereo,adelay=${dl}:all=1[s${i}]`);
  });
  const pad = `apad=whole_dur=${dur.toFixed(4)}`;
  const mix = clips.length > 1 ? `${clips.map((_, i) => `[s${i}]`).join('')}amix=inputs=${clips.length}:normalize=0:dropout_transition=0,${pad}[aout]` : `[s0]${pad}[aout]`;
  return { inputs, filter: [...parts, mix].join(';') };
}

// Argumentos do ffmpeg para cada formato. Os quadros chegam crus (RGBA) pela entrada padrão;
// o.audio = { clips, dur } mistura os sons de referência junto.
function ffmpegArgs(fmt, w, h, fps, o, out) {
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-'];
  const vf = [];
  const alpha = o.transparent && fmt !== 'mp4';
  if (!alpha && (w % 2 || h % 2)) vf.push('pad=ceil(iw/2)*2:ceil(ih/2)*2');
  const bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
  if (fmt === 'mov') {
    // ProRes: o formato que os editores de vídeo abrem sem sofrer (4444 guarda a transparência)
    vf.push(`scale=out_color_matrix=bt709:out_range=tv,format=${alpha ? 'yuva444p10le' : 'yuv422p10le'}`);
    args.push('-vf', vf.join(','), '-c:v', 'prores_ks', '-profile:v', alpha ? '4' : '3', '-vendor', 'apl0', ...bt709);
  } else if (fmt === 'webm') {
    vf.push(alpha ? 'format=yuva420p' : 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p');
    args.push('-vf', vf.join(','), '-c:v', 'libvpx-vp9', '-crf', String(o.crf === null ? (o.small ? 36 : 30) : o.crf), '-b:v', '0', '-row-mt', '1', ...(alpha ? [] : bt709));
  } else {
    // mp4 e mkv: H.264, o que qualquer player e editor aceitam. --small (para mandar) troca tempo
    // de codificação por tamanho: slow + tune animation comprime bem as cores lisas do desenho,
    // e o ffmpeg continua mais rápido que o render
    vf.push('scale=out_color_matrix=bt709:out_range=tv,format=yuv420p');
    const speed = o.small ? ['-preset', 'slow', '-tune', 'animation'] : ['-preset', 'medium'];
    args.push('-vf', vf.join(','), '-c:v', 'libx264', ...speed, '-crf', String(o.crf === null ? (o.small ? 23 : 18) : o.crf), ...bt709);
    if (fmt === 'mp4') args.push('-movflags', '+faststart');
  }
  if (o.audio && o.audio.clips.length) {
    // com som, o filtro do vídeo vai para o -filter_complex junto com a mistura
    const i = args.indexOf('-vf'), vchain = args[i + 1];
    args.splice(i, 2);
    const mix = audioMix(o.audio.clips, 1, o.audio.dur);
    args.splice(args.indexOf('-i') + 2, 0, ...mix.inputs);
    const codec = fmt === 'mov' ? ['-c:a', 'pcm_s16le'] : fmt === 'webm' ? ['-c:a', 'libopus', '-b:a', o.small ? '96k' : '160k'] : ['-c:a', 'aac', '-b:a', o.small ? '128k' : '192k'];
    args.push('-filter_complex', `[0:v]${vchain}[vout];${mix.filter}`, '-map', '[vout]', '-map', '[aout]', ...codec, '-t', o.audio.dur.toFixed(4));
  }
  args.push(out);
  return args;
}

// ---------- threads ----------
// As bocas do lip sync automático de cada .wav (caminho → deixas), calculadas aqui uma vez: as threads só leem o
// cabeçalho dos sons (cli/media.js) e recebem as bocas prontas.
function autoCues(model) {
  const out = {};
  for (const c of W.film.timeline(model).audios) {
    const m = c.a.media;
    if (!c.a.lips || c.a.cues || !m || !m.mono || !m.path || out[m.path]) continue;
    const cues = W.film.cuesOf(c.a);
    if (cues) out[m.path] = cues;
  }
  return out;
}

class Pool {
  constructor(n, data) {
    this.queue = [];
    this.idle = [];
    this.jobs = new Map();
    this.failed = null;
    this.workers = Array.from({ length: n }, () => {
      const w = new Worker(path.join(__dirname, 'film-worker.js'), { workerData: data });
      w.on('message', (m) => this.done(w, m));
      w.on('error', (e) => this.fail(e));
      this.idle.push(w);
      return w;
    });
  }
  run(job) {
    if (this.failed) return Promise.reject(this.failed);
    return new Promise((resolve, reject) => { this.queue.push({ job, resolve, reject }); this.pump(); });
  }
  pump() {
    while (this.idle.length && this.queue.length) {
      const w = this.idle.pop(), q = this.queue.shift();
      this.jobs.set(w, q);
      w.postMessage(q.job);
    }
  }
  done(w, m) {
    const q = this.jobs.get(w);
    this.jobs.delete(w);
    this.idle.push(w);
    if (m.error) q.reject(new Error(`quadro ${m.f}: ${m.error}`)); else q.resolve(m);
    this.pump();
  }
  fail(e) {
    this.failed = e;
    for (const q of [...this.jobs.values(), ...this.queue]) q.reject(e);
    this.jobs.clear();
    this.queue = [];
  }
  close() { return Promise.all(this.workers.map((w) => w.terminate())); }
}

// Renderiza os quadros pedidos e entrega na ordem, com no máximo `win` quadros prontos esperando.
async function eachFrame(frames, ctx, kind, onFrame) {
  if (!ctx.pool) {
    // PNG e JPG: a compressão roda nas threads do libuv (encode, os mesmos bytes do toBuffer) enquanto os próximos
    // quadros são desenhados; até ENCODES por vez, entregues na ordem
    const busy = [];
    const next = async () => { const [f, p] = busy.shift(); await onFrame(f, await p); };
    for (const f of frames) {
      const cv = W.film.renderFrame(ctx.model, f, { scale: ctx.scale, transparent: ctx.transparent, subs: ctx.subs, lang: ctx.lang });
      if (kind === 'gif') {
        await onFrame(f, packFrame(cv, ctx.transparent, ctx.dither));
      } else if (kind === 'raw') {
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        await onFrame(f, { w: cv.width, h: cv.height, buf: Buffer.from(d.buffer, d.byteOffset, d.byteLength) });
      } else {
        const out = ctx.nameOf(f), w = cv.width, h = cv.height;
        const p = (kind === 'jpg' ? cv.encode('jpeg', ctx.quality) : cv.encode('png')).then((bytes) => {
          fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
          fs.writeFileSync(out, bytes);
          return { w, h, bytes: bytes.length };
        });
        p.catch(() => {}); // um erro aparece no await, na vez dele
        busy.push([f, p]);
        if (busy.length >= ENCODES) await next();
      }
      // uma volta no laço de eventos: o canvas só devolve a memória das telas e dos pixels lidos aí (sem isso,
      // ~24 MB por quadro 1080p ficam presos até o fim)
      await new Promise((res) => setImmediate(res));
    }
    while (busy.length) await next();
    return;
  }
  const win = ctx.jobs * 3, inflight = new Map();
  const send = (i) => inflight.set(i, ctx.pool.run({ f: frames[i], kind, out: kind === 'raw' || kind === 'gif' ? null : path.resolve(ctx.nameOf(frames[i])), quality: ctx.quality, dither: ctx.dither }));
  for (let i = 0; i < Math.min(win, frames.length); i++) send(i);
  for (let i = 0; i < frames.length; i++) {
    const r = await inflight.get(i);
    inflight.delete(i);
    if (i + win < frames.length) send(i + win);
    if (r.buf) r.buf = Buffer.from(r.buf);
    await onFrame(frames[i], r);
  }
}

function progress(label, total, quiet) {
  const t0 = Date.now(), tty = process.stderr.isTTY;
  let lastPct = 0;
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return {
    tick(done) {
      if (quiet) return;
      const el = (Date.now() - t0) / 1000, rate = done / Math.max(0.001, el), pct = Math.floor((done / total) * 100);
      const line = `${label}: quadro ${done}/${total} (${pct}%) · ${rate.toFixed(1)} q/s · falta ${clock((total - done) / Math.max(0.001, rate))}`;
      if (tty) process.stderr.write(`\r${line}\x1b[K`);
      else if (pct >= lastPct + 10 || done === total) { lastPct = pct - (pct % 10); console.error(line); }
    },
    end() { if (!quiet && tty) process.stderr.write('\r\x1b[K'); return (Date.now() - t0) / 1000; },
  };
}

// ---------- exportação ----------
// h: { save, usage, Fail, paint, withSuffix, kb } da linha de comando
async function exportFilm(model, o, format, source, h) {
  const tl = W.film.timeline(model);
  if (!tl.frames) h.usage('o filme não tem nenhum quadro (falta shot … dur=?)');
  const fps = tl.fps;
  if (format === 'svg') h.usage('SVG não vale para filme (use mp4, mov, webm, gif ou png)');
  if (format === 'sheet' || format === 'godot' || format === 'build') h.usage('sprite sheet, Godot e pintura são para desenhos de jogo; um filme sai em vídeo (mp4, mov, webm), gif ou png');

  // quais quadros: o filme todo, um shot, um trecho
  let entries = tl.entries;
  if (o.shot) {
    const want = o.shot;
    entries = tl.entries.filter((e) => e.name === want || e.name.endsWith('/' + want) || String(e.index + 1) === want);
    if (!entries.length) h.usage(`shot "${want}" não existe (tem: ${tl.entries.map((e) => e.name).join(', ')})`);
  }
  const t2f = (s, what) => {
    const t = parseTime(s, fps);
    if (isNaN(t)) h.usage(`${what} inválido "${s}" (use 2s, 48f, 1m30s ou 00:01:12)`);
    return Math.round(t * fps);
  };
  const from = o.from !== null ? t2f(o.from, '--from') : 0, to = o.to !== null ? t2f(o.to, '--to') : Infinity;
  const range = (list) => {
    const out = [];
    for (const e of list) for (let f = e.start; f < e.start + e.frames; f++) if (f >= from && f < to) out.push(f);
    return out;
  };

  // --contact: a folha de conferência, uma linha por plano, um quadro a cada N segundos contados do começo do plano
  // (ou do --from); sem N, o menor intervalo (1, 2, 5, 10 s…) que dá até uns 120 quadros
  if (o.contact) {
    if (format !== 'png' && format !== 'jpg') h.usage('--contact sai em png ou jpg');
    if (o.shots || o.frames) h.usage('a folha de conferência já tem uma linha por plano: use --contact sem --shots e --frames');
    const lo = (e) => Math.max(e.start, from), hi = (e) => Math.min(e.start + e.frames, to);
    const pick = (N) => entries.filter((e) => hi(e) > lo(e)).map((e) => {
      const frames = [];
      for (let k = 0; ; k++) {
        const f = lo(e) + Math.round(k * N * fps);
        if (f >= hi(e)) break;
        frames.push(f);
      }
      return { title: e.name, info: `${W.exporter.contactTime(lo(e) / fps)} a ${W.exporter.contactTime(hi(e) / fps)}`, frames };
    });
    const count = (gs) => gs.reduce((n, g) => n + g.frames.length, 0);
    let N, groups;
    if (o.contact === true) {
      for (N of [1, 2, 5, 10, 15, 30, 60, 120, 300, 600]) { groups = pick(N); if (count(groups) <= 120) break; }
    } else {
      N = parseTime(o.contact, fps);
      if (!(N > 0)) h.usage(`--contact: intervalo inválido "${o.contact}" (ex.: --contact=2, 2s, 500ms ou 12f)`);
      N = Math.max(N, 1 / fps);
      groups = pick(N);
    }
    if (!groups.length) h.usage('nenhum quadro no trecho pedido');
    let cv;
    try {
      cv = W.exporter.filmContactCanvas(model, groups, { scale: o.scaleSet ? o.scale : null, cols: o.cols, fps, subs: !!(o.burnSubs || model.film.burn), lang: o.lang });
    } catch (e) {
      if (!e.big) throw e;
      h.usage(`${e.message}: aumente o intervalo (--contact=10), recorte (--shot, --from, --to) ou diminua a escala (-s)`);
    }
    const buf = format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality) : cv.toBuffer('image/png');
    h.save(o.out || `${source.base}_conferencia.${format}`, buf, `${cv.width}×${cv.height}, folha de conferência: ${count(groups)} quadros, um a cada ${W.exporter.contactTime(N)}, ${groups.length} plano${groups.length > 1 ? 's' : ''}`, o.quiet);
    return;
  }
  const tag = (e) => e.name.replace(/[\\/]+/g, '-');
  // --shots: um arquivo por plano, com o nome do plano no fim; --shot com -o: o nome que você deu
  const parts = o.shots ? entries.map((e) => ({ suffix: '_' + tag(e), frames: range([e]) })) : [{ suffix: o.shot && !o.out ? '_' + tag(entries[0]) : '', frames: range(entries) }];
  for (const p of parts) if (!p.frames.length) h.usage(`nenhum quadro no trecho pedido${p.suffix ? ` (${p.suffix.slice(1)})` : ''}`);
  const total = parts.reduce((n, p) => n + p.frames.length, 0);
  const span = (p) => [p.frames[0] / fps, (p.frames[p.frames.length - 1] + 1) / fps];
  const burn = !!(o.burnSubs || model.film.burn);
  // legendas ao lado (filme.srt, e filme.en.srt para outras línguas)
  const writeSubs = (out, p) => {
    if (o.subs === 'none' || format === 'gif') return;
    const [a, b] = span(p);
    for (const lang of W.film.langs(model)) {
      const list = W.film.subtitles(model, a, b, lang);
      if (!list.length) continue;
      const file = out.replace(/(_\d{5})?\.[^./\\]+$/, '') + (lang === model.film.lang ? '' : '.' + lang) + '.' + o.subs;
      h.save(file, Buffer.from(o.subs === 'vtt' ? W.audio.vtt(list) : W.audio.srt(list)), `${list.length} legenda${list.length > 1 ? 's' : ''}${lang === model.film.lang ? '' : ` (${lang})`}`, o.quiet);
    }
  };
  // linha do tempo para o editor de vídeo (EDL, FCPXML) apontando para os vídeos e os sons
  const writeTimelines = (outBase, parts2, kinds) => {
    if (!kinds.length) return;
    const from = parts2[0].frames[0], last = parts2[parts2.length - 1].frames, to = last[last.length - 1] + 1;
    const videos = parts2.map((p) => ({ file: path.resolve(p.file), start: p.frames[0], frames: p.frames.length }));
    const pl = W.nle.plan(model, { from, to, videos, scale: o.scale, audioPath: (c) => (c.media && c.media.path) || null });
    const title = path.basename(outBase);
    for (const k of kinds) {
      const text = k === 'edl' ? W.nle.edl(pl, title) : W.nle.fcpxml(pl, title);
      h.save(`${outBase}.${k}`, Buffer.from(text), `${k === 'edl' ? 'EDL (CMX3600)' : 'FCPXML 1.9'}: ${videos.length} vídeo${videos.length > 1 ? 's' : ''}, ${pl.audio.length} ${pl.audio.length === 1 ? 'som' : 'sons'} em ${pl.lanes} trilha${pl.lanes === 1 ? '' : 's'}, ${pl.markers.length} marcador${pl.markers.length === 1 ? '' : 'es'}`, o.quiet);
    }
  };
  const timelineKinds = [o.edl && 'edl', o.fcpxml && 'fcpxml'].filter(Boolean);

  // só a linha do tempo: os vídeos já foram (ou vão ser) renderizados com o mesmo nome
  if (format === 'edl' || format === 'fcpxml') {
    const outBase = (o.out || `${source.base}.${format}`).replace(/\.[^./\\]+$/, '');
    const parts2 = parts.map((p) => ({ file: h.withSuffix(`${outBase}.${o.ext}`, p.suffix), frames: p.frames }));
    writeTimelines(outBase, parts2, [...new Set([format, ...timelineKinds])]);
    writeSubs(`${outBase}.${o.ext}`, { frames: parts.flatMap((p) => p.frames) });
    return;
  }
  if (timelineKinds.length && VIDEO.includes(format) && o.audio) {
    o.audio = false; // os sons vão em trilhas separadas na linha do tempo
    if (!o.quiet) console.error(h.paint('2', 'com --edl/--fcpxml o vídeo sai sem o som misturado: cada som vai numa trilha da linha do tempo'));
  }

  const clipsOf = (p) => {
    if (!o.audio) return [];
    const [a, b] = span(p);
    const all = W.film.audioClips(model, a, b), ok = all.filter((c) => c.media && c.media.path);
    if (ok.length < all.length && !o.quiet) console.error(h.paint('33', 'aviso') + `: som não encontrado: ${all.filter((c) => !(c.media && c.media.path)).map((c) => c.a.file).join(', ')}`);
    return ok;
  };

  // só o som (a mistura dos audio), para o editor de vídeo
  if (format === 'wav') {
    const bin = findFfmpeg(o.ffmpeg);
    if (!bin) throw new h.Fail('não achei o ffmpeg (precisa dele para misturar o som)', 2);
    for (const p of parts) {
      const out = h.withSuffix(o.out || `${source.base}.wav`, p.suffix);
      const clips = clipsOf(p), dur = p.frames.length / fps;
      if (!clips.length) h.usage('o trecho não tem som (audio)');
      const mix = audioMix(clips, 0, dur);
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
      const r = spawnSync(bin, ['-y', '-hide_banner', '-loglevel', 'error', ...mix.inputs, '-filter_complex', mix.filter, '-map', '[aout]', '-t', dur.toFixed(4), '-c:a', 'pcm_s16le', out], { encoding: 'utf8' });
      if (r.status !== 0) throw new h.Fail(`o ffmpeg falhou: ${(r.stderr || '').trim()}`, 3);
      if (!o.quiet) console.log(`${h.paint('32', 'salvo')} ${out}  ${h.paint('2', `48 kHz estéreo, ${W.film.timecode(p.frames.length, fps)}, ${new Set(clips.map((c) => c.a)).size} ${new Set(clips.map((c) => c.a)).size > 1 ? 'sons' : 'som'} · ${h.kb(fs.statSync(out).size)}`)}`);
      writeSubs(out, p);
    }
    return;
  }

  // um quadro só
  if (format === 'txt' && o.frames) h.usage('o .txt do filme sai de um quadro só (use --time ou --frame)');
  const single = (format === 'png' || format === 'jpg' || format === 'txt') && !o.frames;
  if (single) {
    let f = o.time !== null ? t2f(o.time, '--time') : o.frame;
    if (o.shot && o.time === null && !o.frameSet) f = entries[0].start;
    if (f >= tl.frames) h.usage(`o filme vai do quadro 0 ao ${tl.frames - 1} (${W.film.timecode(tl.frames - 1, fps)})`);
    const cv = W.film.renderFrame(model, f, { scale: o.scale, transparent: o.transparent && format !== 'jpg', subs: burn, lang: o.lang });
    // .txt: as letras do art ascii, quando o quadro inteiro está nesse estilo
    if (format === 'txt' && !cv.artText) h.usage(`o .txt sai quando o quadro inteiro está em art ascii (o quadro ${f} não está)`);
    const buf = format === 'txt' ? Buffer.from(cv.artText) : format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality) : cv.toBuffer('image/png');
    const loc = W.film.locate(model, f);
    h.save(o.out || `${source.base}_${String(f).padStart(5, '0')}.${format}`, buf, `${cv.width}×${cv.height}, quadro ${f} (${W.film.timecode(f, fps)}, shot ${loc.entry.name})`, o.quiet);
    return;
  }

  let jobs = o.jobs === null ? (total >= 48 ? Math.max(1, Math.min(8, (os.availableParallelism ? os.availableParallelism() : os.cpus().length) - 1)) : 1) : o.jobs;
  jobs = Math.max(1, Math.min(jobs, total));
  const ctx = { model, scale: o.scale, transparent: o.transparent && format !== 'jpg' && format !== 'mp4' && format !== 'mkv', quality: o.quality, jobs, pool: null, nameOf: null, subs: burn, lang: o.lang, dither: o.dither };
  if (o.transparent && (format === 'mp4' || format === 'mkv') && !o.quiet) console.error(h.paint('33', 'aviso') + `: ${format} não guarda transparência; use .mov (ProRes 4444), .webm ou --frames (PNG)`);
  if (jobs > 1) ctx.pool = new Pool(jobs, { src: source.src, name: path.basename(source.name), dir: source.dir, scale: ctx.scale, transparent: ctx.transparent, subs: burn, lang: o.lang, cues: autoCues(model) });
  const summary = (secs, n) => { n = n || total; return `${n} quadros em ${secs.toFixed(1)}s (${(n / Math.max(0.001, secs)).toFixed(1)} q/s${jobs > 1 ? `, ${jobs} threads` : ''})`; };

  try {
    if (VIDEO.includes(format)) {
      const bin = findFfmpeg(o.ffmpeg);
      if (!bin) throw new h.Fail('não achei o ffmpeg. Instale (https://ffmpeg.org; no Windows: winget install ffmpeg), passe --ffmpeg <caminho> ou exporte quadros com --frames -o quadros/q.png', 2);
      for (const p of parts) {
        const out = h.withSuffix(o.out || `${source.base}.${format}`, p.suffix);
        fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
        const bar = progress(path.basename(out), p.frames.length, o.quiet);
        let proc = null, errText = '', closed = null, size = null, n = 0;
        const clips = clipsOf(p);
        await eachFrame(p.frames, ctx, 'raw', async (f, r) => {
          if (!proc) {
            size = [r.w, r.h];
            const audio = clips.length ? { clips, dur: p.frames.length / fps } : null;
            proc = spawn(bin, ffmpegArgs(format, r.w, r.h, fps, { transparent: ctx.transparent, crf: o.crf, small: o.small, audio }, out), { stdio: ['pipe', 'ignore', 'pipe'] });
            proc.stderr.on('data', (d) => { errText += d; });
            proc.stdin.on('error', () => {});
            closed = new Promise((res) => proc.on('close', res));
          }
          if (proc.exitCode !== null) throw new h.Fail(`o ffmpeg parou: ${errText.trim() || 'sem mensagem'}`, 3);
          if (!proc.stdin.write(r.buf)) {
            await new Promise((res) => {
              const go = () => { proc.stdin.off('drain', go); proc.off('close', go); res(); };
              proc.stdin.once('drain', go);
              proc.once('close', go);
            });
          }
          bar.tick(++n);
        });
        proc.stdin.end();
        const code = await closed;
        const secs = bar.end();
        if (code !== 0) throw new h.Fail(`o ffmpeg falhou (${code}): ${errText.trim()}`, 3);
        const bytes = fs.statSync(out).size;
        if (!o.quiet) console.log(`${h.paint('32', 'salvo')} ${out}  ${h.paint('2', `${size[0]}×${size[1]}, ${fps} fps, ${W.film.timecode(p.frames.length, fps)}${clips.length ? `, com ${new Set(clips.map((c) => c.a)).size} ${new Set(clips.map((c) => c.a)).size > 1 ? 'sons' : 'som'}` : ''} · ${h.kb(bytes)} · ${summary(secs, p.frames.length)}`)}`);
        writeSubs(out, p);
        p.file = out;
      }
      if (timelineKinds.length) {
        const outBase = (o.out || `${source.base}.${format}`).replace(/\.[^./\\]+$/, '') + (o.shot && !o.shots ? parts[0].suffix : '');
        writeTimelines(outBase, parts, timelineKinds);
        // legendas do trecho inteiro, alinhadas com a linha do tempo
        if (parts.length > 1) writeSubs(`${outBase}.${format}`, { frames: parts.flatMap((q) => q.frames) });
      }
      return;
    }

    if (format === 'gif') {
      if (total > 900 && !o.quiet) console.error(h.paint('33', 'aviso') + `: GIF com ${total} quadros fica enorme; para filme use .mp4`);
      for (const p of parts) {
        const out = h.withSuffix(o.out || `${source.base}.gif`, p.suffix);
        const bar = progress(path.basename(out), p.frames.length, o.quiet);
        // quadro a quadro, sem guardar os pixels: as cores de cada quadro entram na conta da paleta, e ele fica
        // guardado só como a cor de 15 bits de cada ponto, comprimida (gifframe.js; o mesmo GIF de W.gif.encode,
        // com ~1/60 da memória)
        const H = W.gif.histogram(), packs = [];
        let size = null;
        await eachFrame(p.frames, ctx, 'gif', async (f, r) => {
          W.gif.addColors(H, r.colors);
          packs.push(r.keys);
          size = size || [r.w, r.h];
          bar.tick(packs.length);
        });
        // a paleta pronta: cada quadro de volta, direto para o arquivo
        const delay = packs.map((_, i) => Math.round(((i + 1) * 100) / fps) - Math.round((i * 100) / fps));
        const g = W.gif.writer(W.gif.paletteOf(H, ctx.transparent ? 255 : 256), size[0], size[1], packs.length, { delay, loop: 0, transparent: ctx.transparent });
        fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
        const fd = fs.openSync(out, 'w');
        let bytes = 0, done = false;
        const flush = () => { const b = g.out.drain(); fs.writeSync(fd, b); bytes += b.length; };
        try {
          flush();
          for (let i = 0; i < packs.length; i++) {
            const K = unpackKeys(packs[i]);
            packs[i] = null;
            g.frame(K, i);
            flush();
          }
          g.end();
          flush();
          done = true;
        } finally {
          fs.closeSync(fd);
          // sem o GIF pela metade
          if (!done) fs.rmSync(out, { force: true });
        }
        const secs = bar.end();
        if (!o.quiet) console.log(`${h.paint('32', 'salvo')} ${out}  ${h.paint('2', `${size[0]}×${size[1]} · ${summary(secs)} · ${h.kb(bytes)}`)}`);
      }
      return;
    }

    // sequência de imagens, com o número do quadro do filme no nome (o editor de vídeo junta na ordem)
    for (const p of parts) {
      const pattern = h.withSuffix(o.out || `${source.base}.${format}`, p.suffix);
      ctx.nameOf = (f) => h.withSuffix(pattern, '_' + String(f).padStart(5, '0'));
      const bar = progress(path.basename(pattern), p.frames.length, o.quiet);
      let n = 0, bytes = 0, size = null;
      await eachFrame(p.frames, ctx, format, async (f, r) => { n++; bytes += r.bytes; size = size || [r.w, r.h]; bar.tick(n); });
      const secs = bar.end();
      writeSubs(pattern, p);
      if (!o.quiet) console.log(`${h.paint('32', 'salvo')} ${ctx.nameOf(p.frames[0])} … ${path.basename(ctx.nameOf(p.frames[p.frames.length - 1]))}  ${h.paint('2', `${size[0]}×${size[1]}, ${fps} fps · ${h.kb(bytes)} · ${summary(secs)}`)}`);
    }
  } finally {
    if (ctx.pool) await ctx.pool.close();
  }
}

// resumo do filme para --info
function filmInfo(m) {
  const tl = W.film.timeline(m), F = m.film, out = [];
  const secs = (s) => `${Math.round(s * 100) / 100}s`;
  const bg = !m.canvas.bg ? 'transparente' : typeof m.canvas.bg === 'string' ? m.canvas.bg : `gradiente ${m.canvas.bg.name}`;
  out.push(`filme    ${m.canvas.w} × ${m.canvas.h}, ${F.fps} fps, ${secs(tl.duration)} (${tl.frames} quadros, ${W.film.timecode(tl.frames, F.fps)}), fundo ${bg}`);
  const fin = Object.entries({ bloom: m.finish.bloom, vignette: m.finish.vignette, grain: m.finish.grain, posterize: m.finish.posterize, oldfilm: m.finish.oldfilm, vhs: m.finish.vhs, crt: m.finish.crt, glitch: m.finish.glitch, pixel: m.finish.pixel > 1 && m.finish.pixel }).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`);
  if (fin.length) out.push(`acabamento ${fin.join(' ')}`);
  // art: o do filme todo e o dos atores (o de cada plano vai na linha dele)
  const artText = (a) => (a.style === 'none' ? 'none' : W.art.describe(a));
  const artActors = (map) => { const by = new Map(); for (const [n, a] of map) by.set(a, [...(by.get(a) || []), n]); return [...by].map(([a, ns]) => `${ns.join(', ')}: ${artText(a)}`); };
  if (F.art) out.push(`art      ${artText(F.art)}`);
  for (const t of artActors(F.artActors)) out.push(`art      ${t}`);
  if (m.ambient) out.push(`ambiente ${m.ambient.c} × ${m.ambient.power}`);
  if (m.lights.size) out.push(`luzes    ${[...m.lights.values()].map((l) => `${l.name} (${l.type}, ${l.c} × ${l.power})`).join(', ')}`);
  const actor = (a) => {
    const extra = [a.anim && `anim ${a.anim}`, a.depth !== 1 && `depth ${a.depth}`, a.screen && 'screen', !a.show && 'hidden', a.variant && `variante ${a.variant}`, !a.model && 'NÃO CARREGOU'].filter(Boolean);
    return `${a.name} (${a.file}${extra.length ? ', ' + extra.join(', ') : ''})`;
  };
  if (F.actors.length) out.push(`atores   ${F.actors.map(actor).join(', ')}`);
  const own = m.layers.filter((L) => L.items.length);
  if (own.length) out.push(`camadas  ${own.map((L) => L.name + (L.depth !== 1 ? ` (depth ${L.depth})` : '') + (L.screen ? ' (screen)' : '') + (L.only ? ` (only ${L.only.join(',')})` : '')).join(', ')}`);
  if (tl.audios.length) {
    out.push(`sons     ${tl.audios.length}`);
    for (const c of tl.audios) {
      const a = c.a, notes = [a.file];
      if (!a.media) notes.push('NÃO ACHEI');
      if (a.lips) notes.push(`boca de ${a.lips}${a.cues ? ' (Rhubarb)' : ''}`);
      if (a.loop) notes.push('loop');
      if (a.vol !== 1) notes.push(`vol ${a.vol}`);
      out.push(`  ${a.name.padEnd(16)} ${W.film.timecode(Math.round(c.start * F.fps), F.fps)}  ${secs(c.end - c.start).padStart(6)}  ${notes.join(' · ')}`);
    }
  }
  if (tl.subs.length) out.push(`legendas ${tl.subs.length} (${W.film.langs(m).join(', ')})${F.burn ? ', desenhadas no vídeo' : ''}`);
  if (tl.marks.length) out.push(`marcadores ${tl.marks.map((k) => `${k.name} ${W.film.timecode(Math.round(k.start * F.fps), F.fps)}`).join(', ')}`);
  out.push(`planos   ${tl.entries.length}`);
  for (const e of tl.entries) {
    const s = e.shot, c = s.cam, notes = [];
    notes.push(c.follow ? `câmera segue ${c.follow}` : `câmera ${Math.round(c.x)},${Math.round(c.y)}`);
    if (c.zoom !== 1) notes.push(`zoom ${c.zoom}`);
    if (s.actors.length) notes.push(`atores ${s.actors.map((a) => a.name).join(', ')}`);
    const keys = [...s.tracks.values()].reduce((n, t) => n + t.keys.length, 0);
    if (keys) notes.push(`${keys} mudança(s) com at`);
    if (s.trans) notes.push(`entra com ${s.trans.type} (${secs(s.trans.dur)})`);
    if (s.art) notes.push(`art ${artText(s.art)}`);
    if (s.artActors && s.artActors.size) notes.push(...artActors(s.artActors).map((t) => `art de ${t}`));
    // plano de uma cena (outro arquivo): o art que vem do arquivo da cena, quando o plano não tem o próprio
    const scenes = (e.chain || []).slice(1).reverse();
    const sceneArt = scenes.find((ow) => ow.film.art !== undefined);
    if (!s.art && sceneArt) notes.push(`art da cena ${artText(sceneArt.film.art)}`);
    for (const ow of scenes) if (ow.film.artActors.size) notes.push(...artActors(ow.film.artActors).map((t) => `art de ${t} (da cena)`));
    out.push(`  ${e.name.padEnd(16)} ${W.film.timecode(e.start, F.fps)}  ${secs(e.frames / F.fps).padStart(6)}  ${String(e.frames).padStart(5)} quadros  ${notes.join(' · ')}`);
    // speed=auto: a passada de cada animação e o ritmo dela enquanto o ator anda (negativo: de ré)
    for (const ac of s.actorMap.values()) {
      const r = W.film.autoReport(s, ac);
      if (!r || !r.anims.size) continue;
      const each = [...r.anims].map(([n, a]) => (a.stride === null ? `${n} sem passada (toca em 1)` : `${n} (passada ${Math.round(a.stride * 10) / 10} px/s): ${a.lo === null ? 'parado' : a.lo === a.hi ? `${a.lo}×` : `de ${a.lo}× a ${a.hi}×`}`));
      out.push(`    speed=auto ${ac.name}: ${each.join(' · ')}`);
    }
    // metamorfoses (morph=): quem vira quem, quem nasce e quem some, na escrita do pairs= e do born=
    for (const mo of s.morphs || []) {
      if (mo.skip) continue;
      out.push(`    metamorfose ${mo.from} -> ${mo.to} em ${secs(mo.t)} (${secs(mo.dur)})`);
      const p = W.film.morphPlan(s, mo);
      if (!p) continue;
      const pn = W.scene.partName, list = (xs) => xs.map(([x, y]) => `${pn(x)}->${pn(y)}`).join(', ');
      if (p.pairs.length) out.push(`      vira: ${list(p.pairs)}`);
      if (p.born.length) out.push(`      nascem: ${list(p.born)}`);
      if (p.gone.length) out.push(`      somem: ${list(p.gone)}`);
    }
  }
  return out.join('\n');
}

module.exports = { exportFilm, filmInfo, parseTime, findFfmpeg, ffmpegArgs, VIDEO, ENCODES };
