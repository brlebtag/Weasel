/* Weasel — o --godot-check do weasel build: a interface conferida no Godot de verdade. Depois do build, um projeto do
   Godot numa pasta temporária carrega o tema (_tema.tres) e mostra cada peça com ui= em cada estado; o Godot tira a
   foto (assets/_godot.png) e diz qual estilo cada controle achou no tema, e a linha de comando compara com o que o
   Weasel gravou. O projeto (godotProject) é só texto, igual em qualquer máquina: os testes conferem sem o Godot. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { W } = require('./runtime');

// O executável do Godot: o caminho dado (--godot), ou a variável WEASEL_GODOT. Uma pasta vale: dentro dela, o
// Godot*_console.exe (no Windows, só ele escreve no terminal), ou o Godot*.exe, ou o godot.
function findGodot(given) {
  const p = given || process.env.WEASEL_GODOT;
  if (!p) return null;
  if (!fs.existsSync(p)) return { error: `não achei "${p}"` };
  if (!fs.statSync(p).isDirectory()) {
    // no Windows, o Godot.exe não escreve no terminal: o _console.exe do lado escreve
    const con = p.replace(/(\.exe)$/i, '_console$1');
    return { exe: /_console\.exe$/i.test(p) || !/\.exe$/i.test(p) || !fs.existsSync(con) ? p : con };
  }
  const files = fs.readdirSync(p);
  const pick = files.find((f) => /^godot.*_console\.exe$/i.test(f)) || files.find((f) => /^godot.*\.exe$/i.test(f)) || files.find((f) => /^godot/i.test(f) && !/\./.test(f));
  return pick ? { exe: path.join(p, pick) } : { error: `não achei o Godot dentro da pasta "${p}"` };
}

const STATES = {
  button: ['normal', 'hover', 'pressed', 'disabled', 'focus', 'hover_pressed'],
  panel: ['panel'],
  progress: ['background', 'fill'],
  separator: ['separator'],
};

// O projeto: { 'project.godot', 'main.tscn', 'main.gd' }, em texto. pieces: [{ meta, file }] (as do tema, na ordem);
// theme: o caminho do tema dentro do projeto (res://ui/_tema.tres).
function godotProject(pieces, theme) {
  const list = pieces.map((p) => ({ name: p.meta.name, ui: p.meta.ui, type: W.godot.uiTypes(p.meta)[0], w: Math.round(p.meta.w * p.meta.scale), h: Math.round(p.meta.h * p.meta.scale) }));
  const gd = `extends Control
# Feito pelo weasel build --godot-check: cada peça do tema em cada estado, a foto e o estilo que cada controle achou.

const THEME := ${JSON.stringify(theme)}
const PIECES := ${JSON.stringify(list)}
const STATES := ${JSON.stringify(STATES)}

var report := []

func _ready() -> void:
	RenderingServer.set_default_clear_color(Color(0.17, 0.18, 0.22))
	theme = load(THEME)
	var col := VBoxContainer.new()
	col.position = Vector2(16, 16)
	col.add_theme_constant_override("separation", 18)
	add_child(col)
	for p in PIECES:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		col.add_child(row)
		var title := Label.new()
		title.text = p.name
		title.custom_minimum_size = Vector2(120, 0)
		title.add_theme_color_override("font_color", Color(0.85, 0.87, 0.9))
		row.add_child(title)
		var sz := Vector2(p.w, p.h)
		if p.ui == "button":
			for st in ["normal", "hover", "pressed", "disabled", "focus"]:
				var b := Button.new()
				b.text = st
				b.theme_type_variation = p.name
				b.custom_minimum_size = sz
				row.add_child(b)
				if st == "pressed":
					b.toggle_mode = true
					b.button_pressed = true
				elif st == "disabled":
					b.disabled = true
				elif st == "hover":
					# só um controle fica com o mouse por cima: o estilo do hover entra no lugar do normal
					b.add_theme_stylebox_override("normal", b.get_theme_stylebox("hover"))
					b.add_theme_color_override("font_color", b.get_theme_color("font_hover_color"))
				elif st == "focus":
					# só um controle fica com o foco: o estilo do focus é desenhado por cima, como o Godot faz
					b.draw.connect(func(): b.get_theme_stylebox("focus").draw(b.get_canvas_item(), Rect2(Vector2.ZERO, b.size)))
			var big := Button.new()
			big.text = "maior"
			big.theme_type_variation = p.name
			big.custom_minimum_size = sz * Vector2(2, 1.5)
			row.add_child(big)
			report.append([p, big])
		elif p.ui == "panel":
			for k in [1.0, 2.0]:
				var pc := PanelContainer.new()
				pc.theme_type_variation = p.name
				pc.custom_minimum_size = sz * k
				var l := Label.new()
				l.text = "painel"
				pc.add_child(l)
				row.add_child(pc)
				report.append([p, pc])
		elif p.ui == "progress":
			for v in [30.0, 60.0, 100.0]:
				var pb := ProgressBar.new()
				pb.theme_type_variation = p.name
				pb.value = v
				pb.custom_minimum_size = Vector2(p.w * 2, p.h)
				row.add_child(pb)
				report.append([p, pb])
		elif p.type == "VSeparator":
			var vs := VSeparator.new()
			vs.theme_type_variation = p.name
			vs.custom_minimum_size = Vector2(0, p.h * 2)
			row.add_child(vs)
			report.append([p, vs])
		else:
			var hs := HSeparator.new()
			hs.theme_type_variation = p.name
			hs.custom_minimum_size = Vector2(p.w * 2, 0)
			row.add_child(hs)
			report.append([p, hs])
	for i in 3:
		await get_tree().process_frame
	get_window().size = Vector2i(col.get_combined_minimum_size()) + Vector2i(32, 32)
	for i in 6:
		await get_tree().process_frame
	# o estilo que cada controle achou (um por peça: o primeiro controle dela)
	var seen := {}
	for r in report:
		var p = r[0]
		if seen.has(p.name):
			continue
		seen[p.name] = true
		for st in STATES[p.ui]:
			var sb = r[1].get_theme_stylebox(st)
			print("WEASEL|", p.name, "|", st, "|", sb.get_class() if sb else "-", "|", sb.resource_path if sb else "")
	var img := get_viewport().get_texture().get_image()
	img.save_png(ProjectSettings.globalize_path("res://_godot.png"))
	print("WEASEL|fim")
	get_tree().quit()
`;
  const project = `; Feito pelo weasel build --godot-check
config_version=5

[application]
config/name="Weasel: conferir a interface"
run/main_scene="res://main.tscn"

[display]
window/size/viewport_width=800
window/size/viewport_height=600
`;
  const scene = `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Conferir" type="Control"]
layout_mode = 3
anchors_preset = 15
anchor_right = 1.0
anchor_bottom = 1.0
script = ExtResource("1")
`;
  return { 'project.godot': project, 'main.tscn': scene, 'main.gd': gd };
}

// O que o Godot disse (as linhas WEASEL|peça|estado|classe|caminho) contra o que o tema devia dar. Devolve, por peça,
// { name, type, ok, wrong: [{ state, got, want }] }. dirOf(p): a pasta da peça dentro de ui/ (com / no fim, ou '').
function compare(pieces, stdout, dirOf) {
  const got = new Map();
  for (const l of stdout.split(/\r?\n/)) {
    const m = /^WEASEL\|([^|]*)\|([^|]*)\|([^|]*)\|(.*)$/.exec(l.trim());
    if (m) got.set(`${m[1]}|${m[2]}`, { cls: m[3], path: m[4] });
  }
  const out = [];
  const names = new Set();
  for (const p of pieces) {
    const meta = p.meta;
    if (names.has(meta.name)) continue;
    names.add(meta.name);
    const wrong = [];
    let ok = 0;
    for (const st of STATES[meta.ui]) {
      const from = W.godot.uiFrom(meta, st, false), want = from ? `res://ui/${dirOf(p)}${meta.styles[from]}` : 'StyleBoxEmpty';
      const g = got.get(`${meta.name}|${st}`);
      const have = !g ? null : g.cls === 'StyleBoxEmpty' ? 'StyleBoxEmpty' : g.path;
      if (have === want) ok++;
      else wrong.push({ state: st, got: have || '(nada)', want });
    }
    out.push({ name: meta.name, type: W.godot.uiTypes(meta)[0], ok, wrong });
  }
  return out;
}

// Roda: copia assets/ para um projeto temporário, importa, abre o Godot (com janela: a foto precisa dela) e grava
// assets/_godot.png. pieces: [{ meta, file, dir }] (dir: a pasta da peça, absoluta). Devolve { ok, lines, shot }.
function runCheck(o) {
  const { exe, pieces, out, themeFile } = o;
  const proj = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-godot-'));
  const lines = [], rel = (p) => path.relative(out, p).split(path.sep).join('/');
  try {
    fs.cpSync(out, path.join(proj, 'ui'), { recursive: true, filter: (f) => !/[\\/]_godot\.png$/.test(f) });
    const files = godotProject(pieces, `res://ui/${rel(themeFile)}`);
    for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(proj, f), t);
    const ver = spawnSync(exe, ['--version'], { encoding: 'utf8', timeout: 30000 });
    const version = ((ver.stdout || '').match(/\d+\.\d+(\.\d+)?/) || ['?'])[0];
    if (ver.error) return { ok: false, lines: [`não consegui abrir o Godot (${ver.error.code || ver.error.message})`] };
    if (!/^4\./.test(version)) lines.push(`o Godot ${version} não é o 4: o tema e o StyleBoxTexture são do Godot 4`);
    spawnSync(exe, ['--headless', '--path', proj, '--import'], { encoding: 'utf8', timeout: 180000 });
    const r = spawnSync(exe, ['--path', proj], { encoding: 'utf8', timeout: 120000 });
    const stdout = r.stdout || '';
    const errs = `${r.stderr || ''}\n${stdout}`.split(/\r?\n/).filter((l) => /^\s*(ERROR|SCRIPT ERROR):/.test(l)).map((l) => l.trim());
    const shot = path.join(proj, '_godot.png');
    if (!/WEASEL\|fim/.test(stdout) || !fs.existsSync(shot)) {
      return { ok: false, version, lines: [...lines, `o Godot ${version} não terminou a conferência${r.error ? ` (${r.error.code || r.error.message})` : ''}`, ...errs.slice(0, 8)] };
    }
    const dest = path.join(out, '_godot.png');
    fs.copyFileSync(shot, dest);
    const res = compare(pieces, stdout, (p) => { const d = rel(p.dir); return d && d !== '.' ? d + '/' : ''; });
    return { ok: res.every((x) => !x.wrong.length) && !errs.length, version, shot: dest, res, errs, lines };
  } finally {
    fs.rmSync(proj, { recursive: true, force: true });
  }
}

// ---------- weasel cena.tscn --godot-check: a cena do personagem conferida no Godot (docs/planos/variantes-no-jogo.md,
// etapa 6). O script é o cli/weasel_check.gd, gravado ao lado da cena: ele roda também sem o Weasel, no projeto do
// jogo (godot --headless --path <projeto> -s res://<pasta>/weasel_check.gd). Com o Godot, a linha de comando roda o
// script: no projeto em que a cena está (a pasta com o project.godot, subindo a partir da cena), ou, fora de um
// projeto, num projeto temporário com uma cópia da pasta da cena.
const CHECK_SCRIPT = path.join(__dirname, 'weasel_check.gd');

// a pasta do projeto do Godot que tem o arquivo (subindo), ou null
function projectOf(file) {
  let d = path.dirname(path.resolve(file));
  for (;;) {
    if (fs.existsSync(path.join(d, 'project.godot'))) return d;
    const up = path.dirname(d);
    if (up === d) return null;
    d = up;
  }
}

// grava o weasel_check.gd ao lado da cena; devolve o caminho dele, o projeto e o comando para rodar nele
// names: os nomes dos tile do .weasel, para o TileSet conferir os dele (ou null)
const namesArg = (names) => (names && names.length ? [`nomes=${names.join(',')}`] : []);
function writeSceneScript(scene, names) {
  const dest = path.join(path.dirname(path.resolve(scene)), 'weasel_check.gd');
  fs.writeFileSync(dest, fs.readFileSync(CHECK_SCRIPT, 'utf8'));
  const proj = projectOf(scene);
  const res = (p) => 'res://' + path.relative(proj, p).split(path.sep).join('/');
  const how = proj ? [`godot --headless --path "${proj}" -s ${res(dest)} -- ${res(path.resolve(scene))}`, ...namesArg(names)].join(' ') : null;
  return { dest, proj, how };
}

// roda o script no Godot: { ok, version, lines: [{ kind: 'ok' ou 'erro', text }], end, errs, where }
function runSceneCheck(exe, scene, names) {
  const abs = path.resolve(scene);
  let proj = projectOf(abs), tmp = null, target = abs;
  if (!proj) {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-godot-'));
    const into = path.join(tmp, 'cena');
    fs.cpSync(path.dirname(abs), into, { recursive: true, filter: (p) => !/[\\/]\.godot([\\/]|$)/.test(p) && !/\.import$/.test(p) });
    fs.writeFileSync(path.join(tmp, 'project.godot'), 'config_version=5\n\n[application]\nconfig/name="Weasel: conferir a cena"\n');
    proj = tmp;
    target = path.join(into, path.basename(abs));
  }
  const res = (p) => 'res://' + path.relative(proj, p).split(path.sep).join('/');
  try {
    const ver = spawnSync(exe, ['--version'], { encoding: 'utf8', timeout: 30000 });
    if (ver.error) return { ok: false, lines: [], errs: [`não consegui abrir o Godot (${ver.error.code || ver.error.message})`] };
    const version = ((ver.stdout || '').match(/\d+\.\d+(\.\d+)?/) || ['?'])[0];
    const pre = /^4\./.test(version) ? [] : [`o Godot ${version} não é o 4: a cena é do Godot 4`];
    spawnSync(exe, ['--headless', '--path', proj, '--import'], { encoding: 'utf8', timeout: 300000 });
    const script = path.join(path.dirname(target), 'weasel_check.gd');
    const r = spawnSync(exe, ['--headless', '--path', proj, '-s', res(script), '--', res(target), ...namesArg(names)], { encoding: 'utf8', timeout: 300000 });
    const out = r.stdout || '';
    const lines = [];
    let end = null;
    for (const l of out.split(/\r?\n/)) {
      const m = /^weasel-check: (ok|erro|aviso): [^:]*: (.*)$/.exec(l);
      if (m) lines.push({ kind: m[1], text: m[2] });
      else if (/^weasel-check: fim: /.test(l)) end = l.replace(/^weasel-check: fim: /, '');
    }
    const errs = [...pre, ...`${r.stderr || ''}\n${out}`.split(/\r?\n/).filter((l) => /^\s*(ERROR|SCRIPT ERROR):/.test(l)).map((l) => l.trim())];
    if (end === null) errs.unshift(`o Godot ${version} não terminou a conferência${r.error ? ` (${r.error.code || r.error.message})` : ''}`);
    return { ok: end !== null && r.status === 0 && !lines.some((x) => x.kind === 'erro'), version, lines, end, errs, where: tmp ? 'num projeto temporário, com uma cópia da pasta' + (/\.tres$/i.test(scene) ? ' do TileSet' : ' da cena') : `no projeto ${proj}` };
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// ---------- a foto da cena (--godot-check --foto, docs/planos/foto-no-godot.md, etapa 1) ----------
const PHOTO_SCRIPT = path.join(__dirname, 'weasel_foto.gd');
const FUNDO = [64, 96, 128]; // o mesmo fundo do weasel_foto.gd
// a diferença que conta, em cada canal: abaixo dela, é o arredondamento da mistura numa borda meio transparente (no
// boneco do teste, um ponto chegou a 5 de 255); um quadro trocado, espelhado ou fora do lugar muda muitos pontos, e muito
const TOL = 8;
// numa borda meio transparente (o alfa do quadro entre 0 e 255): no soldado, até 15 de 255 em até 3 pontos por quadro
const TOL_BORDA = 32;

// Os quadros de um SpriteFrames (.tres): a imagem da folha e, para cada animação, o region e o margin de cada quadro
// (com o margin, o quadro é do tamanho de sempre, e o pedaço fica no lugar dele: a folha apertada, pack=tight)
function framesOf(tres) {
  const text = fs.readFileSync(tres, 'utf8'), dir = path.dirname(tres);
  const tex = [...text.matchAll(/\[ext_resource type="Texture2D" path="([^"]+)" id="([^"]+)"\]/g)].find((m) => !/_normal\.png$/.test(m[1]));
  const subs = new Map();
  for (const m of text.matchAll(/\[sub_resource type="AtlasTexture" id="([^"]+)"\]([^[]*)/g)) {
    const r = /region = Rect2\(([^)]+)\)/.exec(m[2]), g = /margin = Rect2\(([^)]+)\)/.exec(m[2]);
    if (!r) continue;
    const [x, y, w, h] = r[1].split(',').map((v) => Math.round(Number(v))), [ox, oy, mw, mh] = g ? g[1].split(',').map((v) => Math.round(Number(v))) : [0, 0, 0, 0];
    subs.set(m[1], { x, y, w, h, ox, oy, fw: w + mw, fh: h + mh });
  }
  const anims = new Map(), res = text.slice(text.indexOf('[resource]'));
  for (const m of res.matchAll(/"frames": \[([\s\S]*?)\],\s*"loop": \w+,\s*"name": &?"([^"]+)"/g)) anims.set(m[2], [...m[1].matchAll(/SubResource\("([^"]+)"\)/g)].map((s) => subs.get(s[1])));
  return { png: tex ? path.resolve(dir, tex[1].replace(/^res:\/\//, '')) : null, anims };
}

// Fotografa a cena no Godot (com janela) e compara cada foto com o quadro montado a partir das folhas que o Godot diz
// ter mostrado. Devolve { ok, fotos, iguais, diferentes: [{ anim, f, v, n, box }], porAnim, folha (o canvas da folha
// da foto), erro, version }
async function runScenePhoto(exe, scene) {
  const { loadImage, createCanvas } = require('./runtime');
  const abs = path.resolve(scene), dirScene = path.dirname(abs);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-foto-'));
  try {
    const into = path.join(tmp, 'cena'), fotos = path.join(tmp, 'fotos');
    fs.cpSync(dirScene, into, { recursive: true, filter: (p) => !/[\\/]\.godot([\\/]|$)/.test(p) && !/\.import$/.test(p) });
    fs.mkdirSync(fotos);
    fs.writeFileSync(path.join(tmp, 'project.godot'), 'config_version=5\n\n[application]\nconfig/name="Weasel: a foto da cena"\n');
    fs.writeFileSync(path.join(into, 'weasel_foto.gd'), fs.readFileSync(PHOTO_SCRIPT, 'utf8'));
    const ver = spawnSync(exe, ['--version'], { encoding: 'utf8', timeout: 30000 });
    if (ver.error) return { ok: false, erro: `não consegui abrir o Godot (${ver.error.code || ver.error.message})` };
    const version = ((ver.stdout || '').match(/\d+\.\d+(\.\d+)?/) || ['?'])[0];
    spawnSync(exe, ['--headless', '--path', tmp, '--import'], { encoding: 'utf8', timeout: 300000 });
    const r = spawnSync(exe, ['--path', tmp, '-s', 'res://cena/weasel_foto.gd', '--', `res://cena/${path.basename(abs)}`, fotos], { encoding: 'utf8', timeout: 600000 });
    const out = r.stdout || '';
    if (/weasel-foto: sem-sprite/.test(out)) return { ok: true, semSprite: true, version };
    if (!/weasel-foto: fim:/.test(out)) return { ok: false, version, erro: `o Godot ${version} não terminou a foto${r.error ? ` (${r.error.code || r.error.message})` : ''}`, errs: `${r.stderr || ''}\n${out}`.split(/\r?\n/).filter((l) => /^\s*(ERROR|SCRIPT ERROR):/.test(l)).map((l) => l.trim()).slice(0, 6) };
    const shots = out.split(/\r?\n/).filter((l) => /^weasel-foto: \{/.test(l)).map((l) => JSON.parse(l.slice('weasel-foto: '.length)));
    // para depurar: WEASEL_FOTO_GUARDA=pasta guarda as fotos e as linhas do Godot nessa pasta
    if (process.env.WEASEL_FOTO_GUARDA) { fs.cpSync(fotos, process.env.WEASEL_FOTO_GUARDA, { recursive: true }); fs.writeFileSync(path.join(process.env.WEASEL_FOTO_GUARDA, 'fotos.json'), JSON.stringify(shots)); }
    // as folhas: o res:// da cópia vira o arquivo da pasta da cena
    const sheets = new Map(), imgs = new Map();
    const sheetOf = async (res) => {
      const file = path.join(dirScene, res.replace(/^res:\/\/cena\//, ''));
      if (!sheets.has(file)) { const f = framesOf(file); sheets.set(file, f); if (f.png && !imgs.has(f.png)) imgs.set(f.png, await loadImage(fs.readFileSync(f.png))); }
      return sheets.get(file);
    };
    // um quadro de uma folha, pintado num contexto no lugar dele (dx, dy), espelhado se o Godot espelhou
    const paint = async (ctx, m, dx, dy) => {
      const sh = await sheetOf(m.folha), q = (sh.anims.get(m.anim) || [])[m.quadro];
      if (!q) return false;
      ctx.save();
      ctx.translate(dx, dy);
      if (m.flip) { ctx.translate(q.fw, 0); ctx.scale(-1, 1); }
      ctx.drawImage(imgs.get(sh.png), q.x, q.y, q.w, q.h, q.ox, q.oy, q.w, q.h);
      ctx.restore();
      return true;
    };
    const diferentes = [], porAnim = new Map(), pares = [], meio = new Set();
    for (const s of shots) {
      const foto = await loadImage(fs.readFileSync(path.join(fotos, `f_${s.i}.png`)));
      const [rx, ry, rw, rh] = s.rect, want = createCanvas(rw, rh), w = want.getContext('2d');
      w.fillStyle = `rgb(${FUNDO.join(',')})`;
      w.fillRect(0, 0, rw, rh);
      let lido = await paint(w, s.sprite, 0, 0);
      // o adesivo tem a mesma grade do Sprite: no lugar do quadro do Sprite (um adesivo fora do lugar sai diferente)
      for (const a of s.adesivos) lido = (await paint(w, a, 0, 0)) && lido;
      // a cobertura do quadro (o alfa da pilha, sem o fundo): numa borda meio transparente, a mistura do Godot e a daqui
      // arredondam diferente, e a tolerância é maior (TOL_BORDA)
      const cov = createCanvas(rw, rh), cx = cov.getContext('2d');
      await paint(cx, s.sprite, 0, 0);
      for (const a of s.adesivos) await paint(cx, a, 0, 0);
      const C = cx.getImageData(0, 0, rw, rh).data, B = w.getImageData(0, 0, rw, rh).data;
      // a foto vem com 1 ponto a mais em volta. Com o quadro em meio ponto (a origem quebrada, num eixo), o Godot
      // escolhe um dos dois pontos da tela: a comparação anda 1 ponto para os dois lados nesse eixo, e vale a melhor
      const half = (s.origem || [0, 0]).map((v) => Math.abs(v - Math.round(v)) > 0.01);
      if (half[0] || half[1]) meio.add(`${s.origem[0]},${s.origem[1]}`.replace(/(\.\d)\d+/g, '$1'));
      const big = createCanvas(foto.width, foto.height);
      big.getContext('2d').drawImage(foto, 0, 0);
      const F = big.getContext('2d').getImageData(0, 0, foto.width, foto.height).data, FW = foto.width;
      // no eixo do meio ponto, a placa de vídeo arredonda cada coluna (ou linha) para um lado: um ponto vale quando bate
      // com o da foto ou com o vizinho dele, nesse eixo
      const SX = half[0] ? [0, -1, 1] : [0], SY = half[1] ? [0, -1, 1] : [0];
      let n = 0, worst = 0, x0 = rw, y0 = rh, x1 = -1, y1 = -1;
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
        const p = (y * rw + x) * 4, tol = C[p + 3] > 0 && C[p + 3] < 255 ? TOL_BORDA : TOL;
        let e = Infinity;
        for (const sy of SY) for (const sx of SX) {
          const q = ((y + 1 + sy) * FW + x + 1 + sx) * 4;
          e = Math.min(e, Math.max(Math.abs(F[q] - B[p]), Math.abs(F[q + 1] - B[p + 1]), Math.abs(F[q + 2] - B[p + 2])));
          if (e <= tol) break;
        }
        if (e > tol) { n++; worst = Math.max(worst, e); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      }
      const best = { sx: 0, sy: 0 };
      const got = createCanvas(rw, rh);
      got.getContext('2d').drawImage(foto, -1 - best.sx, -1 - best.sy);
      const key = s.v ? `${s.anim} (${s.v})` : s.anim, row = porAnim.get(key) || { n: 0, ruins: 0 };
      row.n++;
      if (n || !lido) { row.ruins++; diferentes.push({ anim: s.anim, f: s.f, v: s.v, n, worst, box: n ? [x0, y0, x1, y1] : null, semQuadro: !lido, meio: !!(half[0] || half[1]) && lido }); }
      porAnim.set(key, row);
      if (n || s.f === 0) pares.push({ s, got, want, n });
    }
    const folha = photoSheet(pares, diferentes.length, createCanvas, 'nas folhas');
    // um quadro em meio ponto que difere não é erro: o Godot pula uma coluna e repete outra, e o aviso do meio ponto já diz
    return { ok: !diferentes.some((d) => !d.meio), version, fotos: shots.length, diferentes, porAnim, folha, meio: [...meio] };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// a folha da foto: para cada quadro diferente (até 40), a foto do Godot, o quadro do Weasel e a diferença; sem
// nenhum, o primeiro quadro de cada animação, como foi fotografado. pares: [{ s, got, want, n }]
function photoSheet(pares, nDif, createCanvas, wantLabel) {
  {
    const diferentes = { length: nDif };
    const linhas = (diferentes.length ? pares.filter((p) => p.n) : pares).slice(0, 40), cols = diferentes.length ? 3 : 1;
    // a coluna tem pelo menos 110 pontos, para as legendas curtas caberem; num quadro diferente, o nome e a conta vão
    // numa linha em cima das três imagens
    const cw = Math.max(110, ...linhas.map((p) => p.got.width)), ch = Math.max(1, ...linhas.map((p) => p.got.height)), pad = 8, lab = diferentes.length ? 16 : 28, top = diferentes.length ? 16 : 0;
    const per = diferentes.length ? 1 : Math.max(1, Math.floor(1600 / (cw + pad)));
    const nl = diferentes.length ? linhas.length : Math.ceil(linhas.length / per);
    const folha = createCanvas(pad + (diferentes.length ? cols : Math.min(per, linhas.length)) * (cw + pad), pad + nl * (top + ch + lab + pad));
    const fx = folha.getContext('2d');
    fx.fillStyle = '#1e2126';
    fx.fillRect(0, 0, folha.width, folha.height);
    fx.font = '11px sans-serif';
    linhas.forEach((p, k) => {
      const row = diferentes.length ? k : Math.floor(k / per), col0 = diferentes.length ? 0 : k % per, y = pad + row * (top + ch + lab + pad) + top;
      const put = (c, col, txt, txt2) => { const x = pad + col * (cw + pad); fx.drawImage(c, x, y); fx.fillStyle = '#e8e8e8'; fx.fillText(txt, x, y + ch + 12); if (txt2) fx.fillText(txt2, x, y + ch + 25); };
      const nome = `${p.s.anim} ${p.s.f}${p.s.v ? ` (${p.s.v})` : ''}`;
      if (diferentes.length) { fx.fillStyle = '#ffb4a8'; fx.fillText(`${nome}: ${p.n} ponto${p.n === 1 ? '' : 's'} diferente${p.n === 1 ? '' : 's'}`, pad, y - 4); }
      put(p.got, col0, diferentes.length ? 'no Godot' : `${p.s.anim} ${p.s.f}`, diferentes.length || !p.s.v ? '' : `(${p.s.v})`);
      if (!diferentes.length) return;
      put(p.want, 1, wantLabel || 'no Weasel');
      if (p.dif) { put(p.dif, 2, 'a diferença'); return; }
      const d = createCanvas(p.got.width, p.got.height), dx = d.getContext('2d'), A = p.got.getContext('2d').getImageData(0, 0, d.width, d.height).data, B = p.want.getContext('2d').getImageData(0, 0, d.width, d.height).data, D = dx.createImageData(d.width, d.height);
      for (let i = 0; i < A.length; i += 4) { const e = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); D.data[i] = 255; D.data[i + 1] = D.data[i + 2] = e > TOL ? 0 : 255 - e * 20; D.data[i + 3] = 255; }
      dx.putImageData(D, 0, 0);
      put(d, 2, 'a diferença');
    });
    return folha;
  }
}

// A foto da cena com esqueleto (rig=bones; docs/planos/foto-no-godot.md, etapa 2). A cena não tem folhas: cada foto é
// comparada com o quadro que o Weasel desenha do .weasel (o mesmo tamanho, a mesma escala k, com a raiz no ponto raiz
// do desenho; uma animação espelhada, virada em volta da raiz). As peças giram e esticam no Godot, então a borda muda
// um pouco: um ponto vale quando bate (até RIG_TOL) com algum dos 9 em volta dele na foto. Um quadro só conta como
// diferente com mais de RIG_LIMITE pontos fora. Devolve { ok, fotos, diferentes, porAnim, folha, version, erro }
const RIG_TOL = 60;
const RIG_LIMITE = 50;
async function runRigPhoto(exe, scene, model, k) {
  const { loadImage, createCanvas } = require('./runtime');
  const W = require('./runtime').W, Gd = W.godot, S = W.scene;
  const abs = path.resolve(scene), dirScene = path.dirname(abs);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-foto-'));
  try {
    const into = path.join(tmp, 'cena'), fotos = path.join(tmp, 'fotos');
    fs.cpSync(dirScene, into, { recursive: true, filter: (p) => !/[\\/]\.godot([\\/]|$)/.test(p) && !/\.import$/.test(p) });
    fs.mkdirSync(fotos);
    fs.writeFileSync(path.join(tmp, 'project.godot'), 'config_version=5\n\n[application]\nconfig/name="Weasel: a foto da cena"\n');
    fs.writeFileSync(path.join(into, 'weasel_foto.gd'), fs.readFileSync(PHOTO_SCRIPT, 'utf8'));
    const root = Gd.rootOf(model, { x: 0, y: 0, w: model.canvas.w, h: model.canvas.h });
    const w = Math.max(1, Math.round(model.canvas.w * k)), h = Math.max(1, Math.round(model.canvas.h * k));
    const list = Gd.playerAnims(model, true);
    fs.writeFileSync(path.join(into, 'foto_lista.json'), JSON.stringify({ w, h, rx: root[0] * k, ry: root[1] * k, anims: list.map((p) => [p.name, p.anim.frames, p.anim.fps]) }));
    const ver = spawnSync(exe, ['--version'], { encoding: 'utf8', timeout: 30000 });
    if (ver.error) return { ok: false, erro: `não consegui abrir o Godot (${ver.error.code || ver.error.message})` };
    const version = ((ver.stdout || '').match(/\d+\.\d+(\.\d+)?/) || ['?'])[0];
    spawnSync(exe, ['--headless', '--path', tmp, '--import'], { encoding: 'utf8', timeout: 300000 });
    const r = spawnSync(exe, ['--path', tmp, '-s', 'res://cena/weasel_foto.gd', '--', `res://cena/${path.basename(abs)}`, fotos], { encoding: 'utf8', timeout: 900000 });
    const out = r.stdout || '';
    if (!/weasel-foto: fim:/.test(out)) return { ok: false, version, erro: `o Godot ${version} não terminou a foto${r.error ? ` (${r.error.code || r.error.message})` : ''}`, errs: `${r.stderr || ''}\n${out}`.split(/\r?\n/).filter((l) => /^\s*(ERROR|SCRIPT ERROR):/.test(l)).map((l) => l.trim()).slice(0, 6) };
    const shots = out.split(/\r?\n/).filter((l) => /^weasel-foto: \{/.test(l)).map((l) => JSON.parse(l.slice('weasel-foto: '.length)));
    if (process.env.WEASEL_FOTO_GUARDA) { fs.cpSync(fotos, process.env.WEASEL_FOTO_GUARDA, { recursive: true }); fs.writeFileSync(path.join(process.env.WEASEL_FOTO_GUARDA, 'fotos.json'), JSON.stringify(shots)); }
    const byName = new Map(list.map((p) => [p.name, p]));
    const diferentes = [], porAnim = new Map(), pares = [], faltam = shots.filter((s) => s.falta).map((s) => s.anim);
    for (const s of shots.filter((q) => !q.falta)) {
      const p = byName.get(s.anim);
      // o quadro do Weasel: o desenho inteiro na escala k, sem fundo, sobre o fundo da foto (espelhado em volta da raiz)
      const img = S.renderImage(model, S.makePose(model, p.anim.name, s.f), { scale: k, transparent: true });
      const want = createCanvas(w, h), wx = want.getContext('2d');
      wx.fillStyle = `rgb(${FUNDO.join(',')})`;
      wx.fillRect(0, 0, w, h);
      if (p.flip) { wx.translate(2 * root[0] * k, 0); wx.scale(-1, 1); }
      wx.drawImage(img, 0, 0);
      const foto = await loadImage(fs.readFileSync(path.join(fotos, `f_${s.i}.png`)));
      const big = createCanvas(foto.width, foto.height);
      big.getContext('2d').drawImage(foto, 0, 0);
      const A = big.getContext('2d').getImageData(0, 0, foto.width, foto.height).data, FW = foto.width, B = wx.getImageData(0, 0, w, h).data;
      let n = 0, worst = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
      const bad = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let best = Infinity;
        for (let dy = 0; dy <= 2 && best > RIG_TOL; dy++) for (let dx = 0; dx <= 2; dx++) {
          const j = ((y + dy) * FW + x + dx) * 4;
          const e = Math.max(Math.abs(A[j] - B[i]), Math.abs(A[j + 1] - B[i + 1]), Math.abs(A[j + 2] - B[i + 2]));
          if (e < best) best = e;
        }
        if (best > RIG_TOL) { n++; bad[y * w + x] = 1; worst = Math.max(worst, best); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      }
      // na folha, o quadro recortado em volta do personagem (o que o Weasel desenha, com 8 pontos a mais), e a
      // diferença só com os pontos que ficaram fora
      const cut = (() => { let a = w, b = h, c = -1, d = -1; const M = img.getContext('2d').getImageData(0, 0, img.width, img.height).data; for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (M[(y * img.width + x) * 4 + 3] > 8) { const X = p.flip ? Math.round(2 * root[0] * k) - 1 - x : x; a = Math.min(a, X); b = Math.min(b, y); c = Math.max(c, X); d = Math.max(d, y); } return c < 0 ? { x: 0, y: 0, w, h } : { x: Math.max(0, a - 8), y: Math.max(0, b - 8), w: Math.min(w, c + 9) - Math.max(0, a - 8), h: Math.min(h, d + 9) - Math.max(0, b - 8) }; })();
      const got = createCanvas(cut.w, cut.h);
      got.getContext('2d').drawImage(foto, -1 - cut.x, -1 - cut.y);
      const wantCut = createCanvas(cut.w, cut.h);
      wantCut.getContext('2d').drawImage(want, -cut.x, -cut.y);
      const dif = createCanvas(cut.w, cut.h), dfx = dif.getContext('2d'), DD = dfx.createImageData(cut.w, cut.h);
      for (let y = 0; y < cut.h; y++) for (let x = 0; x < cut.w; x++) { const q = (y * cut.w + x) * 4, on = bad[(y + cut.y) * w + x + cut.x]; DD.data[q] = 255; DD.data[q + 1] = DD.data[q + 2] = on ? 0 : 255; DD.data[q + 3] = 255; }
      dfx.putImageData(DD, 0, 0);
      const row = porAnim.get(s.anim) || { n: 0, ruins: 0, pior: 0 };
      row.n++;
      row.pior = Math.max(row.pior, n);
      const ruim = n > RIG_LIMITE;
      if (ruim) { row.ruins++; diferentes.push({ anim: s.anim, f: s.f, n, worst, box: [x0, y0, x1, y1] }); }
      porAnim.set(s.anim, row);
      if (ruim || s.f === 0) pares.push({ s, got, want: wantCut, dif, n: ruim ? n : 0 });
    }
    const folha = photoSheet(pares, diferentes.length, createCanvas);
    return { ok: !diferentes.length && !faltam.length, version, fotos: shots.length - faltam.length, diferentes, porAnim, folha, faltam, esqueleto: true };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// A foto do TileSet (docs/planos/foto-no-godot.md, etapa 3): o Godot põe cada bloco numa célula de um TileMapLayer (com
// o filtro de pixel) e pinta cada terreno com o pincel de terreno (um retângulo e um anel), numa foto só. Cada bloco é
// comparado com o quadrado dele na folha, ponto a ponto (TOL, e TOL_BORDA nas bordas meio transparentes). A folha da
// foto é a foto aumentada, com o nome embaixo de cada bloco e um quadro vermelho nos diferentes. Devolve { ok, blocos,
// diferentes: [{ nome, n, worst }], pinturas, folha, version, erro }
async function runTilesetPhoto(exe, tres) {
  const { loadImage, createCanvas } = require('./runtime');
  const abs = path.resolve(tres), dirScene = path.dirname(abs);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weasel-foto-'));
  try {
    const into = path.join(tmp, 'cena'), fotos = path.join(tmp, 'fotos');
    fs.cpSync(dirScene, into, { recursive: true, filter: (p) => !/[\/]\.godot([\/]|$)/.test(p) && !/\.import$/.test(p) });
    fs.mkdirSync(fotos);
    fs.writeFileSync(path.join(tmp, 'project.godot'), 'config_version=5\n\n[application]\nconfig/name="Weasel: a foto do TileSet"\n');
    fs.writeFileSync(path.join(into, 'weasel_foto.gd'), fs.readFileSync(PHOTO_SCRIPT, 'utf8'));
    const ver = spawnSync(exe, ['--version'], { encoding: 'utf8', timeout: 30000 });
    if (ver.error) return { ok: false, erro: `não consegui abrir o Godot (${ver.error.code || ver.error.message})` };
    const version = ((ver.stdout || '').match(/\d+\.\d+(\.\d+)?/) || ['?'])[0];
    spawnSync(exe, ['--headless', '--path', tmp, '--import'], { encoding: 'utf8', timeout: 300000 });
    const r = spawnSync(exe, ['--path', tmp, '-s', 'res://cena/weasel_foto.gd', '--', `res://cena/${path.basename(abs)}`, fotos], { encoding: 'utf8', timeout: 600000 });
    const out = r.stdout || '';
    if (!/weasel-foto: fim:/.test(out)) return { ok: false, version, erro: `o Godot ${version} não terminou a foto${r.error ? ` (${r.error.code || r.error.message})` : ''}`, errs: (String(r.stderr || '') + '\n' + out).split(/\r?\n/).filter((l) => /^\s*(ERROR|SCRIPT ERROR):/.test(l)).map((l) => l.trim()).slice(0, 6) };
    const lines = out.split(/\r?\n/).filter((l) => /^weasel-foto: \{/.test(l)).map((l) => JSON.parse(l.slice('weasel-foto: '.length)));
    if (process.env.WEASEL_FOTO_GUARDA) { fs.cpSync(fotos, process.env.WEASEL_FOTO_GUARDA, { recursive: true }); fs.writeFileSync(path.join(process.env.WEASEL_FOTO_GUARDA, 'fotos.json'), JSON.stringify(lines)); }
    const blocos = lines.filter((l) => l.regiao), pinturas = lines.filter((l) => l.terreno);
    const foto = await loadImage(fs.readFileSync(path.join(fotos, 'f_0.png')));
    const fc = createCanvas(foto.width, foto.height);
    fc.getContext('2d').drawImage(foto, 0, 0);
    const F = fc.getContext('2d').getImageData(0, 0, foto.width, foto.height).data, FW = foto.width;
    const imgs = new Map(), diferentes = [];
    for (const b of blocos) {
      const file = path.join(dirScene, b.folha.replace(/^res:\/\/cena\//, ''));
      if (!imgs.has(file)) imgs.set(file, fs.existsSync(file) ? await loadImage(fs.readFileSync(file)) : null);
      const im = imgs.get(file), [gx, gy, gw, gh] = b.regiao, [rx, ry] = b.rect.map((v) => Math.round(v));
      if (!im) { diferentes.push({ nome: b.nome, semFolha: true, rect: b.rect }); continue; }
      const want = createCanvas(gw, gh), w = want.getContext('2d');
      w.fillStyle = `rgb(${FUNDO.join(',')})`;
      w.fillRect(0, 0, gw, gh);
      w.drawImage(im, gx, gy, gw, gh, 0, 0, gw, gh);
      const cov = createCanvas(gw, gh);
      cov.getContext('2d').drawImage(im, gx, gy, gw, gh, 0, 0, gw, gh);
      const B = w.getImageData(0, 0, gw, gh).data, C = cov.getContext('2d').getImageData(0, 0, gw, gh).data;
      let n = 0, worst = 0;
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const p = (y * gw + x) * 4, q = ((ry + y) * FW + rx + x) * 4, tol = C[p + 3] > 0 && C[p + 3] < 255 ? TOL_BORDA : TOL;
        const e = Math.max(Math.abs(F[q] - B[p]), Math.abs(F[q + 1] - B[p + 1]), Math.abs(F[q + 2] - B[p + 2]));
        if (e > tol) { n++; worst = Math.max(worst, e); }
      }
      if (n) diferentes.push({ nome: b.nome, n, worst, rect: b.rect });
    }
    // a folha: a foto aumentada (blocos pequenos ficam legíveis), com o nome embaixo de cada bloco
    const k = Math.max(1, Math.min(8, Math.floor(1600 / foto.width), Math.floor(64 / Math.max(1, ...blocos.map((b) => b.rect[3]))) || 1));
    const folha = createCanvas(foto.width * k, foto.height * k), fx = folha.getContext('2d');
    fx.imageSmoothingEnabled = false;
    fx.drawImage(foto, 0, 0, foto.width * k, foto.height * k);
    fx.font = '11px sans-serif';
    fx.textBaseline = 'top';
    const ruins = new Set(diferentes.map((d) => d.nome));
    for (const b of blocos) {
      const [x, y, w, h] = b.rect.map((v) => v * k);
      if (ruins.has(b.nome)) { fx.strokeStyle = '#ff3b30'; fx.lineWidth = 2; fx.strokeRect(x - 1, y - 1, w + 2, h + 2); }
      fx.fillStyle = ruins.has(b.nome) ? '#ffb4a8' : '#e8e8e8';
      fx.fillText(b.nome, x, y + h + 2, w * 2);
    }
    for (const p of pinturas) { fx.fillStyle = '#e8e8e8'; fx.fillText(`terreno ${p.terreno}: pintado com o pincel de terreno`, p.rect[0] * k, p.rect[1] * k - 14); }
    return { ok: !diferentes.length, version, blocos: blocos.length, diferentes, pinturas, folha, k };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

module.exports = { findGodot, godotProject, compare, runCheck, STATES, projectOf, writeSceneScript, runSceneCheck, runScenePhoto, runRigPhoto, runTilesetPhoto, framesOf, TOL, RIG_TOL, RIG_LIMITE };
