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

module.exports = { findGodot, godotProject, compare, runCheck, STATES, projectOf, writeSceneScript, runSceneCheck };
