# Personagem grande no Godot: o peso das folhas, o `--move` e o esqueleto

**Situação:** feito (01/12/2026). Itens 1 e 2 na 1.120.0, item 3 (a folha apertada, `pack=tight`) na 1.121.0, item 4 (o aviso da peça que achata no esqueleto) na 1.122.0. Veja "Como ficaram" no fim.

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao desenhar o Carcereiro, o primeiro
chefe (`arte/chefes/carcereiro/`). Ele tem o dobro da altura do soldado, as três vistas e 7
animações. O caminho de sempre funcionou: `expr`, a `key … view=`, o `--compare` e o
`--godot-check`, com a segunda fase como folha inteira (`variant fase2 sheet`). Três coisas, porém,
deram trabalho ou deixaram o resultado pesado.

## O problema

1. **O `--move` não move as peças de um `use` sem posição.** No Carcereiro,
   `node cli/weasel.js carcereiro.weasel --move 0,120 -o movido.weasel` disse "170 linhas mudaram".
   - Mudaram as formas soltas e os `use … 720,0 flip=x` (que viraram `720,120`).
   - Não mudaram os `use braco bone=bracoD`, sem posição: eles continuaram em `0,0`.
   - De frente, os membros ficaram no lugar e o resto desceu 120. O `--check` deu o aviso de vistas desalinhadas ("de lado, a peça inteira está 116 px mais baixa que na frente").

   A volta foi pôr `0,120` à mão em cada `use` sem posição. O teste do `--move` (17,40 em 64
   exemplos) não pegou, talvez porque nenhum deles tem um `use` sem posição preso a um osso.
2. **O peso das folhas no Godot não aparece em lugar nenhum.**
   - O Carcereiro sai com 222 quadros de 350 × 484 px numa folha de 5282 × 7292, e a folha da fase 2 é do mesmo tamanho. Sem compressão, são cerca de 150 MB de memória de vídeo cada uma.
   - O soldado tem 9 folhas de 3175 × 3728 (a base, a apagada e 7 adesivos), cerca de 47 MB cada.
   - O adesivo ocupa pouco no disco (o `_alerta.png` da Cobaia tem 132 KB), mas no Godot ele é uma textura do tamanho da folha inteira. Como a cena aponta para todos os adesivos, o Godot carrega todos, mesmo os desligados.

   A exportação diz o tamanho em pixels e em KB do PNG, mas não diz quanto aquilo pesa na memória
   de vídeo, que é o que importa num celular.
3. **O esqueleto (`rig=bones`) nas três vistas perdeu o que o chefe mais precisa.** Testado no
   Carcereiro: a folha cai para 493 × 460 (69 KB), e a cena carrega com 28 animações, mas no Godot
   (gravado com `--write-movie`):
   - **nenhum brilho de camada** (`glow=`) aparece: nem os olhos nem o aviso vermelho do golpe, que é o que ensina a esquiva;
   - **de lado, no golpe erguido** (`bracoD.pitch=150`), a cabeça e o quepe saem deformados: o giro 3D vira o `skew` do `Bone2D`;
   - **as variantes não vão para a cena:** o jogo teria de esconder as peças `quepe_*` pelo nome.

## A proposta

1. **O `--move` move também o `use` sem posição** (vira `use braco 0,120 bone=bracoD`). Um caso no
   teste: um personagem de três vistas com membros em `def`, conferido com o `--compare` antes e
   depois.
2. **A exportação diz a memória de vídeo:** uma linha no fim, por exemplo "no Godot: 3 texturas,
   5282 × 7292 cada, cerca de 150 MB cada sem compressão (37 MB com VRAM Compressed)".
   - O `--godot-check` poderia avisar acima de um limite (por exemplo, uma textura acima de 4096 de lado, que alguns celulares não abrem).
   - O Weasel poderia gravar o `.import` com `compress/mode` de VRAM, se o arquivo pedir (`godot vram`).
3. **O adesivo recortado:** em vez da folha inteira, o adesivo guarda só a caixa que muda em cada
   quadro, num atlas apertado, com o deslocamento de cada quadro no `.tres`. Nos olhos fortes da
   Cobaia, isso seria um retângulo pequeno por quadro, em vez de uma folha de 2056 × 2264.
4. **O esqueleto com brilho:** o `glow=` da camada vira uma peça a mais, já com o brilho desenhado
   na textura, presa ao mesmo osso. Avisar quando o `pitch` de um osso das três vistas passa de
   cerca de 90° numa vista onde o `skew` deforma.

## Conferido nesta conversa (01/12/2026)

- **O `--move`:** a saída do Carcereiro, com os `use` sem posição corrigidos à mão para `0,120`, ficou
  sem avisos. As três vistas voltaram a bater (`--compare -a idle --frame 0`).
- **O peso:** 222 × 350 × 484 × 4 bytes ≈ 150 MB por folha; 3175 × 3728 × 4 ≈ 47 MB para cada uma
  das 9 do soldado.
- **O esqueleto:** a cena gravada no Godot 4.7.2 com `--write-movie` (6 animações lado a lado). As
  vistas de frente e de costas e a queda de lado saíram certas; os brilhos não; o lado no golpe
  erguido, deformado.

## Analisado no Weasel (01/12/2026)

- **Item 1, o `--move`, confere:** num caso de três linhas (um `def mao`, `use mao bone=braco` e `use mao 10,0 bone=braco`), o `--move 0,30` levou o segundo para `10,30` e deixou o primeiro parado. O conserto é pôr a posição no `use` que não tem (`use mao 0,30 bone=braco`), em [js/move.js](../../js/move.js), com um caso no teste do `--move`. Pequeno, e é um defeito: entra primeiro.
- **Item 2, o peso, confere, e há algo mais grave que o peso:** a folha do Carcereiro tem 5282 × 7292, e a do soldado, 3175 × 3728. Muitos celulares não abrem uma textura com mais de 4096 pixels de lado, e alguns param em 2048: a folha do Carcereiro pode nem aparecer. Recomendação: a linha da exportação diz a memória de vídeo e **avisa** acima de 4096 de lado (dizendo o que fazer: `-s` menor, menos animações por folha, ou o recorte do item 3); o `--godot-check` repete o aviso. O `.import` com compressão, como o plano recomenda, fica de fora por enquanto.
- **Item 3, o recorte, cabe no formato do Godot sem nada novo no jogo:** o `AtlasTexture` tem `margin`, o espaço em volta do pedaço recortado, e um `AnimatedSprite2D` com quadros recortados assim funciona igual (o quadro continua do tamanho de sempre). O `variante()`, o ajudante e a cena ficam iguais. Duas observações:
  - **o recorte serve também para a folha base**, que é a maior (os 150 MB do Carcereiro): cada quadro guardaria só a caixa das peças dele, e a folha encolheria muito. Proposta: o mesmo recorte para a base, a folha inteira (`sheet`) e os adesivos;
  - **mudar o formato de quem já exporta muda as exportações de hoje**, e a regra é que o que existe não muda. Recomendação: uma palavra nova (por exemplo, `godot pack=tight`, ou `--pack tight`), e o `--godot-check` e o `--diff` de folhas aprendendo a ler o `margin` (o `--diff` pelo `.tres`, da 1.109.0, hoje lê só o `region`).
- **Item 4, o esqueleto:** confere que o `glow=` não vai para o `rig=bones` e que o giro 3D vira `skew`. Como o plano recomenda, fica por último.
- **Ordem recomendada:** 1 (o defeito), 2 (a linha e o aviso dos 4096), 3 (o recorte, com protótipo medindo quanto a folha base e os adesivos encolhem no Carcereiro e no soldado, e conferido no Godot), 4 por último.

## No Weasel e no jogo

- **Weasel:**
  - o `--move` corrigido;
  - uma linha a mais na exportação;
  - o adesivo recortado, que é um formato novo do `.tres` e do ajudante, mas o `variante()` continua igual;
  - o brilho no esqueleto.
- **Jogo:** os chefes e o soldado com as variantes cabem num celular. Sem isso, o projeto depende
  de lembrar de comprimir cada textura no Godot e paga os adesivos desligados na memória.

## Para decidir

1. O adesivo recortado vale a mudança no formato? Recomendo sim: o jogo vai ter 15 zumbis com a
   variante `alerta` e um soldado com 8 variantes, e é aí que a memória vai. **Depois da análise:** com uma palavra nova (o que existe não muda), e valendo também para a folha base.
2. O `.import` com VRAM gravado pelo Weasel, ou só o aviso? Recomendo o aviso primeiro: a compressão
   é uma escolha do projeto no Godot.
3. Vale insistir no esqueleto para os chefes? Recomendo deixar por último: os quadros já funcionam,
   e o adesivo recortado e a compressão resolvem a maior parte do peso.

## Como ficaram os itens 1 e 2 (1.120.0, 01/12/2026)

- **Item 1, o `--move`:** o `use` sem posição ganha a posição do deslocamento logo depois do nome do componente (`use mao bone=bracoD` → `use mao 0,120 bone=bracoD`), em [js/move.js](../../js/move.js). O caso [test/casos/use_sem_posicao.weasel](../../test/casos/use_sem_posicao.weasel) repete o do Carcereiro em poucas linhas: sem o conserto, o teste do `--move` dizia "284 pontos mudam"; com ele, o desenho movido bate com o original.
- **Item 2, o peso:** a exportação diz, depois dos arquivos, "na memória de vídeo: N texturas, a maior de L×A, X MB sem compressão (uns Y MB com a VRAM Compressed do Godot)". Vale para a folha, a cena por quadros, o tileset, a cena com esqueleto e o `--overlay` (a base, os adesivos e as folhas inteiras contam inteiros, e os normal maps também). Acima de 4096 de lado, um aviso diz o `-s` que cabe. O `--godot-check` conta as texturas que a cena carrega de verdade e repete o aviso (uma linha `aviso`, sem mudar a saída).
- **Medidas:** o herói do repositório dá 19 MB; o soldado, sem escala, 11 texturas e 1964 MB, com o aviso; no Godot, o boneco a `-s 12` deu o aviso de 4234×3248.
- **Diferente do planejado:** nada. O `.import` com compressão ficou de fora, como recomendado.

## Como ficou o item 3 (1.121.0, 01/12/2026)

- **A palavra:** `godot … pack=tight`. Sem ela, a grade continua igual (`pack=grid`, o padrão). Vale no `.tscn` por quadros, no `--overlay` (a base, cada adesivo e cada folha inteira) e no `-f godot`, na linha de comando e na janela Exportar do editor. O JSON do `-f sheet` continua em grade. Com `rig=bones`, dá aviso.
- **Como sai:** cada quadro guarda a caixa em volta do desenho, com 1 ponto transparente a mais em volta. Os quadros iguais (a mesma imagem no mesmo lugar) dividem o mesmo pedaço, e um quadro vazio usa um pedaço de 1×1. Os pedaços vão em prateleiras, com 2 pontos entre eles, na largura que deixa o lado maior menor. No `.tres`, cada pedaço é um `AtlasTexture` com `region` e `margin`. A cena, o ajudante e o `variante()` não mudaram.
- **O ponto a mais em volta veio do protótipo:** sem ele, com o filtro linear e o nó numa posição quebrada (100,37), o Godot cortava a borda suave do lado de fora do desenho, e os 48 quadros do teste saíam diferentes da grade. Com ele, ficaram todos iguais, também espelhados (`flip_h`), com os adesivos ligados e com a folha inteira trocada. Com o filtro de pixel, eram iguais desde o começo.
- **Medidas (com `-s 0.5 --no-normal --overlay`):**
  - o Carcereiro: 294 MB → 77 MB, a base de 5282×7292 para 3153×3264 (as duas folhas agora ficam abaixo de 4096);
  - o soldado: 406 MB → 51 MB (os 7 adesivos, de 45 MB cada, para 1,3 a 4,5 MB);
  - a Cobaia: 36 MB → 7 MB (o adesivo `alerta`, de 2056×2264 para 274×270).
- **Conferido:**
  - o `--godot-check` das três cenas apertadas passa;
  - o `--diff` das 9 folhas do soldado, apertadas contra a grade, diz "nada mudou" em todas;
  - no teste `_adesivo`, o `--diff` dá o mesmo para a base, os adesivos, a folha inteira e o normal map, também no `-f godot`.
- **O `--diff` e o `--godot-check`:** o `--diff` de folhas lê o `margin` do `.tres` e monta cada quadro do tamanho de sempre. O `--godot-check` diz "com os quadros recortados (pack=tight)" na linha das texturas. Os avisos de 4096 lembram a palavra.
- **Diferente do planejado:** o plano pensava no recorte só para os adesivos; a análise levou para a base e as folhas inteiras também, e o `-f godot` entrou junto, para a linha de comando e o editor saírem iguais. A palavra ficou só no arquivo (sem `--pack` na linha de comando): o comando de exportar fica o mesmo.
- **Achado de passagem (fora deste item):** no `--overlay -f godot` (e `-f sheet`) sem `--transparent`, a conferência das combinações de adesivos compara a folha, que saiu com o fundo, com a soma desenhada sem fundo. Por isso dá um aviso falso, com o quadro inteiro diferente. Isso já acontecia antes da 1.121.0, e na cena (`.tscn`), que sai sempre transparente, não acontece. **Consertado na 1.121.1:** a soma desenhada sai com o mesmo fundo da folha, e o aviso do `-f godot` dá os mesmos números da cena (416 e 625 pontos no boneco do teste, em vez de 21402 e 65397).

## Como ficou o item 4 (1.122.0, 01/12/2026)

O protótipo (em `.claude/prototipos/brilho`) mudou o item. O Carcereiro foi exportado com `rig=bones` (`-s 0.5`). Depois, os 222 quadros foram fotografados no Godot 4.7.2 e comparados com os do Weasel, deixando cada ponto andar 1 para qualquer lado (assim, a borda que o filtro do Godot desloca não conta).

- **O brilho (`glow=`) já sai no esqueleto.** As peças levam o brilho desenhado: os olhos, os olhos fortes e o aviso vermelho estão na folha de peças. No Godot, nos olhos e na ponta do pé de cabra, a foto bate com o quadro do Weasel. A peça a mais com o brilho não foi feita: não faz falta.
- **De lado, no golpe erguido, a cabeça não deforma.** O `attack_right` 6 bate com o Weasel. As matrizes dos ossos que o esqueleto manda para o Godot (giro, escala e `skew`) são iguais às do Weasel em todos os ossos, conferido em três animações.
- **A diferença de verdade está em outro lugar:** nas costas (`_up`) e na queda de frente, quando um osso achata muito. A mão e o pé de cabra apontados para quem olha ficam com 10% a 14% da grossura. O Godot achata a imagem pronta com o contorno junto, e a peça vira um fio. O Weasel desenha a forma de novo, com o contorno inteiro.
  - **Medido** (pontos diferentes por quadro, contra quanto o osso mais achatado ficou):

    | O osso mais achatado | Quadros | Média de pontos diferentes |
    |---|---|---|
    | 70% ou mais | 96 | 2 |
    | 50% a 70% | 40 | 15 |
    | 35% a 50% | 20 | 52 |
    | 20% a 35% | 15 | 78 |
    | menos de 20% | 51 | 177 |

  - Não é o `pitch` passar de 90°, como o plano pensava: o que conta é quanto a peça achata.
- **O que foi feito:** o aviso. Nas três vistas, uma peça que achata a menos de um terço da grossura (0,35) dá aviso na exportação com esqueleto, com os ossos, o quanto achatam e as animações. No Carcereiro, o aviso cita 8 ossos em 9 animações. No caso `vistas_giro` do teste, a lança e o braço do golpe aparecem, a 10% e 12% (a referência nova é `esqueleto_avisos.txt`).
- **O que fica para depois, se valer a pena:** trocar a imagem da peça quando ela achata (uma imagem desenhada já achatada, como o `turns` faz com as vistas). Não está planejado.
