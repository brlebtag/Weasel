---
name: weasel
description: Escrever, conferir e exportar desenhos no Weasel, a linguagem de desenho por código deste repositório (arquivos .weasel). Use sempre que for criar ou mudar um .weasel, desenhar uma peça de jogo (botão, painel, slot, modal, divisória, ícone, personagem, cenário), fazer um pacote de assets coeso, em vetor ou em pixel art, ou conferir como um desenho saiu. Não é para mudar o código do próprio Weasel (js/, cli/): para isso, siga o CLAUDE.md.
---

# Desenhar no Weasel

O Weasel é uma linguagem de desenho. Cada linha de um `.weasel` é uma forma, uma camada, uma cor com nome… A linha de comando transforma o arquivo em PNG, SVG, GIF, sprite sheet ou cena do Godot. O trabalho é sempre o mesmo: escrever o código, renderizar, **olhar a imagem** e corrigir.

## O ciclo: escrever, renderizar, olhar

Uma vez por máquina, na raiz do repositório: `npm install`. Depois, sempre da raiz:

```bash
node cli/weasel.js peca.weasel --check                 # só os erros e os avisos
node cli/weasel.js peca.weasel -t -o peca.png          # PNG com fundo transparente
node cli/weasel.js peca.weasel -t -s 4 -o zoom.png     # 4 vezes maior, para ver os detalhes
node cli/weasel.js peca.weasel -t --guides -o com_texto.png   # com as camadas guide
node cli/weasel.js peca.weasel -t --variant all -o peca.png   # peca.png, peca_hover.png…
node cli/weasel.js peca.weasel --info                  # camadas, componentes, variantes
```

- Depois de renderizar, **leia o PNG** com a ferramenta Read: ela mostra a imagem. Nunca diga que uma peça está pronta sem ter olhado.
- Olhe a peça no tamanho do jogo e ampliada (`-s 4`). Para ver um ícone de 48 px em 32 px, `-s 0.6667` (a escala é o tamanho que você quer dividido pelo do `canvas`). Uma peça que só fica bonita ampliada não serve.
- **A ferramenta Read mostra o transparente como branco**, e uma peça clara some. Para olhar, ponha um fundo só na hora, com uma segunda linha `canvas` (vale a de baixo) e o mesmo tamanho:
  ```bash
  node cli/weasel.js -e 'include "caminho/da/peca.weasel";canvas 48 48 bg=#5a6070' -s 4 -o olhar.png
  ```
  No `-e`, o caminho do `include` é a partir da pasta onde o terminal está (a raiz do repositório).
- Os erros vêm como num compilador (`arquivo:linha:coluna: erro: …`). O capítulo 25 do guia explica cada mensagem.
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
| fileiras, grades | `repeat i 0..7` … `end`, com `{i*12}` nas contas |
| um sorteio que sai sempre igual | `rand(i)` (de 0 a 1) ou `rand(i,a,b)`; para outra versão, some um `let seed` dentro: `rand(i+seed*100)` |
| outra cor ou outro estado da mesma peça | `variant hover ouro=#f0d48a`; `hide=` e `show=` trocam peças |
| texto provisório, que não sai no asset | uma camada `layer textos guide` (aparece no editor e com `--guides`) |
| recortar por dentro ou furar | `clip=forma` (na camada) e `cut=forma` (na forma ou na camada) |
| brilho e sombra | `layer … glow=ouro,10` (cor, raio, força) e `layer … shadow=#000000a0,3,4,6` (cor, dx, dy, desfoque) |
| textura de linhas ou pontos | `pattern trama hatch c=ouro gap=5 angle=45` (ou `dots`, `cross`) e `c=trama` |
| pedra, parede velha, papel, sujeira, grão | `pattern pedra noise c=… bg=… scale=24 amount=0.6`, `pattern sujeira stain c=#030406a0 scale=40 amount=0.3`, `pattern grao speck c=#d8d2c4 scale=1.5 amount=0.1`; várias juntas: formas iguais umas em cima das outras (a de baixo com a cor, as de cima com a textura, sem `bg=`), ou uma camada com `clip=` |
| degradê | `gradient luz linear 0,0 0,1 box : ouro #7a5a20` e `c=luz` |
| pixel art | `art pixel size=4` (com `palette=pico8\|nes\|gameboy\|mono`, `dither=bayer` ou `full`, `outline`) |
| cel shading | `art toon steps=3 shadow=0.3` |
| outros estilos | `art engraving`, `woodcut`, `halftone`, `comic`, `sketch`… (capítulo 13) |
| o mesmo tema em vários arquivos | `include "tema.weasel"` (o caminho é a partir do arquivo que inclui) |

Para conferir uma opção, a referência tem todo comando, com todas as opções, faixas e padrões: `docs/guia/20-referencia.md`. Procure o título com Grep (por exemplo, `` ### `pattern` ``).

## Um pacote de assets

Um pacote é um conjunto de peças que precisam parecer do mesmo jogo: botões, painéis, slots, modais, divisórias, ícones. A coesão vem de **um tema só** e de **regras escritas antes**.

```
<pacote>/
  estilo.md                     as regras do estilo e a lista das peças
  src/tema.weasel               palette, gradient, pattern e os def de todo o pacote (nenhum desenho)
  src/<grupo>/<peca>.weasel     uma peça por arquivo, com include do tema
  pixel/<grupo>/<peca>.weasel   (se pedir pixel art) include da peça e a linha art pixel
  assets/<grupo>/<peca>.png     o que sai
```

1. **`estilo.md`.** Transforme o pedido e as imagens de referência em regras: a paleta (cada cor com um nome e para que serve), a linha (as grossuras, cantos vivos ou redondos, pontas), a luz (de onde vem; com brilho ou sem), as formas (angulosas, arredondadas, que ornamentos valem), o que **não** fazer, e a lista das peças, com o tamanho de cada uma. Das referências, descreva em palavras o que pegar de cada uma; não copie nenhuma. **Se o pacote vai ter pixel art,** escolha o `size=` aqui e desenhe na grade desde a primeira peça (veja as armadilhas): depois, sem mexer nas peças, não dá para consertar.
2. **`tema.weasel`.** Só `palette`, `gradient`, `pattern`, `let` e `def`: nenhuma `layer` nem forma solta (elas apareceriam em todas as peças) e nenhum `canvas` (cada peça tem o seu tamanho). As peças que se repetem viram `def` com parâmetros (`def moldura l=96 a=48 cor=ouro`). Um parâmetro de grossura aceita um nome da `palette`: `def moldura w=linha` e `use moldura 0,0 w=grosso` (vale também nas contas, `{w*2}`).
3. **Três amostras** de tipos diferentes (um botão, um painel, um ícone). Renderize, monte uma folha (abaixo) e confira pelos critérios. Se o problema é de todas, mude o tema, não as peças.
4. **O resto do pacote**, uma peça por arquivo. A cada grupo, uma folha nova.
5. **Exportar** tudo e olhar a folha final.

Cada peça começa assim:

```weasel
canvas 160 56 bg=none
include "../tema.weasel"

layer base
rect corpo 4,4 152,48 r=6 c=fundo ink=line
layer textos guide
text t 80,36 "CAÇAR" size=18 align=center c=ink
variant hover ouro=#f0d48a
```

**Exportar o pacote.** Ainda não há um comando para isso; um laço resolve (rode da raiz do repositório):

```bash
P=caminho/do/pacote
find "$P/src" -name '*.weasel' ! -name 'tema.weasel' | while read -r f; do
  out="$P/assets/${f#"$P"/src/}"; out="${out%.weasel}.png"; mkdir -p "$(dirname "$out")"
  v=; grep -q '^variant ' "$f" && v="--variant all"
  node cli/weasel.js "$f" -t $v -o "$out" --quiet || echo "FALHOU: $f"
done
```

O `--variant all` dá erro num arquivo sem `variant`; por isso o `grep`.

**A versão em pixel art.** Sem mexer nas peças: um arquivo em `pixel/` que inclui a peça e acrescenta o estilo, o mesmo em todas.

```weasel
include "../../src/botoes/botao.weasel"
art pixel size=2 dither=bayer
```

Para exportar, o mesmo laço sobre `pixel/`. O `variant` está na peça de `src/`, e não no arquivo de 3 linhas: o `grep` olha a peça (senão o `hover` some sem aviso).

```bash
find "$P/pixel" -name '*.weasel' | while read -r f; do
  rel="${f#"$P"/pixel/}"; out="$P/assets/pixel/${rel%.weasel}.png"; mkdir -p "$(dirname "$out")"
  v=; grep -q '^variant ' "$P/src/$rel" && v="--variant all"
  node cli/weasel.js "$f" -t $v -o "$out" --quiet || echo "FALHOU: $f"
done
```

**A folha para conferir.** Um `.weasel` com uma `ref` por PNG, exportado com `--refs`. A `ref` só sai com `--refs` e tem `opacity=0.5` de padrão: use `opacity=1`. Ela é pintada embaixo das camadas: para pôr peças de vidro sobre um fundo listrado (e ver a transparência), use `front` nas `ref`. O caminho é a partir do `.weasel` da folha; no Windows, escreva `C:/…`, não `/c/…`. A `ref` com `scale=` amplia borrando: para ver detalhe, exporte a peça com `-s 4`.

```weasel
canvas 720 400 bg=#3a3f4b
ref r1 "botoes/botao.png" 20,20 opacity=1
ref r2 "botoes/botao_hover.png" 200,20 opacity=1
text n1 100,90 "botao" size=12 align=center c=#ffffff
```

```bash
node cli/weasel.js caminho/do/pacote/assets/folha.weasel --refs -o caminho/do/pacote/assets/folha.png
```

## Os critérios de qualidade

Confira cada peça, e o pacote inteiro numa folha:

- **Toda cor e toda grossura vêm da `palette`.** Uma cor `#hex` solta numa forma é um erro de coesão. Vale também no `pattern` e nos efeitos de camada (`glow=ouro,10`): eles aceitam um nome da `palette` que guarda um `#hex`.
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

Quando o pedido é "me dá opções", "brainstorm" ou o estilo ainda não está decidido: sem `estilo.md` e sem tema. Faça várias versões soltas de uma peça (ou de poucas), lado a lado num `canvas` ou em arquivos separados, bem diferentes entre si (forma, linha, paleta). Mostre a folha e pergunte qual seguir. Só depois da escolha vêm o `estilo.md` e o tema.

## Armadilhas

- **`bg=none` não deixa o PNG transparente.** Ele sai com fundo branco. Use `-t`.
- **Na pixel art, cada bloco fica com a cor que mais aparece nele, menos a cor `ink`, que ganha o bloco cobrindo só 1/4 dele.** Daí três coisas:
  - o detalhe fino de **outra cor** some (linha fina, brilho, degradê suave, o ruído de 1 px);
  - a **tinta engorda** e engole os vãos menores que um bloco; um vão torto some mesmo maior;
  - para sair limpo, **desenhe na grade**, que começa em `0,0`. Com `size=2`: um contorno de 2 px centrado numa coordenada ímpar cobre um bloco inteiro; um de 1 px fica centrado em `x,5`; os vãos têm pelo menos um bloco, com bordas retas.
- **Na pixel art, uma cor com transparência continua transparente** (um vidro `#…b0`), mas o que tem menos da metade da opacidade conta como vazio: o `glow=` e um brilho fraco somem. Um degradê escuro e suave (uma vinheta) ou uma textura fraca vira degraus duros com o `dither=bayer`, que só pontilha onde a cor muda de um bloco para o outro: use `dither=full`. A ponta de um `taper=` solta pontinhos. Avise o usuário quando o pacote depende disso.
- **O `blur=` numa camada com `clip=` ou `cut=`** fica dentro do recorte: manchas borradas recortadas pelo painel não saem dele.
- **O contorno (`ink=`) tem sempre os cantos de fora redondos**, mesmo com `!`. Para cantos vivos, desenhe o contorno como forma cheia: a forma de fora com `cut=` da de dentro.
- **Para um `variant` ligar um efeito** (o brilho do `hover`), ponha a cor do efeito na `palette` (`glow=halo,5`), transparente no normal (`halo=#00000000`) e visível na variante.
- **O `small` do `art pixel`** vale só para a sprite sheet e o Godot. O PNG sai do tamanho do `canvas`, com cada bloco feito de vários pixels.
- **O SVG sai sem o `art`.**
- **O texto usa as fontes instaladas**, e muda de máquina para máquina. Nos assets finais, sem texto.
- **`pattern`** só preenche formas fechadas (`shape`, `rect`, `ellipse`), e o `c=` e o `bg=` dele só aceitam `#hex` (ou um nome da `palette` que guarda um `#hex`).
- **`rot=`** só existe na `ellipse`, no `rect` e no `text`. Para girar um `shape`, escreva outros pontos ou ponha a forma num `def` e use `use … rot=`.
- **`taper=`** precisa dos dois números: `taper=0,0.5`.
- **Dentro de um `def`** valem as formas, o `use`, o `repeat`, o `group`, o `mirror=` e o `include`: uma `layer`, um `let` ou uma `palette` lá dentro dão erro.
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
| `art pixel`, `art toon` e os 26 estilos | `docs/guia/13-estilos.md` |
| personagem de jogo, Godot, três vistas | `docs/guia/15-jogo-personagem.md`, `16-jogo-avancado.md` e `17-jogo-tres-vistas.md` |
| a linha de comando | `docs/guia/22-linha-de-comando.md` |
| uma mensagem de erro | `docs/guia/25-problemas.md` |
| arquivos completos | `exemplos/*.weasel` |
| um pacote de interface inteiro, em vetor e em pixel art | `docs/planos/pacote-de-assets/vitoriano/` (o `estilo.md`, o tema com cantos mordidos e ornamentos, as peças, o `exportar.sh` e as folhas), e o `diario.md` ao lado, com o que deu trabalho. A textura do pacote foi feita à mão, antes do `pattern stain`/`speck`; o mesmo painel com as texturas está em `docs/planos/pacote-de-assets/etapa2/painel_textura.weasel`: faça assim |
