# A foto no Godot: a cena e o TileSet vistos de verdade, comparados com o Weasel

**Situação:** feito. A cena por quadros na 1.130.0, o esqueleto na 1.136.0 e o TileSet na 1.137.0 (09/12/2026; veja "Como ficou").

**Origem:** escrito pelo Claude no Weasel, a partir de um vídeo sobre fazer um jogo 2.5D com agentes de IA. No vídeo, o agente dava as tarefas como "concluídas" mostrando imagens que pareciam certas, e o jogo, aberto, estava errado: a mão da frente atrás, a sombra no lugar errado, animações quebradas. Nesta mesma conversa, o Weasel teve o mesmo buraco, e ele foi tapado à mão, com scripts feitos por fora.

## O problema

O `--godot-check` (1.106.0, e 1.123.0 para o TileSet) confere a **estrutura** da cena: se ela carrega, se as pistas acham os nós, se o Sprite para no quadro certo, se os adesivos acompanham. Ele roda sem janela (`--headless`) e **não vê a imagem**. Um quadro no lugar errado, um adesivo deslocado ou uma peça achatada passam.

As conferências de imagem desta conversa foram todas feitas por fora, com um projeto do Godot e um script escritos à mão:

- **A folha apertada (1.121.0):** `compara.gd` desenhou a cena em grade e a apertada, lado a lado, nos 48 quadros, espelhados e com os adesivos. Foi assim que se achou o ponto transparente que faltava em volta de cada pedaço: com o filtro linear, os 48 quadros saíam diferentes.
- **O esqueleto do Carcereiro (1.122.0):** `todos.gd` fotografou os 222 quadros da cena com `rig=bones`, e `todos.js` comparou cada um com o quadro do Weasel, deixando cada ponto andar 1 para qualquer lado. Foi assim que se achou a peça que achata nas costas.

Os dois scripts estão em `.claude/prototipos` e não servem a mais ninguém.

O `weasel build --godot-check` já tira uma foto, a da interface (`assets/_godot.png`), rodando o Godot com janela num projeto temporário (`cli/godot-check.js`, `runCheck`). Falta o mesmo para a cena e para o TileSet.

## A proposta

1. **A cena de um personagem:** `--godot-check --foto` (o nome é para decidir).
   - O Godot, com janela, desenha cada quadro de cada animação (os espelhados também) num `SubViewport`, com os adesivos ligados um de cada vez e a folha inteira trocada.
   - O Weasel desenha os mesmos quadros e compara um a um, deixando cada ponto andar 1 para qualquer lado, como o `todos.js`.
   - A saída diz, por animação, quantos quadros batem e onde estão os que diferem ("attack_up 6: 307 pontos diferentes, na caixa 103,229 a 263,271"). Grava uma folha com a foto do Godot e a diferença marcada, ao lado da cena (`_godot.png`), para ler a imagem.
   - Vale na cena por quadros (com `pack=tight` ou não) e na cena com esqueleto. Na por quadros, a foto deve bater ponto a ponto, e qualquer diferença é erro. No esqueleto, a diferença tem um limite, e a conta é a mesma do aviso da peça achatada (1.122.0).
2. **O TileSet:** cada bloco numa célula de um `TileMapLayer`, com o nome embaixo, numa foto. Com os terrenos (plano [Os terrenos do Godot no tileset](terrenos-no-tileset.md)), também uma mancha pintada com o pincel de terreno, para ver as bordas e os cantos encaixando.
3. **O que fica de fora:** a sala montada a partir da sala de amostra do Weasel. A sala de amostra é um desenho, não um mapa de blocos, e não dá para tirar dela onde fica cada bloco. Para ver os personagens na sala, o filme de um quadro (1.123.0) continua sendo o caminho.

## Os limites

- **Precisa de janela:** sem `--headless`, o Godot abre uma janela por alguns segundos. Fica fora do `npm test`, como o `--godot-check` de hoje.
- **O tempo:** o Carcereiro tem 222 quadros, e o protótipo não mediu quanto a foto e a comparação levaram; a primeira etapa mede. Com muitos quadros, `-a` escolheria as animações.
- **O filtro:** com o filtro linear e uma posição quebrada, a borda muda meio ponto. A foto usa o filtro de pixel e a posição inteira, como o protótipo do recorte fez primeiro, e o filtro linear fica como opção.

## No Weasel e no jogo

- **Weasel:**
  - o `--godot-check` com foto, para a cena e para o TileSet;
  - o script que fotografa (junto do `weasel_check.gd`, ou num arquivo ao lado);
  - a comparação com os quadros do Weasel;
  - a linha no guia (capítulo 16) e na ajuda.
- **O que existe não muda:** sem a palavra nova, o `--godot-check` continua só com o relatório, sem janela.
- **Jogo:** cada personagem, chefe e tileset exportado é visto no Godot antes de entrar no jogo, com a diferença contra o Weasel dita em números.

## Para decidir

1. **O nome:** `--godot-check --foto`, ou a foto sempre que houver janela (e `--headless` para só o relatório)? Recomendo a palavra `--foto`: a conferência de hoje continua rápida e sem janela.
2. **Comparar ou só fotografar?** A foto sozinha precisa de alguém olhando. Recomendo comparar com o Weasel: é o que achou os dois problemas desta conversa, e a saída em números serve ao Claude e ao `npm run corpus`.
3. **A ordem:** recomendo a cena por quadros primeiro (deve bater ponto a ponto, o caso mais simples), depois o esqueleto, depois o TileSet (com os terrenos, se eles já existirem).

## Como ficou a etapa 1 (1.130.0, 09/12/2026)

- **A palavra:** `--foto`, junto com o `--godot-check`, como o plano recomendava. Sem o `--godot-check`, é erro; sem o Godot, a linha diz que a foto precisa dele.
- **No Godot** ([cli/weasel_foto.gd](../../cli/weasel_foto.gd), com janela, num projeto temporário com uma cópia da pasta da cena):
  - cada quadro de cada animação (as espelhadas também) é mostrado com o `mostrar_quadro()` do ajudante, num `SubViewport` com o filtro de pixel e um fundo de uma cor só;
  - com cada variante ligada (um adesivo ou uma folha inteira), o primeiro quadro e o do meio de cada animação;
  - o retângulo do quadro é gravado num PNG, com 1 ponto a mais em volta. O retângulo é a posição + `offset` − metade do tamanho (com `centered`); o `flip_h` espelha a imagem dentro do mesmo retângulo, o que foi medido no Godot 4.7.2 antes;
  - uma linha por foto diz o que o Godot mostrou: a folha, a animação e o quadro do `Sprite` e de cada adesivo, o espelhado, e onde o quadro começa, sem arredondar.
- **Na linha de comando** ([cli/godot-check.js](../../cli/godot-check.js), `runScenePhoto`):
  - o mesmo quadro é montado a partir das folhas que o Godot diz ter mostrado (com o `margin` da folha apertada), espelhado como ele, com cada adesivo no quadro do `Sprite`, sobre o mesmo fundo;
  - a comparação é ponto a ponto: até 8 de 255, e até 32 nas bordas meio transparentes;
  - grava `cena_foto.png` ao lado da cena: sem diferença, o primeiro quadro de cada animação; com diferença, a foto, o quadro das folhas e a diferença em vermelho.
- **Diferente do planejado:** o plano falava em comparar com "os quadros do Weasel". A comparação ficou com as folhas da cena (o que o Weasel gravou), e não com um desenho novo do `.weasel`. Assim ela vale também numa cena pronta (`cena.tscn --godot-check --foto`) e pega o que o Godot faz diferente das folhas: o adesivo fora do lugar, o espelhado, o recorte da folha apertada. Um desenho errado no `.weasel` continua sendo assunto do `--compare` e do `--diff`.
- **Conferido no Godot 4.7.2:**
  - **O boneco do teste**, com 2 adesivos, uma folha inteira e `pack=tight`: os 36 quadros batem.
  - **O boneco com o adesivo `armado` deslocado 3 pontos** (o nó mexido à mão): 507 pontos diferentes, até 182 de 255, no quadro em que o escudo aparece, e a saída é 1.
  - **O soldado** (436 quadros, 7 adesivos e uma folha inteira, 1.332 fotos), apertado e a exportação de verdade do jogo, em grade: todos batem, em cerca de 30 s.
  - **O Carcereiro:** 312 dos 352 quadros batem, e os outros 40 só diferem pelo meio ponto (veja abaixo).
- **As tolerâncias vieram das medidas:**
  - no boneco, um ponto de borda chegou a 5 de 255, e por isso a tolerância é 8;
  - no soldado, até 15 de 255 em até 3 pontos por quadro, todos em bordas meio transparentes, e por isso a borda tem 32.

  Um quadro errado de verdade muda centenas de pontos, e muito.
- **Achado: o quadro em meio ponto.** A cena do Carcereiro no jogo tem `offset = Vector2(-169.5, -378)`: com `-s 0.5`, o recorte em volta do desenho começou num ponto ímpar do papel. Com o nó numa posição inteira, o Godot desenha cada ponto entre dois da tela. Com o filtro de pixel, ele pula uma coluna e repete outra (na foto, duas colunas iguais lado a lado, e o valor da coluna pulada não aparece); com o filtro linear, borra.
  - A foto avisa, e os quadros que diferem só por isso não contam como erro.
  - **Proposta à parte (para decidir):** a exportação arredondar o recorte para o `offset` sair inteiro. Isso muda as imagens já exportadas (meio ponto de deslocamento), então pede uma palavra nova ou uma decisão sua, e o `npm run corpus`.
- **Para depurar:** a variável `WEASEL_FOTO_GUARDA=pasta` guarda as fotos e as linhas do Godot nessa pasta.
- **O que falta:** a etapa 2 (a cena com esqueleto, `rig=bones`, que tem diferença esperada, como o achatamento da 1.122.0) e a etapa 3 (o TileSet, com os terrenos pintados).

## Como ficou a etapa 2 (1.136.0, 09/12/2026)

- **A cena com esqueleto** (`rig=bones`) não tem folhas. A foto compara cada quadro com o que o Weasel desenha do `.weasel`, por isso roda a partir do desenho: `boneco.weasel -o cena.tscn --godot-check --foto`. Numa cena pronta, a linha diz isso e não fotografa.
- **No Godot** ([cli/weasel_foto.gd](../../cli/weasel_foto.gd), `_esqueleto`):
  - a linha de comando deixa ao lado da cena um `foto_lista.json`, com as animações (as espelhadas também), o tamanho do desenho e onde fica o ponto raiz;
  - o `AnimationPlayer` para no tempo de cada quadro, e a foto tem o tamanho do desenho, com 1 ponto a mais em volta;
  - o filtro é o da cena (o linear), como no jogo.
- **A comparação** ([cli/godot-check.js](../../cli/godot-check.js), `runRigPhoto`):
  - o quadro do Weasel é o desenho inteiro na escala da exportação; o espelhado é virado em volta da raiz;
  - um ponto vale quando bate com algum dos 9 em volta dele na foto (até 60 de 255), como o `todos.js` do protótipo;
  - um quadro só conta como diferente com mais de 50 pontos fora.
- **Conferido no Godot 4.7.2:**
  - **o boneco do teste** (`esqueleto.weasel`): os 100 quadros batem, com no máximo 4 pontos fora;
  - **o Carcereiro do protótipo:** 116 quadros diferentes, quase todos nas animações de costas. A folha mostra o pé de cabra achatado, o mesmo que o aviso da 1.122.0 diz na exportação. A foto levou cerca de 30 s;
  - **a cena por quadros** continua igual: os 100 quadros do mesmo boneco batem com as folhas.
- **A folha da foto,** no esqueleto: cada quadro recortado em volta do personagem, e a diferença só com os pontos que ficaram fora. A primeira versão, sem isso, saía com 48 mil pontos de altura e com todos os contornos marcados.
- **Diferente do planejado:**
  - o plano falava em usar "a mesma conta do aviso da peça achatada". Ficou a conta do protótipo (os 9 vizinhos e o limite de 50 pontos), que olha a imagem e pega também outros erros;
  - as variantes (adesivos) não são fotografadas no esqueleto.

## Como ficou a etapa 3 (1.137.0, 09/12/2026)

- **O TileSet:** `blocos.tres --godot-check --foto`, ou a partir do desenho com `-o blocos.tres`.
- **No Godot** ([cli/weasel_foto.gd](../../cli/weasel_foto.gd), `_tileset`):
  - cada bloco vai numa célula de um `TileMapLayer`, com o filtro de pixel e espaço entre um e outro. O lugar é escolhido em pontos, e a célula é a que cai ali: assim, no iso (onde as células correm na diagonal), os blocos também ficam lado a lado;
  - cada terreno, numa camada só dele, é pintado com o pincel de terreno (um retângulo e um anel, as mesmas formas da conferência da 1.129.0);
  - a foto tem o tamanho do que foi desenhado.
- **A comparação** ([cli/godot-check.js](../../cli/godot-check.js), `runTilesetPhoto`) é de cada bloco com o quadrado dele na folha, ponto a ponto (até 8 de 255, e 32 nas bordas meio transparentes).
- **A folha da foto** é a foto aumentada (os blocos pequenos ficam legíveis), com o nome embaixo de cada bloco, um quadro vermelho nos diferentes e a legenda de cada terreno.
- **Conferido no Godot 4.7.2:**
  - **o tileset dos terrenos** (`terreno.weasel`, 13 blocos): todos batem, e a pintura mostra as bordas e os cantos de dentro encaixando;
  - **com uma cor (`modulate`) posta à mão num bloco do `.tres`:** 256 pontos diferentes, e o bloco sai marcado;
  - **o tileset iso** (`3d_tiles.weasel`): os 3 blocos batem, lado a lado.
- **Um limite, medido:** uma mancha posta na folha não aparece, porque o Godot e a comparação leem a mesma folha. A foto pega o que o Godot faz diferente da folha (a cor, o filtro, o `texture_origin` do iso), e não um erro no desenho; para esse, a folha da foto é para olhar.
- **Achado na foto do iso:** a caixa de `3d_tiles.weasel` tem o contorno 1 ponto para fora da célula dela, e esse ponto aparece como uma linha fina na beira da grama e da água. É do desenho do teste, não do Godot, e ficou como está.
- Com isso, o plano está completo.
