# A foto no Godot: a cena e o TileSet vistos de verdade, comparados com o Weasel

**Situação:** proposta (09/12/2026); esperando você.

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
