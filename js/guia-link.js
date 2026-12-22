/* Weasel — o link "Abrir na página" do guia: o exemplo vai dentro do próprio endereço, sem servidor.

     https://brlebtag.github.io/Weasel/#codigo=<o código>&nome=guia-02-formas-3[&junto=<os arquivos>]

   - codigo: o texto do exemplo, comprimido (deflate cru) e em base64 de URL. O que vem depois do # não vai ao servidor.
   - nome: o nome do desenho na lista (sem o .weasel).
   - junto: os arquivos do guia que o exemplo usa (<!-- arquivo: rosto.weasel -->), num JSON { nome: texto }, comprimido
     do mesmo jeito. Os arquivos de exemplos/ que a página já tem (o cavaleiro, a coruja…) não vão no link: a página os
     traz, como o Arquivo › Exemplos.

   O mesmo jeito do "Tocar na página" do Ferret (o irmão da música). Aqui só a regra, sem a página: o js/app.js abre o
   link, e o docs/guia/gerar.js escreve os links (e confere, no npm test, que cada um abre o código do seu bloco). */
(function (W) {
  'use strict';

  const LINK_MAX = 200000; // uma trava contra um link estranho: um exemplo do guia tem poucos milhares de letras
  const SHARE_MAX = 16000; // o link de um desenho: maior que isso, muitos programas de mensagem cortam
  const PAGE = 'https://brlebtag.github.io/Weasel/';
  const TEXT = '✎ Abrir na página';

  // { data, name, extra } do endereço, ou null quando ele não é um link do guia
  function parseLink(hash) {
    const m = /^#?codigo=([A-Za-z0-9_-]+)(?:&nome=([^&]*))?(?:&junto=([A-Za-z0-9_-]+))?$/.exec(hash || '');
    if (!m) return null;
    let name = '';
    try { name = decodeURIComponent(m[2] || ''); } catch (e) { name = ''; }
    return { data: m[1], name, extra: m[3] || null };
  }

  // o texto de um pedaço do link (uma Promise); um link quebrado dá um Error com a mensagem em português
  async function inflate(data) {
    if (typeof DecompressionStream === 'undefined') throw new Error('este navegador não sabe abrir o link (o Chrome, o Edge, o Firefox e o Safari de 2023 para cá sabem)');
    let bytes;
    try {
      const b64 = data.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
      bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    } catch (e) { throw new Error('o link está quebrado (faltou um pedaço dele?)'); }
    let text;
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      text = await new Response(stream).text();
    } catch (e) { throw new Error('o link está quebrado (faltou um pedaço dele?)'); }
    if (text.length > LINK_MAX) throw new Error('o código do link é grande demais para um exemplo');
    return text.replace(/\r\n?/g, '\n');
  }

  // o contrário: um texto comprimido, em base64 de URL (Arquivo › Copiar o link deste desenho)
  async function deflate(text) {
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  // o link de um desenho: name (com ou sem .weasel), o código e os arquivos que ele usa ({ nome: texto })
  async function makeLink(name, code, extra) {
    const list = Object.keys(extra || {});
    return `${PAGE}#codigo=${await deflate(code)}&nome=${encodeURIComponent(name.replace(/\.weasel$/i, ''))}${list.length ? `&junto=${await deflate(JSON.stringify(extra))}` : ''}`;
  }

  // { code, files: Map nome → texto } de um link lido pelo parseLink
  async function decodeLink(l) {
    const code = await inflate(l.data);
    const files = new Map();
    if (l.extra) {
      let o;
      try { o = JSON.parse(await inflate(l.extra)); } catch (e) { throw new Error(e.message.startsWith('o ') ? e.message : 'o link está quebrado (os arquivos que vêm junto)'); }
      for (const k of Object.keys(o || {})) if (typeof o[k] === 'string' && /^[\w.-]+\.weasel$/.test(k)) files.set(k, o[k].replace(/\r\n?/g, '\n'));
    }
    return { code, files };
  }

  // o nome limpo, com .weasel no fim
  function cleanName(n) {
    const t = String(n || '').trim().replace(/\.weasel$/i, '').replace(/[\\/:*?"<>|]/g, '-').replace(/^\.+/, '');
    return (t || 'guia') + '.weasel';
  }

  // onde o exemplo entra na lista: { name, add }. O mesmo nome com o mesmo texto só abre (add: false); com outro texto
  // (você mudou o exemplo), o exemplo entra com um nome novo, e o seu fica. O nome do guia termina num número
  // (guia-02-formas-3): a cópia ganha (2), (3)…, e não vira o exemplo 32
  function fromLink(files, name, text) {
    const base = cleanName(name);
    if (files.get(base) === text) return { name: base, add: false };
    if (!files.has(base)) return { name: base, add: true };
    const stem = base.replace(/\.weasel$/, '');
    for (let i = 2; ; i++) {
      const n = `${stem} (${i}).weasel`;
      if (files.get(n) === text) return { name: n, add: false };
      if (!files.has(n)) return { name: n, add: true };
    }
  }

  // os arquivos entre aspas que um código usa (include, actor, ref, audio, cues…): os nomes, como estão escritos
  const usedNames = (text) => [...String(text).matchAll(/"([^"\n]+\.(?:weasel|wav|mp3|ogg|opus|m4a|flac|png|jpe?g|gif|webp|json|tsv|txt|ferret|wombat))"/gi)].map((m) => m[1]);

  W.guiaLink = { PAGE, TEXT, LINK_MAX, SHARE_MAX, makeLink, parseLink, decodeLink, fromLink, cleanName, usedNames };
})(window.Weasel = window.Weasel || {});
