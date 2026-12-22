/* Weasel — as versões anteriores de cada arquivo (Arquivo › Versões anteriores…, js/ui-versions.js), guardadas neste navegador (IndexedDB,
   à parte dos arquivos: um erro aqui não atrapalha a edição). Uma versão entra quando se começa a mexer num arquivo
   (como ele estava ao abrir), a cada EVERY de trabalho, antes de voltar a uma versão e antes de excluir ou trocar um
   arquivo. Ficam as KEEP últimas de cada um. A janela mostra a imagem de cada uma; voltar é uma edição só (Ctrl+Z desfaz).
   Os arquivos também moram aqui quando não cabem no localStorage (W.files, usado pelo js/app.js). */
(function (W) {
  'use strict';
  const KEEP = 20, EVERY = 5 * 60 * 1000;

  // ---------- o banco ----------
  let opening = null;
  const open = () => opening || (opening = new Promise((res) => {
    try {
      const r = indexedDB.open('weasel-arquivos', 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('files');
        r.result.createObjectStore('versions', { keyPath: 'id', autoIncrement: true }).createIndex('file', 'file');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  }));
  // fn(loja) numa transação; a resposta só vale quando ela termina (com o disco cheio, o erro vem no fim)
  async function run(name, mode, fn) {
    const db = await open();
    if (!db) throw new Error('sem armazenamento');
    return new Promise((res, rej) => {
      const t = db.transaction(name, mode), rq = fn(t.objectStore(name));
      t.oncomplete = () => res(rq && rq.result);
      t.onerror = t.onabort = () => rej(t.error || new Error('não gravou'));
    });
  }
  W.files = {
    // todos os arquivos de uma vez, no lugar dos que estavam
    save: (map, current) => run('files', 'readwrite', (s) => { s.clear(); return s.put({ files: [...map], current }, 'tudo'); }),
    load: () => run('files', 'readonly', (s) => s.get('tudo')),
    clear: () => run('files', 'readwrite', (s) => s.clear()),
  };

  // ---------- guardar uma versão ----------
  const last = new Map(); // arquivo → { at, src } da última guardada nesta página
  const of = (file) => run('versions', 'readonly', (s) => s.index('file').getAll(file));
  let chain = Promise.resolve(); // uma por vez, na ordem
  function keep(file, src) {
    if (!src || !src.trim() || src === W.blankProgram) return chain;
    last.set(file, { at: Date.now(), src });
    chain = chain.then(async () => {
      const list = await of(file);
      if (list.length && list[list.length - 1].src === src) return;
      await run('versions', 'readwrite', (s) => {
        for (const v of list.slice(0, Math.max(0, list.length + 1 - KEEP))) s.delete(v.id);
        return s.add({ file, at: Date.now(), src });
      });
    }).catch(() => { /* cheio ou sem armazenamento: o arquivo continua salvo do jeito de sempre */ });
    return chain;
  }
  const seen = new Map(); // arquivo → o texto de quando ele foi aberto
  W.versions = {
    KEEP, keep, of,
    ready: () => chain,
    opened(file, src) { seen.set(file, src); },
    // a cada gravação do editor: no começo do trabalho, como o arquivo estava; depois, uma a cada EVERY
    saved(file, src) {
      const was = seen.get(file), l = last.get(file);
      if (was !== undefined && was !== src) { seen.delete(file); keep(file, was); last.set(file, { at: Date.now(), src: was }); return; }
      if (was === undefined && l && l.src !== src && Date.now() - l.at > EVERY) keep(file, src);
    },
    async renamed(from, to) {
      try { const list = await of(from); await run('versions', 'readwrite', (s) => { for (const v of list) s.put(Object.assign(v, { file: to })); return null; }); } catch (e) { /* fica com o nome velho */ }
      if (last.has(from)) last.set(to, last.get(from));
    },
    all: () => run('versions', 'readonly', (s) => s.getAll()),
  };
})(window.Weasel = window.Weasel || {});
