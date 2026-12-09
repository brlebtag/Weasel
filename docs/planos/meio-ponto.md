# O quadro em meio ponto: o `offset` do Sprite sempre inteiro

**Situação:** proposta (09/12/2026); esperando você.

**Origem:** achado pela foto no Godot (1.130.0, plano [A foto no Godot](foto-no-godot.md)). Fotografando o Carcereiro do ZombieEscapeRoom, 40 dos 352 quadros saíram diferentes das folhas, sem nenhum erro nos dados.

## O problema

Na cena do Godot por quadros, o `Sprite` tem um `offset`: o quanto o quadro fica longe da origem do nó (o `root=`, entre os pés). Quando esse número termina em ,5, o quadro fica **a meio ponto** da tela, e o Godot desenha cada ponto da imagem entre dois pontos da tela:

- **com o filtro linear** (o padrão do Godot), o personagem sai borrado;
- **com o filtro de pixel**, o Godot pula uma coluna da imagem e repete outra. Na foto do Carcereiro, há duas colunas iguais lado a lado, e o valor da coluna pulada não aparece em lugar nenhum.

**De onde vem** ([js/godot.js](../../js/godot.js), `sceneText`): `offset = (recorte − root) × escala`. O recorte em volta do desenho é sempre inteiro no papel, e o meio ponto aparece em dois casos:

- **com `-s 0.5`:** quando o recorte começa num ponto ímpar em relação ao `root`. O Carcereiro tem `root=360,880` e o recorte começa em 21, então (21 − 360) × 0,5 = −169,5;
- **sem `root=`, mesmo com `-s 1`:** o `root` padrão é o meio da base do recorte. Com a largura ímpar, o meio cai em ,5.

## Medido

**Nos desenhos do repositório** (`npm run corpus`, com a conta do `sceneText` em `.claude/prototipos/meio/medida.js`), dos 217 com animação:

| | Com `-s 0.5` | Com `-s 1` |
|---|---|---|
| em meio ponto | 106 | 17 |
| com `root=` escrito | 36 | 0 |
| com o `root` padrão | 70 | 17 |

Exemplos: o chefe (−54,5), o furão (−39,5 e −51,5), o fantasma (−185,5 no y).

**No ZombieEscapeRoom**, só lendo os `.tscn` exportados:
- **com meio ponto:** o Carcereiro (−169,5), a Cobaia (−79,5), a Rastejante (−51,5) e vários objetos das celas (`caixa`, `cama`, `cardapio`, `lampada`, `prateleira`, `teclado`);
- **com `offset` inteiro:** o soldado e alguns objetos.

## A proposta

**Arredondar o `offset` na cena, e só ele.** Em `sceneText`, o `off` (e o `offFlip`, que sai dele) passa a ser inteiro. As pistas que espelham o Sprite gravam o `offset` a partir dessa mesma conta, então elas mudam junto.

- **As imagens não mudam:** as folhas, os adesivos, as folhas inteiras e o normal map saem iguais, byte a byte. Só o número do `offset` no `.tscn` muda.
- **O que anda:** o desenho anda até meio ponto em relação à origem do nó. Com `-s 0.5`, isso é 1 ponto do papel; o pé fica no máximo meio ponto da tela acima ou abaixo do chão, o que não se vê.
- **As caixas e os pontos** continuam no lugar deles em relação à origem do nó (não usam o `offset`). Com o desenho andando meio ponto, eles ficam meio ponto longe do desenho: também não se vê. A conferência pode medir isso.
- **O lado do arredondamento:** para baixo no x e no y (`Math.floor`). O pé nunca fica abaixo do chão, e o espelhado (`offFlip = −(off + largura)`) continua o mesmo desenho, espelhado em volta da origem.

**Outros caminhos, que não recomendo:**
- **Mudar o recorte**, para o `offset` sair inteiro sem andar o desenho. O recorte mudaria meio ponto, e todas as imagens sairiam desenhadas de novo, um pouco diferentes. Muda mais do que precisa.
- **Uma palavra nova** (`godot snap`), deixando o meio ponto como padrão. O meio ponto é um defeito, e ninguém o escolheria de propósito.

**A conferência:**
- a foto (`--foto`) deixa de avisar o meio ponto nas cenas novas e continua avisando nas exportadas antes;
- o `--godot-check` pode ganhar uma linha `aviso` para uma cena antiga com `offset` em meio ponto, sem precisar da janela da foto: "exporte de novo".

## No Weasel e no jogo

- **Weasel:**
  - o arredondamento no `sceneText`;
  - o aviso no `--godot-check`;
  - um caso no teste: uma cena com o recorte ímpar, que hoje dá ,5 e passa a dar inteiro;
  - o `npm run corpus` com a medida, que deve cair a zero;
  - as referências do teste que gravam um `.tscn` com ,5 mudam de propósito (só o número do `offset`).
- **O que existe muda:** o `offset` das cenas exportadas de novo. Pela regra do projeto, o commit diz "pode mudar o `offset` da cena", mesmo sem nenhuma imagem mudar.
- **Jogo:** exportar de novo o Carcereiro, a Cobaia, a Rastejante e os objetos com meio ponto, e conferir com `--foto`. Os personagens param de borrar (ou de pular colunas), e nada mais muda no jogo.

## Para decidir

1. **Consertar por padrão ou com uma palavra nova?** Recomendo por padrão: o meio ponto é um defeito, as imagens não mudam, e o desenho anda no máximo meio ponto.
2. **O lado do arredondamento:** recomendo para baixo (`Math.floor`): no y, o desenho sobe meio ponto, e o pé nunca fica abaixo do chão (−378,5 vira −379). Arredondar para o mais perto (`Math.round`) leva o ,5 sempre para cima (−378,5 vira −378), e aí o desenho desce meio ponto e o pé afunda no chão.
3. **O aviso no `--godot-check` para as cenas antigas:** recomendo junto, na mesma versão.
4. **Um protótipo antes?** Recomendo conferir direto na versão: exportar o Carcereiro (numa cópia) e ver, com `--foto`, que os 352 quadros batem sem aviso de meio ponto.
