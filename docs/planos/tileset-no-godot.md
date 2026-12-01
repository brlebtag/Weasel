# O tileset conferido no Godot, e os personagens na sala de amostra

**Situação:** proposta (01/12/2026), analisada no mesmo dia (veja "Analisado no Weasel"); esperando você.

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

## No Weasel e no jogo

- **Weasel:** o `--godot-check` passa a valer para o TileSet; a linha `sprite` (ou a `ref` com
  `.weasel`) é nova. O que existe não muda.
- **Jogo:** cada tileset novo (um por zona) é conferido no Godot a cada exportação, e as salas de
  amostra mostram o soldado e os zumbis na escala certa, no claro e no escuro de cada andar.

## Para decidir

1. O `--godot-check` do TileSet com foto (a sala montada) ou só o relatório? Recomendo começar pelo
   relatório e deixar a foto para depois.
2. Um personagem dentro de outro desenho: uma linha nova (`sprite`) ou a `ref` aceitando `.weasel`?
   Recomendo a linha nova: a `ref` é um guia que não sai na exportação, e isto sairia.
