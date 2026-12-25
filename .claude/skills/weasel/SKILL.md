---
name: weasel
description: Escrever, conferir e exportar desenhos no Weasel, a linguagem de desenho por código deste repositório (arquivos .weasel). Use sempre que for criar ou mudar um .weasel, desenhar uma peça de jogo (botão, painel, slot, modal, divisória, ícone, personagem, cenário), fazer um pacote de assets coeso, em vetor ou em pixel art, ou conferir como um desenho saiu. Não é para mudar o código do próprio Weasel (js/, cli/): para isso, siga o CLAUDE.md.
---

# Desenhar no Weasel

O Weasel é uma linguagem de desenho. Cada linha de um `.weasel` é uma forma, uma camada, uma cor com nome… A linha de comando transforma o arquivo em PNG, SVG, GIF, sprite sheet ou cena do Godot. O trabalho é sempre o mesmo: escrever o código, renderizar, **olhar a imagem** e corrigir.

## O ciclo: escrever, renderizar, olhar

Uma vez por máquina, na raiz do repositório: `npm install`. Depois, sempre da raiz:

```bash
node cli/weasel.js peca.weasel --check                 # os erros, os avisos e o que não aparece
node cli/weasel.js peca.weasel -t -o peca.png          # PNG com fundo transparente
node cli/weasel.js peca.weasel -t -s 4 -o zoom.png     # 4 vezes maior, para ver os detalhes
node cli/weasel.js peca.weasel -t --guides -o com_texto.png   # com as camadas guide
node cli/weasel.js peca.weasel -t --variant all -o peca.png   # peca.png, peca_hover.png…
node cli/weasel.js peca.weasel --info                  # camadas, componentes, variantes
node cli/weasel.js peca.weasel --at 31,12              # quais linhas pintam esse ponto, a de cima primeiro
node cli/weasel.js peca.weasel --grid -s 4 -o regua.png # a régua do arquivo por cima, para ler as posições
node cli/weasel.js peca.weasel --diff antes.weasel      # o que mudou desde a cópia, e a caixa onde
node cli/weasel.js heroi.weasel --diff antes.gif -a walk --frames   # os quadros do andar que mudaram
node cli/weasel.js heroi.weasel --diff antes.weasel --frames     # todas as animações que mudaram, cada uma com a caixa
node cli/weasel.js heroi.weasel --contact --variant all -o v.png  # todas as variantes numa folha (também --compare)
node cli/weasel.js heroi.weasel --overlay -o godot/heroi.tscn    # a folha base e um adesivo por variante (o equipamento; variant x sheet: folha inteira; variant x one-of=estagio: um de cada vez)
node cli/weasel.js heroi.weasel --variant estagio2+apagada -o v.png  # duas variantes juntas, na ordem (também no --overlay)
node cli/weasel.js folha.png --diff outra.png     # duas folhas prontas, quadro a quadro pela grade do JSON
node cli/weasel.js godot/heroi.tscn --godot-check --foto --godot C:/Godot  # com --foto, o Godot fotografa cada quadro e o Weasel compara com as folhas (leia o heroi_foto.png)
node cli/weasel.js heroi.weasel -o godot/heroi.tscn --godot-check --foto --godot C:/Godot  # com rig=bones, a foto compara com o desenho (a peça que achata aparece)
node cli/weasel.js godot/blocos.tres --godot-check --foto --godot C:/Godot  # o TileSet: cada bloco com o nome e os terrenos pintados (leia o blocos_foto.png)
node cli/weasel.js godot/heroi.tscn --godot-check --godot C:/Godot  # a cena conferida no Godot 4 (e as texturas: avisa acima de 4096 de lado); com godot pack=tight, a folha sai apertada (bem menor)
node cli/weasel.js blocos.weasel -o godot/blocos.tres --godot-check --godot C:/Godot  # o TileSet conferido no Godot 4 (blocos, colisão, nomes); tile … terrain=laje match=e,se,s põe o bloco num terreno do Godot (bordas e cantos sozinhos); terrain laje 0,0 faz os 13 de uma vez; layer … terrain=grama recorta a grama desenhada uma vez em cada um deles, com a beira ondulada (os blocos de passagem)
node cli/weasel.js amostra.weasel -o amostra.png --frame 0  # um filme de um quadro: a fase e os personagens como actor, com a luz do filme
node cli/weasel.js heroi.weasel --compare -a aim --joints maoD,maoE -o v.png  # as vistas de um quadro e a distância das mãos
node cli/weasel.js heroi.weasel --compare -a aim --key "bracoD.pitch=100" --joints maoD,maoE -o t.png  # tentar uma pose sem mexer no arquivo
node cli/weasel.js braco.weasel -a pega --frame 4 --reach "maoD=120,300" --joints maoD  # o ombro e o cotovelo giram para a mão chegar ali; diz a key pronta (só 2D)
# uma pose em 2D só numa vista, na própria animação: key 0 view=down bracoD=0,0,-48 … maoD=0,0,0 (a mira de frente com as duas mãos; sem a mão na key, uma mão com shorten=off estica, e o --check avisa)
# a mesma pose em várias animações: expr mira … e expr mira view=down …, e key 0 expr=mira em cada uma
node cli/weasel.js heroi.weasel --move 0,40 -o heroi2.weasel     # o desenho 40 px para baixo, num arquivo novo (depois, aumente o canvas)
```

- Depois de renderizar, **leia o PNG** com a ferramenta Read: ela mostra a imagem. Nunca diga que uma peça está pronta sem ter olhado.
- Olhe a peça no tamanho do jogo e ampliada (`-s 4`). Num ícone ou logo, `--sizes 64,32,16 -o tamanhos.png` mostra todos os tamanhos de uma vez, no fundo claro e no escuro, e os pequenos ampliados sem suavizar. Para ver um ícone de 48 px em 32 px, `-s 0.6667` (a escala é o tamanho que você quer dividido pelo do `canvas`). Uma peça que só fica bonita ampliada não serve.
- **Antes de dizer que um personagem ou uma peça está pronto, rode `--review -o ler.png`** (com `-a all`, uma linha por animação) e olhe: a silhueta diz o que é? Em cinza, as peças ainda se separam? Pequeno, dá para ler? Se não, conserte antes de mostrar.
- **A ferramenta Read mostra o transparente como branco**, e uma peça clara some. Para olhar, troque o fundo só na imagem: `node cli/weasel.js peca.weasel --bg 5a6070 -s 4 -o olhar.png` (sem o `#`, que no terminal começa um comentário; ou `--bg "#5a6070"`).
- `--art "pixel size=2"` mostra a peça noutro estilo e `--expr feliz` (ou `all`) com uma expressão, sem mexer no arquivo.
- **Para conferir um detalhe de perto:** `--crop x,y,largura,altura -s 4` pinta só aquela caixa (rápido também num desenho pesado); `--layers a,b` mostra só essas camadas (com `--split`, cada uma num PNG: cor, normal, altura; no pacote, `export "x.png" layers=cor,nrm split`); `--profile` diz qual camada demora.
- **Para ler uma posição, não calcule no olho:** `--grid` põe a régua do arquivo por cima da imagem (uma linha a cada 10, ou a cada bloco na pixel art; `--grid=4` escolhe), com os números fora do desenho. Use para acertar o `slice=`, alinhar peças e saber onde um detalhe termina.
- **Mexeu num detalhe? Confira que só ele mudou:** copie o arquivo antes (`cp peca.weasel antes.weasel`, fora da pasta `src/` de um pacote), mexa e rode `--diff antes.weasel`. A resposta diz quantos pontos mudaram e a caixa onde estão; uma caixa maior que o detalhe quer dizer que mudou mais alguma coisa. Com `-o mudou.png`, a imagem mostra em vermelho o que mudou.
- **Para ver no editor do navegador:** `npm run web -- --dir pasta` e o endereço `?abrir=peca.weasel&anim=walk&frame=3&view=right` abrem o arquivo parado naquele quadro; `Weasel.app.state()`, no console da página, diz o arquivo, a animação, o quadro, a vista, a variante e a linha do cursor, sem precisar ler a tela.
- **Viu algo errado na imagem? Não procure a linha no olho:** `--at x,y` lista as formas que pintam o ponto, da de cima para a de baixo, com o arquivo e a linha (e o `use` e a cópia do `repeat`). As coordenadas são as do arquivo: numa imagem feita com `-s 4`, divida por 4. `--at x1,y1..x2,y2` lista as formas com contorno numa caixa; `-a` e `--frame` escolhem o quadro.
- Os erros vêm como num compilador (`arquivo:linha:coluna: erro: …`). O capítulo 25 do guia explica cada mensagem.
- **O `--check` também avisa do que não aparece:** uma forma fora do `canvas`, escondida inteira atrás de outras, menor que o bloco da pixel art, um quadro de animação sem nada, ou o `fontc=` sem contraste num estado do `ui=`. Rode `--check` antes de olhar a imagem, e de novo com `--art "pixel size=N"` na versão em pixel art.
- O código de saída é 1 com erros no código (e nada é salvo) e 2 com uma opção errada no comando. Os avisos não impedem a exportação, mas leia todos: quase sempre são um erro de digitação.

## A linguagem numa página

```weasel
canvas 160 56 bg=none light=-0.6,-0.8                # tamanho, fundo e de onde vem a luz
palette ink=#e8e4da fundo=#1c2230 ouro=#c9a75a line=3 fino=1.5   # cores e grossuras com nome

layer base                                           # camada: a de baixo no arquivo pinta por cima
rect corpo 4,4 152,48 r=6 c=fundo ink=line           # x,y largura,altura; r= arredonda os cantos
ellipse joia 80,28 6 c=ouro                          # centro e raio (ou rx,ry)
shape gema c=ouro ink=fino inkc=ink : 80,18! 88,28! 80,38! 72,28!   # pontos; ! = canto vivo
stroke risco w=fino c=ouro taper=0,0.5 : 20,28 40,24 60,28           # traço aberto, ponta afinando
line meio c=ouro w=1 : 100,28 140,28                 # linha reta
```

- **Pontos**, depois do `:`: `x,y` faz curva lisa, `x,y!` faz canto vivo, `x,y~dx,dy` fixa a alça da curva. O `y` cresce para baixo.
- **Cores:** `#rgb`, `#rrggbb`, `#rrggbbaa`, um nome da `palette`, um nome em inglês (`wheat`), um `gradient`, um `pattern` ou `none`.
- **`ink` tem dois sentidos.** Na `palette`, `ink=` é a **cor da tinta** (o contorno sem `inkc=`, o traço e o texto sem `c=`). Numa forma, `ink=` é a **grossura do contorno**, e `inkc=` é a cor dele. Sem `ink=`, a forma não tem contorno. A `palette` já traz `line=8`, `inner=5` e `edge=3`.
- **Contas** entre chaves, em qualquer número: `{cx+20}`, `{r*1.6}`, `{sin(30)*r}`, com `let cx=80 r=12`.
- **A ordem:** as camadas pintam na ordem do arquivo; dentro de cada uma, a forma de baixo fica por cima. Quase todo nome pode ser usado antes da linha que o cria.

| Para… | Use |
|---|---|
| uma peça que se repete (canto, rebite, ornamento) | `def canto cor=ouro` … `end`, e `use canto x,y rot= scale= flip=x\|y\|xy cor=…` |
| a outra metade, espelhada | `shape asaD mirror=asaE@80` (reflete na linha x=80) |
| cópias ao longo de uma curva (costura, corrente, folhas, pelos) | `stamp peça gap=16 [alt] [vary=0.2] [turn=12] [taper=0.5] : pontos`; a peça aponta para a direita |
| fileiras, grades | `repeat i 0..7` … `end`, com `{i*12}` nas contas; `if={conta}` pula as cópias em que a conta dá 0 (`repeat k 0..35 if={abs(k*10-90)>30}`). Num `def`, a quantidade pode ser um parâmetro: `def nuvem n=24`, `repeat i 0..n-1`, `use nuvem 0,0 n=40` |
| cantos de moldura (mordidos ou cortados) | `rect m 0,0 96,48 r=8 corner=notch` (ou `chamfer`) |
| canto vivo no contorno | `join=miter` (ou `bevel`, cortado); o padrão é redondo |
| traço de desenho à mão | `rough=força,tamanho` na forma (`rough=2,14`) ou na `layer`; `boil=2` faz o traço ferver numa animação |
| um sorteio que sai sempre igual | `rand(i)` (de 0 a 1) ou `rand(i,a,b)`; para outra versão, some um `let seed` dentro: `rand(i+seed*100)` |
| outra cor ou outro estado da mesma peça | `variant hover ouro=#f0d48a`; `hide=` e `show=` trocam peças (não dê à forma o nome da camada dela: o `hide=` esconderia as duas) |
| uma peça que só uma animação mostra (o clarão, a arma sacada) | `hidden` na forma ou na camada, e `key 2 clarao.show=1` nessa animação: a pose parada e as outras animações ficam sem ela |
| texto provisório, que não sai no asset | uma camada `layer textos guide` (aparece no editor e com `--guides`) |
| recortar por dentro ou furar | `clip=forma` (na camada) e `cut=forma` (na forma ou na camada) |
| volume numa peça (a sombra de um lado, a luz do outro) sem repetir os pontos dela numa camada recortada | `inshadow=#5a1f2c90,8,10,14 inlight=#fff3d080,-8,-10,12` na forma: cor, dx, dy (o lado) e desfoque; o lado não gira com o osso (1.156.0) |
| um personagem ou objeto com volume de verdade, em todas as direções, desenhado uma vez só | `layer heroi solid dirs=5 ground=214 pitch=-12 pivot=100,214`: `ellipse` = bola, `rect` = caixa, `stroke w=16,12` = tubo, `shape … solid=lathe` = tronco. `merge=nome` nas duas peças de cada junta, `paint=rosto` nos olhos e na boca, `shade=flat` no rosto, `drape=canela_e,canela_d` na saia, mechas de cabelo com `taper=0.1,0.8`; os membros balançam com `osso.pitch` (positivo leva a ponta de baixo para a frente). Uma camada por personagem; perto de meio segundo por quadro; não vale no `rig=bones` (1.157.0) |
| uma pessoa ou um bicho de quatro patas com volume, sem montar do zero | copie `exemplos/pessoa.weasel` ou `exemplos/bicho.weasel` para a pasta do desenho; num arquivo novo, `include "pessoa.weasel"` e, embaixo, `let perna=26 cabeca=17 saia=15` e `palette roupa=…`. Medida 0 tira a peça. Já vem com `dirs=5` e parado, andar, correr, pular, acenar, socar, sentar (o bicho: parado, andar, correr, comer). As medidas estão no alto do molde. A folha inteira são 320 quadros (meio minuto): leve só as que o jogo usa, `-a "parado andar"`, na folha e no `.tscn` (1.159.0) |
| um joelho ou um pulso sem a linha preta entre as duas peças | `weld=canela` na forma da coxa, ou `use coxa bone=coxaD weld=canelaD` (o nome do osso): o contorno das duas vira um só, em qualquer pose e ordem (1.151.0; menos no `rig=bones`) |
| a sombra e o brilho de uma peça, sem vazar e sem cobrir o contorno | `clip=peca` na forma da sombra, na mesma camada da peça: ela fica só por dentro, e o contorno da peça vai por cima (nas três vistas, no mesmo osso da peça). A recortada é pintada logo depois da peça, e não na linha dela: não escreva outra forma entre as duas (o `--check` avisa) |
| um diagrama do Wombat num filme | `actor loja "docs/loja.wombat" 40,20 scale=0.8`: o Weasel chama o Wombat e guarda o SVG em `.weasel-cache/wombat/`; é um ator sem ossos (posição, escala, `opacity`, câmera) |
| a música de um filme, feita no Ferret | `audio trilha "musica/fase.ferret" loop`: o Weasel chama o Ferret e guarda o WAV em `.weasel-cache/ferret/`; com `loop`, a música inteira e depois o `_loop.wav` |
| as variantes de um desenho parado, lado a lado | `--vary variant=all -o v.png` (o `--contact` só vale com animação) |
| um movimento com o jeito certo (o golpe que demora a sair, a parada macia) | `ease=0.6,0,0.2,1` na `key`: a curva do `cubic-bezier` do CSS, entre os seis nomes (`smooth`, `in`, `out`…) |
| pôr a mão num lugar no editor (o cabo, a maçaneta) | Alt+arrastar a bolinha da mão, com Exibir › Ossos e o player pausado: o pai e o avô giram, e a `key` do quadro ganha os dois giros (Alt+Shift: só o pai) |
| brilho e sombra | `layer … glow=ouro,10` (cor, raio, força) e `layer … shadow=#000000a0,3,4,6` (cor, dx, dy, desfoque) |
| textura de linhas ou pontos | `pattern trama hatch c=ouro gap=5 angle=45` (ou `dots`, `cross`) e `c=trama` |
| pedra, parede velha, papel, sujeira, grão | `pattern pedra noise c=… bg=… scale=24 amount=0.6`, `pattern sujeira stain c=#030406a0 scale=40 amount=0.3`, `pattern grao speck c=#d8d2c4 scale=1.5 amount=0.1`; várias juntas: formas iguais umas em cima das outras (a de baixo com a cor, as de cima com a textura, sem `bg=`), ou uma camada com `clip=` |
| degradê | `gradient luz linear 0,0 0,1 box : ouro #7a5a20` e `c=luz` (`canvas` no lugar de `box`: um só, parado, para todas as cópias de um componente) |
| pixel art | `art pixel size=4` (com `palette=pico8\|nes\|gameboy\|mono`, `dither=bayer` ou `full`, `outline`); `palette=free` guarda todos os tons do degradê, para mapas de altura e de normal |
| cel shading | `art toon steps=3 shadow=0.3` |
| outros estilos | `art engraving`, `woodcut`, `halftone`, `stipple`, `comic`, `sketch`… (capítulo 13) |
| o mesmo tema em vários arquivos | `include "tema.weasel"` (o caminho é a partir do arquivo que inclui) |
| volume numa peça que gira um pouco (o nariz que sai do rosto, a aba do chapéu, a quina de uma caixa), sem desenhar outra vista | `x,y^z` nos pontos: a profundidade de cada um (`150,150^45`, `60,100!^-40`, antes do `@osso`); quando o osso ou a forma gira (`yaw`, `pitch`), o ponto mais perto anda mais. Nas três vistas, vale com `osso.yaw=` na animação base: o focinho acompanha a cabeça antes do `turns` trocar (a profundidade é para a câmera de cada vista). Para o que é redondo, `round=` no osso |
| a mira que sobe e desce com o mouse, o corpo que se inclina na curva | duas poses (`anim mira_baixo` e `anim mira_cima`, uma `key 0` cada) e `anim mira blend=mira_baixo,mira_cima frames=9`; no Godot, `misturar("mira", valor)` com o valor de 0 a 1 |
| várias partes que andam juntas, cada uma o seu tanto (o rosto 70%, o nariz tudo, o cabelo de trás ao contrário) | `bone rosto … follow=olhar,0.7`, `follow=olhar,-0.5`: só o osso de controle (`olhar`) ganha `key` |
| a antena, o rabo, a lanterna que balança sozinha, e o vento | `bone … spring=dureza,amortecimento,gravidade` (`spring=0.4,0.15,2`: a lanterna fica pendurada para baixo) e `anim … wind=força,rajada` (sopra em todas as molas e tecidos); dê valores um pouco diferentes a cada mola, para não balançarem juntas |
| nas três vistas, o pé que afunda ou flutua (um andar copiado de outro personagem) | `anim walk … ground` (o pé sempre no chão); num pulo, `ground=floor` (só não afunda) |
| nas três vistas, as costas quase iguais à frente | `layer costas view=up mirror=frente hide=rosto,olhoD` (ou `copy=braco,perna`, só esses): a frente espelhada na raiz, cada peça no osso dela; o que muda (a nuca) vai escrito na camada, por cima |
| nas três vistas, as duas mãos que se juntam (a mira) e terminam em alturas diferentes de lado ou na diagonal | `views tilt=30 lateral=flat`: a câmera inclinada só faz descer o que anda para a frente (num personagem novo, comece com ela) |

Para conferir uma opção, a referência tem todo comando, com todas as opções, faixas e padrões: `docs/guia/20-referencia.md`. Procure o título com Grep (por exemplo, `` ### `pattern` ``).

### Desenhar o que vai se mexer

Três conselhos para um personagem com ossos. Eles vêm das lives de uma animadora do Spine e valem igual no Weasel:

- **Braço e perna retos no desenho.** Desenhe o membro esticado e dobre na `key`. Uma peça desenhada dobrada (com `bones=` ou pinos `@osso`) entorta feio quando a animação a estica: o lado de dentro da dobra fica apertado. Dobrar a partir do reto sai limpo.
- **Pinte o que fica escondido.** O que está atrás de uma peça que gira aparece quando ela gira: o ombro debaixo do braço, a nuca debaixo do cabelo, o meio das pernas, a parte de baixo do queixo numa cabeça com `yaw`. Desenhe essas partes por baixo, sem capricho, para não abrir buraco.
- **Teste as poses exageradas.** O giro máximo, o passo mais longo, a cabeça virada 60°. Uma animação comum esconde o erro que a pose extrema mostra. Tente sem mexer no arquivo: `-a walk --key "bracoD.pitch=100 cabeca.yaw=60" --compare -o tenta.png` soma a pose ao quadro 0 da `walk` e põe as vistas lado a lado (sem vistas, tire o `--compare`; `--frame` escolhe outro quadro). Depois, volte aos valores que a animação vai usar.

## Um pacote de assets

Um pacote é um conjunto de peças que precisam parecer do mesmo jogo: botões, painéis, slots, modais, divisórias, ícones. A coesão vem de **um tema só** e de **regras escritas antes**.

```
<pacote>/
  estilo.md                     as regras do estilo e a lista das peças
  src/tema.weasel               palette, gradient, pattern e os def de todo o pacote (nenhum desenho)
  src/<grupo>/<peca>.weasel     uma peça por arquivo, com include do tema
  assets/<grupo>/<peca>.png     o que o weasel build grava (e assets/_folha.png, a folha; com godot ui=, .tres e assets/_tema.tres)
```

1. **`estilo.md`.** Transforme o pedido e as imagens de referência em regras: a paleta (cada cor com um nome e para que serve), a linha (as grossuras, cantos vivos ou redondos, pontas), a luz (de onde vem; com brilho ou sem), as formas (angulosas, arredondadas, que ornamentos valem), o que **não** fazer, e a lista das peças, com o tamanho de cada uma. Das referências, descreva em palavras o que pegar de cada uma; não copie nenhuma. **Se o pacote vai ter pixel art,** escolha o `size=` aqui e desenhe na grade desde a primeira peça (veja as armadilhas): depois, sem mexer nas peças, não dá para consertar.
2. **`tema.weasel`.** Só `palette`, `gradient`, `pattern`, `let` e `def`: nenhuma `layer` nem forma solta (elas apareceriam em todas as peças) e nenhum `canvas` (cada peça tem o seu tamanho). As peças que se repetem viram `def` com parâmetros (`def moldura l=96 a=48 cor=ouro`). Um parâmetro de grossura aceita um nome da `palette`: `def moldura w=linha` e `use moldura 0,0 w=grosso` (vale também nas contas, `{w*2}`).
3. **Três amostras** de tipos diferentes (um botão, um painel, um ícone). Rode o `weasel build` e olhe a folha (abaixo); confira pelos critérios. Se o problema é de todas, mude o tema, não as peças.
4. **O resto do pacote**, uma peça por arquivo. A cada grupo, o build de novo e a folha.
5. **A folha final** e, se pedirem, a versão em pixel art.

Cada peça começa assim:

```weasel
canvas 160 56 bg=none
include "../tema.weasel"

layer base
rect corpo 4,4 152,48 r=6 c=fundo ink=line
layer textos guide
text t 80,36 "CAÇAR" size=18 align=center c=ink
variant hover ouro=#f0d48a
# para a interface do Godot: o estilo do Button, com os 10 px de cada lado sem esticar
godot ui=button slice=10 fontc=ink
```

**Exportar o pacote:** `weasel build`, da raiz do repositório.

```bash
node cli/weasel.js build caminho/do/pacote                     # src/ → assets/, o relatório e assets/_folha.png
node cli/weasel.js build caminho/do/pacote --art "pixel size=2 dither=bayer" -o caminho/do/pacote/assets/pixel
```

- Cada `src/<grupo>/<peca>.weasel` vira `assets/<grupo>/<peca>.png` (fundo transparente), uma imagem por variante (`_hover`) e por expressão. O tema (um arquivo que outro inclui) não sai.
- **Leia a folha** `assets/_folha.png` com a ferramenta Read: todas as peças, por pasta, com o nome, num fundo escuro (`--bg` muda). É assim que se confere a coesão do pacote inteiro de uma vez.
- Um erro numa peça aparece com arquivo, linha e coluna, a peça ganha um `✗`, as outras saem, e o código de saída é 1.
- **Outra saída para uma peça** (maior, com fundo, uma sprite sheet, a cena do Godot): linhas `export` no arquivo dela, com as opções da linha de comando como atributo. Com elas, sai só o que elas pedem.
  ```weasel
  export "cruz.png"
  export "cruz@4x.png" scale=4
  export "cruz_fundo.jpg" bg=#3a3f4b
  ```
- **A interface do Godot:** com `godot ui=button|panel|progress|separator slice=margens` na peça, o build a exporta em `.tres` (a imagem e o `StyleBoxTexture` de cada estado; as variantes `hover`, `pressed`, `disabled`, `focus` viram os estados, e `fill` é a parte cheia da barra) e junta todas no tema `assets/_tema.tres`. `default` escolhe a peça do tipo; as outras viram variações com o nome do arquivo. `fontc=` é a cor do texto (um nome da `palette`, que as variantes trocam). **Confira o esticar** com `node cli/weasel.js peca.weasel --contact -o conferencia.png` e leia a imagem: cada estado em três tamanhos, com as linhas do `slice=`. Com o Godot 4 na máquina, `weasel build pacote --godot-check --godot <pasta do Godot>` abre o Godot com o tema e grava a foto em `assets/_godot.png`: leia a foto e o relatório (cada estado com o estilo certo). Um ícone não precisa de `ui=`.
- **A versão em pixel art** é o mesmo pacote com `--art`, numa pasta ao lado; nada de arquivos novos. Vale o que as armadilhas dizem da pixel art: desenhe na grade desde o começo.
- **Para o usuário acompanhar:** `npm run web -- --dir caminho/do/pacote` abre o editor nos arquivos da pasta (ele grava e recarrega sozinho) e a galeria em `/galeria`, que se atualiza a cada build. Sugira isso quando ele quiser ver o trabalho enquanto você faz.

## Os critérios de qualidade

Confira cada peça, e o pacote inteiro numa folha:

- **Toda cor e toda grossura vêm da `palette`.** Ponha `palette strict` no tema: uma cor `#hex` solta numa forma, num `use`, num `def` ou numa camada vira um aviso no `--check` e no build. Vale também no `pattern` e nos efeitos de camada (`glow=ouro,10`): eles aceitam um nome da `palette` que guarda um `#hex`.
- **A mesma luz em todas:** o mesmo `light=` no `canvas`, o brilho (`glow=`) com o mesmo raio, a sombra do mesmo lado.
- **A mesma linha em todas:** as mesmas grossuras com nome (`line`, `inner`, `fino`), os mesmos cantos.
- **Peças vazias e separadas:** o slot sem o item dentro, o painel e o botão sem o texto (o texto fica na camada `guide`; quem escreve é o jogo), o ícone sem a moldura do slot.
- **Fundo transparente** (`-t`) e os tamanhos combinados no `estilo.md` (16, 32, 48, 64…).
- **Legível no tamanho do jogo:** um ícone de 32 px precisa ser reconhecido em 32 px. Silhueta clara antes de detalhe.
- **Nenhum detalhe que o `estilo.md` não pede**, e nenhum detalhe por acaso.
- **Repetição com `def`, `repeat` e `mirror=`**, não ponto a ponto: o arquivo fica curto, e mudar o canto muda todos.
- **Na pixel art,** o mesmo `size=` em todas as peças.

Se uma peça não passa, corrija e olhe de novo. Diga ao usuário o que ficou fraco; não esconda.

## O modo rascunho

Quando o pedido é "me dá opções", "brainstorm" ou o estilo ainda não está decidido: sem `estilo.md` e sem tema. Ponha o que pode variar em `let` (o raio, as pontas, um `seed` usado em `rand(i+seed*100)`) e faça a folha com `node cli/weasel.js peca.weasel --vary raio=4..12:4 --vary seed=0..3 -o opcoes.png`: uma tabela de opções numa imagem só. Faça várias versões soltas de uma peça (ou de poucas), lado a lado num `canvas` ou em arquivos separados, bem diferentes entre si (forma, linha, paleta). Mostre a folha e pergunte qual seguir. Só depois da escolha vêm o `estilo.md` e o tema.

## Armadilhas

- **`bg=none` não deixa o PNG transparente.** Ele sai com fundo branco. Use `-t`.
- **Na pixel art, cada bloco fica com a cor que mais aparece nele, menos a cor `ink`, que ganha o bloco cobrindo só 1/4 dele.** Daí três coisas:
  - o detalhe fino de **outra cor** some (linha fina, brilho, degradê suave, o ruído de 1 px);
  - a **tinta engorda** e engole os vãos menores que um bloco; um vão torto some mesmo maior;
  - para sair limpo, **desenhe na grade**, que começa em `0,0`. Com `size=2`: um contorno de 2 px centrado numa coordenada ímpar cobre um bloco inteiro; um de 1 px fica centrado em `x,5`; os vãos têm pelo menos um bloco, com bordas retas.
- **Na pixel art, uma cor com transparência continua transparente** (um vidro `#…b0`), mas o que tem menos da metade da opacidade conta como vazio: o `glow=` e um brilho fraco somem. Um degradê escuro e suave (uma vinheta) ou uma textura fraca vira degraus duros com o `dither=bayer`, que só pontilha onde a cor muda de um bloco para o outro: use `dither=full`. A ponta de um `taper=` solta pontinhos. Avise o usuário quando o pacote depende disso.
- **Uma linha em volta do personagem inteiro** (adesivo, item escolhido) é `finish outline=4,#ffffff`; `layer … outline=` contorna só aquela camada. Para sumir ou aparecer em manchas: `finish dissolve=0,#ffb347` e `key 12 finish.dissolve=1`.
- **Água, bandeira e calor** são `layer … wave=water,5,17`, `wave=flag,11,120,left` e `wave=heat,2,40`: andam sozinhos numa `anim`, e em `loop` emendam. Um lago é uma camada com `reflect=170,0.6 wave=water,4,14` depois do que ela reflete.
- **O `blur=` numa camada com `clip=` ou `cut=`** fica dentro do recorte: manchas borradas recortadas pelo painel não saem dele.
- **O contorno (`ink=`) tem os cantos de fora redondos**, mesmo com `!`. Para cantos vivos, use `join=miter` (ou `bevel`, cortado); com `weight=`, o canto continua redondo.
- **No `slice=` da interface, o que passa da linha estica.** Ornamentos, cantos mordidos e faixas de brilho ficam inteiros dentro das margens; senão, no botão grande eles esticam e entortam. A folha do `--contact` mostra isso.
- **O `focus` é desenhado por cima** do estado de baixo, no Godot: a variante `focus` desenha só um anel, e apaga o resto com cores `#00000000` (veja o capítulo 16 do guia).
- **Para um `variant` ligar um efeito** (o brilho do `hover`), ponha a cor do efeito na `palette` (`glow=halo,5`), transparente no normal (`halo=#00000000`) e visível na variante.
- **O `small` do `art pixel`** vale só para a sprite sheet e o Godot. O PNG sai do tamanho do `canvas`, com cada bloco feito de vários pixels.
- **O SVG sai sem o `art`.**
- **O texto usa as fontes instaladas**, e muda de máquina para máquina. Nos assets finais, sem texto.
- **`pattern`** só preenche formas fechadas (`shape`, `rect`, `ellipse`), e o `c=` e o `bg=` dele só aceitam `#hex` (ou um nome da `palette` que guarda um `#hex`).
- **`rot=`** só existe na `ellipse`, no `rect` e no `text`. Para girar um `shape`, escreva outros pontos ou ponha a forma num `def` e use `use … rot=`.
- **`taper=`** precisa dos dois números: `taper=0,0.5`.
- **Dentro de um `def`** valem as formas, o `use`, o `stamp`, o `repeat`, o `group`, o `mirror=` e o `include`: uma `layer`, um `let` ou uma `palette` lá dentro dão erro.
- **`include`** precisa do `.weasel` no nome. Com duas linhas `canvas`, vale a de baixo, sem aviso.
- **A cópia na `palette`** (`sombra=cabelo`) precisa do original antes, e a `variant` que troca `cabelo` não troca a `sombra`: cite as duas.

## Onde procurar

| O quê | Onde |
|---|---|
| todo comando, com todas as opções | `docs/guia/20-referencia.md` |
| formas, pontos, alças, texto | `docs/guia/02-formas.md` |
| cores, `palette`, contorno, `gradient`, `pattern` (também as texturas `noise`, `stain` e `speck`) | `docs/guia/03-cores.md` |
| camadas, `clip=`, `cut=`, `guide` | `docs/guia/04-camadas.md` |
| `let`, contas, `repeat`, `rand()` | `docs/guia/05-contas.md` e `21-funcoes.md` |
| `def`, `use`, `mirror=`, `include`, `variant` | `docs/guia/06-componentes.md` |
| `glow=`, `shadow=` e os outros efeitos | `docs/guia/11-efeitos.md` |
| `finish` (bloom, vinheta, granulado, posterizar) | `docs/guia/12-acabamento.md` |
| `art pixel`, `art toon` e os 27 estilos | `docs/guia/13-estilos.md` |
| personagem de jogo, Godot, três vistas | `docs/guia/15-jogo-personagem.md`, `16-jogo-avancado.md` e `17-jogo-tres-vistas.md` |
| a interface do Godot (`godot ui=`, `slice=`, o tema) | `docs/guia/16-jogo-avancado.md`, seção "A interface do jogo" |
| a linha de comando | `docs/guia/22-linha-de-comando.md` |
| uma mensagem de erro | `docs/guia/25-problemas.md` |
| arquivos completos | `exemplos/*.weasel` |
| um pacote de interface inteiro, em vetor e em pixel art | `docs/planos/pacote-de-assets/vitoriano/` (o `estilo.md`, o tema com cantos mordidos e ornamentos, as peças, o `exportar.sh` e as folhas), e o `diario.md` ao lado, com o que deu trabalho. A textura do pacote foi feita à mão, antes do `pattern stain`/`speck`; o mesmo painel com as texturas está em `docs/planos/pacote-de-assets/etapa2/painel_textura.weasel`: faça assim |- `--maps normal,height,depth` grava, de um desenho com `layer … solid`, os mapas exatos para a luz do jogo (PNG, folha e Godot); `--maps-range n` diz quantas unidades são branco. Sem sólidos, desenhe cada mapa numa camada `hidden` e use `--layers cor,nrm,alt --split`.

