# 22. Linha de comando

[← Funções das contas](21-funcoes.md) · [Índice](README.md) · [Próximo: O editor →](23-editor.md)

A linha de comando desenha e exporta sem abrir o editor. Você escreve um comando, e o Weasel lê o arquivo `.weasel` e salva a imagem, a animação, a sprite sheet, a cena do Godot ou o vídeo. Ela usa o mesmo código do editor, então o desenho sai igual. O editor exporta quase tudo isso pela janela **Exportar**; o vídeo com som e o ProRes só saem daqui.

Este capítulo começa pelo terminal, para quem nunca usou um. Depois vem uma seção para cada coisa que você quer fazer, com o comando típico e uma tabela das opções. Todas as opções do Weasel estão aqui. A lista curta sai com `node cli/weasel.js --help`.

## O terminal

### O que é

O terminal é uma janela onde você escreve comandos em vez de clicar. Cada comando é uma linha: você digita e aperta **Enter**. A resposta aparece embaixo, e o terminal fica esperando o próximo comando.

No Windows, o terminal é o **Prompt de Comando** ou o **PowerShell** (os dois servem). No macOS e no Linux, é o **Terminal**.

### Antes da primeira vez

A linha de comando precisa do [Node.js](https://nodejs.org), versão 18 ou mais nova. Instale uma vez. Depois, com o terminal aberto na pasta do Weasel (veja abaixo como), rode:

```bash
npm install
```

Isso baixa a biblioteca que desenha as imagens. Também é uma vez só. Sem ela, o Weasel responde `weasel: falta a biblioteca de desenho. Rode "npm install" na pasta do projeto.`

### Abrir o terminal na pasta do Weasel

Os comandos deste capítulo rodam **na pasta do Weasel**: a que tem o `index.html` e as pastas `cli` e `exemplos`.

- **Windows:** abra a pasta do Weasel no Explorador de Arquivos. Clique na barra de endereço, escreva `cmd` no lugar do caminho e aperte **Enter**. O terminal abre já na pasta. No Windows 11, também dá para clicar com o botão direito num espaço vazio da pasta e escolher **Abrir no Terminal**.
- **macOS:** abra o **Terminal** (em Aplicativos › Utilitários), digite `cd ` (com o espaço) e arraste a pasta do Weasel para dentro da janela: o caminho aparece sozinho. Aperte Enter.
- **Linux:** clique com o botão direito dentro da pasta e escolha **Abrir no terminal** (o nome muda um pouco de um sistema para outro).
- **Em qualquer sistema:** abra o terminal e vá até a pasta com `cd`, com o caminho entre aspas: `cd "C:\Users\voce\Documents\Weasel"`.

Para conferir, rode `node cli/weasel.js --version`: a resposta é o número da versão do Weasel. Se aparecer `Cannot find module`, o terminal não está na pasta do Weasel. Se o terminal disser que não conhece `node`, falta instalar o Node.js.

### O primeiro comando

```bash
node cli/weasel.js exemplos/bola.weasel
```

Palavra por palavra:

- `node` roda um programa escrito em JavaScript;
- `cli/weasel.js` é o programa do Weasel, dentro da pasta `cli`;
- `exemplos/bola.weasel` é o desenho: um dos exemplos que vêm com o Weasel.

A resposta:

```
salvo bola.png  480×360 · 7 KB
```

O Weasel salvou `bola.png`, com 480 × 360 pixels e 7 KB. A imagem fica **na pasta onde o terminal está** (aqui, a do Weasel), e não na pasta do desenho. Para escolher o nome e a pasta, use `-o`:

```bash
node cli/weasel.js exemplos/bola.weasel -o imagens/bola.png
```

- As pastas do caminho são criadas se ainda não existirem.
- Se já existir um arquivo com esse nome, ele é trocado pelo novo, sem perguntar.
- Os números usam ponto, não vírgula: `-s 0.5`. Com `-s 0,5`, a resposta é `weasel: --scale precisa de um número`.

Também funciona `npm run weasel -- exemplos/bola.weasel -o bola.png` (tudo o que vem depois do `--` vai para o Weasel). E um `npm link` na pasta do Weasel instala o comando `weasel`, que roda de qualquer pasta: `weasel desenho.weasel`.

### Ler uma mensagem de erro

Salve este arquivo como `ceu.weasel`, na pasta do Weasel. Ele tem um erro e um aviso de propósito:

```
canvas 300 200 bg=#f4efe6
ellipse sol 150,100 50 c=amarelo
ellipse lua 250,50 20 c=#dddddd opacity=3
```

```bash
node cli/weasel.js ceu.weasel
```

A resposta:

```
ceu.weasel:2:24: erro: cor desconhecida "amarelo"
  2 | ellipse sol 150,100 50 c=amarelo
    |                        ^^^^^^^^^
ceu.weasel:3:33: aviso: opacity= deve ficar entre 0 e 1
  3 | ellipse lua 250,50 20 c=#dddddd opacity=3
    |                                 ^^^^^^^^^
weasel: 1 erro(s); nada foi exportado (use --force para exportar ignorando as linhas com erro).
```

Como ler:

- `ceu.weasel:2:24` é o arquivo, a **linha** 2 e a **coluna** 24 (a 24ª letra da linha, contando os espaços).
- Depois vem o tipo (`erro` ou `aviso`) e o que aconteceu.
- Embaixo aparece a própria linha, e os `^^^` apontam o pedaço com o problema.
- A última linha conta os erros e diz que **nada foi salvo**.

Um **erro** impede a exportação: com qualquer erro, nenhum arquivo sai. Um **aviso** não impede: o arquivo sai, mas quase sempre diferente do que você queria. Aqui, o `opacity=3` vira 1, o máximo.

Com `--force`, o Weasel salva mesmo com erros e pula o que não entendeu, como o editor faz:

```bash
node cli/weasel.js ceu.weasel --force
```

As mesmas mensagens aparecem, e no fim vem `salvo ceu.png  300×200 · 1 KB`. O sol não aparece: sem a cor, ele ficou sem preenchimento. A lua sai com opacidade 1.

O [capítulo 25](25-problemas.md) explica as mensagens mais comuns e como resolver cada uma.

### Erros no comando

Quando o problema está no comando, e não no desenho, a mensagem começa com `weasel:`, e a linha de baixo lembra da ajuda:

```
weasel: --scale deve ficar entre 0.05 e 16
Use "weasel --help" para ver as opções.
```

| Mensagem | O que quer dizer |
|---|---|
| `opção desconhecida "--escala"` | essa opção não existe; confira como se escreve |
| `falta o valor de -s` | a opção precisa de um valor logo depois dela (`-s 2`) |
| `--scale precisa de um número` | o valor não é um número (ou usa vírgula no lugar do ponto) |
| `--scale deve ficar entre 0.05 e 16` | o número está fora da faixa; a mensagem usa o nome longo, mesmo que você tenha escrito `-s` |
| `não consegui ler "desenho.weasel" (ENOENT)` | não existe arquivo com esse nome nesse caminho |
| `só um arquivo de entrada por vez ("a.weasel" e "b.weasel")` | sobrou uma palavra solta no comando: um valor sem a opção dele, ou um nome com espaço sem aspas |

Ao terminar, o Weasel devolve um número ao sistema (o código de saída), útil em scripts: `0` deu certo; `1` o desenho tem erros; `2` o comando tem um problema (uma opção, um arquivo que não existe, o ffmpeg que falta); `3` o ffmpeg falhou, ou outro problema inesperado.

## Os formatos de saída

O formato sai da **extensão** do `-o`. O `-f` escolhe o formato pelo nome: quando a extensão não basta (`-f sheet`, `-f build`) ou quando não há `-o`. Com os dois, eles precisam combinar: `-f sheet` com `.png`, `.json` ou `.zip`; `-f godot` com `.tres`, `.png` ou `.zip`; `-f build` com `.gif`, `.webp` ou um vídeo; os outros, com a extensão da tabela.

| Extensão do `-o` | Valor do `-f` | O que sai |
|---|---|---|
| `.png` | `png` | uma imagem PNG; com `--frames`, uma por quadro |
| `.jpg` ou `.jpeg` | `jpg` ou `jpeg` | uma imagem JPG (sem transparência) |
| `.svg` | `svg` | o desenho em vetor, que aumenta sem perder a nitidez; sai sem o estilo do `art` |
| `.txt` | `txt` | as letras de um desenho com `art ascii` |
| `.gif` | `gif` | um GIF animado |
| `.webp` | `webp` | um WebP animado (só de desenhos, não de filmes) |
| — | `build` | a pintura passo a passo: um GIF, ou o formato do `-o` (`.webp` ou um vídeo) |
| `.zip` ou `.json` | `sheet` | a sprite sheet: um PNG com os quadros e um JSON; com `.zip`, os dois dentro de um zip |
| `.tres` | `godot` | a sprite sheet e o SpriteFrames do Godot; num arquivo com `tileset`, o TileSet; com `godot ui=`, um StyleBoxTexture por estado |
| `.tscn` | `tscn` | a cena pronta do Godot: a folha, o normal map, o `.tres`, o `.tscn` e o `weasel_anim.gd` |
| `.mp4` | `mp4` | vídeo H.264, que toca em qualquer lugar |
| `.mkv` | `mkv` | o mesmo vídeo H.264, em MKV |
| `.mov` | `mov` | vídeo ProRes, feito para editar; com `-t`, guarda a transparência |
| `.webm` | `webm` | vídeo VP9; com `-t`, guarda a transparência |
| `.wav` | `wav` | só filmes: o som misturado |
| `.edl` | `edl` | só filmes: a linha do tempo para o editor de vídeo |
| `.fcpxml` | `fcpxml` | só filmes: a linha do tempo em outro formato |

- Sem `-o` e sem `-f`, sai PNG. Num filme (um arquivo com a linha `film`), sai MP4; com `--frame`, `--time` ou `--contact`, PNG.
- Uma extensão que o Weasel não conhece dá erro, e nada é salvo: `extensão desconhecida ".bmp" no -o`. O `-o` sem extensão também: `falta a extensão no -o`. E um `-f` desconhecido: `formato desconhecido "bmp"`.
- Um `-f` e um `-o` que não combinam dão erro, com a extensão certa: `-f gif e -o x.png não combinam; use -o x.gif`.
- Um filme não sai em `.tscn`, `.tres`, `.zip` nem `.json`: a sprite sheet e o Godot são para desenhos de jogo.
- Até a versão 1.67.10, a extensão desconhecida (ou nenhuma) dava um PNG com esse nome, sem aviso, e com os dois, valia o `-f`, com o nome do `-o`.
- Os vídeos precisam do [ffmpeg](https://ffmpeg.org) (veja [Vídeo de um desenho](#vídeo-de-um-desenho)).

### O nome do arquivo, sem `-o`

Sem `-o`, o nome vem do arquivo de entrada, e o arquivo fica na pasta onde o terminal está:

| O que sai | Nome |
|---|---|
| uma imagem | `bola.png` |
| um quadro de uma animação | `bola_quica_3.png` (a animação e o quadro) |
| um arquivo por quadro | `bola_quica_000.png`, `bola_quica_001.png`… |
| GIF, WebP ou vídeo de uma animação | `bola_quica.gif`; de uma sequência, `furao_idle_down-walk_down.gif`; da pintura, `cavaleiro_pintura.gif` |
| sprite sheet e `-f godot` | `cavaleiro_todas.png` e `cavaleiro_todas.json` (ou `.tres`); com `-a jump`, `cavaleiro_jump.png` |
| cena do Godot | `furao.tscn`, com os outros arquivos ao lado |
| folha de conferência | `chefe_todas_conferencia.png`; num filme, `filme_conferencia.png` |
| filme | `filme.mp4`; um quadro, `filme_00096.png` (o número do quadro); um plano, `filme_pulo.mp4` |
| `--simplify` | `chefe_simple.weasel`, **na pasta do arquivo de entrada** |
| o traçado de uma imagem | `raposa.weasel`, **na pasta da imagem** |

Com `--variant all`, cada variante ganha o nome dela no fim: `coruja_neve.png`.

## Rodar e conferir

Antes de exportar, dá para só conferir o código:

```bash
node cli/weasel.js exemplos/bola.weasel --check
```

A resposta é `sem erros.` Com avisos, `sem erros (só avisos).`; com erros, a lista deles e `1 erro(s).` (o número de erros).

Sem erros no código, o `--check` (e o `--info`) também confere **o que não aparece** na imagem:

- uma forma **fora do `canvas`**, na pose parada e em todos os quadros das animações;
- uma forma **escondida inteira** atrás de formas opacas de cima, também em todos os quadros (a que a animação mostra não avisa);
- com `art pixel size=N`, uma forma **menor que o bloco**, que pode sumir ou virar um ponto só;
- com `art pixel`, um **degradê que sai com a cor de outra peça** ([capítulo 13](13-estilos.md));
- numa animação, os **quadros sem nada**, em que nenhuma forma aparece (os do fim de uma `once` não avisam: é o jeito de um efeito sumir);
- numa peça com `godot ui=`, o **texto sem contraste** com o meio do desenho, em algum estado ([capítulo 16](16-jogo-avancado.md#a-interface-do-jogo-botões-e-painéis-que-esticam)).

As cópias de um `repeat` e de um componente contam juntas: o aviso sai quando todas as cópias estão assim (uma fileira que só em parte sai da folha não avisa). As partículas, as formas com `opacity=0`, as camadas guia, as camadas com `zsort` ou `view=` (onde esconder é o jeito de girar) e um cenário com camadas `depth=` (mais largo que o quadro do filme) ficam de fora.

```
desenho.weasel:4:9: aviso: a forma "lua" fica fora do canvas: não aparece na imagem. Confira a posição: o canvas vai de 0,0 a 240,140
```

E `--info` mostra o que o arquivo tem, sem desenhar nada:

```bash
node cli/weasel.js exemplos/bola.weasel --info
```

```
canvas   480 × 360, fundo #f4efe6
camadas  4
  chao             1 item(ns)
  sombra           1 item(ns)
  bola             1 item(ns)  trail
  brilho           1 item(ns)  clip=b
formas   4
ossos    sombra, bola
animações 1
  quica          24 quadros, 24 fps
```

Para desenhar um código curto sem criar arquivo, escreva o código entre aspas, depois de `-e`. O `;` separa as linhas:

```bash
node cli/weasel.js -e "canvas 200 100;ellipse sol 100,50 40 c=#ffb000" -o sol.png
```

O código também pode chegar de outro programa, pela entrada padrão, com `-`. No Prompt de Comando do Windows, use `type` no lugar de `cat`:

```bash
cat exemplos/bola.weasel | node cli/weasel.js - -o bola.png
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-e`, `--eval` | desenha o código escrito no próprio comando | o código entre aspas; `;` ou `\n` separam as linhas | — |
| `-` | lê o código da entrada padrão (de outro programa, com `\|`) | — | — |
| `--check` | só confere o código e mostra os erros e avisos (também o que não aparece na imagem e os quadros sem nada); não salva nada | — | desligada |
| `--info` | mostra o canvas, as camadas, os componentes, os ossos, as animações, os eventos, as caixas e os pontos; num filme, os planos, os atores, os sons e as legendas. Sozinha, não salva nada; com `-o` ou `-f`, salva também | — | desligada |
| `--force` | salva mesmo com erros, pulando as linhas que não entendeu | — | desligada |
| `--quiet` | só escreve os erros e os avisos do código, sem as linhas `salvo …` | — | desligada |
| `-h`, `--help` | mostra a lista curta de todas as opções | — | — |
| `-v`, `--version` | escreve a versão do Weasel | — | — |

- Com `-e` ou `-`, o nome do arquivo de saída é `desenho.png`, e o `include` procura os arquivos a partir da pasta onde o terminal está.
- Um arquivo de entrada e `-e` juntos dão erro: `use um arquivo OU -e, não os dois`.
- Sem arquivo e sem `-e`, o Weasel mostra a ajuda.

### Qual linha pinta este ponto: `--at`

Você olha a imagem e vê um ponto errado. Para achar a linha do código, use `--at` com o ponto:

```bash
node cli/weasel.js exemplos/bola.weasel --at 225,235 --at 240,300
```

```
no ponto 225,235, a pose parada, de cima para baixo:
  linha 21: ellipse reflexo, na camada brilho
  linha 18: ellipse b, na camada bola
no ponto 240,300, a pose parada, de cima para baixo:
  linha 18: ellipse b, na camada bola
  linha 14: ellipse s, na camada sombra
  linha 8: line piso, na camada chao
```

Repare:

- **A de cima vem primeiro.** É a que você vê; as de baixo estão cobertas por ela (ou aparecem através dela).
- **As coordenadas são as do arquivo**, as mesmas do `canvas` e das réguas do editor. Numa imagem feita com `-s 4`, divida a posição na imagem por 4.
- É a mesma conta do clique do editor: a forma e a borda dela contam, com meia unidade de folga. O brilho de um `glow`, o borrão de um `blur`, as partículas e as texturas do `art` não contam.
- Uma forma de um componente diz a linha dela no `def` e a linha do `use`. Uma forma de um arquivo incluído diz o arquivo: `linha 3 de tema.weasel`. Uma cópia do `repeat` diz a variável: `(no repeat, i=1)`.
- `(na borda)`: o ponto pega só a borda da forma, fora do preenchimento. `(o contorno do inkon=)`: o contorno que a forma pinta em outra camada.
- Um ponto fora do `canvas` ganha o aviso `(fora do canvas, …)`: o que está ali não aparece na imagem.

**Numa animação**, `-a` e `--frame` escolhem o quadro. `--variant` e `--expr` também valem:

```bash
node cli/weasel.js exemplos/bola.weasel --at 225,90 -a quica --frame 12
```

**Uma caixa:** `--at 200,200..280,260` mostra as formas que têm um pedaço do contorno dentro da caixa, como a caixa de seleção do editor. Uma forma maior que a caixa, sem borda nela, não conta.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--at` | as formas que pintam um ponto (ou que têm um pedaço do contorno numa caixa), da de cima para a de baixo, com o arquivo e a linha de cada uma. Sozinha, não salva nada; com `-o` ou `-f`, salva também | `x,y` (um ponto) ou `x1,y1..x2,y2` (uma caixa), nas coordenadas do arquivo; pode repetir | — |

- Num filme, a resposta é um erro: `--at vale para desenhos; num filme, confira o ator no arquivo dele`.
- `--variant all` e `--expr all` dão erro: o `--at` olha uma de cada vez.
- As camadas guia só contam com `--guides`.

### A régua na imagem: `--grid`

Para saber a posição de um detalhe sem contar pixels, ponha a régua do arquivo por cima da imagem:

<!-- gerar: img/22_regua.png --grid -s 3 -->
```weasel
canvas 96 40 bg=#2b2f45
rect botao 4,4 88,32 r=6 c=#c9a75a ink=2 inkc=#14141c
ellipse brilho 24,13 12,4 c=#ffffff80
text rotulo 48,25 "Jogar" size=12 align=center c=#14141c
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PYxBDsIgFAX3PcVLu2VRfn8rXXABbwHktxIJGIrGeHpTF85idjPB5Zc7sC7gEX63A3naeO6qhAZfmitgxTBGTYRqFwQ7hNVdZoeY75ZOBzto1qxDJynFxyHwNaZbAbHSEzQpPrPthxm7Ju-GWtozFbBRNKO_lt3VHkf8iNUEl-KebZDcpOK__wI&nome=guia-22-linha-de-comando-1)

![Um botão dourado com a régua por cima: uma linha a cada 10 unidades, mais forte a cada 50, e os números em cima e à esquerda](img/22_regua.png)

```bash
node cli/weasel.js botao.weasel --grid -s 3 -o regua.png
```

Repare:

- **Os números são as coordenadas do arquivo**, as do `canvas`, mesmo com `-s 3`. São as mesmas do `--at` e das réguas do editor: o brilho vai de x=12 a x=36.
- Uma linha fina a cada 10 unidades e uma mais forte a cada 50. `--grid=4` escolhe o passo. Com `art pixel size=N`, o passo é o bloco (N).
- Os números ficam numa faixa em cima e outra à esquerda, **fora do desenho**: a imagem fica um pouco maior.
- A cor das linhas muda com o desenho: claras num desenho escuro, escuras num claro.
- Se as linhas ficariam a menos de 4 pixels uma da outra, o passo cresce (2, 5, 10 vezes), com um aviso. Para ver a cada unidade, aumente o `-s`.
- Com `--trim`, a régua começa onde o recorte começa, e os números continuam os do arquivo.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--grid` | a régua do arquivo por cima da imagem, com os números em cima e à esquerda | `--grid=passo`: uma linha a cada tantas unidades do arquivo | 10; na pixel art, o bloco |

### Só um pedaço: `--crop` e `--layers`

Para olhar um rosto de perto, não é preciso pintar o corpo inteiro. `--crop x,y,largura,altura` pinta só aquela caixa, nas unidades do desenho (as mesmas do `--grid`):

```
node cli/weasel.js retrato.weasel --crop 420,150,330,330 -s 4 -o rosto.png
```

`--layers` mostra só as formas de algumas camadas:

```
node cli/weasel.js retrato.weasel --layers rosto,olhos -t -o rosto.png
```

- O `-s` vale como sempre: com `-s 4`, uma caixa de 330 sai com 1320 pontos.
- O pedaço sai igual ao da imagem inteira, com o desfoque, a sombra e o brilho do que está em volta. Só a borda das formas pode mudar um pouquinho no tom.
- Um desenho com estilo (`art`), `finish pixel=`, efeito de tela (`vhs=`, `crt=`…), sombra projetada (`cast`) ou rastro (`trail`) é pintado inteiro e recortado depois: sai certo, mas não mais rápido.
- Com `-t`, o `--layers` sai sem o fundo.

Com `--split`, cada camada sai num arquivo, com o nome dela no fim:

```
node cli/weasel.js pilar.weasel --layers cor,nrm,alt --split -t -o pilar.png
```

Saem `pilar_cor.png`, `pilar_nrm.png` e `pilar_alt.png`. Serve para uma peça com mapas (a cor, a normal, a altura), cada um numa camada:

- Todos saem do mesmo tamanho: com `--trim`, o recorte é um só, o do desenho com essas camadas.
- Uma camada com `hidden` sai quando está no `--layers`. Deixe os mapas com `hidden`: o desenho mostra só a cor, e a exportação pega todos.
- Sem o `--layers`, sai um arquivo para cada camada à mostra.
- Na pixel art, use [`palette=free`](13-estilos.md) no `art`, para os degradês dos mapas guardarem todos os tons. Com `size=4`, `-s 0.25` dá 1 ponto por bloco.
- Vale com `--variant` (`pilar_neve_cor.png`) e com `--frames` (`pilar_cor_000.png`).

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--crop` | só um pedaço do desenho | `x,y,largura,altura`, nas unidades do desenho | o desenho inteiro |
| `--layers` | só as formas dessas camadas | nomes de camadas, com vírgula | todas |
| `--split` | um arquivo por camada, com o nome dela no fim | — | desligada |

### O que demora: `--profile`

`--profile` pinta um quadro e diz o tempo de cada camada, da mais demorada para a mais leve:

```
node cli/weasel.js retrato.weasel --profile
```

```
pintura: 2,6 s, em 582 camadas (escala 1)
   136 ms   5%  parede     1 forma (blur=)
    64 ms   2%  cab_fios5  1900 formas (shadow=, 1900 com taper=)
```

- Entre parênteses está o que costuma pesar: `blur=`, `shadow=`, `blend=`, `clip=` e os traços com `taper=`.
- A imagem só é gravada com `-o`. Os tempos mudam de um computador para outro, e um pouco de uma vez para outra.
- Vale também com `-s`, `--crop`, `--layers` e `-a … --frame`.

Numa folha ou numa cena do Godot, ele diz o tempo de **cada parte da exportação**:

```
node cli/weasel.js soldado.weasel -o soldado.tscn --profile
```

```
exportação: 12,0 s
   993 ms   8%  ler o arquivo
    7,0 s  58%  recortar e pintar os quadros (8 threads)
   393 ms   3%  o normal map
    1,0 s   9%  apertar a folha (pack=tight)
    2,0 s  17%  comprimir os PNG
   620 ms   5%  o resto (os textos e as conferências)
```

### O que mudou: `--diff`

Você mexeu num detalhe e quer saber se só ele mudou. Guarde uma cópia do arquivo antes de mexer (ou a imagem dele) e compare depois:

```bash
node cli/weasel.js botao.weasel --diff antes.weasel
```

```
botao.weasel contra antes.weasel (a pose parada): 212 ponto(s) mudaram (1,4% da imagem), todos na caixa 18,6 a 40,20 do arquivo; maior diferença de cor: 96 (de 255)
```

- **A caixa** diz onde estão todos os pontos que mudaram, nas coordenadas do arquivo (as do `--at` e do `--grid`). Se ela é maior do que você esperava, mudou mais alguma coisa.
- **A maior diferença de cor** vai de 1 (quase igual) a 255 (de preto para branco).
- Com `-o`, sai a imagem da diferença: os pontos que mudaram em vermelho e o resto clarinho. Com `--grid`, com a régua por cima:

```bash
node cli/weasel.js botao.weasel --diff antes.weasel -s 4 --grid -o mudou.png
```

- O outro lado pode ser **outro `.weasel`**, desenhado com as mesmas opções (`-s`, `-a`, `--frame`, `--variant`, `--expr`, `--art`, `--set`, `--bg`, `-t`, `--trim`), ou **uma imagem** que já existe (`.png`, `.jpg`, `.webp`). Com uma imagem, use as mesmas opções de quando ela foi feita; senão, o tamanho não bate e o Weasel diz `o tamanho mudou`.
- Sem diferença, a resposta é `nada mudou`, e nenhuma imagem é gravada.
- Compare com um PNG, não com um JPG: o JPG muda um pouco todos os pontos.

**Uma animação inteira:** com `--frames`, o `--diff` compara todos os quadros da animação e diz quais mudaram:

```bash
node cli/weasel.js walk.weasel --diff antes.weasel -a walk --frames
```

```
walk.weasel contra antes.weasel (walk): 3 de 8 quadros mudaram
  quadro 3: 212 ponto(s) (1,4%), na caixa 18,6 a 40,20; maior diferença 96
  quadro 5: 40 ponto(s) (0,3%), na caixa 30,8 a 36,14; maior diferença 12
  quadro 6: 198 ponto(s) (1,3%), na caixa 18,6 a 40,22; maior diferença 90
```

- Com `-o`, sai uma imagem para cada quadro que mudou (`mudou_003.png`, `mudou_005.png`…).

**Todas as animações de uma vez:** sem `-a`, contra outro `.weasel`, o `--diff … --frames` compara todas as animações (também as que as [três vistas](17-jogo-tres-vistas.md) geram) e diz, de cada uma que mudou, os quadros e a caixa de tudo o que mudou nela:

```bash
node cli/weasel.js soldado.weasel --diff antes.weasel --frames
```

```
soldado.weasel contra antes.weasel: 3 de 42 animações mudaram
  walk_down: 2 de 8 quadros (quadros 3, 6), na caixa 40,60 a 88,110; maior diferença 96
  atira_right: 6 de 6 quadros (quadros 0–5), na caixa 90,40 a 130,80; maior diferença 211
  idle_up: 1 de 8 quadros (quadro 4), na caixa 60,30 a 70,40; maior diferença 12
```

- Uma animação que só existe num dos dois arquivos vira aviso: `aviso: atira é nova: não existe em antes.weasel` (ou `… sumiu`).
- Com `-o`, uma imagem para cada quadro que mudou, com o nome da animação: `mudou_walk_down_003.png`.
- Até a 1.96.0, sem `-a` valia só a primeira animação. Para comparar uma só, escreva o `-a`. Contra um GIF, que guarda uma animação só, sem `-a` continua valendo a primeira.
- O outro lado pode ser outro `.weasel` ou **um GIF** que já existe: `--diff antes.gif -a walk --frames`. O desenho é gravado como o `-o walk.gif` gravaria, e cada quadro é comparado com o que o GIF de antes mostrava no mesmo momento. Uma diferença de até 8 em cada cor não conta: o GIF tem só 256 cores, e elas mudam um pouco quando outros quadros mudam.
- Uma imagem (`.png`) tem um quadro só: com ela, use `--frame`.

**Duas folhas prontas:** com uma folha PNG na entrada, o `--diff` compara as duas folhas quadro a quadro, sem `.weasel`. Serve para conferir uma exportação de antes, a folha de uma variante contra a da base, ou uma folha feita por fora:

```bash
node cli/weasel.js boneco.png --diff boneco_apagada.png
```

```
boneco.png contra boneco_apagada.png (a grade de boneco.json, para as duas): 1 de 2 animações mudou, 3539 pontos ao todo; a caixa fica no quadro (0,0 é o canto de cima, à esquerda)
  golpe_down: 6 de 6 quadros (quadros 0–5), 3539 pontos, na caixa 66,24 a 98,56; maior diferença 120
```

- A grade vem do JSON ao lado de cada folha (o `boneco.json` que o `-f sheet` grava) ou, sem JSON, do `.tres` do Godot (o que a cena, `-o x.tscn`, e o `-f godot` gravam). A folha sem nenhum dos dois usa a grade da outra: o `--overlay -f sheet` grava um JSON só, o da base, e ele serve para a folha da variante.
- Cada quadro é achado pelo nome dele no JSON, então duas folhas montadas de jeitos diferentes (outro `--cols`, outro `--layout`) também se comparam, cada uma com o JSON dela.
- A caixa fica nas coordenadas do quadro, não do arquivo: as folhas não têm o `.weasel`.
- Um quadro que só existe numa das folhas, ou que tem outro tamanho, vira aviso e fica de fora.
- Sem JSON nenhum, compara a imagem inteira. Com tamanhos diferentes e só um JSON, é erro: ponha o JSON da outra ao lado dela.
- Com `-o`, uma imagem para cada quadro que mudou: `dif_golpe_down_003.png`.
- O `--variant`, o `--expr` e o `-a` valem para um `.weasel`: com duas folhas, é erro.
- Duas folhas de exportações diferentes (uma com recorte e outra sem, outra escala) não têm nenhum quadro do mesmo tamanho: é erro, `nenhum quadro se compara`. Exporte as duas do mesmo jeito.

**Depois de atualizar o Weasel:** uma versão nova pode mudar um desenho que já foi exportado (um conserto na ordem das peças, por exemplo), e o `--diff` de dois `.weasel` não mostra isso, porque o mesmo Weasel desenha os dois. Para saber o que mudou, exporte de novo numa pasta ao lado, com o mesmo comando de antes, e compare as folhas:

```bash
node cli/weasel.js soldado.weasel --overlay -o novo/soldado.tscn
node cli/weasel.js novo/soldado.png --diff godot/soldado.png
node cli/weasel.js novo/soldado_estagio4.png --diff godot/soldado_estagio4.png
```

A resposta diz em que animações e quadros a imagem mudou. Se nada mudou, a exportação de antes continua valendo.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--diff` | o desenho contra outra versão: quantos pontos mudaram, a caixa onde estão e a maior diferença de cor; com `-o`, a imagem da diferença. Com `--frames`, todos os quadros da animação (sem `-a`, de todas as animações) | um `.weasel` ou uma imagem (`.png`, `.jpg`, `.webp`); com `--frames`, um `.weasel` ou um `.gif`. Com uma folha PNG na entrada, outra folha: quadro a quadro, pela grade do JSON | — |
| `--godot-check` | a cena do Godot conferida no Godot 4: carrega, as pistas, os quadros, os adesivos e as folhas inteiras ([capítulo 16](16-jogo-avancado.md#conferir-a-cena-no-godot---godot-check)); num TileSet, os blocos, a colisão, os nomes, um `TileMapLayer` e os terrenos pintados com o pincel de terreno ([capítulo 16](16-jogo-avancado.md#tileset-blocos-para-montar-fases)) | uma cena `.tscn` ou um TileSet `.tres` na entrada, ou um `.weasel` com `-o cena.tscn` (ou `-o blocos.tres`, com `tileset`) | — |
| `--foto` | com o `--godot-check`: o Godot fotografa cada quadro (com janela), e o Weasel compara com o das folhas (na cena com esqueleto, `rig=bones`, com o quadro do desenho: rode a partir do `.weasel`, com `-o cena.tscn`); no TileSet, cada bloco numa célula de um `TileMapLayer`, com o nome, e os terrenos pintados com o pincel de terreno; grava `cena_foto.png` ao lado da cena ([capítulo 16](16-jogo-avancado.md#a-foto-o-que-o-godot-desenha-de-verdade---foto)) | — | desligada |
| `--godot` | onde está o Godot 4, para o `--godot-check` | o executável, ou a pasta dele | a variável `WEASEL_GODOT`; sem nenhum dos dois, só grava o script e diz como rodar |

## Uma imagem

```bash
node cli/weasel.js exemplos/cavaleiro.weasel -a jump --frame 11 -s 2 --trim -o pulo.jpg
```

O quadro 11 da animação `jump`, no dobro do tamanho (`-s 2`), recortado em volta do desenho (`--trim`), em JPG.

```bash
node cli/weasel.js exemplos/cavaleiro.weasel -a jump --frames -s 0.5 -t -o quadros/pulo.png
```

Um PNG por quadro, na metade do tamanho e com fundo transparente: `quadros/pulo_000.png` até `quadros/pulo_023.png`.

```bash
node cli/weasel.js exemplos/coruja.weasel -o coruja.svg --variant all
```

Um SVG da coruja e um de cada variante de cor: `coruja.svg`, `coruja_neve.svg` e `coruja_fogo.svg`.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-o`, `--out` | o arquivo de saída; a extensão escolhe o formato | um caminho | [o nome do arquivo de entrada](#o-nome-do-arquivo-sem--o) |
| `-f`, `--format` | o formato, pelo nome | `png`, `jpg`, `svg` ou `txt` (os outros nas próximas seções) | o da extensão do `-o`; sem ela, `png` |
| `-a`, `--anim` | a animação de onde sai o quadro | o nome de uma animação | nenhuma: o desenho sem animação (com `--frames`, a primeira animação) |
| `--frame` | qual quadro da animação | de 0 ao último quadro (o mesmo número das `key`) | 0 |
| `--frames` | salva todos os quadros, um arquivo por quadro, com `_000`, `_001`… no nome | — | desligada |
| `-s`, `--scale` | a escala: `2` = o dobro do tamanho, `0.5` = a metade | de 0.05 a 16 | 1 |
| `-t`, `--transparent` | fundo transparente, no lugar do `bg=` do `canvas` | — | desligada |
| `--trim` | recorta a imagem em volta do desenho, deixando uma margem | `--trim`; ou com a margem: `--trim=20` ou `--trim 20`, de 0 a 1000 pixels do desenho | desligada; a margem, 8 |
| `-q`, `--quality` | a qualidade do JPG: mais alta, melhor e maior | de 1 a 100 | 92 |
| `--variant` | as cores de uma variante | o nome de uma `variant`; `a+b`: as duas somadas, na ordem (o `show=` e o `hide=` se juntam; a cor que as duas trocam é a da última, com um aviso); ou `all`: o desenho normal e um arquivo para cada variante | o desenho normal |
| `--guides` | inclui as camadas `guide` | — | desligada: as camadas `guide` não saem |
| `--joints` | as juntas dos ossos, para conferir os pivôs: uma bolinha em cada uma e um traço até a do pai. Nas [três vistas](17-jogo-tres-vistas.md#quando-as-vistas-não-batem-sidexy-e-backxy), a junta de cada vista (em azul, a desenhada: `side=x,y` ou `back=x,y`). Com nomes de ossos (`--joints maoD,maoE`), escreve também onde fica cada um (o meio das peças dele, ou a junta) e a distância entre os dois primeiros, por quadro e por vista ([capítulo 17](17-jogo-tres-vistas.md#as-duas-mãos-que-se-juntam-views-lateralflat)) | nomes de ossos, separados por vírgula | desligada |
| `--refs` | desenha as imagens guia (`ref`) por baixo, para conferir o traço | — | desligada |
| `--bg` | o fundo, no lugar do `bg=` do `canvas`: para olhar uma peça clara num fundo escuro | uma cor, com ou sem o `#` (`5a6070`); `none` = transparente | o `bg=` do `canvas` |
| `--art` | pinta num estilo, no lugar da linha `art` do arquivo ([capítulo 13](13-estilos.md)) | o mesmo texto da linha `art`, entre aspas: `--art "pixel size=2 dither=bayer"`; `none` tira o estilo | a linha `art` do arquivo |
| `--expr` | o desenho com uma expressão (`expr`) do arquivo, como no filme ([capítulo 19](19-filme-atuacao.md#expressões-expr)) | o nome de uma `expr`; ou `all`: o desenho e uma imagem para cada expressão (`goblin.png`, `goblin_feliz.png`…) | sem expressão |

- `--trim` mede o desenho em **todos** os quadros da animação, então o recorte é o mesmo em todos. Ele nunca passa da borda do `canvas`.
- `--frame` sem `-a` dá erro: `--frame precisa de --anim`. Um quadro que não existe também: `--frame 30 não existe em "jump" (quadros 0 a 23)`.
- O JPG não tem transparência: com `-t`, ele sai com o fundo do `canvas`.
- O SVG sai sem o estilo do `art` (a resposta avisa). O `.txt` só sai de um desenho com `art ascii` ([capítulo 13](13-estilos.md#letras-art-ascii)); em outro, a resposta é `o .txt sai do estilo ascii (ponha "art ascii" no arquivo)`.
- No terminal, o `#` começa um comentário: escreva `--bg 5a6070`, sem o `#`, ou `--bg "#5a6070"`, entre aspas. Com `-t` junto, é erro: `use --bg (um fundo) ou -t (sem fundo), não os dois`.
- O `--art` vale também num arquivo que já tem uma linha `art`: a do comando ganha. Num filme, é erro.
- O `--expr` sai em PNG, JPG e SVG. Com `--variant all` junto, sai uma imagem de cada expressão em cada variante (`botao_hover_feliz.png`).
- As variantes estão no [capítulo 6](06-componentes.md#variantes-variant); as camadas `guide`, no [capítulo 4](04-camadas.md#camada-de-construção-guide); as imagens guia, no [capítulo 9](09-animacao.md#uma-imagem-guia-para-cada-movimento).

## Uma animação

Um GIF ou um WebP animado. O GIF abre em qualquer lugar, mas tem só 256 cores e uma transparência de tudo ou nada. O WebP guarda as cores de verdade e a transparência suave.

```bash
node cli/weasel.js exemplos/cavaleiro.weasel -a jump --trim -t -s 0.5 -o pulo.gif
```

O pulo do cavaleiro, recortado, com fundo transparente, na metade do tamanho.

```bash
node cli/weasel.js exemplos/furao.weasel -a "idle_down walk_down*3" -o furao.webp
```

Uma **sequência**: `idle_down` uma vez e `walk_down` três vezes, em seguida. As aspas juntam os nomes num valor só.

```bash
node cli/weasel.js exemplos/furao.weasel -a idle_down --sticker -o figurinha.webp
```

Uma figurinha do WhatsApp.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-a`, `--anim` | a animação, ou uma sequência delas | um nome; ou vários, entre aspas, na ordem: `"idle walk*3 jump"` (`*3` repete 3 vezes; de 1 a 99) | a primeira animação do arquivo |
| `--dither` | GIF com pontilhado: menos faixas nos brilhos e degradês | — | desligada |
| `-q`, `--quality` | a qualidade do WebP | de 1 a 100; 100 = sem perda nenhuma | 92 |
| `--sticker` | o WebP do jeito que o WhatsApp pede: 512 × 512, fundo transparente e até 500 KB | — | desligada |

- `-s`, `-t`, `--trim`, `--variant`, `--guides`, `--joints` e `--refs` valem como numa imagem ([acima](#uma-imagem)).
- Cada quadro fica na tela o tempo que o `fps=` da animação manda. O GIF e o WebP repetem sem parar.
- Com `--sticker`, a escala, o fundo e o recorte são escolhidos sozinhos (`-s`, `-t` e `--trim` não contam). Se o arquivo passar de 500 KB, a qualidade baixa até caber. Se nem assim couber, a resposta avisa: `aviso: a figurinha passou de 500 KB mesmo na qualidade mais baixa; o WhatsApp pode recusar (use uma animação mais curta)`.
- Num desenho sem animação, a resposta é `o desenho não tem animações (anim/key); para o GIF da pintura use -f build`.

### A pintura passo a passo: `-f build`

```bash
node cli/weasel.js exemplos/cavaleiro.weasel -f build -o pintura.gif
```

O desenho sendo pintado, forma por forma, como se alguém desenhasse na hora. No fim, o desenho pronto fica parado 2 segundos. Não precisa de animação no arquivo.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-f build` | a pintura passo a passo | — | — |
| `--speed` | a velocidade da pintura: `2` pinta no dobro da velocidade | de 0.05 a 20 | 1 |

- Sai em GIF, a 20 quadros por segundo. Com `-o pintura.webp`, sai em WebP; com `-o pintura.mp4` (ou outro vídeo), em vídeo.
- O `-o` termina em `.gif`, `.webp` ou num vídeo; com outra extensão (`-o pintura.png`), dá erro e nada é salvo.

## Sprite sheet

A sprite sheet é a folha com todos os quadros de uma vez, numa grade, que quase todo motor de jogo lê. O JSON que vem junto diz onde está cada quadro e traz as animações, os eventos, as caixas e os pontos.

```bash
node cli/weasel.js exemplos/cavaleiro.weasel -f sheet -a all -s 0.5 --trim -t -o sprites.png
```

```
salvo sprites.png  1826×2402, 60 quadros de 226×298 · 753 KB
salvo sprites.json  JSON (TexturePacker/Phaser) · 27 KB
```

```bash
node cli/weasel.js exemplos/furao.weasel -f sheet --layout rows -o furao.png
```

Uma linha por animação.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-f sheet` | a sprite sheet: um PNG e um JSON (no formato do TexturePacker e do Phaser) | — | também sai com `-o` terminado em `.zip` (os dois num zip) ou `.json` |
| `-a`, `--anim` | quais animações entram | `all` (todas), o nome de uma ou vários entre aspas: `-a "idle walk"`. O nome sem a direção vale por todas: `walk` leva `walk_down`, `walk_right`… | todas |
| `--layout` | como os quadros se arrumam | `grid` (uma grade) ou `rows` (uma linha por animação) | `grid` |
| `--cols` | quantas colunas a grade tem | de 0 a 1000; 0 = automático, uma grade quase quadrada | 0 |
| `--padding` | o espaço entre os quadros e em volta deles | de 0 a 1000 pixels | 2 |
| `--trim` | recorta todos os quadros com o mesmo retângulo: o menor que cabe o desenho em todas as animações | a margem, de 0 a 1000 pixels do desenho | desligada; a margem, 8 |
| `-t`, `--transparent` | fundo transparente | — | desligada |
| `-s`, `--scale` | a escala | de 0.05 a 16 | 1 |
| `--normal` | salva também o normal map, na mesma arrumação (`sprites_normal.png`) | — | desligada |
| `--maps` | num desenho com `layer … solid`, os mapas exatos do volume, ao lado da imagem ([capítulo 14](14-profundidade.md#os-mapas-para-a-luz-do-jogo---maps)); vale também no PNG e no Godot | `normal`, `height` e `depth`, com vírgula | desligada |
| `--maps-range` | quantas unidades do desenho dão branco no `height` e no `depth` | um número maior que 0 | o lado maior do `canvas` |
| `--variant` | uma variante; `all` = uma folha para cada | o nome de uma `variant`, a soma `a+b`, ou `all` | o desenho normal |
| `--overlay` | a folha sem variante e, para cada variante, um adesivo: a folha na mesma grade, só com os pontos que ela muda (também na cena do Godot por quadros: `-o x.tscn`). Com `--variant nome`, só o adesivo dela | — | desligada |

- `--cols` só vale com `--layout grid`.
- Uma sequência (`-a "idle walk"`) não vale aqui: escolha `all` ou uma animação.
- Uma folha com mais de 16384 pixels de lado dá erro: `a folha ficaria grande demais: diminua a escala`.
- O que vem no JSON, quadro por quadro, está no [capítulo 16](16-jogo-avancado.md#para-outros-motores-sprite-sheet-e-unity).

## Godot (e Unity)

```bash
node cli/weasel.js exemplos/furao.weasel -o godot/furao.tscn
```

Sai uma pasta pronta para copiar para dentro do projeto do Godot:

| Arquivo | O que é |
|---|---|
| `furao.png` | a folha com todos os quadros |
| `furao_normal.png` | o normal map, para a luz 2D do Godot iluminar o personagem com relevo |
| `furao.tres` | o SpriteFrames, com as animações |
| `furao.tscn` | a cena pronta: o personagem com o sprite, as caixas de colisão e o AnimationPlayer |
| `weasel_anim.gd` | o ajudante do AnimationPlayer (`tocar()` e os outros) |

```bash
node cli/weasel.js exemplos/coruja.weasel -f godot -a all --trim -t -o godot/coruja.tres
```

Só a folha e o SpriteFrames, sem a cena.

```bash
node cli/weasel.js exemplos/blocos.weasel -f godot --normal -o godot/blocos.tres
```

Num arquivo com `tileset`, o `-f godot` faz o TileSet: a imagem dos blocos e o `.tres`.

Numa peça de interface (`godot ui=`), o `-f godot` (ou `-o botao.tres`) faz uma imagem e um `StyleBoxTexture` para cada estado: `botao.png` e `botao.tres` (a pose parada), `botao_hover.png` e `botao_hover.tres`… E o `--contact` faz a folha de conferência da peça: cada estado em três tamanhos, esticado como no Godot. O passo a passo está no [capítulo 16](16-jogo-avancado.md#a-interface-do-jogo-botões-e-painéis-que-esticam).

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-o arquivo.tscn` (ou `-f tscn`) | a cena pronta, com todos os arquivos acima | — | — |
| `-f godot` (ou `-o arquivo.tres`) | só a folha e o SpriteFrames (`.tres`); num arquivo com `tileset`, o TileSet; com `godot ui=`, os estilos da interface | — | — |
| `--normal` | o normal map também no `-f godot` (e na sprite sheet) | — | desligada; na cena, ligada |
| `--maps` | os mapas exatos do volume (`layer … solid`); a `normal` entra no lugar da deduzida | `normal`, `height` e `depth`, com vírgula | desligada |
| `--no-normal` | a cena sem o normal map | — | a cena vem com o normal map |
| `-a`, `--anim` | quais animações entram | `all`, um nome ou vários entre aspas, como na [sprite sheet](#sprite-sheet) | todas |
| `--no-mirror` | a cena sem o lado espelhado | — | a cena cria o lado que falta: de `walk_right`, o `walk_left` |
| `--rig` | a cena com esqueleto de verdade (ossos e peças, no lugar dos quadros); experimental | — | desligada, a não ser com `godot rig=bones` no arquivo |
| `--no-rig` | a cena por quadros, mesmo com `godot rig=bones` no arquivo | — | — |
| `-s`, `--scale` | a escala | de 0.05 a 16 | 1 |

- Com `-a "idle walk"`, a cena e o SpriteFrames levam só essas animações, e uma [transição](09-animacao.md) vai junto quando as duas pontas dela estão na lista. Sem `-a`, vão todas. A ordem é sempre a do arquivo.
- A cena (`.tscn`) sai **sempre** com fundo transparente e recortada: o `-t` e o `--trim` não mudam isso. O `--trim=20` só muda a margem (padrão 8).
- `--layout`, `--cols` e `--padding` arrumam a folha da cena e a do `-f godot`, como na [sprite sheet](#sprite-sheet).
- Num `tileset`, a escala precisa deixar os blocos com um tamanho inteiro. Senão, a resposta é, por exemplo, `com escala 0.3 o bloco de 32×32 não fica com tamanho inteiro`. Com `-o blocos.tscn`, sai o mesmo TileSet, já com o normal map.
- O passo a passo do Godot, com o script do jogo, está no [capítulo 15](15-jogo-personagem.md#do-weasel-para-o-godot); o esqueleto de verdade, em [`rig=bones`](16-jogo-avancado.md#esqueleto-de-verdade-rigbones-experimental).

**Unity:** não tem opção na linha de comando. A linha `unity` no arquivo acrescenta ao JSON da sprite sheet (`-f sheet`) os pixels por unidade, o pivô e o colisor ([capítulo 16](16-jogo-avancado.md#para-outros-motores-sprite-sheet-e-unity)).

## Conferir o movimento

Duas imagens para achar defeitos numa animação: o caminho dos pés e a folha de conferência.

### A trajetória: `--trajectory`

O caminho dos pés em todos os quadros da animação, numerado, por cima do personagem clarinho. A trajetória precisa de pontos (`point`). O `andador.weasel` é o boneco do [capítulo 15](15-jogo-personagem.md#andar-sem-escorregar-feet):

```bash
node cli/weasel.js andador.weasel -a anda_right --trajectory -o pes.png
```

```
salvo pes.png  736×568, trajetória de pe_e, pe_d · 25 KB
anda_right: anda 120 px/s para a direita (10 px por quadro a 12 fps)
  pe_e: no chão nos quadros 0–4
  pe_d: no chão nos quadros 0, 4–7
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--trajectory` | PNG ou JPG com o caminho dos pontos em todos os quadros | `--trajectory=pe,mao`: só esses pontos, separados por vírgula | os pontos do `feet=` da animação; sem `feet=`, todos os pontos |
| `-a`, `--anim` | a animação | o nome de uma animação | a primeira |
| `--frame` | o quadro do personagem clarinho, marcado no caminho | de 0 ao último quadro | 0 |
| `-s`, `--scale` | só muda as medidas escritas; a imagem se ajusta sozinha | de 0.05 a 16 | 1 |

- Os pontos vão depois de um `=`, sem espaço: `--trajectory=pe_e`.
- Num desenho sem pontos, a resposta é `--trajectory segue os pontos (point): o desenho não tem nenhum`.
- Como ler a imagem: [capítulo 15](15-jogo-personagem.md#a-trajetória-dos-pés---trajectory).

### A folha de conferência: `--contact`

Todos os quadros numerados, numa imagem só, para dizer "o problema está no quadro 7". Uma linha por animação, com os eventos embaixo dos quadros e, com `feet=`, os pés no chão e o escorregão em vermelho.

```bash
node cli/weasel.js exemplos/chefe.weasel --contact -o folha.png
```

```
salvo folha.png  2086×1522, folha de conferência: 76 quadros de 6 animações · 768 KB
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--contact` | a folha de conferência, em PNG ou JPG | — | desligada |
| `-a`, `--anim` | quais animações, nessa ordem | um nome, ou vários entre aspas: `-a "idle run"` | todas |
| `--cols` | quantos quadros cabem numa linha antes de quebrar | de 0 a 1000; 0 = 12 | 12 |
| `-s`, `--scale` | o tamanho dos quadros | de 0.05 a 16 | automático: uns 160 pixels no lado maior |

- A folha serve para conferir e não vai para o jogo: a sprite sheet continua sem os números.
- Quando um pé escorrega, a resposta também diz em que quadros: `aviso: anda_right: pe_d escorrega nos quadros 5, 6`.
- Num filme, a folha tem uma linha por plano ([abaixo](#a-folha-de-conferência-do-filme)).
- O que cada marca quer dizer: [capítulo 15](15-jogo-personagem.md#a-folha-de-conferência---contact).
- Com `--variant all`, todas as variantes entram numa folha só: cada animação ganha uma linha por variante (`walk · normal`, `walk · noite`…), uma embaixo da outra, no mesmo recorte e na mesma escala. Assim se veem os estágios de um personagem lado a lado.

### Comparar as vistas: `--compare`

Num personagem em [três vistas](17-jogo-tres-vistas.md), as vistas paradas lado a lado, na mesma escala, com uma linha tracejada na altura de cada junta da vista principal, e mais duas: o alto do desenho e o chão. Em cada vista, uma bolinha diz o quanto a junta sai da linha, e um traço, o quanto o alto e o chão dela saem.

```bash
node cli/weasel.js exemplos/heroi3d.weasel --compare=right -o comparar.png
```

```
salvo comparar.png  1112×568, comparar vistas: down, right · 121 KB
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--compare` | a folha de comparar vistas, em PNG ou JPG | `--compare=right,up`: só essas vistas, separadas por vírgula (a principal entra sempre) | todas as vistas desenhadas |
| `-a`, `--frame` | as vistas de um quadro de animação, e não as paradas | uma animação que as vistas geram (`-a mira` ou `-a mira_right`) e o número do quadro | as vistas paradas |
| `-s`, `--scale` | o tamanho dos painéis | de 0.05 a 16 | automático: uns 420 pixels de altura |

- Com duas vistas, um terceiro painel mostra a segunda por cima da primeira, meio transparente (as costas, espelhadas).
- Uma vista que não está desenhada dá erro: `a vista "frente" não está desenhada (tem: down, right, up)`. Sem nenhuma vista além da principal, também.
- Num desenho sem camadas com `view=`, a resposta é `--compare compara as vistas: o desenho não tem camadas com view=`.
- Com `--variant all`, uma folha só, com uma faixa por variante (`variante: normal`, `variante: noite`…), uma embaixo da outra.
- Com `-a` de uma animação que as vistas não geram, a resposta diz quais servem: `--compare -a nada: não é uma animação das vistas (uma anim que as três vistas geram: golpe)`. Com `--variant all`, use uma variante por vez.
- Como ler a folha: [capítulo 17](17-jogo-tres-vistas.md#comparar-as-vistas---compare).

## Vídeo de um desenho

Uma animação em vídeo, para mandar por mensagem ou pôr num editor de vídeo. O vídeo precisa do **ffmpeg**, um programa à parte. No Windows, instale com `winget install ffmpeg` no terminal; nos outros sistemas, veja em [ffmpeg.org](https://ffmpeg.org). Sem ele, a resposta é `weasel: não achei o ffmpeg. Instale (https://ffmpeg.org; no Windows: winget install ffmpeg), passe --ffmpeg <caminho> ou exporte um gif ou webp`.

```bash
node cli/weasel.js exemplos/furao.weasel -a "idle_down walk_down*3" -o furao.mp4 --small
```

```
salvo furao.mp4  160×160, 72 quadros a 24 fps, 3.0 s · 11 KB · 0.1s
```

```bash
node cli/weasel.js exemplos/bola.weasel -a quica -o quica.mp4 --min-length 10s
```

```
salvo quica.mp4  480×360, 240 quadros a 24 fps, 10.0 s (10 voltas) · 234 KB · 0.3s
```

A bola quica 10 vezes: a animação tem 1 segundo e repete até dar 10.

```bash
node cli/weasel.js exemplos/cavaleiro.weasel -a jump -t --trim -o pulo.mov
```

Um vídeo com fundo transparente, para pôr por cima de outro no editor de vídeo.

| Formato | O que é |
|---|---|
| `.mp4` | H.264: toca em qualquer lugar (celular, WhatsApp, YouTube, editores de vídeo) |
| `.mkv` | o mesmo H.264, em MKV |
| `.mov` | ProRes 422 HQ, o que os editores de vídeo abrem com mais facilidade; com `-t`, ProRes 4444, com transparência |
| `.webm` | VP9; com `-t`, com transparência |

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-a`, `--anim` | a animação, ou uma sequência (como no [GIF](#uma-animação)) | um nome, ou vários entre aspas | a primeira animação |
| `--min-length` | a duração mínima: a animação (ou a sequência) repete inteira até passar disso | um tempo: `3s`, `5` (segundos), `1500ms`, `24f` (quadros); `0` = uma volta só | `3s` |
| `--crf` | a qualidade do `.mp4`, do `.mkv` e do `.webm`: menor = melhor e maior | de 0 a 63 | 18 no mp4 e no mkv, 30 no webm; com `--small`, 23 e 36 |
| `--small` | um vídeo menor, para mandar: o ffmpeg demora mais e comprime melhor as cores lisas do desenho | — | desligada |
| `--ffmpeg` | onde está o ffmpeg, se o terminal não o acha sozinho | o caminho do programa | a variável `WEASEL_FFMPEG`; depois, o `ffmpeg` instalado |
| `-t`, `--transparent` | fundo transparente: só o `.mov` e o `.webm` guardam | — | desligada |

- `-s`, `--trim`, `--variant`, `--guides`, `--joints` e `--refs` valem como numa [imagem](#uma-imagem). A pintura (`-f build -o pintura.mp4`) também sai em vídeo, sem repetir.
- O vídeo segue o `fps=` da animação. Numa sequência com `fps=` diferentes, o Weasel escolhe um que sirva para todas (8 e 12 viram 24).
- O vídeo de um desenho não tem som. O som é coisa do [filme](#filme).
- `--small` não vale com `.mov`: `--small vale para mp4, mkv e webm; o .mov é ProRes, feito para editar`. O `--crf` não muda o `.mov`.
- Com `-t` num `.mp4` ou `.mkv`, o vídeo sai com o fundo, e a resposta avisa: `aviso: mp4 não guarda transparência; use .mov (ProRes 4444), .webm ou .webp`.
- No `--min-length`, os quadros (`24f`) são contados no ritmo da primeira animação do arquivo.

## Filme

Um arquivo com a linha `film` ([capítulo 18](18-filme.md)) sai em vídeo MP4, se você não pedir outra coisa. O vídeo leva os sons do filme misturados, e as legendas saem ao lado, num `.srt`.

```bash
node cli/weasel.js exemplos/filme.weasel -o previa.mp4 -s 0.5
```

Enquanto desenha, o Weasel mostra quantos quadros faltam (`previa.mp4: quadro 443/492 (90%) · 165.6 q/s · falta 0:00`). No fim:

```
salvo previa.mp4  960×540, 24 fps, 00:20:12, com 2 sons · 1.8 MB · 492 quadros em 3.1s (156.6 q/s, 8 threads)
salvo previa.srt  2 legendas · 1 KB
```

Mais alguns:

| Quero… | Comando |
|---|---|
| o vídeo inteiro | `node cli/weasel.js exemplos/filme.weasel -o filme.mp4` |
| um quadro (capa, miniatura) | `node cli/weasel.js exemplos/filme.weasel -o capa.png --time 4s` |
| só um plano | `node cli/weasel.js exemplos/filme.weasel -o pulo.mp4 --shot pulo` |
| um vídeo por plano, para editar | `node cli/weasel.js exemplos/filme.weasel -o render/filme.mov --shots` |
| um PNG por quadro, de um trecho | `node cli/weasel.js exemplos/filme.weasel --frames -o quadros/q.png --from 10s --to 12s` |
| um vídeo menor, com as legendas desenhadas | `node cli/weasel.js exemplos/filme.weasel -o para_mandar.mp4 --small --burn-subs` |
| só o som misturado | `node cli/weasel.js exemplos/filme.weasel -o som.wav` |
| um GIF (filmes curtos) | `node cli/weasel.js exemplos/filme.weasel -o filme.gif -s 0.25 --from 0 --to 3s` |
| ver os planos, os atores, os sons e as legendas | `node cli/weasel.js exemplos/filme.weasel --info` |

**Os tempos** (`--from`, `--to`, `--time`, `--contact=`) se escrevem assim: `2s` ou só `2` (segundos), `1.5s`, `500ms`, `48f` (quadros do filme), `1m30s` (minutos e segundos), ou `00:01:12`, como no editor de vídeo (minutos:segundos:quadro; com horas, `1:00:01:12`).

### Que pedaço do filme

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--shot` | só um plano | o nome do plano (`pulo`), ou o número dele, contando de 1 | o filme todo |
| `--shots` | um arquivo por plano, com o nome do plano no fim (`filme_abertura.mov`) | — | desligada: um arquivo só |
| `--from` | começa nesse tempo | um tempo | o começo |
| `--to` | para antes desse tempo | um tempo | o fim |
| `--time` | um quadro só, em PNG ou JPG: o desse tempo | um tempo | o quadro 0; com `--shot`, o primeiro quadro do plano |
| `--frame` | um quadro só, em PNG ou JPG: o desse número | de 0 ao último quadro do filme | 0 |
| `--frames` | uma imagem por quadro, com o número do quadro do filme no nome (`q_00240.png`) | — | desligada |

- Com `--frames`, ponha um `-o` terminado em `.png` ou `.jpg`. Sem ele, sai o vídeo. Como o nome leva o número do quadro do filme, um trecho exportado depois se encaixa no lugar certo.
- Com `--shot` e `-o`, o arquivo fica com o nome do `-o`. Sem `-o`, o nome do plano vai no fim: `filme_pulo.mp4`.
- Um tempo que passa do fim dá erro, com o tamanho do filme: `o filme vai do quadro 0 ao 491 (00:20:11)`. Um trecho vazio também: `nenhum quadro no trecho pedido`.

### O vídeo do filme

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-s`, `--scale` | a escala; `0.5` faz uma prévia rápida, em meia resolução | de 0.05 a 16 | 1 |
| `-j`, `--jobs` | quantos quadros são desenhados ao mesmo tempo, cada um numa thread (uma parte do processador) | de 1 a 64 | com 48 quadros ou mais, o número de núcleos do computador menos 1, até 8; com menos, 1. Num desenho com [sólidos](14-profundidade.md#peças-com-volume-de-verdade-solid), o GIF também usa as threads. A folha e o Godot usam as threads quando o desenho demora mais que uns 2 segundos; com o `-j` escrito, sempre |
| `--crf` | a qualidade do `.mp4`, do `.mkv` e do `.webm`: menor = melhor e maior | de 0 a 63 | 18 no mp4 e no mkv, 30 no webm; com `--small`, 23 e 36 |
| `--small` | um vídeo menor, para mandar por WhatsApp ou e-mail | — | desligada |
| `--ffmpeg` | onde está o ffmpeg | o caminho do programa | a variável `WEASEL_FFMPEG`; depois, o `ffmpeg` instalado |
| `-t`, `--transparent` | fundo transparente: no `.mov` (ProRes 4444), no `.webm`, no GIF e nas imagens PNG | — | desligada |
| `-q`, `--quality` | a qualidade dos quadros em JPG | de 1 a 100 | 92 |
| `--dither` | o GIF do filme com pontilhado | — | desligada |

- O vídeo sai igual com uma thread ou com oito: o `-j` só muda o tempo que leva.
- O padrão é pensado para o YouTube e para o editor de vídeo, que comprimem de novo. Para mandar o vídeo direto para alguém, use `--small`.
- Um GIF com mais de 900 quadros dá um aviso: `GIF com … quadros fica enorme; para filme use .mp4` (com o número de quadros do trecho).

### Som e legendas

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--no-audio` | o vídeo sem o som | — | os `audio` do filme vão misturados no vídeo |
| `--subs` | o formato das legendas que saem ao lado do vídeo | `srt`, `vtt` ou `none` (nenhuma) | `srt` |
| `--burn-subs` | desenha as legendas na imagem | — | desligada (ou `film subs=burn` no arquivo) |
| `--lang` | a língua das legendas desenhadas | o código de uma língua do filme: `pt`, `en`… | a do `film lang=` |

- As legendas saem com o nome do vídeo: `filme.srt`, e as de outras línguas como `filme.en.srt`. Elas contam o tempo a partir do começo do trecho exportado. O GIF não tem legendas ao lado.
- `-o som.wav` salva só o som misturado (48 kHz, estéreo), com as legendas ao lado.
- O som, as legendas e o lip sync estão no [capítulo 19](19-filme-atuacao.md#som-legendas-e-lip-sync).
- **Um `actor` com `.wombat`** chama o Wombat, que desenha o diagrama em `.weasel-cache/wombat/`, ao lado do filme ([capítulo 18](18-filme.md#um-diagrama-do-wombat-actor-com-um-wombat)). O Weasel procura o Wombat numa pasta `Wombat` ao lado da sua; noutro lugar, diga com a variável `WEASEL_WOMBAT` (a pasta dele, ou o `cli/wombat.js`).
- **Um `audio` com `.ferret`** chama o Ferret, que grava a música em `.weasel-cache/ferret/`, ao lado do filme ([capítulo 19](19-filme-atuacao.md#a-música-do-ferret-audio-musicaferret)). O Weasel procura o Ferret numa pasta `Ferret` ao lado da sua; noutro lugar, diga com a variável `WEASEL_FERRET` (a pasta dele, ou o `cli/ferret.js`).

### Para o editor de vídeo

```bash
node cli/weasel.js exemplos/filme.weasel -o render/filme.mov --shots --fcpxml --edl
```

Sai um vídeo por plano, as legendas e a **linha do tempo**: um arquivo que o DaVinci Resolve, o Final Cut ou o Premiere abrem com os vídeos e os sons já no lugar, cada som na sua trilha.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--edl` | junto com o vídeo, a linha do tempo em EDL (Premiere, Resolve e quase todos os editores) | — | desligada |
| `--fcpxml` | junto com o vídeo, a linha do tempo em FCPXML (DaVinci Resolve e Final Cut) | — | desligada |
| `--ext` | com `-o filme.fcpxml` ou `-o filme.edl` (só a linha do tempo, sem desenhar os vídeos): a extensão dos vídeos que ela procura | `mp4`, `mov`, `webm` ou `mkv`, com ou sem o ponto | `mp4` |

- Com `--edl` ou `--fcpxml`, o vídeo sai **sem o som misturado**, porque cada som vai numa trilha. A resposta avisa: `com --edl/--fcpxml o vídeo sai sem o som misturado: cada som vai numa trilha da linha do tempo`.
- Já salvou os vídeos? `-o render/filme.fcpxml --shots --ext mov` grava só a linha do tempo, apontando para os vídeos com os nomes que a linha de comando dá.
- Como importar em cada editor: [README do Weasel](../../README.md#do-weasel-para-o-editor-de-vídeo).

### A folha de conferência do filme

```bash
node cli/weasel.js exemplos/filme.weasel --contact -o folha.png
```

```
salvo folha.png  1593×692, folha de conferência: 21 quadros, um a cada 1s, 4 planos · 378 KB
```

Uma linha por plano e um quadro a cada tantos segundos, com o tempo embaixo, escrito do jeito que o `--time` aceita.

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--contact` | a folha de conferência do filme, em PNG ou JPG | `--contact=5` (ou `=2s`, `=500ms`, `=12f`): o intervalo entre os quadros, maior que 0 | automático: 1 segundo, ou o menor entre 2, 5, 10, 15, 30 s… que dê até uns 120 quadros |
| `--cols` | quantos quadros cabem numa linha | de 0 a 1000; 0 = 8 | 8 |
| `-s`, `--scale` | o tamanho dos quadros | de 0.05 a 16 | automático: uns 240 pixels no lado maior |

- O intervalo vai depois de um `=`, sem espaço: `--contact=5`. Com `--contact 5`, o 5 vira outro arquivo de entrada, e a resposta é um erro.
- `--shot`, `--from` e `--to` recortam a folha, como no vídeo. `--burn-subs` desenha as legendas nos quadros.

## Simplificar pontos

Desenhos que vêm de outro programa (um vetorizador, um SVG convertido) costumam ter pontos demais. O `--simplify` tira pontos de todos os `shape`, `stroke` e `line` do arquivo e grava um `.weasel` novo, com o mesmo desenho.

```bash
node cli/weasel.js exemplos/chefe.weasel --simplify 2 -o chefe_menos.weasel
```

A resposta lista cada forma que mudou e termina assim:

```
linha 124 shape bracoP: 7 → 5 pontos
linha 125 shape maoP: 9 → 8 pontos (2 cantos com !)
13 formas: 111 → 86 pontos (tolerância 2 px)
salvo chefe_menos.weasel  código simplificado · 11 KB
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--simplify` | tira pontos e grava um `.weasel` novo | a tolerância: quanto cada forma pode se afastar da original, de 0.01 a 1000 pixels | — (o número é obrigatório) |
| `-o`, `--out` | o arquivo novo | um nome terminado em `.weasel` | `chefe_simple.weasel`, na pasta do arquivo de entrada; com `-e` ou `-`, o código sai no próprio terminal |
| `--force` | simplifica também as formas usadas na troca de forma (`shape=`, `mouth`), grava mesmo com erros no código e pode gravar por cima do arquivo de entrada | — | desligada |
| `--quiet` | sem a lista das formas | — | desligada |

- Os cantos vivos (onde a direção muda de repente) ganham `!`.
- Os arquivos do `include` não mudam. Os pontos com `{contas}` e os membros (`limb=`) ficam como estão.
- Sem `--force`, as formas usadas na troca de forma ficam como estão: com outro número de pontos, a troca deixaria de ir ponto a ponto.
- Com erros no código, nada é gravado: `weasel: 1 erro(s); nada foi simplificado (corrija antes, ou use --force).`
- O `-o` precisa terminar em `.weasel` (`--simplify grava código: use -o arquivo.weasel`) e, sem `--force`, ser outro arquivo (`--simplify não grava em cima do arquivo de entrada: use outro nome no -o (ou --force)`).
- O mesmo Simplificar existe no editor: [capítulo 23](23-editor.md#simplificar).

## Mover o desenho no papel: `--move`

Precisa de mais papel em cima? O `--move` grava um `.weasel` novo com o desenho inteiro andado `dx` pixels para a direita e `dy` para baixo. Depois, você aumenta o `canvas`.

```bash
node cli/weasel.js exemplos/guarda3d.weasel --move 0,40 -o guarda_alto.weasel
```

```
69 linhas mudaram: o desenho andou 0,40; o canvas continua 160×240 (para aumentar o papel, mude a linha canvas)
salvo guarda_alto.weasel  código movido · 8 KB
```

No arquivo novo, troque `canvas 160 240` por `canvas 160 280`: o guarda fica igual, com 40 pixels a mais em cima.

**O que anda:** os pontos do `shape`, `stroke` e `line`; a posição do `ellipse`, `rect`, `text`, `emitter`, `use`, `ref`, `point`, `box` e da luz `point` e `spot`; os pontos do `gradient` sem `box`; o `pivot=` (`bone`, `cloth` e `layer`), o `root=` (`godot` e `unity`), o `tip=`, o `side=`, o `back=`, o `lat=` e o centro do `round=` do osso; o `hip=` e o `foot=` (`stroke` e `ik`); o espelho do `mirror=`; o `horizon=` e o `iso=` da camada.

**O que fica:** o que é relativo. Os tamanhos e os raios, as alças das curvas (`~dx,dy`), os deslocamentos das `key`, a luz `dir`, o `gradient` com `box` e o que está dentro de um `def` (quem anda é o `use`). Numa camada `iso`, as formas estão no mapa, e quem anda é a origem (`iso=`).

- **O `use` sem posição** está em 0,0, e ganha a posição do deslocamento logo depois do nome: com `--move 0,120`, `use braco bone=bracoD` vira `use braco 0,120 bone=bracoD`.
- **As contas:** um número vira o número mais o deslocamento (`50` → `90`). Uma `{conta}` ganha a soma no fim (`{cx+20}` → `{cx+20+40}`), e com um `? :` ou uma comparação, entre parênteses (`{(alto>0 ? 150 : 190)+40}`). Assim as cópias de um `repeat` andam todas, e nenhum `let` muda.
- **A camada que gira em 3D** (`floor`, `yaw=`, `pitch=` ou uma `key` camada.yaw=) gira em volta do `pivot=`, e o chão vai até o `horizon=`. Sem eles na linha, o `--move` escreve os padrões, já andados, e a camada gira igual: `layer chao floor`, num canvas de 160×240, vira `layer chao floor horizon=112 pivot=80,280`. O mesmo com o `iso` sem origem: vira `iso=x,y`.
- **O `include` não muda.** Se ele desenha alguma coisa fora de um `def`, a resposta avisa: `aviso: linha 30: o include "cavaleiro.weasel" desenha, e o que vem dele fica no lugar; mova lá também`. Um tema (só `palette`, `def`…) não avisa.
- **O que fica preso ao papel muda um pouco**, e a resposta avisa: a textura dos `pattern` e dos estilos de `art` (a grade dela começa em `0,0`), e os blocos da pixel art. Na pixel art, mova de bloco em bloco: com `size=4`, `--move 8,-4` deixa os blocos iguais.
- O que depende do tamanho do papel (a perspectiva 3D sem `persp=`, os efeitos de tela do `finish`) muda quando você aumenta o `canvas`, não com o `--move`.
- Num filme e num `tileset`, é erro. Com erros no código, nada é gravado (`--force` grava assim mesmo).

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--move` | grava um `.weasel` novo com o desenho andado | `dx,dy`: dois números, em pixels (negativo: para a esquerda ou para cima), de −100000 a 100000 | — |
| `-o`, `--out` | o arquivo novo | um nome terminado em `.weasel` | `arquivo_movido.weasel`, na pasta do arquivo de entrada; com `-e` ou `-`, o código sai no próprio terminal |
| `--force` | grava mesmo com erros no código, e pode gravar por cima do arquivo de entrada | — | desligada |

## Traçar uma imagem

Com uma imagem (`.png`, `.jpg`, `.jpeg` ou `.webp`) no lugar do `.weasel`, o Weasel **traça** a imagem e grava um `.weasel` novo, com as formas, as cores e os degradês dela. O [capítulo 2](02-formas.md#traçar-uma-imagem) mostra o que sai no arquivo.

```bash
node cli/weasel.js raposa.png --colors 32
```

```
200 regiões (1 degradê, 42 semitransparentes), 213 formas, 6103 pontos, 145 cores · 1,8 s
salvo raposa.weasel  traçado de imagem · 81 KB
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-o`, `--out` | o arquivo novo | um nome terminado em `.weasel` | `raposa.weasel`, na pasta da imagem |
| `--colors` | quantas cores procurar na imagem; menos cores, menos formas | de 2 a 256 | 48 |
| `--tol` | quanto a curva pode se afastar da borda da imagem; maior, menos pontos | de 0.05 a 20 pixels | 0.5 |
| `--blur` | desfoca o desenho todo (`layer arte blur=`), como o serrilhado da imagem: fica mais perto dela, e menos nítido | de 0 a 50 pixels | 0 (desligado) |
| `--no-bg` | tira o fundo chapado: a cor que ocupa a maior parte da borda da imagem não vira forma ([capítulo 2](02-formas.md#traçar-uma-imagem)) | — | desligado |
| `-s`, `--scale` | muda o tamanho da imagem antes de traçar | de 0.05 a 16 | 1 |
| `--out-scale` | traça no tamanho da imagem e grava o desenho nessa escala: os pontos, as pontas dos degradês, o `canvas`, o `scale=` da `ref` e o `--blur` | de 0.01 a 16 | 1 |
| `--prefix` | o prefixo dos nomes: `manga_e_color1`, `manga_e_gradient1`, `_manga_e_hole1` | um nome (letras sem acento, números, `_` e `-`) | sem prefixo |
| `--bone` | `bone=` em todas as formas | o nome do osso | sem osso |
| `--bones` | `bones=` em todas as formas | dois ossos ou mais, separados por vírgula | sem osso |
| `--force` | grava por cima de um arquivo que já existe | — | desligada |
| `--quiet` | sem a linha do que saiu | — | desligada |
| `-w`, `--watch` | traça de novo quando a imagem muda | — | desligada |

- Sem `--force`, um arquivo que já existe fica como está (ele pode ser um desenho feito à mão): `raposa.weasel já existe: use outro nome no -o (ou --force para gravar por cima)`.
- O `-o` precisa terminar em `.weasel`: `o traçado de uma imagem grava código: use -o raposa.weasel`.
- Com `--diff`, uma imagem na entrada não é traçada: o Weasel compara as duas folhas ([Duas folhas prontas](#o-que-mudou---diff)).
- As cores da `palette` são as da imagem; o `--colors` só diz quantas o traçado procura antes de juntar as parecidas e separar as regiões. Por isso o número de cores no fim é outro.
- Uma imagem de 1 milhão de pixels (como a raposa, 1024×1024) traça em 1 a 3 segundos; uma de 3 milhões, em uns 10. Acima de 4 milhões, vem um aviso: `imagem grande (2400×2400, 5.8 Mpx): o traçado pode levar minutos e o arquivo passar de 1 MB; -s 0.5 reduz a imagem antes de traçar`.
- Com `-s`, a `ref` do arquivo ganha o `scale=` que põe a imagem em cima do traçado.
- Com `--no-bg`, a resposta diz a cor que saiu (`…, 183 cores, fundo #ffffff tirado · 2,1 s`), e o comentário do arquivo ganha a linha `# sem fundo: #ffffff`. Sem um fundo chapado na imagem, o traçado fica com tudo e vem um aviso: `--no-bg: não achei um fundo chapado (uma cor só, opaca, em pelo menos metade da borda da imagem): o traçado ficou com tudo`.
- A mesma imagem com as mesmas opções dá sempre o mesmo arquivo.
- As opções de exportar (`-a`, `-f`, `-t`, `--trim`…) não valem aqui e são ignoradas.

### Uma peça para um personagem

Para trocar a `ref` de uma peça de personagem pelo traçado, o arquivo traçado precisa encaixar no personagem: na escala dele, com nomes que não colidem com os que ele já tem e com o osso em cada forma. As três opções fazem isso:

```bash
node cli/weasel.js manga_e.png --out-scale 0.5 --prefix manga_e --bone bracoE
```

```
# manga_e.png: traçado de imagem do Weasel 1.80.0.
# 19 regiões, da maior para a menor; 1 px da imagem (896×1184) = 0,5 unidade, com --out-scale 0.5.
# opções: --out-scale 0.5 --prefix manga_e --bone bracoE
# a imagem original está na linha ref: tire o hidden para comparar.

canvas 448 592 bg=none
ref original "manga_e.png" scale=0.5 hidden
palette manga_e_color1=#10120ef5 manga_e_color2=#0a0d09f4 …

# osso de mentira, só para este arquivo abrir sozinho: no personagem, copie as formas e não este bone
bone bracoE pivot=224,296

shape c=manga_e_color1 bone=bracoE : 278.52,221.75 280.25,221.53 282.75,223.16 …
```

- **`-s` ou `--out-scale`?** O `-s 0.5` reduz a **imagem** antes de traçar: o traçado vê a metade dos pixels e perde os detalhes pequenos. O `--out-scale 0.5` traça a imagem **inteira** e só grava os números pela metade: o desenho tem todos os detalhes, no tamanho do personagem. Os dois juntos multiplicam.
- O `--prefix` vale para a `palette`, os degradês e os buracos. O `_` na frente do buraco continua, como no `_hole1` sem prefixo.
- Um `bone=` de um osso que não existe é erro. Por isso o arquivo leva o `bone` com um comentário em cima: ele só deixa o traçado abrir sozinho. No personagem os ossos já existem: copie a `palette`, os `gradient` e os `shape`, sem esse `bone`. Com `--bones a,b`, os ossos de mentira saem encadeados (`parent=`), como numa perna.
- Com `--blur`, o número que vai para o `layer arte blur=` também muda de escala: `--blur 1 --out-scale 0.5` grava `blur=0.5`, o mesmo desfoque de um pixel da imagem.
- Os pontos saem com duas casas depois do ponto. Uma peça traçada com `--out-scale 0.5` fica igual à mesma peça desenhada com `-s 0.5` na hora de exportar, a menos de uns pixels quase transparentes.

## Ver enquanto edita

```bash
node cli/weasel.js exemplos/coruja.weasel -a pia -o coruja.gif --watch
```

O Weasel salva o GIF e fica esperando. Cada vez que você salva o `.weasel` no seu editor de texto, ele salva o GIF de novo:

```
salvo coruja.gif  480×480, 48 quadros · 843 KB
[12:16:59] esperando mudanças em coruja.weasel (Ctrl+C para sair)
[12:17:04] coruja.weasel mudou
salvo coruja.gif  480×480, 48 quadros · 843 KB
[12:17:05] esperando mudanças em coruja.weasel (Ctrl+C para sair)
```

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `-w`, `--watch` | salva de novo sempre que o arquivo, ou um arquivo que ele usa (`include`, atores, sons), muda | — | desligada |

- **Ctrl+C** encerra.
- Um erro no código não encerra: as mensagens aparecem, nada é salvo naquela vez, e o Weasel espera a próxima mudança.
- Precisa de um arquivo: com `-e` ou `-`, a resposta é `--watch precisa de um arquivo de entrada`.
- Vale com qualquer formato: `-o coruja.png`, uma sprite sheet, a cena do Godot, um vídeo.

## Opções do desenho: `--set` e `--vary`

`--set nome=número` troca o valor de um `let` do arquivo só naquela exportação (pode repetir):

```bash
node cli/weasel.js estrela.weasel --set pontas=7 --set raio=40 -o estrela7.png
```

`--vary` desenha o arquivo várias vezes, uma por valor, numa **folha de opções**, com o valor embaixo de cada desenho. Com dois `--vary`, a folha vira uma tabela: o primeiro nas colunas, o segundo nas linhas.

<!-- arquivo: estrela.weasel -->
```weasel
# estrela.weasel: as pontas, o raio e o sorteio são let, para o --set e o --vary trocarem
canvas 80 80 bg=#f4efe6
let pontas=5 raio=30 seed=0
palette ink=#1a1712 ouro=#c9a75a
repeat i 0..{pontas*2-1}
  ellipse p{i} {40+cos(i*180/pontas-90)*(i%2 ? raio*0.45 : raio)},{40+sin(i*180/pontas-90)*(i%2 ? raio*0.45 : raio)} {3+rand(i+seed*100)*3} c=ouro
end
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lY5bSsUwGITfu4qBIvSWmp62ngsE1_Lb_keCMQlJPCKlq3Epbkza4waEeZiHmfkmB8cU2FD7yRTZXEAR3tlEsYFDIO3AcIguJNYO8efbwXBq4CkQHISInPaIEDcKX0jBTRT4PZvI3ijiJDe9vKr8OvCVnzLD6Y-gxh2geonIPCuZeTKcEkPbN5V31B27A9xHcCqfznQcKQvsmRI0ZNsu95XqILo1A9gY7SPDL3rFMsh6crHQVXeSj_egOMuyKvTDAc87t5LtMOKy-3JttkrU9h8VLH0dyM6Frrf_VSdlWfUrJrV9ztjOvw&nome=estrela)

<!-- gerar: img/22_opcoes.png --vary pontas=4..7 --vary seed=0,1 -->
```weasel
include "estrela.weasel"
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=y8xLzilNSVVQSi0uKUrNSdQrT00sTs1RAgA&nome=guia-22-linha-de-comando-3&junto=lY9dasMwEISvMtgU_F85tpvEIHoRv2ztTRBVJSOpKcX4ND1KL1bs9KWPhX1Ylpn5ZpeIfXCsqfpg8qyjPorx99SDPGZrAvkCFo6UBcPCWxdYWfjvLwvNocBMjmBRlp7DLinLG7lPBGdHcvw2mJHMjTxOYpuXq4wvLV_4aTCawy9DdjtCNgKeeZJiMDNpDoGhzKuMa6qP9QH23VkZj2c6djQYxzNTgIKoquWekx3Keh0MwFqr2TPmRa1YWpGP1icqq0_i8a4szyLNEvVwwPOOzkTVduj3PV2LzeKV-YcFS5M7MlOi8u2FrBYizZoVo9xaD4bNFK0_)

![Uma folha com oito estrelas de pontinhos dourados: de 4 a 7 pontas nas colunas, e duas linhas com outro sorteio do tamanho dos pontinhos](img/22_opcoes.png)

| Opção | O que faz | Valores | Padrão |
|---|---|---|---|
| `--set` | o valor de um `let`, no lugar do que está no arquivo | `nome=número`; pode repetir | o do arquivo |
| `--key` | uma `key` a mais no quadro do `--frame` da animação do `-a`, por cima das do arquivo, sem mexer nele ([capítulo 17](17-jogo-tres-vistas.md#as-duas-mãos-que-se-juntam-views-lateralflat)); numa animação das vistas, vale nas vistas que ela gera. Um erro nela aponta para a linha da `anim`, com `--key:` no texto | a pose, como numa `key`: `"bracoD.pitch=100 maoD=0,0,-10"` | — |
| `--reach` | gira o avô e o pai de um osso (o ombro e o cotovelo da mão) para a junta dele chegar ao lugar, no quadro do `--frame` da animação do `-a`, com a conta do `ik`. Diz a linha `key` pronta, e o desenho sai com ela, como um `--key`. O meio dobra para o lado de antes; longe demais, o braço estica e um aviso diz quanto faltou. Só em 2D ([capítulo 23](23-editor.md#puxar-o-braço-com-alt)) | `osso=x,y` nas coordenadas do arquivo; vários, separados por espaço: `"maoD=120,300 maoE=80,300"` | — |
| `--sizes` | uma folha de tamanhos: o desenho com o lado maior em cada tamanho, no fundo claro e no escuro (ou só no `--bg`), sem o fundo do `canvas`; os de 64 px ou menos também ampliados sem suavizar | tamanhos em pixels, de 1 a 2048, separados por vírgula (`--sizes 512,64,32,16`); no máximo 12 | — |
| `--review` | a folha de leitura: o desenho, a silhueta, os valores (em cinza) e pequeno | com `-s`, o pequeno sai nessa escala; `-a` dá uma linha por animação, e `--variant all`, uma por variante | desligada |
| `--vary` | uma folha de opções: o desenho uma vez por valor, com o valor embaixo | `nome=a..b` (de 1 em 1), `nome=a..b:passo`, `nome=a,b,c` ou `variant=all` (as variantes lado a lado); no máximo dois `--vary` e 64 desenhos | — |

- O `--vary` sai em PNG ou JPG. Com `-t`, os desenhos ficam sobre um fundo escuro; com `--bg`, sobre essa cor.
- **Para outro sorteio:** o `rand(x)` sai sempre igual para o mesmo `x`. Some um `let seed=0` dentro da conta, `rand(i+seed*100)`, e varie o `seed`: `--vary seed=0..5`.
- Um nome que o arquivo não tem no `let` dá aviso, e as opções saem iguais.
- Um intervalo com número quebrado precisa do passo: `--vary raio=1.5..3:0.5`.

### Um ícone em vários tamanhos: `--sizes`

Um logo ou um ícone aparece grande e pequeno: 512 px na loja, 140 px no README, 32 e 16 px na aba do navegador. `--sizes` mostra todos de uma vez, no fundo claro e no escuro:

```
node cli/weasel.js pocao.weasel --sizes 128,64,32,16 -o tamanhos.png
```

<!-- gerar: img/22_tamanhos.png --sizes 128,64,32,16 -->
```weasel
# pocao.weasel: o ícone de uma poção, desenhado em 256 px
canvas 256 256 bg=none
palette ink=#1c1f2b line=10 vidro=#cfe6f0 liquido=#e0445a brilho=#ffffff

shape frasco c=vidro ink=line : 104,40! 152,40! 152,96 206,150 206,206 50,206 50,150 104,96
shape suco c=liquido : 64,152 192,152 196,198 60,198
rect rolha 96,20 64,30 r=8 c=#a0703a ink=line
ellipse luz 86,170 10,22 rot=20 c=brilho opacity=0.7
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PY9bbsMgEEX_vYpb-deKBmKTOBKLIXhcoxIP9SN9bKcf_eoqsrEKN81I6AjEnLlTIol3sntjN3M8QXD78TIyOsZ6cUhy-759SYWOZx4H1wn4At0YpPfCu_Hq5u2Wz_nZjjJykVzkZWGE8cWWyqtenxHDyFYRrqGbxJa-Z9MTYnhdQye2ZKrrxuE8hTiILfutimIeXGL0k5u9wNutedNmHU5QVFc1PUE1-sHWQJOpVEMbNRk09I_8mptac3fP62a-B8EJpq5Uo6FafaepVHuEoYxiYr9gkjg4tNmdv-8Jkz3C29LRgfbuEbDgGEOaGXH9xNFU6pCHV1pjksVqgrd_C0OS82H5sLQ7_AI&nome=guia-22-linha-de-comando-4)

![O ícone de uma poção vermelha em 128, 64, 32 e 16 pixels, numa linha de fundo claro e numa de fundo escuro; os de 64, 32 e 16 aparecem também ampliados, com os pixels quadrados](img/22_tamanhos.png)

- **Cada número é o lado maior do `canvas`, em pixels.** Num canvas de 512×512, `--sizes 32` dá a imagem de 32×32.
- **Os de 64 px ou menos aparecem também ampliados**, sem suavizar (`×2`, `×4`, `×8`), para você ver cada pixel. É ali que um traço fino some ou um olho vira borrão.
- **O fundo do `canvas` não aparece:** cada tamanho fica sobre o fundo da linha, como um ícone na aba. Com `--bg 5a6070`, sai uma linha só, nessa cor.
- Sai em PNG ou JPG, com o nome `arquivo_tamanhos.png` se você não der o `-o`. Com `-a` e `--frame`, mostra um quadro de uma animação.

**Experimente:** troque `line=10` por `line=4` e rode de novo. Em 16 px, o contorno some, e o frasco se perde no fundo claro.

### Ver o desenho de longe: `--review`

Um desenho pode ficar bonito de perto e confuso na tela do jogo. `--review` põe quatro jeitos de olhar numa folha só:

```
node cli/weasel.js coruja.weasel --review -o ler.png
```

<!-- gerar: img/22_leitura.png --review -->
```weasel
include "coruja.weasel"
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=y8xLzilNSVVQSs4vKs1K1CtPTSxOzVECAA&nome=guia-22-linha-de-comando-5)

![A coruja quatro vezes: normal, toda preta, em cinza e pequena, com 64 e com 32 pixels](img/22_leitura.png)

- **A silhueta** é tudo o que aparece, em preto. Dá para saber o que é, e para onde olha, só pela forma? Se não, mude a pose, ou afaste do corpo o que está colado nele. Um brilho fica em cinza, porque é meio transparente.
- **Os valores** são o desenho sem as cores. O que separa as peças é o claro e o escuro: aqui, o galho quase some no céu.
- **Pequeno:** o lado maior com 64 e com 32 pixels. Com `-s 0.5`, sai um só, na escala do seu jogo.
- Com `-a "walk jump"` (ou `-a all`), sai uma linha por animação, no quadro do meio; `--frame` escolhe outro. Com `--variant all`, uma linha por variante.
- O recorte é o mesmo em todas as linhas, justo no desenho, com 8 pixels de folga (`--margin` muda).
- Num cenário, a silhueta sai quase toda preta: ela serve para um personagem ou uma peça.

## Um pacote de peças: `weasel build`

Um **pacote** é um conjunto de peças que vão juntas para o jogo: botões, painéis, ícones, molduras. Cada peça é um arquivo, e todas incluem o mesmo tema (as cores e os componentes). O `build` exporta o pacote inteiro de uma vez:

```
vitoriano/
  src/
    tema.weasel                as cores e os def de todas as peças
    botoes/botao.weasel        uma peça por arquivo, com include "../tema.weasel"
    icones/cruz.weasel
  assets/                      o build grava aqui
```

```bash
node cli/weasel.js build vitoriano
```

```
✓ botoes/botao.weasel  → 2 arquivos: botao.png, botao_hover.png
✓ icones/cruz.weasel  → assets/icones/cruz.png
· tema.weasel  sem saída: outro arquivo inclui este (uma biblioteca, como o tema): só sai com uma linha export
2 peças, 3 arquivos, 1 sem saída · folha assets/_folha.png (3 imagens) · 0.4 s
```

- Cada `.weasel` de `src/` vira um PNG em `assets/`, **no mesmo caminho**: `src/icones/cruz.weasel` vira `assets/icones/cruz.png`. Sai a pose parada, no tamanho do `canvas`, com fundo transparente.
- Com variantes, sai uma imagem por variante (`botao_hover.png`); com expressões (`expr`), uma por expressão (`goblin_feliz.png`).
- **Um arquivo que outro inclui** (o tema) é uma biblioteca e não sai. Um filme também não. Os dois saem com uma linha `export` (abaixo).
- **Um erro numa peça não para o build:** a mensagem aparece, com o arquivo, a linha e a coluna, a peça ganha um `✗`, as outras saem, e o código de saída é 1.
- **A folha** (`assets/_folha.png`): todas as imagens que saíram, por pasta, cada uma com o nome; as maiores que 360 pixels diminuem até caber (o nome diz quanto). É a imagem para conferir o pacote de uma vez.
- **A interface do Godot:** uma peça com `godot ui=` sai em `.tres` (a imagem e o `StyleBoxTexture` de cada estado), e o build junta todas no **tema** `assets/_tema.tres`, com a linha `✓ tema` no relatório. No Godot, o tema vai no controle de cima da interface ([capítulo 16](16-jogo-avancado.md#o-tema-do-pacote-_tematres)).

Quando uma peça precisa de outra saída, ela diz no próprio arquivo, com linhas `export` ([referência](20-referencia.md#export)). As opções são as da linha de comando, escritas como atributo; o arquivo vai na pasta da peça:

```
export "cruz.png"
export "cruz@4x.png" scale=4
export "cruz_fundo.jpg" bg=#3a3f4b
export "fogo.png" format=sheet anim=all trim
export "pilar.png" layers=cor,nrm,alt split
```

Com uma linha `export`, a saída padrão não sai: só as linhas.

| Opção do build | O que faz | Valores | Padrão |
|---|---|---|---|
| a pasta | o pacote: a pasta que tem `src/` | um caminho | obrigatório |
| `-o`, `--out` | onde gravar | uma pasta (fora de `src/`) | `pasta/assets` |
| `--art` | o pacote inteiro num estilo: a versão em pixel art | o texto da linha `art`: `--art "pixel size=2 dither=bayer"` | o estilo de cada arquivo |
| `--bg` | o fundo da folha | uma cor | `3a3f4b` (cinza-azulado escuro) |
| `--no-sheet` | sem a folha | — | com a folha |
| `--godot-check` | depois do build, abre o Godot 4 com o tema e as peças com `ui=` em cada estado: a foto em `assets/_godot.png` e o estilo que cada controle achou ([capítulo 16](16-jogo-avancado.md#conferir-no-godot-de-verdade---godot-check)) | — | desligada |
| `--godot` | onde está o Godot, para o `--godot-check` | o executável, ou a pasta dele | a variável `WEASEL_GODOT` |
| `-w`, `--watch` | fica esperando: refaz a peça que mudou e as que incluem ela (mudar o tema refaz todas) | — | desligada |
| `--quiet` | só os erros e o resumo | — | uma linha por peça |

A versão em pixel art do pacote inteiro, numa pasta ao lado:

```bash
node cli/weasel.js build vitoriano --art "pixel size=2 dither=bayer" -o vitoriano/assets/pixel
```

- As outras opções (`-s`, `-a`, `--trim`…) não valem no `build`: o erro diz para pôr na linha `export` da peça.
- Para ver as peças enquanto o pacote muda, abra a [galeria](23-editor.md#uma-pasta-do-computador) e deixe o `build --watch` rodando.

## Opções que só valem juntas

Algumas opções só fazem sentido com um formato ou com um tipo de arquivo. Fora dele, umas dão erro (e nada é salvo) e outras são ignoradas sem aviso. Esta tabela diz qual é qual.

| Opção | Vale com | Fora disso |
|---|---|---|
| `--frame` | uma animação (`-a`) num desenho; num filme, sozinha | sem `-a`: erro `--frame precisa de --anim` |
| `--frames` | PNG, JPG, SVG e `.txt` de um desenho; PNG e JPG de um filme | ignorada; num filme, sai o vídeo |
| `-a "idle walk*3"` (uma sequência) | GIF, WebP e vídeo | erro: `uma sequência de animações (-a "idle walk*3") vale para gif, webp e vídeo` |
| `-a all` | sprite sheet, `-f godot` e `--contact` | erro: `animação "all" não existe (tem: …)` |
| `--trajectory` | PNG e JPG de um desenho com pontos | erro: `--trajectory sai em png ou jpg` |
| `--joints` | PNG, JPG, WebP, GIF e vídeo de um desenho, e o `--contact` | erro: `--joints sai em png, jpg, webp, gif ou vídeo`; num filme: `--joints vale para desenhos (num filme, confira o ator no arquivo dele)` |
| `--contact` | PNG e JPG de um desenho com animações, ou de um filme | erro: `--contact sai em png ou jpg`; num desenho sem animação, erro, e com variantes ele sugere o `--vary variant=all` (as variantes paradas lado a lado); junto com `--trajectory`: `use --contact ou --trajectory, não os dois`; com `--frames`: `use --contact ou --frames, não os dois` |
| `--compare` | PNG e JPG de um desenho com camadas `view=`, sem `-a` | erro: `--compare sai em png ou jpg`; junto com `--contact` ou `--trajectory`: `use --compare sozinho (sem --contact nem --trajectory)`; com `-a`: `--compare compara as vistas paradas, sem -a` |
| `--crop`, `--layers`, `--split`, `--profile` | PNG e JPG de um desenho (também com `--frames`, menos o `--profile`, que mede um quadro). O `--profile` vale também na folha e no Godot | erro: `--crop sai em png ou jpg`; num filme, com `--contact`, `--compare`, `--trajectory`, `--diff`, `--sizes` ou `--vary`, erro; `--crop` com `--trim`: `use --crop ou --trim, um dos dois` |
| `--grid` | PNG e JPG de um desenho (também com `--frames`) | erro: `--grid sai em png ou jpg`; com `--contact`, `--compare` ou `--trajectory`: `use --grid na imagem de um quadro (sem --contact, --compare nem --trajectory)`; com `--vary`, erro; num filme: `--grid vale para desenhos (num filme, confira o ator no arquivo dele)` |
| `--diff` | desenhos; a imagem da diferença sai em PNG ou JPG; com `--frames`, contra um `.weasel` ou um `.gif` | noutro formato, erro: `--diff grava a diferença em png ou jpg`; com `--contact`, `--compare`, `--trajectory` ou `--vary`, erro; com `--variant all` ou `--expr all`: `--diff compara uma imagem de cada vez: --variant nome e --expr nome`; um `.gif` sem `--frames`, `--frame` com `--frames` e uma imagem com `--frames`, erro; num filme, erro. Duas folhas: com `--variant`, `--expr`, `-a`, `--frame` ou `--frames`, erro; tamanhos diferentes com um JSON só, erro |
| `--at` | desenhos (com `-a`, `--frame`, `--variant` e `--expr`) | num filme, erro: `--at vale para desenhos; num filme, confira o ator no arquivo dele`; com `--variant all` ou `--expr all`, erro |
| `--contact=N` | filmes | num desenho, erro: `--contact=N (o intervalo) vale para filmes; num desenho, a folha tem todos os quadros` |
| `--sticker` | WebP de um desenho | erro: `--sticker vale para webp` |
| `--min-length` | vídeo de um desenho | erro: `--min-length vale para o vídeo (mp4, mov, webm, mkv)`; num filme: `--min-length vale para o vídeo de um desenho; no filme, use --from e --to` |
| `--small` | `.mp4`, `.mkv` e `.webm` | com `.mov`, erro; nos outros formatos, ignorada |
| `--crf` | `.mp4`, `.mkv` e `.webm` | ignorada (também no `.mov`) |
| `-q`, `--quality` | JPG e WebP | ignorada |
| `-t`, `--transparent` | PNG, GIF, WebP, SVG, sprite sheet, Godot, `.mov` e `.webm` | no JPG, ignorada; no `.mp4` e no `.mkv`, aviso |
| `--layout`, `--cols`, `--padding` | sprite sheet e Godot (`--cols` também na folha de conferência) | ignoradas |
| `--speed` | `-f build` | ignorada |
| `--dither` | GIF | ignorada |
| `--normal` | `-f godot` e sprite sheet (a cena já vem com ele) | ignorada |
| `--maps` | PNG, sprite sheet, `-f godot` e cena de um desenho com `layer … solid` | noutro formato, erro: `--maps sai com o png, a sprite sheet e o Godot`; sem uma camada `solid`, erro. Com `--layers`, `--split`, `--grid`, `--rig` ou um `tileset`, erro |
| `--maps-range` | junto com `--maps` | sozinha, erro |
| `--no-normal`, `--no-mirror`, `--rig`, `--no-rig` | a cena do Godot (`.tscn`) | ignoradas |
| `--shot`, `--from`, `--to`, `--time` | filmes | num desenho, erro: `--shot só vale para filmes` (com o nome da opção) |
| `--shots`, `-j`, `--no-audio`, `--subs`, `--burn-subs`, `--lang`, `--edl`, `--fcpxml`, `--ext` | filmes | ignoradas |
| `.wav`, `.edl`, `.fcpxml` | filmes | num desenho, erro: `wav é para filmes (arquivo com a linha film); para animação de jogo use gif ou sheet` |
| WebP, SVG, sprite sheet, `-f godot` e `-f build` | desenhos | num filme, erro: `webp sai de desenhos; para o filme use gif ou mp4`; `SVG não vale para filme (use mp4, mov, webm, gif ou png)`; `sprite sheet, Godot e pintura são para desenhos de jogo; um filme sai em vídeo (mp4, mov, webm), gif ou png` |
| `--variant` | desenhos (num filme, a variante vai no `actor`, com `variant=`) | num filme, erro: `--variant vale para desenhos; num filme, escolha a variante no actor (variant=)`; com o nome de uma variante que o filme não tem, `variante "neve" não existe` |
| `--watch` | um arquivo, ou o `build` | com `-e` ou `-`, erro |
| `--expr` | PNG, JPG e SVG de um desenho com `expr` | noutro formato, erro: `--expr vale para png, jpg e svg (uma imagem parada)`; num filme: `--expr vale para desenhos; num filme, use at ator.expr=` |
| `--art` | desenhos | num filme, erro: `--art vale para desenhos; num filme, ponha a linha art no filme, no plano ou no ator` |
| `--bg` | qualquer formato de um desenho (no `build`, o fundo da folha) | com `-t`, erro |
| `--no-sheet` | o `build` | ignorada |
| `--sizes` | PNG e JPG de um desenho | noutro formato, erro: `--sizes sai em png ou jpg (uma folha com os tamanhos)`; com `--vary`, `--frames`, `--contact`, `--trajectory`, `--compare`, `--grid` ou `--diff`, erro; o `-s` não muda nada (aviso) |
| `--review` | PNG e JPG de um desenho | noutro formato, erro: `--review sai em png ou jpg (uma folha de leitura)`; com `--sizes`, `--vary`, `--contact`, `--frames` e as outras folhas, erro: `use --review sem …` |
| `--vary` | PNG e JPG de um desenho | noutro formato, erro: `--vary sai em png ou jpg (uma folha com as opções)`; com `--frames`, `--contact`, `--trajectory` ou `--compare`, erro |
| `--simplify` | um `-o` terminado em `.weasel` | erro: `--simplify grava código: use -o arquivo.weasel` |
| `--move` | desenhos (não filmes nem `tileset`), com um `-o` terminado em `.weasel` | erro: `--move grava código: use -o arquivo.weasel`; com `--simplify` junto: `use --move ou --simplify, não os dois` |
| `--colors`, `--tol`, `--blur` | uma imagem como entrada (`.png`, `.jpg`, `.jpeg`, `.webp`) | num `.weasel`, erro: `--colors vale para o traçado de uma imagem (a entrada .png, .jpg ou .webp)` |

## Resumo

- Abra o terminal na pasta do Weasel e rode `node cli/weasel.js desenho.weasel`: sai `desenho.png`, na pasta do terminal.
- `-o` escolhe o nome, e a extensão escolhe o formato; `-f` escolhe pelo nome (`sheet`, `godot`, `build`).
- Com um erro no código, nada é salvo: leia a linha e a coluna da mensagem, ou use `--force`.
- `-a` escolhe a animação, `-s` a escala, `-t` o fundo transparente e `--trim` o recorte.
- Vídeo precisa do ffmpeg; num filme, `--shot`, `--from` e `--to` escolhem o pedaço.
- `--check` e `--info` conferem sem salvar, e `--watch` salva de novo a cada mudança.
- `--crop x,y,l,a` pinta só um pedaço, `--layers` só algumas camadas (com `--split`, cada uma num arquivo), e `--profile` diz qual camada demora.
- `--at x,y` diz quais formas pintam um ponto, com o arquivo e a linha de cada uma, `--grid` põe a régua do arquivo na imagem, e `--diff antes.weasel` mostra o que mudou e onde (com `--frames`, em cada quadro da animação).
- `--bg` troca o fundo, `--art` o estilo e `--expr` a expressão, sem mexer no arquivo; `--set` troca um `let`, e `--vary` faz uma folha de opções.
- `weasel build pasta` exporta um pacote de peças (`src/` → `assets/`), com as linhas `export`, o relatório e a folha.
- Uma imagem no lugar do `.weasel` (`node cli/weasel.js raposa.png`) vira um `.weasel` traçado.

[← Funções das contas](21-funcoes.md) · [Índice](README.md) · [Próximo: O editor →](23-editor.md)
