# Estilo: interface vitoriana de caça aos vampiros

O pedido: interface minimalista e limpa para um RPG de fantasia sombria vitoriana, sobre caçar vampiros. Ícones brancos de uma cor só, com espaço negativo e positivo. Painéis com molduras brancas ornamentadas, sobre fundo preto ou azul-escuro acinzentado, com uma textura de ruído e manchas. Divisórias ornamentadas sem contorno preto. Painéis opacos e semitransparentes. Um modal de diálogo lateral no estilo de Disco Elysium. Sem imagens de referência.

## A ideia em uma frase

Papel de luto sobre ardósia: tudo o que é desenho é **branco-osso**, tudo o que é fundo é **escuro e manchado**. Nada de terceira cor.

## A paleta

| Nome | Cor | Para quê |
|---|---|---|
| `ink` | `#ebe6da` | o branco-osso: molduras, ornamentos, ícones, divisórias. É a tinta, para a pixel art não perder as linhas finas |
| `brilho` | `#ffffff` | o branco puro, só no `hover` |
| `apagado` | `#6f6c67` | o branco gasto: o slot bloqueado e o que está desligado |
| `noite` | `#0b0d11` | o preto do fundo opaco mais escuro (modal) |
| `ardosia` | `#1b222c` | o azul-escuro acinzentado dos painéis opacos e dos botões |
| `vidro` | `#121820b0` | o fundo semitransparente (70%) |
| `mancha` | `#34404f` | as manchas claras da textura |
| `nodoa` | `#030406` | as manchas escuras da textura |
| `grao` | `#d8d2c4` | os pontinhos do ruído (sempre com pouca opacidade) |
| `borda` | `#00000080` | o escuro das bordas de dentro (vinheta) |
| `nada` | `#00000000` | o transparente, para degradês e para o brilho desligado |
| `halo` | `nada` (no `hover`: `#ffffff59`) | a cor do brilho em volta da moldura |

## A linha

- Três grossuras: `linha=2` (o contorno de fora das molduras), `fino=1` (o filete de dentro, os ornamentos), `grosso=3` (só nos ícones, onde o traço precisa aguentar 32 px).
- Moldura **dupla**: um contorno de 2 e, 4 px para dentro, um filete de 1.
- Cantos **recortados para dentro** (um quarto de círculo mordido em cada canto), com uma bolinha no recorte. É o canto vitoriano do pacote.
- Ornamentos só nestes formatos: o losango, a bolinha, a voluta (um traço que enrola) e o traço que afina nas pontas (`taper`). Simetria sempre (`mirror=` e `flip=`).
- Nenhum contorno preto. As linhas são brancas sobre escuro, ou o vazio (`cut=`) dentro do branco.

## A luz

- Sem luz desenhada: a interface é chapada. `light=-0.6,-0.8` em todos os `canvas` (o padrão), sem `weight=`.
- Sem sombra projetada.
- O único brilho é o do `hover`: `glow=halo,5` na camada da moldura, com `halo` transparente fora do `hover`.

## O fundo e a textura

- Opaco: `ardosia` (botões, painel opaco, slots) ou `noite` (modal).
- Semitransparente: `vidro`, com as manchas e o ruído também transparentes.
- A textura tem três camadas, sempre na mesma ordem, recortadas pelo fundo (`clip=`): as **manchas** (blocos irregulares, `mancha` e `nodoa`, com `blur=`), o **ruído** (pontinhos de 1 px em `grao`) e a **vinheta** (as bordas de dentro mais escuras).
- A textura vem em ladrilhos de 128 × 128 (`def manchas` e `def ruido`), repetidos com `repeat`. Cada ladrilho tem um `seed` diferente, para não se ver a repetição.

## Os ícones

- 48 × 48, desenhados para serem lidos em 32 px. Silhueta branca cheia; o detalhe é **negativo** (vazios recortados, ou um vão entre um contorno e uma peça de dentro). Dentro de um vazio pode haver uma peça branca pequena (positivo dentro do negativo).
- Sem moldura e sem fundo: o slot é outra peça.
- Uma margem de 4 px em volta.

## O que não fazer

- Nenhuma cor além das da paleta (nem vermelho de sangue: o pedido é monocromático).
- Nenhum texto nos assets: o texto fica na camada `guide`.
- Nenhum contorno preto, nenhuma sombra projetada, nenhum degradê no branco.
- Nada de ornamento que não seja dos quatro formatos acima.

## As peças

| Grupo | Peça | Tamanho | Notas |
|---|---|---|---|
| botoes | `botao_largo` | 200 × 52 | o principal; ornamento nas pontas; `hover` |
| botoes | `botao_medio` | 152 × 40 | o secundário, fundo `vidro`; `hover` |
| botoes | `botao_redondo` | 52 × 52 | o de ícone (fechar, opções); `hover` |
| paineis | `painel_opaco` | 288 × 208 | inventário, ficha; moldura completa |
| paineis | `painel_vidro` | 256 × 128 | dica, HUD; fundo `vidro`, moldura mais leve |
| modais | `dialogo_lateral` | 400 × 720 | a coluna da direita (tela de 1280 × 720): retrato oval, placa do nome, falas, opções numeradas |
| icones | `cruz`, `estaca`, `pistola`, `lanterna`, `relogio`, `presas` | 48 × 48 | brancos, sem fundo |
| divisorias | `divisoria_floreio` | 256 × 24 | losango no meio, traços que afinam, volutas |
| divisorias | `divisoria_contas` | 256 × 16 | contas (bolinhas) e losangos em fila |
| slots | `slot_vazio` | 64 × 64 | moldura de slot, fundo `ardosia` |
| slots | `slot_bloqueado` | 64 × 64 | a mesma moldura em `apagado`, com um cadeado |

## A pixel art

- Um arquivo por peça em `pixel/<grupo>/`, com `include` da peça e `art pixel size=…` (o mesmo `size=` em todas).
- As linhas da moldura são `ink`: elas ganham o bloco com 1/4 dele.
