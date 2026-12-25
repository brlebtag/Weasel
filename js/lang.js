/* Weasel — leitura da linguagem: cada linha vira uma instrução, e as instruções viram o modelo do desenho. */
(function (W) {
  'use strict';
  const M = W.geom.M;

  const KEYWORDS = {
    canvas: 'setup', finish: 'setup', art: 'setup', unity: 'setup', palette: 'setup', gradient: 'setup', pattern: 'setup', let: 'setup', variant: 'setup', include: 'setup', ref: 'setup',
    layer: 'draw', shape: 'draw', stroke: 'draw', line: 'draw', ellipse: 'draw', rect: 'draw', text: 'draw', emitter: 'draw',
    def: 'comp', end: 'comp', use: 'comp', stamp: 'comp', repeat: 'comp', group: 'comp',
    bone: 'rig', cloth: 'rig', ik: 'rig', anim: 'rig', key: 'rig', event: 'rig', expr: 'rig',
    light: 'fx', ambient: 'fx',
    film: 'film', scene: 'film', shot: 'film', actor: 'film', camera: 'film', at: 'film', audio: 'film', sub: 'film', mark: 'film', mouth: 'rig',
    box: 'game', godot: 'game', tileset: 'game', tile: 'game', terrain: 'game', point: 'game',
    views: 'rig',
    export: 'setup',
  };
  const FILM_CMDS = new Set(['scene', 'shot', 'actor', 'camera', 'at', 'audio', 'sub', 'mark']);
  // os formatos do export (os mesmos do -f da linha de comando)
  const EXPORT_FORMATS = ['png', 'jpg', 'gif', 'webp', 'svg', 'txt', 'sheet', 'godot', 'tscn', 'build', 'mp4', 'mov', 'webm', 'mkv'];
  // bocas do lip sync (padrão do Rhubarb Lip Sync): A fechada … F biquinho, G F/V, H L, X descanso
  const VISEMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'X'];
  // as direções do dirs= de uma camada solid e o giro de cada uma
  const SOLID_DIRS = { 3: ['down', 'right', 'up'], 4: ['down', 'right', 'up', 'left'], 5: ['down', 'down_right', 'right', 'up_right', 'up'], 8: ['down', 'down_right', 'right', 'up_right', 'up', 'up_left', 'left', 'down_left'] };
  const DIR_YAW = { down: 0, down_right: 45, right: 90, up_right: 135, up: 180, up_left: -135, left: -90, down_left: -45 };
  // os estilos que pintam forma por forma: nos sólidos, eles só veem a silhueta de cada peça
  const FLAT_ART = new Set(['sketch', 'marker', 'pencil', 'crayon', 'chalk', 'watercolor', 'lines', 'neon', 'cutout', 'clay', 'glass', 'embroidery', 'stitch', 'mosaic', 'knit']);
  const DRAWABLE = new Set(['shape', 'stroke', 'line', 'ellipse', 'rect', 'text', 'emitter']);
  // as linhas que põem cópias de um def: uma (use) ou várias ao longo de um traço (stamp)
  const COPIES = new Set(['use', 'stamp']);
  const CLOSED = new Set(['shape', 'ellipse', 'rect']);
  const COMMON = ['c', 'bone', 'bones', 'cloth', 'opacity', 'mirror', 'cut', 'clip', 'emit'];
  const OUTLINE = ['ink', 'inkc', 'weight', 'inkon', 'weld'];
  // 2.5D: profundidade, giro 3D e perspectiva (todas as formas); espessura e verso (formas fechadas)
  const DEPTH = ['z', 'yaw', 'pitch', 'persp'];
  const SOLID = ['thick', 'thickc', 'back'];
  // a borda tremida (rough=) e o sorteio de novo a cada N quadros (boil=): nas formas e na camada
  const ROUGH = ['rough', 'boil'];
  // o volume dentro da forma: a sombra e a luz junto da borda
  const VOL = ['inshadow', 'inlight'];
  // numa camada solid (js/solid.js): fundir (merge=), pintar na superfície (paint=), o brilho e a sombra da peça
  const BODY = ['merge', 'paint', 'shine', 'shade'];
  const ATTRS = {
    canvas: ['bg', 'light'],
    finish: ['inner', 'pixel', 'bloom', 'vignette', 'grain', 'posterize', 'oldfilm', 'vhs', 'crt', 'glitch', 'outline', 'dissolve', 'dissolvesize', 'dissolvedir'],
    art: ['size', 'palette', 'dither', 'chars', 'steps', 'shadow', 'gap', 'angle', 'tones', 'c', 'w', 'inks', 'shift', 'lead', 'grout', 'levels', 'paper', 'boil', 'seed', 'actor'],
    unity: ['unit', 'root', 'collider'],
    layer: ['ground', 'dirs', 'terrain', 'clip', 'cut', 'rough', 'boil', 'only', 'view', 'angle', 'opacity', 'blend', 'blur', 'glow', 'shadow', 'tint', 'brightness', 'saturate', 'contrast', 'hue', 'outline', 'dissolve', 'dissolvesize', 'dissolvedir', 'wave', 'wavespeed', 'reflect', 'trail', 'cast', 'from', 'rim', 'shade', 'depth', 'yaw', 'pitch', 'persp', 'pivot', 'horizon', 'iso', 'mirror', 'hide', 'copy'],
    bone: ['parent', 'pivot', 'sway', 'bob', 'jitter', 'spring', 'path', 'turn', 'yaw', 'pitch', 'persp', 'round', 'side', 'lat', 'tip', 'shorten', 'back', 'follow'],
    // três vistas (docs/planos/tres-vistas.md): tilt= é o ângulo da câmera do jogo, em graus
    views: ['tilt', 'lateral'],
    cloth: ['pivot', 'tension', 'bone', 'swing', 'drag'],
    ik: ['bones', 'foot', 'target', 'bend'],
    anim: ['frames', 'fps', 'mix', 'bones', 'feet', 'from', 'to', 'every', 'pairs', 'born', 'ground', 'wind', 'blend'],
    use: ['scale', 'rot', 'flip', 'bone', 'cloth', 'opacity', 'z', 'weld'],
    stamp: ['gap', 'vary', 'turn', 'taper', 'seed', 'scale', 'rot', 'bone', 'cloth', 'opacity', 'z', 'smooth'],
    light: ['c', 'power', 'radius', 'glow', 'bone', 'flicker', 'aim', 'cone', 'rim'],
    ambient: ['c', 'power'],
    pattern: ['c', 'bg', 'gap', 'w', 'r', 'angle', 'scale', 'amount', 'seed'],
    shape: [...COMMON, ...VOL, ...OUTLINE, 'smooth', ...ROUGH, 'join', ...DEPTH, ...SOLID, ...BODY, 'solid', 'drape', 'folds'],
    ellipse: [...COMMON, ...VOL, ...OUTLINE, 'rot', ...ROUGH, ...DEPTH, ...SOLID, ...BODY],
    rect: [...COMMON, ...VOL, ...OUTLINE, 'r', 'rot', 'corner', ...ROUGH, 'join', ...DEPTH, ...SOLID, ...BODY],
    stroke: [...COMMON, 'w', 'taper', 'cap', 'smooth', 'limb', 'hip', 'on', 'foot', 'target', 'bend', 'ink', 'inkc', ...ROUGH, ...DEPTH, ...BODY],
    line: [...COMMON, 'w', 'dash', 'ink', 'inkc', ...ROUGH, 'join', ...DEPTH, ...BODY],
    text: [...COMMON, 'ink', 'inkc', 'size', 'font', 'align', 'rot', ...DEPTH, 'paint'],
    emitter: ['c', 'bone', 'opacity', 'emit', 'rate', 'burst', 'life', 'speed', 'angle', 'spread', 'gravity', 'wind', 'drag', 'size', 'shape', 'area', 'seed', 'fadein', 'z'],
    film: ['fps', 'dur', 'lang', 'subs', 'subsize', 'subc'],
    audio: ['at', 'from', 'dur', 'vol', 'lips', 'cues', 'text', 'lang'],
    sub: ['dur', 'lang'],
    mouth: VISEMES,
    shot: ['dur', 'in'],
    mark: [],
    actor: ['scale', 'rot', 'flip', 'depth', 'anim', 'speed', 'opacity', 'origin', 'variant', 'hide', 'path', 'turn', 'expr'],
    camera: ['zoom', 'rot', 'shake', 'follow', 'offset', 'lag', 'fade', 'fadec', 'lens', 'fog', 'haze'],
    box: ['bone', 'only'],
    point: ['bone'],
    ref: ['scale', 'rot', 'opacity', 'only', 'frames'],
    godot: ['body', 'root', 'normal', 'name', 'rig', 'ui', 'slice', 'pad', 'fontc', 'stretch', 'pack'],
    export: ['scale', 'format', 'anim', 'frame', 'variant', 'expr', 'bg', 'art', 'layers', 'maps', 'range'],
    repeat: ['if'],
    tileset: ['size'],
    tile: ['collision', 'terrain', 'match'],
    terrain: ['layout'],
  };
  const FLAGS = {
    layer: ['guide', 'hidden', 'lock', 'lit', 'unlit', 'screen', 'front', 'floor', 'zsort', 'iso', 'solid', 'soft'], anim: ['once', 'loop', 'turn', 'ground'], gradient: ['linear', 'radial', 'box', 'canvas'], light: ['point', 'spot', 'dir'], pattern: ['hatch', 'dots', 'cross', 'noise', 'stain', 'speck', 'wood'],
    shape: ['hidden', 'lock', 'billboard'], stroke: ['hidden', 'lock', 'billboard'], line: ['hidden', 'lock', 'billboard'], ellipse: ['hidden', 'lock', 'billboard'], rect: ['hidden', 'lock', 'billboard'], text: ['hidden', 'lock', 'bold', 'italic', 'billboard'], emitter: ['hidden', 'lock'],
    use: ['lock', 'billboard'],
    stamp: ['alt', 'closed', 'lock'],
    group: ['lock'],
    bone: ['turns'],
    actor: ['screen', 'bg', 'hidden', 'unlit', 'front'],
    audio: ['loop'],
    box: ['body', 'hit', 'hurt', 'rect', 'circle', 'capsule', 'off'],
    tileset: ['auto', 'iso'],
    tile: ['solid', 'oneway'],
    terrain: ['solid', 'oneway'],
    ref: ['lock', 'hidden', 'front'],
    export: ['trim', 'frames', 'split'],
    palette: ['strict'],
    godot: ['default'],
    art: ['outline', 'small', 'color', 'old', 'bw', 'frame'],
  };
  // lock: só o editor lê (o desenho não deixa escolher nem arrastar a linha); a imagem não muda
  const DRAW_FLAGS = new Set(['hidden', 'lock', 'bold', 'italic', 'billboard']);
  const PARTICLE_SHAPES = ['dot', 'soft', 'square', 'streak', 'star'];
  // order = above=/below= (pinta logo depois/antes de outra forma ou camada); draw = quanto já foi desenhado (0 a 1)
  const PROPS = { opacity: 'num', show: 'step', c: 'color', inkc: 'color', w: 'width', ink: 'width', shape: 'shape', draw: 'num', above: 'order', below: 'order', yaw: 'free', pitch: 'free', z: 'free' };
  // os efeitos ponto a ponto (js/pixfx.js) que a key anima: a palavra e um exemplo da linha
  const PIX_KEYS = new Map([['outline', 'outline=4,#ffffff'], ['dissolve', 'dissolve=0,#ffb347'], ['wave', 'wave=water,5,17']]);
  const LAYER_PROPS = { opacity: 'num', show: 'step', blur: 'free', glow: 'free', tint: 'free', brightness: 'free', saturate: 'free', contrast: 'free', hue: 'free', outline: 'free', dissolve: 'free', wave: 'free', above: 'order', below: 'order', yaw: 'free', pitch: 'free' };
  // o que a key anima no desenho inteiro (key 6 finish.outline=4)
  const FINISH_PROPS = { outline: 'free', dissolve: 'free' };
  const LIGHT_PROPS = { power: 'free', radius: 'free', c: 'color', glow: 'free', aim: 'free', cone: 'free' };
  // o que o "at" muda num filme (xy = par x,y; step = troca de uma vez, sem transição)
  const ACTOR_PROPS = { pos: 'xy', x: 'free', y: 'free', scale: 'scale', rot: 'free', opacity: 'num', depth: 'pos', speed: 'stepnum', anim: 'anim', flip: 'flip', show: 'step', variant: 'variant', along: 'free', expr: 'expr', morph: 'morph' };
  // osso.along: quanto do caminho (path=) o osso já andou, de 0 a 1; osso.yaw / osso.pitch: o giro 3D;
  // osso.z: num arquivo com vistas (layer … view=), o quanto o osso anda para a frente (positivo) ou para trás
  const BONE_PROPS = { along: 'free', yaw: 'free', pitch: 'free', z: 'free' };
  // lens = zoom de verdade (aproxima tudo igual); fog = cor da névoa da distância; haze = profundidade com metade de névoa
  const CAMERA_PROPS = { pos: 'xy', x: 'free', y: 'free', zoom: 'pos', rot: 'free', shake: 'px', follow: 'actor', offset: 'xy', lag: 'stepnum', fade: 'num', fadec: 'color', lens: 'pos', fog: 'color', haze: 'pos' };
  // formas do próprio arquivo do filme (mapas, setas, títulos)
  const SHAPE_AT_PROPS = { draw: 'num', opacity: 'num', show: 'step', yaw: 'free', pitch: 'free', z: 'free' };
  // o que só muda a aparência: numa forma ou camada com hidden, não faz nada sem show=1
  // atributos soltos do at (sem alvo.): a curva, a mistura de anim= e os da metamorfose (morph=)
  const AT_PLAIN = new Set(['ease', 'blend', 'dur', 'pairs', 'born', 'in']);
  const HIDE_VISUAL = new Set(['opacity', 'draw', 'blur', 'glow', 'tint', 'brightness', 'saturate', 'contrast', 'hue', 'outline', 'dissolve', 'wave']);
  // transições na entrada de um plano: shot nome dur=4s in=fade,0.5s
  const TRANSITIONS = ['fade', 'wipe', 'slide', 'zoom', 'iris'];
  const FILM_W = 1920, FILM_H = 1080;
  // jogo: caixas (colisão do corpo, golpe, dano) e o tipo do nó raiz da cena do Godot
  const BOX_PROPS = { show: 'step' };
  // as faixas que a linha light e a linha layer usam (numa key, o número passa como está; o --check avisa)
  const KEY_RANGE = {
    light: { power: [0, 20], radius: [1, 100000], glow: [0, 100000], cone: [1, 180] },
    layer: { blur: [0, 500], tint: [0, 1], brightness: [0, 10], saturate: [0, 10], contrast: [0, 10], outline: [0, 200], dissolve: [0, 1], wave: [0, 500] },
  };
  // o que numa key não muda nada no emitter (as partículas usam o c= e o size= da linha)
  const EMIT_STILL = new Set(['c', 'inkc', 'w', 'ink', 'shape']);
  const BOX_KINDS = ['body', 'hit', 'hurt'], BOX_SHAPES = ['rect', 'circle', 'capsule'];
  const GODOT_BODIES = ['character', 'static', 'area', 'rigid', 'node'];
  // a interface no Godot (godot ui=): os estilos de cada tipo de Control. O primeiro é a pose parada; os outros
  // vêm das variantes com o mesmo nome. font: o tipo tem cor de texto (fontc=)
  const GODOT_UI = {
    button: { states: ['normal', 'hover', 'pressed', 'disabled', 'focus', 'hover_pressed'], font: true },
    panel: { states: ['panel'] },
    progress: { states: ['background', 'fill'], font: true },
    separator: { states: ['separator'] },
  };
  // os vizinhos de um bloco no terreno (tile … terrain=nome match=vizinhos): os 4 lados e os 4 cantos, como os pontos cardeais
  const TERRAIN_SIDES = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  // os 13 blocos de sempre (a linha terrain): [coluna, linha, o fim do nome, os vizinhos]. Os 9 em volta em 3×3 e, à
  // direita, os 4 cantos de dentro em 2×2; "-nw" é todos os vizinhos menos o nw (o canto do recorte). Conferido no Godot
  // 4.7.2 com as celas do ZombieEscapeRoom (docs/planos/terrenos-no-tileset.md)
  const TERRAIN_13 = [[0, 0, 'no', 'e,se,s'], [1, 0, 'n', 'w,sw,s,se,e'], [2, 0, 'ne', 'w,sw,s'], [0, 1, 'o', 'n,ne,e,se,s'], [1, 1, '', 'all'], [2, 1, 'l', 'n,nw,w,sw,s'], [0, 2, 'so', 'n,ne,e'], [1, 2, 's', 'w,nw,n,ne,e'], [2, 2, 'se', 'w,nw,n'], [3, 0, 'cc_no', '-nw'], [4, 0, 'cc_ne', '-ne'], [3, 1, 'cc_so', '-sw'], [4, 1, 'cc_se', '-se']];
  const GODOT_STRETCH = ['stretch', 'tile', 'fit'];
  const FINISHES = ['game', 'flat'];
  // art: estilos de arte (a imagem pronta pintada de outro jeito). ART_LATER = os que ainda vão chegar.
  const ART_STYLES = ['pixel', 'ascii', 'toon', 'engraving', 'woodcut', 'halftone', 'stipple', 'comic', 'manga', 'riso', 'stencil', 'silhouette', 'sketch', 'marker', 'pencil', 'crayon', 'chalk', 'watercolor', 'lines', 'neon', 'cutout', 'clay', 'glass', 'embroidery', 'stitch', 'mosaic', 'knit'];
  const ART_LATER = [];
  // boil= e seed= só aparecem (no autocompletar) nos estilos com textura
  const ART_OPTS = {
    pixel: { attrs: ['size', 'palette', 'dither'], flags: ['outline', 'small'] },
    ascii: { attrs: ['size', 'chars', 'levels'], flags: ['color'] },
    toon: { attrs: ['steps', 'shadow'], flags: [] },
    engraving: { attrs: ['gap', 'levels', 'paper', 'boil', 'seed'], flags: [] },
    woodcut: { attrs: ['gap', 'levels', 'paper', 'boil', 'seed'], flags: [] },
    halftone: { attrs: ['size', 'angle', 'levels', 'paper', 'boil', 'seed'], flags: ['color'] },
    stipple: { attrs: ['size', 'c', 'levels', 'paper', 'boil', 'seed'], flags: [] },
    comic: { attrs: ['size', 'shadow', 'shift', 'levels', 'paper', 'boil', 'seed'], flags: ['old', 'bw'] },
    manga: { attrs: ['size', 'shadow', 'tones', 'levels', 'paper', 'boil', 'seed'], flags: [] },
    riso: { attrs: ['inks', 'size', 'shift', 'levels', 'paper', 'boil', 'seed'], flags: [] },
    stencil: { attrs: ['tones', 'c', 'levels', 'paper', 'boil', 'seed'], flags: [] },
    silhouette: { attrs: ['c'], flags: [] },
    sketch: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    marker: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    pencil: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    crayon: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    chalk: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    watercolor: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    cutout: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    clay: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    glass: { attrs: ['size', 'lead', 'paper', 'boil', 'seed'], flags: ['frame'] },
    embroidery: { attrs: ['paper', 'boil', 'seed'], flags: [] },
    stitch: { attrs: ['size', 'paper'], flags: [] },
    mosaic: { attrs: ['size', 'grout', 'paper', 'boil', 'seed'], flags: [] },
    knit: { attrs: ['size', 'paper'], flags: [] },
    lines: { attrs: ['w', 'c', 'paper'], flags: [] },
    neon: { attrs: ['w', 'c', 'paper'], flags: [] },
    none: { attrs: [], flags: [] },
  };
  // o boil= de cada estilo quando não é escrito: screen = a textura fica parada na tela (como a retícula impressa).
  // Na comic old bw, as linhas são do desenhista, e não da impressão: ficam presas à forma.
  // Nos desenhados à mão (sketch, marker, pencil, crayon, chalk), as passadas fervem: mudam a cada 2 quadros. A
  // aquarela (watercolor), o recorte (cutout), a massinha (clay), o vitral (glass), o bordado (embroidery) e o
  // mosaico (mosaic) ficam parados. O ponto-cruz (stitch) e o tricô (knit) são uma grade parada no canvas, como o
  // pixel art: não têm boil=.
  const ART_BOIL = { halftone: 'screen', stipple: 'screen', comic: 'screen', manga: 'screen', riso: 'screen', sketch: 2, marker: 2, pencil: 2, crayon: 2, chalk: 2 };
  const artBoil = (a) => (a.style === 'comic' && a.bw ? 0 : ART_BOIL[a.style] || 0);
  const RISO_INKS = ['#ff48b0', '#00838a', '#ffe800'];
  const ART_COMMON = ['boil', 'seed', 'actor'];
  const ART_PALETTES = ['own', 'free', 'gameboy', 'nes', 'pico8', 'mono'];
  const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'];
  const DEFAULT_PALETTE = { ink: '#14141c', line: 8, inner: 5, edge: 3 };

  const NUM = /^[-+]?(\d+\.?\d*|\.\d+)$/;
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  const IDENT = /^[A-Za-z_][\w-]*$/;
  // parece um nome, mas tem acento ou letra de fora do a-z (chaminé): a mensagem diz o que um nome aceita
  const NAMEISH = /^[\p{L}_][\p{L}\p{N}_-]*$/u;
  const nameMsg = (t) => `o nome "${t}" tem acento ou letra de fora do a-z: um nome usa só letras sem acento, números, _ e -`;
  const badName = (t) => (NAMEISH.test(t) ? nameMsg(t) : `nome inválido "${t}"`);

  // ---------- expressões: {cx+20}, {olho*1.6}, {sin(30)*r} ----------
  const FN = {
    sin: (d) => Math.sin(d * Math.PI / 180), cos: (d) => Math.cos(d * Math.PI / 180), tan: (d) => Math.tan(d * Math.PI / 180),
    atan2: (y, x) => Math.atan2(y, x) * 180 / Math.PI, sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max,
    floor: Math.floor, ceil: Math.ceil, round: Math.round, pow: Math.pow,
    lerp: (a, b, t) => a + (b - a) * t, clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    // dist(x1,y1,x2,y2): a distância em linha reta entre dois pontos
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    // smoothstep(a,b,x): de 0 a 1, com começo e fim suaves, enquanto x anda de a até b (antes de a, 0; depois de b, 1;
    // com a maior que b, vai de 1 a 0; com a igual a b, um degrau)
    smoothstep: (a, b, x) => {
      if (a === b) return x < a ? 0 : 1;
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    // mod(x,n): o resto que não fica negativo (o % segue o sinal de x: -7%3 dá -1; mod(-7,3) dá 2)
    mod: (x, n) => ((x % n) + n) % n,
    // rand(x) de 0 a 1, rand(x, a, b) de a até b: sempre o mesmo valor para o mesmo x
    rand: (x, a, b) => {
      let h = Math.imul(Math.round(x * 1000) ^ 0x2545f491, 0x9e3779b1) >>> 0;
      h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
      const r = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
      return b === undefined ? r : a + (b - a) * r;
    },
  };
  // as funções que precisam de um número certo de valores (com menos, a conta daria NaN sem dizer por quê)
  const FN_ARGS = { dist: 'dist(x1,y1,x2,y2)', smoothstep: 'smoothstep(a,b,x)', mod: 'mod(x,n)' };
  // quantos números cada função usa (min e max usam todos): os que sobram ficam de fora, e o --check avisa
  const FN_MAX = { sin: 1, cos: 1, tan: 1, atan2: 2, sqrt: 1, abs: 1, floor: 1, ceil: 1, round: 1, pow: 2, lerp: 3, clamp: 3, rand: 3 };
  // avisos das contas (não mudam o valor): só quem pede, com withNotes, fica sabendo
  let exprNotes = null;
  function withNotes(fn, note) {
    const keep = exprNotes, notes = (exprNotes = []);
    try { return fn(); } finally { exprNotes = keep; for (const n of notes) note(n); }
  }
  // Do que vale menos para o que vale mais: c ? a : b; == e !=; < <= > >=; + e -; * / e %; o sinal; ^.
  // As comparações dão 1 (verdade) ou 0 (falso); no ? :, qualquer número que não seja 0 vale como verdade.
  function evalExpr(s, vars) {
    let i = 0;
    const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    const fail = (msg) => { throw new Error(msg); };
    function primary() {
      ws();
      const ch = s[i];
      if (ch === '(') {
        i++;
        const v = expr();
        ws();
        if (s[i] !== ')') fail('falta ")"');
        i++;
        return v;
      }
      let m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (m) { i += m[0].length; return parseFloat(m[0]); }
      m = /^[A-Za-z_]\w*/.exec(s.slice(i));
      if (m) {
        const name = m[0];
        i += name.length;
        ws();
        if (s[i] === '(') {
          i++;
          const args = [];
          ws();
          if (s[i] !== ')') {
            for (;;) { args.push(expr()); ws(); if (s[i] === ',') { i++; continue; } break; }
          }
          if (s[i] !== ')') fail('falta ")"');
          i++;
          if (!FN[name]) fail(`função desconhecida "${name}"`);
          const need = FN_ARGS[name];
          if (need && args.length !== need.split(',').length) fail(`${name} precisa de ${need.split(',').length} números: ${need}`);
          if (exprNotes) {
            if (name === 'rand' && args.length === 2) exprNotes.push('rand(x,a) não usa o a: use rand(x), de 0 a 1, ou rand(x,a,b), de a até b');
            else if (FN_MAX[name] && args.length > FN_MAX[name]) exprNotes.push(`${name} usa ${FN_MAX[name] === 1 ? 'um número só' : `${FN_MAX[name]} números`}: ${args.length - FN_MAX[name] === 1 ? 'o último fica' : `os ${args.length - FN_MAX[name]} últimos ficam`} de fora`);
          }
          return FN[name](...args);
        }
        if (name === 'pi') return Math.PI;
        if (vars && vars.has(name)) return vars.get(name);
        fail(`variável desconhecida "${name}"`);
      }
      fail(ch === undefined ? 'expressão incompleta' : `símbolo inesperado "${ch}"`);
    }
    function power() { const b = primary(); ws(); if (s[i] === '^') { i++; return Math.pow(b, unary()); } return b; }
    function unary() { ws(); if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return power(); }
    function term() {
      let v = unary();
      for (;;) {
        ws();
        const op = s[i];
        if (op !== '*' && op !== '/' && op !== '%') return v;
        i++;
        const r = unary();
        v = op === '*' ? v * r : op === '/' ? v / r : v % r;
      }
    }
    function sum() {
      let v = term();
      for (;;) {
        ws();
        const op = s[i];
        if (op !== '+' && op !== '-') return v;
        i++;
        const r = term();
        v = op === '+' ? v + r : v - r;
      }
    }
    // < <= > >=
    function order() {
      let v = sum();
      for (;;) {
        ws();
        const op = s[i];
        if (op !== '<' && op !== '>') return v;
        const eq = s[i + 1] === '=';
        i += eq ? 2 : 1;
        const r = sum();
        v = (op === '<' ? (eq ? v <= r : v < r) : (eq ? v >= r : v > r)) ? 1 : 0;
      }
    }
    // == e !=
    function same() {
      let v = order();
      for (;;) {
        ws();
        const two = s.slice(i, i + 2);
        if (two !== '==' && two !== '!=') return v;
        i += 2;
        const r = order();
        v = (two === '==' ? v === r : v !== r) ? 1 : 0;
      }
    }
    // c ? a : b (as duas contas são feitas, para os erros de qualquer uma aparecerem; vale a que o c escolhe)
    function expr() {
      const c = same();
      ws();
      if (s[i] !== '?') return c;
      i++;
      const a = expr();
      ws();
      if (s[i] !== ':') fail('falta ":" (use c ? a : b)');
      i++;
      const b = expr();
      return c !== 0 ? a : b;
    }
    const v = expr();
    ws();
    if (s[i] === '=') fail('para comparar, use == (dois iguais)');
    if (i < s.length) fail(`símbolo inesperado "${s[i]}"`);
    if (!Number.isFinite(v)) fail('o resultado não é um número');
    return v;
  }

  let scope = null; // variáveis visíveis enquanto um valor é lido (let + parâmetros de def)
  function num(s) {
    if (NUM.test(s)) return parseFloat(s);
    if (s.length > 2 && s[0] === '{' && s[s.length - 1] === '}') {
      try { return evalExpr(s.slice(1, -1), scope); } catch (e) { return NaN; }
    }
    return NaN;
  }
  function splitTop(s, sep) {
    const out = [];
    let depth = 0, start = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '{') depth++;
      else if (s[i] === '}') depth = Math.max(0, depth - 1);
      else if (s[i] === sep && depth === 0) { out.push(s.slice(start, i)); start = i + 1; }
    }
    out.push(s.slice(start));
    return out;
  }
  function topIndex(s, ch) {
    let d = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '{') d++;
      else if (s[i] === '}') d = Math.max(0, d - 1);
      else if (s[i] === ch && d === 0) return i;
    }
    return -1;
  }
  const nums = (s) => splitTop(s, ',').map(num);
  const unq = (s) => (s.length >= 2 && s[0] === '"' && s[s.length - 1] === '"' ? s.slice(1, -1) : s);

  function isCssColor(v) {
    return /^[a-z]+$/i.test(v) && typeof CSS !== 'undefined' && !!CSS.supports && CSS.supports('color', v);
  }

  // ---------- leitura das linhas ----------
  // espaço em branco, o mesmo do \s das expressões regulares (sem uma regex por letra)
  const isWs = (c) => c === 32 || (c >= 9 && c <= 13) || (c > 127 && /\s/.test(String.fromCharCode(c)));
  // Palavras separadas por espaço, sem quebrar dentro de "aspas" nem de {expressões}.
  function words(s, off) {
    const out = [], n = s.length;
    let i = 0;
    while (i < n) {
      while (i < n && isWs(s.charCodeAt(i))) i++;
      if (i >= n) break;
      const start = i;
      let q = false, depth = 0;
      while (i < n) {
        const c = s.charCodeAt(i);
        if (!q && depth === 0 && isWs(c)) break;
        if (c === 34) q = !q; // "
        else if (!q && c === 123) depth++; // {
        else if (!q && c === 125 && depth > 0) depth--; // }
        i++;
      }
      out.push({ text: s.slice(start, i), from: start + off, to: i + off });
    }
    return out;
  }

  // splitLine guarda o resultado pelo texto da linha. As linhas que não mudaram desde a última leitura,
  // e as de dentro de um def (lidas de novo na conferência e em cada use), não são separadas outra vez.
  // O resultado é compartilhado, por isso fica congelado: ninguém pode mexer nas palavras.
  const SPLIT_CACHE = new Map(), SPLIT_MAX = 20000;
  function splitLine(text) {
    let r = SPLIT_CACHE.get(text);
    if (r) return r;
    r = splitText(text);
    for (const w of r.words) Object.freeze(w);
    for (const p of r.points) Object.freeze(p);
    Object.freeze(r.words);
    Object.freeze(r.points);
    Object.freeze(r);
    if (SPLIT_CACHE.size >= SPLIT_MAX) SPLIT_CACHE.clear();
    SPLIT_CACHE.set(text, r);
    return r;
  }

  // Separa comentário, cabeçalho e lista de pontos (depois do ":"). "#" começa comentário no início
  // da linha ou depois de espaço — a não ser que seja uma cor (#fff, #e4ded3...).
  function splitText(text) {
    let cut = text.length, comment = null, colon = -1, q = false, depth = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') { q = !q; continue; }
      if (q) continue;
      if (ch === '{') { depth++; continue; }
      if (ch === '}') { depth = Math.max(0, depth - 1); continue; }
      if (depth) continue;
      if (ch === '#') {
        const lead = !text.slice(0, i).trim();
        const afterSpace = i > 0 && (text[i - 1] === ' ' || text[i - 1] === '\t');
        if (lead || (afterSpace && !/^#[0-9a-fA-F]{3,8}(?=$|[\s@,])/.test(text.slice(i)))) { cut = i; comment = text.slice(i); break; }
      }
      if (ch === ':' && colon < 0) colon = i;
    }
    const code = text.slice(0, cut);
    return {
      code, comment, commentAt: comment === null ? -1 : cut, colon,
      words: words(colon < 0 ? code : code.slice(0, colon), 0),
      points: colon < 0 ? [] : words(code.slice(colon + 1), colon + 1),
    };
  }

  function checkExprs(tok, li, err) {
    const t = tok.text;
    let depth = 0, start = -1;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '{') { if (depth++ === 0) start = i; } else if (t[i] === '}' && depth > 0 && --depth === 0) {
        const src = t.slice(start + 1, i), from = tok.from + start, to = tok.from + i + 1;
        try { withNotes(() => evalExpr(src, scope), (n) => err(li, `{${src}}: ${n}`, from, to, 'warn')); } catch (e) { err(li, `{${src}}: ${e.message}`, from, to); }
      }
    }
    if (depth > 0) err(li, 'falta fechar "}"', tok.from, tok.to);
  }

  // Ponto: x,y  |  x,y!  (canto vivo)  |  x,y~dx,dy  (alça da curva, relativa ao ponto)  |
  // x,y~ax,ay~bx,by  (alça quebrada: a curva chega andando na direção a e sai na direção b; ~d é o mesmo que ~d~d)
  // Qualquer um deles pode terminar em @osso ou @osso:peso: o ponto segue esse osso (o peso, de 0 a 1, é quanto).
  // Antes do @, ^z dá a profundidade do ponto: quanto ele sai da forma para perto (z em pixels; negativo, para longe).
  // to = onde termina o ponto sem o ^z e o @osso (o editor reescreve só até ali); tokTo = o fim da palavra inteira.
  // tan = a saída (a alça de c1); tin = a chegada, só na alça quebrada (sem ela, a chegada é o próprio tan).
  // tanFrom = onde começa o texto depois do primeiro ~; tan2From, depois do segundo (ou -1).
  function parsePoint(p) {
    let t = p.text, corner = false, tan = null, tin = null, tan2From = -1, pin = null, pinW = 1, pinFrom = -1, depth = null, depthFrom = -1;
    const ai = topIndex(t, '@');
    if (ai >= 0) {
      const s = t.slice(ai + 1), ci = topIndex(s, ':');
      pin = ci >= 0 ? s.slice(0, ci) : s;
      if (!IDENT.test(pin)) return null;
      if (ci >= 0) { pinW = num(s.slice(ci + 1)); if (isNaN(pinW)) return null; }
      pinFrom = p.from + ai;
      t = t.slice(0, ai);
    }
    const di = topIndex(t, '^');
    if (di >= 0) {
      depth = num(t.slice(di + 1));
      if (isNaN(depth)) return null;
      depthFrom = p.from + di;
      t = t.slice(0, di);
    }
    const end = p.from + t.length;
    const ti = topIndex(t, '~');
    if (ti >= 0) {
      const rest = t.slice(ti + 1), tj = topIndex(rest, '~');
      if (tj >= 0) {
        tin = nums(rest.slice(0, tj));
        if (tin.length !== 2 || tin.some(isNaN)) return null;
        tan = nums(rest.slice(tj + 1));
        tan2From = p.from + ti + tj + 2;
      } else tan = nums(rest);
      if (tan.length !== 2 || tan.some(isNaN)) return null;
      t = t.slice(0, ti);
    } else if (t.endsWith('!')) { corner = true; t = t.slice(0, -1); }
    const v = nums(t);
    if (v.length !== 2 || v.some(isNaN)) return null;
    const o = { x: v[0], y: v[1], corner, tan, from: p.from, to: end, tokTo: p.to, xyTo: p.from + t.length + (corner ? 1 : 0), tanFrom: ti >= 0 ? p.from + ti + 1 : -1, fixed: p.text.includes('{') };
    if (tin) Object.assign(o, { tin, tan2From });
    if (pin) Object.assign(o, { pin, pinW, pinFrom });
    if (depth !== null) Object.assign(o, { depth, depthFrom });
    return o;
  }

  const badPoint = (t) => (t.includes('@')
    ? `ponto inválido "${t}" (o osso vem depois do @: x,y@osso ou x,y@osso:0.5; a profundidade, antes dele: x,y^20@osso)`
    : t.includes('^')
      ? `ponto inválido "${t}" (a profundidade vem no fim do ponto, um número depois do ^: x,y^20  x,y!^20  x,y~dx,dy^20)`
      : `ponto inválido "${t}" (use x,y  x,y!  x,y~dx,dy  x,y~ax,ay~bx,by  x,y^z  ou  x,y@osso)`);

  function readStatement(text, li, err) {
    const sp = splitLine(text);
    if (!sp.words.length) {
      if (sp.points.length) err(li, 'pontos sem instrução antes do ":"', sp.points[0].from, sp.points[0].to);
      return null;
    }
    const first = sp.words[0];
    if (!KEYWORDS[first.text]) {
      err(li, `instrução desconhecida "${first.text}"`, first.from, first.to);
      return null;
    }
    const st = { cmd: first.text, line: li, cmdTok: first, pos: [], attrs: new Map(), pts: [], raw: sp.points, hasColon: sp.colon >= 0 };
    if (st.cmd === 'let') return st;
    for (const w of sp.words.slice(1)) {
      if (w.text.includes('{') && !w.text.includes('"')) checkExprs(w, li, err);
      const eq = w.text[0] === '"' ? -1 : topIndex(w.text, '=');
      if (eq > 0) {
        const key = w.text.slice(0, eq);
        if (st.attrs.has(key)) err(li, `atributo repetido "${key}"`, w.from, w.to, 'warn');
        st.attrs.set(key, { key, text: w.text.slice(eq + 1), from: w.from, to: w.to, vfrom: w.from + eq + 1 });
      } else if (eq === 0) {
        err(li, `atributo sem nome "${w.text}"`, w.from, w.to);
      } else {
        st.pos.push(w);
      }
    }
    if (st.cmd !== 'gradient') {
      const fixed = fixedPts(sp);
      if (fixed) {
        st.pts = fixed.pts.slice();
        for (const p of fixed.bad) err(li, badPoint(p.text), p.from, p.to);
      } else {
        for (const p of sp.points) {
          if (p.text.includes('{')) checkExprs(p, li, err);
          const q = parsePoint(p);
          if (q) st.pts.push(q);
          else if (!p.text.includes('{')) err(li, badPoint(p.text), p.from, p.to);
        }
      }
    }
    return st;
  }

  // Os pontos de uma linha sem {contas} não dependem de nada além do texto: são lidos uma vez e guardados
  // junto do splitLine (congelados, porque são compartilhados). Com {contas}, null: cada leitura faz as contas.
  const PTS_CACHE = new WeakMap();
  function fixedPts(sp) {
    let r = PTS_CACHE.get(sp);
    if (r !== undefined) return r;
    r = null;
    if (!sp.points.some((p) => p.text.includes('{'))) {
      r = { pts: [], bad: [] };
      for (const p of sp.points) {
        const q = parsePoint(p);
        if (q) {
          if (q.tan) Object.freeze(q.tan);
          if (q.tin) Object.freeze(q.tin);
          r.pts.push(Object.freeze(q));
        } else r.bad.push(p);
      }
    }
    PTS_CACHE.set(sp, r);
    return r;
  }

  // repeat i 0..9 … end: as linhas de dentro se repetem, com a variável valendo 0, 1, … 9 nas {contas}.
  // As cópias guardam a linha de origem (erros e alças voltam para ela). Devolve null se não há repeat.
  const REPEAT_MAX = 20000;
  function expandRepeats(lines, vars) {
    if (!lines.some((ln) => /^\s*repeat(\s|$)/.test(ln.text))) return null;
    const errs = [], pairs = new Map(), stack = [], inDef = new Map();
    lines.forEach((ln, i) => {
      const w = splitLine(ln.text).words[0];
      if (!w) return;
      if (w.text === 'repeat' || w.text === 'def' || w.text === 'group') stack.push({ kind: w.text, i });
      else if (w.text === 'end' && stack.length) { const b = stack.pop(); if (b.kind === 'repeat') pairs.set(b.i, i); }
      // dentro de um def, os parâmetros dele (com o valor padrão, quando é um número)
      const d = w.text === 'repeat' && stack.find((b) => b.kind === 'def');
      if (d) {
        if (!d.pars) {
          d.pars = new Map();
          for (const t of splitLine(lines[d.i].text).words.slice(2)) { const eq = t.text.indexOf('='); if (eq > 0) { const v = t.text.slice(eq + 1); d.pars.set(t.text.slice(0, eq), !isNaN(num(v)) ? num(v) : vars.get(v)); } }
        }
        inDef.set(i, d.pars);
      }
    });
    const asks = (s, names) => (s.match(/[A-Za-z_][\w]*(?!\w|\s*\()/g) || []).some((n) => names.has(n));
    for (const b of stack) if (b.kind === 'repeat') pairs.set(b.i, -1);
    const out = [];
    const blank = (ln) => out.push(Object.assign({}, ln, { text: '', vars: null }));
    // dyn: os repeat de fora que dependem de um parâmetro do def (as cópias deles são feitas a cada use: runBody)
    function emit(from, to, scope, dyn) {
      for (let i = from; i < to; i++) {
        const ln = lines[i];
        if (!pairs.has(i)) { out.push(scope.size ? Object.assign({}, ln, { vars: scope }, dyn ? { dyn } : null) : ln); continue; }
        const end = pairs.get(i), sp = splitLine(ln.text), ws = sp.words, at = out.length;
        blank(ln);
        const fail = (msg, t) => { errs.push({ at, msg, from: t ? t.from : ws[0].from, to: t ? t.to : ws[0].to }); };
        if (end < 0) { fail('repeat sem end'); continue; }
        const name = ws[1], range = ws[2];
        const m = range ? /^(.+?)\.\.(.+)$/.exec(range.text) : null;
        let a = NaN, b = NaN, why = null;
        const pars = inDef.get(i), ifTok = ws.slice(3).find((t) => t.text.startsWith('if='));
        if (pars && m && name && IDENT.test(name.text)) {
          const names = new Set([...pars.keys(), ...(dyn || []).map((d) => d.name)]), bare = (s) => (s[0] === '{' && s[s.length - 1] === '}' ? s.slice(1, -1) : s);
          const cond = ifTok ? bare(ifTok.text.slice(3)) : null;
          if (asks(m[1], names) || asks(m[2], names) || (cond && asks(cond, names))) {
            // as linhas de dentro ficam uma vez só, com a variável no começo do padrão; cada use faz as cópias dele
            const d = { at, name: name.text, a: bare(m[1]), b: bare(m[2]), cond, range, ifTok };
            let v0 = 0;
            try { v0 = Math.round(evalExpr(d.a, new Map([...vars, ...[...pars].filter((p) => typeof p[1] === 'number'), ...scope]))) || 0; } catch (e) { /* o use dá o erro */ }
            emit(i + 1, end, new Map([...scope, [name.text, v0]]), [...(dyn || []), d]);
            blank(lines[end]);
            i = end;
            continue;
          }
        }
        if (m) {
          const all = new Map([...vars, ...scope]);
          const val = (s) => { try { return evalExpr(s[0] === '{' && s[s.length - 1] === '}' ? s.slice(1, -1) : s, all); } catch (e) { why = why || e.message; return NaN; } };
          a = Math.round(val(m[1]));
          b = Math.round(val(m[2]));
        }
        if (name && IDENT.test(name.text) && m && inDef.has(i) && why && why.startsWith('variável desconhecida')) fail(`${why}: os limites do repeat usam números, variáveis do let e, dentro de um def, os parâmetros dele (def nome n=8)`, range);
        else if (!name || !IDENT.test(name.text) || !m || isNaN(a) || isNaN(b)) fail('use: repeat i 0..9  (as linhas até o end se repetem, com i = 0, 1, … 9)', name && !IDENT.test(name.text) ? name : range);
        else if (Math.abs(b - a) >= 1000) fail('repeat de no máximo 1000 vezes', range);
        else {
          // if={conta}: só as cópias em que a conta não dá 0 (repeat i 0..35 if={abs(i*10-270)>25})
          let cond = null;
          if (ifTok) { cond = ifTok.text.slice(3); if (cond[0] === '{' && cond[cond.length - 1] === '}') cond = cond.slice(1, -1); if (!cond) { fail('use if={conta}: as cópias em que a conta dá 0 ficam de fora', ifTok); cond = null; } }
          const step = b >= a ? 1 : -1;
          let bad = false;
          for (let v = a; step > 0 ? v <= b : v >= b; v += step) {
            if (out.length > REPEAT_MAX) { fail('repeat demais: o arquivo passou de 20000 linhas'); break; }
            const sc = new Map([...scope, [name.text, v]]);
            if (cond !== null && !bad) {
              let k;
              try { k = evalExpr(cond, new Map([...vars, ...sc])); } catch (e) { fail(`if=: ${e.message}${inDef.has(i) ? ' (dentro de def, o if= usa a variável do repeat, as do let e os parâmetros do def)' : ''}`, ifTok); bad = true; }
              if (!bad && !k) continue;
            }
            emit(i + 1, end, sc, dyn);
          }
        }
        blank(lines[end]);
        i = end;
      }
    }
    emit(0, lines.length, new Map(), null);
    return { lines: out, errs };
  }

  // Numa cópia de repeat, cada {conta} vira o número dela (as contas também são lidas mais tarde, quando a
  // variável do repeat já não vale). O número ocupa o mesmo espaço da conta (zeros à esquerda ou à direita),
  // para as colunas dos erros e das alças continuarem certas.
  function bakeExprs(text, vars, names) {
    // só as contas que usam a variável do repeat (as outras ficam para depois, como sempre)
    const uses = new RegExp(`\\b(${[...names].join('|')})\\b`);
    let out = '', i = 0, quote = false;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"') quote = !quote;
      if (ch !== '{' || quote) { out += ch; i++; continue; }
      const j = text.indexOf('}', i);
      if (j < 0) { out += text.slice(i); break; }
      const src = text.slice(i, j + 1);
      if (!uses.test(src)) { out += src; i = j + 1; continue; }
      let v;
      try { v = evalExpr(src.slice(1, -1), vars); } catch (e) { v = NaN; }
      if (!Number.isFinite(v)) { out += src; i = j + 1; continue; }
      let s = String(Math.round(v * 1e6) / 1e6);
      if (s.includes('e')) s = v.toFixed(6);
      const neg = s[0] === '-', body = neg ? s.slice(1) : s;
      const pad = src.length - s.length;
      if (pad > 0) s = body.includes('.') ? (neg ? '-' : '') + body + '0'.repeat(pad) : (neg ? '-' : '') + '0'.repeat(pad) + body;
      out += s;
      i = j + 1;
    }
    return out;
  }

  // Junta os arquivos de include numa lista só de linhas, lembrando de onde cada uma veio.
  function expandIncludes(src, opts) {
    const out = [], files = [];
    const mainFile = opts.file || 'principal';
    const visit = (text, file, mainLine, chain, depth) => {
      text.split(/\r?\n/).forEach((t, i) => {
        const ml = depth === 0 ? i : mainLine;
        const row = { text: t, file, line: i, main: ml };
        out.push(row);
        const sp = splitLine(t);
        if (!sp.words.length || sp.words[0].text !== 'include') return;
        const tok = sp.words[1];
        if (!tok) { row.incErr = 'use: include "arquivo.weasel"'; return; }
        const name = unq(tok.text);
        if (!opts.resolve) { row.incErr = 'include não está disponível aqui'; return; }
        if (chain.includes(name)) { row.incErr = `include em ciclo: ${[...chain, name].join(' → ')}`; return; }
        if (depth >= 8) { row.incErr = 'includes demais um dentro do outro'; return; }
        const sub = opts.resolve(name, file);
        if (sub === null || sub === undefined) { row.incErr = `não achei o arquivo "${name}"`; return; }
        if (!files.includes(name)) files.push(name);
        visit(sub, name, ml, [...chain, name], depth + 1);
      });
    };
    visit(src, mainFile, 0, [mainFile], 0);
    return { lines: out, files, mainFile };
  }

  function parse(src, opts) {
    opts = opts || {};
    const errors = [], seen = new Set(), muted = new Set();
    let quiet = false;
    const err = (line, msg, from, to, level, force) => {
      if ((quiet || muted.has(line)) && !force) return;
      const k = `${line}:${from || 0}:${msg}`;
      if (seen.has(k)) return;
      seen.add(k);
      errors.push({ line, msg, from: from || 0, to: to || 0, level: level || 'error' });
    };
    const X = expandIncludes(src, opts);
    let L = X.lines;

    const m = {
      lineCount: src.split(/\r?\n/).length,
      canvas: { w: 800, h: 600, bg: '#ffffff', light: [-0.6, -0.8] },
      finish: { style: 'game', inner: 1, pixel: 1 },
      art: null,
      unity: null,
      palette: new Map(Object.entries(DEFAULT_PALETTE)),
      gradients: new Map(), patterns: new Map(),
      lights: new Map(), ambient: null,
      layers: [], layerMap: new Map(),
      bones: new Map(), cloths: new Map(), iks: [],
      anims: [], animMap: new Map(),
      elements: [], named: new Map(),
      defs: new Map(), variants: [], variantSheets: new Set(), variantGroups: new Map(), variant: null, vars: null, files: X.files,
      film: null,
      boxes: new Map(), points: new Map(), exprs: new Map(), refs: [], exports: [], godot: null, tileset: null, mouth: null, has3d: false, viewsSpec: null, views: null,
      byLine: new Map(), lineMap: null,
      errors,
    };

    // ---- let: variáveis para {expressões}, lidas antes de tudo ----
    // Um let pode usar outro que vem mais abaixo: as linhas são lidas de novo, em ordem, até os valores
    // pararem de mudar (o que veio antes no arquivo vale; o de baixo, só se ainda não há outro).
    const globals = new Map();
    m.vars = globals;
    // um let depois do include troca o valor do outro arquivo: as contas de lá (let topo=alt*2) já usam o valor novo.
    // Quem parte do valor antigo (let alt=alt*2) continua lendo os dois, um depois do outro
    const swapped = () => {
      const last = new Map(), out = new Set();
      L.forEach((ln, i) => {
        const sp = splitLine(ln.text);
        if (!sp.words.length || sp.words[0].text !== 'let') return;
        for (const w of sp.words.slice(1)) {
          const eq = w.text.indexOf('=');
          if (eq < 1) continue;
          const key = w.text.slice(0, eq), prev = last.get(key);
          if (prev && prev.file !== ln.file && !new RegExp(`(^|[^\\w.])${key.replace(/[^\w]/g, '\\$&')}(?!\\w)`).test(w.text.slice(eq + 1))) for (const p of prev.all) out.add(p);
          last.set(key, { file: ln.file, all: [...(prev ? prev.all : []), `${i}:${key}`] });
        }
      });
      return out;
    };
    const readLets = (report) => {
      const where = new Map(), old = swapped();
      L.forEach((ln, i) => {
        const sp = splitLine(ln.text);
        if (!sp.words.length || sp.words[0].text !== 'let') return;
        const e = report ? err : () => {};
        if (sp.words.length < 2) e(i, 'use: let nome=valor', sp.words[0].from, sp.words[0].to);
        for (const w of sp.words.slice(1)) {
          const eq = w.text.indexOf('=');
          const key = eq > 0 ? w.text.slice(0, eq) : '';
          if (!IDENT.test(key)) { e(i, `use let nome=valor ("${w.text}")`, w.from, w.to); continue; }
          m.letNames.add(key);
          // --set nome=valor (opts.set): o valor de fora ganha do let, em todas as passadas
          if (opts.set && opts.set.has(key)) continue;
          if (report) {
            const kTo = w.from + eq;
            if (key === 'pi') e(i, 'pi já é um nome das contas (3,14159…): o let pi não muda ele (use outro nome)', w.from, kTo, 'warn');
            else if (key.includes('-')) e(i, `o nome "${key}" tem "-": dentro das {contas}, ele vira uma conta de menos (use _ no lugar)`, w.from, kTo, 'warn');
            // só no mesmo arquivo: um let depois do include, para trocar o valor do outro arquivo, é de propósito
            const prev = where.get(key);
            if (prev && prev.file === ln.file && prev.line !== ln.line) e(i, `${key} já tem let na linha ${prev.line + 1}: vale este, o último, no arquivo inteiro (também nas linhas de cima)`, w.from, kTo, 'warn');
            where.set(key, { file: ln.file, line: ln.line });
          }
          let v = w.text.slice(eq + 1);
          if (v[0] === '{' && v[v.length - 1] === '}') v = v.slice(1, -1);
          if (old.has(`${i}:${key}`)) continue;
          try { globals.set(key, report ? withNotes(() => evalExpr(v, globals), (n) => e(i, `let ${key}: ${n}`, w.from + eq + 1, w.to, 'warn')) : evalExpr(v, globals)); } catch (x) { e(i, `let ${key}: ${x.message}`, w.from + eq + 1, w.to); }
        }
      });
    };
    const settleLets = () => {
      const n = L.reduce((k, ln) => k + (/^\s*let(\s|$)/.test(ln.text) ? 1 : 0), 0);
      for (let pass = 0; pass < Math.min(n, 50); pass++) {
        const before = [...globals].join(';');
        readLets(false);
        if ([...globals].join(';') === before) break;
      }
    };
    m.letNames = new Set();
    if (opts.set) for (const [k, v] of opts.set) globals.set(k, v);
    // repeat: as variáveis do let já valem nos limites (repeat i 0..{n-1})
    settleLets();
    const RX = expandRepeats(L, globals);
    if (RX) {
      L = RX.lines;
      X.repeated = true;
      for (const e of RX.errs) err(e.at, e.msg, e.from, e.to);
      settleLets();
    }
    readLets(true);
    // --key (a linha de comando; docs/planos/acertar-uma-pose.md, item 3): uma key a mais no fim da animação pedida
    // (antes da próxima anim), como se estivesse escrita lá: vale por cima das keys do arquivo, e, numa animação das
    // vistas (aim), nas vistas que ela gera. Sem a anim com esse nome, vale a da vista tirada do nome (aim_down: aim).
    // Um erro nela aponta para a linha da anim, com o texto "--key:".
    m.extraKeyAnim = null;
    if (opts.extraKey) {
      const animAt = (n) => L.findIndex((r) => { const w = r.text.trim().split(/\s+/); return w[0] === 'anim' && w[1] === n; });
      let name = opts.extraKey.anim, at = animAt(name);
      if (at < 0 && W.views) {
        const vs = Object.keys(W.views.ANG).sort((p, q) => q.length - p.length), v = vs.find((x) => name.endsWith('_' + x));
        if (v) { name = name.slice(0, -v.length - 1); at = animAt(name); }
      }
      if (at >= 0) {
        let end = L.findIndex((r, k) => k > at && /^\s*anim\s/.test(r.text));
        if (end < 0) end = L.length;
        const a = L[at];
        L = [...L.slice(0, end), { text: opts.extraKey.text, file: '--key', line: 0, main: a.file === X.mainFile ? a.line : a.main }, ...L.slice(end)];
        X.repeated = true;
        m.extraKeyAnim = name;
      }
    }

    // os nomes da palette que guardam número (line=3, linha={w}), lidos antes da palette de verdade: o padrão de
    // um parâmetro do def que é um deles (def moldura w=line) vale como número nas {contas} de dentro
    scope = globals;
    const palNums = new Map([['line', 8], ['inner', 5], ['edge', 3]]);
    for (const ln of L) {
      const sp = splitLine(ln.text);
      if (!sp.words.length || sp.words[0].text !== 'palette') continue;
      for (const w of sp.words.slice(1)) {
        const eq = w.text.indexOf('=');
        if (eq <= 0) continue;
        const k = w.text.slice(0, eq), v = w.text.slice(eq + 1);
        const n = !isNaN(num(v)) ? num(v) : palNums.has(v) ? palNums.get(v) : NaN;
        if (!isNaN(n)) palNums.set(k, n); else palNums.delete(k);
      }
    }

    const stmts = [];
    const opened = [];
    L.forEach((ln, i) => {
      if (ln.incErr) { const sp = splitLine(ln.text); const t = sp.words[1] || sp.words[0]; err(i, ln.incErr, t.from, t.to); }
      // dentro de um repeat, a variável dele vale nas {contas} daquela cópia
      const outer = scope;
      if (ln.vars) { scope = new Map(scope); for (const [k, v] of ln.vars) scope.set(k, v); }
      const s = readStatement(ln.vars ? bakeExprs(ln.text, scope, ln.vars.keys()) : ln.text, i, err);
      if (ln.vars) scope = outer;
      if (s && ln.vars) s.repeated = true;
      if (s) stmts.push(s);
      // dentro de def … end, os parâmetros numéricos do def também valem nas {contas}
      if (s && s.cmd === 'def') {
        opened.push('def');
        scope = new Map(globals);
        for (const a of s.attrs.values()) { const n = num(a.text), t = unq(a.text); if (!isNaN(n)) scope.set(a.key, n); else if (palNums.has(t)) scope.set(a.key, palNums.get(t)); }
      } else if (s && s.cmd === 'group') opened.push('group');
      else if (s && s.cmd === 'end' && opened.pop() !== 'group') scope = globals;
    });
    scope = globals;
    // num filme, o quadro padrão é Full HD
    if (stmts.some((s) => s.cmd === 'film') && !stmts.some((s) => s.cmd === 'canvas')) { m.canvas.w = FILM_W; m.canvas.h = FILM_H; }

    // ---- leitura de valores ----
    const ROOT = { xf: null, over: null, vars: globals, bone: null, cloth: null, opacity: 1, inst: 0 };
    const bad = (st, a, msg, level) => {
      if (a && a.inherited) return;
      err(st.line, msg, a ? a.from : st.cmdTok.from, a ? a.to : st.cmdTok.to, level, !!a);
    };
    const pal = (k, ctx) => (ctx && ctx.over && ctx.over.has(k) ? ctx.over.get(k) : m.palette.get(k));
    // sem cor: none, transparent ou um parâmetro de componente que recebeu um dos dois (fica guardado como null)
    const noColor = (v, ctx) => v === 'none' || v === 'transparent' || pal(v, ctx) === null;
    // rough=força[,tamanho[,sorteio]]: a borda tremida (scene.js roughen); ws: a escala do use
    function readRough(st, a, ws) {
      const p = splitTop(a.text, ',').map((x) => num(x));
      if (!p.length || p.length > 3 || p.some((x) => isNaN(x))) { bad(st, a, 'use rough=força[,tamanho[,sorteio]], em pixels (rough=2,14)'); return null; }
      if (p[0] < 0 || p[0] > 100) bad(st, a, 'a força do rough= deve ficar entre 0 e 100', 'warn');
      if (p[1] !== undefined && (p[1] < 1 || p[1] > 2000)) bad(st, a, 'o tamanho do rough= deve ficar entre 1 e 2000', 'warn');
      return { a: Math.max(0, Math.min(100, p[0])) * ws, size: Math.max(1, Math.min(2000, p[1] === undefined ? 12 : p[1])) * ws, seed: Math.round(p[2] || 0) };
    }
    // palette strict: as linhas que não podem ter uma cor solta (#hex ou nome em inglês), só um nome da palette
    const STRICT_CMDS = new Set(['shape', 'stroke', 'line', 'ellipse', 'rect', 'text', 'emitter', 'use', 'stamp', 'def', 'layer']);
    const loose = (st, a, v) => { if (m.strict && st && STRICT_CMDS.has(st.cmd)) bad(st, a, `cor fora da palette: ${v} (com palette strict, use um nome da palette)`, 'warn'); };
    function color(st, a, ctx) {
      const v = unq(a.text);
      if (noColor(v, ctx)) return null;
      if (HEX.test(v)) { loose(st, a, v); return v; }
      const p = pal(v, ctx);
      if (typeof p === 'string' || (p && p.kind === 'grad')) return p;
      if (typeof p === 'number') { bad(st, a, `"${v}" na palette é número, não cor`); return null; }
      const g = m.gradients.get(v) || m.patterns.get(v);
      if (g) return g;
      if (isCssColor(v)) { loose(st, a, v); return v; }
      bad(st, a, `cor desconhecida "${v}"`);
      return null;
    }
    // padrão (hatch, dots) só preenche forma fechada: num traço, linha, texto ou contorno vira a cor das linhas dele
    function patOnLine(st, a, c, what) {
      if (c && c.kind === 'pat') bad(st, a, `o padrão "${c.name}" só preenche formas fechadas (shape, ellipse, rect): ${what} sai sem o padrão, só na cor das linhas dele (${c.c})`, 'warn');
    }
    // só cor simples (#hex, palette): luzes, partículas, efeitos. Com ctx, vale também parâmetro de componente
    function plainColor(st, a, text, ctx) {
      const sub = text === undefined ? a : Object.assign({}, a, { text });
      const c = color(st, sub, ctx || ROOT);
      if (c && typeof c !== 'string') { bad(st, a, 'aqui só vale cor simples (sem gradiente ou padrão)'); return null; }
      if (c && !W.geom.parseHex(c)) { bad(st, a, `use uma cor #hex aqui ("${c}")`, 'warn'); return null; }
      return c;
    }
    function width(st, a, ctx) {
      const n = num(a.text);
      if (n < 0) bad(st, a, `${a.key}= não aceita número negativo; vale 0`, 'warn');
      if (!isNaN(n)) return Math.max(0, n);
      if (a.text === 'none') return 0;
      const p = pal(a.text, ctx);
      if (typeof p === 'number') return p;
      if (p === null) return 0; // parâmetro que recebeu none: igual a ink=none
      bad(st, a, p === undefined ? `espessura desconhecida "${a.text}"` : `"${a.text}" na palette é cor, não número`);
      return 0;
    }
    // w=12,8: numa camada solid, o tubo tem uma grossura em cada ponta
    function twoWidths(st, a, ctx, el, ws) {
      const p = splitTop(a.text, ',');
      if (p.length !== 2) return width(st, a, ctx);
      const v = p.map(num);
      if (v.some((n) => isNaN(n) || n < 0)) { bad(st, a, 'use w=grossura ou, numa camada solid, w=começo,fim (ex.: w=12,8)'); return 4; }
      if (!el.layer || !el.layer.solid) bad(st, a, 'w= com dois números (uma grossura em cada ponta) só vale numa camada solid; fora dela, use taper=', 'warn');
      else el.wEnd = v[1] * ws;
      return v[0];
    }
    function number(st, a, def, min, max) {
      const n = num(a.text);
      if (isNaN(n)) { bad(st, a, `número inválido em ${a.key}=`); return def; }
      if ((min !== undefined && n < min) || (max !== undefined && n > max)) {
        bad(st, a, `${a.key}= deve ficar entre ${min} e ${max === undefined ? '∞' : max}`, 'warn');
        return Math.min(max === undefined ? Infinity : max, Math.max(min, n));
      }
      return n;
    }
    // speed= de um ator (além de auto): um número; uma palavra ganha a lista do que vale
    function speedNum(st, a) {
      if (isNaN(num(a.text))) { bad(st, a, `speed= aceita um número (1 = normal, 0.5 = metade, 0 congela) ou auto`); return 1; }
      return number(st, a, 1, 0, 100);
    }
    function list(st, a, min, max, def) {
      const v = nums(a.text);
      if (v.length < min || v.length > max || v.some(isNaN)) {
        bad(st, a, min === max ? `esperados ${min} números em ${a.key}=` : `esperados ${min} a ${max} números em ${a.key}=`);
        return def;
      }
      return v;
    }
    const pair = (st, a, def) => list(st, a, 2, 2, def);
    const posPair = (st, tok, what, def) => {
      const v = tok ? nums(tok.text) : [];
      if (v.length !== 2 || v.some(isNaN)) {
        // x,y@osso só existe nos pontos depois do ":" (shape, stroke, line)
        const pin = tok && DRAWABLE.has(st.cmd) && tok.text[0] !== '"' && topIndex(tok.text, '@') > 0;
        const msg = pin ? `@osso só vale nos pontos de shape, stroke e line (depois do ":"): para o ${st.cmd} inteiro seguir um osso, use bone=; para ele esticar, reescreva como shape` : `esperado ${what} no formato x,y`;
        if (!(tok && tok.inherited)) err(st.line, msg, tok ? tok.from : st.cmdTok.from, tok ? tok.to : st.cmdTok.to);
        return def;
      }
      return v;
    };
    const ident = (st, tok, what) => {
      if (!tok) { err(st.line, `falta o nome ${what}`, st.cmdTok.from, st.cmdTok.to); return null; }
      if (!IDENT.test(tok.text)) { err(st.line, badName(tok.text), tok.from, tok.to); return null; }
      return tok.text;
    };
    function checkAttrs(st) {
      const ok = ATTRS[st.cmd];
      if (!ok || COPIES.has(st.cmd)) return;
      for (const a of st.attrs.values()) if (!ok.includes(a.key)) bad(st, a, `atributo desconhecido "${a.key}" em ${st.cmd}`, 'warn');
    }
    function info(st, extra) {
      const rec = Object.assign({ st, handles: [], repeated: !!st.repeated }, extra || {});
      m.byLine.set(st.line, rec);
      return rec;
    }
    // Parte das alças só é montada na primeira vez que alguém lê rec.handles: fn acrescenta as dela no fim
    // da lista, e o que for acrescentado depois entra depois delas (a mesma ordem de quando era na hora).
    function lazyHandles(rec, fn) {
      const list = rec.handles;
      let todo = fn;
      Object.defineProperty(rec, 'handles', {
        configurable: true, enumerable: true,
        get() { if (todo) { const f = todo; todo = null; f(list); } return list; },
      });
    }
    // onde termina o código da linha (antes do comentário): é ali que o editor acrescenta um atributo novo
    const stmtEnd = (st) => Math.max(st.cmdTok.to, ...st.pos.map((t) => t.to), ...[...st.attrs.values()].map((a) => a.to), ...(st.pts || []).map((p) => p.tokTo || p.to));
    // ponto (x,y) girado deg graus em volta de c: as alças de tamanho de uma forma com rot=
    const turn = (c, deg, x, y) => (deg ? M.apply(M.mul(M.translate(c[0], c[1]), M.mul(M.rotate(deg), M.translate(-c[0], -c[1]))), x, y) : [x, y]);
    const plainNum = (t) => /^-?(\d+\.?\d*|\.\d+)$/.test(t);
    // alça de giro: em cima da forma, a reach do pivô c (a borda de cima, sem o giro), virada para o rot=; o editor
    // ainda a afasta um pouco na tela. Elipse, retângulo e texto: from/to é o número do rot= (ou insert no fim da
    // linha). Formas de pontos (extra.pts): não há rot=, o editor gira os próprios pontos.
    const spinHandle = (st, c, deg, reach, extra) => {
      const ra = st.attrs.get('rot'), p = turn(c, deg, c[0], c[1] - reach);
      return Object.assign({ kind: 'rot', cx: c[0], cy: c[1], rot: deg, reach, x: p[0], y: p[1], from: ra ? ra.vfrom : -1, to: ra ? ra.to : -1, insert: !ra, at: stmtEnd(st), fixed: !!ra && (ra.inherited || !plainNum(ra.text)), label: `giro rot=${deg}` }, extra);
    };
    // valor de palette: #cor, número, outro nome da palette, nome de cor do CSS
    function paletteValue(st, a) {
      if (!IDENT.test(a.key)) { bad(st, a, `nome inválido "${a.key}"`); return undefined; }
      const v = a.text, n = num(v);
      if (HEX.test(v)) return v;
      if (!isNaN(n)) return n;
      if (m.palette.has(v)) return m.palette.get(v);
      if (isCssColor(v)) return v;
      bad(st, a, `valor inválido "${v}" (use #cor, número ou outro nome da palette)`);
      return undefined;
    }

    // ---- def ... end e group ... end ----
    // O group só junta linhas para o editor escolher e mover juntas (group nome [lock] … end): a imagem não muda.
    // Fica dentro de uma camada (ou de um def); pode ter outro group dentro.
    const defs = m.defs;
    let open = null;
    const groups = [];
    for (const st of stmts) {
      if (st.cmd === 'group') {
        st.pos.forEach((t, i) => {
          if (t.text === 'lock') return;
          if (i === 0 && IDENT.test(t.text)) return;
          err(st.line, i === 0 ? badName(t.text) : `valor solto "${t.text}" (use: group nome, e lock para travar)`, t.from, t.to, 'warn');
        });
        for (const a of st.attrs.values()) err(st.line, `${a.key}= não vale no group (ele só junta as linhas)`, a.from, a.to, 'warn');
        groups.push({ st, def: open });
        info(st, {});
        continue;
      }
      if (st.cmd === 'layer' && groups.length && !open) err(st.line, `layer dentro de group: feche o group "${(groups[groups.length - 1].st.pos[0] || {}).text || ''}" com end antes da camada nova`, st.cmdTok.from, st.cmdTok.to);
      if (st.cmd === 'end' && groups.length && groups[groups.length - 1].def === open) { groups.pop(); st.groupEnd = true; info(st, {}); continue; }
      if (st.cmd === 'def') {
        if (groups.length) err(st.line, 'def dentro de group: o def fica fora (o use dele pode ficar no group)', st.cmdTok.from, st.cmdTok.to);
        if (open) { err(st.line, `def dentro de def (falta o end de "${open.name}")`, st.cmdTok.from, st.cmdTok.to); continue; }
        const name = ident(st, st.pos[0], 'do componente');
        for (const t of st.pos.slice(1)) err(st.line, `valor solto "${t.text}": os parâmetros do def usam nome=valor (ex.: ${IDENT.test(t.text) ? t.text : 'tam'}=10)`, t.from, t.to, 'warn');
        open = { name: name || '?', line: st.line, st, body: [], uses: 0 };
        if (name) {
          if (defs.has(name)) err(st.line, `componente "${name}" já existe`, st.pos[0].from, st.pos[0].to);
          else defs.set(name, open);
        }
        info(st, { def: open });
        continue;
      }
      if (st.cmd === 'end') {
        if (!open) err(st.line, 'end sem def', st.cmdTok.from, st.cmdTok.to);
        else { info(st, { def: open }); open = null; }
        continue;
      }
      if (open) {
        st.inDef = open;
        if (DRAWABLE.has(st.cmd) || COPIES.has(st.cmd)) open.body.push(st);
        else if (st.cmd !== 'include') err(st.line, `${st.cmd} não pode ficar dentro de def (lá dentro valem as formas, o use, o stamp, o repeat, o group e o include)`, st.cmdTok.from, st.cmdTok.to);
      }
    }
    if (open) err(open.line, `def "${open.name}" sem end`, open.st.cmdTok.from, open.st.cmdTok.to);
    for (const g of groups) err(g.st.line, `group "${(g.st.pos[0] || {}).text || ''}" sem end`, g.st.cmdTok.from, g.st.cmdTok.to);
    const top = stmts.filter((s) => !s.inDef && s.cmd !== 'def' && s.cmd !== 'end' && s.cmd !== 'group');

    // ---- art: o estilo de arte (pixel, ascii…); a imagem pronta é pintada de outro jeito ----
    // art pixel size=8 palette=gameboy dither=bayer outline small · art ascii size=6,12 chars=" .:#@" color · art none
    // art toon steps=3 shadow=0.3 · art engraving gap=5 levels=0.05,0.7 paper=#f6f2ea · art halftone size=6 angle=45 color
    // art stipple size=1 c=#1c1a17 levels=0,0.6
    // art stencil tones=3 c=#2a1f3d · art silhouette c=#000000 · art woodcut gap=8 · art comic old bw size=5 shadow=0.3
    // art manga size=4 tones=3 · art riso inks=#ff48b0,#00838a size=1 shift=1.5 · art sketch · art marker · art pencil
    // art crayon · art chalk paper=#203028 · art watercolor · art cutout · art clay · art glass size=40 lead=4 frame
    // art embroidery · art stitch size=6 · art mosaic size=12 grout=1.5 · art knit size=8
    // paper=#f6f2ea · art lines w=3 c=#000000 · art neon w=3 c=#ff40c0 (boil=número|screen e seed= nos que têm textura)
    function readArt(st) {
      const A = st.attrs, t = st.pos[0];
      if (!t) { err(st.line, `falta o estilo (ex.: art pixel size=8; hoje: ${ART_STYLES.join(', ')} ou none)`, st.cmdTok.from, st.cmdTok.to); return null; }
      const style = t.text;
      if (style !== 'none' && !ART_STYLES.includes(style)) {
        err(st.line, ART_LATER.includes(style) ? `o estilo "${style}" ainda não foi feito (hoje: ${ART_STYLES.join(', ')})` : `estilo desconhecido "${style}" (use ${ART_STYLES.join(', ')} ou none)`, t.from, t.to);
        return null;
      }
      const own = ART_OPTS[style];
      const where = (k) => ART_STYLES.filter((n) => ART_OPTS[n].attrs.includes(k) || ART_OPTS[n].flags.includes(k));
      // "pixel e no ascii", "pixel, no ascii e no halftone"
      const inList = (k) => { const w = where(k); return w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', no ')} e no ${w[w.length - 1]}`; };
      for (const a of A.values()) {
        if (!ATTRS.art.includes(a.key) || ART_COMMON.includes(a.key) || own.attrs.includes(a.key)) continue;
        bad(st, a, `${a.key}= não vale no estilo ${style}${where(a.key).length ? ` (vale no ${inList(a.key)})` : ''}`, 'warn');
      }
      const a = { style, line: st.line };
      for (const f of st.pos.slice(1)) {
        if (own.flags.includes(f.text)) a[f.text] = true;
        else if (FLAGS.art.includes(f.text)) err(st.line, `${f.text} não vale no estilo ${style} (vale no ${inList(f.text)})`, f.from, f.to, 'warn');
        else err(st.line, `opção desconhecida "${f.text}"${own.flags.length ? ` (use ${own.flags.join(', ')})` : ''}`, f.from, f.to, 'warn');
      }
      if (A.has('actor')) {
        const at = A.get('actor');
        a.actors = at.text.split(',').filter(Boolean);
        a.actorAt = at;
        for (const n of a.actors) if (!IDENT.test(n)) bad(st, at, `nome inválido "${n}" em actor=`);
        if (!a.actors.length) { bad(st, at, 'actor= leva o nome dos atores, separados por vírgula'); delete a.actors; }
      }
      if (style === 'pixel') {
        a.size = A.has('size') ? Math.round(number(st, A.get('size'), 8, 1, 64)) : 8;
        a.palette = 'own';
        if (A.has('palette')) {
          const p = A.get('palette');
          if (ART_PALETTES.includes(p.text)) a.palette = p.text;
          else bad(st, p, `palette= desconhecida "${p.text}" (use ${ART_PALETTES.join(', ')})`, 'warn');
        }
        a.dither = null;
        if (A.has('dither')) {
          const d = A.get('dither');
          if (d.text === 'bayer' || d.text === 'full') a.dither = d.text;
          else if (d.text !== 'none') bad(st, d, 'dither= aceita bayer (pontilhado nos degradês e na luz), full (pontilhado em tudo o que não é uma cor exata da paleta) ou none', 'warn');
          if (a.dither && a.palette === 'free') { bad(st, d, 'dither= não vale com palette=free: ela mantém todos os tons, e não há o que pontilhar', 'warn'); a.dither = null; }
        }
      } else if (style === 'ascii') {
        a.cell = [6, 12];
        if (A.has('size')) {
          const sz = A.get('size'), v = nums(sz.text);
          if (v.length === 1 && !isNaN(v[0])) a.cell = [v[0], v[0] * 2];
          else if (v.length === 2 && !v.some(isNaN)) a.cell = v;
          else bad(st, sz, 'size= no ascii é a largura,altura de cada letra (ex.: size=6,12)');
          if (a.cell.some((n) => n < 2 || n > 64)) bad(st, sz, 'size= deve ficar entre 2 e 64', 'warn');
          a.cell = a.cell.map((n) => Math.round(Math.min(64, Math.max(2, n))));
        }
        a.chars = ' .:-=+*#%@';
        if (A.has('chars')) {
          const c = A.get('chars'), v = unq(c.text);
          if ([...v].length < 2) bad(st, c, 'chars= precisa de pelo menos 2 letras, da mais clara para a mais escura (ex.: chars=" .:#@")', 'warn');
          else a.chars = v;
        }
      } else if (style === 'toon') {
        a.steps = A.has('steps') ? Math.round(number(st, A.get('steps'), 3, 2, 8)) : 3;
        a.shadow = A.has('shadow') ? number(st, A.get('shadow'), 0.3, 0, 1) : 0.3;
      } else if (style === 'engraving') {
        a.gap = A.has('gap') ? number(st, A.get('gap'), 5, 2, 64) : 5;
      } else if (style === 'woodcut') {
        a.gap = A.has('gap') ? number(st, A.get('gap'), 8, 2, 64) : 8;
      } else if (style === 'halftone') {
        a.size = A.has('size') ? number(st, A.get('size'), 6, 2, 64) : 6;
        a.angle = A.has('angle') ? number(st, A.get('angle'), 45, -360, 360) : 45;
        if (a.color && A.has('angle')) bad(st, A.get('angle'), 'angle= não vale no halftone color: cada tinta tem o seu ângulo, fixo, como na gráfica', 'warn');
      } else if (style === 'stipple') {
        a.size = A.has('size') ? number(st, A.get('size'), 1, 0.5, 16) : 1;
        if (A.has('boil') && A.get('boil').text === '0') bad(st, A.get('boil'), 'no stipple, os pontos ficam parados na tela: boil=0 (presos às formas) não vale (use um número para eles ferverem)', 'warn');
      } else if (style === 'comic' || style === 'manga') {
        // shadow=: a faixa de sombra do toon (0 = sem faixa); size=: o espaço entre os pontos (e entre as linhas)
        const sz0 = style === 'manga' ? 4 : 5;
        a.size = A.has('size') ? number(st, A.get('size'), sz0, 2, 64) : sz0;
        a.shadow = A.has('shadow') ? number(st, A.get('shadow'), 0.3, 0, 1) : 0.3;
        if (style === 'manga') a.tones = A.has('tones') ? Math.round(number(st, A.get('tones'), 3, 1, 5)) : 3;
        else {
          // bw sem old: a tira de jornal (a única HQ preto e branco)
          const bw = st.pos.find((f) => f.text === 'bw');
          if (a.bw && !a.old) { err(st.line, 'bw vale junto com old (art comic old bw)', bw.from, bw.to, 'warn'); a.old = true; }
          if (!a.old) { for (const k of ['paper', 'shift']) if (A.has(k)) bad(st, A.get(k), `${k}= só vale na comic old`, 'warn'); }
          else if (a.bw && A.has('shift')) bad(st, A.get('shift'), 'shift= não muda nada na comic old bw (ela não tem cor)', 'warn');
          if (a.old && !a.bw) a.shift = A.has('shift') ? number(st, A.get('shift'), 1.5, 0, 20) : 1.5;
        }
      } else if (style === 'riso') {
        // inks=: de 1 a 3 tintas; size=: o tamanho do grão; shift=: o quanto cada tinta sai do lugar
        a.inks = RISO_INKS.slice();
        if (A.has('inks')) {
          const it = A.get('inks'), parts = it.text.split(',').filter(Boolean);
          if (parts.length < 1 || parts.length > 3) bad(st, it, 'inks= leva de 1 a 3 cores, separadas por vírgula (ex.: inks=#ff48b0,#00838a)', 'warn');
          else { const v = parts.map((p) => plainColor(st, it, p)); if (v.every(Boolean)) a.inks = v; }
        }
        a.size = A.has('size') ? number(st, A.get('size'), 1, 0.5, 16) : 1;
        a.shift = A.has('shift') ? number(st, A.get('shift'), 1.5, 0, 20) : 1.5;
      } else if (style === 'stencil') {
        a.tones = A.has('tones') ? Math.round(number(st, A.get('tones'), 3, 2, 6)) : 3;
      } else if (style === 'glass') {
        // size=: o tamanho de um pedaço; lead=: a espessura do chumbo grosso (sem eles, medidas pelo tamanho do canvas)
        a.size = A.has('size') ? number(st, A.get('size'), 40, 4, 400) : null;
        a.lead = A.has('lead') ? number(st, A.get('lead'), 3, 0.5, 32) : null;
      } else if (style === 'stitch' || style === 'knit') {
        // size=: a casa da grade (um X no ponto-cruz, um V no tricô), presa à origem do canvas
        const s0 = style === 'stitch' ? 6 : 8;
        a.size = A.has('size') ? number(st, A.get('size'), s0, 2, 64) : s0;
      } else if (style === 'mosaic') {
        // size=: o tamanho de uma pastilha; grout=: a largura do rejunte (sem eles, medidas pelo tamanho do canvas)
        a.size = A.has('size') ? number(st, A.get('size'), 12, 2, 200) : null;
        a.grout = A.has('grout') ? number(st, A.get('grout'), 1, 0, 32) : null;
      } else if (style === 'lines' || style === 'neon') {
        // w=: a espessura da linha (sem w=, a do contorno de cada forma no lines, e uma só no neon)
        a.w = A.has('w') ? number(st, A.get('w'), 3, 0.5, 64) : null;
      }
      // levels=escuro,claro: o tom que vira preto e o que vira papel (0 a 1); paper= e c=: cores
      if (own.attrs.includes('levels')) {
        a.levels = [0, 1];
        if (A.has('levels')) {
          const lv = A.get('levels'), v = nums(lv.text);
          if (v.length === 2 && !v.some(isNaN) && v[0] >= 0 && v[1] <= 1 && v[0] < v[1]) a.levels = v;
          else bad(st, lv, 'levels= leva dois números de 0 a 1: o tom que vira preto e o que vira papel (ex.: levels=0.05,0.7)', 'warn');
        }
      }
      if (own.attrs.includes('paper')) a.paper = A.has('paper') ? plainColor(st, A.get('paper')) || null : null;
      if (own.attrs.includes('c')) a.c = A.has('c') ? plainColor(st, A.get('c')) || null : null;
      // boil= (a fervura: a textura muda a cada N quadros; screen = parada na tela) e seed= (outra versão do mesmo desenho)
      a.boil = artBoil(a);
      if (A.has('boil')) { const b = A.get('boil'); a.boil = b.text === 'screen' ? 'screen' : Math.round(number(st, b, 0, 0, 1000)); }
      a.seed = A.has('seed') ? Math.round(number(st, A.get('seed'), 0, 0, 1e9)) : 0;
      for (const k of ['boil', 'seed']) if (A.has(k) && style !== 'none' && !own.attrs.includes('boil')) bad(st, A.get(k), `${k}= não muda nada no estilo ${style} (ele não tem textura)`, 'warn');
      if (style === 'none') for (const k of ['boil', 'seed']) if (A.has(k)) bad(st, A.get(k), 'art none não leva opções', 'warn');
      a.key = JSON.stringify(Object.assign({}, a, { line: undefined, actors: undefined, actorAt: undefined }));
      return a;
    }

    // ---- passo 1: configuração, palette, camadas, ossos, tecidos ----
    const variantStmts = [], gradientStmts = [], lateStmts = [], layerFx = [], finishFx = [];
    let bgTok = null, artSt = null, finishLine = null;
    const isFilm = top.some((s) => s.cmd === 'film');
    // há formas soltas antes do primeiro layer (elas vão para a camada "base" que o Weasel cria)?
    const firstLayer = top.findIndex((s) => s.cmd === 'layer');
    const looseBefore = top.slice(0, firstLayer < 0 ? top.length : firstLayer).some((s) => DRAWABLE.has(s.cmd) || COPIES.has(s.cmd));
    // palette strict (em qualquer linha palette, também de um include): uma cor solta numa forma, num use, num def ou
    // numa camada dá aviso (ver color)
    m.strict = top.some((s) => s.cmd === 'palette' && s.pos.some((t) => t.text === 'strict'));
    for (const st of top) {
      const A = st.attrs;
      checkAttrs(st);
      switch (st.cmd) {
        case 'canvas': {
          const w = st.pos[0] ? num(st.pos[0].text) : NaN, h = st.pos[1] ? num(st.pos[1].text) : NaN;
          if (isNaN(w) || isNaN(h) || w < 1 || h < 1 || w > 4096 || h > 4096) err(st.line, 'use: canvas largura altura (1 a 4096)', st.cmdTok.from, st.cmdTok.to);
          else { m.canvas.w = Math.round(w); m.canvas.h = Math.round(h); }
          if (A.has('bg')) bgTok = { st, a: A.get('bg') };
          if (A.has('light')) m.canvas.light = pair(st, A.get('light'), m.canvas.light);
          // light= é direção, não lugar: a alça é uma seta; sem light=, arrastar a seta escreve um no fim da linha
          const rec = info(st), La = A.get('light'), endCol = stmtEnd(st);
          rec.handles.push(La
            ? { kind: 'dir', x: m.canvas.light[0], y: m.canvas.light[1], from: La.vfrom, to: La.to, fixed: La.text.includes('{') }
            : { kind: 'dir', insert: true, x: m.canvas.light[0], y: m.canvas.light[1], from: endCol, to: endCol, fixed: false });
          break;
        }
        case 'finish': {
          const s = st.pos[0] && st.pos[0].text;
          if (s && !FINISHES.includes(s)) err(st.line, `acabamento desconhecido "${s}" (use ${FINISHES.join(' ou ')})`, st.pos[0].from, st.pos[0].to);
          else if (s) {
            // só no mesmo arquivo: um finish depois do include, para trocar o do outro arquivo, é de propósito
            if (finishLine !== null && L[finishLine].file === L[st.line].file) err(st.line, `o acabamento já foi escolhido na linha ${L[finishLine].line + 1}: vale este (${s}), o último`, st.pos[0].from, st.pos[0].to, 'warn');
            m.finish.style = s;
            finishLine = st.line;
          }
          for (const t of st.pos.slice(1)) err(st.line, `o finish leva um acabamento só: "${t.text}" fica de fora`, t.from, t.to, 'warn');
          if (A.has('inner')) m.finish.inner = number(st, A.get('inner'), 1, 0, 1);
          if (A.has('pixel')) m.finish.pixel = Math.round(number(st, A.get('pixel'), 1, 1, 32));
          if (A.has('bloom')) m.finish.bloom = number(st, A.get('bloom'), 0, 0, 3);
          // vignette e grain param de mudar em 1 e em 0.33: acima disso, o valor fica, mas avisa que não muda nada
          for (const [k, top, txt, what] of [['vignette', 1, '1', 'não escurece mais as bordas'], ['grain', 1 / 3, '0.33', 'não aumenta mais o granulado']]) {
            if (!A.has(k)) continue;
            const a = A.get(k);
            let v = number(st, a, 0);
            if (v < 0) { bad(st, a, `${k}= vai de 0 a ${txt}`, 'warn'); v = 0; }
            else if (v > top + 1e-3) bad(st, a, `${k}= acima de ${txt} ${what} (vai de 0 a ${txt})`, 'warn');
            m.finish[k] = v;
          }
          if (A.has('posterize')) {
            const a = A.get('posterize');
            if (a.text === 'palette') m.finish.posterize = 'palette';
            else m.finish.posterize = Math.round(number(st, a, 0, 2, 64));
          }
          // os efeitos de tela (filme antigo, fita VHS, tela de tubo, falha digital), de 0 a 1: só no filme, no vídeo,
          // no GIF e no PNG (a folha de sprites e o Godot saem sem eles)
          finishFx.push(st);
          for (const k of ['oldfilm', 'vhs', 'crt', 'glitch']) if (A.has(k)) m.finish[k] = number(st, A.get(k), 0, 0, 1);
          info(st);
          break;
        }
        // no filme, quem lê o art é o readFilm (ele vale para o filme, a cena, o plano ou um ator)
        case 'art': {
          if (isFilm) break;
          const a = readArt(st);
          info(st, { art: a });
          if (!a) break;
          if (a.actors) bad(st, a.actorAt, 'actor= só vale num filme (aqui o art vale para o desenho todo)', 'warn');
          // opts.artLast: a última linha art vale, sem aviso (o --art da linha de comando, que vem no fim)
          if (artSt && !opts.artLast) { err(st.line, `art repetido: só um por arquivo (vale o da linha ${artSt.line + 1})`, st.cmdTok.from, st.cmdTok.to, 'warn'); break; }
          artSt = st;
          m.art = a.style !== 'none' ? a : null;
          break;
        }
        case 'export': { readExport(st, A); break; }
        case 'views': {
          // views tilt=30: a câmera do jogo (o que vai para a frente desce sin(tilt) px na tela por px)
          if (m.viewsSpec) { err(st.line, 'já existe uma linha views (vale a primeira)', st.cmdTok.from, st.cmdTok.to, 'warn'); break; }
          m.viewsSpec = { tilt: A.has('tilt') ? number(st, A.get('tilt'), 30, 0, 80) : 30, line: st.line };
          // lateral=flat: a câmera inclinada só faz descer o que anda para a frente, nunca o de lado a lado (js/views.js)
          if (A.has('lateral')) { const a = A.get('lateral'); if (a.text === 'flat' || a.text === 'tilt') m.viewsSpec.lateral = a.text; else bad(st, a, `lateral= aceita tilt (a conta de sempre) ou flat (só o andar para a frente desce na tela), não "${a.text}"`); }
          for (const f of st.pos) err(st.line, `opção desconhecida "${f.text}" (use views tilt=graus)`, f.from, f.to, 'warn');
          info(st);
          break;
        }
        case 'unity': {
          const u = { unit: 100, root: [m.canvas.w / 2, m.canvas.h], collider: null };
          if (A.has('unit')) u.unit = number(st, A.get('unit'), 100, 1, 100000);
          if (A.has('root')) u.root = pair(st, A.get('root'), u.root);
          if (A.has('collider')) u.collider = list(st, A.get('collider'), 2, 4, null);
          if (u.collider) while (u.collider.length < 4) u.collider.push(0);
          m.unity = u;
          const rec = info(st);
          if (A.has('root')) { const a = A.get('root'); rec.handles.push({ kind: 'root', x: u.root[0], y: u.root[1], from: a.vfrom, to: a.to, fixed: a.text.includes('{') }); }
          break;
        }
        case 'palette': {
          for (const a of A.values()) { const v = paletteValue(st, a); if (v !== undefined) m.palette.set(a.key, v); }
          for (const t of st.pos) if (t.text !== 'strict') err(st.line, 'palette só aceita nome=valor (e a palavra strict)', t.from, t.to);
          info(st);
          break;
        }
        case 'variant': {
          const name = ident(st, st.pos[0], 'da variante');
          if (name) { variantStmts.push({ name, st }); if (!m.variants.includes(name)) m.variants.push(name); }
          // a palavra sheet: com --overlay, esta variante sai como folha inteira, e não como adesivo (variantes-no-jogo.md,
          // etapa 4): para a que apaga alguma coisa da base, como a lanterna apagada
          if (name && st.pos.slice(1).some((t) => t.text === 'sheet')) m.variantSheets.add(name);
          info(st);
          break;
        }
        case 'gradient': gradientStmts.push(st); break;
        case 'pattern': case 'light': case 'ambient': lateStmts.push(st); break;
        case 'layer': {
          const name = ident(st, st.pos[0], 'da camada');
          if (!name) break;
          if (m.layerMap.has(name)) { err(st.line, `camada "${name}" já existe`, st.pos[0].from, st.pos[0].to); break; }
          // as formas antes do primeiro layer vão para uma camada "base" que o Weasel cria: um layer base escrito
          // depois delas fazia uma segunda camada com o mesmo nome
          if (name === 'base' && looseBefore) err(st.line, 'já existe a camada "base", a das formas antes do primeiro layer: ficariam duas com o mesmo nome (use outro nome, ou escreva o layer base antes das formas)', st.pos[0].from, st.pos[0].to, 'warn');
          const Ly = { name, line: st.line, items: [], guide: false, hidden: false, lit: false, unlit: false, clip: null, cut: null, only: null, opacity: 1, blend: 'source-over', fx: null, trail: null, cast: null, rim: null, shade: 0.5, depth: 1, screen: false, front: false, yaw: 0, pitch: 0, persp: null, pivot: null, horizon: null, iso: null, floor: false, zsort: false, solid: false, soft: false, ground: null, dirs: null, view: null, angle: null };
          for (const f of st.pos.slice(1)) {
            if (FLAGS.layer.includes(f.text)) Ly[f.text] = true;
            else err(st.line, `opção desconhecida "${f.text}" (use ${FLAGS.layer.join(', ')})`, f.from, f.to, 'warn');
            if (f.text === 'lit') err(st.line, 'lit não muda nada: as camadas já recebem luz (para uma camada sem luz, use unlit)', f.from, f.to, 'warn');
          }
          layerFx.push({ st, Ly });
          if (A.has('clip')) Ly.clip = A.get('clip').text;
          if (A.has('rough')) Ly.rough = readRough(st, A.get('rough'), 1);
          if (A.has('boil')) Ly.boil = Math.round(number(st, A.get('boil'), 0, 0, 1000));
          if (A.has('cut')) Ly.cut = A.get('cut').text;
          // mirror=camada: a camada começa com as formas de outra, espelhadas em volta da raiz (as costas a partir da
          // frente); hide= deixa de fora as formas com esses nomes, e copy= copia só as que estão na lista (formas, ou
          // componentes postos com use na camada). A cópia é feita quando a passada principal chega nesta camada
          // (mirrorLayer)
          if (A.has('mirror')) Ly.mirrorSpec = { st, a: A.get('mirror'), hide: A.get('hide') || null, copy: A.get('copy') || null };
          else {
            if (A.has('hide')) bad(st, A.get('hide'), 'hide= vale junto com mirror= (as formas da outra camada que ficam de fora)', 'warn');
            if (A.has('copy')) bad(st, A.get('copy'), 'copy= vale junto com mirror= (as formas da outra camada que a cópia leva)', 'warn');
          }
          if (A.has('only')) Ly.only = A.get('only').text.split(',').filter(Boolean);
          // três vistas: view= diz de que vista a camada é (ela aparece nas animações dessa vista); angle= corrige o
          // ângulo medido de uma diagonal (graus a partir da frente, ou das costas)
          if (A.has('view')) {
            const a = A.get('view');
            if (!W.views.VIEWS.includes(a.text)) bad(st, a, `vista desconhecida "${a.text}" (use ${W.views.VIEWS.join(', ')})`);
            else {
              Ly.view = a.text;
              if (Ly.only) { bad(st, A.get('only'), 'only= não vale junto com view=: a vista já diz em que animações a camada aparece (vale o view=)', 'warn'); Ly.only = null; }
            }
          }
          if (A.has('angle')) {
            const a = A.get('angle');
            if (!Ly.view || !Ly.view.includes('_')) bad(st, a, 'angle= só vale numa diagonal (view=down_right, up_right, down_left ou up_left)', 'warn');
            else Ly.angle = number(st, a, 45, 1, 89);
          }
          if (A.has('opacity')) Ly.opacity = number(st, A.get('opacity'), 1, 0, 1);
          if (A.has('depth')) Ly.depth = number(st, A.get('depth'), 1, 0.05, 1000);
          // 2.5D: a camada inteira gira em 3D (yaw/pitch), deita como chão (floor + horizon=) ou vira mapa isométrico (iso)
          for (const k of ['yaw', 'pitch']) if (A.has(k)) Ly[k] = number(st, A.get(k), 0);
          if (A.has('persp')) Ly.persp = number(st, A.get('persp'), 0, 0, 100000);
          if (A.has('pivot')) Ly.pivot = pair(st, A.get('pivot'), null);
          if (A.has('horizon')) {
            Ly.horizon = number(st, A.get('horizon'), 0);
            if (!Ly.floor) bad(st, A.get('horizon'), 'horizon= só vale junto com floor', 'warn');
            // o chão se decide por dois dos três: com persp= e pitch=, o horizonte já está dado
            else if (Ly.persp !== null && Ly.pitch) bad(st, A.get('horizon'), 'horizon= não muda nada com persp= e pitch= juntos: o chão já fica decidido pelos dois (use só dois dos três)', 'warn');
            // sem pitch=, o chão só deita com o horizonte acima do pivô (o padrão do pivô é o pé do desenho)
            else if (!Ly.pitch && Ly.horizon >= (Ly.pivot ? Ly.pivot[1] : m.canvas.h)) bad(st, A.get('horizon'), `horizon= na altura do pivô ou abaixo dele (${Ly.pivot ? Ly.pivot[1] : m.canvas.h}) não deita o chão: use um número menor, mais para cima`, 'warn');
          }
          if (A.has('iso')) Ly.iso = pair(st, A.get('iso'), null) || true;
          if (Ly.iso && (Ly.yaw || Ly.pitch || Ly.floor)) err(st.line, 'iso não junta com yaw=, pitch= nem floor (vale o iso)', st.cmdTok.from, st.cmdTok.to, 'warn');
          if (Ly.yaw || Ly.pitch || Ly.floor || Ly.iso) m.has3d = true;
          // solid: as formas da camada ganham volume (js/solid.js); soft: luz suave em vez da de desenho; ground=y: a
          // altura do chão, onde cai a sombra
          if (A.has('ground')) Ly.ground = number(st, A.get('ground'), 0);
          // dirs=5: cada animação vira uma por direção, com a camada girada (solidDirs)
          if (A.has('dirs')) {
            const a = A.get('dirs');
            if (!Ly.solid) bad(st, a, 'dirs= (as direções) só vale junto com solid; para desenhos por vista, use view=', 'warn');
            else if (!SOLID_DIRS[a.text]) bad(st, a, `dirs= aceita ${Object.keys(SOLID_DIRS).join(', ')} (3 = frente, lado e costas; 5 = com as diagonais; 4 e 8 = também o outro lado)`);
            else Ly.dirs = SOLID_DIRS[a.text];
          }
          if (Ly.solid) {
            m.has3d = true;
            for (const [k, why] of [['persp', 'os sólidos são vistos sem perspectiva'], ['shade', 'a sombra dos sólidos sai da luz (light= do canvas)'], ['cast', 'a sombra no chão dos sólidos é ground=altura'], ['view', 'os sólidos não precisam de um desenho por vista: gire a camada com yaw='], ['rough', 'a borda dos sólidos não treme'], ['boil', 'a borda dos sólidos não treme']]) if (A.has(k)) bad(st, A.get(k), `${k}= não faz nada numa camada solid: ${why}`, 'warn');
            for (const f of ['floor', 'iso']) if (Ly[f]) { err(st.line, `${f} não vale numa camada solid: para ver de cima, incline com pitch=-30`, st.cmdTok.from, st.cmdTok.to, 'warn'); Ly[f] = f === 'iso' ? null : false; }
            Ly.view = null;
          } else {
            if (Ly.soft) err(st.line, 'soft (a luz suave) só vale junto com solid', st.cmdTok.from, st.cmdTok.to, 'warn');
            if (A.has('ground')) bad(st, A.get('ground'), 'ground= (a sombra no chão) só vale junto com solid', 'warn');
          }
          if (A.has('blend')) {
            const b = A.get('blend').text;
            if (BLENDS.includes(b)) Ly.blend = b === 'normal' ? 'source-over' : b;
            else bad(st, A.get('blend'), `blend desconhecido "${b}"`);
          }
          st.layer = Ly;
          m.layers.push(Ly);
          m.layerMap.set(name, Ly);
          info(st, { layer: Ly });
          break;
        }
        case 'bone': {
          const name = ident(st, st.pos[0], 'do osso');
          if (!name) break;
          if (m.bones.has(name)) { err(st.line, `osso "${name}" já existe`, st.pos[0].from, st.pos[0].to); break; }
          const b = { name, line: st.line, pivot: [0, 0], parent: null, sway: null, bob: null, jitter: 0, spring: 0, tip: null };
          const rec = info(st, { bone: b });
          if (A.has('pivot')) {
            const a = A.get('pivot');
            b.pivot = pair(st, a, [0, 0]);
            rec.handles.push({ kind: 'pivot', bone: name, x: b.pivot[0], y: b.pivot[1], from: a.vfrom, to: a.to, fixed: a.text.includes('{') });
          } else err(st.line, 'falta pivot=x,y', st.cmdTok.from, st.cmdTok.to);
          if (A.has('parent')) b.parent = A.get('parent').text;
          // follow=osso[,peso]: o osso anda o peso (1 = tudo; negativo = ao contrário) do quanto o outro andou na tela,
          // além do que o pai dele faz. Conferido depois de todos os ossos (o outro pode vir mais abaixo)
          if (A.has('follow')) b.followAt = { st, a: A.get('follow') };
          for (const k of ['sway', 'bob']) {
            if (!A.has(k)) continue;
            const v = list(st, A.get(k), 2, 3, null);
            if (v && v[1] <= 0) bad(st, A.get(k), `${k}=amplitude,período: o período tem que ser maior que 0`);
            else if (v) b[k] = [v[0], v[1], v[2] || 0];
          }
          if (A.has('jitter')) b.jitter = number(st, A.get('jitter'), 0, 0, 200);
          // spring=dureza[,amortecimento[,gravidade]]: o amortecimento vai de 0.02 (balança muito) a 1 (para sem
          // balançar; o padrão, 0.2, é a mola de antes); a gravidade puxa a ponta para baixo (1 = a de verdade,
          // com 100 pixels por metro)
          if (A.has('spring')) {
            const a = A.get('spring'), v = list(st, a, 1, 3, null);
            if (v) {
              const lim = (x, lo, hi, what) => { if (x < lo || x > hi) { bad(st, a, `spring=: ${what} vai de ${lo} a ${hi}`, 'warn'); return Math.max(lo, Math.min(hi, x)); } return x; };
              b.spring = lim(v[0], 0, 1, 'a dureza') || 0.001;
              if (v.length > 1) b.springDamp = lim(v[1], 0.02, 1, 'o amortecimento');
              if (v.length > 2) b.springGrav = lim(v[2], 0, 10, 'a gravidade');
            } else b.spring = 0.5;
          }
          if (A.has('path')) { b.pathAt = { st, a: A.get('path') }; b.turn = true; }
          if (A.has('turn')) {
            const a = A.get('turn');
            b.turn = a.text !== '0';
            // turn=nao e turn=off ligavam a virada calados (só o 0 desliga); sem path=, o turn= não faz nada
            if (a.text !== '0' && a.text !== '1') bad(st, a, 'turn= aceita 1 (vira para onde o caminho vai) ou 0 (não vira)', 'warn');
            else if (!A.has('path')) bad(st, a, 'turn= só vale junto com path= (o osso vira para onde o caminho vai)', 'warn');
          }
          // 2.5D: o osso gira em 3D (yaw/pitch) em volta do pivô; round= faz das peças dele uma bola (cabeça que vira)
          for (const k of ['yaw', 'pitch']) if (A.has(k)) b[k] = number(st, A.get(k), 0);
          if (A.has('persp')) b.persp = number(st, A.get('persp'), 0, 0, 100000);
          if (A.has('round')) {
            const a = A.get('round'), v = list(st, a, 1, 3, null);
            if (v && (v.length === 2 || !(v[0] > 0))) bad(st, a, 'use round=raio ou round=raio,x,y (o centro da bola)');
            else if (v) b.round = { r: v[0], c: v.length === 3 ? [v[1], v[2]] : null };
          }
          if (b.yaw || b.pitch || b.round) m.has3d = true;
          // três vistas: side= é o x do osso na vista de lado (a profundidade); lat=, num jogo de plataforma, o x que
          // ele teria de frente. side=x,y: o y é a altura da junta como ela está desenhada de lado; back=x,y, a junta
          // como está desenhada de costas (js/views.js: as peças daquela vista giram ali)
          if (A.has('lat')) { b.lat = number(st, A.get('lat'), 0); b.latAt = A.get('lat'); }
          if (A.has('side')) {
            const a = A.get('side');
            if (topIndex(a.text, ',') > 0) { const v = list(st, a, 2, 2, null); if (v) { b.side = v[0]; b.sideY = v[1]; } }
            else b.side = number(st, a, 0);
            b.sideAt = a;
          }
          if (A.has('back')) { const v = pair(st, A.get('back'), null); if (v) b.back = v; }
          // tip=x,y[,z]: para onde o osso aponta (a ponta, desenhada na vista principal; z, o quanto ela vai para a
          // frente); turns: nas vistas, o osso mostra o desenho da vista para onde a frente dele aponta
          if (A.has('tip')) { const v = list(st, A.get('tip'), 2, 3, null); if (v) b.vtip = v; }
          // shorten=: o quanto as peças do osso encurtam (e esticam) nas vistas quando ele gira para a câmera ou para
          // longe dela. shorten=0.6 encurta até 60%; shorten=0.6,1.2 também estica só até 1,2 vez; shorten=off não muda
          // o tamanho (a peça só gira: um pé, uma mão, uma cabeça). Sem ele, de 10% a 1,4 vez (js/views.js)
          if (A.has('shorten')) {
            const a = A.get('shorten');
            if (a.text === 'off') b.shorten = [1, 1];
            else {
              const v = list(st, a, 1, 2, null);
              if (v && !(v[0] >= 0.01 && v[0] <= 1)) bad(st, a, 'shorten=: o primeiro número é o quanto a peça pode encurtar, de 0.01 a 1 (1 não encurta); shorten=off não muda o tamanho', 'warn');
              else if (v && v.length === 2 && !(v[1] >= 1 && v[1] <= 4)) bad(st, a, 'shorten=: o segundo número é o quanto a peça pode esticar, de 1 a 4 (1 não estica)', 'warn');
              else if (v) b.shorten = [v[0], v.length === 2 ? v[1] : 1.4];
            }
          }
          for (const f of st.pos.slice(1)) {
            if (FLAGS.bone.includes(f.text)) b[f.text] = true;
            else err(st.line, `valor solto "${f.text}" (use turns, ou nome=valor)`, f.from, f.to, 'warn');
          }
          m.bones.set(name, b);
          break;
        }
        case 'cloth': {
          const name = ident(st, st.pos[0], 'do tecido');
          if (!name) break;
          const c = { name, line: st.line, pivot: [0, 0], tension: 0.5, bone: null, swing: 1, drag: 1, R: 0, center: [0, 0] };
          const rec = info(st, { cloth: c });
          if (A.has('pivot')) {
            const a = A.get('pivot');
            c.pivot = pair(st, a, [0, 0]);
            rec.handles.push({ kind: 'pivot', cloth: name, x: c.pivot[0], y: c.pivot[1], from: a.vfrom, to: a.to, fixed: a.text.includes('{') });
          } else err(st.line, 'falta pivot=x,y', st.cmdTok.from, st.cmdTok.to);
          if (A.has('tension')) c.tension = number(st, A.get('tension'), 0.5, 0, 1);
          if (A.has('swing')) c.swing = number(st, A.get('swing'), 1, 0, 10);
          if (A.has('drag')) c.drag = number(st, A.get('drag'), 1, 0, 10);
          if (A.has('bone')) c.bone = A.get('bone').text;
          m.cloths.set(name, c);
          break;
        }
        // ik nome bones=raiz,meio,ponta foot=chão,x | foot=x,y | target=osso bend=1|-1: a raiz e o meio giram para
        // a ponta chegar ao pé (ou ao alvo). Os ossos e o alvo são conferidos depois que os pais já estão lidos.
        case 'ik': {
          const name = ident(st, st.pos[0], 'do ik');
          if (!name) break;
          if (m.iks.some((k) => k.name === name)) { err(st.line, `ik "${name}" já existe`, st.pos[0].from, st.pos[0].to); break; }
          const k = { name, line: st.line, st, bones: null, bend: null, foot: null, footAt: null, target: null, targetAt: null };
          const rec = info(st, { ik: k });
          const a = A.get('bones');
          if (!a) err(st.line, 'ik precisa de bones=raiz,meio,ponta (três ossos, cada um filho do anterior; ex.: bones=coxa,canela,pe)', st.cmdTok.from, st.cmdTok.to);
          else {
            const ns = a.text.split(',').filter(Boolean);
            if (ns.length !== 3) bad(st, a, 'o ik usa três ossos: bones=raiz,meio,ponta (ex.: bones=coxa,canela,pe)');
            else k.bones = ns;
          }
          if (A.has('bend')) {
            const b = A.get('bend'), v = number(st, b, 1);
            if (v === 0) bad(st, b, 'bend=0 não escolhe lado: use bend=1 ou bend=-1');
            else {
              if (Math.abs(v) !== 1) bad(st, b, 'no ik, o bend= só escolhe o lado da dobra: 1 ou -1 (os ossos não encolhem)', 'warn');
              k.bend = v > 0 ? 1 : -1;
            }
          }
          if (A.has('target')) {
            k.targetAt = A.get('target');
            if (A.has('foot')) bad(st, A.get('foot'), 'use foot= ou target=, não os dois (vale o target=)', 'warn');
          } else if (A.has('foot')) {
            k.footAt = A.get('foot');
            const v = nums(k.footAt.text);
            if (v.length === 2 && !v.some(isNaN)) rec.handles.push({ kind: 'foot', x: v[0], y: v[1], from: k.footAt.vfrom, to: k.footAt.to, fixed: k.footAt.text.includes('{') });
          } else err(st.line, 'ik precisa de foot=chão,x (o pé numa line), foot=x,y ou target=osso', st.cmdTok.from, st.cmdTok.to);
          m.iks.push(k);
          break;
        }
      }
    }
    for (const st of top) {
      if (st.cmd === 'bone' && st.attrs.has('parent')) {
        const a = st.attrs.get('parent'), b = m.bones.get(st.pos[0] && st.pos[0].text);
        if (!b || b.line !== st.line) continue;
        if (!m.bones.has(a.text)) { bad(st, a, `osso pai "${a.text}" não existe`); b.parent = null; continue; }
        let p = a.text, guard = 0;
        while (p && guard++ < 100) { if (p === b.name) { bad(st, a, 'ossos em ciclo'); b.parent = null; break; } p = m.bones.get(p) && m.bones.get(p).parent; }
      }
      if (st.cmd === 'cloth' && st.attrs.has('bone')) {
        const a = st.attrs.get('bone');
        if (!m.bones.has(a.text)) { bad(st, a, `osso "${a.text}" não existe`); m.cloths.get(st.pos[0].text).bone = null; }
      }
    }
    // ik: os três ossos fazem uma corrente (o meio é filho da raiz, a ponta é filha do meio), cada osso num ik só,
    // e o alvo não pode andar junto com a própria perna
    const ikOf = new Map();
    const under = (name, root) => { let p = name, guard = 0; while (p && guard++ < 100) { if (p === root) return true; p = m.bones.get(p) && m.bones.get(p).parent; } return false; };
    for (const k of m.iks) {
      const st = k.st, a = st.attrs.get('bones');
      if (k.bones) {
        const miss = k.bones.find((n) => !m.bones.has(n)), dup = k.bones.find((n) => ikOf.has(n));
        const [r, mid, tip] = k.bones.map((n) => m.bones.get(n));
        if (miss) bad(st, a, `osso "${miss}" não existe`);
        else if (mid.parent !== r.name) bad(st, a, `os ossos do ik fazem uma corrente: o osso ${mid.name} precisa de parent=${r.name}`);
        else if (tip.parent !== mid.name) bad(st, a, `os ossos do ik fazem uma corrente: o osso ${tip.name} precisa de parent=${mid.name}`);
        else if (dup) bad(st, a, `o osso "${dup}" já está no ik ${ikOf.get(dup)}`);
        if (miss || mid.parent !== r.name || tip.parent !== mid.name || dup) k.bones = null;
        else for (const n of k.bones) ikOf.set(n, k.name);
      }
      if (k.targetAt) {
        const t = k.targetAt.text;
        if (!m.bones.has(t)) bad(st, k.targetAt, `osso "${t}" não existe`);
        else if (k.bones && under(t, k.bones[0])) bad(st, k.targetAt, `o alvo "${t}" não pode ser osso da própria perna nem filho dela: ele andaria junto com ela`);
        else k.target = t;
      }
    }

    // one-of=grupo (docs/planos/avisos-do-adesivo.md, item 2): das variantes do mesmo grupo, o jogo liga uma por vez
    // (os estágios); o --overlay não confere os pares do mesmo grupo. Uma palette com a cor "one-of" continua valendo
    // como antes: lá, one-of= troca a cor (com um aviso)
    const groupKey = (a) => a.key === 'one-of' && !m.palette.has('one-of');
    for (const v of variantStmts) {
      const a = v.st.attrs.get('one-of');
      if (!a) continue;
      if (m.palette.has('one-of')) { bad(v.st, a, 'a palette tem uma cor "one-of": aqui, one-of= troca essa cor, e não diz o grupo da variante (para o grupo, mude o nome da cor)', 'warn'); continue; }
      if (!IDENT.test(a.text)) { bad(v.st, a, `one-of: "${a.text}" não é um nome de grupo (letras, números, _ e -)`); continue; }
      const was = m.variantGroups.get(v.name);
      if (was && was !== a.text) bad(v.st, a, `a variante ${v.name} já está no grupo ${was}: vale o primeiro`, 'warn');
      else m.variantGroups.set(v.name, a.text);
    }
    // a variante troca cores que a palette já tem: um nome novo é quase sempre erro de digitação
    // (sem um include, a palette dele falta, e o aviso seria de todos os nomes)
    for (const v of L.some((r) => r.incErr) ? [] : variantStmts) {
      for (const a of v.st.attrs.values()) {
        if (a.key !== 'show' && a.key !== 'hide' && !groupKey(a) && !m.palette.has(a.key)) bad(v.st, a, `"${a.key}" não está na palette: a variante só troca cores que a palette já tem`, 'warn');
      }
    }
    // variante escolhida: troca valores da palette antes de qualquer cor ser usada. Com a+b (docs/planos/
    // variantes-no-jogo.md, etapa 3), as variantes entram na ordem escrita: as cores se somam, e quando duas trocam a
    // mesma cor por valores diferentes, vale a da última (com um aviso); o show= e o hide= também se somam, mais abaixo
    const chosen = opts.variant ? String(opts.variant).split('+').filter(Boolean) : [];
    const chosenStmts = chosen.map((n) => variantStmts.find((v) => v.name === n)).filter(Boolean);
    const setBy = new Map();
    for (const v of chosenStmts) {
      for (const a of v.st.attrs.values()) {
        if (a.key === 'show' || a.key === 'hide' || groupKey(a)) continue;
        const val = paletteValue(v.st, a);
        if (val === undefined) continue;
        const was = setBy.get(a.key);
        if (was && was.v !== v && JSON.stringify(was.val) !== JSON.stringify(val)) bad(v.st, a, `na soma ${chosen.join('+')}, ${was.v.name} e ${v.name} trocam a cor "${a.key}": vale a de ${v.name}, a última`, 'warn');
        setBy.set(a.key, { v, val });
        m.palette.set(a.key, val);
      }
    }
    m.variant = chosenStmts.length && chosenStmts.length === chosen.length ? chosen.join('+') : null;

    // gradientes
    for (const st of gradientStmts) {
      const name = ident(st, st.pos[0], 'do gradiente');
      if (!name) continue;
      const typeTok = st.pos[1];
      const type = typeTok && (typeTok.text === 'linear' || typeTok.text === 'radial') ? typeTok.text : null;
      if (!type) { err(st.line, 'use: gradient nome linear x1,y1 x2,y2 : cores   ou   gradient nome radial cx,cy raio : cores', typeTok ? typeTok.from : st.cmdTok.from, typeTok ? typeTok.to : st.cmdTok.to); continue; }
      const rest = st.pos.slice(2);
      const box = rest.some((t) => t.text === 'box');
      // canvas: os pontos são os do canvas também numa forma de um componente (um degradê só para o muro inteiro)
      const fixTok = rest.find((t) => t.text === 'canvas'), fixed = !!fixTok && !box;
      if (fixTok && box) err(st.line, 'use box ou canvas, um dos dois: box mede dentro de cada forma, canvas mede no canvas (vale box)', fixTok.from, fixTok.to, 'warn');
      const vals = rest.filter((t) => t.text !== 'box' && t.text !== 'canvas');
      let p = null;
      if (type === 'linear') {
        const a = posPair(st, vals[0], 'o ponto inicial', null), b = posPair(st, vals[1], 'o ponto final', null);
        if (a && b) p = [a[0], a[1], b[0], b[1]];
      } else {
        const c = posPair(st, vals[0], 'o centro', null);
        const r = vals[1] ? num(vals[1].text) : NaN;
        if (c && (isNaN(r) || r <= 0)) err(st.line, 'falta o raio do gradiente radial', vals[1] ? vals[1].from : st.cmdTok.from, vals[1] ? vals[1].to : st.cmdTok.to);
        else if (c) {
          p = [c[0], c[1], r];
          if (vals[2]) { const f = posPair(st, vals[2], 'o foco', null); if (f) p.push(f[0], f[1]); }
        }
      }
      if (!p) continue;
      const stops = [];
      let lastAt = 0;
      for (const t of st.raw) {
        const at = t.text.lastIndexOf('@');
        const ctext = at > 0 ? t.text.slice(0, at) : t.text;
        const c = color(st, { key: 'cor', text: ctext, from: t.from, to: t.from + ctext.length }, ROOT);
        if (c && typeof c !== 'string') { err(st.line, 'gradiente não pode usar outro gradiente como cor', t.from, t.to); continue; }
        let pos = null;
        if (at > 0) {
          pos = num(t.text.slice(at + 1));
          if (isNaN(pos)) { err(st.line, `posição inválida em "${t.text}" (use cor@0.5)`, t.from, t.to); pos = null; }
          else if (pos < 0 || pos > 1) err(st.line, `a posição em "${t.text}" fica fora de 0 a 1: vale ${Math.min(1, Math.max(lastAt, pos))}`, t.from, t.to, 'warn');
          else if (pos < lastAt) err(st.line, `a posição em "${t.text}" vem antes da anterior (${lastAt}): as posições vão em ordem, e vale ${lastAt}`, t.from, t.to, 'warn');
          if (pos !== null) lastAt = Math.min(1, Math.max(lastAt, pos));
        }
        stops.push({ c: c || 'rgba(0,0,0,0)', at: pos });
      }
      if (!stops.length) { err(st.line, 'faltam as cores depois do ":" (ex.: : #fff@0 #888@1)', st.cmdTok.from, st.cmdTok.to); continue; }
      if (stops[0].at === null) stops[0].at = 0;
      if (stops[stops.length - 1].at === null) stops[stops.length - 1].at = stops.length > 1 ? 1 : 0;
      for (let i = 1; i < stops.length - 1; i++) {
        if (stops[i].at !== null) continue;
        let j = i;
        while (stops[j].at === null) j++;
        const a0 = stops[i - 1].at, a1 = stops[j].at;
        for (let k = i; k < j; k++) stops[k].at = a0 + ((a1 - a0) * (k - i + 1)) / (j - i + 1);
      }
      let last = 0;
      for (const s of stops) { s.at = Math.min(1, Math.max(last, s.at)); last = s.at; }
      if (m.gradients.has(name)) err(st.line, `gradiente "${name}" já existe`, st.pos[0].from, st.pos[0].to);
      if (m.palette.has(name)) err(st.line, `"${name}" já é um nome da palette`, st.pos[0].from, st.pos[0].to, 'warn');
      const g = { kind: 'grad', name, type, p, box, stops };
      if (fixed) g.fixed = true;
      m.gradients.set(name, g);
      const rec = info(st, { grad: g });
      // o editor de gradiente: onde está cada pedaço da linha (colunas) e as alças no desenho
      const tok = (t) => t && { from: t.from, to: t.to, text: t.text };
      const boxTok = rest.find((t) => t.text === 'box');
      rec.gradSrc = { type: tok(typeTok), vals: vals.map(tok), box: tok(boxTok), canvas: tok(fixTok), stops: st.raw.map(tok), ok: stops.length === st.raw.length };
      const gh = (kind, t, x, y, extra) => rec.handles.push(Object.assign({ kind, grad: name, x, y, from: t.from, to: t.to, fixed: t.text.includes('{') }, extra));
      if (type === 'linear') { gh('g1', vals[0], p[0], p[1]); gh('g2', vals[1], p[2], p[3]); } else {
        gh('gc', vals[0], p[0], p[1]);
        gh('gr', vals[1], p[0] + p[2], p[1], { cx: p[0], cy: p[1], r: p[2], label: `raio do gradiente r=${p[2]}` });
        if (p.length >= 5) gh('gf', vals[2], p[3], p[4]);
      }
    }
    // padrões de preenchimento: hachura e pontos, e as texturas (noise, stain e speck: um azulejo sorteado que se
    // repete sem emenda, ver scene.js)
    const TEXTURES = { noise: { scale: 24, amount: 0.5 }, stain: { scale: 40, amount: 0.3 }, speck: { scale: 2, amount: 0.2 }, wood: { scale: 12, amount: 0.5 } };
    for (const st of lateStmts.filter((s) => s.cmd === 'pattern')) {
      const name = ident(st, st.pos[0], 'do padrão');
      if (!name) continue;
      const A = st.attrs, flags = st.pos.slice(1).map((t) => t.text);
      for (const t of st.pos.slice(1)) if (!FLAGS.pattern.includes(t.text)) err(st.line, `opção desconhecida "${t.text}" (use hatch, dots, cross, noise, stain, speck ou wood)`, t.from, t.to, 'warn');
      // o tipo: a primeira textura escrita; sem textura, dots ou hatch (com os dois, vale o dots, como sempre foi)
      const texKinds = flags.filter((f) => TEXTURES[f]);
      const type = texKinds[0] || (flags.includes('dots') ? 'dots' : 'hatch'), tex = TEXTURES[type];
      const extra = texKinds.length ? st.pos.slice(1).find((x) => x.text !== type && (TEXTURES[x.text] || x.text === 'hatch' || x.text === 'dots')) : null;
      if (extra) err(st.line, `um padrão tem um tipo só: vale o ${type}`, extra.from, extra.to, 'warn');
      const inkc = m.palette.get('ink');
      const p = { kind: 'pat', name, type, cross: type === 'hatch' && flags.includes('cross'), c: typeof inkc === 'string' ? inkc : '#14141c', bg: null, gap: 6, w: 1.2, r: 1.4, angle: tex ? 0 : 45 };
      if (A.has('c')) p.c = plainColor(st, A.get('c')) || p.c;
      if (A.has('bg')) p.bg = plainColor(st, A.get('bg'));
      if (A.has('gap')) p.gap = number(st, A.get('gap'), 6, 1.5, 500);
      if (A.has('w')) p.w = number(st, A.get('w'), 1.2, 0.1, 50);
      if (A.has('r')) p.r = number(st, A.get('r'), 1.4, 0.1, 50);
      if (A.has('angle')) p.angle = number(st, A.get('angle'), p.angle);
      if (tex) {
        p.scale = A.has('scale') ? number(st, A.get('scale'), tex.scale, 0.5, 2000) : tex.scale;
        p.amount = A.has('amount') ? number(st, A.get('amount'), tex.amount, 0, 1) : tex.amount;
        p.seed = A.has('seed') ? Math.round(number(st, A.get('seed'), 0, 0, 1e6)) : 0;
        const ct = st.pos.slice(1).find((t) => t.text === 'cross');
        if (ct) err(st.line, `cross vale só na hachura (hatch), não no ${type}`, ct.from, ct.to, 'warn');
        for (const k of ['gap', 'w', 'r']) if (A.has(k)) bad(st, A.get(k), `${k}= vale só na hachura e nos pontos (hatch, dots); no ${type}, o tamanho é o scale=`, 'warn');
      } else {
        for (const k of ['scale', 'amount', 'seed']) if (A.has(k)) bad(st, A.get(k), `${k}= vale só nas texturas (noise, stain, speck, wood); ${type === 'dots' ? 'nos pontos' : 'na hachura'}, o tamanho é o gap=`, 'warn');
        if (type === 'dots') {
          const ct = st.pos.slice(1).find((t) => t.text === 'cross');
          if (ct) err(st.line, 'cross vale só na hachura (hatch): os pontos não se cruzam', ct.from, ct.to, 'warn');
          if (A.has('w')) bad(st, A.get('w'), 'w= vale só na hachura (hatch); o tamanho dos pontos é o r=', 'warn');
        } else if (A.has('r')) bad(st, A.get('r'), 'r= vale só nos pontos (dots); a grossura da hachura é o w=', 'warn');
      }
      if (m.patterns.has(name) || m.gradients.has(name)) err(st.line, `"${name}" já existe`, st.pos[0].from, st.pos[0].to);
      else if (m.palette.has(name)) err(st.line, `"${name}" já é um nome da palette, e vale a cor`, st.pos[0].from, st.pos[0].to, 'warn');
      m.patterns.set(name, p);
      info(st, { pat: p });
    }

    if (bgTok) {
      const c = color(bgTok.st, bgTok.a, ROOT);
      if (c && c.kind === 'pat') bad(bgTok.st, bgTok.a, 'o fundo não aceita padrão (use cor ou gradiente)');
      else m.canvas.bg = c;
    }

    // efeitos das camadas
    // outline=espessura,cor[,folga] e dissolve=quanto,cor[,cor]: na layer e no finish
    function readPix(st, A, fx) {
      if (A.has('outline')) {
        const a = A.get('outline'), p = splitTop(a.text, ','), w = num(p[0]), c = p[1] === undefined || p[1] === '' ? '#ffffff' : plainColor(st, a, p[1]), g = p[2] === undefined ? 0 : num(p[2]);
        if (isNaN(w) || isNaN(g) || p.length > 3) bad(st, a, 'use outline=espessura,cor[,folga] (ex.: outline=6,#ffffff ou outline=2.5,#ffd23f,3)');
        else {
          if (w < 0 || w > 200 || g < 0 || g > 200) bad(st, a, 'a espessura e a folga do outline= vão de 0 a 200', 'warn');
          if (c) Object.assign(fx, { outline: Math.min(200, Math.max(0, w)), outlinec: c, outlineg: Math.min(200, Math.max(0, g)) });
        }
      }
    }
    // wave=tipo,força,comprimento[,lado preso] wavespeed=, e reflect=y[,força]: só na layer
    const WAVES = { water: [4, 20], flag: [8, 100], heat: [2, 40] }, WAVE_SIDES = ['left', 'right', 'top', 'bottom'];
    function readWave(st, A, fx) {
      if (A.has('wave')) {
        const a = A.get('wave'), p = splitTop(a.text, ','), k = p[0], d = WAVES[k], amp = p[1] === undefined ? d && d[0] : num(p[1]), len = p[2] === undefined ? d && d[1] : num(p[2]);
        if (!d) bad(st, a, `wave= aceita water (água), flag (bandeira) e heat (calor), com a força e o comprimento da onda (ex.: wave=water,5,17)`);
        else if (isNaN(amp) || isNaN(len) || p.length > (k === 'flag' ? 4 : 3)) bad(st, a, k === 'flag' ? 'use wave=flag,força,comprimento,lado preso (ex.: wave=flag,11,120,left)' : `use wave=${k},força,comprimento (ex.: wave=${k},${d.join(',')})`);
        else if (p[3] !== undefined && !WAVE_SIDES.includes(p[3])) bad(st, a, `o lado preso da bandeira é ${WAVE_SIDES.join(', ')} (ex.: wave=flag,11,120,left)`);
        else {
          if (amp < 0 || amp > 500 || len < 2 || len > 10000) bad(st, a, 'no wave=, a força vai de 0 a 500 e o comprimento, de 2 a 10000', 'warn');
          Object.assign(fx, { wavek: k, wave: Math.min(500, Math.max(0, amp)), wavel: Math.min(10000, Math.max(2, len)), waves: p[3] || 'left' });
        }
      }
      if (A.has('wavespeed')) { fx.wavev = number(st, A.get('wavespeed'), 1, -20, 20); if (fx.wave === undefined) bad(st, A.get('wavespeed'), 'wavespeed= só vale com wave= (ex.: wave=water,5,17 wavespeed=0.3)', 'warn'); }
      if (A.has('reflect')) {
        const a = A.get('reflect'), p = splitTop(a.text, ','), y = num(p[0]), k = p[1] === undefined ? 0.6 : num(p[1]);
        if (isNaN(y) || isNaN(k) || p.length > 2) bad(st, a, 'use reflect=y[,força]: a altura da linha da água e o quanto o reflexo aparece, de 0 a 1 (ex.: reflect=170,0.6)');
        else {
          if (k < 0 || k > 1) bad(st, a, 'a força do reflect= vai de 0 a 1', 'warn');
          Object.assign(fx, { reflect: y, reflects: Math.min(1, Math.max(0, k)) });
        }
      }
    }
    const DISSOLVE_DIRS = ['up', 'down', 'left', 'right'];
    function readDissolve(st, A, fx) {
      if (A.has('dissolve')) {
        const a = A.get('dissolve'), p = splitTop(a.text, ','), v = num(p[0]), c = p[1] === undefined || p[1] === '' ? '#ffb347' : plainColor(st, a, p[1]), c2 = p[2] === undefined || p[2] === '' ? c : plainColor(st, a, p[2]);
        if (isNaN(v) || p.length > 3) bad(st, a, 'use dissolve=quanto,cor (quanto: de 0, inteira, a 1, sumiu; ex.: dissolve=0.4,#ffb347)');
        else {
          if (v < 0 || v > 1) bad(st, a, 'dissolve= vai de 0 (inteira) a 1 (sumiu)', 'warn');
          if (c && c2) Object.assign(fx, { dissolve: Math.min(1, Math.max(0, v)), dissolvec: c, dissolvec2: c2 });
        }
      }
      if (A.has('dissolvesize')) { fx.dissolves = number(st, A.get('dissolvesize'), 30, 1, 10000); if (fx.dissolve === undefined) bad(st, A.get('dissolvesize'), 'dissolvesize= só vale com dissolve= (ex.: dissolve=0.4 dissolvesize=30)', 'warn'); }
      if (A.has('dissolvedir')) {
        const a = A.get('dissolvedir');
        if (!DISSOLVE_DIRS.includes(a.text)) bad(st, a, `dissolvedir= aceita ${DISSOLVE_DIRS.join(', ')}: para onde o sumiço anda`);
        else { fx.dissolvedir = a.text; if (fx.dissolve === undefined) bad(st, a, 'dissolvedir= só vale com dissolve= (ex.: dissolve=0.4 dissolvedir=down)', 'warn'); }
      }
    }
    for (const st of finishFx) {
      const fx = m.finish.fx || {};
      if (isFilm) { for (const k of PIX_KEYS.keys()) if (st.attrs.has(k)) bad(st, st.attrs.get(k), `num filme, o ${k}= do finish não vale: escreva na linha layer, ou no finish do arquivo do ator`, 'warn'); continue; }
      readPix(st, st.attrs, fx);
      readDissolve(st, st.attrs, fx); if (Object.keys(fx).length) m.finish.fx = fx;
    }
    for (const { st, Ly } of layerFx) {
      const A = st.attrs, fx = {};
      const parts = (a) => splitTop(a.text, ',');
      const nAt = (p, i, def) => (p[i] === undefined || p[i] === '' ? def : num(p[i]));
      // um número fora da faixa vale o limite, como antes, mas agora avisa
      const outside = (a, v, lo, hi, what) => { if (v < lo || v > hi) bad(st, a, `${what} deve ficar entre ${lo} e ${hi}`, 'warn'); };
      if (A.has('blur')) fx.blur = number(st, A.get('blur'), 0, 0, 500);
      if (A.has('glow')) {
        const a = A.get('glow'), p = parts(a), c = plainColor(st, a, p[0]), r = nAt(p, 1, 12), s = nAt(p, 2, 1);
        if (isNaN(r) || isNaN(s)) bad(st, a, 'use glow=cor,raio[,força]');
        else outside(a, s, 0.1, 5, 'a força do glow=');
        if (!isNaN(r) && !isNaN(s) && c) { fx.glowc = c; fx.glow = r; fx.glows = Math.max(0.1, Math.min(5, s)); }
      }
      if (A.has('shadow')) {
        const a = A.get('shadow'), p = parts(a), c = plainColor(st, a, p[0]);
        const v = [nAt(p, 1, 4), nAt(p, 2, 6), nAt(p, 3, 8)];
        if (v.some(isNaN)) bad(st, a, 'use shadow=cor,dx,dy,desfoque');
        else if (c) fx.shadow = { c, dx: v[0], dy: v[1], b: v[2] };
      }
      if (A.has('tint')) {
        const a = A.get('tint'), p = parts(a), c = plainColor(st, a, p[0]), t = nAt(p, 1, 0.5);
        if (isNaN(t)) bad(st, a, 'use tint=cor,quanto (0 a 1)');
        else outside(a, t, 0, 1, 'o quanto do tint=');
        if (!isNaN(t) && c) { fx.tintc = c; fx.tint = Math.min(1, Math.max(0, t)); }
      }
      for (const k of ['brightness', 'saturate', 'contrast']) if (A.has(k)) fx[k] = number(st, A.get(k), 1, 0, 10);
      if (A.has('hue')) fx.hue = number(st, A.get('hue'), 0);
      readPix(st, A, fx);
      readDissolve(st, A, fx);
      readWave(st, A, fx);
      if (Object.keys(fx).length) Ly.fx = fx;
      // layer … terrain=nome[,borda[,onda]]: nos blocos desse terreno, a camada só aparece onde o terreno continua, com
      // uma borda ondulada (docs/planos/terrenos-no-tileset.md, etapa 4). A borda e a onda são partes do bloco
      if (A.has('terrain')) {
        const a = A.get('terrain'), p = parts(a), inset = nAt(p, 1, 0.25), wave = nAt(p, 2, 0.08);
        if (!IDENT.test(p[0] || '') || isNaN(inset) || isNaN(wave)) bad(st, a, 'use terrain=nome[,borda[,onda]] (a borda e a onda em partes do bloco; ex.: terrain=grama,0.25,0.08)');
        else if (inset < 0 || inset > 0.5 || wave < 0 || wave > 0.25) bad(st, a, `terrain=${a.text}: a borda vai de 0 a 0.5 e a onda de 0 a 0.25 (partes do bloco)`);
        else Ly.terrainCut = { name: p[0], inset, wave, a, st };
      }
      if (A.has('trail')) {
        const a = A.get('trail'), p = parts(a), n = Math.round(nAt(p, 0, NaN)), d = nAt(p, 1, 0.5);
        const c = p[2] ? plainColor(st, a, p[2]) : null;
        if (isNaN(n) || n < 1 || n > 30 || isNaN(d)) bad(st, a, 'use trail=quadros,queda[,cor] (ex.: trail=4,0.5)');
        else outside(a, d, 0.05, 0.95, 'a queda do trail=');
        if (!(isNaN(n) || n < 1 || n > 30 || isNaN(d))) Ly.trail = { n, decay: Math.min(0.95, Math.max(0.05, d)), c };
      }
      if (A.has('cast')) {
        const a = A.get('cast'), p = parts(a), op = nAt(p, 1, 0.45), b = nAt(p, 2, 6);
        if (!IDENT.test(p[0]) || isNaN(op) || isNaN(b)) bad(st, a, 'use cast=chão[,opacidade[,desfoque]] (chão = nome de uma line)');
        else {
          outside(a, op, 0, 1, 'a opacidade do cast=');
          if (b < 0) bad(st, a, 'o desfoque do cast= não aceita número negativo; vale 0', 'warn');
        }
        if (IDENT.test(p[0]) && !isNaN(op) && !isNaN(b)) Ly.castSpec = { line: p[0], opacity: Math.min(1, Math.max(0, op)), blur: Math.max(0, b), a };
      }
      if (A.has('from')) {
        if (!A.has('cast')) bad(st, A.get('from'), 'from= só vale junto com cast=', 'warn');
        else Ly.castFromSpec = { names: A.get('from').text.split(',').filter(Boolean), a: A.get('from') };
      }
      if (A.has('rim')) {
        const a = A.get('rim'), p = parts(a), c = plainColor(st, a, p[0]), w = nAt(p, 1, 4);
        if (isNaN(w)) bad(st, a, 'use rim=cor[,largura]');
        else if (c) Ly.rim = { c, w };
      }
      if (A.has('shade')) Ly.shade = number(st, A.get('shade'), 0.5, 0, 2);
    }

    // luzes
    for (const st of lateStmts.filter((s) => s.cmd !== 'pattern')) {
      const A = st.attrs;
      if (st.cmd === 'ambient') {
        if (m.ambient && L[m.ambient.line].file === L[st.line].file) err(st.line, `ambient repetido: vale este, e o da linha ${L[m.ambient.line].line + 1} fica de fora`, st.cmdTok.from, st.cmdTok.to, 'warn');
        m.ambient = { c: '#ffffff', power: 0.6, line: st.line };
        if (A.has('c')) m.ambient.c = plainColor(st, A.get('c')) || '#ffffff';
        if (A.has('power')) m.ambient.power = number(st, A.get('power'), 0.6, 0, 5);
        info(st);
        continue;
      }
      const name = ident(st, st.pos[0], 'da luz');
      if (!name) continue;
      const tt = st.pos[1];
      const type = tt && FLAGS.light.includes(tt.text) ? tt.text : null;
      if (!type) { err(st.line, 'use: light nome point x,y  |  light nome spot x,y aim= cone=  |  light nome dir dx,dy', tt ? tt.from : st.cmdTok.from, tt ? tt.to : st.cmdTok.to); continue; }
      const Lt = { name, line: st.line, type, x: 0, y: 0, dx: -0.6, dy: -0.8, c: '#ffffff', power: 1, radius: 300, glow: 0, bone: null, flicker: 0, aim: 90, cone: 30 };
      const v = posPair(st, st.pos[2], type === 'dir' ? 'a direção (dx,dy)' : 'a posição', null);
      if (v && type === 'dir') { Lt.dx = v[0]; Lt.dy = v[1]; } else if (v) { Lt.x = v[0]; Lt.y = v[1]; }
      const rec = info(st, { light: Lt });
      if (v) rec.handles.push({ kind: type === 'dir' ? 'dir' : 'light', light: name, x: v[0], y: v[1], from: st.pos[2].from, to: st.pos[2].to, fixed: st.pos[2].text.includes('{') });
      if (A.has('c')) Lt.c = plainColor(st, A.get('c')) || '#ffffff';
      if (A.has('power')) Lt.power = number(st, A.get('power'), 1, 0, 20);
      if (A.has('radius')) Lt.radius = number(st, A.get('radius'), 300, 1, 100000);
      if (A.has('glow')) Lt.glow = number(st, A.get('glow'), 0, 0, 100000);
      if (A.has('flicker')) Lt.flicker = number(st, A.get('flicker'), 0, 0, 1);
      if (A.has('aim')) Lt.aim = number(st, A.get('aim'), 90);
      if (A.has('cone')) Lt.cone = number(st, A.get('cone'), 30, 1, 180);
      Lt.rim = A.has('rim') ? number(st, A.get('rim'), 0, 0, 100) : 0;
      for (const k of type === 'dir' ? ['radius', 'glow'] : []) if (A.has(k)) bad(st, A.get(k), `${k}= não vale na luz dir: ela ilumina tudo, de uma direção`, 'warn');
      for (const k of type === 'spot' ? [] : ['aim', 'cone']) if (A.has(k)) bad(st, A.get(k), `${k}= vale só na luz spot`, 'warn');
      if (A.has('bone')) {
        const a = A.get('bone');
        if (!m.bones.has(a.text)) bad(st, a, `osso "${a.text}" não existe`);
        else { Lt.bone = a.text; if (type === 'dir') bad(st, a, 'bone= não vale na luz dir: ela não tem lugar, só direção', 'warn'); }
      }
      if (m.lights.has(name)) err(st.line, `luz "${name}" já existe`, st.pos[0].from, st.pos[0].to);
      m.lights.set(name, Lt);
    }
    // o contorno de luz da camada vem do lado de cada light; o ambient não tem lado
    if (!m.lights.size) for (const { st, Ly } of layerFx) if (Ly.rim) bad(st, st.attrs.get('rim'), 'rim= precisa de uma light: o contorno vem do lado da luz (o ambient não tem lado)', 'warn');

    // três vistas: um arquivo com camadas view= gera as animações de cada vista (js/views.js)
    const viewsOn = m.layers.some((L) => L.view);
    // only= aceita as animações que as vistas vão gerar (walk_down sai de anim walk)
    const knownAnim = (n) => {
      if (n === 'pose' || m.animMap.has(n)) return true;
      if (m.layers.some((L) => L.dirs && L.dirs.some((d) => n.endsWith('_' + d) && m.animMap.has(n.slice(0, -d.length - 1))))) return true;
      const d = viewsOn && W.views.dirOf(n);
      return !!d && m.layers.some((L) => L.view === d) && m.animMap.has(n.slice(0, -d.length - 1));
    };
    if (viewsOn) for (const k of m.iks) err(k.line, 'ik num arquivo com vistas: as animações geradas ainda não resolvem o ik nas outras vistas (os ossos andam, e o ik gira em volta do pivô da vista principal)', k.st.cmdTok.from, k.st.cmdTok.to, 'warn');

    // ---- passo 2: desenhos, componentes, animações ----
    let cur = null, curAnim = null, base = null, instCount = 0;
    const pendingProps = [];
    const baseLayer = () => {
      if (!base) {
        // shade: o mesmo padrão de uma layer escrita; sem ele, uma luz na cena dava NaN no sombreado
        base = { name: 'base', line: -1, items: [], guide: false, hidden: false, clip: null, cut: null, only: null, opacity: 1, blend: 'source-over', shade: 0.5, implicit: true };
        m.layers.unshift(base);
        if (!m.layerMap.has('base')) m.layerMap.set('base', base);
      }
      return base;
    };
    const DRY_LAYER = { name: '(def)', items: [], opacity: 1 };

    // a prévia de um def: as formas vão para a lista dela, todas na camada dela (sem inkon)
    let sink = null;
    // layer … mirror=fonte[@x] hide=a,b: a camada começa com as formas da camada fonte (escrita antes), espelhadas numa
    // linha em pé em x (sem @, a raiz: o x do root= do godot, ou o meio do canvas; é o espelho que a vista de costas faz,
    // então cada peça continua no osso dela e cai no lugar dele de costas). As cópias ganham um inst só delas, para os
    // cut=, clip= e back= acharem as cópias, e não as da fonte; as formas escritas na camada vêm depois, por cima.
    function mirrorLayer(Ly) {
      const { st, a, hide, copy } = Ly.mirrorSpec, at = a.text.indexOf('@');
      const srcName = at >= 0 ? a.text.slice(0, at) : a.text, axis = at >= 0 ? a.text.slice(at + 1) : '';
      const src = m.layerMap.get(srcName);
      if (!src) { bad(st, a, `mirror: camada "${srcName}" não existe`); return; }
      if (src === Ly) { bad(st, a, 'mirror: a camada não pode espelhar a si mesma'); return; }
      if (src.line > Ly.line) { bad(st, a, `mirror: a camada "${srcName}" vem depois desta no arquivo; escreva a camada ${Ly.name} depois dela`); return; }
      if (src.mirrorSpec) bad(st, a, `mirror: "${srcName}" já é espelho de outra camada; a cópia leva as formas dela como estão (com as escritas nela)`, 'warn');
      // a raiz: o root= da linha godot (lida depois desta passada, então daqui, direto da linha), ou o meio do canvas
      const gs = top.find((s) => s.cmd === 'godot' && s.attrs.has('root')), gv = gs ? nums(gs.attrs.get('root').text) : null;
      let x = gv && gv.length === 2 && !gv.some(isNaN) ? gv[0] : m.canvas.w / 2;
      if (axis) {
        const v = num(axis.replace(/^x/i, ''));
        if (isNaN(v) || /^y/i.test(axis)) { bad(st, a, 'use mirror=camada (espelho na raiz) ou mirror=camada@x (espelho em pé nesse x)'); return; }
        x = v;
      }
      const R = [-1, 0, 0, 1, 2 * x, 0], inst = ++instCount, names = hide ? hide.text.split(',').filter(Boolean) : [], seen = new Set(), made = new Map();
      // copy=: só o que está na lista vai; um nome é de uma forma ou de um componente (o use leva todas as formas dele)
      const keep = copy ? copy.text.split(',').filter(Boolean) : null, kept = new Set();
      for (const it of src.items) {
        const el = it.el;
        if (el.layer !== src) continue; // o contorno de outra camada (inkon=) fica lá
        if (keep) {
          const k = keep.find((n) => n === el.name || n === el.useDef);
          if (k === undefined) continue;
          kept.add(k);
        }
        if (el.name && names.includes(el.name)) { seen.add(el.name); continue; }
        let c = made.get(el);
        if (!c) {
          c = Object.assign({}, el);
          for (const k of Object.keys(c)) if (k[0] === '_') delete c[k];
          c.xf = el.xf ? M.mul(R, el.xf) : R;
          c.inst = inst;
          c.layer = Ly;
          c.inkon = null;
          c.mirrorLayer = srcName;
          made.set(el, c);
          c.id = m.elements.length;
          m.elements.push(c);
          if (c.name) { if (!m.named.has(c.name)) m.named.set(c.name, []); m.named.get(c.name).push(c); }
          Ly.items.push({ el: c, part: 'all' });
        }
      }
      for (const n of names) if (!seen.has(n)) bad(st, hide, keep && src.items.some((it) => it.el.layer === src && it.el.name === n) ? `hide: "${n}" não está no copy=, então já fica de fora` : `hide: "${n}" não é uma forma da camada ${srcName}`, 'warn');
      if (keep) for (const n of keep) if (!kept.has(n)) bad(st, copy, `copy: "${n}" não é uma forma nem um componente (use) da camada ${srcName}`, 'warn');
    }

    function addElement(el) {
      const E = sink || m;
      el.id = E.elements.length;
      E.elements.push(el);
      if (el.name) { if (!E.named.has(el.name)) E.named.set(el.name, []); E.named.get(el.name).push(el); }
      if (sink) {
        el.layer = sink.layer;
        sink.layer.items.push({ el, part: 'all' });
      } else if (el.inkon && el.ink > 0) {
        el.layer.items.push({ el, part: 'fill' });
        el.inkon.items.push({ el, part: 'ink' });
      } else {
        el.layer.items.push({ el, part: 'all' });
      }
    }

    // o que só existe numa camada solid (js/solid.js)
    function readBody(st, el, ctx) {
      const A = st.attrs, solid = !!(el.layer && el.layer.solid), quiet = ctx.preview;
      const open = st.cmd === 'stroke' || st.cmd === 'line';
      if (!solid) {
        if (!quiet && open) for (const k of ['ink', 'inkc']) if (A.has(k)) bad(st, A.get(k), `${k}= (o contorno) num ${st.cmd} só vale numa camada solid; aqui, a cor do traço é c= e a grossura é w=`, 'warn');
        if (!quiet) for (const k of ['merge', 'paint', 'shine', 'shade', 'solid', 'drape', 'folds']) if (A.has(k)) bad(st, A.get(k), `${k}= só vale numa camada solid (layer nome solid)`, 'warn');
        return;
      }
      if (st.cmd === 'emitter') { err(st.line, 'as partículas não aparecem numa camada solid: ponha o emitter em outra camada', st.cmdTok.from, st.cmdTok.to, 'warn'); return; }
      if (st.cmd === 'text' && !A.has('paint')) err(st.line, 'numa camada solid, o texto só aparece pintado numa forma: ponha paint=forma', st.cmdTok.from, st.cmdTok.to, 'warn');
      const no = { weight: 'o contorno dos sólidos tem uma grossura só', weld: 'para juntar duas peças, use merge=nome nas duas', clip: 'para pintar numa forma, use paint=forma', inkon: 'o contorno fica na peça', back: 'o sólido já tem as costas: pinte nelas com paint=forma,back', thickc: 'os lados têm a cor da peça', persp: 'os sólidos são vistos sem perspectiva', rough: 'a borda dos sólidos não treme', boil: 'a borda dos sólidos não treme', inshadow: 'a sombra sai do volume', inlight: 'a luz sai do volume', opacity: 'os sólidos são opacos (para a camada inteira, use opacity= na camada)', bones: 'para a pele dobrar, faça uma peça por osso e junte as duas com merge=nome', cloth: 'para um tecido, use drape=ossos numa shape', dash: 'o tubo sai inteiro', join: 'os cantos do sólido são os da peça' };
      const flat = ['weight', 'rough', 'boil', 'inshadow', 'inlight', 'opacity', 'dash', 'join'];
      if (!quiet) for (const k of Object.keys(no)) if (A.has(k) && !(A.has('paint') && flat.includes(k))) bad(st, A.get(k), `${k}= não faz nada numa camada solid: ${no[k]}`, 'warn');
      if (el.bones) { el.bone = el.bones[0]; el.bones = null; }
      el.cloth = null; el.clipAt = null; el.back = null; el.backAt = null; el.billboard = false;
      if (A.has('paint')) {
        const a = A.get('paint'), p = a.text.split(',');
        if (p.length > 2 || !p[0] || (p[1] !== undefined && p[1] !== 'back')) bad(st, a, 'use paint=forma (na frente) ou paint=forma,back (nas costas)');
        else el.paint = { name: p[0], back: p[1] === 'back', on: null, st, a, own: A.has('bone') };
        for (const k of ['merge', 'solid', 'drape', 'folds', 'shine', 'shade', 'thick', 'z', 'yaw', 'pitch']) if (A.has(k)) bad(st, A.get(k), `${k}= não vale junto com paint=: a forma vira só um desenho na outra`, 'warn');
        return;
      }
      if (open) {
        el.ink = (A.has('ink') ? width(st, A.get('ink'), ctx) : 0) * el.ws;
        el.inkc = A.has('inkc') ? color(st, A.get('inkc'), ctx) : typeof pal('ink', ctx) === 'string' ? pal('ink', ctx) : '#14141c';
      }
      if (A.has('merge')) {
        const a = A.get('merge'), p = a.text.split(','), k = p[1] === undefined ? null : num(p[1]);
        if (!IDENT.test(p[0]) || p.length > 2 || (k !== null && !(k >= 0))) bad(st, a, 'use merge=nome ou merge=nome,maciez (as peças com o mesmo nome se fundem; ex.: merge=pele,6)');
        else el.merge = { name: p[0], k: k === null ? null : k * el.ws };
      }
      if (A.has('shine')) el.shine = number(st, A.get('shine'), 0, 0, 1);
      if (A.has('shade')) { const a = A.get('shade'); if (a.text === 'flat') el.face = true; else if (a.text !== 'full') bad(st, a, 'shade= aceita full (a sombra de sempre) ou flat (quase sem sombra: bom para o rosto)'); }
      if (A.has('solid')) {
        const a = A.get('solid');
        if (a.text === 'lathe') el.lathe = true; else if (a.text !== 'plate') bad(st, a, 'solid= aceita plate (placa, o de sempre) ou lathe (torno: o lado direito da forma gira em volta do meio)');
      }
      if (A.has('drape')) {
        const a = A.get('drape'), names = a.text === 'none' ? [] : a.text.split(',').filter(Boolean), miss = names.find((n) => !m.bones.has(n));
        if (miss) bad(st, a, `osso "${miss}" não existe (drape= leva os ossos que o tecido segue, ou none)`);
        else el.drape = names;
        if (el.lathe) bad(st, a, 'drape= (tecido) não vale junto com solid=lathe: use um dos dois', 'warn');
      }
      if (A.has('folds')) {
        const a = A.get('folds'), v = a.text.split(',').map(num);
        if (!A.has('drape')) bad(st, a, 'folds= (as pregas) só vale junto com drape=', 'warn');
        else if (v.length > 2 || v.some(isNaN) || v[0] < 0 || (v[1] !== undefined && (v[1] < 0 || v[1] > 0.5))) bad(st, a, 'use folds=quantas ou folds=quantas,força (a força vai de 0 a 0.5; ex.: folds=9,0.08)');
        else el.folds = [Math.round(v[0]), v[1] === undefined ? 0.08 : v[1]];
      }
    }

    function buildElement(st, layer, ctx, o) {
      o = o || {};
      const A = st.attrs;
      const flags = new Set();
      let pos = st.pos.filter((t) => {
        if (!DRAW_FLAGS.has(t.text)) return true;
        flags.add(t.text);
        if ((t.text === 'bold' || t.text === 'italic') && st.cmd !== 'text') bad(st, t, `${t.text} vale só no text`, 'warn');
        return false;
      });
      const el = {
        id: -1, type: st.cmd, line: st.line, name: null, layer, bone: ctx.bone, cloth: ctx.cloth, opacity: ctx.opacity,
        pts: st.pts, closed: CLOSED.has(st.cmd), xf: ctx.xf, inst: ctx.inst, hidden: flags.has('hidden'), ws: 1,
      };
      if (pos[0] && IDENT.test(pos[0].text)) { el.name = pos[0].text; pos = pos.slice(1); }
      else if (pos[0] && NAMEISH.test(pos[0].text)) {
        // o resto da linha daria erros que confundem ("esperado o centro"): fica só o do nome
        err(st.line, nameMsg(pos[0].text), pos[0].from, pos[0].to);
        muted.add(st.line);
      }
      el.ws = ctx.xf ? Math.sqrt(Math.abs(M.det(ctx.xf))) : 1;
      // numa cópia de um def: a linha do use de fora (clicar na forma do desenho leva até ela)
      if (ctx.use !== undefined) { el.use = ctx.use; el.useDef = ctx.useDef; }
      const ws = el.ws;
      const prev = m.byLine.get(st.line);
      const real = ctx.inst >= 0;
      // a primeira cópia fica com as alças da linha; na prévia de um def, as linhas dele são da prévia
      const rec = prev && prev.real && prev.el && !ctx.preview ? { handles: [] } : info(st, { el, xf: ctx.xf, real });
      if (A.has('bone')) { const a = A.get('bone'); if (m.bones.has(a.text)) el.bone = a.text; else bad(st, a, `osso "${a.text}" não existe`); }
      // bones=a,b,c: cada ponto segue os ossos mais perto dele (a forma dobra em vez de girar inteira)
      if (A.has('bones')) {
        const a = A.get('bones'), names = a.text.split(',').filter(Boolean);
        const miss = names.find((n) => !m.bones.has(n));
        if (miss) bad(st, a, `osso "${miss}" não existe`);
        else if (st.cmd === 'text' || st.cmd === 'emitter') bad(st, a, `bones= não vale em ${st.cmd} (use bone=)`, 'warn');
        else if (names.length < 2) bad(st, a, 'bones= precisa de dois ossos ou mais (para um só, use bone=)', 'warn');
        else { el.bones = names; el.bone = names[0]; }
      }
      // x,y@osso[:peso]: o ponto segue esse osso; os pontos sem @ seguem a forma (bone=, ou ficam parados), e as
      // linhas e o preenchimento esticam entre eles. el.pins tem um item por ponto: { bone, w } ou null.
      if (st.pts.some((p) => p.pin) && (st.cmd === 'shape' || st.cmd === 'stroke' || st.cmd === 'line')) {
        const pins = st.pts.map((p) => {
          if (!p.pin) return null;
          if (!m.bones.has(p.pin)) { err(st.line, `osso "${p.pin}" não existe`, p.pinFrom, p.tokTo); return null; }
          let w = p.pinW;
          if (w < 0 || w > 1) { err(st.line, 'o peso do @osso vai de 0 (fica com a forma) a 1 (segue o osso)', p.pinFrom, p.tokTo, 'warn'); w = Math.max(0, Math.min(1, w)); }
          return { bone: p.pin, w };
        });
        if (el.bones) err(st.line, '@osso nos pontos não vale junto com bones=: a forma dobra pelos ossos da lista e os @ ficam parados (use um dos dois)', st.pts.find((p) => p.pin).pinFrom, st.pts.find((p) => p.pin).tokTo, 'warn');
        else if (pins.some(Boolean)) el.pins = pins;
      }
      // x,y^z: a profundidade de cada ponto (scene.js, make3). Só aparece quando a forma, um osso dela ou a camada
      // gira em 3D; parada, a forma fica como foi desenhada.
      if (st.pts.some((p) => p.depth !== undefined)) {
        const dp = st.pts.find((p) => p.depth !== undefined);
        if (st.cmd === 'shape' || st.cmd === 'stroke' || st.cmd === 'line') {
          el.depths = st.pts.map((p) => (p.depth !== undefined ? p.depth : 0));
          if (st.attrs.has('billboard')) err(st.line, 'a profundidade dos pontos (^) não vale com billboard: a forma fica sempre de frente', dp.depthFrom, dp.tokTo, 'warn');
        }
      }
      if (A.has('cloth')) { const a = A.get('cloth'); if (m.cloths.has(a.text)) el.cloth = a.text; else bad(st, a, `tecido "${a.text}" não existe`); }
      // com bones=, a forma dobra pelos ossos e o tecido não mexe nela
      if (el.bones && A.has('cloth') && el.cloth) bad(st, A.get('cloth'), 'cloth= não vale junto com bones=: a forma dobra com os ossos e o tecido fica parado (use um dos dois)', 'warn');
      const own = A.has('opacity') ? number(st, A.get('opacity'), 1, 0, 1) : 1;
      el.opacity *= own;
      // numa cópia transparente (use … opacity=), a cópia é pintada inteira e aplicada de uma vez (scene.js): o grupo
      // leva a transparência dela, e a forma pinta só com a da própria linha (el.own)
      if (ctx.grp) { el.grp = ctx.grp; el.own = own; }
      if (A.has('cut')) { el.cutNames = A.get('cut').text.split(',').filter(Boolean); el.cutAt = { st, a: A.get('cut') }; }
      // clip= na forma: ela é pintada só por dentro de outra forma fechada da mesma camada (a base), e o contorno da
      // base vai por cima (a ligação com a base fica para o passo 3, em linkEl)
      if (A.has('clip')) el.clipAt = { st, a: A.get('clip') };
      // o furo (cut=) só vale nas formas fechadas; no traço, na linha e no texto, não fazia nada calado
      if (A.has('cut') && (st.cmd === 'stroke' || st.cmd === 'line' || st.cmd === 'text')) bad(st, A.get('cut'), `cut= vale só nas formas fechadas (shape, ellipse e rect); ${st.cmd === 'line' ? 'na' : 'no'} ${st.cmd}, não faz nada`, 'warn');
      if (A.has('emit')) {
        const a = A.get('emit'), p = splitTop(a.text, ','), c = plainColor(st, a, p[0], ctx);
        const s = p[1] === undefined ? 1 : num(p[1]);
        if (isNaN(s)) bad(st, a, 'use emit=cor[,força]');
        else if (s < 0 || s > 10) bad(st, a, 'a força do emit= deve ficar entre 0 e 10', 'warn');
        if (!isNaN(s) && c) el.emit = { c, s: Math.max(0, Math.min(10, s)) };
      }
      // 2.5D: profundidade (z, mais o z= do use), giro 3D, perspectiva, espessura, verso e "sempre de frente"
      if (A.has('z')) el.z = number(st, A.get('z'), 0) * ws;
      el.zu = ctx.zu || 0;
      for (const k of ['yaw', 'pitch']) if (A.has(k)) el[k] = number(st, A.get(k), 0);
      if (A.has('persp')) el.persp = number(st, A.get('persp'), 0, 0, 100000);
      if (A.has('thick')) el.thick = number(st, A.get('thick'), 0, 0, 10000) * ws;
      if (A.has('thickc')) el.thickc = plainColor(st, A.get('thickc'), undefined, ctx);
      if (A.has('back')) el.backAt = { st, a: A.get('back') };
      if (ctx.boardXf) { el.billboard = true; el.boardAt = M.apply(ctx.boardXf, 0, 0); } else if (flags.has('billboard')) el.billboard = true;
      if (el.z || el.zu || el.yaw || el.pitch || el.thick || el.backAt || el.billboard) m.has3d = true;
      // a borda tremida: o rough= da forma, ou o da camada
      if (A.has('rough')) el.rough = readRough(st, A.get('rough'), ws);
      else if (layer && layer.rough) el.rough = { a: layer.rough.a * ws, size: layer.rough.size * ws, seed: layer.rough.seed };
      if (A.has('boil')) el.boil = Math.round(number(st, A.get('boil'), 0, 0, 1000));
      else if (layer && layer.boil) el.boil = layer.boil;
      // join=: o canto do contorno (e da line): round (o de sempre), miter (vivo) ou bevel (cortado)
      if (A.has('join')) {
        const a = A.get('join');
        if (['round', 'miter', 'bevel'].includes(a.text)) { if (a.text !== 'round') el.join = a.text; } else bad(st, a, 'join= aceita round (redondo), miter (vivo) ou bevel (cortado)');
        if (el.closed && A.has('weight')) bad(st, a, 'join= vale no contorno de grossura igual: com weight=, o canto fica redondo', 'warn');
      }
      if (A.has('boil') && !el.rough) bad(st, A.get('boil'), 'boil= vale junto com rough= (na forma ou na camada)', 'warn');
      const inkColor = pal('ink', ctx);
      const defInk = typeof inkColor === 'string' ? inkColor : '#14141c';

      if (el.closed) {
        el.ink = (A.has('ink') ? width(st, A.get('ink'), ctx) : 0) * ws;
        el.fill = A.has('c') ? color(st, A.get('c'), ctx) : (el.ink > 0 ? null : defInk);
        el.inkc = A.has('inkc') ? color(st, A.get('inkc'), ctx) : defInk;
        if (A.has('inkc')) patOnLine(st, A.get('inkc'), el.inkc, 'o contorno');
        el.weight = A.has('weight') ? number(st, A.get('weight'), 0, 0, 3) : 0;
        if (A.has('inkon')) {
          const a = A.get('inkon'), t = m.layerMap.get(a.text);
          if (!t) bad(st, a, `camada "${a.text}" não existe`);
          else if (!(el.ink > 0)) bad(st, a, 'inkon= só faz sentido com ink=', 'warn');
          else el.inkon = t;
        }
        // inshadow=, inlight=: a sombra e a luz dentro da forma, junto da borda (scene.js, volShape)
        for (const k of ['inshadow', 'inlight']) if (A.has(k)) {
          const a = A.get(k), p = splitTop(a.text, ',');
          const nAt = (i, def) => (p[i] === undefined || p[i] === '' ? def : num(p[i]));
          const s = k === 'inshadow' ? 1 : -1, v = [nAt(1, 6 * s), nAt(2, 8 * s), nAt(3, 12)];
          if (!p[0] || p.length > 4 || v.some(isNaN) || v[2] < 0) { bad(st, a, `use ${k}=cor,dx,dy,desfoque (ex.: ${k === 'inshadow' ? 'inshadow=#00000080,6,8,12' : 'inlight=#ffffff60,-6,-8,12'})`); continue; }
          const c = plainColor(st, a, p[0], ctx);
          if (!c) continue;
          if (!el.fill) { bad(st, a, `${k}= pinta por cima do preenchimento, e esta forma só tem contorno: ponha c=`, 'warn'); continue; }
          (el.vol = el.vol || []).push({ c, dx: v[0] * ws, dy: v[1] * ws, b: v[2] * ws, op: k === 'inshadow' ? 'multiply' : 'screen' });
        }
        // weld=: o contorno das duas peças vira um só (a ligação fica para o passo 3, em linkWeld)
        if (A.has('weld')) {
          if (!(el.ink > 0)) bad(st, A.get('weld'), 'weld= junta o contorno de duas peças, e esta não tem contorno: ponha ink=', 'warn');
          else el.weldAt = { st, a: A.get('weld') };
        }
      }
      readBody(st, el, ctx, pos);
      if (st.cmd === 'shape') {
        el.smooth = A.has('smooth') ? number(st, A.get('smooth'), 1, 0, 2) : 1;
        if (st.pts.length < 3) err(st.line, 'shape precisa de pelo menos 3 pontos depois do ":"', st.cmdTok.from, st.cmdTok.to);
      } else if (st.cmd === 'ellipse') {
        el.center = posPair(st, pos[0], 'o centro', [0, 0]);
        const r = pos[1] ? nums(pos[1].text) : [];
        if ((r.length === 1 || r.length === 2) && !r.some(isNaN)) el.radius = r.length === 1 ? [r[0], r[0]] : r;
        else { if (!(pos[1] && pos[1].inherited)) err(st.line, 'use: ellipse nome cx,cy rx,ry (ou um raio só)', pos[1] ? pos[1].from : st.cmdTok.from, pos[1] ? pos[1].to : st.cmdTok.to); el.radius = [10, 10]; }
        el.rot = A.has('rot') ? number(st, A.get('rot'), 0) : 0;
        if (pos[0] && !o.noHandles) rec.handles.push({ kind: 'center', x: el.center[0], y: el.center[1], from: pos[0].from, to: pos[0].to, fixed: pos[0].text.includes('{') });
        // alças de tamanho: um raio só = uma alça (continua círculo); rx,ry = uma alça em cada eixo
        if (pos[1] && !pos[1].inherited && !o.noHandles && (r.length === 1 || r.length === 2) && !r.some(isNaN)) {
          const c = el.center, [rx, ry] = el.radius, base = { kind: 'size', shape: 'ellipse', cx: c[0], cy: c[1], rx, ry, rot: el.rot, one: r.length === 1, from: pos[1].from, to: pos[1].to, fixed: pos[1].text.includes('{') };
          if (r.length === 1) { const p = turn(c, el.rot, c[0] + rx, c[1]); rec.handles.push(Object.assign({}, base, { axis: 'r', x: p[0], y: p[1], label: `raio ${rx}` })); } else {
            const px = turn(c, el.rot, c[0] + rx, c[1]), py = turn(c, el.rot, c[0], c[1] + ry);
            rec.handles.push(Object.assign({}, base, { axis: 'x', x: px[0], y: px[1], label: `raio da largura ${rx} (de ${rx},${ry})` }));
            rec.handles.push(Object.assign({}, base, { axis: 'y', x: py[0], y: py[1], label: `raio da altura ${ry} (de ${rx},${ry})` }));
            // girar um círculo não muda nada: só a elipse tem alça de giro
            rec.handles.push(spinHandle(st, c, el.rot, ry));
          }
        }
      } else if (st.cmd === 'rect') {
        el.xy = posPair(st, pos[0], 'o canto', [0, 0]);
        el.size = posPair(st, pos[1], 'o tamanho (largura,altura)', [10, 10]);
        el.r = A.has('r') ? number(st, A.get('r'), 0, 0) : 0;
        if (A.has('corner')) {
          const a = A.get('corner');
          if (['round', 'notch', 'chamfer'].includes(a.text)) { if (a.text !== 'round') el.corner = a.text; } else bad(st, a, 'corner= aceita round (redondo), notch (mordido para dentro) ou chamfer (cortado reto)');
          if (!el.r) bad(st, a, 'corner= muda o canto do r=: sem r=, o canto é reto', 'warn');
        }
        el.rot = A.has('rot') ? number(st, A.get('rot'), 0) : 0;
        if (pos[0] && !o.noHandles) rec.handles.push({ kind: 'corner', x: el.xy[0], y: el.xy[1], from: pos[0].from, to: pos[0].to, fixed: pos[0].text.includes('{') });
        // alça do tamanho no canto de baixo à direita e alça do r= (canto arredondado) na borda de cima
        if (pos[1] && !pos[1].inherited && !o.noHandles) {
          const [x, y] = el.xy, [w, h] = el.size, c = [x + w / 2, y + h / 2], p = turn(c, el.rot, x + w, y + h), ra = A.get('r');
          const base = { shape: 'rect', x0: x, y0: y, w, h, r: el.r, rot: el.rot };
          rec.handles.push(Object.assign({ kind: 'size', x: p[0], y: p[1], from: pos[1].from, to: pos[1].to, fixed: pos[1].text.includes('{'), label: `largura ${w}, altura ${h}` }, base));
          const q = turn(c, el.rot, x + Math.min(el.r, Math.abs(w) / 2, Math.abs(h) / 2), y);
          rec.handles.push(Object.assign({ kind: 'round', x: q[0], y: q[1], from: ra ? ra.vfrom : -1, to: ra ? ra.to : -1, insert: !ra, at: stmtEnd(st), fixed: !!ra && (ra.inherited || !plainNum(ra.text)), label: `canto arredondado r=${el.r}` }, base));
          rec.handles.push(spinHandle(st, c, el.rot, Math.abs(h) / 2));
        }
      } else if (st.cmd === 'text') {
        el.at = posPair(st, pos[0], 'a posição', [0, 0]);
        const s = pos[1];
        if (!s || s.text[0] !== '"') { if (!(s && s.inherited)) err(st.line, 'use: text nome x,y "texto"', s ? s.from : st.cmdTok.from, s ? s.to : st.cmdTok.to); el.str = ''; } else el.str = unq(s.text);
        el.size = A.has('size') ? number(st, A.get('size'), 24, 1, 2000) : 24;
        el.font = A.has('font') ? unq(A.get('font').text) : 'sans-serif';
        el.align = A.has('align') ? A.get('align').text : 'left';
        if (!['left', 'center', 'right'].includes(el.align)) { bad(st, A.get('align'), 'align= aceita left, center ou right', 'warn'); el.align = 'left'; }
        el.rot = A.has('rot') ? number(st, A.get('rot'), 0) : 0;
        el.fill = A.has('c') ? color(st, A.get('c'), ctx) : defInk;
        el.ink = A.has('ink') ? width(st, A.get('ink'), ctx) : 0;
        el.inkc = A.has('inkc') ? color(st, A.get('inkc'), ctx) : defInk;
        if (A.has('c')) patOnLine(st, A.get('c'), el.fill, 'o texto');
        if (A.has('inkc')) patOnLine(st, A.get('inkc'), el.inkc, 'o contorno');
        el.bold = flags.has('bold');
        el.italic = flags.has('italic');
        if (A.has('cloth')) bad(st, A.get('cloth'), 'cloth= não vale no text: as letras não balançam (use bone=)', 'warn');
        el.cloth = null;
        if (pos[0] && !o.noHandles) {
          rec.handles.push({ kind: 'center', x: el.at[0], y: el.at[1], from: pos[0].from, to: pos[0].to, fixed: pos[0].text.includes('{') });
          // o tamanho da letra (size=): um quadradinho no canto de cima das letras. A largura do texto só se sabe
          // medindo no navegador: o editor põe a alça no canto; aqui ela fica na posição (ax, ay)
          const sa = A.get('size');
          rec.handles.push({ kind: 'fsize', x: el.at[0], y: el.at[1], ax: el.at[0], ay: el.at[1], rot: el.rot, size: el.size, align: el.align, from: sa ? sa.vfrom : -1, to: sa ? sa.to : -1, insert: !sa, at: stmtEnd(st), fixed: !!sa && (sa.inherited || !plainNum(sa.text)), label: `tamanho da letra size=${el.size}` });
          // o texto gira em volta da posição (o começo da linha de base); a alça fica acima das letras
          rec.handles.push(spinHandle(st, el.at, el.rot, el.size * 0.8));
        }
      } else if (st.cmd === 'stroke') {
        el.color = A.has('c') ? color(st, A.get('c'), ctx) : defInk;
        if (A.has('c')) patOnLine(st, A.get('c'), el.color, 'o traço');
        el.w = (A.has('w') ? twoWidths(st, A.get('w'), ctx, el, ws) : 4) * ws;
        el.taper = A.has('taper') ? pair(st, A.get('taper'), [0, 0]) : [0, 0];
        if (el.taper.some((v) => v < 0 || v > 1)) bad(st, A.get('taper'), 'os dois números do taper= devem ficar entre 0 e 1', 'warn');
        el.taper = el.taper.map((v) => Math.min(1, Math.max(0, v)));
        el.cap = A.has('cap') ? A.get('cap').text : 'round';
        if (!['round', 'butt', 'square'].includes(el.cap)) { bad(st, A.get('cap'), 'cap= aceita round, butt ou square', 'warn'); el.cap = 'round'; } else if (A.has('cap') && (el.taper[0] > 0 || el.taper[1] > 0)) bad(st, A.get('cap'), 'cap= não vale junto com taper=: o traço afinado sai sempre com as pontas redondas', 'warn');
        el.smooth = A.has('smooth') ? number(st, A.get('smooth'), 1, 0, 2) : 1;
        if (A.has('limb') || A.has('hip') || A.has('foot') || A.has('target')) {
          el.limb = A.has('limb') ? list(st, A.get('limb'), 1, 2, [el.w / ws, el.w / ws]) : [el.w / ws, el.w / ws];
          if (el.limb.length === 1) el.limb = [el.limb[0], el.limb[0]];
          el.limb = el.limb.map((v) => v * ws);
          if (A.has('hip')) {
            const a = A.get('hip');
            el.hip = pair(st, a, [0, 0]);
            if (!o.noHandles) rec.handles.push({ kind: 'hip', x: el.hip[0], y: el.hip[1], from: a.vfrom, to: a.to, fixed: a.text.includes('{') });
          } else { err(st.line, 'membro precisa de hip=x,y (onde ele nasce)', st.cmdTok.from, st.cmdTok.to); el.hip = [0, 0]; }
          if (A.has('on')) { const a = A.get('on'); if (m.bones.has(a.text)) el.on = a.text; else bad(st, a, `osso "${a.text}" não existe`); }
          el.bend = A.has('bend') ? number(st, A.get('bend'), 1, -3, 3) : 1;
          el.footSpec = A.has('foot') ? A.get('foot') : null;
          if (A.has('target')) { const a = A.get('target'); if (m.bones.has(a.text)) el.target = a.text; else bad(st, a, `osso "${a.text}" não existe`); }
          if (!el.footSpec && !el.target && !A.has('target')) err(st.line, 'membro precisa de foot=chão,x, foot=x,y ou target=osso', st.cmdTok.from, st.cmdTok.to);
          // com os dois, vale o target=; o bone= do membro não faz nada (ele nasce no hip=, levado pelo on=)
          if (el.footSpec && A.has('target')) bad(st, el.footSpec, 'foot= não vale junto com target=: a ponta vai até o osso do target= (use um dos dois)', 'warn');
          if (A.has('bone')) bad(st, A.get('bone'), 'bone= não vale no membro: para a raiz andar com um osso, use on=osso', 'warn');
        } else if (st.pts.length < 2) err(st.line, 'stroke precisa de pelo menos 2 pontos depois do ":"', st.cmdTok.from, st.cmdTok.to);
      } else if (st.cmd === 'emitter') {
        el.at = posPair(st, pos[0], 'a origem', [0, 0]);
        const N = (k, def, min, max) => (A.has(k) ? number(st, A.get(k), def, min, max) : def);
        el.rate = N('rate', 20, 0, 2000);
        el.burst = Math.round(N('burst', 0, 0, 5000));
        el.life = N('life', 1, 0.02, 60);
        el.speed = N('speed', 80, 0, 100000);
        el.angle = N('angle', -90);
        el.spread = N('spread', 40, 0, 360);
        el.gravity = N('gravity', 0);
        el.wind = N('wind', 0);
        el.drag = N('drag', 0, 0, 100);
        el.seed = N('seed', 1);
        el.fadein = N('fadein', 0, 0, 1); // a parte da vida em que a partícula aparece aos poucos
        const sz = A.has('size') ? list(st, A.get('size'), 1, 2, [4]) : [4];
        el.size = [sz[0] * ws, (sz.length > 1 ? sz[1] : sz[0]) * ws];
        const ar = A.has('area') ? list(st, A.get('area'), 1, 2, [0]) : [0];
        el.area = [ar[0], ar.length > 1 ? ar[1] : ar[0]];
        el.pshape = A.has('shape') ? A.get('shape').text : 'dot';
        if (!PARTICLE_SHAPES.includes(el.pshape)) { bad(st, A.get('shape'), `shape= aceita ${PARTICLE_SHAPES.join(', ')}`, 'warn'); el.pshape = 'dot'; }
        el.colors = [defInk, defInk];
        if (A.has('c')) {
          const a = A.get('c'), p = splitTop(a.text, ',');
          const c0 = plainColor(st, a, p[0], ctx) || defInk;
          // de duas a oito cores, repartidas por igual ao longo da vida
          el.colors = [c0];
          for (const q of p.slice(1, 8)) el.colors.push((q && plainColor(st, a, q, ctx)) || el.colors[el.colors.length - 1]);
          if (el.colors.length < 2) el.colors.push(c0);
          if (p.length > 8) bad(st, a, 'o c= do emitter leva no máximo 8 cores: as outras ficam de fora', 'warn');
        }
        if (el.rate <= 0 && el.burst <= 0) err(st.line, 'o emissor precisa de rate= ou burst=', st.cmdTok.from, st.cmdTok.to, 'warn');
        if (pos[0] && !o.noHandles) rec.handles.push({ kind: 'center', x: el.at[0], y: el.at[1], from: pos[0].from, to: pos[0].to, fixed: pos[0].text.includes('{') });
      } else if (st.cmd === 'line') {
        el.color = A.has('c') ? color(st, A.get('c'), ctx) : defInk;
        if (A.has('c')) patOnLine(st, A.get('c'), el.color, 'a linha');
        el.w = (A.has('w') ? twoWidths(st, A.get('w'), ctx, el, ws) : 1) * ws;
        el.dash = A.has('dash') ? list(st, A.get('dash'), 1, 8, null) : null;
        // o canvas recusa um tracejado com número negativo ou que soma 0 (a exportação parava): um negativo avisa e
        // a linha sai cheia; só zeros (dash=0) desliga o tracejado, sem aviso. Depois da escala: um use com
        // scale=0 também deixa a linha sem tracejado
        if (el.dash && el.dash.some((v) => v < 0)) { bad(st, A.get('dash'), 'dash= não aceita número negativo; a linha sai cheia', 'warn'); el.dash = null; }
        if (el.dash) el.dash = el.dash.map((v) => v * ws);
        if (el.dash && !el.dash.some((v) => v > 0)) el.dash = null;
        if (st.pts.length < 2) err(st.line, 'line precisa de pelo menos 2 pontos depois do ":"', st.cmdTok.from, st.cmdTok.to);
        // a line liga os pontos com retas: o ! (canto) e o ~ (alça) não mudam nada
        const odd = st.pts.find((p) => p.corner || p.tan);
        if (odd) err(st.line, `na line, os pontos são ligados por retas: o ${odd.tan ? '~' : '!'} não muda nada (para curvas, use stroke)`, odd.from, odd.tokTo || odd.to, 'warn');
      }
      // As alças dos pontos só são montadas quando alguém lê rec.handles: o editor só mostra as da linha do
      // cursor, e um arquivo grande tem milhares de formas (as bolinhas de ponto novo ainda calculam a curva).
      if (!o.noHandles && st.pts.length) {
        pointHandles(rec, st, el);
      }
      // o que sobra depois das posições (elipse e retângulo: 2, texto: posição e "texto", emissor: 1)
      const loose = pos.slice({ ellipse: 2, rect: 2, text: 2, emitter: 1 }[st.cmd] || 0).filter((t) => !t.inherited);
      if (loose.length) err(st.line, looseMsg(loose[0]), loose[0].from, loose[0].to, 'warn');
      return el;
    }
    // as alças dos pontos de uma linha (shape, stroke, line e stamp); el: { closed, smooth, limb }
    function pointHandles(rec, st, el) {
      const pts = st.pts, { closed, smooth, limb } = el, isLine = st.cmd === 'line';
      lazyHandles(rec, (out) => {
        pts.forEach((p, i) => {
          // com @osso: arrastar reescreve só o x,y (to/end param antes do @); apagar leva a palavra inteira (tokEnd)
          const h = { kind: 'pt', idx: i, x: p.x, y: p.y, corner: p.corner, tan: p.tan, tin: p.tin || null, from: p.from, to: p.tan ? p.tanFrom - 1 : p.to, end: p.to, tokEnd: p.tokTo || p.to, fixed: p.fixed };
          if (p.pin) Object.assign(h, { pin: p.pin, pinW: p.pinW, label: `ponto ${i + 1} (${p.x}, ${p.y}) preso ao osso ${p.pin}${p.pinW !== 1 ? ` com peso ${p.pinW}` : ''}` });
          out.push(h);
          // as alças de curva: a de saída (out, em x+b) e a de chegada (in, em x-a). Na alça inteira (~d, sym) as
          // duas reescrevem o mesmo ~d; na quebrada (~a~b), cada uma o seu pedaço. Nas pontas de um traço aberto,
          // só o lado que tem curva.
          const inOk = closed || i > 0, outOk = closed || i < pts.length - 1;
          if (p.tan && !isLine) {
            const tin = p.tin || p.tan, base = { kind: 'tan', idx: i, px: p.x, py: p.y, fixed: p.fixed, sym: !p.tin };
            if (inOk) out.push(Object.assign({ side: 'in', x: p.x - tin[0], y: p.y - tin[1], from: p.tanFrom, to: p.tin ? p.tan2From - 1 : p.to }, base));
            if (outOk) out.push(Object.assign({ side: 'out', x: p.x + p.tan[0], y: p.y + p.tan[1], from: p.tin ? p.tan2From : p.tanFrom, to: p.to }, base));
          }
        });
        // as alças automáticas (de um ponto liso sem ~): clarinhas, só no ponto escolhido (o editor filtra).
        // Arrastar uma escreve as duas no código, do jeito que a curva já está, e daí em diante ela é uma alça.
        if (pts.length >= 2 && !isLine && !limb && smooth > 0) {
          const n = pts.length, segs = W.geom.smoothSegs(pts, closed, smooth);
          pts.forEach((p, i) => {
            if (p.tan || p.corner || p.fixed) return;
            const sIn = closed || i > 0 ? segs[(i - 1 + n) % n] : null, sOut = closed || i < n - 1 ? segs[i] : null;
            const a = sIn ? [p.x - sIn[4], p.y - sIn[5]] : null, b = sOut ? [sOut[2] - p.x, sOut[3] - p.y] : null;
            const base = { kind: 'tan', auto: true, idx: i, px: p.x, py: p.y, from: -1, to: -1, at: p.to, fixed: false, ain: a, aout: b };
            if (a) out.push(Object.assign({ side: 'in', x: p.x - a[0], y: p.y - a[1] }, base));
            if (b) out.push(Object.assign({ side: 'out', x: p.x + b[0], y: p.y + b[1] }, base));
          });
        }
        // mover a forma inteira: uma alça no meio dos pontos (nunca é a "do cursor": from/to -1)
        if (pts.length >= 2) {
          const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
          const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], fixed = pts.some((p) => p.fixed);
          out.push({ kind: 'move', x: c[0], y: c[1], from: -1, to: -1, fixed });
          // girar a forma inteira em volta do meio dos pontos (sem rot=: os pontos e as alças de curva giram)
          out.push(spinHandle(st, c, 0, (Math.max(...ys) - Math.min(...ys)) / 2, { pts: true, from: -1, to: -1, insert: false, fixed, label: null }));
          // ponto novo: uma bolinha no meio de cada lado (em cima da curva); arrastá-la escreve um ponto ali,
          // logo depois do ponto idx (at = onde o texto dele termina). Entre dois cantos vivos, o novo também é canto.
          if (!limb) {
            const n = pts.length, segs = isLine ? null : W.geom.smoothSegs(pts, closed, smooth);
            for (let i = 0; i < (closed ? n : n - 1); i++) {
              const p = pts[i], q = pts[(i + 1) % n], s = segs && segs[i];
              const x = s ? (s[0] + 3 * s[2] + 3 * s[4] + s[6]) / 8 : (p.x + q.x) / 2, y = s ? (s[1] + 3 * s[3] + 3 * s[5] + s[7]) / 8 : (p.y + q.y) / 2;
              out.push({ kind: 'mid', idx: i, x, y, from: -1, to: -1, at: p.tokTo || p.to, corner: !!(segs && smooth > 0 && p.corner && q.corner), fixed: false, label: `ponto novo entre ${i + 1} e ${((i + 1) % n) + 1}` });
            }
          }
        }
      });
    }
    // um # grudado numa cor (#cafe, #bad) não começa comentário: o resto da linha vira valor solto
    const looseMsg = (t) => (HEX.test(t.text) ? `valor solto "${t.text}": parece cor, então não virou comentário (cor é c=${t.text}; comentário é "# " com espaço depois)` : `valor solto "${t.text}" (atributos usam nome=valor)`);

    // Parâmetro de componente (no def ou no use): número vira variável e espessura; o resto, cor.
    function applyParam(st, a, ctx, parent, def) {
      if (!IDENT.test(a.key)) { bad(st, a, `nome de parâmetro inválido "${a.key}"`); return; }
      const n = num(a.text);
      if (!isNaN(n)) { ctx.vars.set(a.key, n); ctx.over.set(a.key, n); return; }
      // um nome da palette que guarda número (line=3) vale como número: use moldura w=line. Só num parâmetro de cor
      // (o padrão no def é uma cor) ele continua errado (até a 1.82.0, era erro sempre)
      const p = pal(unq(a.text), parent);
      if (typeof p === 'number') {
        const d = def && def.st.attrs.get(a.key);
        if (!d || d === a || !isNaN(num(d.text)) || typeof pal(unq(d.text), ROOT) === 'number') { ctx.vars.set(a.key, p); ctx.over.set(a.key, p); return; }
      }
      const c = color(st, a, parent);
      if (c !== null || noColor(unq(a.text), parent)) ctx.over.set(a.key, c);
    }

    // Lê a linha de novo, com as variáveis de agora (as de cada uso do componente). Numa cópia de repeat,
    // a variável do repeat também vale, como na primeira leitura.
    function reread(li, e) {
      const ln = L[li];
      if (!ln.vars) return readStatement(ln.text, li, e);
      const outer = scope;
      scope = new Map(scope);
      for (const [k, v] of ln.vars) scope.set(k, v);
      // a volta de agora dos repeat que dependem de um parâmetro (runBody)
      if (ln.dyn) for (const d of ln.dyn) if (turns.has(d)) scope.set(d.name, turns.get(d));
      const st = readStatement(bakeExprs(ln.text, scope, ln.vars.keys()), li, e);
      scope = outer;
      if (st) st.repeated = true;
      return st;
    }

    // repeat com um parâmetro do def nos limites ou no if=: as linhas de dentro, uma vez por volta, com os valores deste
    // use. turns: a volta de agora de cada um deles
    const turns = new Map();
    let copies = 0;
    function runBody(body, level, ctx, each) {
      if (!level) copies = 0; // o limite de linhas vale para cada use
      for (let i = 0; i < body.length;) {
        const dyn = L[body[i].line].dyn, d = dyn && dyn[level];
        if (!d) { each(body[i]); i++; continue; }
        let j = i + 1;
        while (j < body.length && (L[body[j].line].dyn || [])[level] === d) j++;
        const inner = body.slice(i, j), vars = new Map([...ctx.vars, ...(L[body[i].line].vars || [])]);
        i = j;
        for (const o of dyn.slice(0, level)) vars.set(o.name, turns.get(o));
        const val = (s, tok) => {
          try { return evalExpr(s, vars); } catch (e) { err(d.at, `repeat: ${e.message}${/desconhecida/.test(e.message) ? ' (o parâmetro do def precisa ter um número: def nome n=8)' : ''}`, tok.from, tok.to); return NaN; }
        };
        const a = Math.round(val(d.a, d.range)), b = Math.round(val(d.b, d.range));
        if (isNaN(a) || isNaN(b)) continue;
        if (Math.abs(b - a) >= 1000) { err(d.at, `repeat de no máximo 1000 vezes (neste use, ${a}..${b})`, d.range.from, d.range.to); continue; }
        const was = turns.get(d);
        for (let v = a, step = b >= a ? 1 : -1; step > 0 ? v <= b : v >= b; v += step) {
          vars.set(d.name, v);
          if (d.cond) { const k = val(d.cond, d.ifTok); if (isNaN(k)) break; if (!k) continue; }
          if ((copies += inner.length) > REPEAT_MAX) { err(d.at, 'repeat demais: as cópias deste use passaram de 20000 linhas', d.range.from, d.range.to); break; }
          turns.set(d, v);
          runBody(inner, level + 1, ctx, each);
        }
        if (was === undefined) turns.delete(d); else turns.set(d, was);
      }
    }
    function instantiate(def, layer, ctx, depth, dry) {
      const saved = scope;
      runBody(def.body, 0, ctx, (bst) => {
        scope = ctx.vars;
        const st = reread(bst.line, err);
        if (!st) return;
        st.inDef = def;
        if (st.cmd === 'use') buildUse(st, layer, ctx, depth + 1, dry);
        else if (st.cmd === 'stamp') buildStamp(st, layer, ctx, depth + 1, dry);
        else if (st.attrs.has('mirror')) buildMirror(st, layer, ctx, dry);
        else {
          checkAttrs(st);
          const el = buildElement(st, layer, ctx);
          if (!dry) addElement(el);
        }
      });
      scope = saved;
    }

    // stamp def gap=24 [alt] [closed] [vary=] [turn=] [taper=] [seed=] : pontos — cópias do def a distâncias iguais ao
    // longo do traço, viradas na direção dele. Cada cópia é montada como um use; o sorteio é fixo (seed=).
    const STAMP_MAX = 4000;
    function buildStamp(st, layer, parent, depth, dry) {
      const A = st.attrs, flags = new Set(st.pos.slice(1).map((t) => t.text)), closed = flags.has('closed'), saved = scope;
      if (!st.pos[0]) { err(st.line, 'use: stamp componente gap=20 : x,y x,y …', st.cmdTok.from, st.cmdTok.to); return; }
      for (const f of st.pos.slice(1)) if (!FLAGS.stamp.includes(f.text)) err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      if (st.pts.length < (closed ? 3 : 2)) { err(st.line, `stamp precisa de pelo menos ${closed ? 3 : 2} pontos depois do ":" (o traço que as cópias seguem)`, st.cmdTok.from, st.cmdTok.to); return; }
      const odd = st.pts.find((p) => p.pin || p.depth !== undefined);
      if (odd) err(st.line, 'num stamp, os pontos não aceitam @osso nem ^: prenda as cópias todas com bone=', odd.from, odd.tokTo || odd.to, 'warn');
      scope = parent.vars;
      const n0 = (k, d, lo, hi) => (A.has(k) ? number(st, A.get(k), d, lo, hi) : d);
      const gap = n0('gap', 20, 0.5, 100000), vary = n0('vary', 0, 0, 1), swing = n0('turn', 0, 0, 180), taper = n0('taper', 0, 0, 1), seed = Math.round(n0('seed', 0)), smooth = n0('smooth', 1, 0, 3), rot = n0('rot', 0);
      const sc = A.has('scale') ? list(st, A.get('scale'), 1, 2, [1]) : [1];
      scope = saved;
      const flat = W.geom.flatten(W.geom.smoothSegs(st.pts, closed, smooth), 0.2), D = [0];
      for (let i = 2; i < flat.length; i += 2) D.push(D[D.length - 1] + Math.hypot(flat[i] - flat[i - 2], flat[i + 1] - flat[i - 1]));
      const len = D[D.length - 1];
      let n = Math.max(1, Math.round(len / gap));
      if (n > STAMP_MAX) { err(st.line, `stamp com cópias demais (${n}): vale até ${STAMP_MAX}. Aumente o gap=`, st.cmdTok.from, st.cmdTok.to, 'warn'); n = STAMP_MAX; }
      const H = (i, s) => { let k = Math.imul(i + 1, 374761393) ^ Math.imul(s + 7, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
      const many = closed ? n : n + 1, def = defs.get(st.pos[0].text), uses = def && def.uses;
      let k = 0;
      for (let i = 0; i < many; i++) {
        const d = (len * i) / n;
        while (k < D.length - 2 && D[k + 1] < d) k++;
        const u = (d - D[k]) / (D[k + 1] - D[k] || 1), x0 = flat[2 * k], y0 = flat[2 * k + 1], dx = flat[2 * k + 2] - x0, dy = flat[2 * k + 3] - y0;
        const s = (1 + (H(i, seed + 3) - 0.5) * 2 * vary) * (1 - taper * (i / n));
        if (s <= 0.001) continue;
        const side = flags.has('alt') && i % 2 ? -1 : 1;
        const place = { at: [x0 + dx * u, y0 + dy * u], rot: (Math.atan2(dy, dx) * 180) / Math.PI + side * rot + (H(i, seed) - 0.5) * 2 * swing, sx: sc[0] * s, sy: (sc.length > 1 ? sc[1] : sc[0]) * s * side };
        buildUse(st, layer, parent, depth, dry, place);
        if (!def) return;
      }
      if (def && !dry) def.uses = uses + 1;
      const rec = m.byLine.get(st.line);
      if (!dry && rec && rec.use && !rec.stamp) { rec.stamp = many; pointHandles(rec, st, { closed, smooth, limb: null }); }
    }

    function buildUse(st, layer, parent, depth, dry, place) {
      const saved = scope;
      scope = parent.vars;
      const defTok = st.pos[0];
      const def = defTok && defs.get(defTok.text);
      if (!def) { err(st.line, defTok ? `componente "${defTok.text}" não existe` : 'use: use componente x,y', defTok ? defTok.from : st.cmdTok.from, defTok ? defTok.to : st.cmdTok.to); scope = saved; return; }
      if (depth > 8) { err(st.line, 'componentes demais um dentro do outro (algum use em ciclo?)', st.cmdTok.from, st.cmdTok.to); scope = saved; return; }
      if (!dry) def.uses++;
      const at = place ? place.at : st.pos[1] ? posPair(st, st.pos[1], 'a posição', [0, 0]) : [0, 0];
      let board = false;
      if (!place) for (const f of st.pos.slice(2)) { if (f.text === 'billboard') board = true; else if (f.text !== 'lock') err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn'); }
      const A = st.attrs;
      let sx = 1, sy = 1, fx = 1, fy = 1;
      if (place) { sx = place.sx; sy = place.sy; } else if (A.has('scale')) { const v = list(st, A.get('scale'), 1, 2, [1]); sx = v[0]; sy = v.length > 1 ? v[1] : v[0]; }
      const rot = place ? place.rot : A.has('rot') ? number(st, A.get('rot'), 0) : 0;
      if (A.has('flip') && !place) {
        const f = A.get('flip').text;
        if (f === 'x') fx = -1;
        else if (f === 'y') fy = -1;
        else if (f === 'xy') { fx = -1; fy = -1; } else bad(st, A.get('flip'), 'flip= aceita x, y ou xy');
      }
      const local = M.mul(M.translate(at[0], at[1]), M.mul(M.rotate(rot), M.scale(sx * fx, sy * fy)));
      const ctx = {
        xf: parent.xf ? M.mul(parent.xf, local) : local,
        over: new Map(parent.over || []), vars: new Map(parent.vars),
        bone: parent.bone, cloth: parent.cloth, opacity: parent.opacity, grp: parent.grp || null, inst: dry ? -1 : ++instCount, use: parent.use !== undefined ? parent.use : st.line,
        useDef: parent.use !== undefined ? parent.useDef : defTok.text,
        zu: (parent.zu || 0) + (A.has('z') ? number(st, A.get('z'), 0) : 0), boardXf: parent.boardXf || null,
      };
      // billboard: o componente inteiro fica de frente, preso no ponto do use
      if (board) ctx.boardXf = ctx.xf;
      if (A.has('bone')) { const a = A.get('bone'); if (m.bones.has(a.text)) ctx.bone = a.text; else bad(st, a, `osso "${a.text}" não existe`); }
      if (A.has('cloth')) { const a = A.get('cloth'); if (m.cloths.has(a.text)) ctx.cloth = a.text; else bad(st, a, `tecido "${a.text}" não existe`); }
      if (A.has('opacity')) {
        const op = number(st, A.get('opacity'), 1, 0, 1);
        ctx.opacity *= op;
        // a cópia transparente vira um grupo: as formas dela são pintadas juntas e aplicadas de uma vez (scene.js)
        if (op < 1) ctx.grp = { op, up: ctx.grp };
      }
      for (const a of def.st.attrs.values()) applyParam(def.st, a, ctx, parent, def);
      scope = parent.vars;
      for (const a of A.values()) {
        if (ATTRS[st.cmd].includes(a.key)) continue;
        // além dos parâmetros do def, o use pode trocar um nome da palette, uma variável ou um parâmetro de fora
        const k = a.key, known = def.st.attrs.has(k) || m.palette.has(k) || m.gradients.has(k) || m.patterns.has(k) || (parent.vars && parent.vars.has(k)) || (parent.over && parent.over.has(k));
        const ps = [...def.st.attrs.keys()], has = () => (ps.length ? `ele tem ${ps.join(', ')}` : 'ele não tem parâmetros');
        if (!known && IDENT.test(k)) {
          bad(st, a, `parâmetro desconhecido "${k}": ${ps.length ? `o componente "${def.name}" tem ${ps.join(', ')}` : `o componente "${def.name}" não tem parâmetros`} (e o ${st.cmd} aceita ${ATTRS[st.cmd].join(', ')})`, 'warn');
        } else if (known && !def.st.attrs.has(k)) {
          // um nome de fora (cor da palette, variável do let) com um valor do outro tipo: quase sempre era um parâmetro
          const isNum = !isNaN(num(a.text)), pv = m.palette.get(k);
          if (typeof pv === 'string' && isNum) bad(st, a, `"${k}" não é parâmetro do componente "${def.name}" (${has()}): aqui ele trocaria a cor ${k} da palette, e um número não é cor`, 'warn');
          else if (pv === undefined && parent.vars && parent.vars.has(k) && !isNum) bad(st, a, `"${k}" não é parâmetro do componente "${def.name}" (${has()}): aqui ele trocaria a variável ${k} do let, e "${a.text}" não é número`, 'warn');
        }
        applyParam(st, a, ctx, parent, def);
      }
      const prev = m.byLine.get(st.line);
      if (!dry && (!(prev && prev.real) || parent.preview)) {
        const rec = info(st, { use: def.name, xf: parent.xf, real: true });
        if (st.pos[1] && !place) rec.handles.push({ kind: 'pos', x: at[0], y: at[1], from: st.pos[1].from, to: st.pos[1].to, fixed: st.pos[1].text.includes('{') });
      }
      const from = (sink || m).elements.length;
      instantiate(def, layer, ctx, depth, dry);
      // weld= no use: vale para a peça principal da cópia (a primeira forma fechada com contorno, sem clip=)
      if (A.has('weld') && !dry && !place) {
        const main = (sink || m).elements.slice(from).find((e) => e.closed && e.ink > 0 && !e.clipAt && e.type !== 'text');
        if (!main) bad(st, A.get('weld'), `weld= junta o contorno de duas peças, e o componente "${def.name}" não tem uma forma fechada com contorno (ink=)`, 'warn');
        else main.weldAt = { st, a: A.get('weld') };
      }
      scope = saved;
    }

    // mirror=fonte@eixo: copia outra forma refletida (@400 = linha vertical x=400; @y300 = horizontal).
    function buildMirror(st, layer, ctx, dry) {
      const a = st.attrs.get('mirror');
      const at = a.text.indexOf('@');
      const srcName = at >= 0 ? a.text.slice(0, at) : a.text, axis = at >= 0 ? a.text.slice(at + 1) : '';
      const pool = st.inDef ? st.inDef.body : top;
      const src = pool.find((s) => s.line !== st.line && DRAWABLE.has(s.cmd) && s.pos[0] && s.pos[0].text === srcName && !s.attrs.has('mirror'));
      if (!src) { bad(st, a, `não achei a forma "${srcName}" para espelhar${st.inDef ? ' dentro deste def' : ''}`); return; }
      if (src.cmd !== st.cmd) { bad(st, a, `um ${st.cmd} não pode espelhar um ${src.cmd}`); return; }
      let R;
      if (!axis) R = [-1, 0, 0, 1, m.canvas.w, 0];
      else {
        const horiz = /^y/i.test(axis);
        const v = num(axis.replace(/^[xy]/i, ''));
        if (isNaN(v)) { bad(st, a, 'use mirror=nome@x (linha vertical em x) ou mirror=nome@y300 (horizontal)'); return; }
        R = horiz ? [1, 0, 0, -1, 0, 2 * v] : [-1, 0, 0, 1, 2 * v, 0];
      }
      const saved = scope;
      scope = ctx.vars;
      const srcSt = reread(src.line, () => {});
      scope = saved;
      if (!srcSt) return;
      const attrs = new Map();
      for (const [k, v] of srcSt.attrs) attrs.set(k, Object.assign({}, v, { inherited: true }));
      for (const [k, v] of st.attrs) if (k !== 'mirror') attrs.set(k, v);
      const ownName = st.pos[0] && IDENT.test(st.pos[0].text) && !DRAW_FLAGS.has(st.pos[0].text) ? st.pos[0] : null;
      const srcPos = srcSt.pos.slice(srcSt.pos[0] && IDENT.test(srcSt.pos[0].text) && !DRAW_FLAGS.has(srcSt.pos[0].text) ? 1 : 0)
        .filter((t) => !DRAW_FLAGS.has(t.text)).map((t) => Object.assign({}, t, { inherited: true }));
      const ownFlags = st.pos.filter((t) => DRAW_FLAGS.has(t.text));
      if (st.pts.length) err(st.line, 'mirror= copia os pontos da outra forma; os pontos desta linha são ignorados', st.pts[0].from, st.pts[0].to, 'warn');
      const spec = { cmd: src.cmd, line: st.line, cmdTok: st.cmdTok, pos: [...(ownName ? [ownName] : []), ...srcPos, ...ownFlags], attrs, pts: srcSt.pts, raw: srcSt.raw };
      checkAttrs(st);
      const wasQuiet = quiet;
      quiet = true;
      const el = buildElement(spec, layer, Object.assign({}, ctx, { xf: ctx.xf ? M.mul(ctx.xf, R) : R }), { noHandles: true });
      quiet = wasQuiet;
      el.mirrorOf = srcName;
      if (!dry) addElement(el);
    }

    // Componentes são conferidos uma vez mesmo sem nenhum use (erros aparecem no def).
    for (const def of defs.values()) {
      const ctx = { xf: null, over: new Map(), vars: new Map(globals), bone: null, cloth: null, opacity: 1, inst: -1 };
      for (const a of def.st.attrs.values()) applyParam(def.st, a, ctx, ROOT, def);
      instantiate(def, DRY_LAYER, ctx, 0, true);
    }

    for (const st of top) {
      const A = st.attrs;
      if (st.cmd === 'layer') { if (st.layer) { cur = st.layer; if (cur.mirrorSpec) mirrorLayer(cur); } continue; }
      if (st.cmd === 'anim') {
        const name = ident(st, st.pos[0], 'da animação');
        if (!name) { curAnim = null; continue; }
        if (m.animMap.has(name)) { err(st.line, `animação "${name}" já existe`, st.pos[0].from, st.pos[0].to); curAnim = null; continue; }
        // pose é o nome reservado da pose parada (a primeira opção do player): only=pose valeria nas duas
        if (name === 'pose') err(st.line, '"pose" já é o nome da pose parada (only=pose valeria nas duas): dê outro nome à animação', st.pos[0].from, st.pos[0].to, 'warn');
        const an ={ name, line: st.line, frames: 24, fps: 12, loop: true, tracks: new Map(), ptracks: new Map(), events: [] };
        if (A.has('mix')) an.mixSpec = { a: A.get('mix'), st };
        // blend=a,b: a mistura de duas poses, quadro a quadro (o quadro 0 é a, o último é b); feita depois das key
        if (A.has('blend')) {
          if (an.mixSpec || A.has('from') || A.has('to')) bad(st, A.get('blend'), 'blend= não anda junto com mix=, from= e to= (escolha um jeito de misturar)');
          else { an.blendSpec = { a: A.get('blend'), st }; if (!A.has('frames')) an.frames = 9; if (!st.pos.slice(1).some((f) => f.text === 'loop')) an.loop = false; }
        }
        if (A.has('from') || A.has('to')) {
          if (an.mixSpec) { bad(st, A.get('mix'), 'mix= não anda junto com from= e to= (a transição já é uma mistura)'); an.mixSpec = null; }
          an.transSpec = { st };
        } else {
          if (A.has('every')) bad(st, A.get('every'), 'every= só vale numa transição (anim nome from=… to=…)', 'warn');
          const tt = st.pos.slice(1).find((f) => f.text === 'turn');
          if (tt) err(st.line, 'turn só vale numa transição: anim nome from=… to=… turn', tt.from, tt.to, 'warn');
          for (const k of ['pairs', 'born']) if (A.has(k)) bad(st, A.get(k), `${k}= só vale numa virada: anim nome from=… to=… turn`, 'warn');
        }
        if (A.has('feet')) an.feetSpec = { a: A.get('feet'), st };
        // ground: o pé mais baixo encosta no chão em cada quadro; ground=floor: só não afunda (o pulo continua no ar)
        if (A.has('ground')) { const a = A.get('ground'); if (a.text === 'floor') an.ground = 'floor'; else bad(st, a, 'ground= aceita floor (o corpo só sobe quando o pé afundaria; o pulo continua no ar); ground sozinho faz o pé sempre encostar no chão'); }
        if (A.has('frames')) an.frames = Math.round(number(st, A.get('frames'), 24, 1, 600));
        if (A.has('fps')) an.fps = number(st, A.get('fps'), 12, 1, 60);
        // wind=força[,rajada]: o vento desta animação, para as molas (spring=) e os tecidos (cloth). A força empurra
        // para a direita (negativo: para a esquerda), em pixels por segundo ao quadrado; a rajada sobe e desce em
        // volta dela, sem sorteio, e fecha o loop
        if (A.has('wind')) {
          const v = list(st, A.get('wind'), 1, 2, null);
          if (v) an.wind = [v[0], Math.abs(v[1] || 0)];
          if (v && ![...m.bones.values()].some((b) => b.spring) && !m.cloths.size) bad(st, A.get('wind'), 'wind= só mexe nas molas (bone … spring=) e nos tecidos (cloth): este desenho não tem nenhum', 'warn');
        }
        for (const f of st.pos.slice(1)) {
          if (f.text === 'once') an.loop = false;
          else if (f.text === 'loop') an.loop = true;
          else if (f.text === 'turn') {}
          else if (f.text === 'ground') { if (!an.ground) an.ground = 'always'; }
          else err(st.line, `opção desconhecida "${f.text}" (use once, loop, turn ou ground)`, f.from, f.to, 'warn');
        }
        m.anims.push(an);
        m.animMap.set(name, an);
        curAnim = an;
        info(st, { anim: an });
        continue;
      }
      // expr nome …: uma expressão do personagem (os valores de uma key, com nome), para o filme usar
      if (st.cmd === 'expr') {
        const name = ident(st, st.pos[0], 'da expressão');
        if (!name) continue;
        // expr nome view=down …: a parte de uma vista, que só a key expr= usa, numa animação das vistas
        // (docs/planos/pose-com-nome.md). Uma linha sem view= e uma por vista podem ter o mesmo nome
        const va = A.get('view');
        if (va) {
          if (!W.views || !(va.text in W.views.ANG)) { bad(st, va, `view=${va.text}: use uma vista (${W.views ? Object.keys(W.views.ANG).join(', ') : 'down, right, up, left'})`); continue; }
          let ex = m.exprs.get(name);
          if (!ex) { ex = { name, line: st.line, frames: 1, fps: 1, loop: false, tracks: new Map(), ptracks: new Map(), events: [], expr: true, parts: [], based: false }; m.exprs.set(name, ex); }
          if (ex.parts.some((p) => p.view === va.text)) { err(st.line, `a expressão "${name}" já tem a parte view=${va.text}`, va.from, va.to); continue; }
          const attrs = [];
          for (const a of A.values()) {
            if (a === va) continue;
            if (a.key.includes('.')) { bad(st, a, `na parte view=${va.text}, só a pose dos ossos (osso=dx,dy,rot,sx,sy): ${a.key} vai na linha do expr sem view=`, 'warn'); continue; }
            if (!m.bones.has(a.key)) { bad(st, a, `osso "${a.key}" não existe`); continue; }
            attrs.push(a);
          }
          ex.parts.push({ view: va.text, st, attrs });
          info(st, { expr: ex });
          continue;
        }
        if (m.exprs.has(name) && m.exprs.get(name).based !== false) { err(st.line, `expressão "${name}" já existe`, st.pos[0].from, st.pos[0].to); continue; }
        const ex = m.exprs.get(name) || { name, line: st.line, frames: 1, fps: 1, loop: false, tracks: new Map(), ptracks: new Map(), events: [], expr: true, parts: [] };
        ex.based = true;
        ex.line = st.line;
        ex.parts.unshift({ view: null, st, attrs: [...A.values()] });
        m.exprs.set(name, ex);
        info(st, { expr: ex });
        for (const f of st.pos.slice(1)) err(st.line, `valor solto "${f.text}" (use osso=dx,dy,rot ou forma.propriedade=valor)`, f.from, f.to, 'warn');
        if (!A.size) err(st.line, 'use: expr nome osso=dx,dy,rot forma.propriedade=valor …', st.cmdTok.from, st.cmdTok.to);
        for (const a of A.values()) {
          if (a.key.includes('.')) { pendingProps.push({ anim: ex, frame: 0, ease: 'smooth', a, st }); continue; }
          if (!m.bones.has(a.key)) { bad(st, a, `osso "${a.key}" não existe (para formas use nome.propriedade=valor)`); continue; }
          const v = list(st, a, 1, 5, null);
          if (!v) continue;
          const full = [0, 0, 0, 1, 1];
          v.forEach((x, i) => { full[i] = x; });
          if (v.length === 4) full[4] = v[3];
          ex.tracks.set(a.key, [{ frame: 0, v: full, ease: 'smooth' }]);
        }
        continue;
      }
      if (st.cmd === 'key' || st.cmd === 'event') {
        if (!curAnim) { err(st.line, `${st.cmd} precisa vir depois de um anim`, st.cmdTok.from, st.cmdTok.to); continue; }
        const ft = st.pos[0];
        let frame = ft ? num(ft.text) : NaN;
        if (isNaN(frame) || frame < 0) { err(st.line, st.cmd === 'key' ? 'use: key quadro osso=dx,dy,rot,sx,sy  forma.propriedade=valor' : 'use: event quadro nome', ft ? ft.from : st.cmdTok.from, ft ? ft.to : st.cmdTok.to); continue; }
        frame = Math.round(frame);
        if (frame > curAnim.frames) { err(st.line, `quadro ${frame} passa do fim (frames=${curAnim.frames})`, ft.from, ft.to, 'warn'); frame = curAnim.frames; }
        if (st.cmd === 'event') {
          const names = st.pos.slice(1).map((t) => unq(t.text));
          if (!names.length) err(st.line, 'falta o nome do evento (ex.: event 6 passo)', st.cmdTok.from, st.cmdTok.to);
          for (const n of names) curAnim.events.push({ frame: frame % curAnim.frames, name: n, line: st.line });
          info(st, { anim: curAnim, frame });
          continue;
        }
        let ease = 'smooth';
        if (A.has('ease')) {
          const a = A.get('ease');
          ease = easeOf(st, a, ease);
        }
        // key … view=down (docs/planos/acertar-uma-pose.md, item 5): uma pose em 2D só nessa vista, numa animação
        // das vistas. Os ossos dela seguem estas keys naquela vista; os outros, o 3D (js/views.js)
        let into = curAnim.tracks, vw = null;
        if (A.has('view')) {
          const a = A.get('view');
          if (!W.views || !(a.text in W.views.ANG)) { bad(st, a, `view=${a.text}: use uma vista (${W.views ? Object.keys(W.views.ANG).join(', ') : 'down, right, up, left'})`); info(st, { anim: curAnim, frame }); continue; }
          vw = a.text;
          if (!curAnim.viewKeys) curAnim.viewKeys = new Map();
          if (!curAnim.viewKeys.has(vw)) curAnim.viewKeys.set(vw, { tracks: new Map(), line: st.line, st, a });
          into = curAnim.viewKeys.get(vw).tracks;
        }
        // os valores de uma linha (desta key, ou de um expr) neste quadro: into, as tracks da animação ou as de uma vista
        const putAttrs = (lst, attrs, view, tracks) => {
          for (const a of attrs) {
            if (view && a.key.includes('.')) { bad(lst, a, `numa key view=${view}, só a pose dos ossos (osso=dx,dy,rot,sx,sy): ${a.key} vai numa key sem view=`, 'warn'); continue; }
            if (a.key.includes('.')) { pendingProps.push({ anim: curAnim, frame, ease, a, st: lst }); continue; }
            if (!m.bones.has(a.key)) { bad(lst, a, `osso "${a.key}" não existe (para formas use nome.propriedade=valor)`); continue; }
            const v = list(lst, a, 1, 5, null);
            if (!v) continue;
            const full = [0, 0, 0, 1, 1];
            v.forEach((x, i) => { full[i] = x; });
            if (v.length === 4) full[4] = v[3];
            upsertKey(tracks, a.key, { frame, v: full, ease });
          }
        };
        const viewTracks = (view, at) => {
          if (!curAnim.viewKeys) curAnim.viewKeys = new Map();
          if (!curAnim.viewKeys.has(view)) curAnim.viewKeys.set(view, { tracks: new Map(), line: at.line, st: at.st, a: at.a });
          return curAnim.viewKeys.get(view).tracks;
        };
        // expr=nome (docs/planos/pose-com-nome.md): as linhas da expressão entram aqui, como se estivessem escritas
        // nesta key (a parte view= de cada vista, como uma key … view=); o resto da linha vale por cima. Com um osso
        // chamado expr, expr= é o osso, como antes
        let useExpr = null;
        if (A.has('expr') && m.bones.has('expr')) bad(st, A.get('expr'), 'expr= aqui é o osso "expr" (ele vale, como antes); para usar uma expressão numa key, dê outro nome ao osso', 'warn');
        else if (A.has('expr')) {
          useExpr = A.get('expr');
          const ex = m.exprs.get(useExpr.text);
          if (vw) bad(st, useExpr, `uma key view=${vw} não usa expr=: a parte de cada vista vai no próprio expr (expr ${useExpr.text} view=${vw} …)`, 'warn');
          else if (!ex) bad(st, useExpr, `expressão "${useExpr.text}" não existe${m.exprs.size ? ` (tem: ${[...m.exprs.keys()].join(', ')})` : ''}; escreva a linha expr antes da anim`);
          else for (const p of ex.parts) {
            if (p.view) putAttrs(p.st, p.attrs, p.view, viewTracks(p.view, { line: st.line, st, a: useExpr }));
            else putAttrs(p.st, p.attrs, null, curAnim.tracks);
          }
        }
        putAttrs(st, [...A.values()].filter((a) => a.key !== 'ease' && !(vw && a.key === 'view') && a !== useExpr), vw, into);
        info(st, { anim: curAnim, frame });
        continue;
      }
      if (st.cmd === 'use') { buildUse(st, cur || baseLayer(), ROOT, 0, false); continue; }
      if (st.cmd === 'stamp') { buildStamp(st, cur || baseLayer(), ROOT, 0, false); continue; }
      if (!DRAWABLE.has(st.cmd)) continue;
      const layer = cur || baseLayer();
      if (A.has('mirror')) buildMirror(st, layer, ROOT, false);
      else addElement(buildElement(st, layer, ROOT));
    }

    function upsertKey(map, name, k) {
      if (!map.has(name)) map.set(name, []);
      const tr = map.get(name);
      const same = tr.findIndex((x) => x.frame === k.frame);
      if (same >= 0) tr[same] = k; else tr.push(k);
    }

    // forma com esse nome, de preferência da mesma instância de componente (named: os nomes da prévia de um def)
    function findNamed(name, inst, named) {
      const list = (named || m.named).get(name);
      if (!list) return null;
      return list.find((e) => e.inst === inst) || list[0];
    }

    // ---- passo 3: referências que dependem de tudo já lido ----
    for (const Ly of m.layers) {
      const st = top.find((s) => s.layer === Ly);
      for (const k of ['clip', 'cut']) {
        if (Ly[k] && !m.named.has(Ly[k]) && !m.layerMap.has(Ly[k])) {
          if (st) bad(st, st.attrs.get(k), `${k}: "${Ly[k]}" não é forma nem camada`);
          Ly[k] = null;
        } else if (Ly[k] && !m.layerMap.has(Ly[k]) && st && !m.named.get(Ly[k]).some((e) => e.closed)) {
          // um traço ou uma linha não tem lado de dentro: o recorte some com tudo
          bad(st, st.attrs.get(k), `${k}: "${Ly[k]}" é um traço aberto; o molde precisa ser uma forma fechada (shape, ellipse ou rect) ou uma camada`, 'warn');
        }
      }
      if (Ly.only && st) {
        for (const n of Ly.only) {
          if (knownAnim(n) || top.some((s) => s.cmd === 'shot' && s.pos[0] && s.pos[0].text === n)) continue;
          bad(st, st.attrs.get('only'), `animação "${n}" não existe`, 'warn');
        }
      }
      if (Ly.castSpec) {
        const g = (m.named.get(Ly.castSpec.line) || []).find((e) => e.type === 'line' && e.pts.length >= 2);
        if (!g) bad(st, Ly.castSpec.a, `cast: não achei a line "${Ly.castSpec.line}" (o chão onde a sombra cai)`);
        else Ly.cast = { ground: g, opacity: Ly.castSpec.opacity, blur: Ly.castSpec.blur, from: null };
        if (Ly.cast && Ly.castFromSpec) {
          Ly.cast.from = [];
          for (const n of Ly.castFromSpec.names) {
            const src = m.layerMap.get(n);
            if (!src) bad(st, Ly.castFromSpec.a, `from: camada "${n}" não existe`);
            else if (src !== Ly) Ly.cast.from.push(src);
          }
        }
      }
    }
    for (const el of m.elements) linkEl(el, m.named);
    for (const el of m.elements) linkClip(el, m.named);
    for (const el of m.elements) linkWeld(el, m.named, m.elements);
    for (const el of m.elements) linkPaint(el, m.named);
    // cut=, back= e as pernas: dependem das outras formas já lidas (named: as da cena ou as da prévia de um def)
    // clip=base na forma: a base (uma forma fechada da mesma camada) pinta o preenchimento, depois as formas recortadas
    // nela (só por dentro, na ordem do arquivo) e o contorno por cima. Com várias formas com o nome da base (um repeat),
    // vale a da mesma cópia, a última antes desta linha.
    function linkClip(el, named) {
      if (!el.clipAt) return;
      const { st, a } = el.clipAt, n = a.text;
      const list = named.get(n), mine = list ? list.filter((c) => c.inst === el.inst && c !== el) : [];
      const cs = mine.length ? mine : (list || []).filter((c) => c !== el);
      if (!list) { bad(st, a, `clip: forma "${n}" não existe`); return; }
      if (!cs.length) { bad(st, a, 'clip: a forma não pode recortar a si mesma'); return; }
      const before = cs.filter((c) => c.id < el.id), b = before.length ? before[before.length - 1] : cs[0];
      if (!b.closed) { bad(st, a, `clip: "${n}" precisa ser uma forma fechada (shape, ellipse ou rect)`); return; }
      if (el.type === 'emitter') { bad(st, a, 'clip= não vale no emitter: as partículas saem do lugar dele', 'warn'); return; }
      if (b.layer !== el.layer) { bad(st, a, `clip: "${n}" está em outra camada; a forma recortada fica na mesma camada da base (para recortar a camada inteira, use layer … clip=${n})`, 'warn'); return; }
      if (b.clipAt) { bad(st, a, `clip: "${n}" já é recortada em outra forma; um recorte de um recorte não vale (recorte as duas na mesma base)`, 'warn'); return; }
      if (el.clipKidsAt) { bad(st, a, 'clip: esta forma é a base de outras; ela não pode ser recortada também (recorte todas na mesma base)', 'warn'); return; }
      if (viewsOn && el.layer.view && b.bone !== el.bone) bad(st, a, `clip: "${n}" está em outro osso (${b.bone || 'nenhum'}); nas três vistas, a forma recortada vai junto com a base na ordem das peças: ponha as duas no mesmo osso`, 'warn');
      el.clipBase = b;
      (b.clipKids || (b.clipKids = [])).push(el);
      b.clipKidsAt = true;
    }
    // weld=nome: a forma e a outra (uma forma com esse nome, ou a peça principal do osso com esse nome) ficam com um
    // contorno só, o da união das duas (scene.js, weldInk). Vale para os dois lados, em qualquer ordem de pintura.
    // quiet: a prévia de um def, em que o osso e as peças de fora não existem.
    function linkWeld(el, named, all, quiet) {
      if (!el.weldAt) return;
      const { st, a } = el.weldAt, say = quiet ? () => {} : (msg) => bad(st, a, msg, 'warn');
      const ok = (c) => c !== el && c.closed && c.ink > 0 && !c.clipAt && c.type !== 'text';
      for (const n of a.text.split(',').filter(Boolean)) {
        const list = named.get(n);
        if (!list && !m.bones.has(n)) { say(`weld: não há forma nem osso com o nome "${n}"`); continue; }
        let hits;
        if (list) {
          const mine = list.filter((c) => c !== el && c.inst === el.inst);
          hits = (mine.length ? mine : list).filter(ok);
          if (!hits.length) { say(`weld: "${n}" precisa ser outra forma fechada (shape, ellipse ou rect) com contorno (ink=), sem clip=`); continue; }
          if (!hits.some((c) => c.layer === el.layer)) { say(`weld: "${n}" está em outra camada; as duas peças precisam estar na mesma`); continue; }
          hits = hits.filter((c) => c.layer === el.layer);
        } else {
          const main = all.find((c) => c.bone === n && c.layer === el.layer && ok(c));
          if (!main) { say(`weld: o osso "${n}" não tem nesta camada uma forma fechada com contorno (ink=)`); continue; }
          hits = [main];
        }
        for (const c of hits) for (const [x, y] of [[el, c], [c, el]]) if (!(x.welds || (x.welds = [])).includes(y)) x.welds.push(y);
      }
    }
    // dirs= nas camadas solid: andar vira andar_down, andar_right…, a mesma animação com as camadas giradas. O jogo usa
    // esses nomes para escolher a direção (js/godot.js). A que já tem direção no nome fica como está
    function solidDirs() {
      const list = m.layers.filter((L) => L.dirs);
      if (!list.length) return;
      const dirs = list.reduce((a, L) => (L.dirs.length > a.length ? L.dirs : a), []), out = [];
      for (const an of m.anims) {
        if (W.views.dirOf(an.name) || an.transSpec || an.mixSpec || an.blendOf) { out.push(an); continue; }
        const made = dirs.map((d) => Object.assign({}, an, { name: `${an.name}_${d}`, spin: new Map(list.map((L) => [L.name, DIR_YAW[d]])), spinOf: an.name })).filter((a) => !m.animMap.has(a.name));
        for (const a of made) { out.push(a); m.animMap.set(a.name, a); }
        for (const L of m.layers) if (L.only && L.only.includes(an.name)) L.only.push(...made.map((a) => a.name));
        if (!made.length) { out.push(an); continue; }
        m.animMap.delete(an.name);
        // a linha do anim e as das key dele, no editor, mostram a primeira direção
        for (const rec of m.byLine.values()) if (rec.anim === an) { rec.anim = made[0]; rec.viewBase = an.name; }
      }
      m.anims.length = 0;
      m.anims.push(...out);
    }
    // paint=forma: a forma de baixo (da mesma camada e, num componente, da mesma cópia) leva o desenho com ela
    function linkPaint(el, named) {
      if (!el.paint) return;
      const { st, a, name } = el.paint, list = (named.get(name) || []).filter((c) => c !== el), mine = list.filter((c) => c.inst === el.inst), cs = mine.length ? mine : list;
      const before = cs.filter((c) => c.id < el.id), b = before.length ? before[before.length - 1] : cs[0];
      if (!b) { bad(st, a, `paint: forma "${name}" não existe`); return; }
      if (b.layer !== el.layer) { bad(st, a, `paint: "${name}" está em outra camada; o desenho fica na mesma camada da peça`); return; }
      if (b.paint || b.type === 'text' || b.type === 'emitter') { bad(st, a, `paint: "${name}" não é uma peça sólida (pinte numa ellipse, rect, shape, stroke ou line)`); return; }
      if (b.limb) { bad(st, a, `paint: "${name}" é um membro (limb=) e não leva desenho; pinte numa peça presa a um osso`); return; }
      if (el.paint.own && el.bone !== b.bone) bad(st, a, `paint: o desenho anda com "${name}" (osso ${b.bone || 'nenhum'}); tire o bone= desta linha`, 'warn');
      el.bone = b.bone;
      el.paint.on = b;
    }
    function linkEl(el, named) {
      if (el.cutNames) {
        el.cuts = [];
        for (const n of el.cutNames) {
          // todas as formas com esse nome (as de um repeat, por exemplo); num componente, as da mesma cópia
          const list = named.get(n), mine = list ? list.filter((c) => c.inst === el.inst) : [];
          const cs = (mine.length ? mine : list || []).filter((c) => c !== el);
          if (!list) bad(el.cutAt.st, el.cutAt.a, `cut: forma "${n}" não existe`);
          else if (cs.some((c) => !c.closed)) bad(el.cutAt.st, el.cutAt.a, `cut: "${n}" precisa ser uma forma fechada`);
          for (const c of cs) if (c.closed && !el.cuts.includes(c)) el.cuts.push(c);
        }
        if (!el.cuts.length) el.cuts = null;
      }
      if (el.backAt) {
        const { st, a } = el.backAt, b = findNamed(a.text, el.inst, named);
        if (!b) bad(st, a, `back: forma "${a.text}" não existe`);
        else if (!el.closed || !b.closed) bad(st, a, 'back= vale entre formas fechadas (shape, ellipse ou rect)');
        else if (b !== el) {
          el.back = b;
          if (!b.hidden) bad(st, a, `o verso "${a.text}" também aparece sozinho: ponha hidden nele`, 'warn');
        }
      }
      if (!el.limb) return;
      const xf = el.xf;
      const T = (x, y) => (xf ? M.apply(xf, x, y) : [x, y]);
      const hipLocal = el.hip;
      el.hip = T(hipLocal[0], hipLocal[1]);
      el.foot = [el.hip[0], el.hip[1] + 40];
      if (xf && M.det(xf) < 0) el.bend = -el.bend;
      const a = el.footSpec;
      const st = { line: el.line, cmdTok: { from: 0, to: 0 } };
      if (el.target) {
        const b = m.bones.get(el.target);
        el.foot = b.pivot.slice();
      } else if (a) {
        const parts = a.text.split(',');
        if (parts.length === 2 && IDENT.test(parts[0]) && !isNaN(num(parts[1]))) {
          const g = (named.get(parts[0]) || m.named.get(parts[0]) || []).find((e) => e.pts && e.pts.length >= 2);
          if (!g) bad(st, a, `não achei a linha "${parts[0]}" para apoiar o pé`);
          else {
            const wx = T(num(parts[1]), hipLocal[1])[0];
            el.foot = [wx, yOnLine(g.pts.map((p) => { const q = g.xf ? M.apply(g.xf, p.x, p.y) : [p.x, p.y]; return { x: q[0], y: q[1] }; }), wx)];
          }
        } else {
          const v = nums(a.text);
          if (v.length === 2 && !v.some(isNaN)) el.foot = T(v[0], v[1]);
          else bad(st, a, 'use foot=chão,x (nome de uma line) ou foot=x,y');
        }
      }
      el.xf = null;
      el.restLen = Math.max(1, Math.hypot(el.foot[0] - el.hip[0], el.foot[1] - el.hip[1]));
    }
    for (const c of m.cloths.values()) {
      const pts = [];
      for (const el of m.elements) {
        if (el.cloth !== c.name) continue;
        if (!c.bone && el.bone) c.bone = el.bone;
        for (const p of restPoints(el)) pts.push(p);
      }
      if (!pts.length) continue;
      let sx = 0, sy = 0, R = 0;
      for (const p of pts) { sx += p[0]; sy += p[1]; R = Math.max(R, Math.hypot(p[0] - c.pivot[0], p[1] - c.pivot[1])); }
      c.center = [sx / pts.length, sy / pts.length];
      c.R = R;
    }
    for (const b of m.bones.values()) {
      if (!b.spring) continue;
      const pts = [];
      for (const el of m.elements) if (el.bone === b.name) for (const p of restPoints(el)) pts.push(p);
      if (pts.length) {
        let sx = 0, sy = 0;
        for (const p of pts) { sx += p[0]; sy += p[1]; }
        b.tip = [sx / pts.length, sy / pts.length];
      }
      if (!b.tip || Math.hypot(b.tip[0] - b.pivot[0], b.tip[1] - b.pivot[1]) < 2) b.tip = [b.pivot[0], b.pivot[1] + 30];
    }

    // ik: onde fica o pé (foot=chão,x numa line, ou foot=x,y) e para que lado o joelho dobra (sem bend=, o lado
    // em que ele está no desenho parado). Os de dentro (a raiz mais perto da raiz do esqueleto) são resolvidos antes.
    for (const k of m.iks) {
      if (!k.bones) continue;
      const st = k.st, a = k.footAt;
      if (a && !k.target) {
        const parts = a.text.split(',');
        if (parts.length === 2 && IDENT.test(parts[0]) && !isNaN(num(parts[1]))) {
          const g = (m.named.get(parts[0]) || []).find((e) => e.pts && e.pts.length >= 2);
          if (!g) bad(st, a, `não achei a linha "${parts[0]}" para apoiar o pé`);
          else {
            const wx = num(parts[1]);
            k.foot = [wx, yOnLine(g.pts.map((p) => { const q = g.xf ? M.apply(g.xf, p.x, p.y) : [p.x, p.y]; return { x: q[0], y: q[1] }; }), wx)];
          }
        } else {
          const v = nums(a.text);
          if (v.length === 2 && !v.some(isNaN)) k.foot = v;
          else bad(st, a, 'use foot=chão,x (nome de uma line) ou foot=x,y');
        }
      }
      if (k.bend === null) {
        const [H, K, T] = k.bones.map((n) => m.bones.get(n).pivot);
        const side = (K[0] - H[0]) * (T[1] - H[1]) - (K[1] - H[1]) * (T[0] - H[0]);
        k.bend = side < -1e-6 ? -1 : 1;
      }
    }
    const boneDepth = (n) => { let d = 0, p = m.bones.get(n) && m.bones.get(n).parent; while (p && d < 100) { d++; p = m.bones.get(p) && m.bones.get(p).parent; } return d; };
    m.iks = m.iks.filter((k) => k.bones && (k.foot || k.target)).sort((a, b) => boneDepth(a.bones[0]) - boneDepth(b.bones[0]));

    // follow=osso[,peso]: o outro osso existe, não é o próprio, e seguir não fecha uma volta (pelo pai ou por outro
    // follow): o osso que segue é calculado depois do que ele segue
    for (const b of m.bones.values()) {
      if (!b.followAt) continue;
      const { st, a } = b.followAt, ci = a.text.indexOf(',');
      const name = ci >= 0 ? a.text.slice(0, ci) : a.text, w = ci >= 0 ? num(a.text.slice(ci + 1)) : 1;
      if (!m.bones.has(name)) { bad(st, a, `follow: osso "${name}" não existe`); continue; }
      if (name === b.name) { bad(st, a, 'follow= precisa de outro osso: um osso não segue a si mesmo', 'warn'); continue; }
      if (isNaN(w) || w < -2 || w > 2) { bad(st, a, 'follow=osso,peso: o peso vai de -2 a 2 (1 anda tudo o que o outro andou; -1 anda ao contrário)'); continue; }
      b.follow = { bone: name, w };
    }
    const deps = (n) => { const b = m.bones.get(n); return b ? [b.parent, b.follow && b.follow.bone].filter(Boolean) : []; };
    for (const b of m.bones.values()) {
      if (!b.follow) continue;
      const seen = new Set(), todo = [b.follow.bone];
      let loop = false;
      while (todo.length && !loop) { const n = todo.pop(); if (n === b.name) loop = true; else if (!seen.has(n)) { seen.add(n); todo.push(...deps(n)); } }
      if (loop) { bad(b.followAt.st, b.followAt.a, `follow=${b.follow.bone}: ${b.follow.bone} depende de ${b.name} (é filho dele, ou o segue): um dos dois tem que vir primeiro`, 'warn'); b.follow = null; }
    }
    if (m.viewsSpec && [...m.bones.values()].some((b) => b.follow)) { const b = [...m.bones.values()].find((q) => q.follow); bad(b.followAt.st, b.followAt.a, 'nas três vistas, o follow= é feito em 2D, em cada vista, depois do 3D: a ordem das peças e a profundidade não o veem', 'warn'); }

    // round= sem centro: o meio das peças presas no osso (a bola da cabeça)
    for (const b of m.bones.values()) {
      if (!b.round || b.round.c) continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const el of m.elements) if (el.bone === b.name) for (const p of restPoints(el)) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      b.round.c = x0 === Infinity ? b.pivot.slice() : [(x0 + x1) / 2, (y0 + y1) / 2];
    }

    // path= dos ossos: o nome de uma linha, traço ou forma (o osso anda por ela)
    for (const b of m.bones.values()) {
      if (!b.pathAt) continue;
      const { st, a } = b.pathAt, el = (m.named.get(a.text) || []).find((e) => e.type !== 'text' && e.type !== 'emitter' && !e.limb);
      if (!el) bad(st, a, `path: não achei a linha, traço ou forma "${a.text}"`);
      else b.path = el;
    }

    // o hidden escrito na própria linha (antes das variantes mexerem) e as peças que alguma variante mostra
    const ownHidden = new Set([...m.elements.filter((e) => e.hidden), ...m.layers.filter((l) => l.hidden)]);
    // as três vistas medem o desenho base: o que está escondido na própria linha fica de fora mesmo quando a variante o
    // mostra, e o que a variante esconde continua contando (js/views.js)
    for (const x of ownHidden) x.ownHidden = true;
    const variantShown = new Set(variantStmts.flatMap((v) => (v.st.attrs.has('show') ? v.st.attrs.get('show').text.split(',') : [])));
    // variante com show= e hide=: peças (formas ou camadas) que aparecem ou somem nessa versão (com a+b, na ordem
    // escrita: a última que fala de uma peça vale)
    for (const v of variantStmts) {
      for (const k of ['show', 'hide']) {
        const a = v.st.attrs.get(k);
        if (!a) continue;
        for (const n of a.text.split(',').filter(Boolean)) if (!m.layerMap.get(n) && !m.named.get(n)) bad(v.st, a, `${k}: "${n}" não é forma nem camada`, 'warn');
      }
    }
    // a forma que o show= mostra numa camada que fica escondida na mesma variante: pelo hide= dela (um nome que é forma e
    // camada esconde as duas) ou por um layer … hidden que ela não mostra. A forma não aparece
    // (docs/planos/variante-que-se-desfaz.md). lost(shows, hides, ownL): Map(camada → [nomes das formas])
    const namesOf = (v, k) => (v.st.attrs.get(k) ? v.st.attrs.get(k).text.split(',').filter(Boolean) : []);
    // a camada escondida que alguma animação mostra (key camada.show=1) não conta: a forma aparece naquela animação
    const animShown = new Set(pendingProps.filter((p) => /\.show$/.test(p.a.key) && ['1', 'on', 'true', 'sim'].includes(p.a.text.toLowerCase())).map((p) => p.a.key.slice(0, -5)));
    const lostIn = (shows, hides, hiddenL) => {
      const out = new Map();
      for (const n of shows) {
        if (hides.has(n)) continue;
        for (const e of m.named.get(n) || []) {
          const L = e.layer;
          if (!L || !hiddenL(L) || animShown.has(L.name)) continue;
          if (!out.has(L)) out.set(L, []);
          if (!out.get(L).includes(n)) out.get(L).push(n);
        }
      }
      return out;
    };
    const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}` : list[0]);
    // why(L): [o porquê, o que fazer]
    const lostSay = (lost, why) => [...lost].map(([L, ns]) => { const [r, fix] = why(L); return `o show= mostra ${and(ns)}, mas ${ns.length > 1 ? 'elas ficam' : 'ela fica'} na camada ${L.name}, ${r}, e não ${ns.length > 1 ? 'aparecem' : 'aparece'}. ${fix}`; }).join('; ');
    const flagged = new Set();
    for (const v of variantStmts) {
      const shows = namesOf(v, 'show'), hides = new Set(namesOf(v, 'hide')), showSet = new Set(shows);
      if (!shows.length) continue;
      const lost = lostIn(shows, hides, (L) => hides.has(L.name) || (L.hidden && !showSet.has(L.name)));
      if (!lost.size) continue;
      for (const [L, ns] of lost) for (const n of ns) flagged.add(`${v.name}|${L.name}|${n}`);
      // com o mesmo nome de uma forma, o hide= esconde as duas: o jeito é outro nome; só camada, ela saiu da lista de propósito
      const why = (L) => (!hides.has(L.name) ? [`que está escondida (layer ${L.name} hidden)`, `Mostre a camada também (show=${L.name})`]
        : m.named.get(L.name) ? [`que esta variante esconde (o hide=${L.name} vale para a forma e para a camada com esse nome)`, `Dê outro nome à camada (ou à forma ${L.name}), para o hide= esconder só a forma`]
          : [`que esta variante esconde (hide=${L.name})`, `Tire a camada do hide= e esconda só as formas, ou ponha as formas mostradas noutra camada`]);
      bad(v.st, v.st.attrs.get('show'), `variant ${v.name}: ${lostSay(lost, why)}`, 'warn');
    }
    // a soma (a+b): uma parte mostra a forma, e outra esconde a camada dela (cada parte sozinha já foi conferida acima)
    if (chosenStmts.length > 1) {
      const hides = new Map(), shownL = new Set();
      for (const v of chosenStmts) {
        for (const n of namesOf(v, 'show')) { hides.delete(n); shownL.add(n); }
        for (const n of namesOf(v, 'hide')) { hides.set(n, v.name); shownL.delete(n); }
      }
      for (const v of chosenStmts) {
        const later = chosenStmts.slice(chosenStmts.indexOf(v) + 1), hiddenAfter = new Set(later.flatMap((x) => namesOf(x, 'hide')));
        const shows = namesOf(v, 'show').filter((n) => !hiddenAfter.has(n));
        const lost = lostIn(shows, new Set(), (L) => hides.has(L.name) || (L.hidden && !shownL.has(L.name)));
        for (const [L, ns] of [...lost]) { const keep = ns.filter((n) => !flagged.has(`${v.name}|${L.name}|${n}`)); if (keep.length) lost.set(L, keep); else lost.delete(L); }
        if (!lost.size) continue;
        const why = (L) => (hides.has(L.name) ? [`que a variante ${hides.get(L.name)} esconde inteira (hide=${L.name})`, `Para as duas juntas, a ${hides.get(L.name)} pode esconder só as formas (hide= com os nomes delas), ou dê outro nome à camada`] : [`que está escondida (layer ${L.name} hidden)`, `Mostre a camada também (show=${L.name})`]);
        bad(v.st, v.st.attrs.get('show'), `na soma ${chosen.join('+')}, variant ${v.name}: ${lostSay(lost, why)}`, 'warn');
      }
    }
    for (const v of chosenStmts) {
      for (const k of ['show', 'hide']) {
        const a = v.st.attrs.get(k);
        if (!a) continue;
        for (const n of a.text.split(',').filter(Boolean)) {
          const ly = m.layerMap.get(n), els = m.named.get(n);
          if (ly) ly.hidden = k === 'hide';
          if (els) for (const e of els) e.hidden = k === 'hide';
        }
      }
    }

    // ---- jogo: caixas de colisão, godot, tileset e tile ----
    for (const st of top) {
      const A = st.attrs;
      if (st.cmd === 'box') readBox(st, A);
      else if (st.cmd === 'point') readPoint(st, A);
      else if (st.cmd === 'ref') readRef(st, A);
      else if (st.cmd === 'mouth') readMouth(st, A);
      else if (st.cmd === 'godot') {
        const g = { body: 'character', root: null, normal: 1, name: null, rig: 'frames', pack: 'grid', line: st.line, ui: null, slice: null, pad: null, fontc: null, stretch: 'stretch', default: false };
        const rec = info(st);
        if (A.has('body')) { const a = A.get('body'); if (GODOT_BODIES.includes(a.text)) g.body = a.text; else bad(st, a, `body= aceita ${GODOT_BODIES.join(', ')}`); }
        if (A.has('root')) {
          const a = A.get('root');
          g.root = pair(st, a, null);
          if (g.root) rec.handles.push({ kind: 'root', x: g.root[0], y: g.root[1], from: a.vfrom, to: a.to, fixed: a.text.includes('{') });
        }
        if (A.has('normal')) g.normal = number(st, A.get('normal'), 1, 0, 10);
        // rig=bones: a cena sai com esqueleto de verdade (Bone2D); rig=frames (padrão): quadros prontos
        if (A.has('rig')) { const a = A.get('rig'); if (a.text === 'bones' || a.text === 'frames') g.rig = a.text; else bad(st, a, 'rig= aceita frames (quadros prontos) ou bones (esqueleto de verdade)'); }
        // pack=tight: cada quadro guarda só a caixa do que tem cor, numa folha apertada (docs/planos/chefe-grande.md, item 3)
        if (A.has('pack')) { const a = A.get('pack'); if (a.text === 'tight' || a.text === 'grid') g.pack = a.text; else bad(st, a, 'pack= aceita grid (a grade de sempre) ou tight (cada quadro recortado, numa folha apertada)'); }
        if (g.rig === 'bones' && g.pack === 'tight') bad(st, A.get('pack'), 'pack=tight vale na cena por quadros; com rig=bones, as peças já saem recortadas', 'warn');
        if (g.rig === 'bones' && m.layers.some((L) => L.solid)) bad(st, A.get('rig'), 'uma camada solid não vira esqueleto do Godot: as peças sairiam chapadas (use rig=frames, que grava os quadros prontos)', 'warn');
        else if (g.rig === 'bones' && m.has3d) bad(st, A.get('rig'), 'o esqueleto do Godot não gira em 3D: yaw, pitch, z e iso ficam parados (use rig=frames)', 'warn');
        if (g.rig === 'bones' && [...m.bones.values()].some((b) => b.followAt)) bad(st, A.get('rig'), 'o esqueleto do Godot não tem o follow=: o osso que segue outro fica parado (use rig=frames)', 'warn');
        if (A.has('name')) {
          const a = A.get('name'), v = unq(a.text);
          if (/^[A-Za-z_]\w*$/.test(v)) g.name = v; else bad(st, a, 'name= precisa ser um nome simples (letras, números e _)');
        }
        readGodotUi(st, A, g);
        for (const f of st.pos) {
          if (f.text === 'default') { if (g.ui) g.default = true; else err(st.line, 'default vale com ui= (a peça que o tema usa no tipo, entre várias)', f.from, f.to, 'warn'); }
          else err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
        }
        if (m.godot) err(st.line, 'godot repetido (vale o último)', st.cmdTok.from, st.cmdTok.to, 'warn');
        m.godot = g;
      } else if (st.cmd === 'tileset') {
        if (m.tileset) { err(st.line, 'tileset repetido (só um por arquivo)', st.cmdTok.from, st.cmdTok.to); continue; }
        const T = { size: [32, 32], auto: false, tiles: [], line: st.line, cols: 0, rows: 0 };
        if (A.has('size')) { const v = list(st, A.get('size'), 1, 2, [32]); if (v.some((x) => Math.round(x) < 2)) bad(st, A.get('size'), 'size= do tileset vai de 2 para cima: vale 2', 'warn'); T.size = [Math.max(2, Math.round(v[0])), Math.max(2, Math.round(v.length > 1 ? v[1] : v[0]))]; }
        for (const f of st.pos) { if (f.text === 'auto' || f.text === 'iso') T[f.text] = true; else err(st.line, `opção desconhecida "${f.text}" (use auto ou iso)`, f.from, f.to, 'warn'); }
        if (T.iso && T.size[1] * 2 < T.size[0]) err(st.line, `no iso, o bloco é um losango ${T.size[0]}×${Math.round(T.size[0] / 2)}: use size=${T.size[0]},${Math.round(T.size[0] / 2)} (ou mais alto, para caixas e paredes)`, st.cmdTok.from, st.cmdTok.to, 'warn');
        T.cols = Math.floor(m.canvas.w / T.size[0]);
        T.rows = Math.floor(m.canvas.h / T.size[1]);
        if (!T.cols || !T.rows) err(st.line, `o canvas (${m.canvas.w}×${m.canvas.h}) é menor que um bloco`, st.cmdTok.from, st.cmdTok.to);
        info(st, { tileset: T });
        m.tileset = T;
      }
    }
    for (const st of top) if (st.cmd === 'tile') readTile(st, st.attrs);
    for (const st of top) if (st.cmd === 'terrain') readTerrain(st, st.attrs);
    // layer … terrain=nome: o terreno precisa existir (e não vale no iso)
    for (const L of m.layers) {
      const tc = L.terrainCut;
      if (!tc) continue;
      const T = m.tileset, names = (T && T.terrains) || [];
      if (!T) { bad(tc.st, tc.a, 'terrain= na layer recorta a camada nos blocos de um terreno: o arquivo precisa de um tileset com terrain', 'warn'); L.terrainCut = null; }
      else if (T.iso) { bad(tc.st, tc.a, 'terrain= na layer ainda não vale no tileset iso', 'warn'); L.terrainCut = null; }
      else if (!names.includes(tc.name)) { bad(tc.st, tc.a, `o terreno "${tc.name}" não existe${names.length ? ` (tem: ${names.join(', ')})` : ' (crie com terrain nome coluna,linha, ou tile … terrain=nome match=…)'}`, 'warn'); L.terrainCut = null; }
      else tc.tiles = T.tiles.filter((t) => t.terrain && t.terrain.name === tc.name).map((t) => ({ col: t.col, row: t.row, bits: t.terrain.bits })), tc.size = T.size;
    }
    // godot ui=: as variantes que não são estados do tipo ficam de fora do Godot; o tileset ganha do ui=
    if (m.godot && m.godot.ui) {
      const g = m.godot, U = GODOT_UI[g.ui], st = top.find((s) => s.cmd === 'godot' && s.line === g.line), at = st ? [st.cmdTok.from, st.cmdTok.to] : [0, 0];
      const extra = m.variants.filter((v) => !U.states.slice(1).includes(v));
      if (m.tileset) { err(g.line, 'ui= não vale num arquivo com tileset (sai o TileSet)', at[0], at[1], 'warn'); g.ui = null; }
      else {
        if (extra.length) err(g.line, `${extra.length > 1 ? 'as variantes' : 'a variante'} ${extra.join(', ')} não ${extra.length > 1 ? 'são estados' : 'é um estado'} do ui=${g.ui}${U.states.length > 1 ? ` (${U.states.slice(1).join(', ')}; a pose parada é o ${U.states[0]})` : ' (ele só tem a pose parada)'}: fica${extra.length > 1 ? 'm' : ''} de fora do Godot`, at[0], at[1], 'warn');
        if (g.ui === 'progress' && !m.variants.includes('fill')) err(g.line, 'o ui=progress precisa de uma variante fill (a parte cheia da barra): sem ela, a parte cheia sai igual ao fundo', at[0], at[1], 'warn');
      }
    }

    // godot ui=button slice=14 pad= fontc= stretch= default: a peça vira o estilo de um Control do Godot (StyleBoxTexture),
    // com as margens que não esticam (slice=, como no 9-slice), as do conteúdo (pad=) e a cor do texto (fontc=)
    function readGodotUi(st, A, g) {
      const UI_ONLY = ['slice', 'pad', 'fontc', 'stretch'];
      if (A.has('ui')) {
        const a = A.get('ui');
        if (GODOT_UI[a.text]) g.ui = a.text; else bad(st, a, `ui= aceita ${Object.keys(GODOT_UI).join(', ')} (o tipo de Control do Godot)`);
      }
      if (!g.ui) {
        if (!A.has('ui')) for (const k of UI_ONLY) if (A.has(k)) bad(st, A.get(k), `${k}= vale com ui= (godot ui=panel slice=12)`, 'warn');
        return;
      }
      // as quatro margens: 1 número (todas), 2 (os lados, e em cima e embaixo) ou 4 (esquerda, cima, direita, baixo)
      const margins = (a) => {
        const v = list(st, a, 1, 4, null);
        if (!v) return null;
        if (v.length === 3) { bad(st, a, `${a.key}= aceita 1, 2 ou 4 números (esquerda,cima,direita,baixo)`); return null; }
        if (v.some((x) => x < 0)) { bad(st, a, `${a.key}= não aceita número negativo`); return null; }
        return v.length === 1 ? [v[0], v[0], v[0], v[0]] : v.length === 2 ? [v[0], v[1], v[0], v[1]] : v;
      };
      if (A.has('slice')) {
        const a = A.get('slice'), q = margins(a), cw = m.canvas.w, ch = m.canvas.h;
        if (q) {
          g.slice = q;
          // a divisória (ui=separator) só estica no comprimento
          const sep = g.ui === 'separator', across = sep && cw < ch, along = sep && cw >= ch;
          if (q[0] + q[2] >= cw && !across) bad(st, a, `as margens dos lados (${q[0]} + ${q[2]}) não deixam meio para esticar na largura do canvas (${cw}): use menos`, 'warn');
          if (q[1] + q[3] >= ch && !along) bad(st, a, `as margens de cima e de baixo (${q[1]} + ${q[3]}) não deixam meio para esticar na altura do canvas (${ch}): use menos`, 'warn');
          // pixel art: o corte cai na borda de um bloco
          const n = m.art && m.art.style === 'pixel' ? m.art.size : 1;
          if (n > 1 && q.some((x) => Math.abs(x / n - Math.round(x / n)) > 1e-6)) bad(st, a, `com art pixel size=${n}, as margens do slice= precisam ser múltiplos de ${n} (senão o corte passa no meio de um bloco)`, 'warn');
        }
      }
      if (A.has('pad')) g.pad = margins(A.get('pad'));
      if (A.has('fontc')) {
        const a = A.get('fontc');
        if (GODOT_UI[g.ui].font) g.fontc = plainColor(st, a);
        else bad(st, a, `fontc= vale no ${Object.keys(GODOT_UI).filter((k) => GODOT_UI[k].font).map((k) => 'ui=' + k).join(' e no ')} (o ${g.ui} não tem texto)`, 'warn');
      }
      if (A.has('stretch')) {
        const a = A.get('stretch');
        if (GODOT_STRETCH.includes(a.text)) g.stretch = a.text; else bad(st, a, 'stretch= aceita stretch (estica, o padrão), tile (repete) ou fit (repete sem cortar no fim)');
      }
      for (const k of ['body', 'root', 'rig', 'normal', 'pack']) if (A.has(k)) bad(st, A.get(k), `${k}= vale para a cena de um personagem; com ui=, sai o estilo da interface`, 'warn');
    }

    // mouth boca A=fechada B=aberta@0.4 C=aberta@0.7 D=aberta … : as bocas do lip sync, por morph da forma
    // (as formas precisam ter o mesmo tipo e o mesmo número de pontos que a boca; @ é o quanto do morph)
    function readMouth(st, A) {
      const name = ident(st, st.pos[0], 'da boca (a forma que mexe)');
      if (!name) return;
      const els = m.named.get(name);
      if (!els) { err(st.line, `forma "${name}" não existe`, st.pos[0].from, st.pos[0].to); return; }
      if (m.mouth) err(st.line, 'mouth repetido (vale o último)', st.cmdTok.from, st.cmdTok.to, 'warn');
      const mo = { name, line: st.line, map: {} };
      for (const a of A.values()) {
        if (!VISEMES.includes(a.key)) continue;
        const at = a.text.lastIndexOf('@');
        const shape = at > 0 ? a.text.slice(0, at) : a.text, t = at > 0 ? num(a.text.slice(at + 1)) : 1;
        const target = (m.named.get(shape) || [])[0];
        if (!target) bad(st, a, `forma "${shape}" não existe`);
        else if (!compatible(els[0], target)) bad(st, a, `"${shape}" não combina com "${name}": uma forma fechada só vira outra fechada, e um traço, outro traço`);
        else if (isNaN(t) || t < 0 || t > 1) bad(st, a, 'use forma@0.5 (o quanto do morph, de 0 a 1)');
        else mo.map[a.key] = { shape, t };
      }
      for (const f of st.pos.slice(1)) err(st.line, `valor solto "${f.text}" (use A=forma, C=forma@0.7 …)`, f.from, f.to, 'warn');
      if (!Object.keys(mo.map).length) err(st.line, 'use: mouth boca A=fechada C=aberta@0.7 D=aberta (as bocas A a H e X)', st.cmdTok.from, st.cmdTok.to);
      info(st, { mouth: mo });
      m.mouth = mo;
    }

    // box nome hit rect x,y l,a  |  circle cx,cy r  |  capsule cx,cy l,a   [off] bone= only=
    function readBox(st, A) {
      const name = ident(st, st.pos[0], 'da caixa');
      if (!name) return;
      if (m.boxes.has(name)) { err(st.line, `caixa "${name}" já existe`, st.pos[0].from, st.pos[0].to); return; }
      if (m.points.has(name)) { err(st.line, `"${name}" já é o nome de um ponto`, st.pos[0].from, st.pos[0].to); return; }
      const b = { name, line: st.line, kind: 'body', shape: 'rect', x: 0, y: 0, w: 10, h: 10, r: 5, bone: null, only: null, on: true };
      const vals = [];
      for (const t of st.pos.slice(1)) {
        if (BOX_KINDS.includes(t.text)) b.kind = t.text;
        else if (BOX_SHAPES.includes(t.text)) b.shape = t.text;
        else if (t.text === 'off') b.on = false;
        else vals.push(t);
      }
      const rec = info(st, { box: b });
      const usage = { rect: 'box nome body|hit|hurt rect x,y largura,altura', circle: 'box nome body|hit|hurt circle cx,cy raio', capsule: 'box nome body|hit|hurt capsule cx,cy largura,altura' }[b.shape];
      const where = (t) => (t ? [t.from, t.to] : [st.cmdTok.from, st.cmdTok.to]);
      const p = vals[0] ? nums(vals[0].text) : [];
      if (p.length !== 2 || p.some(isNaN)) { err(st.line, `use: ${usage}`, ...where(vals[0])); return; }
      const q = vals[1] ? nums(vals[1].text) : [];
      if (q.length !== (b.shape === 'circle' ? 1 : 2) || q.some((v) => isNaN(v) || v <= 0)) { err(st.line, `use: ${usage}`, ...where(vals[1])); return; }
      for (const t of vals.slice(2)) err(st.line, `valor solto "${t.text}"`, t.from, t.to, 'warn');
      b.x = p[0];
      b.y = p[1];
      if (b.shape === 'circle') b.r = q[0]; else { b.w = q[0]; b.h = q[1]; }
      if (A.has('bone')) { const a = A.get('bone'); if (m.bones.has(a.text)) b.bone = a.text; else bad(st, a, `osso "${a.text}" não existe`); }
      if (A.has('only')) {
        const a = A.get('only');
        b.only = a.text.split(',').filter(Boolean);
        for (const n of b.only) if (!knownAnim(n)) bad(st, a, `animação "${n}" não existe`, 'warn');
      }
      rec.handles.push({ kind: 'box', box: name, bone: b.bone, x: b.x, y: b.y, from: vals[0].from, to: vals[0].to, fixed: vals[0].text.includes('{') });
      if (m.named.has(name)) err(st.line, `"${name}" também é o nome de uma forma; nas keys, vale a caixa`, st.pos[0].from, st.pos[0].to, 'warn');
      m.boxes.set(name, b);
    }

    // point nome x,y bone=osso: ponto de encaixe que segue o osso (de onde sai o tiro, onde a mão segura,
    // onde nasce a poeira do passo); vai quadro a quadro para o Godot (Marker2D) e para o JSON da sprite sheet
    function readPoint(st, A) {
      const name = ident(st, st.pos[0], 'do ponto');
      if (!name) return;
      if (m.points.has(name)) { err(st.line, `ponto "${name}" já existe`, st.pos[0].from, st.pos[0].to); return; }
      if (m.boxes.has(name)) { err(st.line, `"${name}" já é o nome de uma caixa`, st.pos[0].from, st.pos[0].to); return; }
      const t = st.pos[1];
      const v = posPair(st, t, 'a posição do ponto', null);
      if (!v) return;
      for (const f of st.pos.slice(2)) err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      const p = { name, line: st.line, x: v[0], y: v[1], bone: null };
      if (A.has('bone')) { const a = A.get('bone'); if (m.bones.has(a.text)) p.bone = a.text; else bad(st, a, `osso "${a.text}" não existe`); }
      const rec = info(st, { point: p });
      rec.handles.push({ kind: 'point', point: name, bone: p.bone, x: p.x, y: p.y, from: t.from, to: t.to, fixed: t.text.includes('{') });
      m.points.set(name, p);
    }

    // ref nome "imagem.png" x,y scale= rot= opacity= only= frames=a..b [lock] [hidden] [front]: imagem guia para
    // desenhar por cima. Só aparece no editor (e na linha de comando com --refs); nunca sai nas exportações.
    // export "arquivo.png" scale=2 …: o que o weasel build grava deste arquivo, na pasta da peça (assets/…). As
    // opções são as da linha de comando, escritas como atributo. Um export de um arquivo incluído (o tema) não vale.
    function readExport(st, A) {
      const rec = info(st);
      if (L[st.line].file !== X.mainFile) return;
      const ft = st.pos[0];
      if (!ft || ft.text[0] !== '"') { err(st.line, 'use: export "arquivo.png" scale=2 (o arquivo entre aspas, na pasta da peça)', ft ? ft.from : st.cmdTok.from, ft ? ft.to : st.cmdTok.to); return; }
      const file = unq(ft.text);
      if (!file || /^[\\/]|^[A-Za-z]:|(^|[\\/])\.\.([\\/]|$)/.test(file)) { err(st.line, 'o arquivo do export fica na pasta da peça: sem caminho absoluto e sem ..', ft.from, ft.to); return; }
      const e = { file, line: L[st.line].line, scale: 1, format: null, anim: null, frame: null, variant: null, expr: null, bg: null, art: null, layers: null, maps: null, range: null, trim: false, frames: false, split: false };
      for (const t of st.pos.slice(1)) {
        if (FLAGS.export.includes(t.text)) e[t.text] = true;
        else err(st.line, `opção desconhecida "${t.text}" (use ${FLAGS.export.join(', ')})`, t.from, t.to, 'warn');
      }
      if (A.has('scale')) e.scale = number(st, A.get('scale'), 1, 0.05, 16);
      if (A.has('range')) e.range = number(st, A.get('range'), 100, 0.01, 1e6);
      if (A.has('frame')) e.frame = Math.round(number(st, A.get('frame'), 0, 0, 1e7));
      for (const k of ['format', 'anim', 'variant', 'expr', 'bg', 'art', 'layers', 'maps']) if (A.has(k)) e[k] = unq(A.get(k).text);
      if (e.format && !EXPORT_FORMATS.includes(e.format)) bad(st, A.get('format'), `format= aceita ${EXPORT_FORMATS.join(', ')}`);
      if (e.bg && e.bg !== 'none' && !HEX.test(e.bg)) bad(st, A.get('bg'), 'bg= aceita uma cor #hex ou none');
      if (e.frame !== null && !e.anim) bad(st, A.get('frame'), 'frame= precisa de anim=', 'warn');
      m.exports.push(e);
      rec.export = e;
    }
    function readRef(st, A) {
      // a imagem guia é do arquivo que você está desenhando: as dos arquivos incluídos não aparecem
      if (L[st.line].file !== X.mainFile) return;
      const name = ident(st, st.pos[0], 'da imagem guia');
      if (!name) return;
      const ft = st.pos[1];
      if (!ft || ft.text[0] !== '"') { err(st.line, 'use: ref nome "imagem.png" x,y opacity=0.5 (o canto de cima à esquerda)', ft ? ft.from : st.cmdTok.from, ft ? ft.to : st.cmdTok.to); return; }
      const r = { name, file: unq(ft.text), line: L[st.line].line, x: 0, y: 0, scale: 1, rot: 0, opacity: 0.5, lock: false, hidden: false, front: false, only: null, frames: null };
      let posTok = null;
      for (const t of st.pos.slice(2)) {
        if (FLAGS.ref.includes(t.text)) r[t.text] = true;
        else if (!posTok && (t.text.includes(',') || t.text.includes('{'))) posTok = t;
        else err(st.line, `opção desconhecida "${t.text}" (use ${FLAGS.ref.join(', ')})`, t.from, t.to, 'warn');
      }
      if (posTok) { const v = posPair(st, posTok, 'a posição (o canto de cima à esquerda)', [0, 0]); r.x = v[0]; r.y = v[1]; }
      if (A.has('scale')) r.scale = number(st, A.get('scale'), 1, 0.001, 100);
      if (A.has('rot')) r.rot = number(st, A.get('rot'), 0);
      if (A.has('opacity')) r.opacity = number(st, A.get('opacity'), 0.5, 0, 1);
      if (A.has('only')) {
        const a = A.get('only');
        r.only = a.text.split(',').filter(Boolean);
        for (const n of r.only) if (!knownAnim(n)) bad(st, a, `animação "${n}" não existe`, 'warn');
      }
      if (A.has('frames')) {
        const a = A.get('frames'), mm = /^(\d+)\.\.(\d+)$/.exec(a.text);
        if (!mm) bad(st, a, 'use frames=a..b (do quadro a até o b)');
        else r.frames = [Math.min(+mm[1], +mm[2]), Math.max(+mm[1], +mm[2])];
      }
      if (m.refs.some((x) => x.name === name)) err(st.line, `imagem guia "${name}" já existe`, st.pos[0].from, st.pos[0].to);
      if (opts.image && !opts.image(r.file)) err(st.line, `não achei a imagem "${r.file}"${opts.imageHint ? ` (${opts.imageHint})` : ''}`, ft.from, ft.to, 'warn');
      if (top.some((s) => s.cmd === 'film')) err(st.line, 'num filme, a imagem guia ainda não aparece (use num desenho ou personagem)', st.cmdTok.from, st.cmdTok.to, 'warn');
      info(st, { ref: r, refPos: posTok, refFile: ft });
      m.refs.push(r);
    }

    // tile nome coluna,linha [solid] [oneway] collision=forma
    function readTile(st, A) {
      const T = m.tileset;
      if (!T) { err(st.line, 'tile precisa de um tileset antes (ex.: tileset size=32)', st.cmdTok.from, st.cmdTok.to); return; }
      const name = ident(st, st.pos[0], 'do bloco');
      if (!name) return;
      const t = { name, col: 0, row: 0, solid: false, oneway: false, collision: null, line: st.line };
      let cell = null;
      for (const f of st.pos.slice(1)) {
        if (f.text === 'solid') t.solid = true;
        else if (f.text === 'oneway') t.oneway = true;
        else if (!cell) cell = f;
        else err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      }
      const v = cell ? nums(cell.text) : [];
      if (v.length !== 2 || v.some((x) => isNaN(x) || x < 0 || x % 1)) { err(st.line, 'use: tile nome coluna,linha [solid] [oneway] collision=forma', cell ? cell.from : st.cmdTok.from, cell ? cell.to : st.cmdTok.to); return; }
      t.col = v[0];
      t.row = v[1];
      if (t.col >= T.cols || t.row >= T.rows) { err(st.line, `fora do tileset (colunas 0 a ${T.cols - 1}, linhas 0 a ${T.rows - 1})`, cell.from, cell.to); return; }
      const same = T.tiles.find((o) => o.col === t.col && o.row === t.row);
      if (same) { err(st.line, `a célula ${t.col},${t.row} já é do bloco "${same.name}"`, cell.from, cell.to); return; }
      if (T.tiles.some((o) => o.name === name)) { err(st.line, `bloco "${name}" já existe`, st.pos[0].from, st.pos[0].to); return; }
      if (A.has('collision')) {
        const a = A.get('collision'), el = (m.named.get(a.text) || [])[0];
        if (!el) bad(st, a, `forma "${a.text}" não existe`);
        else if (!el.closed) bad(st, a, `"${a.text}" precisa ser uma forma fechada (shape, rect ou ellipse)`);
        else t.collision = el;
      }
      if (t.collision && t.solid) err(st.line, 'solid e collision= juntos: vale o formato de collision=', st.cmdTok.from, st.cmdTok.to, 'warn');
      if (t.oneway && !t.collision) t.solid = true;
      // terrain=nome match=vizinhos: o terreno do Godot (o pincel de terreno escolhe a borda e o canto certos). Os vizinhos
      // do match= são os lados e os cantos em que o mesmo terreno continua (docs/planos/terrenos-no-tileset.md, etapa 1)
      if (A.has('match') && !A.has('terrain')) bad(st, A.get('match'), 'match= vale junto com terrain= (o terreno do bloco: tile … terrain=nome match=vizinhos)', 'warn');
      if (A.has('terrain')) {
        const a = A.get('terrain'), tn = a.text, ma = A.get('match'), rest = ma ? ma.text : '', at = ma || a;
        if (T.iso) bad(st, a, 'terrain= ainda não vale no tileset iso: os vizinhos do losango são outros', 'warn');
        else if (!/^[A-Za-z_]\w*$/.test(tn)) bad(st, a, 'terrain= é o nome do terreno (letras, números e _); os vizinhos vão no match= (ex.: terrain=topo match=e,se,s)');
        else {
          const bits = new Set();
          for (const w of rest.split(',').filter(Boolean)) {
            if (w === 'all') TERRAIN_SIDES.forEach((x) => bits.add(x));
            else if (TERRAIN_SIDES.includes(w)) bits.add(w);
            else bad(st, at, `vizinho desconhecido "${w}" (use ${TERRAIN_SIDES.join(', ')} ou all)`, 'warn');
          }
          // um canto só se encaixa com os dois lados dele: sem eles, o pincel de terreno nunca escolhe o bloco
          const lone = ['ne', 'se', 'sw', 'nw'].filter((c) => bits.has(c) && !(bits.has(c[0]) && bits.has(c[1])));
          if (lone.length) bad(st, at, `o canto ${lone.join(', ')} está na lista sem os dois lados dele (${lone.map((c) => `${c[0]} e ${c[1]}`).join('; ')}): com os lados e os cantos juntos, o Godot nunca escolhe este bloco. Ponha os lados, ou tire o canto`, 'warn');
          t.terrain = { name: tn, bits: TERRAIN_SIDES.filter((x) => bits.has(x)) };
          if (!T.terrains) T.terrains = [];
          if (!T.terrains.includes(tn)) T.terrains.push(tn);
        }
      }
      info(st, { tile: t, tileset: T });
      T.tiles.push(t);
    }

    // terrain nome coluna,linha: os 13 blocos de sempre de um terreno, de uma vez (docs/planos/terrenos-no-tileset.md,
    // etapa 2). A arrumação começa na célula dada (o canto de cima à esquerda): os 9 em volta em 3×3 e, à direita, os
    // 4 cantos de dentro em 2×2, cada um com o recorte no canto do nome. A célula com tile ganha o terreno (o tile
    // continua com o nome e a colisão dele); a célula sem tile vira um bloco novo, nome_no, nome_n… e nome_cc_no…
    function readTerrain(st, A) {
      const T = m.tileset;
      if (!T) { err(st.line, 'terrain precisa de um tileset antes (ex.: tileset size=32)', st.cmdTok.from, st.cmdTok.to); return; }
      if (T.iso) { err(st.line, 'terrain ainda não vale no tileset iso: os vizinhos do losango são outros', st.cmdTok.from, st.cmdTok.to, 'warn'); return; }
      const name = ident(st, st.pos[0], 'do terreno');
      if (!name) return;
      let cell = null, solid = false, oneway = false;
      for (const f of st.pos.slice(1)) {
        if (f.text === 'solid') solid = true;
        else if (f.text === 'oneway') oneway = true;
        else if (!cell) cell = f;
        else err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      }
      const v = cell ? nums(cell.text) : [];
      if (v.length !== 2 || v.some((x) => isNaN(x) || x < 0 || x % 1)) { err(st.line, 'use: terrain nome coluna,linha [solid] [oneway] (a célula do canto de cima à esquerda dos 13 blocos)', cell ? cell.from : st.cmdTok.from, cell ? cell.to : st.cmdTok.to); return; }
      if (A.has('layout') && A.get('layout').text !== '13') { bad(st, A.get('layout'), 'layout= aceita 13 (os 9 blocos em volta e os 4 cantos de dentro)'); return; }
      const [c0, r0] = v;
      if (c0 + 4 >= T.cols || r0 + 2 >= T.rows) { err(st.line, `os 13 blocos não cabem: a arrumação ocupa 5 colunas e 3 linhas a partir de ${c0},${r0}, e o tileset tem ${T.cols} colunas e ${T.rows} linhas`, cell.from, cell.to); return; }
      if (!T.terrains) T.terrains = [];
      if (!T.terrains.includes(name)) T.terrains.push(name);
      const all = new Set(TERRAIN_SIDES), but = (x) => TERRAIN_SIDES.filter((s) => s !== x);
      for (const [dx, dy, suf, match] of TERRAIN_13) {
        const col = c0 + dx, row = r0 + dy, bits = match === 'all' ? [...all] : match.startsWith('-') ? but(match.slice(1)) : match.split(',');
        const want = { name, bits: TERRAIN_SIDES.filter((s) => bits.includes(s)) };
        const t = T.tiles.find((o) => o.col === col && o.row === row);
        if (t) {
          if (!t.terrain) t.terrain = want;
          else if (t.terrain.name !== want.name || t.terrain.bits.join() !== want.bits.join()) err(st.line, `o tile ${t.name} (linha ${t.line + 1}) já tem terrain= com outros vizinhos: vale o do tile`, st.cmdTok.from, st.cmdTok.to, 'warn');
          continue;
        }
        const tn = suf ? `${name}_${suf}` : name;
        if (T.tiles.some((o) => o.name === tn)) { err(st.line, `o bloco ${tn} já existe em outra célula: a célula ${col},${row} ficou sem bloco (dê outro nome ao terreno, ou ponha um tile nela)`, st.pos[0].from, st.pos[0].to, 'warn'); continue; }
        T.tiles.push({ name: tn, col, row, solid: solid || oneway, oneway, collision: null, line: st.line, terrain: want });
      }
      info(st, { tileset: T });
    }

    // propriedades animadas: forma.opacity / forma.c / forma.shape / camada.show ...
    for (const p of pendingProps) {
      const { anim, frame, ease, a, st } = p;
      const dot = a.key.lastIndexOf('.');
      const name = a.key.slice(0, dot), prop = a.key.slice(dot + 1);
      // quem é o alvo: forma, luz ou camada — o primeiro que tiver essa propriedade
      const cands = [
        m.boxes.has(name) && { kind: 'box', table: BOX_PROPS, targets: null },
        m.bones.has(name) && { kind: 'bone', table: BONE_PROPS, targets: null },
        m.named.has(name) && { kind: 'el', table: PROPS, targets: m.named.get(name) },
        m.lights.has(name) && { kind: 'light', table: LIGHT_PROPS, targets: null },
        m.layerMap.has(name) && { kind: 'layer', table: LAYER_PROPS, targets: null },
        // o nome finish é o desenho inteiro (se não houver uma camada com esse nome)
        name === 'finish' && !m.layerMap.has(name) && { kind: 'layer', table: FINISH_PROPS, targets: null },
      ].filter(Boolean);
      if (!cands.length) { bad(st, a, `"${name}" não é forma, caixa, luz, camada nem osso`); continue; }
      const tgt = cands.find((c) => c.table[prop]);
      if (!tgt) { bad(st, a, `"${prop}" não anima aqui (${cands.map((c) => `${{ el: 'forma', light: 'luz', layer: name === 'finish' && !m.layerMap.has(name) ? 'finish' : 'camada', box: 'caixa', bone: 'osso' }[c.kind]}: ${Object.keys(c.table).join(', ')}`).join(' · ')})`); continue; }
      if (tgt.kind === 'bone' && prop === 'along' && !m.bones.get(name).pathAt) { bad(st, a, `o osso "${name}" não tem caminho: use bone ${name} … path=nome_de_uma_linha`); continue; }
      if (tgt.kind === 'bone' && prop === 'z' && !viewsOn) { bad(st, a, `${a.key}= só vale num arquivo com vistas (layer … view=down): é o quanto o osso anda para a frente`, 'warn'); continue; }
      // num arquivo com vistas, z, pitch e yaw do osso são do esqueleto em 3D (não giram as peças em 2.5D)
      if ((prop === 'yaw' || prop === 'pitch' || prop === 'z') && !(viewsOn && tgt.kind === 'bone')) m.has3d = true;
      const els = tgt.kind === 'el' ? tgt.targets : null;
      const type = tgt.table[prop];
      let v;
      if (type === 'num') v = number(st, a, 1, 0, 1);
      else if (type === 'free') v = number(st, a, 0);
      else if (type === 'step') {
        const t = a.text.toLowerCase();
        v = ['1', 'on', 'true', 'sim'].includes(t) ? 1 : ['0', 'off', 'false', 'nao', 'não'].includes(t) ? 0 : null;
        if (v === null) { bad(st, a, 'show= aceita 1 ou 0'); continue; }
      } else if (type === 'color') v = tgt.kind === 'light' ? plainColor(st, a) : color(st, a, ROOT);
      else if (type === 'width') v = width(st, a, ROOT);
      else if (type === 'order') {
        v = orderOf(st, a, tgt.kind, name, els, prop);
        if (v === undefined) continue;
      } else {
        const t = m.named.get(a.text);
        if (!t) { bad(st, a, `forma "${a.text}" não existe`); continue; }
        if (!els.every((e) => compatible(e, t[0]))) { bad(st, a, `"${a.text}" não combina com "${name}": uma forma fechada só vira outra fechada, e um traço, outro traço`); continue; }
        v = a.text;
      }
      if (tgt.kind === 'light' && type === 'color' && !v) continue;
      // a linha light e a linha layer cortam esses números numa faixa; a key não corta, mas avisa
      const rg = (KEY_RANGE[tgt.kind] || {})[prop];
      if (rg && typeof v === 'number' && (v < rg[0] || v > rg[1])) bad(st, a, `${prop}= ${tgt.kind === 'light' ? 'da luz' : 'da camada'} vai de ${rg[0]} a ${rg[1]}: a linha ${tgt.kind} corta nessa faixa, e a key não (aqui vale ${v})`, 'warn');
      if (anim.expr && (tgt.kind === 'layer' || tgt.kind === 'light' || tgt.kind === 'box' || prop === 'along' || type === 'order')) {
        bad(st, a, `a expr não usa ${type === 'order' ? 'a ordem (above= e below=)' : prop === 'along' ? 'o along do osso' : { layer: 'camadas', light: 'luzes', box: 'caixas' }[tgt.kind]}: ela muda só a pose dos ossos e as formas`, 'warn');
      }
      if (els && EMIT_STILL.has(prop) && els.every((e) => e.type === 'emitter')) bad(st, a, `o emitter não anima ${prop}=: as partículas ficam com o da linha (ele anima opacity, show, above e below)`, 'warn');
      if (tgt.kind === 'layer' && PIX_KEYS.has(prop)) pixKey(st, a, name, prop);
      if (tgt.kind === 'layer' && prop === 'tint') tintKey(st, a, m.layerMap.get(name));
      if (tgt.kind === 'el' && type === 'color' && (prop === 'inkc' || els.some((e) => !e.closed))) patOnLine(st, a, v, prop === 'inkc' ? 'o contorno' : 'o traço');
      // uma forma ou camada com hidden começa escondida, e key … show=1 a mostra nesta animação (como o at do filme). O
      // que só muda a aparência (opacity=, glow=…) não a mostra: sem um show=1 na animação, avisa (conferido no fim)
      if (prop !== 'show' && HIDE_VISUAL.has(prop) && (tgt.kind === 'el' || tgt.kind === 'layer') && !variantShown.has(name) && (tgt.kind === 'layer' ? ownHidden.has(m.layerMap.get(name)) : els.every((e) => ownHidden.has(e)))) {
        (anim.hiddenUse || (anim.hiddenUse = [])).push({ st, a, name, prop });
      }
      if (prop === 'opacity') zeroOpacity(st, a, name, tgt.kind === 'layer' ? 'layer' : 'el', 'key');
      // above= e below= são a mesma trilha (a ordem): a key seguinte pode trocar uma pela outra
      const tkey = type === 'order' ? `${name}.order` : a.key;
      if (!anim.ptracks.has(tkey)) anim.ptracks.set(tkey, { name, prop: type === 'order' ? 'order' : prop, kind: tgt.kind, type, keys: [], targets: els });
      const tr = anim.ptracks.get(tkey);
      const k = { frame, v, ease };
      const same = tr.keys.findIndex((x) => x.frame === frame);
      if (same >= 0) tr.keys[same] = k; else tr.keys.push(k);
    }
    // anim nome mix=base,ação bones=osso1,osso2 — a base inteira, com os ossos listados (e os filhos deles) vindos
    // da ação. O tempo é o da ação (frames, fps e once), a não ser que a linha do anim diga outro. As keys
    // escritas na própria animação valem por cima.
    function mixAnim(an) {
      const { a, st } = an.mixSpec, A = st.attrs;
      const mm = /^([\w-]+),([\w-]+)$/.exec(a.text), bt = A.get('bones');
      if (!mm || !bt) { bad(st, a, 'use mix=base,ação bones=osso1,osso2 (ex.: mix=walk_right,attack_right bones=braco)'); return; }
      const base = m.animMap.get(mm[1]), over = m.animMap.get(mm[2]), list = bt.text.split(',').filter(Boolean);
      for (const [x, n] of [[base, mm[1]], [over, mm[2]]]) if (!x || x === an || x.mixSpec) { bad(st, a, `animação "${n}" não existe (ou também é um mix)`); return; }
      const miss = list.find((n) => !m.bones.has(n));
      if (miss) { bad(st, bt, `osso "${miss}" não existe`); return; }
      if (!A.has('frames')) an.frames = over.frames;
      if (!A.has('fps')) an.fps = over.fps;
      if (!st.pos.slice(1).some((f) => f.text === 'once' || f.text === 'loop')) an.loop = over.loop;
      an.aliases = [base.name, over.name];
      // os ossos da lista e os filhos deles seguem a ação
      const set = new Set(list);
      for (let grew = true; grew;) { grew = false; for (const b of m.bones.values()) if (b.parent && set.has(b.parent) && !set.has(b.name)) { set.add(b.name); grew = true; } }
      // em que quadro da animação de origem está o quadro f da nova (pelo tempo)
      const at = (src, f) => { const x = (f / an.fps) * src.fps; return src.loop ? ((x % src.frames) + src.frames) % src.frames : Math.min(x, src.frames); };
      const lerpV = (s) => s.a.v.map((x, k) => x + (s.b.v[k] - x) * s.t);
      // os ossos que, no fim do loop, não voltam para onde estavam no começo (de qual animação vieram)
      const jumps = new Map();
      for (const b of m.bones.values()) {
        if (an.tracks.has(b.name)) continue;
        const src = set.has(b.name) ? over : base, tr = src.tracks.get(b.name);
        if (!tr) continue;
        const keys = [];
        for (let f = 0; f <= an.frames; f++) keys.push({ frame: f, v: lerpV(W.geom.segment(tr, at(src, f), src.frames, src.loop)), ease: 'linear' });
        an.tracks.set(b.name, keys);
        // dx,dy e rot com mais de meio pixel ou meio grau de diferença, ou a escala com mais de 1%
        const v0 = keys[0].v, v1 = keys[an.frames].v;
        if (v0.some((x, k) => Math.abs(v1[k] - x) > (k < 3 ? 0.5 : 0.01))) { if (!jumps.has(src)) jumps.set(src, []); jumps.get(src).push(b.name); }
      }
      // num loop, o tempo do mix tem de fechar o ciclo de onde os ossos vêm; senão eles pulam de volta ao recomeçar
      if (an.loop && jumps.size) {
        const [src, names] = [...jumps][0], sec = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',');
        const sd = src.frames / src.fps, nf = sd * an.fps, ex = Math.abs(nf - Math.round(nf)) < 1e-6 ? `frames=${Math.round(nf)} fps=${an.fps}` : `frames=${src.frames} fps=${src.fps}`;
        const who = names.length > 2 ? `${names.slice(0, 2).join(', ')} e mais ${names.length - 2} ossos` : names.join(' e ');
        bad(st, A.get('frames') || A.get('fps') || a, `o loop de "${an.name}" (${sec(an.frames / an.fps)} s) recomeça no meio de "${src.name}" (${sec(sd)} s): ${who} ${names.length > 1 ? 'pulam' : 'pula'} de volta. Use um tempo que feche o ciclo de "${src.name}" (ou um múltiplo dele), como ${ex}`, 'warn');
      }
      // propriedades: da ação o que é dos ossos dela (formas presas a eles, caixas, o caminho); o resto da base
      const ownsOver = (tr) => (tr.kind === 'el' ? tr.targets.some((e) => e.bone && set.has(e.bone)) : tr.kind === 'box' ? (m.boxes.get(tr.name).bone && set.has(m.boxes.get(tr.name).bone)) || (m.boxes.get(tr.name).only || []).includes(over.name) : tr.kind === 'bone' ? set.has(tr.name) : false);
      for (const key of new Set([...base.ptracks.keys(), ...over.ptracks.keys()])) {
        if (an.ptracks.has(key)) continue;
        const to = over.ptracks.get(key), tb = base.ptracks.get(key);
        const [src, tr] = to && (ownsOver(to) || !tb) ? [over, to] : [base, tb];
        let keys;
        if (tr.type === 'shape') {
          // morph: as keys de origem, no tempo novo (a base se repete)
          keys = [];
          const period = (src.frames / src.fps) * an.fps, reps = src === base && src.loop ? Math.ceil(an.frames / period) + 1 : 1;
          for (let c = 0; c < reps; c++) for (const k of tr.keys) { const f = Math.round((k.frame / src.fps) * an.fps + c * period); if (f <= an.frames) keys.push(Object.assign({}, k, { frame: f })); }
          keys = keys.filter((k, i) => !keys.slice(i + 1).some((o) => o.frame === k.frame));
        } else {
          keys = [];
          for (let f = 0; f <= an.frames; f++) {
            const s = W.geom.segment(tr.keys, at(src, f), src.frames, src.loop);
            let v;
            if (tr.type === 'color') v = typeof s.a.v === 'string' && typeof s.b.v === 'string' ? W.geom.lerpColor(s.a.v, s.b.v, s.t) : s.t < 1 ? s.a.v : s.b.v;
            else if (tr.type === 'step' || tr.type === 'order') v = s.a.v;
            else v = s.a.v + (s.b.v - s.a.v) * s.t;
            keys.push({ frame: f, v, ease: 'linear' });
          }
        }
        an.ptracks.set(key, Object.assign({}, tr, { keys }));
      }
      // eventos: os da ação e os da base (passos), no tempo novo
      for (const [src, own] of [[over, true], [base, false]]) {
        const period = (src.frames / src.fps) * an.fps, reps = !own && src.loop ? Math.ceil(an.frames / period) : 1;
        for (let c = 0; c < reps; c++) for (const e of src.events) { const f = Math.round((e.frame / src.fps) * an.fps + c * period); if (f < an.frames) an.events.push(Object.assign({}, e, { frame: f })); }
      }
      an.events.sort((p, q) => p.frame - q.frame);
    }

    // anim nome blend=a,b [frames=9] — a mistura de duas poses: o quadro 0 é o quadro 0 de "a", o último é o
    // quadro 0 de "b", e os do meio ficam entre as duas (duas key, linear). No Godot, misturar("nome", valor)
    // mostra o quadro do valor (0 = a, 1 = b). Feita antes das vistas: com elas, cada vista ganha a sua mistura.
    // As key escritas na própria animação valem por cima (o osso ou a propriedade que ela já tem fica como está).
    function blendAnim(an) {
      const { a, st } = an.blendSpec;
      const mm = /^([\w-]+),([\w-]+)$/.exec(a.text);
      if (!mm) { bad(st, a, 'use blend=a,b com o nome de duas animações (ex.: blend=mira_baixo,mira_cima)'); return; }
      const A0 = m.animMap.get(mm[1]), B0 = m.animMap.get(mm[2]);
      for (const [x, n] of [[A0, mm[1]], [B0, mm[2]]]) if (!x || x === an || x.blendSpec || x.mixSpec || x.transSpec) { bad(st, a, `blend=: animação "${n}" não existe (ou também é uma mistura; use animações com key)`); return; }
      if (an.frames < 2) { bad(st, st.attrs.get('frames') || a, 'blend= precisa de frames=2 ou mais (o primeiro quadro é uma pose, o último é a outra)'); return; }
      const L = an.frames - 1, lerpV = (s) => s.a.v.map((x, k) => x + (s.b.v[k] - x) * s.t);
      const first = (src, tr) => lerpV(W.geom.segment(tr.slice().sort((p, q) => p.frame - q.frame), 0, src.frames, src.loop));
      for (const name of new Set([...A0.tracks.keys(), ...B0.tracks.keys()])) {
        if (an.tracks.has(name)) continue;
        const va = A0.tracks.has(name) ? first(A0, A0.tracks.get(name)) : [0, 0, 0, 1, 1];
        const vb = B0.tracks.has(name) ? first(B0, B0.tracks.get(name)) : [0, 0, 0, 1, 1];
        an.tracks.set(name, [{ frame: 0, v: va, ease: 'linear' }, { frame: L, v: vb, ease: 'linear' }]);
      }
      const val = (src, tr) => {
        const s = W.geom.segment(tr.keys.slice().sort((p, q) => p.frame - q.frame), 0, src.frames, src.loop);
        if (tr.type === 'color') return typeof s.a.v === 'string' && typeof s.b.v === 'string' ? W.geom.lerpColor(s.a.v, s.b.v, s.t) : s.t < 1 ? s.a.v : s.b.v;
        if (tr.type === 'step' || tr.type === 'order' || typeof s.a.v !== 'number') return s.a.v;
        return s.a.v + (s.b.v - s.a.v) * s.t;
      };
      const one = [];
      for (const key of new Set([...A0.ptracks.keys(), ...B0.ptracks.keys()])) {
        if (an.ptracks.has(key)) continue;
        const ta = A0.ptracks.get(key), tb = B0.ptracks.get(key);
        if (!ta || !tb) { one.push([key, ta ? B0.name : A0.name]); continue; }
        an.ptracks.set(key, Object.assign({}, ta, { keys: [{ frame: 0, v: val(A0, ta), ease: 'linear' }, { frame: L, v: val(B0, tb), ease: 'linear' }] }));
      }
      if (one.length) bad(st, a, `blend=: ${one[0][0]}= só muda numa das duas; escreva o valor também em ${one[0][1]} (key 0 ${one[0][0]}=…), para a mistura saber de onde partir${one.length > 1 ? ` (e mais ${one.length - 1})` : ''}`, 'warn');
      an.aliases = [A0.name, B0.name];
    }

    // anim nome from=a to=b frames=4 every=2 — a transição para a sprite sheet: o Weasel gera as peças, cada uma
    // partindo de um quadro de "a" (a cada every= quadros num loop; o último quadro num once) e chegando no
    // primeiro quadro de "b" em frames= quadros, no fps de "a". A linha não vira animação: as peças entram no
    // lugar dela, com o nome nome_quadro (nome_0, nome_2…) e, com direções, nome_0_right. Elas tocam uma vez.
    // Com turn no fim da linha, a peça é uma virada: as partes da vista de "a" viram as da vista de "b" por morph
    // (as camadas de cada vista, pelo only=). pairs=parte_a->parte_b casa à mão; born=parte->outra diz onde nasce (ou
    // some) uma parte que só existe numa das vistas: outra é uma parte da outra vista.
    const TRANS_DIRS = ['_down_right', '_down_left', '_up_right', '_up_left', '_right', '_left', '_down', '_up'];
    // as partes (com nome) de cada vista: as formas das camadas que aparecem na animação
    function viewNames(an) {
      const out = new Set();
      for (const L of m.layers) {
        if (L.hidden || (L.only && !(L.only.includes(an.name) || (an.aliases && an.aliases.some((n) => L.only.includes(n)))))) continue;
        for (const it of L.items) if (it.el.name && !it.el.hidden) out.add(it.el.name);
      }
      return out;
    }
    function turnSpec(st, pairs) {
      const A = st.attrs, spec = { pairs: [], born: [] };
      for (const k of ['pairs', 'born']) {
        const a = A.get(k);
        if (!a) continue;
        for (const p of a.text.split(',').map((x) => x.trim()).filter(Boolean)) {
          const ab = p.split('->');
          if (ab.length !== 2 || !IDENT.test(ab[0]) || !IDENT.test(ab[1])) { bad(st, a, `${k}= leva pares parte->parte separados por vírgula (ex.: ${k === 'pairs' ? 'pairs=olhoL->olhoE' : 'born=olhoD->cabecaL'})`); continue; }
          spec[k].push(ab);
        }
      }
      const said = new Set();
      const say = (a, msg) => { if (!said.has(msg)) { said.add(msg); bad(st, a, msg); } };
      for (const [from, to] of pairs) {
        const NA = viewNames(from), NB = viewNames(to);
        for (const [x, y] of spec.pairs) {
          if (!NA.has(x)) say(A.get('pairs'), `a parte "${x}" não aparece em ${from.name}`);
          if (!NB.has(y)) say(A.get('pairs'), `a parte "${y}" não aparece em ${to.name}`);
        }
        for (const [x, y] of spec.born) {
          const inA = NA.has(x), inB = NB.has(x);
          if (inA && inB) say(A.get('born'), `a parte "${x}" aparece em ${from.name} e em ${to.name}: born= é para uma parte que só existe numa das vistas (para casar, use pairs=)`);
          else if (!inA && !inB) say(A.get('born'), `a parte "${x}" não aparece em ${from.name} nem em ${to.name}`);
          else if (!(inA ? NB : NA).has(y)) say(A.get('born'), `a parte "${y}" não aparece em ${inA ? to.name : from.name} (born=${x}->${y}: ${y} é uma parte da outra vista)`);
        }
      }
      return spec;
    }
    function transAnims() {
      const out = [];
      const real = (n) => { const x = m.animMap.get(n); return x && !x.transSpec ? x : null; };
      const dirOf = (n) => TRANS_DIRS.find((d) => n.endsWith(d) && n.length > d.length) || '';
      for (const an of m.anims) {
        if (!an.transSpec) { out.push(an); continue; }
        const { st } = an.transSpec, A = st.attrs, fa = A.get('from'), ta = A.get('to');
        if (!fa || !ta) { bad(st, fa || ta, 'a transição precisa de from= e to= (ex.: anim para_galope from=galope to=pisca)'); continue; }
        if (an.tracks.size || an.ptracks.size || an.events.length) err(st.line, `a transição "${an.name}" é gerada: as key e os event vão nas animações de from= e to=`, st.pos[0].from, st.pos[0].to);
        if (st.pos.slice(1).some((f) => f.text === 'loop')) bad(st, null, 'as peças de uma transição tocam uma vez (sem loop)', 'warn');
        // os pares (de, para, direção): o nome exato ou, sem ele, cada direção que o from= tenha
        const pairs = [];
        if (real(fa.text)) pairs.push([real(fa.text), real(ta.text), dirOf(fa.text)]);
        else for (const x of m.anims) { const d = dirOf(x.name); if (d && x.name === fa.text + d && !x.transSpec) pairs.push([x, real(ta.text + d) || real(ta.text), d]); }
        if (!pairs.length) { bad(st, fa, `animação "${fa.text}" não existe (nem com direção, como ${fa.text}_right)`); continue; }
        if (real(fa.text) && !pairs[0][1]) { bad(st, ta, `animação "${ta.text}" não existe`); continue; }
        // uma direção do from= sem o to= dela (nem o to= sem direção) fica sem peças
        const lost = pairs.filter((p) => !p[1]);
        if (lost.length === pairs.length) { bad(st, ta, `animação "${ta.text}${lost[0][2]}" não existe (nem "${ta.text}")`); continue; }
        if (lost.length) bad(st, ta, `${lost.map((p) => p[0].name).join(', ')} fica${lost.length > 1 ? 'm' : ''} sem peças: não há ${lost.map((p) => `"${ta.text}${p[2]}"`).join(', ')} (nem "${ta.text}")`, 'warn');
        for (const p of lost) pairs.splice(pairs.indexOf(p), 1);
        if (pairs.some((p) => p[0].blendOf || p[1].blendOf)) { bad(st, fa, 'from= e to= precisam ser animações do arquivo, não peças de outra transição'); continue; }
        const frames = A.has('frames') ? an.frames : 4, every = A.has('every') ? Math.round(number(st, A.get('every'), 2, 1, 600)) : 2;
        const turn = st.pos.slice(1).some((f) => f.text === 'turn') ? turnSpec(st, pairs) : null;
        if (!turn) for (const k of ['pairs', 'born']) if (A.has(k)) bad(st, A.get(k), `${k}= só vale numa virada: ponha turn no fim da linha`, 'warn');
        for (const [from, to, d] of pairs) {
          const starts = [];
          if (from.loop || A.has('every')) for (let s = 0; s < from.frames; s += every) starts.push(s);
          if (!from.loop && !starts.includes(from.frames - 1)) starts.push(from.frames - 1);
          for (const s of starts) {
            const name = `${an.name}_${s}${d}`;
            if (m.animMap.has(name) && m.animMap.get(name) !== an) { err(st.line, `a peça "${name}" já é o nome de uma animação: dê outro nome à transição`, st.pos[0].from, st.pos[0].to); continue; }
            const piece = { name, line: an.line, frames, fps: A.has('fps') ? an.fps : from.fps, loop: false, tracks: new Map(), ptracks: new Map(), events: [], blendOf: { from, to, start: s, turn }, trans: an.name };
            m.animMap.set(name, piece);
            out.push(piece);
          }
        }
      }
      for (const an of m.anims) if (an.transSpec && m.animMap.get(an.name) === an) m.animMap.delete(an.name);
      m.anims.length = 0;
      m.anims.push(...out);
    }

    // o ease= da key e do at: um nome (smooth, linear, in, out, step, back) ou a curva com quatro números, como no
    // cubic-bezier do CSS (ease=0.6,0,0.2,1; docs/planos/curvas-sob-medida.md). Devolve o nome que a tabela EASE conhece,
    // ou o de antes (com o erro)
    function easeOf(st, a, before) {
      if (W.geom.EASE_NAMES.includes(a.text)) return a.text;
      const c = W.geom.easeFrom(a.text);
      if (c && c.key) return c.key;
      bad(st, a, c && c.err ? c.err : `ease desconhecido "${a.text}" (use ${W.geom.EASE_NAMES.join(', ')}, ou quatro números como no cubic-bezier do CSS: ease=0.6,0,0.2,1)`);
      return before;
    }
    // key/at forma.opacity= (ou camada.opacity=): a transparência da key multiplica a opacity= da linha. Com opacity=0
    // na linha, a conta dá sempre 0, e a forma nunca aparece (docs/planos/filme-longo-lenda-homens-sombras.md, item 2).
    // Um aviso por nome (a lista fica na função: a key é lida antes desta linha)
    function zeroOpacity(st, a, name, kind, word) {
      const zeroSaid = zeroOpacity.said || (zeroOpacity.said = new Set());
      if (zeroSaid.has(`${kind}:${name}`)) return;
      const ly = kind === 'layer' ? m.layerMap.get(name) : null, els = kind === 'el' ? m.named.get(name) || [] : [];
      if (!(ly ? ly.opacity === 0 : els.length && els.every((e) => e.opacity === 0))) return;
      zeroSaid.add(`${kind}:${name}`);
      const what = ly ? `a camada ${name} tem opacity=0 na linha layer` : `a forma ${name} tem opacity=0 na linha dela`;
      const start = word === 'key' ? `key 0 ${name}.opacity=0` : `at 0s ${name}.opacity=0`;
      bad(st, a, `${what}, e ${word === 'key' ? 'a key' : 'o at'} muda a opacity: as duas se multiplicam, e ela nunca aparece. Tire o opacity=0 da linha e comece invisível com ${start}`, 'warn');
    }
    // key/at camada.tint=: muda só o quanto; a cor vem do tint=cor,quanto da própria camada
    // key camada.outline=: a cor e a folga vêm da linha
    function pixKey(st, a, name, prop) {
      const Ly = m.layerMap.get(name), fx = Ly ? Ly.fx : m.finish.fx;
      if (!(fx && fx[prop] !== undefined)) bad(st, a, `${Ly ? `a camada "${name}"` : 'o finish'} não tem ${prop}=: escreva ${prop}= na linha ${Ly ? 'layer' : 'finish'} (${PIX_KEYS.get(prop)}), e a key muda só o número`, 'warn');
      if (!Ly && fx && fx[prop] === undefined) return;
      if (!Ly && !fx) m.finish.fx = {};
    }
    function tintKey(st, a, Ly) {
      if (!(Ly.fx && Ly.fx.tintc)) bad(st, a, `a camada "${Ly.name}" não tem tint=cor,quanto: sem a cor, ${a.key}= não pinta nada`, 'warn');
    }

    // key forma.above=outra / below=outra (ou camada.above=outra_camada); none volta para a ordem do arquivo
    function orderOf(st, a, kind, name, els, rel) {
      const t = a.text;
      if (t === 'none') return null;
      if (t === name) { bad(st, a, `${rel}= precisa de outra ${kind === 'layer' ? 'camada' : 'forma'}`); return undefined; }
      if (kind === 'layer') {
        if (!m.layerMap.has(t)) { bad(st, a, `camada "${t}" não existe`); return undefined; }
        return { rel, target: t };
      }
      const others = m.named.get(t);
      if (!others) { bad(st, a, `forma "${t}" não existe`); return undefined; }
      if (!els.every((e) => others.some((o) => o.layer === e.layer))) { bad(st, a, `"${t}" não está na mesma camada que "${name}" (para trocar camadas inteiras, use os nomes das camadas)`); return undefined; }
      return { rel, target: t };
    }
    for (const an of m.anims) {
      for (const tr of an.tracks.values()) tr.sort((p, q) => p.frame - q.frame);
      for (const tr of an.ptracks.values()) tr.keys.sort((p, q) => p.frame - q.frame);
      // opacity= e os efeitos numa peça com hidden: só valem se a animação a mostra (key … show=1)
      for (const u of an.hiddenUse || []) {
        const tr = an.ptracks.get(`${u.name}.show`);
        if (!tr || !tr.keys.some((k) => k.v === 1)) bad(u.st, u.a, `"${u.name}" tem hidden e não aparece em ${an.name}: ${u.prop}= não muda isso (para ela aparecer, ponha key … ${u.name}.show=1)`, 'warn');
      }
      delete an.hiddenUse;
    }
    for (const an of m.anims) if (an.blendSpec) blendAnim(an);
    // três vistas: cada animação sem direção vira uma por vista (walk → walk_down, walk_right…)
    if (viewsOn && !isFilm) W.views.build(m, { warn: (line, msg) => { const r = m.byLine.get(line), t = r && r.st && r.st.cmdTok; err(line, msg, t ? t.from : 0, t ? t.to : 0, 'warn'); } });
    else if (m.viewsSpec) err(m.viewsSpec.line, 'views não muda nada sem camadas com view= (layer frente view=down)', 0, 0, 'warn');
    if (!viewsOn || isFilm) for (const an of m.anims) if (an.viewKeys) for (const vk of an.viewKeys.values()) bad(vk.st, vk.a, 'key … view= vale num arquivo com vistas (layer … view=down): aqui, ela não faz nada', 'warn');
    if (!viewsOn || isFilm) for (const an of m.anims) if (an.ground) { const r = m.byLine.get(an.line), t = r && r.st && r.st.cmdTok; err(an.line, `ground vale nas três vistas (camadas com view=), onde o Weasel mede o pé no chão: em ${an.name}, nada muda`, t ? t.from : 0, t ? t.to : 0, 'warn'); }
    if (!isFilm) solidDirs();
    if (m.art && FLAT_ART.has(m.art.style)) for (const Ly of m.layers) if (Ly.solid) { const r = m.byLine.get(Ly.line), t = r && r.st && r.st.cmdTok; err(Ly.line, `o estilo ${m.art.style} pinta forma por forma e não vê o volume dos sólidos: cada peça sai chapada (com volume: pixel, comic, manga, halftone, riso, toon, engraving…)`, t ? t.from : 0, t ? t.to : 0, 'warn'); break; }
    for (const an of m.anims) if (an.mixSpec) mixAnim(an);
    if (m.anims.some((an) => an.transSpec)) transAnims();
    for (const an of m.anims) {
      for (const tr of an.tracks.values()) tr.sort((p, q) => p.frame - q.frame);
      for (const tr of an.ptracks.values()) tr.keys.sort((p, q) => p.frame - q.frame);
      an.events.sort((p, q) => p.frame - q.frame);
    }
    // feet=: os pontos que são os pés (o Weasel mede quanto o personagem anda para eles não escorregarem)
    for (const an of m.anims) {
      if (!an.feetSpec) continue;
      const { a, st } = an.feetSpec;
      an.feet = [];
      for (const n of a.text.split(',').filter(Boolean)) {
        if (!m.points.has(n)) bad(st, a, `ponto "${n}" não existe (feet= leva os nomes dos point que são os pés, separados por vírgula)`, 'warn');
        else if (!an.feet.includes(n)) an.feet.push(n);
      }
    }

    // ---- filme: planos (shot), atores, câmera e o que muda com o tempo (at) ----
    const filmSts = top.filter((s) => s.cmd === 'film');
    const subCache = new Map();
    const round3 = (v) => Math.round(v * 1000) / 1000;
    if (filmSts.length) readFilm(filmSts[0]);
    else for (const st of top) if (FILM_CMDS.has(st.cmd)) err(st.line, `${st.cmd} só vale num filme (comece o arquivo com: film fps=24)`, st.cmdTok.from, st.cmdTok.to);
    // com art, o finish pixel= fica de fora: o pixel art é o art pixel size=
    if ((m.art || (m.film && m.film.hasArt)) && m.finish.pixel > 1) {
      const fst = top.filter((s) => s.cmd === 'finish' && s.attrs.has('pixel')).pop();
      if (fst) bad(fst, fst.attrs.get('pixel'), 'com art, o finish pixel= fica de fora (o pixel art de verdade é art pixel size=)', 'warn');
    }

    // tempo: 2s, 1.5, 500ms, 48f (quadros do filme), 1m30s; com + na frente, conta a partir do at anterior
    function timeOf(st, tok, fps, what) {
      if (!tok) { err(st.line, `falta ${what}`, st.cmdTok.from, st.cmdTok.to); return null; }
      const a = tok.key ? tok : null;
      let t = a ? a.text : tok.text, rel = false;
      if (t[0] === '+') { rel = true; t = t.slice(1); }
      let v;
      const mm = /^(\d+(?:\.\d+)?)m(?:(\d+(?:\.\d+)?)s?)?$/.exec(t);
      if (/ms$/.test(t)) v = num(t.slice(0, -2)) / 1000;
      else if (mm) v = parseFloat(mm[1]) * 60 + (mm[2] ? parseFloat(mm[2]) : 0);
      else if (/f$/.test(t)) v = num(t.slice(0, -1)) / fps;
      else if (/s$/.test(t)) v = num(t.slice(0, -1));
      else v = num(t);
      if (isNaN(v) || v < 0) {
        err(st.line, `tempo inválido "${t}" (use 2s, 1.5s, 48f, 1m30s${a ? '' : ' ou +1s'})`, a ? a.vfrom : tok.from, tok.to);
        return null;
      }
      return { v, rel };
    }

    // Arquivo usado como ator (ou cena): lido como um desenho à parte, com o próprio canvas e ossos.
    function loadSub(st, tok, file, variant, asFilm) {
      const key = `${file}\n${variant || ''}\n${asFilm ? 'cena' : 'ator'}`;
      if (subCache.has(key)) return subCache.get(key);
      let res = null;
      const chain = opts.chain || [X.mainFile];
      if (!opts.resolve) err(st.line, 'aqui não dá para abrir outros arquivos', tok.from, tok.to);
      else if (chain.includes(file)) err(st.line, `arquivos em ciclo: ${[...chain, file].join(' → ')}`, tok.from, tok.to);
      else if (chain.length > 8) err(st.line, 'arquivos demais um dentro do outro', tok.from, tok.to);
      else {
        const src = opts.resolve(file, L[st.line].file);
        if (src === null || src === undefined) err(st.line, `não achei o arquivo "${file}"`, tok.from, tok.to);
        else {
          const saved = scope;
          res = parse(src, { file, resolve: opts.resolve, variant: variant || null, chain: [...chain, file] });
          scope = saved;
          const es = res.errors.filter((e) => e.level === 'error');
          if (es.length) err(st.line, `${file}:${es[0].line + 1}: ${es[0].msg}${es.length > 1 ? ` (e mais ${es.length - 1} erro${es.length > 2 ? 's' : ''})` : ''}`, tok.from, tok.to);
          if (asFilm && !res.film) { err(st.line, `"${file}" não é um filme (falta a linha film)`, tok.from, tok.to); res = null; } else if (!asFilm && res.film) { err(st.line, `"${file}" é um filme: para juntar filmes use scene "${file}"`, tok.from, tok.to); res = null; }
        }
      }
      subCache.set(key, res);
      return res;
    }

    // Um diagrama do Wombat como ator (actor loja "loja.wombat" x,y): um desenho do tamanho do diagrama, com uma
    // camada só ("diagrama") que pinta o SVG que o Wombat fez (layer.picture; js/scene.js, drawPicture). O SVG vem de
    // opts.media.diagram (na linha de comando, cli/diagrama.js; no editor, o servidor com --dir). Um erro no diagrama é
    // erro no filme, e os avisos do Wombat viram avisos.
    function loadDiagram(st, tok, file) {
      const key = `${file}\n\ndiagrama`;
      if (subCache.has(key)) return subCache.get(key);
      const md = opts.media && opts.media.diagram;
      const d = md ? md(file, L[st.line].file) : null;
      let res = null;
      if (d && d.error) err(st.line, d.error, tok.from, tok.to);
      else if (!d) err(st.line, md && md.hint ? md.hint(file) : `não achei o diagrama "${file}"`, tok.from, tok.to, 'warn');
      else {
        const saved = scope;
        res = parse(`canvas ${d.w} ${d.h}\nlayer diagrama`, { file });
        scope = saved;
        res.layers[0].picture = { svg: d.svg, w: d.w, h: d.h, file };
        res.diagram = { file, w: d.w, h: d.h };
        for (const w of d.warnings || []) err(st.line, `aviso do Wombat: ${w}`, tok.from, tok.to, 'warn');
      }
      subCache.set(key, res);
      return res;
    }

    function readActor(st, F) {
      const A = st.attrs;
      const name = ident(st, st.pos[0], 'do ator');
      if (!name) return null;
      if (name === 'camera') { err(st.line, '"camera" é reservado; escolha outro nome', st.pos[0].from, st.pos[0].to); return null; }
      const ft = st.pos[1];
      if (!ft || ft.text === '""' || (ft.text[0] !== '"' && /[,{]/.test(ft.text))) { err(st.line, 'use: actor nome "arquivo.weasel" x,y', ft ? ft.from : st.cmdTok.from, ft ? ft.to : st.cmdTok.to); return null; }
      let file = unq(ft.text);
      if (!/\.\w+$/.test(file)) file += '.weasel';
      const model = /\.wombat$/i.test(file) ? loadDiagram(st, ft, file) : loadSub(st, ft, file, null, false);
      const ac = {
        name, file, line: st.line, model, models: new Map([['', model]]),
        x: 0, y: 0, sx: 1, sy: 1, rot: 0, flip: [1, 1], depth: 1, anim: null, speed: 1, opacity: 1, variant: '',
        origin: model && model.unity ? model.unity.root.slice() : [0, 0], order: 0, hide: null,
        screen: false, bg: false, show: true, unlit: false, front: false,
      };
      const rec = info(st, { actor: ac });
      let posTok = null;
      for (const t of st.pos.slice(2)) {
        if (FLAGS.actor.includes(t.text)) { if (t.text === 'hidden') ac.show = false; else ac[t.text] = true; } else if (!posTok && (t.text.includes(',') || t.text.includes('{'))) posTok = t;
        else err(st.line, `opção desconhecida "${t.text}" (use ${FLAGS.actor.join(', ')})`, t.from, t.to, 'warn');
      }
      if (posTok) {
        const v = posPair(st, posTok, 'a posição', [0, 0]);
        ac.x = v[0]; ac.y = v[1];
        rec.handles.push({ kind: 'pos', actor: name, x: ac.x, y: ac.y, from: posTok.from, to: posTok.to, fixed: posTok.text.includes('{') });
      }
      if (A.has('scale')) { const v = list(st, A.get('scale'), 1, 2, [1]); ac.sx = v[0]; ac.sy = v.length > 1 ? v[1] : v[0]; }
      if (A.has('rot')) ac.rot = number(st, A.get('rot'), 0);
      if (A.has('flip')) { const f = flipOf(st, A.get('flip')); if (f) ac.flip = f; }
      if (A.has('depth')) ac.depth = number(st, A.get('depth'), 1, 0.05, 1000);
      // speed=auto: a animação acompanha o quanto o ator anda (a passada do feet=); conferido no fim do shot
      if (A.has('speed')) { const a = A.get('speed'); if (a.text === 'auto') { ac.speed = 'auto'; ac.speedTok = [a.from, a.to]; } else ac.speed = speedNum(st, a); }
      if (A.has('opacity')) ac.opacity = number(st, A.get('opacity'), 1, 0, 1);
      if (A.has('origin')) ac.origin = pair(st, A.get('origin'), ac.origin);
      if (A.has('variant')) { const v = variantOf(st, A.get('variant'), ac); if (v !== null) ac.variant = v; }
      if (A.has('anim')) { const v = animOf(st, A.get('anim'), ac); if (v !== undefined) ac.anim = v; }
      ac.expr = null;
      if (A.has('expr')) { const v = exprOf(st, A.get('expr'), ac); if (v !== undefined) ac.expr = v; }
      if (A.has('path')) {
        const a = A.get('path'), el = (m.named.get(a.text) || []).find((e) => e.type !== 'text' && e.type !== 'emitter' && !e.limb);
        if (!el) bad(st, a, `path: não achei a linha, traço ou forma "${a.text}" neste filme`);
        else { ac.path = el; ac.turn = true; }
      }
      if (A.has('turn')) ac.turn = A.get('turn').text !== '0';
      if (A.has('hide')) {
        const a = A.get('hide');
        ac.hide = new Set(a.text.split(',').filter(Boolean));
        if (model) for (const n of ac.hide) if (!model.layerMap.has(n)) bad(st, a, `o ator "${name}" não tem a camada "${n}"`, 'warn');
      }
      if (F.names.has(name)) err(st.line, `ator "${name}" já existe`, st.pos[0].from, st.pos[0].to);
      return ac;
    }
    function flipOf(st, a) {
      const f = a.text;
      if (f === 'x') return [-1, 1];
      if (f === 'y') return [1, -1];
      if (f === 'xy') return [-1, -1];
      if (f === 'none' || f === '0') return [1, 1];
      bad(st, a, 'flip= aceita x, y, xy ou none');
      return null;
    }
    function animOf(st, a, ac) {
      if (a.text === 'none') return null;
      if (!ac.model) return undefined;
      if (ac.model.animMap.has(a.text)) return a.text;
      bad(st, a, `o ator "${ac.name}" não tem a animação "${a.text}"${ac.model.anims.length ? ` (tem: ${ac.model.anims.map((x) => x.name).join(', ')})` : ''}`);
      return undefined;
    }
    // expr= de um ator: o nome de uma expressão do arquivo dele (none = nenhuma)
    function exprOf(st, a, ac) {
      if (a.text === 'none') return null;
      if (!ac.model) return undefined;
      if (ac.model.exprs.has(a.text)) return a.text;
      bad(st, a, `o ator "${ac.name}" não tem a expressão "${a.text}"${ac.model.exprs.size ? ` (tem: ${[...ac.model.exprs.keys()].join(', ')})` : ' (crie com expr nome … no arquivo dele)'}`);
      return undefined;
    }
    function variantOf(st, a, ac) {
      const v = a.text === 'none' ? '' : a.text;
      if (!ac.model) return null;
      // a soma a+b (variantes-no-jogo.md, etapa 3): cada parte precisa existir
      const miss = v ? v.split('+').find((x) => !ac.model.variants.includes(x)) : undefined;
      if (v && miss !== undefined) { bad(st, a, `o ator "${ac.name}" não tem a variante "${miss}"${ac.model.variants.length ? ` (tem: ${ac.model.variants.join(', ')})` : ''}`); return null; }
      if (!ac.models.has(v)) ac.models.set(v, loadSub(st, { from: a.vfrom, to: a.to }, ac.file, v, false));
      return v;
    }

    function readCamera(st, cam) {
      const A = st.attrs;
      const rec = info(st, { camera: cam });
      const t = st.pos[0];
      if (t) {
        const v = posPair(st, t, 'a posição da câmera (centro do quadro)', null);
        if (v) { cam.x = v[0]; cam.y = v[1]; rec.handles.push({ kind: 'pos', camera: true, x: v[0], y: v[1], from: t.from, to: t.to, fixed: t.text.includes('{') }); }
        for (const f of st.pos.slice(1)) err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      }
      if (A.has('zoom')) cam.zoom = number(st, A.get('zoom'), 1, 0.01, 100);
      if (A.has('rot')) cam.rot = number(st, A.get('rot'), 0);
      if (A.has('shake')) cam.shake = number(st, A.get('shake'), 0, 0, 1000);
      if (A.has('offset')) cam.offset = pair(st, A.get('offset'), cam.offset);
      if (A.has('lag')) cam.lag = number(st, A.get('lag'), 0, 0, 10);
      if (A.has('fade')) cam.fade = number(st, A.get('fade'), 0, 0, 1);
      if (A.has('fadec')) cam.fadec = plainColor(st, A.get('fadec')) || cam.fadec;
      if (A.has('lens')) cam.lens = number(st, A.get('lens'), 1, 0.01, 100);
      if (A.has('fog')) { const a = A.get('fog'); cam.fog = a.text === 'none' ? null : plainColor(st, a) || cam.fog; }
      if (A.has('haze')) cam.haze = number(st, A.get('haze'), 6, 1.05, 1000);
      if (A.has('follow')) { const a = A.get('follow'); cam.follow = a.text === 'none' ? null : a.text; cam.followAt = { st, a }; }
    }

    function readFilm(fst) {
      for (const st of filmSts.slice(1)) err(st.line, 'film repetido (só um por arquivo)', st.cmdTok.from, st.cmdTok.to);
      const F = {
        fps: 24, dur: null, line: fst.line, names: new Set(),
        actors: [], camera: { x: m.canvas.w / 2, y: m.canvas.h / 2, zoom: 1, rot: 0, shake: 0, follow: null, offset: [0, 0], lag: 0, fade: 0, fadec: '#000000', lens: 1, fog: null, haze: 6 },
        shots: [], seq: [], audios: [], subs: [], marks: [],
        lang: 'pt', burn: false, subsize: null, subc: '#ffffff',
        // art do filme (undefined = não tem; style none = desligado) e art … actor= no começo do filme
        art: undefined, artActors: new Map(), hasArt: false,
      };
      m.film = F;
      if (fst.attrs.has('fps')) F.fps = number(fst, fst.attrs.get('fps'), 24, 1, 120);
      if (fst.attrs.has('lang')) F.lang = fst.attrs.get('lang').text;
      if (fst.attrs.has('subs')) {
        const a = fst.attrs.get('subs');
        if (a.text === 'burn') F.burn = true; else if (a.text !== 'file') bad(fst, a, 'subs= aceita burn (legenda desenhada no vídeo) ou file (só o .srt)');
      }
      if (fst.attrs.has('subsize')) F.subsize = number(fst, fst.attrs.get('subsize'), 48, 6, 400);
      if (fst.attrs.has('subc')) F.subc = plainColor(fst, fst.attrs.get('subc')) || F.subc;
      if (fst.attrs.has('dur')) { const t = timeOf(fst, fst.attrs.get('dur'), F.fps, 'a duração'); if (t) F.dur = t.v; }
      for (const f of fst.pos) err(fst.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      info(fst, { filmSt: F });

      const sequenced = top.some((s) => s.cmd === 'shot' || s.cmd === 'scene');
      const base = (X.mainFile || 'filme').replace(/\.[^.]+$/, '');
      let shot = sequenced ? null : { name: base, line: fst.line, dur: F.dur, implicit: true, actors: [], cam: null, ats: [], tracks: new Map(), audios: [], subs: [], art: undefined, artActors: new Map() };
      if (shot) { F.shots.push(shot); F.seq.push({ kind: 'shot', shot }); }
      let order = 0, seen = false;
      const shotNames = new Set(), artNames = [];
      for (const st of top) {
        if (st.cmd === 'shot') {
          seen = true;
          const name = ident(st, st.pos[0], 'do plano');
          shot = { name: name || '?', line: st.line, dur: null, actors: [], cam: null, ats: [], tracks: new Map(), names: new Set(F.names), audios: [], subs: [], trans: null, art: undefined, artActors: new Map() };
          if (name && shotNames.has(name)) err(st.line, `shot "${name}" já existe`, st.pos[0].from, st.pos[0].to);
          shotNames.add(shot.name);
          shot.cam = Object.assign({}, F.camera, { offset: F.camera.offset.slice() });
          if (st.attrs.has('dur')) { const t = timeOf(st, st.attrs.get('dur'), F.fps, 'a duração'); if (t) shot.dur = Math.max(1 / F.fps, t.v); } else err(st.line, 'falta dur= (ex.: shot abertura dur=4s)', st.cmdTok.from, st.cmdTok.to);
          if (shot.dur === null) shot.dur = 3;
          if (st.attrs.has('in')) shot.trans = transOf(st, st.attrs.get('in'), F.fps, shot.dur);
          for (const f of st.pos.slice(1)) err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
          F.shots.push(shot);
          F.seq.push({ kind: 'shot', shot });
          info(st, { shot });
          continue;
        }
        if (st.cmd === 'scene') {
          const ft = st.pos[0];
          if (!ft) { err(st.line, 'use: scene "arquivo.weasel"', st.cmdTok.from, st.cmdTok.to); continue; }
          let file = unq(ft.text);
          if (!/\.\w+$/.test(file)) file += '.weasel';
          const sub = loadSub(st, ft, file, null, true);
          info(st, { scene: file });
          shot = null;
          seen = true;
          if (sub) F.seq.push({ kind: 'scene', file, model: sub, line: st.line });
          continue;
        }
        if ((st.cmd === 'actor' || st.cmd === 'camera' || st.cmd === 'audio' || st.cmd === 'sub' || st.cmd === 'art') && !shot && seen) {
          err(st.line, `${st.cmd} depois de scene precisa de um shot antes (ou suba para antes do primeiro shot, valendo para todos)`, st.cmdTok.from, st.cmdTok.to);
          continue;
        }
        // art: antes dos shots vale para o filme todo; dentro de um shot, só para ele; com actor=, só para esses atores
        if (st.cmd === 'art') {
          const a = readArt(st);
          info(st, { art: a });
          if (!a) continue;
          const local = shot && !shot.implicit, host = local ? shot : F;
          if (a.actors) {
            for (const n of a.actors) {
              if (host.artActors.has(n)) bad(st, a.actorAt, `"${n}" já tem art ${local ? 'neste shot' : 'no filme'} (vale o da linha ${host.artActors.get(n).line + 1})`, 'warn');
              else host.artActors.set(n, a);
            }
            artNames.push({ st, a, shot: local ? shot : null });
          } else if (host.art !== undefined) err(st.line, `art repetido ${local ? `no shot "${shot.name}"` : 'no filme'} (vale o da linha ${host.art.line + 1})`, st.cmdTok.from, st.cmdTok.to, 'warn');
          else host.art = a;
          continue;
        }
        if (st.cmd === 'actor') {
          const local = shot && !shot.implicit;
          const ac = readActor(st, local ? shot : F);
          if (!ac) continue;
          ac.order = order++;
          (local ? shot : F).names.add(ac.name);
          (local ? shot.actors : F.actors).push(ac);
          continue;
        }
        if (st.cmd === 'camera') {
          readCamera(st, shot && !shot.implicit ? shot.cam : F.camera);
          continue;
        }
        // som e legenda: dentro de um shot, o tempo conta do começo dele; antes dos shots, do começo do filme
        if (st.cmd === 'audio') {
          const local = shot && !shot.implicit;
          const a = readAudio(st, F);
          if (a) (local ? shot : F).audios.push(a);
          continue;
        }
        if (st.cmd === 'sub') {
          readSub(st, F, shot && !shot.implicit ? shot : F);
          continue;
        }
        // mark nome tempo: um momento com nome; num shot, conta do começo dele, fora, do começo do filme
        if (st.cmd === 'mark') {
          const name = ident(st, st.pos[0], 'do marcador');
          if (!name) continue;
          const t = timeOf(st, st.pos[1], F.fps, 'o tempo (ex.: mark trovao 1m12.5s)');
          if (!t) continue;
          if (t.rel) { err(st.line, 'mark não aceita + (use o tempo do marcador)', st.pos[1].from, st.pos[1].to); continue; }
          if (F.marks.some((k) => k.name === name)) err(st.line, `marcador "${name}" já existe`, st.pos[0].from, st.pos[0].to);
          for (const f of st.pos.slice(2)) err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
          const mk = { name, t: t.v, shot: shot && !shot.implicit ? shot : null, line: st.line, abs: t.v };
          F.marks.push(mk);
          info(st, { mark: mk });
          continue;
        }
        if (st.cmd === 'at') {
          if (!shot) { err(st.line, sequenced ? 'at precisa ficar dentro de um shot' : 'at precisa vir depois do film', st.cmdTok.from, st.cmdTok.to); continue; }
          // at trovao+0.3s: o tempo de um marcador (resolvido depois, quando o começo de cada shot é conhecido)
          const mt = st.pos[0] && /^([A-Za-z_]\w*)(?:([+-])(.+))?$/.exec(st.pos[0].text);
          if (mt) {
            let off = 0;
            if (mt[3]) {
              const o = timeOf(st, { key: 'at', text: mt[3], vfrom: st.pos[0].from + mt[1].length + 1, from: st.pos[0].from, to: st.pos[0].to }, F.fps, 'o tempo depois do marcador');
              if (!o) continue;
              off = mt[2] === '-' ? -o.v : o.v;
            }
            shot.ats.push({ st, mark: mt[1], off, tok: st.pos[0], phase: atFlags(st) });
            continue;
          }
          const t = timeOf(st, st.pos[0], F.fps, 'o tempo (ex.: at 2s heroi.pos=400,560)');
          if (!t) continue;
          shot.ats.push({ st, v: t.v, rel: t.rel, phase: atFlags(st) });
        }
      }
      // começo de cada shot no filme (os marcadores dentro de um shot contam dele)
      const framesOf = (F2) => F2.seq.reduce((n, x) => n + (x.kind === 'shot' ? Math.max(1, Math.round((x.shot.dur || 0) * F.fps)) : x.model && x.model.film ? framesOf(x.model.film) : 0), 0);
      let at0 = 0;
      for (const x of F.seq) {
        if (x.kind === 'shot') { x.shot.start = at0 / F.fps; at0 += Math.max(1, Math.round((x.shot.dur || 0) * F.fps)); } else if (x.model && x.model.film) at0 += framesOf(x.model.film);
      }
      const marks = new Map();
      for (const mk of F.marks) { mk.abs = (mk.shot ? mk.shot.start || 0 : 0) + mk.t; marks.set(mk.name, mk); }
      for (const s of F.shots) {
        if (s.implicit) s.cam = F.camera;
        const actors = new Map([...F.actors, ...s.actors].map((a) => [a.name, a]));
        s.actorMap = actors;
        // o tempo de cada at: do marcador, depois do anterior (+) ou o escrito
        let prev = 0;
        for (const x of s.ats) {
          if (x.mark) {
            const mk = marks.get(x.mark);
            if (!mk) { err(x.st.line, `marcador "${x.mark}" não existe (use mark ${x.mark} tempo)`, x.tok.from, x.tok.to); x.t = null; continue; }
            x.t = mk.abs - (s.start || 0) + x.off;
            if (x.t < -1e-9 || (s.dur !== null && x.t > s.dur + 1e-9)) { err(x.st.line, `o marcador "${x.mark}" (${round3(mk.abs + x.off)}s) fica fora do shot "${s.name}"`, x.tok.from, x.tok.to, 'warn'); x.t = null; continue; }
          } else x.t = x.rel ? prev + x.v : x.v;
          prev = x.t;
        }
        s.ats = s.ats.filter((x) => x.t !== null);
        for (const { st, t, phase } of s.ats) readAt(st, t, s, actors, F.fps, phase);
        for (const u of s.hiddenUse || []) if (!s.tracks.has(u.id)) bad(u.st, u.a, `"${u.name}" tem hidden: só aparece com at … ${u.name}.show=1`, 'warn');
        delete s.hiddenUse;
        if (s.implicit && s.dur === null) {
          const last = Math.max(0, ...s.ats.map((x) => x.t), ...(s.morphs || []).map((x) => x.t + x.dur));
          s.dur = last > 0 ? last : 3;
          if (!(last > 0)) err(fst.line, 'falta dur= (ex.: film fps=24 dur=10s) ou shot … dur=; o filme ficou com 3s', fst.cmdTok.from, fst.cmdTok.to, 'warn');
        }
        for (const tr of s.tracks.values()) {
          tr.keys.sort((p, q) => p.t - q.t);
          const over = tr.keys.find((k) => k.t > s.dur + 1e-9);
          if (over) err(over.line, `at ${round3(over.t)}s passa do fim do shot "${s.name}" (dur=${round3(s.dur)}s)`, 0, 2, 'warn');
        }
        // morph=: o ator de chegada fica escondido até o fim da troca (hidden), e cada ator entra numa troca de cada vez
        if (s.morphs) {
          s.morphs.sort((p, q) => p.t - q.t);
          const showAt = (n, tt) => {
            const tr = s.tracks.get(`actor:${n}.show`);
            let v = actors.get(n).show ? 1 : 0;
            for (const k of tr ? tr.keys : []) { if (k.t <= tt + 1e-9) v = k.v; else break; }
            return v;
          };
          const busy = [];
          for (const mo of s.morphs) {
            const w = (msg) => err(mo.line, msg, mo.at[0], mo.at[1], 'warn');
            const clash = busy.find((b) => mo.t < b.t + b.dur - 1e-9 && [b.from, b.to].some((x) => x === mo.from || x === mo.to));
            if (clash) { w(`"${[clash.from, clash.to].includes(mo.from) ? mo.from : mo.to}" já está numa metamorfose até ${round3(clash.t + clash.dur)}s: esta fica de fora`); mo.skip = true; continue; }
            busy.push(mo);
            if (showAt(mo.to, mo.t - 1e-6)) w(`"${mo.to}" já aparece antes da metamorfose: use hidden na linha actor ${mo.to} (ele aparece sozinho no fim dela)`);
            if (!showAt(mo.from, mo.t)) w(`"${mo.from}" está escondido quando a metamorfose começa`);
          }
        }
        // phase: só alinha duas animações em loop (a que estava tocando e a nova); senão a nova começa do quadro 0
        for (const u of s.phaseUse || []) {
          const ac = actors.get(u.actor), tr = s.tracks.get(`actor:${u.actor}.anim`), i = tr ? tr.keys.indexOf(u.k) : -1;
          if (!ac || !ac.model || i < 0) continue;
          const prev = i > 0 ? tr.keys[i - 1].v : ac.anim;
          const A = prev ? ac.model.animMap.get(prev) : null, B = u.k.v ? ac.model.animMap.get(u.k.v) : null;
          const once = [A, B].find((x) => x && !x.loop);
          let msg = null;
          if (!B) msg = 'phase não tem o que alinhar com anim=none';
          else if (!A) msg = `phase: o ator "${u.actor}" não está tocando nenhuma animação antes; "${B.name}" começa do quadro 0`;
          else if (once) msg = once === B ? `phase só alinha animações em loop: "${B.name}" toca uma vez e começa do quadro 0` : `phase só alinha animações em loop: "${A.name}", a de antes, toca uma vez; "${B.name}" começa do quadro 0`;
          if (msg) err(u.k.line, msg, u.tok.from, u.tok.to, 'warn');
        }
        delete s.phaseUse;
        // speed=auto: os trechos em que o ator anda mais rápido que 3× a passada, ou anda com uma animação sem passada
        if (W.film && W.film.autoReport) {
          for (const ac of actors.values()) {
            const r = W.film.autoReport(s, ac);
            if (r) for (const n of r.notes) err(n.line, n.msg + (F.shots.length > 1 ? ` (no shot "${s.name}")` : ''), n.from, n.to, 'warn');
          }
        }
        // câmera seguindo um ator que não existe
        if (s.cam.follow && !actors.has(s.cam.follow) && s.cam.followAt) bad(s.cam.followAt.st, s.cam.followAt.a, `ator "${s.cam.follow}" não existe aqui`);
        for (const a of s.audios) checkLips(a, actors);
      }
      const everyone = new Map([...F.actors, ...F.shots.flatMap((s) => s.actors)].map((a) => [a.name, a]));
      for (const a of F.audios) checkLips(a, everyone);
      // art … actor=: o ator precisa existir ali (no filme todo, contando os das cenas)
      const deep = (F2, out, depth) => {
        for (const a of [...F2.actors, ...F2.shots.flatMap((s) => s.actors)]) out.add(a.name);
        if (depth < 8) for (const x of F2.seq) if (x.model && x.model.film) deep(x.model.film, out, depth + 1);
        return out;
      };
      const allNames = artNames.some((x) => !x.shot) ? deep(F, new Set(), 0) : null;
      for (const { st, a, shot: s } of artNames) {
        for (const n of a.actors) if (!(s ? s.actorMap.has(n) : allNames.has(n))) bad(st, a.actorAt, `ator "${n}" não existe ${s ? `no shot "${s.name}"` : 'no filme'}`, 'warn');
      }
      // o filme tem algum art (dele, de um shot, de um ator ou de uma cena)?
      F.hasArt = (F.art !== undefined && F.art.style !== 'none') || [...F.artActors.values()].some((a) => a.style !== 'none')
        || F.shots.some((s) => (s.art && s.art.style !== 'none') || [...s.artActors.values()].some((a) => a.style !== 'none'))
        || F.seq.some((x) => x.model && x.model.film && x.model.film.hasArt);
      if (F.art && F.art.style !== 'none') m.art = F.art;
      if (sequenced && F.dur !== null) err(fst.line, 'dur= do film só vale sem shot (a duração vem dos shots)', fst.attrs.get('dur').from, fst.attrs.get('dur').to, 'warn');
      if (!F.seq.length) err(fst.line, 'o filme não tem nenhum shot', fst.cmdTok.from, fst.cmdTok.to, 'warn');
      delete F.names;
      for (const s of F.shots) delete s.names;
    }

    // in=fade | in=iris,0.8s: como o plano entra (o plano anterior fica parado no último quadro durante a troca)
    function transOf(st, a, fps, dur) {
      const parts = a.text.split(',');
      const type = parts[0];
      if (!TRANSITIONS.includes(type)) { bad(st, a, `transição desconhecida "${type}" (use ${TRANSITIONS.join(', ')})`); return null; }
      if (parts.length > 2) { bad(st, a, 'use in=tipo,duração (ex.: in=fade,0.5s)'); return null; }
      let d = 0.5;
      if (parts[1]) {
        const off = a.vfrom + type.length + 1;
        const t = timeOf(st, { key: 'in', text: parts[1], vfrom: off, from: off, to: a.to }, fps, 'a duração da transição');
        if (!t) return null;
        if (t.rel) { bad(st, a, 'a duração da transição não aceita +'); return null; }
        d = t.v;
      }
      if (d > dur + 1e-9) { bad(st, a, `a transição (${round3(d)}s) é mais longa que o plano (${round3(dur)}s)`, 'warn'); d = dur; }
      return d > 0 ? { type, dur: d } : null;
    }

    // audio fala1 "voz/fala01.wav" at=1.2s from= dur= vol= lips=ator cues="fala01.json" text="legenda" lang= [loop]
    // a linha camera corta o zoom e a lente em 100, e o lag em 10; o at deixa passar mais, mas avisa
    function camTop(st, a, kind, prop, v) {
      const top = kind === 'camera' && { zoom: 100, lens: 100, lag: 10 }[prop];
      if (top && typeof v === 'number' && v > top) bad(st, a, `${prop}= vai até ${top} na linha camera; no at, passa (aqui vale ${v})`, 'warn');
    }
    function readAudio(st, F) {
      const A = st.attrs;
      const name = ident(st, st.pos[0], 'do som');
      if (!name) return null;
      const ft = st.pos[1];
      if (!ft || /^[\d+{]/.test(ft.text)) { err(st.line, 'use: audio nome "arquivo.wav" at=2s', ft ? ft.from : st.cmdTok.from, ft ? ft.to : st.cmdTok.to); return null; }
      const a = { name, file: unq(ft.text), line: st.line, at: 0, from: 0, dur: null, vol: 1, loop: false, lips: null, lipsAt: null, cues: null, cuesFile: null, text: null, lang: null, media: null };
      for (const f of st.pos.slice(2)) { if (f.text === 'loop') a.loop = true; else err(st.line, `opção desconhecida "${f.text}" (use loop)`, f.from, f.to, 'warn'); }
      for (const k of ['at', 'from', 'dur']) {
        if (!A.has(k)) continue;
        const t = timeOf(st, A.get(k), F.fps, k);
        if (t && t.rel) bad(st, A.get(k), `${k}=+… no audio conta do começo ${k === 'at' ? 'do filme' : 'do som'}, não de um tempo anterior: o + não muda nada`, 'warn');
        if (t) a[k] = t.v;
      }
      if (A.has('vol')) a.vol = number(st, A.get('vol'), 1, 0, 4);
      if (A.has('lips')) { a.lips = A.get('lips').text; a.lipsAt = { st, a: A.get('lips') }; }
      if (A.has('text')) a.text = unq(A.get('text').text).replace(/\\n/g, '\n');
      if (A.has('lang')) a.lang = A.get('lang').text;
      if (opts.media) {
        a.media = opts.media(a.file, L[st.line].file);
        const isFerret = /\.ferret$/i.test(a.file);
        // a trilha do Ferret: um erro na música (ou o Ferret que falta) impede o filme
        if (a.media && a.media.error) { err(st.line, a.media.error, ft.from, ft.to); a.media = null; }
        else if (!a.media && isFerret && opts.media.ferretHint) err(st.line, opts.media.ferretHint(a.file), ft.from, ft.to, 'warn');
        else if (!a.media) err(st.line, `não achei o som "${a.file}"`, ft.from, ft.to, 'warn');
        else if (isFerret && a.loop && !a.media.loop) err(st.line, `${a.file} não tem loop= no arrange: o loop repete o arquivo inteiro, com a cauda da sala (para emendar sem buraco, ponha loop= no arrange do Ferret)`, ft.from, ft.to, 'warn');
      }
      if (A.has('cues')) {
        const c = A.get('cues');
        a.cuesFile = unq(c.text);
        const txt = opts.resolve ? opts.resolve(a.cuesFile, L[st.line].file) : null;
        if (txt === null || txt === undefined) bad(st, c, `não achei o arquivo de bocas "${a.cuesFile}"`);
        else { try { a.cues = W.audio.parseCues(txt); } catch (e) { bad(st, c, `${a.cuesFile}: ${e.message}`); } }
      }
      info(st, { audio: a });
      return a;
    }
    // lips= aponta para um ator com boca (mouth); sem cues=, o lip sync automático precisa do .wav
    function checkLips(a, actors) {
      if (!a.lips) return;
      const ac = actors.get(a.lips);
      if (!ac) { bad(a.lipsAt.st, a.lipsAt.a, `ator "${a.lips}" não existe aqui`); return; }
      if (ac.model && !ac.model.mouth) bad(a.lipsAt.st, a.lipsAt.a, `o ator "${a.lips}" não tem boca para o lip sync (falta mouth no arquivo dele)`, 'warn');
      if (!a.cues && a.media && !a.media.mono && !a.media.autoCues) bad(a.lipsAt.st, a.lipsAt.a, 'o lip sync automático precisa de um .wav (ou das bocas do Rhubarb em cues=)', 'warn');
    }
    // sub 2s "texto" dur= lang=   (+0.5s = meio segundo depois do fim da legenda anterior)
    function readSub(st, F, block) {
      const A = st.attrs;
      const t = timeOf(st, st.pos[0], F.fps, 'o tempo (ex.: sub 2s "Olá!")');
      if (!t) return;
      const tx = st.pos[1];
      if (!tx || tx.text[0] !== '"') { err(st.line, 'use: sub 2s "texto" dur=2s', tx ? tx.from : st.cmdTok.from, tx ? tx.to : st.cmdTok.to); return; }
      for (const f of st.pos.slice(2)) err(st.line, `valor solto "${f.text}"`, f.from, f.to, 'warn');
      const text = unq(tx.text).replace(/\\n/g, '\n');
      const prev = block.subs[block.subs.length - 1];
      const s = { t: t.rel ? (prev ? prev.t + prev.dur : 0) + t.v : t.v, dur: Math.min(7, Math.max(1.2, 0.5 + text.length / 15)), text, lang: null, line: st.line };
      if (A.has('dur')) {
        const d = timeOf(st, A.get('dur'), F.fps, 'a duração');
        if (d && d.rel) bad(st, A.get('dur'), 'dur= é quanto tempo a legenda fica (ex.: dur=2s): o + não muda nada', 'warn');
        if (d) s.dur = Math.max(1 / F.fps, d.v);
      }
      if (A.has('lang')) s.lang = A.get('lang').text;
      block.subs.push(s);
      info(st, { sub: s, block });
    }

    // at 2s heroi.anim=trote phase: as palavras soltas depois do tempo; phase (a troca de anim= continua na mesma fase
    // da passada) é a única; devolve o token dela (ou null)
    function atFlags(st) {
      let phase = null;
      for (const f of st.pos.slice(1)) {
        if (f.text === 'phase') phase = f;
        else err(st.line, `valor solto "${f.text}" (use alvo.propriedade=valor)`, f.from, f.to, 'warn');
      }
      return phase;
    }
    // at 2s heroi.pos=900,560 heroi.anim=walk camera.zoom=1.4 ease=out
    function readAt(st, t, shot, actors, fps, phase) {
      let ease = 'smooth';
      if (st.attrs.has('ease')) {
        const a = st.attrs.get('ease');
        ease = easeOf(st, a, ease);
      }
      // blend=0.4s: a troca de anim= desta linha mistura a animação de antes na nova, em vez do corte seco
      let blend = 0, animSeen = false;
      if (st.attrs.has('blend')) {
        const a = st.attrs.get('blend'), b = timeOf(st, a, fps, 'o tempo da mistura');
        if (b && b.rel) bad(st, a, 'blend= é quanto tempo a mistura dura (ex.: blend=0.4s), sem o +');
        else if (b && !(b.v > 0)) bad(st, a, 'blend= precisa de um tempo maior que zero (ex.: blend=0.4s)');
        else if (b) blend = b.v;
      }
      // dur=: quanto tempo dura a metamorfose desta linha (morph=); sem ele, 1s
      let mdur = 1, morphSeen = false;
      if (st.attrs.has('dur')) {
        const a = st.attrs.get('dur'), b = timeOf(st, a, fps, 'o tempo da metamorfose');
        if (b && b.rel) bad(st, a, 'dur= é quanto tempo a metamorfose dura (ex.: dur=1.5s), sem o +');
        else if (b && !(b.v > 0)) bad(st, a, 'dur= precisa de um tempo maior que zero (ex.: dur=1.5s)');
        else if (b) mdur = b.v;
      }
      // in=0.2s: a mudança desta linha começa 0,2 s antes do tempo dela e chega nele (sem in=, ela anda desde o at
      // anterior, ou desde o começo do plano). Vale nos valores que andam aos poucos; os que trocam de uma vez não mudam
      let inDur = 0, slowSeen = false;
      if (st.attrs.has('in')) {
        const a = st.attrs.get('in'), b = timeOf(st, a, fps, 'quanto a mudança dura');
        if (b && b.rel) bad(st, a, 'in= é quanto tempo a mudança dura antes do tempo do at (ex.: in=0.2s), sem o +');
        else if (b && !(b.v > 0)) bad(st, a, 'in= precisa de um tempo maior que zero (ex.: in=0.2s)');
        else if (b) inDur = b.v;
      }
      const rec = info(st, { at: { shot, t } });
      const key = (kind, name, prop, interp, v, a, when) => {
        const id = `${kind}:${name}.${prop}`;
        if (!shot.tracks.has(id)) shot.tracks.set(id, { kind, name, prop, interp, keys: [] });
        const tr = shot.tracks.get(id);
        const k = { t: when === undefined ? t : when, v, ease, line: st.line };
        if (v === 'auto' && a) k.tok = [a.from, a.to];
        if (blend && prop === 'anim') k.blend = blend;
        if (interp !== 'step') { slowSeen = true; if (inDur) k.inDur = inDur; }
        if (phase && prop === 'anim') { k.phase = true; (shot.phaseUse || (shot.phaseUse = [])).push({ k, tok: phase, actor: name }); }
        const same = tr.keys.findIndex((x) => Math.abs(x.t - k.t) < 1e-9);
        if (same >= 0) tr.keys[same] = k; else tr.keys.push(k);
        return a;
      };
      let n = 0;
      for (const a of st.attrs.values()) {
        if (AT_PLAIN.has(a.key)) continue;
        n++;
        const dot = a.key.lastIndexOf('.');
        if (dot <= 0) { bad(st, a, 'use alvo.propriedade=valor (ex.: heroi.pos=400,560 ou camera.zoom=1.5)'); continue; }
        const name = a.key.slice(0, dot), prop = a.key.slice(dot + 1);
        // blend= e phase só reclamam quando a linha não tem nenhum anim= (um ator sem arquivo já tem o erro dele)
        if (prop === 'anim') animSeen = true;
        const ac = actors.get(name);
        let kind, table;
        if (name === 'camera') { kind = 'camera'; table = CAMERA_PROPS; } else if (ac) { kind = 'actor'; table = ACTOR_PROPS; } else if (m.lights.has(name)) { kind = 'light'; table = LIGHT_PROPS; } else if (m.layerMap.has(name)) { kind = 'layer'; table = LAYER_PROPS; } else if (m.named.has(name)) { kind = 'shape'; table = SHAPE_AT_PROPS; } else { bad(st, a, `"${name}" não é ator, camera, luz, camada nem forma deste filme`); continue; }
        const type = table[prop];
        if (type === 'order') { bad(st, a, `${prop}= muda a ordem só numa animação (key), não no at`); continue; }
        // forma ou camada com hidden: só aparece com show=1 (conferido no fim do shot, quando todos os at foram lidos)
        if (type && prop !== 'show' && HIDE_VISUAL.has(prop) && (kind === 'layer' ? m.layerMap.get(name).hidden : kind === 'shape' && m.named.get(name).every((e) => e.hidden))) (shot.hiddenUse || (shot.hiddenUse = [])).push({ st, a, id: `${kind}:${name}.show`, name });
        if (prop === 'opacity' && (kind === 'layer' || kind === 'shape')) zeroOpacity(st, a, name, kind === 'layer' ? 'layer' : 'el', 'at');
        if (kind === 'layer' && PIX_KEYS.has(prop)) pixKey(st, a, name, prop);
        if (kind === 'layer' && prop === 'tint') tintKey(st, a, m.layerMap.get(name));
        if ((kind === 'shape' || kind === 'layer') && (prop === 'yaw' || prop === 'pitch' || prop === 'z')) m.has3d = true;
        if (!type) { bad(st, a, `"${prop}" não muda com at em ${{ camera: 'camera', actor: 'ator', light: 'luz', layer: 'camada', shape: 'forma' }[kind]} (use ${Object.keys(table).filter((k) => table[k] !== 'order').join(', ')})`); continue; }
        switch (type) {
          case 'xy': {
            const v = pair(st, a, null);
            if (!v) break;
            const [px, py] = prop === 'offset' ? ['ox', 'oy'] : ['x', 'y'];
            key(kind, name, px, 'lerp', v[0]);
            key(kind, name, py, 'lerp', v[1]);
            if (prop === 'pos') rec.handles.push({ kind: 'pos', actor: kind === 'actor' ? name : null, camera: kind === 'camera', x: v[0], y: v[1], from: a.vfrom, to: a.to, fixed: a.text.includes('{') });
            break;
          }
          case 'scale': {
            const v = list(st, a, 1, 2, null);
            if (!v) break;
            key(kind, name, 'sx', 'lerp', v[0]);
            key(kind, name, 'sy', 'lerp', v.length > 1 ? v[1] : v[0]);
            break;
          }
          case 'free': key(kind, name, prop, 'lerp', number(st, a, 0)); break;
          case 'num': key(kind, name, prop, 'lerp', number(st, a, 1, 0, 1)); break;
          case 'pos': { const v = number(st, a, 1, 0.01, 1000); camTop(st, a, kind, prop, v); key(kind, name, prop, 'lerp', v); break; }
          case 'stepnum': {
            const v = kind !== 'actor' || prop !== 'speed' ? number(st, a, 1, 0, 100) : a.text === 'auto' ? 'auto' : speedNum(st, a);
            camTop(st, a, kind, prop, v);
            key(kind, name, prop, 'step', v, a);
            break;
          }
          case 'px': key(kind, name, prop, 'lerp', number(st, a, 0, 0, 1000)); break;
          case 'step': {
            const s = a.text.toLowerCase();
            const v = ['1', 'on', 'true', 'sim'].includes(s) ? 1 : ['0', 'off', 'false', 'nao', 'não'].includes(s) ? 0 : null;
            if (v === null) bad(st, a, `${prop}= aceita 1 ou 0`);
            else key(kind, name, prop, 'step', v);
            break;
          }
          case 'color': {
            if (prop === 'fog' && a.text === 'none') { bad(st, a, 'fog=none vale só na linha camera: no at, a névoa troca de cor, mas não some', 'warn'); break; }
            const c = plainColor(st, a);
            if (c) key(kind, name, prop, 'color', c);
            break;
          }
          case 'flip': { const f = flipOf(st, a); if (f) key(kind, name, prop, 'step', f); break; }
          case 'anim': { const v = animOf(st, a, ac); if (v !== undefined) key(kind, name, prop, 'step', v); break; }
          case 'variant': { const v = variantOf(st, a, ac); if (v !== null) key(kind, name, prop, 'step', v); break; }
          case 'expr': { const v = exprOf(st, a, ac); if (v !== undefined) key(kind, name, prop, 'expr', v); break; }
          // morph=: este ator vira outro aos poucos; no fim, este some e o outro aparece (sem outra linha)
          case 'morph': {
            morphSeen = true;
            const to = actors.get(a.text);
            if (!to) { bad(st, a, `ator "${a.text}" não existe aqui`); break; }
            if (to === ac) { bad(st, a, `${name}.morph= precisa de outro ator (ex.: at 5s aranha.morph=jacare)`); break; }
            (shot.morphs || (shot.morphs = [])).push({ from: name, to: a.text, t, dur: mdur, ease, spec: morphSpec(st, ac, to), line: st.line, at: [a.from, a.to] });
            key(kind, name, 'show', 'step', 0, a, t + mdur);
            key(kind, a.text, 'show', 'step', 1, a, t + mdur);
            break;
          }
          case 'actor':
            if (a.text !== 'none' && !actors.has(a.text)) bad(st, a, `ator "${a.text}" não existe aqui`);
            else key(kind, name, prop, 'step', a.text === 'none' ? null : a.text);
            break;
        }
      }
      if (!n) err(st.line, 'at sem mudança (ex.: at 2s heroi.pos=400,560 camera.zoom=1.4)', st.cmdTok.from, st.cmdTok.to);
      else if (blend && !animSeen) bad(st, st.attrs.get('blend'), 'blend= só mistura uma troca de anim= da mesma linha (ex.: at 5s heroi.anim=pula blend=0.4s)', 'warn');
      if (n && phase && !animSeen) err(st.line, 'phase só vale numa troca de anim= da mesma linha (ex.: at 3s capivara.anim=trote phase)', phase.from, phase.to, 'warn');
      if (n && inDur && !slowSeen) bad(st, st.attrs.get('in'), 'in= só muda os valores que andam aos poucos (pos, zoom, expr, cores…); os desta linha trocam de uma vez', 'warn');
      const lone = !morphSeen && ['dur', 'pairs', 'born'].find((k) => st.attrs.has(k));
      if (n && lone) bad(st, st.attrs.get(lone), `${lone}= é da metamorfose: só vale com um morph= na mesma linha (ex.: at 5s aranha.morph=jacare dur=1.5s)`, 'warn');
    }
    // pairs= e born= de uma metamorfose: as partes de cada ator (pairs=parte_de_cá->parte_de_lá; born=parte->de_onde)
    function morphSpec(st, A, B) {
      const at = st.attrs, spec = { pairs: [], born: [] };
      for (const k of ['pairs', 'born']) {
        const a = at.get(k);
        if (!a) continue;
        for (const p of a.text.split(',').map((x) => x.trim()).filter(Boolean)) {
          const ab = p.split('->');
          if (ab.length !== 2 || !IDENT.test(ab[0]) || !IDENT.test(ab[1])) { bad(st, a, `${k}= leva pares parte->parte separados por vírgula (ex.: ${k === 'pairs' ? 'pairs=pata1->rabo' : 'born=rabo->corpo'})`); continue; }
          spec[k].push(ab);
        }
      }
      if (!A.model || !B.model) return spec;
      const NA = A.model.named, NB = B.model.named, said = new Set();
      const say = (a, msg) => { if (!said.has(msg)) { said.add(msg); bad(st, a, msg); } };
      for (const [x, y] of spec.pairs) {
        if (!NA.has(x)) say(at.get('pairs'), `a parte "${x}" não existe em ${A.file} (pairs=${x}->${y}: primeiro a parte de ${A.name}, depois a de ${B.name})`);
        if (!NB.has(y)) say(at.get('pairs'), `a parte "${y}" não existe em ${B.file} (pairs=${x}->${y}: primeiro a parte de ${A.name}, depois a de ${B.name})`);
      }
      // born=x->y: x nasce de y (x de B, y de A) ou some em y (x de A, y de B)
      for (const [x, y] of spec.born) {
        if ((NB.has(x) && NA.has(y)) || (NA.has(x) && NB.has(y))) continue;
        if (!NA.has(x) && !NB.has(x)) say(at.get('born'), `a parte "${x}" não existe em ${A.file} nem em ${B.file}`);
        else say(at.get('born'), `a parte "${y}" não existe em ${NB.has(x) ? A.file : B.file} (born=${x}->${y}: ${y} é uma parte do outro ator)`);
      }
      return spec;
    }

    // ---- prévia de um def (o editor, com o cursor dentro dele): uma cópia em 0,0, com as variáveis do painel ----
    // As formas ficam fora do desenho (m.preview), as alças das linhas do def passam a ser as dela e os erros só
    // dela (de um valor escolhido no painel) vão para m.preview.errors.
    const pvDef = opts.preview && defs.get(opts.preview.def);
    if (pvDef) buildPreview(pvDef, opts.preview.params || {});
    function buildPreview(def, params) {
      const e0 = errors.length, uses = [...defs.values()].map((d) => [d, d.uses]);
      const layer = { name: '(prévia)', line: -1, items: [], guide: false, hidden: false, clip: null, cut: null, only: null, opacity: 1, blend: 'source-over', shade: 0.5, implicit: true };
      const pv = { def: def.name, line: def.st.line, elements: [], named: new Map(), layer, params: [], errors: [], model: null };
      const ctx = { xf: null, over: new Map(), vars: new Map(globals), bone: null, cloth: null, opacity: 1, inst: ++instCount, zu: 0, boardXf: null, preview: true };
      const kindOf = (t) => {
        const v = unq(t), p = m.palette.get(v);
        if (!isNaN(num(v)) || typeof p === 'number') return 'num';
        if (m.gradients.has(v) || (p && p.kind === 'grad')) return 'grad';
        if (m.patterns.has(v) || (p && p.kind === 'pat')) return 'pattern';
        return 'color';
      };
      for (const a of def.st.attrs.values()) {
        const has = Object.prototype.hasOwnProperty.call(params, a.key), text = has ? String(params[a.key]) : a.text;
        applyParam(def.st, has ? Object.assign({}, a, { text }) : a, ctx, ROOT, def);
        const kind = kindOf(a.text), c = ctx.over.get(a.key);
        pv.params.push({ key: a.key, def: a.text, text, kind, changed: has && text !== a.text, value: kind === 'num' ? ctx.vars.get(a.key) : typeof c === 'string' || c === null ? c : undefined });
      }
      sink = pv;
      instantiate(def, layer, ctx, 0, false);
      sink = null;
      for (const el of pv.elements) linkEl(el, pv.named);
      for (const el of pv.elements) linkWeld(el, pv.named, pv.elements, true);
      // a variante escolhida também mostra e esconde as peças do def (com a+b, na ordem escrita)
      for (const v of chosenStmts) {
        for (const k of ['show', 'hide']) {
          const a = v.st.attrs.get(k);
          if (a) for (const n of a.text.split(',')) for (const e of pv.named.get(n) || []) e.hidden = k === 'hide';
        }
      }
      for (const [d, n] of uses) d.uses = n;
      for (let i = e0; i < errors.length; i++) errors[i].preview = true;
      m.preview = pv;
    }

    // de onde veio cada linha lida (o el.line de uma forma é um índice aqui): { file, line, vars }, com o arquivo
    // incluído e a linha dele, e as variáveis da cópia de um repeat. O --at da linha de comando usa.
    m.srcLines = L;
    m.srcMain = X.mainFile;

    // ---- linhas de arquivos incluídos: erros e alças voltam para a linha do include ----
    if (X.files.length || X.repeated) {
      const mainLines = src.split(/\r?\n/);
      for (const e of errors) {
        const o = L[e.line];
        if (!o) continue;
        if (o.file === X.mainFile) { e.line = o.line; continue; }
        const inc = splitLine(mainLines[o.main] || '').words[1];
        e.msg = `${o.file}:${o.line + 1}: ${e.msg}`;
        e.line = o.main;
        e.from = inc ? inc.from : 0;
        e.to = inc ? inc.to : 0;
      }
      // de cada linha lida (com as dos includes e as cópias dos repeat) para a linha do editor
      m.lineMap = L.map((o) => (o.file === X.mainFile ? o.line : o.main));
      const nb = new Map();
      for (const [k, rec] of m.byLine) { const o = L[k]; if (o && o.file === X.mainFile) nb.set(o.line, rec); }
      m.byLine = nb;
      // as alças de uma linha repetida não arrastam (mexer nelas mudaria todas as cópias)
      for (const rec of nb.values()) if (rec.repeated) for (const h of rec.handles) h.fixed = true;
      // cada cópia de um repeat dá o mesmo erro: fica um só
      const once = new Set();
      for (let i = errors.length - 1; i >= 0; i--) {
        const e = errors[i], k = `${e.line}:${e.from}:${e.msg}`;
        if (once.has(k)) errors.splice(i, 1); else once.add(k);
      }
    }
    if (m.preview) {
      const pv = m.preview;
      for (let i = errors.length - 1; i >= 0; i--) if (errors[i].preview) pv.errors.unshift(errors.splice(i, 1)[0]);
      if (m.lineMap) pv.line = m.lineMap[pv.line];
      // o desenho da prévia: o mesmo arquivo, só com as formas do def (sem animação, caixas, luzes e referências)
      pv.model = Object.assign({}, m, {
        elements: pv.elements, named: pv.named, layers: [pv.layer], layerMap: new Map([[pv.layer.name, pv.layer]]),
        anims: [], animMap: new Map(), boxes: new Map(), points: new Map(), lights: new Map(), refs: [], film: null, tileset: null, unity: null, preview: null,
      });
    }
    scope = null;
    errors.sort((a, b) => a.line - b.line || a.from - b.from);
    return m;
  }

  // morph: fechada com fechada, aberta com aberta (o mesmo tipo e o mesmo número de pontos mistura ponto a
  // ponto; o resto, pelo contorno)
  function compatible(a, b) {
    const bad = (e) => e.limb || e.type === 'text' || e.type === 'emitter';
    if (bad(a) || bad(b)) return false;
    return a.closed === b.closed;
  }

  function yOnLine(pts, x) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if ((x >= a.x && x <= b.x) || (x >= b.x && x <= a.x)) return a.x === b.x ? a.y : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
    }
    const near = pts.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best), pts[0]);
    return near.y;
  }

  // Pontos de referência de uma forma (já com a transformação do componente), para tecido e molas.
  function restPoints(el) {
    let pts;
    if (el.type === 'ellipse') pts = [[el.center[0] - el.radius[0], el.center[1]], [el.center[0] + el.radius[0], el.center[1]], [el.center[0], el.center[1] - el.radius[1]], [el.center[0], el.center[1] + el.radius[1]]];
    else if (el.type === 'rect') pts = [[el.xy[0], el.xy[1]], [el.xy[0] + el.size[0], el.xy[1] + el.size[1]]];
    else if (el.type === 'text' || el.type === 'emitter') pts = [el.at];
    else if (el.limb) pts = [el.hip, el.foot];
    else pts = el.pts.map((p) => [p.x, p.y]);
    return el.xf ? pts.map((p) => M.apply(el.xf, p[0], p[1])) : pts;
  }

  W.lang = { parse, splitLine, parsePoint, words, evalExpr, topIndex, KEYWORDS, ATTRS, FLAGS, ART_STYLES, ART_OPTS, ART_BOIL, artBoil, RISO_INKS, ART_PALETTES, DRAW_FLAGS, PROPS, BONE_PROPS, LAYER_PROPS, FINISH_PROPS, LIGHT_PROPS, ACTOR_PROPS, CAMERA_PROPS, SHAPE_AT_PROPS, TRANSITIONS, BOX_PROPS, GODOT_BODIES, GODOT_UI, GODOT_STRETCH, FILM_CMDS, VISEMES, PARTICLE_SHAPES, DRAWABLE, IDENT, HEX, NUM };
})(window.Weasel = window.Weasel || {});
