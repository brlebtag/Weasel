# A variante que mostra o que ela mesma esconde

**Situação:** feito na 1.125.0 (01/12/2026): o aviso (veja "Como ficou").

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao desenhar o HUD (`arte/hud/`). O
pacote saiu pelo caminho do guia: um tema, uma peça por arquivo, o `weasel build` com a folha, e o
painel com `godot ui=panel`, conferido no Godot com o `--godot-check`. Uma variante, porém, saiu
vazia, e nada avisou.

## O problema

O botão redondo tinha a camada `botao` e, dentro dela, o botão em cima e o apertado, escondido:

```weasel
layer botao
ellipse botao 60,60 58 c=painel_cheio ink=line
ellipse anel 60,60 54 c=none ink=traco inkc=osso
ellipse botao_baixo 60,64 58 c=painel_cheio ink=line hidden
ellipse anel_baixo 60,64 54 c=none ink=traco inkc=osso hidden

variant apertado hide=botao,anel show=botao_baixo,anel_baixo
```

- O `botao_apertado.png` saiu só com a sombra.
- O `hide=botao` escondeu a forma `botao` e também a camada `botao` inteira. A referência diz isso: "um nome que é forma e camada troca as duas".
- O `show=botao_baixo,anel_baixo` mostrou duas formas dentro de uma camada escondida. Por isso nada apareceu.
- O `--check` não disse nada, e o `--at` só mostrou a sombra. Foi preciso ler a referência para achar o motivo.

## A proposta

O `--check` avisa quando uma variante mostra (`show=`) uma forma que fica numa camada que a mesma
variante esconde (`hide=`). Por exemplo: "variant apertado: o show= mostra botao_baixo e anel_baixo,
mas elas estão na camada botao, que o hide=botao esconde (botao é o nome da forma e da camada)".
O aviso vale também com duas variantes juntas (`--variant a+b`).

## Conferido nesta conversa (01/12/2026)

- Com o Weasel 1.124.0: o `--at 60,12 --variant apertado` lista só a sombra. Trocando o nome da
  camada para `frente`, o apertado aparece (o botão desce 4 px e cobre a sombra).

## Analisado no Weasel (01/12/2026)

- **Confere.** Reproduzido num botão de teste (em `.claude/prototipos/variante`): a variante `apertado` sai só com a sombra, e o `--check` diz "sem erros", com ou sem `--variant apertado`.
- **De onde vem:** em [js/lang.js](../../js/lang.js), o `show=` e o `hide=` de uma variante valem para a forma **e** para a camada com aquele nome. O `hide=botao` esconde a forma `botao` e a camada `botao`. O `show=botao_baixo` mostra a forma, mas ela continua numa camada escondida. A regra está na referência e continua: o nome repetido é legal.
- **O mesmo acontece sem o nome repetido:** uma forma que o `show=` mostra numa camada com `hidden` (`layer extra hidden`, `variant festa show=chapeu`) também não aparece, se a variante não mostra a camada. Também passa calado hoje, e o aviso deve pegar os dois casos.
- **Medido:** um protótipo (`medida.js`, no `npm run corpus`) procura, em cada variante, as formas do `show=` que ficam numa camada escondida nela. Ele acha o botão e o caso da camada `hidden`. Nas 34 variantes dos 638 desenhos do repositório, não acha nenhuma: o aviso não pega nenhum desenho de hoje.
- **Onde fica o aviso:** no parse, junto do aviso que já existe para o `show=`/`hide=` com um nome que não é forma nem camada. Assim ele sai no `--check`, no editor e em toda exportação, na linha da `variant`. Duas partes:
  - cada variante sozinha, sempre (sem precisar do `--variant`);
  - a soma `a+b`, quando ela é lida (`--variant a+b`, ou o `--overlay` com a soma): por exemplo, quando `a` mostra uma forma e `b` esconde a camada dela.
- **A mensagem**, como no plano, com a causa e o que fazer: "variant apertado: o show= mostra botao_baixo e anel_baixo, mas elas ficam na camada botao, que esta variante esconde (o hide=botao vale para a forma e para a camada com esse nome). Mostre a camada também (show=botao), ou dê outro nome à camada". No caso da camada `hidden`: "…na camada extra, que está escondida (layer extra hidden). Mostre a camada também (show=extra)".
- **Recomendação:** só o aviso, como o plano. Pequeno, uma versão.

## No Weasel e no jogo

- **Weasel:** um aviso a mais no `--check`. O que existe não muda.
- **Jogo:** nada; é para não perder tempo com uma imagem vazia.

## Para decidir

1. Só o aviso, ou também não deixar o nome repetido (uma forma com o nome da camada dela)? Recomendo
   só o aviso: o nome repetido é legal e às vezes útil. **Depois da análise:** só o aviso, que pega também a forma mostrada numa camada `hidden`.

## Como ficou (1.125.0, 01/12/2026)

- **O aviso:** no parse ([js/lang.js](../../js/lang.js)), ao lado do aviso do nome que não é forma nem camada. Ele sai no `--check`, no editor e em toda exportação, no `show=` da `variant`.
  - **Cada variante sozinha:** uma forma do `show=` que fica numa camada escondida nela. A camada pode estar escondida pelo `hide=` da própria variante (um nome que é forma e camada esconde as duas) ou por um `layer … hidden` que a variante não mostra.
  - **A soma (`a+b`), quando ela é lida:** uma parte mostra a forma, e outra esconde a camada dela. O que cada parte já avisa sozinha não se repete.
- **O que fazer muda com a causa:**
  - um nome que é forma e camada: "Dê outro nome à camada (ou à forma botao), para o hide= esconder só a forma";
  - um `layer … hidden`: "Mostre a camada também (show=enfeite)";
  - uma camada no `hide=` (só camada): tirar a camada do `hide=`, ou pôr as formas mostradas noutra camada;
  - na soma: a variante que esconde pode esconder só as formas, ou a camada ganha outro nome.

  O plano sugeria "mostre a camada também" para o botão, mas ali isso não funciona: o `show=botao` mostraria também a forma `botao`, e o `hide=` dela vence.
- **Medido:** nenhuma das 34 variantes dos desenhos do repositório avisa. O caso novo [test/casos/variante_desfeita.weasel](../../test/casos/variante_desfeita.weasel) tem os três jeitos (o botão, a camada `hidden` e a soma `festa+noite`), e o teste dos avisos guarda as mensagens.
- **O guia e a skill:** o capítulo 6 e a referência dizem a regra e o aviso; a skill do repositório diz para não dar à forma o nome da camada dela.
