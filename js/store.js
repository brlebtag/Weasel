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
      const r = indexedDB.open('weasel-arquivos', 2);
      r.onupgradeneeded = () => {
        const has = (n) => r.result.objectStoreNames.contains(n);
        if (!has('files')) r.result.createObjectStore('files');
        if (!has('versions')) r.result.createObjectStore('versions', { keyPath: 'id', autoIncrement: true }).createIndex('file', 'file');
        if (!has('disk')) r.result.createObjectStore('disk');
      };
      // outra aba com uma versão mais nova do Weasel precisa mudar o banco: esta solta
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; res(r.result); };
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

  // ---------- o arquivo no computador (Ctrl+S) ----------
  // No Chrome e no Edge, a página pode gravar no arquivo que a pessoa abriu (ou escolheu ao salvar): fica guardado qual é
  // o de cada desenho, com a data dele. Nos outros navegadores, W.disk.can é false, e o Ctrl+S baixa uma cópia.
  const TYPES = [{ description: 'Desenho do Weasel', accept: { 'text/plain': ['.weasel'] } }];
  const base = (n) => n.split('/').pop();
  W.disk = {
    get can() { return typeof window.showSaveFilePicker === 'function'; },
    remember: (name, handle, mtime) => run('disk', 'readwrite', (s) => s.put({ handle, mtime }, name)).catch(() => {}),
    forget: (name) => run('disk', 'readwrite', (s) => s.delete(name)).catch(() => {}),
    get: (name) => run('disk', 'readonly', (s) => s.get(name)).catch(() => undefined),
    // grava o texto; devolve o nome do arquivo no computador, ou null se a pessoa desistiu
    async save(name, text, o) {
      o = o || {};
      let r = o.other ? undefined : await this.get(name), handle = r && r.handle;
      if (handle) {
        // depois de recarregar a página, o navegador pede a permissão de novo
        const w = { mode: 'readwrite' };
        if (handle.queryPermission && (await handle.queryPermission(w)) !== 'granted' && (await handle.requestPermission(w)) !== 'granted') return null;
        let f = null;
        try { f = await handle.getFile(); } catch (e) { handle = null; } // apagado ou movido: pergunta onde gravar
        // outro programa mexeu nele depois da última vez: não passa por cima sem perguntar
        if (f && r.mtime && f.lastModified !== r.mtime && (await f.text()) !== text && !confirm(`"${handle.name}" mudou no computador depois que você abriu. Gravar por cima?`)) return null;
      }
      if (!handle) {
        try { handle = await window.showSaveFilePicker({ suggestedName: base(name), types: TYPES }); } catch (e) { if (e && e.name === 'AbortError') return null; throw e; }
      }
      const out = await handle.createWritable();
      await out.write(text);
      await out.close();
      await this.remember(name, handle, (await handle.getFile()).lastModified);
      return handle.name;
    },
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
