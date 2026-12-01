# O tileset conferido no Godot, e os personagens na sala de amostra

**Situação:** feito na 1.123.0 (01/12/2026): o `--godot-check` do TileSet, e o personagem na sala com um filme de um quadro (veja "Como ficou").

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao desenhar o tileset das celas
(`arte/cenarios/celas/`): as peças num `pecas.weasel`, o `celas.weasel` com `tileset size=128` e 58
`tile`, e uma sala de amostra que inclui as mesmas peças, como no exemplo do capítulo 16. O caminho
do guia funcionou: o tileset saiu para o Godot com `-s 0.5`, os nomes e as colisões certos. Duas
conferências, porém, tiveram de ser feitas por fora do Weasel.

## O problema

1. **O `--godot-check` não confere um TileSet.** Com `weasel celas.tres --godot-check`, a resposta é
   "confere a cena do Godot: exporte com -o cena.tscn". Para saber se o TileSet carrega, foi preciso
   montar à mão um projeto temporário e um script (`load("res://celas.tres")`, contar os blocos, os
   sólidos e os nomes, pôr dois blocos num `TileMapLayer` e ler o `nome` de volta). É o mesmo tipo de
   conferência que o `--godot-check` já faz numa cena de personagem.
2. **Pôr os personagens na sala de amostra para ver a escala** exigiu três voltas:
   - renderizar um quadro de cada personagem num PNG (`-a idle_down --frame 0 -t`);
   - pôr os PNGs como `ref … front opacity=1` e exportar com `--refs`;
   - como a `ref` usa caminho relativo ao arquivo e os PNGs eram rascunhos, fazer uma cópia da sala
     no rascunho, trocando o `include` por um caminho absoluto.

   E, numa versão escura da sala (`ambient power=0.08` e a luz da lanterna), as `ref` não recebem a
   luz: o soldado e o zumbi saem claros no escuro.

## A proposta

1. **`--godot-check` num `.tres` de TileSet** (ou ao exportar um arquivo com `tileset`): abre no
   Godot e diz:
   - se carrega, o tamanho do bloco e a textura;
   - quantos blocos, quantos com colisão, e se cada nome bate com o `tile`;
   - um `TileMapLayer` com cada bloco numa célula, lendo o `nome` de volta.

   Com uma foto, como na interface (`_godot.png`), seria ainda melhor: a sala de amostra montada no
   Godot.
2. **Um personagem de outro arquivo num desenho**, sem PNG intermediário. Por exemplo:
   `sprite soldado "../../personagens/soldado/soldado.weasel" 652,516 anim=idle_down frame=0`.
   Ele desenharia aquele quadro ali, recebendo a luz da cena como as outras camadas, ou `unlit`. Ele
   serve para a sala de amostra, para uma tela de loja e para conferir a escala entre personagens.
3. **Ou, menor:** a `ref` com `lit` (recebe a luz da cena) e aceitando um `.weasel` com `anim=` e
   `frame=` no lugar de uma imagem.

## Conferido nesta conversa (01/12/2026)

- O `.tres` do Weasel 1.113 carrega no Godot 4.7.2: 58 blocos de 64 px, 43 sólidos, os nomes no
  `custom_data_0`, e o `TileMapLayer` acha os blocos. O script está no rascunho da conversa, e a
  ideia cabe no `weasel_check.gd` que o `--godot-check` já grava.
- A mensagem do `--godot-check` num `.tres` é clara: o que falta é a conferência, não a mensagem.

## Analisado no Weasel (01/12/2026)

- **Item 1, o `--godot-check` do TileSet, confere e é pequeno:** hoje o `--godot-check` só aceita uma cena (`.tscn`). O script dele ([cli/weasel_check.gd](../../cli/weasel_check.gd)) ganharia o caminho do TileSet: carregar o `.tres`, contar os blocos, os sólidos e os nomes no dado do bloco, conferir cada nome contra os `tile` do arquivo (o Weasel passa a lista), e pôr cada bloco num `TileMapLayer` para ler o nome de volta. A foto da sala montada no Godot fica para depois, como o plano recomenda.
- **Itens 2 e 3, um personagem dentro de outro desenho, é novo e grande:**
  - o `include` não serve: ele cola as linhas do outro arquivo, e os ossos, as animações e as cores dos dois se misturam;
  - a `ref` é uma imagem guia: não sai na exportação e não recebe luz. Fazê-la sair mudaria o que ela é;
  - um `sprite` precisa ler o outro arquivo à parte (como um modelo separado), desenhar o quadro pedido no lugar e na escala da linha, e receber a luz da cena. A luz é a parte incerta: as luzes do Weasel valem nas formas das camadas da cena, e o outro arquivo tem as dele. E o SVG teria de desenhar o outro modelo dentro do arquivo.
  - Recomendação: a linha nova `sprite` (como o plano), mas com um **protótipo** antes, medindo a luz (o personagem no escuro da sala sai como sairia se estivesse desenhado nela?) e o SVG. Até lá, o caminho de hoje (o PNG como `ref … front`) continua valendo para conferir a escala.
- **Ordem recomendada:** 1 primeiro (pequeno, e tira o script feito à mão); depois o protótipo do `sprite`.

## Analisado de novo, com protótipo (01/12/2026)

- **Item 1, o `--godot-check` do TileSet:** continua como na primeira análise.
  - Hoje o `--godot-check` recusa tudo o que não é `.tscn` ([cli/weasel.js](../../cli/weasel.js), `sceneCheck`).
  - O `.tres` do TileSet guarda o nome de cada bloco no `custom_data_0` (a camada `nome`) e a colisão no `physics_layer_0`. Isso dá para conferir no Godot, carregando o `.tres` e lendo os nomes de volta num `TileMapLayer`.
  - Com um `.weasel` (`celas.weasel -o godot/celas.tres --godot-check`), o Weasel passa a lista dos `tile`, e cada nome é conferido contra ela. Com um `.tres` pronto, confere só o que o `.tres` diz.
  - O `weasel_check.gd` rodado no projeto do jogo confere também os TileSets da pasta, não só as cenas.
  - A foto da sala montada fica para depois.
- **Itens 2 e 3, o personagem na sala: o Weasel já faz, com um filme.** No filme, o `actor` desenha outro `.weasel` no lugar pedido, com a animação e o quadro dele. As luzes do filme passam para as coordenadas de cada ator (`actorLighting`, em [js/film.js](../../js/film.js)), e um ator com `unlit` fica fora da luz. Protótipo (em `.claude/prototipos/sala`, com cópias dos arquivos do jogo):

  ```weasel
  film fps=24 dur=1s
  canvas 1792 1152 bg=#101010
  ambient power=0.08
  light lanterna point 832,640 c=#ffe8b0 power=1.6 radius=520
  actor sala "sala_amostra.weasel" 0,0
  actor soldado "soldado.weasel" 652,516 anim=idle_down
  actor cobaia "cobaia.weasel" 1036,388 anim=idle_down
  ```

  O quadro sai com `weasel amostra.weasel -o sala.png --frame 0`.
  - **No claro** (sem `ambient` e sem `light`): a sala, o soldado e a Cobaia na mesma escala, sem PNG no meio e sem `--refs`.
  - **No escuro:** o soldado sai claro sob a lanterna, e a Cobaia, fora dela, sai escura. É o que faltava com a `ref`.
  - Os caminhos dos atores são relativos ao arquivo do filme: o filme pode ficar na pasta do jogo e apontar para `../../personagens/soldado/soldado.weasel` sem copiar nada.
  - **Limites:**
    - a luz que ilumina os atores tem de estar no arquivo do filme: uma `light` escrita dentro da sala ilumina só a sala;
    - o filme precisa de um `dur=` (sem ele, dura 3 s e avisa);
    - o filme não sai em SVG, o que não pesa para conferir a escala.
- **Recomendação nova:**
  1. Não fazer a linha `sprite` nem a `ref` com `.weasel`. No lugar, ensinar o caminho do filme no guia (no capítulo 16, junto da sala de amostra do tileset) e na skill.
  2. O item 1 continua: pequeno, e tira o script feito à mão.
  3. No ZombieEscapeRoom, o comentário da `sala_amostra.weasel` que manda usar `ref` e `--refs` pode trocar pelo filme. Essa troca é do jogo, não do Weasel.

## No Weasel e no jogo

- **Weasel:** o `--godot-check` passa a valer para o TileSet; a linha `sprite` (ou a `ref` com
  `.weasel`) é nova. O que existe não muda.
- **Jogo:** cada tileset novo (um por zona) é conferido no Godot a cada exportação, e as salas de
  amostra mostram o soldado e os zumbis na escala certa, no claro e no escuro de cada andar.

## Para decidir

1. O `--godot-check` do TileSet com foto (a sala montada) ou só o relatório? Recomendo começar pelo relatório e deixar a foto para depois.
2. Um personagem dentro de outro desenho: uma linha nova (`sprite`) ou a `ref` aceitando `.weasel`? **Depois do protótipo:** nenhum dos dois. O filme de um quadro já faz isso, com a luz. Recomendo só ensinar esse caminho no guia e na skill.

## Como ficou (1.123.0, 01/12/2026)

- **O `--godot-check` do TileSet:**
  - Ele aceita um `.tres` pronto (`weasel blocos.tres --godot-check`) ou um `.weasel` com `tileset` exportado com `-o blocos.tres --godot-check`. Nesse caso, o Weasel passa ao Godot os nomes dos `tile` (`nomes=a,b,c`, depois do `--`).
  - O `weasel_check.gd` ganhou o `_tileset`. Ele diz se o TileSet carrega, o tamanho dos blocos e da folha, e quantos blocos colidem. Confere que cada bloco tem nome, sem repetir, e que os nomes batem com os `tile`. Por fim, põe cada bloco numa célula de um `TileMapLayer` e lê o nome de volta.
  - Rodado no projeto do jogo sem dizer o arquivo, o script confere também os TileSets do Weasel da pasta (os `.tres` com a camada de dados `nome`).
  - Um `.tres` que não é TileSet, e o `-o x.tres` num arquivo sem `tileset`, dão erro com o que fazer.
- **Conferido no Godot 4.7.2:**
  - as celas do jogo (numa cópia) deram "58 blocos de 64x64, numa folha de 512x512; 43 com colisão", como a conferência feita à mão;
  - os 58 nomes batem, e o `TileMapLayer` devolve os 58;
  - num TileSet mexido à mão, o bloco sem nome e o nome repetido saem como erro;
  - com uma lista de nomes errada, o tile que falta e o bloco a mais também saem como erro;
  - o exemplo do capítulo 16 dá "3 blocos de 32x32, numa folha de 96x32; 3 com colisão".
- **O personagem na sala:** nada novo no Weasel. O capítulo 16 ganhou "Os personagens na fase de teste: um filme de um quadro", com a luz do filme e o cuidado com a luz escrita dentro da fase. O README e a skill também mostram o caminho.
- **Diferente do planejado:** a foto da sala montada no Godot ficou de fora, como recomendado. A linha `sprite` não foi feita: o filme já faz isso.
