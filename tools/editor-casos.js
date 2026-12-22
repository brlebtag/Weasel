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
  // o navegador cheio: a faixa aparece, e some quando ele volta a guardar
  ['navegador cheio', async ({ run, ok }) => {
    await open(run, 'cheio.weasel');
    await run('window.setItem0 = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error("cheio"); }');
    await run('(async () => { const E = Weasel.app.editor; E.replaceRange(0, 0, "# a\\n"); await new Promise((r) => setTimeout(r, 700)); })()');
    ok(await run('!document.getElementById("lostBar").hidden && document.getElementById("lostBar").offsetHeight > 10'), 'navegador cheio', 'o aviso não apareceu');
    ok(await run('document.getElementById("main").offsetHeight > 200 && document.documentElement.scrollHeight <= innerHeight'), 'navegador cheio', 'a faixa desarrumou a página');
    await run('Storage.prototype.setItem = window.setItem0');
    await run('(async () => { const E = Weasel.app.editor; E.replaceRange(0, 0, "# b\\n"); await new Promise((r) => setTimeout(r, 700)); })()');
    ok(await run('document.getElementById("lostBar").hidden'), 'navegador cheio', 'o aviso não saiu depois de guardar');
  }],
  ['exportar', async ({ run, ok }) => {
    await open(run, 'exportar.weasel');
    await run('(async () => { Weasel.app.openExport(); await new Promise((r) => setTimeout(r, 700)); })()');
    ok(await run('document.getElementById("exportDlg").open'), 'exportar', 'a janela não abriu');
    ok(await run('/120|100/.test(document.getElementById("expInfo").textContent)'), 'exportar', 'a janela não mostrou o tamanho da imagem');
    await run('document.getElementById("exportDlg").close()');
  }],
  ['as vistas do editor', async ({ run, ok }) => {
    for (const l of ['code', 'design', 'split']) { await run(`(async () => { Weasel.app.setLayout("${l}"); await WTeste.wait(3); })()`); ok(await run('Weasel.app.st.layout') === l, `vista ${l}`, 'não trocou'); }
    await run('(async () => { Weasel.app.set3d(true); await WTeste.wait(4); Weasel.app.set3d(false); await WTeste.wait(2); })()');
  }],
];
