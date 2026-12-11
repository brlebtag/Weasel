# Abrir o exemplo do guia na página, com um clique

**Situação:** feito em 11/12/2026, na versão 1.148.0, com os caminhos 2 e 3 juntos. Veja "Como ficou" no fim.

## O que falta hoje

O guia do Weasel tem 512 blocos ` ```weasel `, e cada um já ganha a sua imagem pelo `docs/guia/gerar.js` (`<!-- gerar: img/nome.png … -->`). Quem lê vê o resultado. Mas, para **mexer** no exemplo, a pessoa precisa:

1. copiar o código;
2. abrir a página;
3. criar um desenho novo;
4. colar o código.

Num guia que diz "mude o raio para 40 e veja", esse caminho cansa.

## O que muda no Weasel

**O link.** Depois de cada bloco ` ```weasel `, o guia ganha um link "✎ Abrir na página":

```text
https://brlebtag.github.io/Weasel/#codigo=<o código comprimido>&nome=guia-02-formas-3
```

- O código vai **dentro do próprio endereço**, comprimido (deflate cru, em base64 de URL). Não precisa de servidor nem de arquivo guardado.
- O que vem depois do `#` não é mandado ao servidor, então o limite de 8 mil caracteres dos servidores não vale. O que vale é o do navegador, de uns 2 milhões de caracteres no Chrome e no Firefox.

**A página** lê o `#codigo=` ao abrir, e também quando o endereço muda:

- o exemplo entra como um desenho novo na lista (`weasel.files`), com o nome do guia (`guia-02-formas-3.weasel`), ao lado dos seus;
- o endereço volta ao normal, para recarregar a página não abrir o exemplo de novo;
- o mesmo link de novo só mostra o desenho;
- se você mudou o exemplo, o do link entra como `guia-02-formas-3 (2)`, e o seu fica;
- um link quebrado dá uma mensagem em português;
- a página recusa um código grande demais (200 mil caracteres): é uma trava contra um link estranho, e não um limite do navegador.

**A regra** fica num arquivo sem página, como o `js/musicas.js` do Ferret: ler o endereço, descomprimir e escolher o nome. Assim, um teste no Node confere tudo sem navegador. O Node 18 já tem o `DecompressionStream`, o mesmo do navegador.

**O guia.** O `docs/guia/gerar.js` passa a escrever os links também, no mesmo passo em que faz as imagens:

- o `npm run docs` escreve ou troca o link de cada bloco;
- o `gerar.js --check` (que já roda no `npm test`) avisa quando um link não abre exatamente o código do bloco: "rode npm run docs";
- o link compara o código **aberto**, e não os bytes comprimidos, porque outra versão do Node pode comprimir de outro jeito.

## O que não cabe num link só

Alguns exemplos dependem de outros arquivos:

- o `include` e o `actor` acham arquivos de `exemplos/`;
- um bloco com `<!-- arquivo: rosto.weasel -->` vira um arquivo que o bloco de baixo usa.

Para esses, há três caminhos:

1. **Sem link** (o mais simples): o bloco que usa um arquivo de fora fica sem o link, e o guia diz onde está o exemplo inteiro.
2. **O link leva os arquivos juntos:** o endereço carrega o bloco e os arquivos de que ele precisa, e a página abre todos. Um personagem com animações pode dar um link de 10 a 30 mil letras: o navegador aceita, mas o `.md` cru fica pesado.
3. **A página já conhece os exemplos:** se a página do Weasel tem os arquivos de `exemplos/` (como o Ferret tem o `js/examples.js`), o link leva só o bloco, e o `include` acha o resto lá.

**Recomendação:** começar pelo caminho 1, e medir quantos dos 512 blocos ficam sem link. Se forem muitos, partir para o 3, ou para o 2 nos poucos que restarem.

## O que muda no jogo

Nada. É só o guia e a página.

## As etapas

0. **Medir** (sem versão): quantos blocos dependem de arquivo de fora, e o tamanho dos links (o maior, a média). O resultado volta para este plano.
1. **O link** (uma versão): a regra, a página, os links no guia pelo `gerar.js`, o teste e a referência ("Na página"). Os blocos com arquivo de fora ficam sem link, como no caminho 1.
2. **Se a medida pedir:** os blocos com arquivo de fora, pelo caminho 3 ou pelo 2.

## Recomendações

1. Copiar o jeito do Ferret, para os dois irmãos funcionarem igual: o mesmo `#codigo=…&nome=…`, as mesmas mensagens e o mesmo `(2)`.
2. Esperar o Ferret 0.36.0 estar no ar e o link ter sido testado na página publicada.
3. As imagens continuam como estão: o `gerar.js` já faz.

## O que falta decidir

1. O texto do link: "✎ Abrir na página", "Abrir no editor" ou outro?
2. O caminho para os blocos que usam arquivos de fora: começar pelo 1, como recomendado?
3. No modo pasta do servidor local, o link abre o desenho como arquivo novo na pasta, ou só avisa, como no Ferret?

## A medida (etapa 0, 11/12/2026)

Medido com os blocos do `docs/guia/blocos.js` e o link comprimido como no plano (deflate cru, base64 de URL).

- **510 blocos.** 376 (74%) não usam nenhum arquivo de fora. O link deles tem 442 letras em média (mediana 362); o maior, 4.010 (capítulo 17, as três vistas). Só 5 passam de 2.000.
- **134 usam um arquivo de fora** (26%). Pelo caminho 1, um em cada quatro exemplos ficaria sem link. Mas eles se dividem assim:
  - **62 usam só arquivos de `exemplos/` que a página já tem** (`js/examples.js`: o cavaleiro, a coruja, a noite…). A página já sabe trazê-los: o "Arquivo › Exemplos" copia os `deps` de um exemplo para a lista, e os sons pelo `W.exampleMedia`. O link precisa só achar os nomes no `include` e no `actor`.
  - **52 usam um `<!-- arquivo: … -->` do próprio guia** (a vila, o rosto…). Pelo caminho 2, o link leva esses arquivos juntos: a mediana fica em 460 letras, e o maior em 1.156. Bem menos que os 10 a 30 mil que o plano temia.
  - **13 são o próprio `<!-- arquivo: … -->`**, sem usar outro: o link abre o arquivo sozinho, com o nome dele.
  - **7 usam o que a página não tem:** o `chefe.weasel` (5 blocos; ele está em `exemplos/`, mas não em `js/examples.js`), o `logo_tracado.weasel` (1) e imagens (`../docs/logo.png`, `rascunho.png`).
- **Com os caminhos 2 e 3 juntos, 503 dos 510 blocos ganham o link.** Pondo o chefe no `js/examples.js`, sobram só os 2 com imagem.
- A página não usa o `#` do endereço para nada hoje: o `#codigo=` não briga com nada.
- O Ferret 0.36.0 ainda não está comitado (os capítulos do guia dele estão mudados no disco).

## Como ficou (1.148.0)

As decisões: o texto "✎ Abrir na página"; os caminhos 2 e 3 juntos, já na primeira versão, como a medida pediu; no modo pasta, o link só avisa, como no Ferret. O Ferret 0.36.0 ainda não estava publicado: o Weasel copiou o jeito dele (o mesmo `#codigo=…&nome=…`, as mesmas mensagens e o mesmo `(2)`) sem esperar.

- **A regra** mora em `js/guia-link.js`, sem a página: ler o endereço, abrir o código, escolher o nome. O teste `_guialink` confere tudo no Node (o `DecompressionStream` do Node é o mesmo do navegador).
- **Os arquivos de fora:** os do guia (`<!-- arquivo -->`) vão no próprio link, num `&junto=` (um JSON comprimido com o nome e o texto de cada um). Os de `exemplos/` que a página já tem (o cavaleiro, a coruja…), e os sons deles, a página traz, como o Arquivo › Exemplos (com os `deps` de cada exemplo). Nenhum arquivo seu é trocado: um que você já tem fica como está.
- **O nome:** `guia-<capítulo>-<n>`, onde n conta os blocos do capítulo. Um bloco `<!-- arquivo: rosto.weasel -->` abre com o próprio nome (`rosto.weasel`), para o `include` dos blocos de baixo achá-lo.
- **Os números:** 503 dos 510 blocos ganharam o link. Os 7 sem link usam o `chefe.weasel` (5 blocos; ele está em `exemplos/`, mas não no menu de exemplos), o `logo_tracado.weasel` e imagens. O chefe ficou fora do menu: pô-lo lá muda o Arquivo › Exemplos, e isso pede um "pode fazer" próprio.
- **O `gerar.js`** descobre o que cada bloco usa pelo que ele pede ao ser lido (o `include`, o `actor` e os sons), e não por um palpite no texto. O `npm run docs` escreve os links; o `node docs/guia/gerar.js --links` escreve só os links, sem fazer as imagens de novo; o `--check` (no `npm test`) confere que cada link abre o código do seu bloco, comparando o texto aberto.
- **Conferido no navegador do Claude**, com links do guia trocados para a página local: um bloco simples; o mesmo link de novo (só mostra); o exemplo mudado (o link entra como `(2)`); um bloco com `&junto=` (o `pecas.weasel` veio junto); um filme com a coruja (a coruja e a fala vieram do menu de exemplos, sem erros); e um link quebrado (a mensagem em português).
- **O tamanho:** os links somam uns 230 mil caracteres aos capítulos, uma linha depois de cada bloco.
