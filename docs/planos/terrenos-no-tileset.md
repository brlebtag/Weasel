# Os terrenos do Godot no tileset: a borda certa sozinha

**Situação:** feito. Etapas 1 (1.127.0), 2 (1.128.0), 3 (1.129.0) e 4 (1.138.0), em 09/12/2026 (veja "Como ficou").

**Origem:** escrito pelo Claude no Weasel, a partir de um vídeo sobre fazer um jogo 2.5D com agentes de IA (no estilo de Don't Starve). No vídeo, a passagem de um piso para outro foi uma das partes que mais deu trabalho, e o mesmo trabalho aparece nas celas do ZombieEscapeRoom.

## O problema

O tileset do Weasel sai com o nome e a colisão de cada bloco, mas o Godot não sabe quais blocos se encaixam. Quem monta a fase escolhe cada borda e cada canto à mão.

- **As celas do jogo** (`arte/cenarios/celas/celas.weasel`) têm 13 blocos para o topo da parede: 9 em volta (`topo_no`, `topo_n`, `topo_ne`, `topo_o`, `topo`, `topo_l`, `topo_so`, `topo_s`, `topo_se`) e 4 cantos de dentro (`cc_no`, `cc_ne`, `cc_so`, `cc_se`).
- **O próprio arquivo explica** em 8 linhas de comentário onde vai cada um ("cc_se em cima à esquerda, cc_so em cima à direita…"). Ainda assim, é fácil trocar um canto ao pintar.
- **Cada zona do jogo vai ter o seu tileset**, e o mesmo trabalho se repete em cada sala.

O Godot 4 resolve isso com os **terrenos** (*terrain sets*). Cada bloco diz de que terreno ele é e de que lados o mesmo terreno continua. No editor de fases, o pincel de terreno escolhe sozinho o bloco certo para cada célula, borda e canto.

## Como o Godot grava um terreno

Conferido no Godot 4.7.2: um TileSet montado por script e salvo pelo próprio Godot fica assim (em `.claude/prototipos/terreno`):

```
0:0/0/terrain_set = 0
0:0/0/terrain = 0
0:0/0/terrains_peering_bit/right_side = 0
0:0/0/terrains_peering_bit/bottom_right_corner = 0

[resource]
terrain_set_0/mode = 0
terrain_set_0/terrain_0/name = "grama"
terrain_set_0/terrain_0/color = Color(0.4, 0.8, 0.3, 1)
```

- `mode` é como os blocos se encaixam: 0, pelos lados e pelos cantos (o mais comum, o das celas); 1, só pelos cantos; 2, só pelos lados.
- Cada bloco ganha poucas linhas: o conjunto, o terreno e um *peering bit* para cada vizinho em que o terreno continua. São 8 vizinhos possíveis: os 4 lados e os 4 cantos.
- O `.tres` do Weasel já tem o lugar disso: hoje cada bloco grava a colisão e o `custom_data_0` (o nome). As linhas novas entram junto.

## A proposta

1. **Dizer o terreno no `tile`:** a palavra nova `terrain=nome:vizinhos`. Os vizinhos são os lados e os cantos em que o terreno continua:

   ```weasel
   tile topo_no 0,1 solid terrain=topo:e,se,s
   tile topo_n 1,1 solid terrain=topo:w,sw,s,se,e
   tile topo 1,2 solid terrain=topo:all
   ```

   O Weasel grava o conjunto de terrenos no `[resource]` e as linhas de cada bloco. Uma cor por terreno sai sozinha, para o editor do Godot mostrar; `terrain … c=` daria outra.
2. **Um atalho para o jeito mais comum:** com 13 blocos (9 em volta e 4 cantos de dentro), os vizinhos de cada um são sempre os mesmos. Uma linha dizendo onde fica o bloco do meio poderia preencher os 13 de uma vez (por exemplo, `terrain topo 1,2 layout=13`). Os blocos ficariam numa arrumação fixa, que o guia e as Guias do editor mostrariam.
3. **Conferir no Godot:** o `--godot-check` do TileSet (1.123.0) ganharia duas coisas:
   - dizer quais combinações de vizinhos não têm bloco ("falta o canto de dentro de baixo à esquerda");
   - pintar uma mancha com o pincel de terreno num `TileMapLayer` e conferir que nenhuma célula ficou sem bloco.
4. **Depois, se valer: os blocos de passagem desenhados pelo Weasel.** Isto é o que o vídeo queria do shader do Don't Starve. Um terreno desenhado uma vez (a grama, com um `pattern`) e o de baixo (a terra), e o Weasel corta as 13 (ou 47) variantes com uma borda irregular. É grande e incerto: só com protótipo, depois das três primeiras partes.

## No Weasel e no jogo

- **Weasel:**
  - a palavra `terrain=` no `tile`, e o atalho `layout=`;
  - as linhas novas no `.tres`;
  - a conferência dos vizinhos que faltam;
  - um capítulo no tileset do guia (capítulo 16).
- **O que existe não muda:** sem a palavra, o `.tres` sai igual.
- **Jogo:**
  - as celas ganham `terrain=topo:…` nos 13 blocos do topo, e o comentário de 8 linhas some;
  - no Godot, a parede é pintada com o pincel de terreno, e os cantos saem certos sozinhos;
  - cada zona nova repete isso com a sua linha.

## Para decidir

1. **O nome dos vizinhos:** pontos cardeais em inglês curto (`n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`), como os nomes do Godot por extenso (`right_side`, `bottom_right_corner`…), ou em português (`n`, `l`, `s`, `o`, como as celas já usam nos nomes)? Recomendo os pontos cardeais curtos em inglês: as palavras da linguagem são em inglês (`view=down`, `solid`, `oneway`), e eles são curtos.
2. **A ordem:** recomendo a parte 1 (a palavra e as linhas no `.tres`), depois a 3 (a conferência), depois a 2 (o atalho), cada uma uma versão. A parte 4 só com protótipo, e só se as celas mostrarem que faz falta.
3. **Um protótipo antes?** A parte 1 é pequena, e o formato já foi conferido no Godot. Recomendo começar direto por ela e conferir com as celas pintadas no Godot (`set_cells_terrain_connect`).

## Como ficou a etapa 1 (1.127.0, 09/12/2026)

- **A palavra:** `tile … terrain=nome match=vizinhos`, e não `terrain=nome:vizinhos`. Na linguagem, um `:` fora das aspas começa os pontos de uma forma (`shape … : 10,10 …`), então o plano não podia valer como estava. O `match` vem do nome que o Godot dá ao encaixe ("match corners and sides").
  - Os vizinhos são os pontos cardeais curtos em inglês, como o plano recomendava: `n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`, ou `all`.
  - Sem `match=`, o bloco fica sozinho (nenhum vizinho).
- **O `.tres`:** cada bloco com terreno ganha o `terrain_set`, o `terrain` e um `terrains_peering_bit` por vizinho ([js/godot.js](../../js/godot.js), `tilesetText`). O `[resource]` ganha o conjunto (`terrain_set_0/mode = 0`, os lados e os cantos juntos) e cada terreno, com o nome e uma cor. Sem a palavra, o `.tres` sai igual.
- **Os avisos:**
  - um canto sem os dois lados dele (`ne` sem `n` e `e`): o Godot nunca escolheria o bloco;
  - um vizinho desconhecido;
  - `match=` sem `terrain=`;
  - `terrain=` num tileset `iso`, que ainda não vale (os vizinhos do losango são outros).
- **O `--godot-check` do TileSet** conta os blocos de cada terreno ("terreno: topo com 13 blocos"). É um pedaço pequeno da etapa 3; o resto dela (as combinações que faltam e a mancha pintada) continua para depois.
- **Conferido no Godot 4.7.2,** com o pincel de terreno (`set_cells_terrain_connect`), pintando um anel de 8 por 6 com o meio vazio:
  - **as celas do jogo** (numa cópia, com `terrain=topo` nos 13 blocos do topo da parede): nenhuma célula ficou sem bloco. Os cantos de dentro caíram onde o comentário do arquivo manda ("cc_se em cima à esquerda, cc_so em cima à direita, cc_ne embaixo à esquerda e cc_no embaixo à direita"). A pintura montada com as imagens dos blocos sai sem emendas;
  - **o caso novo** [test/casos/terreno.weasel](../../test/casos/terreno.weasel) (uma laje em 13 blocos): o mesmo resultado.
- **O guia:**
  - o capítulo 16 ganhou "Bordas e cantos sozinhos: os terrenos", com a laje e o anel pintado no Godot;
  - também mudaram a referência do `tile`, a ajuda F1, o README e a skill do repositório.
- **Para o jogo:** as celas ganham `terrain=topo match=…` nos 13 blocos do topo; os vizinhos de cada um estão na cópia em `.claude/prototipos/terreno/celas/celas.weasel`. Essa troca é do jogo, não do Weasel.
- **O que falta:** a etapa 2 (o atalho para os 13 blocos), a etapa 3 (as combinações de vizinhos que faltam e a mancha pintada no `--godot-check`) e a etapa 4 (os blocos de passagem, com protótipo).

## Como ficou a etapa 2 (1.128.0, 09/12/2026)

- **A linha:** `terrain nome coluna,linha [solid] [oneway] [layout=13]`, uma instrução nova ([js/lang.js](../../js/lang.js), `readTerrain` e a tabela `TERRAIN_13`). Ela faz o mesmo que as 13 linhas `tile … terrain= match=` da etapa 1.
- **Diferente do planejado:** a célula é a do canto de cima à esquerda da arrumação, e não a do bloco do meio. É a mesma conta do `tile` (a célula de um bloco), e nas celas fica `terrain topo 0,1`, a célula do `topo_no`.
- **A arrumação:** os 9 em volta em 3×3 e, à direita, os 4 cantos de dentro em 2×2, como nas celas do ZombieEscapeRoom. A referência mostra a tabela, com os nomes.
- **Com e sem `tile`:**
  - uma célula com `tile` ganha só o terreno, e o `tile` fica com o nome e a colisão dele;
  - uma célula sem `tile` vira um bloco novo (`nome_no`, `nome_n`… `nome_cc_se`), com o `solid` ou o `oneway` da linha.
- **Os avisos e erros:**
  - os 13 blocos que não cabem no tileset (erro);
  - um `layout=` que não é 13 (erro);
  - o `tile` que já tem outro `terrain=` ou `match=` (aviso: vale o do `tile`);
  - o nome de um bloco novo que já é de outro bloco (aviso: a célula fica sem bloco);
  - a linha sem `tileset` (erro) e o tileset `iso` (aviso).
- **Conferido:**
  - **As celas do jogo** (numa cópia), com só a linha `terrain topo 0,1` no lugar das 13 linhas `match=`: o `.tres` saiu idêntico, byte a byte, ao da etapa 1, que já tinha sido pintado no Godot.
  - **O caso novo** [test/casos/terreno_atalho.weasel](../../test/casos/terreno_atalho.weasel) (a laje, sem nenhum `tile`, com `terrain laje 0,0 solid`): o TileSet saiu igual ao do caso `terreno`, que escreve os 13 tiles à mão (os cantos de dentro dele foram renomeados para `laje_cc_…`, para os nomes baterem). O teste `_naoaparece` confere isso a cada `npm test`.
  - **No Godot 4.7.2,** o pincel de terreno pintou o anel de 8 por 6 com os blocos criados, sem nenhuma célula vazia e com os cantos de dentro no lugar.
- **O guia:**
  - o capítulo 16 ganhou "Numa linha só: `terrain`";
  - a referência ganhou a ficha do `terrain`;
  - também mudaram a ajuda F1, o README e a skill do repositório.
- **O que falta:** a etapa 3 (as combinações de vizinhos que faltam e a mancha pintada no `--godot-check`) e a etapa 4 (os blocos de passagem, com protótipo).

## Como ficou a etapa 3 (1.129.0, 09/12/2026)

- **A conferência dos terrenos no Godot:** o `--godot-check` do TileSet ([cli/weasel_check.gd](../../cli/weasel_check.gd), `_terrenos`), para cada terreno:
  - conta os blocos e quantas das 47 combinações de vizinhos têm bloco (47 é quantas existem com os lados e os cantos juntos);
  - pinta duas formas com o pincel de terreno (`set_cells_terrain_connect`): um retângulo cheio de 5 por 4 e um anel de 8 por 6 com grossura 2, que pedem as 4 bordas, os 4 cantos de fora e os 4 de dentro;
  - em cada célula pintada, compara os vizinhos que ela tem de verdade com os do bloco que o Godot escolheu.
- **O que sai:**
  - uma célula sem bloco é erro;
  - uma combinação sem bloco é aviso, dizendo qual falta ("falta o canto de dentro com o recorte embaixo à direita"), os vizinhos dela e o que o Godot pôs no lugar;
  - a última linha conta os avisos ("o TileSet está certo, com 2 avisos").
- **Diferente do planejado:** o plano pedia "quais combinações de vizinhos não têm bloco". As 47 de uma vez seriam 34 avisos para os 13 blocos de sempre, que estão certos. A conta ficou na pintura: só falta o que uma forma comum pede. Um corredor de 1 bloco pede outros blocos e não entra na pintura.
- **Conferido no Godot 4.7.2:**
  - as celas do jogo (numa cópia, com `terrain topo 0,1`) e o caso `terreno_atalho`: 13 das 47 combinações, e as duas formas pintadas sem nenhum aviso;
  - o caso `terreno` sem o `laje_cc_se` e com um vizinho a menos na `laje_n`: os dois avisos certos ("falta a borda de cima…", "falta o canto de dentro com o recorte embaixo à direita…").
- **O que saiu:** a linha "terreno: topo com 13 blocos" da etapa 1, que ficou repetida pela nova.
- **Fica fora do `npm test`,** como todo o `--godot-check`: nem toda máquina tem o Godot.
- **O que falta:** a etapa 4 (os blocos de passagem desenhados pelo Weasel), só com protótipo.

## Como ficou a etapa 4 (1.138.0, 09/12/2026)

- **A palavra:** `layer … terrain=nome[,borda[,onda]]`. Nos blocos do terreno, a camada só aparece onde o terreno continua. A grama é desenhada uma vez, por cima da terra, e o Weasel recorta a grama em cada um dos 13 blocos (ou em qualquer bloco com `terrain=` e `match=`).
- **A conta** ([js/scene.js](../../js/scene.js), `terrainMask`), ponto a ponto, depois de a camada ser desenhada:
  - do lado em que o terreno acaba, a beira entra `borda` do bloco (0.25), com uma onda de até `onda` (0.08);
  - num canto de dentro (os dois lados continuam e o canto não), sai só o cantinho;
  - a beira é macia, de um ponto.
- **A onda se repete a cada bloco** (uma soma de três senos com período de um bloco). Por isso dois blocos lado a lado sempre encaixam, em qualquer combinação do mapa, sem o Weasel saber o mapa.
- **Conferido no Godot 4.7.2** com a foto do TileSet (1.137.0): o retângulo e o anel pintados com o pincel de terreno têm as beiras e os cantos de dentro encaixando, sem degrau entre os blocos.
- **Um limite, visto na foto:** o desenho de dentro (um `pattern`) não se repete a cada bloco, e a emenda entre dois blocos aparece no mapa. O guia avisa e sugere cor lisa ou detalhes pequenos. Um `pattern` que se repete no tamanho do bloco seria o passo seguinte, se fizer falta.
- **Ficou de fora:** as 47 variantes (só as 13, ou os blocos que o desenho já tem) e o iso (aviso, como o resto dos terrenos).
- Com isso, o plano está completo.
