/* Weasel — os casos do npm run editor, depois dos exemplos: o que se faz com o editor (digitar, desfazer, salvar,
   exportar, trocar de vista). Cada um: [nome, async ({ run, key, ok, … }) => …]; tools/editor.js explica o resto. */
'use strict';
const SRC = 'canvas 120 100 bg=#ffffff\\nlayer a\\nrect r 20,20 40,30 c=#ff0000\\n';
const open = (run, name, src) => run(`(async () => { const A = Weasel.app; A.st.files.set("${name}", "${src || SRC}"); A.openFile("${name}"); await WTeste.wait(4); })()`);

module.exports = [
  ['digitar e desfazer', async ({ run, send, key, ok }) => {
    await open(run, 'digitar.weasel');
    await run('Weasel.app.editor.goto(2, 0); document.querySelector("#editor textarea").focus()');
    await key('End', 'End');
    await run('(() => { const E = Weasel.app.editor, v = E.value, i = v.indexOf("#ff0000"); E.replaceRange(i, i + 7, "#0000ff"); })()');
    await send('Input.insertText', { text: '\n' });
    await run('WTeste.wait(4)');
    ok(await run('Weasel.app.st.model.elements[0].c || Weasel.app.editor.value.includes("#0000ff")'), 'digitar', 'o código não mudou');
    await run('(async () => { const A = Weasel.app; for (let i = 0; i < 4; i++) A.undo(); await WTeste.wait(4); })()');
    ok(await run('Weasel.app.editor.value') === SRC.replace(/\\n/g, '\n'), 'desfazer', 'o código não voltou ao de antes');
  }],
  // com zoom, só o pedaço que aparece é pintado (renderPart, js/scene.js): na 1.155.0 ele saía vazio na página
  ['acabamento com zoom', async ({ run, ok }) => {
    await open(run, 'acabamento.weasel', 'canvas 300 240 bg=#dfe8ff\\nfinish vignette=0.4 bloom=0.3\\nlayer a\\nellipse e 150,120 90,70 c=#c04030\\nrect r 120,90 60,50 c=#ffe08a\\n');
    for (const z of [0, 6]) { const s = await run(`WTeste.screen(${z})`); ok(s.n && !s.flat && s.mean < 6 && s.bad < 0.03, `acabamento, zoom ${s.z}`, `a tela não bate com o desenho (diferença média ${s.mean.toFixed(1)})`); }
  }],
  ['guardar no navegador', async ({ run, open: again, ok }) => {
    await open(run, 'guardar.weasel');
    await run('new Promise((r) => setTimeout(r, 900))');
    await again();
    await run('new Promise((r) => setTimeout(r, 500))');
    ok(await run('Weasel.app.st.files.has("guardar.weasel") && Weasel.app.st.current') === 'guardar.weasel', 'guardar', 'o arquivo sumiu ao recarregar a página');
  }],
  // o localStorage recusa (arquivos grandes demais): eles vão para o banco do navegador, e voltam ao recarregar
  ['arquivos grandes no banco', async ({ run, open: again, ok }) => {
    await open(run, 'banco.weasel');
    await run('(async () => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "weasel.files") throw new Error("cheio"); return o.call(this, k, v); }; Weasel.app.editor.replaceRange(0, 0, "# no banco\\n"); Weasel.app.flush(); await new Promise((r) => setTimeout(r, 500)); Storage.prototype.setItem = o; })()');
    ok(await run('document.getElementById("lostBar").hidden && localStorage.getItem("weasel.files") === null && localStorage.getItem("weasel.noBanco") === "1"'), 'banco', 'os arquivos não foram para o banco');
    await again();
    await run('new Promise((r) => setTimeout(r, 600))');
    ok(await run('Weasel.app.st.current === "banco.weasel" && Weasel.app.editor.value.startsWith("# no banco")'), 'banco', 'os arquivos não voltaram do banco');
    await run('(async () => { Weasel.app.flush(); await new Promise((r) => setTimeout(r, 300)); })()');
    ok(await run('localStorage.getItem("weasel.files") !== null && localStorage.getItem("weasel.noBanco") === null'), 'banco', 'cabendo de novo, não voltou para o localStorage');
  }],
  ['versões anteriores', async ({ run, ok }) => {
    await open(run, 'versoes.weasel');
    await run('(async () => { const A = Weasel.app; A.editor.replaceRange(0, 0, "# mudei\\n"); A.flush(); await A.openVersions(); await WTeste.wait(8); })()');
    ok(await run('document.querySelectorAll("#versionsDlg .ver-row canvas").length') >= 1, 'versões', 'a versão de quando abriu não apareceu, com a imagem');
    await run('(async () => { document.querySelector("#versionsDlg .ver-row button").click(); await WTeste.wait(3); })()');
    ok(await run('Weasel.app.editor.value') === SRC.replace(/\\n/g, '\n'), 'versões', 'voltar a uma versão não trouxe o código dela');
    await run('(async () => { Weasel.app.undo(); await WTeste.wait(3); })()');
    ok(await run('Weasel.app.editor.value.startsWith("# mudei")'), 'versões', 'o Ctrl+Z não desfez a volta');
    await run('(async () => { document.getElementById("fileDel").click(); await WTeste.wait(3); await Weasel.app.openVersions(); await WTeste.wait(8); [...document.querySelectorAll("#versionsDlg .ver-row")].find((r) => r.textContent.includes("versoes.weasel")).querySelector("button").click(); await WTeste.wait(3); })()');
    ok(await run('Weasel.app.st.current === "versoes.weasel" && Weasel.app.editor.value.startsWith("# mudei")'), 'versões', 'o arquivo excluído não voltou');
  }],
  // os avisos do --check na lista de baixo: aparecem depois de uma pausa, e saem quando a linha é consertada
  ['avisos do desenho', async ({ run, ok }) => {
    await open(run, 'avisos.weasel', 'canvas 120 100 bg=#ffffff\\nrect longe 300,300 40,30 c=#ff0000\\nrect r 20,20 40,30 c=#ff0000\\n');
    await run('new Promise((r) => setTimeout(r, 2500))');
    ok(await run('/1 aviso/.test(document.getElementById("errBtn").textContent) && /fora do canvas/.test(document.getElementById("errList").textContent)'), 'avisos', 'a forma fora do canvas não deu aviso');
    await run('(async () => { const E = Weasel.app.editor, i = E.value.indexOf("300,300"); E.replaceRange(i, i + 7, "70,60"); await WTeste.wait(3); })()');
    ok(await run('document.getElementById("errBtn").textContent') === 'sem erros', 'avisos', 'o aviso não saiu quando a linha mudou');
  }],
  ['buscar e trocar', async ({ run, ok }) => {
    await open(run, 'busca.weasel', 'canvas 120 100\\nrect perna 20,20 40,30 c=#ff0000\\nrect perna2 60,20 20,30 c=#FF0000\\n');
    await run('(async () => { const E = Weasel.app.editor; E.ta.focus(); E.ta.dispatchEvent(new KeyboardEvent("keydown", { key: "f", ctrlKey: true, bubbles: true, cancelable: true })); const q = document.getElementById("findQ"), r = document.getElementById("findR"); q.value = "#ff0000"; q.dispatchEvent(new Event("input")); r.value = "#00ff00"; window.found0 = document.getElementById("findN").textContent + "|" + document.querySelectorAll(".ed-found i").length; document.getElementById("findAll").click(); await WTeste.wait(3); })()');
    ok(await run('window.found0') === '1 de 2|2', 'buscar', 'não achou as duas cores: ' + await run('window.found0'));
    ok(await run('(Weasel.app.editor.value.match(/#00ff00/g) || []).length') === 2, 'buscar', 'Trocar todos não trocou as duas');
    ok(await run('(async () => { Weasel.app.undo(); await WTeste.wait(3); return /#ff0000/.test(Weasel.app.editor.value) && /#FF0000/.test(Weasel.app.editor.value); })()'), 'buscar', 'um Ctrl+Z não desfez todas');
    ok(await run('(async () => { const q = document.getElementById("findQ"); document.getElementById("findWord").checked = true; q.value = "perna"; q.dispatchEvent(new Event("input")); const n = document.getElementById("findN").textContent; document.getElementById("findWord").checked = false; document.getElementById("findClose").click(); return n; })()') === '1 de 1', 'buscar', 'a palavra inteira achou perna2');
  }],
  ['buscar um comando', async ({ run, ok }) => {
    await open(run, 'comando.weasel');
    await run('(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true, cancelable: true })); const q = document.getElementById("cmdQ"); q.value = "elipse"; q.dispatchEvent(new Event("input")); q.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await WTeste.wait(2); })()');
    ok(await run('Weasel.app.st.tool === "ellipse" && !document.getElementById("cmdDlg").open'), 'comando', 'Ctrl+K, "elipse", Enter não escolheu a Elipse');
    ok(await run('Weasel.commands().length') > 100, 'comando', 'a lista de comandos está pequena');
    await run('Weasel.app.setTool("select")');
  }],
  // o Ctrl+S grava no mesmo arquivo (com um arquivo de mentira no lugar do do computador)
  ['salvar no mesmo arquivo', async ({ run, ok }) => {
    await open(run, 'disco.weasel');
    const got = await run('(async () => { const A = Weasel.app, wait = () => new Promise((r) => setTimeout(r, 120)); let text = "", m = 1, asks = 0, writes = 0, no = 0; const h = { name: "disco.weasel", getFile: async () => ({ lastModified: m, text: async () => text }), createWritable: async () => ({ write: async (t) => { text = t; writes++; m++; }, close: async () => {} }) }; const mem = new Map(), rem = Weasel.disk.remember, get = Weasel.disk.get, pick = window.showSaveFilePicker, conf = window.confirm; Weasel.disk.remember = async (n, hh, t) => { mem.set(n, { handle: hh, mtime: t }); }; Weasel.disk.get = async (n) => mem.get(n); window.showSaveFilePicker = async () => { asks++; return h; }; window.confirm = () => { no++; return false; }; A.saveFile(); await wait(); A.editor.replaceRange(0, 0, "# dois\\n"); A.saveFile(); await wait(); const same = text === A.editor.value; m = 99; text = "de outro programa"; A.saveFile(); await wait(); const kept = text === "de outro programa"; Weasel.disk.remember = rem; Weasel.disk.get = get; window.showSaveFilePicker = pick; window.confirm = conf; return [asks, writes, no, same, kept].join(); })()');
    ok(got === '1,2,1,true,true', 'salvar', 'perguntar uma vez, gravar duas, e não passar por cima do que mudou: ' + got);
  }],
  ['simetria', async ({ run, ok }) => {
    await open(run, 'simetria.weasel');
    await run('(async () => { Weasel.sym.toggle(); const A = Weasel.app, pl = A.drawPlace(false); A.addLine(pl, "rect", "rect", "10,10 20,20 c=#ff0000", {}); await WTeste.wait(3); })()');
    const v = await run('Weasel.app.editor.value');
    ok(/rect rect1 10,10 20,20 c=#ff0000\nrect rect1_m mirror=rect1@60/.test(v), 'simetria', 'a linha do outro lado não veio: ' + v);
    ok(await run('Weasel.app.st.model.errors.length') === 0, 'simetria', 'a linha do espelho deu erro');
    ok(await run('(async () => { Weasel.app.undo(); await WTeste.wait(3); const s = Weasel.app.editor.value; Weasel.sym.toggle(); return s; })()') === SRC.replace(/\\n/g, '\n'), 'simetria', 'um Ctrl+Z não desfez as duas linhas');
  }],
  ['simetria: o punho', async ({ run, ok }) => {
    await open(run, 'simetria2.weasel');
    await run('(async () => { Weasel.sym.toggle(); const A = Weasel.app, v = document.getElementById("view"), r = v.getBoundingClientRect(), s = A.st.view, ev = (t, x) => v.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: r.left + x, clientY: r.top + 34, button: 0, buttons: 1, pointerId: 1 })), X = (x) => s.x + x * s.z; ev("pointerdown", X(60)); ev("pointermove", X(50)); ev("pointerup", X(50)); await WTeste.wait(2); A.addLine(A.drawPlace(false), "rect", "rect", "10,10 20,20 c=#ff0000", {}); await WTeste.wait(2); })()');
    ok(/mirror=rect1@50/.test(await run('Weasel.app.editor.value')), 'simetria', 'arrastar o punho não mudou o eixo');
    await run('Weasel.sym.toggle()');
  }],
  ['os pontos do stamp', async ({ run, ok }) => {
    await run('(async () => { const A = Weasel.app; A.st.files.set("carimbo.weasel", "canvas 100 100\\ndef a\\nrect r -3,-3 6,6 c=#f00\\nend\\nlayer l\\nstamp a gap=10 : 10,50 90,50\\n"); A.openFile("carimbo.weasel"); await WTeste.wait(4); })()');
    ok(await run('(() => { const p = Weasel.app.editPlan(5); return !p.why && p.pts.length === 2 && Weasel.app.st.model.byLine.get(5).handles.filter((h) => h.kind === "pt").length === 2; })()'), 'stamp', 'os pontos do stamp não têm alças');
  }],
  ['contorno por fora no painel', async ({ run, ok }) => {
    await run('(async () => { const A = Weasel.app; A.st.files.set("contorno.weasel", "canvas 100 100\\nlayer a\\nrect r 20,20 40,40 c=#f00\\n"); A.openFile("contorno.weasel"); A.setSel([2], 2); await WTeste.wait(6); const c = document.querySelector("[data-fxon=outline]"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); await WTeste.wait(6); })()');
    ok(/layer a outline=4,#ffffff/.test(await run('Weasel.app.editor.value')), 'contorno por fora', 'ligar no painel não escreveu a linha');
  }],
  ['onda no painel', async ({ run, ok }) => {
    await run('(async () => { const A = Weasel.app; A.st.files.set("onda.weasel", "canvas 100 100\\nlayer a wave=flag,5,17,right\\nrect r 20,20 40,40 c=#f00\\n"); A.openFile("onda.weasel"); A.setSel([2], 2); await WTeste.wait(6); const c = document.querySelector("[data-fxp=\\"wave:1\\"]"); c.value = "9"; c.dispatchEvent(new Event("change", { bubbles: true })); await WTeste.wait(6); })()');
    ok(/layer a wave=flag,9,17,right/.test(await run('Weasel.app.editor.value')), 'onda', 'mudar a força no painel perdeu o lado preso, ou não escreveu');
    await run('(async () => { const c = document.querySelector("[data-fxp=\\"wave:0\\"]"); c.value = "water"; c.dispatchEvent(new Event("change", { bubbles: true })); await WTeste.wait(6); const r = document.querySelector("[data-fxon=reflect]"); r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); await WTeste.wait(6); })()');
    ok(/layer a wave=water,9,17 reflect=60/.test(await run('Weasel.app.editor.value')), 'reflexo', 'trocar o tipo ou ligar o reflexo não escreveu a linha');
  }],
  ['copiar o link', async ({ run, ok }) => {
    await open(run, 'link.weasel');
    ok(await run('(async () => { const G = Weasel.guiaLink, code = Weasel.app.editor.value, l = await G.makeLink("meu desenho.weasel", code, { "b.weasel": "def x\\nend\\n" }), got = await G.decodeLink(G.parseLink(new URL(l).hash)); return got.code === code && got.files.get("b.weasel") === "def x\\nend\\n" && G.parseLink(new URL(l).hash).name === "meu desenho"; })()'), 'link', 'o link não abre o mesmo código');
    ok(await run('(async () => { let got = ""; const w = navigator.clipboard.writeText; navigator.clipboard.writeText = async (t) => { got = t; }; await Weasel.app.copyLink(); navigator.clipboard.writeText = w; return got.startsWith(Weasel.guiaLink.PAGE + "#codigo="); })()'), 'link', 'o link não foi copiado');
  }],
  // o navegador cheio: a faixa aparece, e some quando ele volta a guardar
  ['navegador cheio', async ({ run, ok }) => {
    await open(run, 'cheio.weasel');
    await run('window.setItem0 = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error("cheio"); }; window.save0 = Weasel.files.save; Weasel.files.save = () => Promise.reject(new Error("cheio"));');
    await run('(async () => { const E = Weasel.app.editor; E.replaceRange(0, 0, "# a\\n"); await new Promise((r) => setTimeout(r, 700)); })()');
    ok(await run('!document.getElementById("lostBar").hidden && document.getElementById("lostBar").offsetHeight > 10'), 'navegador cheio', 'o aviso não apareceu');
    ok(await run('document.getElementById("main").offsetHeight > 200 && document.documentElement.scrollHeight <= innerHeight'), 'navegador cheio', 'a faixa desarrumou a página');
    await run('Storage.prototype.setItem = window.setItem0; Weasel.files.save = window.save0;');
    await run('(async () => { const E = Weasel.app.editor; E.replaceRange(0, 0, "# b\\n"); await new Promise((r) => setTimeout(r, 700)); })()');
    ok(await run('document.getElementById("lostBar").hidden'), 'navegador cheio', 'o aviso não saiu depois de guardar');
  }],
  // o painel do gradiente: ligar canvas numa forma de um componente refaz os pontos, e o desenho não muda; desligar volta
  ['degradê preso ao canvas', async ({ run, ok }) => {
    await open(run, 'degrade.weasel', 'canvas 200 160 bg=#ffffff\\ngradient g linear 0,0 40,30 : #ff0000 #0000ff\\ngradient h radial 0.5,0.5 0.5 box : #ffffff #00aa00\\ndef caixa\\n  rect r 0,0 40,30 c=g\\nend\\nuse caixa 60,50\\nellipse e 150,90 30 c=h\\n');
    const line = (n) => run(`Weasel.app.editor.value.split("\\n")[${n}]`), tog = (n, c) => run(`(async () => { Weasel.app.editor.goto(${n}, 0); await WTeste.wait(4); document.querySelector("#gradPanel .${c}").click(); await WTeste.wait(4); })()`);
    await tog(1, 'gp-canvas');
    ok(await line(1) === 'gradient g linear 60,50 100,80 canvas : #ff0000 #0000ff', 'ligar canvas', await line(1));
    await tog(1, 'gp-canvas');
    ok(await line(1) === 'gradient g linear 0,0 40,30 : #ff0000 #0000ff', 'desligar canvas', await line(1));
    await tog(2, 'gp-canvas');
    ok(await line(2) === 'gradient h radial 150,90 30 canvas : #ffffff #00aa00', 'do box para o canvas', await line(2));
    await tog(2, 'gp-box');
    ok(await line(2) === 'gradient h radial 0.5,0.5 0.5 box : #ffffff #00aa00', 'do canvas para o box', await line(2));
    ok(await run('(() => { const p = document.getElementById("gradPanel"), r = p.querySelector(".gp-row"); return !p.hidden && r.scrollWidth <= r.clientWidth + 1; })()'), 'painel do gradiente', 'as opções não cabem na linha');
  }],
  // um desenho grande: o painel Camadas só cria as linhas que aparecem, e continua escolhendo todas
  ['camadas de um desenho grande', async ({ run, ok }) => {
    await run(`(async () => { const A = Weasel.app, t = ['canvas 400 300', 'layer a'];
      for (let i = 0; i < 3000; i++) t.push('rect r' + i + ' ' + (i % 60) * 6 + ',' + Math.floor(i / 60) * 5 + ' 5,4 c=#4060a0');
      A.st.files.set("grande.weasel", t.join("\\n") + "\\n"); A.openFile("grande.weasel"); await WTeste.wait(6); })()`);
    const n = await run('document.querySelectorAll("#layerPanel .lp-el").length');
    ok(n > 10 && n < 600, 'camadas grandes', `o painel criou ${n} linhas`);
    await run('(async () => { const d = document.getElementById("dock"); d.scrollTop = 1e6; await WTeste.wait(4); const p = [...document.querySelectorAll("#layerPanel .lp-rows")].pop(); p.scrollIntoView({ block: "end" }); await WTeste.wait(4); })()');
    ok(await run('(() => { const r = [...document.querySelectorAll("#layerPanel .lp-el")].pop(); return !!r && r.dataset.line === "3001"; })()'), 'camadas grandes', 'rolando até o fim, a última linha não apareceu');
    await run('(async () => { Weasel.app.setSel([2], 2); Weasel.app.st.selAnchor = 2; const r = document.querySelector("#layerPanel .lp-el[data-line=\\"3001\\"]"); r.dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true })); await WTeste.wait(2); })()');
    ok(await run('Weasel.app.st.sel.size') === 3000, 'camadas grandes', 'o Shift+clique não pegou o trecho inteiro');
    await run('Weasel.app.setSel([], -1)');
  }],
  ['exportar', async ({ run, ok }) => {
    await open(run, 'exportar.weasel');
    await run('(async () => { Weasel.app.openExport(); await new Promise((r) => setTimeout(r, 700)); })()');
    ok(await run('document.getElementById("exportDlg").open'), 'exportar', 'a janela não abriu');
    ok(await run('/120|100/.test(document.getElementById("expInfo").textContent)'), 'exportar', 'a janela não mostrou o tamanho da imagem');
    await run('document.getElementById("exportDlg").close()');
  }],
  // os mapas do volume (layer … solid) na janela Exportar: aparecem só com sólidos, saem num .zip e trocam a prévia
  ['exportar os mapas', async ({ run, ok }) => {
    const open2 = (name, src) => run(`(async () => { const A = Weasel.app; A.st.files.set("${name}", "${src}"); A.openFile("${name}"); await WTeste.wait(4); A.openExport(); await new Promise((r) => setTimeout(r, 400)); })()`);
    const ready = 'for (let i = 0; i < 100 && (document.getElementById("expDownload").disabled || /Gerando/.test(document.getElementById("expInfo").textContent)); i++) await new Promise((r) => setTimeout(r, 50));';
    const click = (sel) => run(`(async () => { document.querySelector("${sel}").click(); await new Promise((r) => setTimeout(r, 60)); ${ready} })()`);
    const info = () => run('document.getElementById("expInfo").textContent'), hidden = (id) => run(`document.getElementById("${id}").hidden`);
    await open2('chato.weasel', SRC);
    ok(await hidden('expMapsWrap'), 'mapas sem sólidos', 'as caixas aparecem num desenho sem volume');
    await run('document.getElementById("exportDlg").close()');
    await open2('volume.weasel', 'canvas 60 60\\nlayer a solid ground=50 pitch=-20 pivot=30,50\\nellipse b 30,34 14 c=#c04030 ink=1\\nanim gira frames=2 fps=4\\nkey 0 b.yaw=0\\nkey 1 b.yaw=40\\n');
    await click('#exportDlg [data-kind=png]');
    ok(!await hidden('expMapsWrap') && await hidden('expMapViewWrap'), 'mapas com sólidos', 'as caixas não apareceram');
    await click('#expMapNormal');
    ok(/2 arquivos no \.zip/.test(await info()) && await hidden('expMapRangeWrap'), 'mapa normal', await info());
    await click('#expMapHeight');
    ok(/branco = 60 unidades/.test(await info()) && /3 arquivos/.test(await info()), 'mapa da altura', await info());
    await run(`(async () => { const r = document.getElementById("expMapRange"); r.value = "40"; r.dispatchEvent(new Event("change")); await new Promise((r) => setTimeout(r, 60)); ${ready} })()`);
    ok(/branco = 40 unidades/.test(await info()), 'branco vale', await info());
    const seen = await run('(() => { const s = document.getElementById("expMapView"), i = document.getElementById("expImg"), cor = i.src; s.value = "height"; s.dispatchEvent(new Event("change")); const map = i.src; s.value = ""; s.dispatchEvent(new Event("change")); return s.options.length === 3 && map !== cor && i.src === cor; })()');
    ok(seen, 'prévia dos mapas', 'a prévia não trocou, ou não voltou para a cor');
    await click('#exportDlg [data-kind=sheet]');
    ok(/4 arquivos/.test(await info()), 'mapas na folha', await info());
    await click('#exportDlg [data-kind=godot]');
    ok(/branco = 40/.test(await info()) && /arquivos/.test(await info()), 'mapas no Godot', await info());
    await click('#expRig');
    ok(await hidden('expMapsWrap') && !/branco/.test(await info()), 'mapas com esqueleto', await info());
    await click('#expRig');
    const names = await run('(async () => { const A = Weasel.app, r = await Weasel.exporter.exportJob("godot", { anim: "gira", baseName: "v", scale: 1, transparent: true, trim: true, margin: 8, layout: "grid", cols: 0, padding: 2, normal: false, scene: true, mirror: true, maps: { want: ["normal", "depth"], range: null } }, (v) => A.parseFor(v), [""], false); return r.names.join(" "); })()');
    ok(/v_normal\.png/.test(names) && /v_depth\.png/.test(names) && /v\.tscn/.test(names), 'arquivos do Godot', names);
    await click('#exportDlg [data-kind=jpg]');
    ok(await hidden('expMapsWrap') && !/arquivos/.test(await info()), 'mapas no JPG', await info());
    await run('for (const i of ["expMapNormal", "expMapHeight"]) document.getElementById(i).checked = false; document.getElementById("expMapRange").value = ""; document.getElementById("exportDlg").close()');
  }],
  ['as vistas do editor', async ({ run, ok }) => {
    for (const l of ['code', 'design', 'split']) { await run(`(async () => { Weasel.app.setLayout("${l}"); await WTeste.wait(3); })()`); ok(await run('Weasel.app.st.layout') === l, `vista ${l}`, 'não trocou'); }
    await run('(async () => { Weasel.app.set3d(true); await WTeste.wait(4); Weasel.app.set3d(false); await WTeste.wait(2); })()');
  }],
];
