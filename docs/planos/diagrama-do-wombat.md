# Um diagrama do Wombat no filme

**Situação:** proposta de 11/12/2026, vinda da sessão do Wombat (o Wombat 0.30.0 já fez a parte dele). Espera o "pode fazer".

O Wombat é o irmão dos diagramas: um arquivo `.wombat` vira um SVG, com as caixas e as linhas arrumadas sozinhas. Um filme que explica um sistema (uma loja, um deploy, um jogo por dentro) precisa do diagrama dele. A ideia: o filme diz o nome do `.wombat`, e o Weasel mostra o desenho que o Wombat faz. Assim, o diagrama do filme é sempre o do código.

## O que já existe

**No Wombat (0.30.0):**

```
node cli/wombat.js loja.wombat -o loja.svg --json -q
```

- Ele responde em JSON: `{ "picture": "loja.svg", "width", "height", "version", "boxes": [...], ... }`.
- Com erro, responde `{ "file", "version", "errors": [{ "file", "line", "col", "text" }], "warnings": [...] }`, e sai com o código 1.
- O mesmo arquivo dá o mesmo SVG, byte a byte.
- É o mesmo jeito de chamar do Ferret, que o Weasel já usa desde a 1.146.0 (`cli/trilha.js`).

**No Weasel:** nada põe uma imagem pronta dentro do quadro. O `ref` é uma imagem guia, que só sai com `--refs`. Tudo o que aparece num filme é desenhado pelo próprio Weasel. Esta é a parte grande do plano: a imagem não existe hoje.

## Um achado: as letras do SVG

Conferi com o `examples/deploy.wombat`. O SVG normal escreve as letras como `<text>`, com a fonte Inter e outras de reserva (`Segoe UI`, `Arial`…). Quem desenha o SVG usa as fontes do computador. Então a mesma imagem sairia diferente em outro computador, e no navegador diferente da linha de comando. Isso quebra a regra do Weasel: o mesmo arquivo dá a mesma imagem.

O Wombat já tem a saída certa: **`--text-curves`** desenha as letras como contornos. Medido no `deploy.wombat`: 25 `<path>`, nenhum `<text>`, 48 KB (contra 4,6 KB). O `@napi-rs/canvas` da linha de comando abre um SVG direto (conferido), e o navegador também.

## O que muda no Weasel

### A palavra

Três caminhos:

1. **`actor loja "docs/loja.wombat" 40,60 scale=0.8`**: o diagrama é um ator sem ossos. Ele ganha de graça tudo o que um ator já tem no filme: a posição e a escala, o `opacity`, o movimento (`at 2s loja.x=300`), a entrada e a saída por plano, a câmera, a ordem na frente e atrás. O que não serve a uma imagem (`pose`, `lips=`, `look`) dá erro em português: "loja é um diagrama do Wombat: ele não tem ossos".
2. **`image loja "docs/loja.wombat" 40,60 w=600`**: uma instrução nova, que também abriria um `.png` ou um `.svg`. Serve fora dos filmes (num desenho parado). Mas precisa de tudo de novo: animar, a câmera, a ordem, as vistas.
3. **`diagram`**: uma palavra só para o Wombat. A mais clara de ler, a menos útil.

**Recomendação: o 1 (`actor`).** Num filme, o que aparece e se mexe é ator. O diagrama entrar, crescer, sumir e a câmera chegar perto já funcionam sem uma linha nova. O `image` do caminho 2 pode vir depois, se um desenho parado precisar.

### A ponte: `cli/wombat.js`

Igual ao `cli/trilha.js`:

- **Onde está o Wombat:** a variável `WEASEL_WOMBAT` (a pasta, ou o `cli/wombat.js`), ou uma pasta `Wombat` ao lado da do Weasel.
- **Ele roda** `wombat arquivo.wombat -o x.svg --text-curves --json -q` e lê a resposta.
- **O cache:** `.weasel-cache/wombat/<md5>.svg`, ao lado do filme. O md5 é o texto do diagrama mais a versão do Wombat. A pasta `.weasel-cache` já tem o `.gitignore`.
- **Um erro no diagrama é erro no filme**, com a linha do `.wombat`: `loja.wombat:12:5: …`. Os avisos do Wombat (caixas umas sobre as outras, linhas que se cruzam) viram avisos no filme.
- O Wombat é a pasta ao lado; sem ele, o erro diz como achá-lo, como o "não achei o Ferret".

**O `import`:** um `.wombat` não lê outro arquivo (o Wombat respondeu em 11/12/2026: o `<<include>>` e o `<<import>>` da UML são linhas do desenho). Então o md5 do texto mais a versão basta, como no Ferret. Se um dia o Wombat ganhar um `include`, o plano dele avisa o Weasel.

### SVG ou PNG

**SVG com `--text-curves`.** O Weasel desenha o SVG no tamanho de cada quadro: com a câmera chegando perto, as linhas continuam nítidas. O PNG do Wombat também é igual em todo lugar (ele desenha as letras com os contornos dele), mas borra quando a câmera aproxima.

Na exportação em SVG do Weasel, o diagrama entra como `<image>` com o SVG dentro. No Godot, um filme não vai, então nada muda.

### No editor

Como a trilha do Ferret:

- **pelo servidor** (`npm run web -- --dir pasta`): `/__dir/wombat?p=…` chama o Wombat e manda o SVG; quando o `.wombat` muda na pasta, o diagrama é desenhado de novo;
- **aberto direto** (o `index.html`), ele não tem como chamar o Wombat: o ator aparece como uma caixa com o nome do arquivo, e um aviso diz como abrir.

## O que muda no jogo

Nada. É só o filme.

## As etapas

0. **Protótipo** (sem versão, fora do repositório): um ator com o SVG do `deploy.wombat`, na linha de comando. Medir o tempo de desenhar o SVG de 48 KB em cada quadro (e se vale guardar a imagem pronta por tamanho), e ver se a imagem do navegador e a da linha de comando ficam parecidas. O resultado volta para este plano.
1. **O ator com um `.wombat`** (uma versão): `cli/wombat.js`, o cache, os erros e os avisos, o ator sem ossos no filme (posição, escala, opacidade, movimento, câmera), o SVG do Weasel, o teste com um Wombat de mentira (como o `test/ferret-falso`), e o guia (capítulo 19 ou 18, a referência do `actor`, o capítulo 25, a ajuda, o README, as skills).
2. **O editor** (uma versão): `/__dir/wombat` e o aviso fora do modo pasta.

## Para depois

- **Apontar para uma caixa:** a resposta do Wombat traz onde fica cada caixa (`boxes`: `x`, `y`, `w`, `h`). Um filme poderia usar isso: a câmera ir até a caixa `prod`, ou uma seta apontar para ela. Fica para um plano próprio, quando um filme pedir.
- O `image` do caminho 2, para um desenho parado.

## Recomendações

1. A palavra `actor`, com o `.wombat`.
2. SVG com `--text-curves`, para a imagem não depender das fontes do computador.
3. Copiar a ponte do Ferret: a variável, a pasta ao lado, o cache e as mensagens, para os três irmãos funcionarem igual.
4. Começar pelo protótipo: desenhar um SVG grande em cada quadro pode pesar num filme longo.

## O que falta decidir

1. A palavra: `actor` (recomendado), `image` ou `diagram`?
2. SVG com `--text-curves` (recomendado) ou PNG?
3. As duas etapas (a linha de comando e o editor) ou só a primeira por agora?
