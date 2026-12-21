# 4. Camadas

[← Cores e contorno](03-cores.md) · [Índice](README.md) · [Próximo: Contas e repetição →](05-contas.md)

Uma camada junta formas com um nome. Com ela, você aplica uma coisa a todas as formas do grupo de uma vez: uma transparência, um jeito de misturar as cores, um recorte. Neste capítulo você aprende a abrir camadas, a ordem em que o Weasel pinta, a deixar uma camada transparente, a recortar uma camada pelo formato de outra forma e a abrir buracos. Você só precisa dos capítulos 1 a 3.

## O que é uma camada: `layer`

```
layer nome
layer nome opções…
```

`layer nome` abre uma camada. As formas escritas abaixo dela entram nela, até a próxima linha `layer`:

<!-- gerar: img/04_camadas.png -->
```weasel
canvas 400 220 bg=#bfe3f5
palette ink=#2b2a33 line=5

# antes do primeiro layer: cai na camada automática "base"
rect chao 0,170 400,50 c=#7cc56a

layer ceu
ellipse sol 330,60 32 c=#ffd34d
ellipse nuvem 90,60 40,18 c=#ffffff

layer personagem
ellipse corpo 170,128 46 c=#ff6b4a ink=line
ellipse olho 186,116 7 c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PY9NjoMwFIP3OYVVtizyw99U4jCPx6ONGhIEodIcZ84yFxtBNXjrz7bMFN-0odIa1moMj74YJnFTrRYKkrPAx1df2MGScwg-Sl8rVYBilg1jwrL6WfyaEOhb1juYPCKBaaaRQHtO8-9P9ky4DbTJTa3CGfykBF2aVh_TZa3BfdEy1w0pdTaBZVcSgl82wZYCnNNlo-HsgU7T6Krx8uP-lhlfJ1Dp0nQf5tB_3SLrliI9ZL5SnNYlwbS6NLZD1XxCzVDRefo4e7EpPBNM15TGNGjBvY-vPw&nome=guia-04-camadas-1)

![Céu azul com sol e nuvem, chão verde e uma bola vermelha de um olho só em cima do chão](img/04_camadas.png)

Linha por linha:

- O chão vem **antes** do primeiro `layer`. Formas assim caem numa camada automática chamada `base`.
- `layer ceu` abre a camada `ceu`. O sol e a nuvem entram nela.
- `layer personagem` fecha a `ceu` e abre outra. O corpo e o olho entram na `personagem`.
- O desenho fica igual ao de um arquivo sem nenhuma linha `layer`. A camada não muda quem fica na frente: isso é a [ordem de pintura](#a-ordem-de-pintura), logo abaixo.

O nome da camada segue a regra dos nomes das formas: letras sem acento, números, `_` e `-`, começando com uma letra ou `_`.

Para ver em que camada cada forma caiu, salve o exemplo como `teste.weasel` e peça um resumo com `--info`:

```bash
node cli/weasel.js teste.weasel --info
```

```
canvas   400 × 220, fundo #bfe3f5
camadas  3
  base             1 item(ns)
  ceu              2 item(ns)
  personagem       2 item(ns)
formas   5
animações nenhuma
```

As camadas aparecem na ordem em que são pintadas, com o número de formas de cada uma. A `base` está lá, com o chão, mesmo sem nenhuma linha `layer base`.

No editor, o painel **Camadas** mostra esta mesma lista, em árvore, e deixa criar, renomear, esconder e arrastar camadas ([capítulo 23](23-editor.md#painel-camadas)).

**Experimente:** troque a linha `layer ceu` por `layer fundo`. Nada muda na imagem, e o `--info` passa a mostrar a camada `fundo` com o sol e a nuvem.

**Cuidado:**
- Uma camada não pode ser aberta de novo mais adiante. Se você acrescentar estas linhas no fim do arquivo, depois de uma linha em branco, para pôr mais uma nuvem no céu:

  ```
  layer ceu
  ellipse nuvem2 250,40 30,14 c=#ffffff
  ```

  o Weasel mostra um erro na linha do segundo `layer ceu`:

  ```
  teste.weasel:15:7: erro: camada "ceu" já existe
    15 | layer ceu
       |       ^^^
  1 erro(s).
  ```

  Para pôr mais uma forma numa camada, escreva a linha junto com as outras dela, antes da próxima linha `layer`.
- Uma palavra solta que não é opção da camada dá aviso, com a lista das que existem: `layer ceu escondida` avisa `opção desconhecida "escondida"`.

## A ordem de pintura

O Weasel lê o arquivo inteiro primeiro e só depois pinta, nesta ordem:

1. as camadas, na ordem em que aparecem no arquivo (a `base` primeiro);
2. dentro de cada camada, as formas na ordem das linhas.

Como uma camada não pode ser aberta de novo, dá o mesmo que ler o arquivo de cima para baixo: **o que vem depois fica por cima**.

<!-- gerar: img/04_ordem_pintura.png -->
```weasel
canvas 460 240 bg=#f4efe6
palette ink=#2b2a33 line=6

ellipse um 90,96 62 c=#ff6b4a ink=line
text n1 58,92 "1" size=28 align=center bold
ellipse dois 160,96 62 c=#4a9eff ink=line
text n2 192,92 "2" size=28 align=center bold
ellipse tres 125,156 62 c=#7bd36b ink=line
text n3 125,196 "3" size=28 align=center bold

layer mesa
rect cartao 270,40 150,150 r=12 c=#ffffff ink=line
text n4 345,125 "4" size=28 align=center bold
ellipse selo 410,50 34 c=#ffd34d ink=line
text n5 410,60 "5" size=28 align=center bold
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdBNbsMgEAXgPad4srcs-E-84DBgDxEqwZEhVdvTV0naqvIiyqzffE8zc6jvocE4AWUE4smPyVAixy6hUO-EXN_8qKIKWqPkSt4xRqXkSyNcz5gEnxycwuzHlFw04b5xS7JOHx1Vwh75pDDIAS1_kVdHhJJP1c9UO22Ia1n-yGXNDdL9U02YKKW9qiAndWfVK2zfqEEqy6X9dQ9x0S7uXf1ITQ6DfgazEj5pw5laYBvNHXPYelihDoIbAWkFl1Zg8_LnNbfZlxloY7lUFoN55YpGZYWRglsBbR7uos2yd-095AQG-4T9Bg&nome=guia-04-camadas-2)

![Três círculos numerados de 1 a 3, cada um por cima do anterior, e um cartão branco (4) com um selo amarelo (5) por cima do canto](img/04_ordem_pintura.png)

Os números mostram a ordem em que cada forma foi pintada:

- O verde (3) cobre o vermelho e o azul, porque veio depois deles.
- O cartão (4) e o selo (5) estão na camada `mesa`, que vem depois da `base`. Por isso ficam por cima de tudo o que veio antes.
- O selo vem depois do cartão, na mesma camada, e cobre o canto dele.

Só as linhas que desenham entram nessa ordem: `ellipse`, `rect`, `shape`, `stroke`, `line` e `text`. As outras (`canvas`, `palette`, `gradient`, `pattern`) não pintam nada, e o lugar delas não muda quem fica na frente.

No editor, **Ctrl+]** e **Ctrl+[** levam a forma escolhida para cima ou para baixo: o editor muda a linha de lugar por você ([capítulo 23](23-editor.md#organizar)).

**Experimente:** leve a linha `ellipse selo 410,50 34 …` (e o texto `n5` logo abaixo dela) para logo depois do `text n3`, antes do `layer mesa`. O selo passa para a camada `base`, é pintado antes do cartão, e o cartão cobre quase todo ele: só a parte que passa da borda do cartão continua aparecendo.

Algumas coisas mudam essa ordem, e aparecem mais adiante:
- o `inkon=`, que pinta o contorno de uma forma junto com outra camada ([mais abaixo](#o-contorno-por-cima-inkon));
- numa animação, o `above=` e o `below=`, que trocam quem fica na frente ([capítulo 9](09-animacao.md#trocar-quem-fica-na-frente-above-e-below));
- num filme, a distância de cada camada (`depth=`) ([capítulo 14](14-profundidade.md#paralaxe-depth-e-screen)).

## Transparência da camada: `opacity=`

```
layer nome opacity=número
```

`opacity=` deixa a camada inteira transparente com uma linha só. O número vai de 0 (invisível) a 1 (normal, o padrão).

<!-- gerar: img/04_opacity.png -->
```weasel
canvas 420 220 bg=#f4efe6
palette ink=#2b2a33
pattern tabuas hatch angle=0 gap=22 w=4 c=#c9a27e bg=#e9d6bf

rect parede 0,0 420,180 c=tabuas

layer normal
shape fantasma1 c=#ffffff : 70,40 110,80 110,150! 90,140! 70,150! 50,140! 30,150! 30,80
ellipse olho1 58,80 6,9 c=ink
ellipse olho2 82,80 6,9 c=ink

layer meio opacity=0.6
shape fantasma2 c=#ffffff : 210,40 250,80 250,150! 230,140! 210,150! 190,140! 170,150! 170,80
ellipse olho3 198,80 6,9 c=ink
ellipse olho4 222,80 6,9 c=ink

layer quase opacity=0.25
shape fantasma3 c=#ffffff : 350,40 390,80 390,150! 370,140! 350,150! 330,140! 310,150! 310,80
ellipse olho5 338,80 6,9 c=ink
ellipse olho6 362,80 6,9 c=ink

layer rotulos
text t1 70,206 "sem opacity" size=15 align=center
text t2 210,206 "opacity=0.6" size=15 align=center
text t3 350,206 "opacity=0.25" size=15 align=center
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fZHRbsIwDEXf8xUevFZT4jSlnZSPMcGFipB2bdjGvn5KaKfBEHlxLPs65zqOwgdNUKIERAnbvV23JbdciYE8x8jQhaNd4xZJazFQjDwGiLQ90wQHiu4AFPaerYQ9DRYRPm0Jzq5dQ7jhPJCbXbVthRjZRRho5B2DLGR6tFC1BGev84TwdOERQj-eyIvpQANDSyHSdCKVhrb5wBtsZFFKUEoW9TUoI1-gkYUq5Uuq5tzMuZ5zndoFe98NE0PvD70CU6cRVdGAs1043lQRarytzoQn7nroB3JdvFj5Wt2x4g0rqgyLJsOmkGFQz3S44KuFXy0G0uWOWINqniCXgPiY-f1MqecXGs0dtb6h1iZT6yZTp3Bd4WbZ6eJDLz704kOrf9QGtH5CXYGuHlOPfTz7fhKRvyJElb4WZQWriU-LlxVM3TdbZYB8tw_WcYg8zgrM682SP__1VKKztzsJmseaHw&nome=guia-04-camadas-3)

![Três fantasmas brancos na frente de uma parede de tábuas: o primeiro é sólido, o segundo deixa ver um pouco das tábuas e o terceiro quase sumiu](img/04_opacity.png)

- Os três fantasmas são o mesmo desenho, cada um na sua camada. Só muda o `opacity=` da linha `layer`.
- Com `opacity=0.6`, o fantasma fica 60% visível: as tábuas aparecem através dele.
- Com `opacity=0.25`, sobra só um quarto: o fantasma quase sumiu.
- A camada fica transparente **de uma vez**, como uma folha só. Os olhos deixam ver as tábuas, mas não o branco do fantasma por baixo deles.
- A transparência da camada se multiplica pela de cada forma: uma forma com `opacity=0.5` numa camada com `opacity=0.5` fica com 0,25 (0,5 × 0,5).

**Experimente:** mude `opacity=0.25` para `opacity=0`. O terceiro fantasma desaparece de vez.

**Cuidado:** um `opacity=` fora de 0 a 1 dá o aviso `opacity= deve ficar entre 0 e 1`, e o Weasel usa o limite.

## Misturar com o que está embaixo: `blend=`

```
layer nome blend=modo
```

Normalmente, uma camada **cobre** o que está embaixo dela. Com `blend=`, a cor da camada faz uma conta com a cor de baixo. É assim que se pinta uma sombra que só escurece, um brilho que só clareia, ou se dá cor a um desenho cinza.

Os oito quadrados laranja abaixo são iguais. Cada um está numa camada com um `blend=` diferente, e todos passam por cima de três faixas: branca, azul e escura.

<!-- gerar: img/04_blend.png -->
```weasel
canvas 640 250 bg=#ffffff
palette ink=#2b2a33 laranja=#ff8a3d

# o fundo: três faixas (branca, azul e escura)
rect azul 0,80 640,60 c=#4a9eff
rect escura 0,140 640,60 c=#1f2340

layer m1
rect q1 12,30 56,160 r=6 c=laranja
layer m2 blend=multiply
rect q2 92,30 56,160 r=6 c=laranja
layer m3 blend=screen
rect q3 172,30 56,160 r=6 c=laranja
layer m4 blend=overlay
rect q4 252,30 56,160 r=6 c=laranja
layer m5 blend=darken
rect q5 332,30 56,160 r=6 c=laranja
layer m6 blend=lighten
rect q6 412,30 56,160 r=6 c=laranja
layer m7 blend=difference
rect q7 492,30 56,160 r=6 c=laranja
layer m8 blend=color
rect q8 572,30 56,160 r=6 c=laranja

layer rotulos
text t1 40,226 "normal" size=13 align=center
text t2 120,226 "multiply" size=13 align=center
text t3 200,226 "screen" size=13 align=center
text t4 280,226 "overlay" size=13 align=center
text t5 360,226 "darken" size=13 align=center
text t6 440,226 "lighten" size=13 align=center
text t7 520,226 "difference" size=13 align=center
text t8 600,226 "color" size=13 align=center
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hZFNTuQwEIX3OcUTvWGkLPwXdxgph6l2V3oyuB3GcRBwJK7BxRCkAixGiZf29-m56gVKjzTBOwXTKJwu3aH_PNUDRS6FMaT77mBOhqxFpEzpL30wLdlzVR0wop_TefyNkt9eJ_Q0PNGE21OmFKgGvcwRDJ7CnOlXlTmU5U7VrfqIrb1C6A6O7rjvl_cFhqq1-4no3linqirSM2dc9QL_09CmtgqNr7VXyJ1H6OSjK2twipzO3XWOZXiIz6Ia3O2qVtQpZOYkooU-7ppOzPGRc6Q108E0u2oj6pny_VdoA2t3TS9mHC5_ypfq4faXdFxDh77nzCmw2Ee4_T21YocxjlnEFs3GmsTMY5njOFWFnwqKhlO1MR43acxXijeYhhfutAXF4ZK6wKlwFthAG6HXZjd5C6OEX-rcpB1MK7RUuIk3sF7wpbZN2sOtg0pVm_gRzTrpdz2bRgu_zvpZyf_hdw&nome=guia-04-camadas-4)

![Oito quadrados laranja sobre faixas branca, azul e escura, cada um misturado de um jeito: sólido, escurecido, clareado, contrastado, o mais escuro, o mais claro, invertido e colorindo a faixa de baixo](img/04_blend.png)

Olhe cada quadrado de cima para baixo, passando pelas três faixas:

| Modo | O que faz | Bom para |
|---|---|---|
| `normal` | cobre (o padrão) | quase tudo |
| `multiply` | **só escurece**: no branco, fica a cor da camada; no escuro, fica escuro | sombras |
| `screen` | **só clareia**: no branco, continua branco; no escuro, aparece a cor da camada | brilhos e luz |
| `overlay` | escurece o que é escuro e clareia o que é claro | texturas, luz e sombra juntas |
| `darken` | fica a mais escura das duas cores | sombras com cor |
| `lighten` | fica a mais clara das duas cores | brilhos com cor |
| `difference` | tira uma cor da outra: no branco, vira a cor "ao contrário" | conferir se duas coisas estão alinhadas |
| `color` | pega o tom da camada e a claridade de baixo | colorir um desenho feito em cinza |

Existem mais oito: `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `exclusion`, `hue`, `saturation` e `luminosity`. Os nomes são os mesmos dos programas de desenho. O jeito mais fácil de conhecer cada um é trocar o nome num destes quadrados e olhar.

**Experimente:** troque `blend=color` por `blend=luminosity`. É o contrário do `color`: o quadrado fica com o tom da faixa de baixo e a claridade do laranja.

**Cuidado:**
- Assim como o `opacity=`, o `blend=` vale para a camada inteira de uma vez. Duas formas da mesma camada `blend=multiply` que se cruzam não escurecem uma à outra: só o que está embaixo da camada escurece.
- O nome vai em minúsculas. Um nome que não existe, ou com maiúscula, é erro: `blend=Multiply` dá `blend desconhecido "Multiply"`.

## Recortar por dentro: `clip=`

```
layer nome clip=forma
layer nome clip=camada
```

Com `clip=`, a camada só aparece **dentro** da forma indicada. É o jeito de pintar sombra, brilho, manchas e listras sem desenhar cada uma no formato exato do corpo: você desenha grande, e o recorte apara.

<!-- gerar: img/04_clip.png -->
```weasel
canvas 440 220 bg=#f4efe6
palette ink=#2b2a33 line=8 bola=#ff6b4a sombra=#c8402c brilho=#ffc2ad

layer bolas
ellipse semClip 110,110 80 c=bola ink=line
ellipse comClip 330,110 80 c=bola ink=line

layer vazando
ellipse s1 150,150 90 c=sombra opacity=0.8
ellipse b1 80,80 26,16 rot=-30 c=brilho

layer aparado clip=comClip
ellipse s2 370,150 90 c=sombra opacity=0.8
ellipse b2 300,80 26,16 rot=-30 c=brilho
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jc89bsMwDIbh3af4AK9uQf3EVQdNPQkly61QxRIkI0By-sBOmkwtOvMlHtLzcuIGrQlSEtyn7Wcd5jB2hVNY14C4fNteOslKIcUlWAOXE9t-nkenGS0fXWXbe6NJerga01fepl7y1HWJz6HuG60LKcXSAlo4fqRYIAQNQhAMwdst2bENeaQ-31Klfk3vxIkvvEz5iQiIAw3iQHjflm53Ihf2cT1bejWP1AkYGgxBjoMYUfNqX9QO7c_8CFy48pThUyz2ftiTk1Bv_-QkFP3hXQE&nome=guia-04-camadas-5)

![À esquerda, a sombra vaza para fora da bola; à direita, com clip, a sombra fica só dentro dela](img/04_clip.png)

- A sombra é uma elipse grande, deslocada para baixo e para a direita, com `opacity=0.8`. O brilho é uma elipse pequena, girada 30 graus para trás.
- À esquerda, na camada `vazando`, os dois passam da borda da bola.
- À direita, a camada `aparado` tem `clip=comClip`. A sombra e o brilho ficam exatamente dentro da bola `comClip`.
- A forma que recorta pode estar antes ou depois da camada no arquivo. Mas, para a camada recortada ficar **por cima** da bola, ela precisa vir depois.

**Experimente:** apague o `clip=comClip` da linha `layer aparado`. A bola da direita fica igual à da esquerda, com a sombra vazando.

### Recortar com uma camada inteira

Às vezes, quem recorta não é uma forma só: um corpo de vários gomos, uma cabeça com orelhas. Para isso, o `clip=` também aceita o nome de uma **camada**. Aí todas as formas fechadas dela recortam juntas.

<!-- gerar: img/04_clip_camada.png -->
```weasel
canvas 460 210 bg=#f4efe6
palette ink=#2b2a33 verde=#8ad46a sombra=#4f9a45

# lagarta da esquerda: os gomos têm nomes diferentes
layer corpoE
ellipse g1 50,110 32 c=verde
ellipse g2 98,102 34 c=verde
ellipse g3 148,106 32 c=verde
ellipse g4 194,96 36 c=verde

layer sombraE clip=corpoE
ellipse s1 120,160 130,46 c=sombra

# lagarta da direita: todos os gomos se chamam gomo
layer corpoD
ellipse gomo 270,110 32 c=verde
ellipse gomo 318,102 34 c=verde
ellipse gomo 368,106 32 c=verde
ellipse gomo 414,96 36 c=verde

layer sombraD clip=gomo
ellipse s2 340,160 130,46 c=sombra

layer rosto
ellipse olhoE 206,86 6 c=ink
ellipse olhoD 426,86 6 c=ink
text t1 122,196 "clip=corpoE" size=16 align=center
text t2 342,196 "clip=gomo" size=16 align=center
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fZJNbsIwEIX3OcVTs83CdoxLkLKDgwzJECySOLVd1PZIvUYvVhkQf4UurW-e5n22Gxr3FKCNgJIC667ON5o3bLKJeo6RYcddnau1orLEnn3LdT6nVhtCcMPaU53rTUV6lmU5eurIR0JL4PD2zr6lBVxA5wYXEH--B4xu4IDWbtjzGDlkPX2yR-P85FYZ972dAqOTmIlCSoFSoakPey9QoZoXUiiU-i8sIXWi5mFUQ1a6qAxKc4anCkedFZreTvVdnyAhlSikEZClKHQKH-fvtFvr2UZaILrWhYt7YDRbGmg4nK-ll5dybnBQr8-9Ey_lc_UDN8_lE9fyX_3lUf9Q8iyftj2RP2a9C_Ey7_qtW0EJU8wN0rAddzdwCa1uYOSPiJjuWBWyMni5eoMXBPvFtTSg3nZj3aRv40-R1Ow6kno_DvwC&nome=guia-04-camadas-6)

![Duas lagartas verdes de quatro gomos, cada uma com uma sombra escura na parte de baixo que segue todos os gomos sem vazar](img/04_clip_camada.png)

- A sombra de cada lagarta é **uma elipse só**, larga, embaixo. O recorte apara essa elipse no formato dos quatro gomos de uma vez.
- À esquerda, `clip=corpoE` usa a **camada** `corpoE`: valem todas as formas fechadas dela.
- À direita, os quatro gomos têm o **mesmo nome**, `gomo`, e `clip=gomo` usa os quatro. O resultado é o mesmo. A diferença é que os gomos poderiam dividir a camada com outras formas: só os que se chamam `gomo` contam.
- Quando um nome é de uma forma e também de uma camada, vale a forma.

**Experimente:** à esquerda, troque `clip=corpoE` por `clip=g4`. A sombra só aparece no último gomo, a cabeça.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `clip=` | a camada só aparece dentro da forma que recorta | **um** nome: de forma fechada (`ellipse`, `rect`, `shape`) ou de camada | sem recorte |

**Cuidado:**
- O `clip=` aceita um nome só. Para recortar com várias formas, ponha todas numa camada ou dê o mesmo nome a elas. `clip=a,b` é erro: `clip: "a,b" não é forma nem camada`.
- Um `stroke` ou uma `line` não servem para recortar: eles não têm lado de dentro. O Weasel avisa que é um traço aberto, e a camada some.
- O recorte segue a linha da borda, que fica no meio do contorno. A camada recortada só cobre a metade de **dentro** do contorno. Para cobrir o contorno inteiro, recorte com uma forma escondida (`hidden`) um pouco maior: o tamanho da forma mais metade do contorno.

### O contorno por cima: `inkon=`

```
forma … ink=grossura inkon=camada
```

Repare na bola da direita do [primeiro exemplo de `clip=`](#recortar-por-dentro-clip): a sombra cobriu a metade de dentro do contorno, que ficou mais fino embaixo. É que o contorno é pintado junto com a forma, e a camada recortada vem depois, por cima dele.

`inkon=camada` resolve isso. O **preenchimento** fica onde está, e o **contorno** é pintado junto com outra camada, que você põe por último.

<!-- gerar: img/04_inkon.png -->
```weasel
canvas 440 220 bg=#f4efe6
palette ink=#2b2a33 line=10 bola=#ff6b4a reflexo=#ffe2c2

layer bolas
ellipse semInkon 110,110 80 c=bola ink=line
ellipse comInkon 330,110 80 c=bola ink=line inkon=contorno

layer reflexo1 clip=semInkon
ellipse r1 160,160 70 c=reflexo

layer reflexo2 clip=comInkon
ellipse r2 380,160 70 c=reflexo

layer contorno
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dY5BCsMgEEX3OcVAtlk4KrYbD9BjqIxFYjVoKO3ti2lMoZDdDLz3_3cmPU0FKRlwzsDe9egleVLDYiKtK0FIsx655UYIiCGRRgY2R6NH75WVBgr5SK_cfuKOD0M0byobUweKMSyVoNLjluacAJFNiAyuDJxuzFbQgg_W5Z0V4oxtR07a5bTmknLv3KcguBgW3TuP4IKAik2oGFxa5I7_2fxr9xU_m4O4ntt9ywc&nome=guia-04-camadas-7)

![À esquerda o reflexo claro come metade do contorno embaixo; à direita, com inkon, o contorno fica inteiro por cima](img/04_inkon.png)

- À esquerda, sem `inkon=`, o reflexo claro cobre a metade de dentro do contorno.
- À direita, o contorno de `comInkon` vai para a camada `contorno`, a última, e fica inteiro.
- A camada `contorno` não tem nenhuma forma: ela só recebe o contorno de `comInkon`.
- O exemplo `exemplos/cavaleiro.weasel` faz isso na capa e na máscara do cavaleiro.

**Experimente:** na `palette`, troque `line=10` por `line=4`. A diferença entre as duas bolas fica pequena, mas ainda está lá.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `inkon=` | pinta o contorno da forma junto com outra camada | o nome de uma camada | o contorno fica com a forma |

**Cuidado:**
- O `inkon=` vale só no `ellipse`, no `rect` e no `shape`, e só com contorno. Sem `ink=`, o Weasel avisa: `inkon= só faz sentido com ink=`.
- A camada do `inkon=` precisa existir no arquivo, mesmo vazia. Senão é erro: `camada "contorno" não existe`.
- Com a camada do `inkon=` **antes** da forma, o contorno fica só por fora: o preenchimento cobre a metade de dentro. É outro jeito de fazer o contorno só por fora do [capítulo 3](03-cores.md#contorno-só-por-fora).

### Duas peças, um contorno só: `weld=`

```
forma … ink=grossura weld=outra
use componente x,y bone=osso weld=outroOsso
```

Uma perna de duas peças, cada uma com o seu contorno, fica com uma linha preta no joelho. `weld=` (soldar, em inglês) junta os dois contornos num só, o da perna inteira.

<!-- gerar: img/04_weld.png -->
```weasel
canvas 440 220 bg=#f4efe6
palette ink=#2b2a33 line=8 calca=#5a7a4a

# à esquerda, sem weld=
shape canela1 c=calca ink=line : 90,100! 124,100! 150,195! 112,205!
shape coxa1 c=calca ink=line : 100,20! 150,30! 126,130! 78,120!

# à direita, a coxa soldada na canela
shape canela2 c=calca ink=line : 300,100! 334,100! 360,195! 322,205!
shape coxa2 c=calca ink=line weld=canela2 : 310,20! 360,30! 336,130! 288,120!
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=bdAxbsMwDEDR3aeg4VUDScmOE0CHYSSmNao6aeS2OU7u0osVVpShqDcu_HxgkPlLMjiHwIxwfPHdyelJh-YiSZdFYZrffMdHFmshTbP6EYKkIL7rZSdOmqaDnzto_vjUaxQDWd_hW1P0TX6Vi0KQWZMQBF_2SnANwQH2aAixBWJXhx4N7fsWiNgw9u2zcb5tFwjRcF20pTQYWofdaIixrbo4XXVaxICUFORzihIFZqm8P1beumSxYq2tWDtUrOV_2I1E-cnzwAEsPeRrxZZslfP4oP8C&nome=guia-04-camadas-8)

![Duas pernas verdes dobradas: a da esquerda tem uma linha preta no joelho; a da direita, com weld, é uma peça só](img/04_weld.png)

- Basta escrever numa das duas: o `weld=` vale para o par, e a ordem de pintura pode mudar durante a animação.
- As duas continuam sendo peças separadas: cada uma segue o seu osso, e a conta é refeita em cada quadro. O joelho dobra sem linha.
- **Com componentes** (`use coxa bone=coxaD weld=canelaD`), escreva o nome do **osso** da outra peça. Vale a peça principal de cada um: a primeira forma com contorno, sem `clip=`.
- `weld=a,b` solda em duas peças: uma canela na coxa e na bota.

**Experimente:** apague o `weld=canela2`. A linha do joelho volta.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `weld=` | junta o contorno da forma com o de outra | o nome de uma forma ou de um osso (ou vários, com vírgula) | cada uma com o seu contorno |

**Cuidado:**
- As duas peças precisam se **cobrir** um pouco. Se elas só se encostam, a linha fica.
- As duas ficam na mesma camada e têm `ink=`; senão, o Weasel avisa.
- O `weld=` junta só o contorno. A sombra de cada peça continua terminando na borda dela.
- No Godot com esqueleto (`rig=bones`), cada peça é uma imagem à parte, e o contorno de cada uma sai inteiro. Na folha de quadros, o `weld=` vale.

### Recortar numa forma, na mesma camada: `clip=` na forma

O `clip=` da camada e o `inkon=` pedem três camadas: a bola, a sombra e o contorno. Quando a sombra é de uma peça só, dá para escrever tudo na mesma camada: ponha `clip=` **na forma** da sombra.

<!-- gerar: img/04_clip_forma.png -->
```weasel
canvas 440 220 bg=#f4efe6
palette ink=#2b2a33 line=8 bola=#ff6b4a sombra=#c8402c brilho=#ffc2ad

layer bolas
ellipse semClip 110,110 80 c=bola ink=line
ellipse s1 150,150 90 c=sombra
ellipse b1 80,80 26,16 rot=-30 c=brilho

ellipse comClip 330,110 80 c=bola ink=line
ellipse s2 370,150 90 c=sombra clip=comClip
ellipse b2 300,80 26,16 rot=-30 c=brilho clip=comClip
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hY7BasMwEETv-ooBXx1YrRRXPejUL5GUdSuqWMYyhfx9sBMSSiE9z5t5k8L0ExqsJTAT4qfvRiujDGoORdZVkKdv33HkYAxKnsQ7xFqC78ZxiDag1XNcgu-Ss8QJccnlq25p4nBSqoSLLHujKSklz03Q5PxR8gytqdea4AjJb8gu2yRPVEMfqddHwvtG3WyPOGo46h2Bh14PWOrqD2Zf22-oB5jqTWnM_0qGefujRCp59veZp59h6MWBX60r&nome=guia-04-camadas-9)

![À esquerda, a sombra vaza e cobre o contorno da bola; à direita, com clip= na forma, a sombra e o brilho ficam dentro da bola e o contorno fica inteiro por cima](img/04_clip_forma.png)

- À esquerda, a sombra `s1` vaza para fora da bola e cobre o contorno.
- À direita, `s2` e `b2` têm `clip=comClip`. Elas aparecem só dentro da bola `comClip`, e o contorno da bola vai **por cima** das duas, inteiro.
- A bola, a sombra e o brilho ficam na mesma camada, numa ordem só. Isso importa nas [três vistas](17-jogo-tres-vistas.md), onde a ordem das peças só troca dentro de uma camada.
- Um furo da base (`cut=`) continua furo: a sombra também não passa por ele.
- A sombra aparece e some junto com a base: com a base `hidden`, ou com `show=0` numa `key`, a sombra some também.

**Experimente:** apague o `clip=comClip` da linha `s2`. A sombra da direita vaza como a da esquerda.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `clip=` (na forma) | pinta a forma só por dentro de outra forma fechada da mesma camada, e o contorno da outra vai por cima | o nome de uma forma fechada (`shape`, `ellipse` ou `rect`) | a forma é pintada inteira |

**Cuidado:**
- A base precisa estar na mesma camada. Numa camada diferente, o Weasel avisa e a forma é pintada inteira: para recortar uma camada inteira, use `layer … clip=`.
- Uma forma recortada não pode ser base de outra (um recorte de um recorte avisa). Recorte todas na mesma base.
- Nas três vistas, ponha a base e as formas recortadas nela no mesmo osso. Em ossos diferentes, o Weasel avisa.
- A forma recortada é pintada logo depois da base, onde quer que a linha dela esteja na camada. Com várias, vale a ordem do arquivo. Uma forma escrita **entre** a base e a recortada fica por cima da recortada, ao contrário do resto da camada: o `--check` avisa, na linha dela. Escreva essa forma antes da base, numa camada de cima, ou recorte-a também.
- Quando várias formas têm o nome da base (as cópias de um `use`, de um `repeat`), vale a **última antes da linha**. Assim dá para recortar numa peça de um componente: `use antebraco 20,10` e, logo depois, `shape atadura … clip=c` recortam a atadura no `c` daquela cópia, e não no das outras.

## Recortar por fora: `cut=`

```
layer nome cut=forma
layer nome cut=camada
forma … cut=forma
forma … cut=forma1,forma2,…
```

O `cut=` é o contrário do `clip=`: a camada aparece em todo lugar, **menos** dentro da forma que recorta. Serve para abrir janelas, portas e buracos. Ele vale na camada e também numa forma.

<!-- gerar: img/04_cut.png -->
```weasel
canvas 440 200 bg=#bfe3f5
palette ink=#2b2a33
pattern listra hatch angle=90 gap=14 w=7 c=#c44536 bg=#f4efe6

ellipse janela 120,100 56 hidden
layer parede cut=janela
rect tinta 20,20 200,160 c=listra

layer rosquinha
ellipse rosca 330,100 76 c=#e0a050 ink=6 cut=furo
ellipse furo 330,100 28 hidden
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PY9BboQwDADveYUlrhxMErLtIY8xwYG0UaCJ2aq_rxZWHC15PONA5UkNrEXQiDAtvpsimziqnTKLMKTy7Ts9aTJG7STCtUBOTSrBShJWoLJk9p8IC-1-sPDrHxB8F6wdjTsvRsuRnVKcc9obwxcVzgSDxn5AhNHBmuaZi8r0xxV2qjwzhEP8takqBwFJRQg09vps7QeHEPyVot5o3drPkcpKt6tuLRAYc6ke7pXGSDji-Zk7NfGo2028hhvQH--2fw&nome=guia-04-camadas-10)

![À esquerda, um retângulo listrado com um buraco redondo sem contorno; à direita, uma rosca com o buraco contornado](img/04_cut.png)

- À esquerda, a camada `parede` tem `cut=janela`. Pelo buraco aparece o fundo azul do `canvas`.
- À direita, o `cut=furo` está na **forma** `rosca`. O buraco tem o formato de `furo`, e o contorno da rosca passa também em volta dele. Na camada, o buraco sai sem contorno.
- As formas que recortam, `janela` e `furo`, têm `hidden`: não são pintados, só emprestam o formato (o `hidden` é do [capítulo 2](02-formas.md)).

**Experimente:** apague o `hidden` da linha `ellipse furo`. O furo passa a ser pintado, na cor da tinta (a `ink` da `palette`), e tapa o buraco.

### Vários buracos e mordidas

Numa forma, o `cut=` aceita vários nomes, separados por vírgula: `cut=f1,f2,f3`. E o buraco pode passar da borda da forma: aí ele vira uma **mordida**.

<!-- gerar: img/04_buracos.png -->
```weasel
canvas 440 210 bg=#cfe8f5
palette ink=#2b2a33 line=5

# um queijo com três furos
rect queijo 30,50 180,110 r=8 c=#ffd34d ink=line cut=f1,f2,f3
ellipse f1 75,90 18 hidden
ellipse f2 150,125 22 hidden
ellipse f3 178,78 10 hidden

# um biscoito mordido: o buraco passa da borda
ellipse biscoito 330,105 72 c=#d9a066 ink=line cut=mordida
ellipse mordida 395,50 42 hidden
ellipse gota1 300,90 7 c=#5a3a22
ellipse gota2 335,140 7 c=#5a3a22
ellipse gota3 290,130 6 c=#5a3a22

text t1 120,196 "cut=f1,f2,f3" size=16 align=center
text t2 330,196 "cut=mordida" size=16 align=center
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZBJTsQwFET3OUWpe-uFvx1nQPJhHA-NIR03joMQR-IaXAyFntWw_Kp6papvzfRuZtQ1hyCOYae3NvguqOpgRl-KR5xe9VYMwkiJMU5eq6raYtnjbfHxJcGmPUr-_poRlpzmKntbzprkTHFQxxkRR9YdrN6G4GTtfnPXPNil6EAsCBZk5ccxHmaPQGgV61cYz9E5P10lAVKckVAQ4kGUoLZjbQfiZ-1Yd4izTbEk7FN20aUnJAxLNjbhYObZwBkMKTtzyboQUnJGXKEVa3_XG9409_2PmVf0dEP2av1A_dBzl4ohSM7Xje0aq4w0QtwZBKRUjOr_HRKi54wkR3PjqIr_KCgEEpxR32Bz--MN5vjpNTUwY9xN2vqp-HxixHHsmTnt-Bv5AQ&nome=guia-04-camadas-11)

![Um queijo amarelo com três furos contornados e um biscoito redondo com uma mordida no canto de cima, também contornada](img/04_buracos.png)

- Cada furo do queijo ganhou contorno.
- A `mordida` fica metade dentro, metade fora do biscoito. Só a parte de dentro vira buraco, e o contorno acompanha a curva da mordida.

**Experimente:** mude o raio da mordida de `42` para `70`. A mordida leva um pedaço grande do biscoito, com contorno e tudo.

### Furos com o mesmo nome e furos que se cruzam

Os furos também podem ter **o mesmo nome**: `cut=furo` abre um buraco em cada forma chamada `furo`. E dois furos que se cruzam viram **um buraco só**, com um contorno só.

<!-- gerar: img/04_furos_juntos.png -->
```weasel
canvas 440 200 bg=#cfe8f5
palette ink=#2b2a33 line=5

# quatro furos com o mesmo nome
rect queijo 20,40 190,110 r=8 c=#ffd34d ink=line cut=furo
ellipse furo 60,75 14 hidden
ellipse furo 100,118 18 hidden
ellipse furo 145,70 11 hidden
ellipse furo 178,115 14 hidden

# dois furos que se cruzam: um buraco só, em forma de óculos
ellipse bolacha 330,95 70 c=#d9a066 ink=line cut=olho1,olho2
ellipse olho1 310,95 28 hidden
ellipse olho2 350,95 28 hidden

text t1 115,186 "cut=furo" size=16 align=center
text t2 330,186 "cut=olho1,olho2" size=16 align=center
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=bZBLbsMwDET3PsWg3moh-p8COows04la20r0KYpcK0fIxQobaZC02XDBmXng0OjlSwdUlUQhJfq9ys3I3VhnRz1xjAy7fKq86AtdlpjswqrOshynpKN3GJN3AcbNcJg5zA6LmznzbCJOie2HQyFFJUE7KYgkvOpgVD6OQ1kNG3tlwqSoVlbG02SPgTcwGinaGlThYIeBl2eR5ErsQN1ruapFK0H0Wm07QfTIznIMzoZbo1NiBIbx6aznd6QZffLaOITrRYBnjM7PGgPjejFpcuGO792kzUGjLKXY1WjlWnfYadk0z3XddHAk1lncw9sOJW3R4l-xzYyy_iNnkb8jIoGoFtQ1ePt95xuCPbOiBnqy-0UZXiL7m7_Ybrz7H-55HfsB&nome=guia-04-camadas-12)

![Um queijo amarelo com quatro furos contornados e uma bolacha com um buraco em forma de óculos, de contorno contínuo](img/04_furos_juntos.png)

- As quatro elipses se chamam `furo`, e `cut=furo` abre as quatro. É assim que um `repeat` faz dezenas de furos de uma vez ([capítulo 5](05-contas.md#repetir-repeat)): todas as cópias têm o mesmo nome.
- `olho1` e `olho2` se cruzam no meio. O pedaço em comum também fica vazio, e o contorno segue a borda do buraco inteiro, sem riscar o meio.

**Experimente:** mude o raio de `olho1` e `olho2` de `28` para `40`. O buraco passa da borda da bolacha, como a mordida do biscoito.

### Recortar com uma forma que tem buraco

Uma forma com buraco também pode recortar uma camada, no `clip=` e no `cut=`. O buraco continua buraco:

<!-- gerar: img/04_molde_buraco.png -->
```weasel
canvas 440 200 bg=#f4efe6
palette ink=#2b2a33 line=5

# a calda fica só em cima da massa: não entra no buraco
layer massa
ellipse rosca 110,100 75 c=#e0a050 ink=line cut=miolo inkon=contorno
ellipse miolo 110,100 28 hidden
layer calda clip=rosca
rect cobertura 20,20 180,70 c=#d1477a

# a toalha some atrás da rosca, mas aparece pelo buraco dela
layer massa2
ellipse rosca2 330,100 75 c=#e0a050 ink=line cut=miolo2
ellipse miolo2 330,100 28 hidden
layer toalha cut=massa2
rect pano 230,80 200,40 c=#3a78c2

layer contorno
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZHBbcMwDEXvmuIDvvogy05tFPAwtMw0QmXRkJQAHafoCB0hixWWk7bpqVeK_I-PshQulNB1GkZrTC9jdez4yE9qJc85M1x4HSszGWpbeBd4PChVgWDJz4Sjs4R0_QQvsG4hzISFUqJnhOuHgEOOhCCYzpGsKE9vHPcOxd67NTGiJEtoGl03WqM_wI4Va9IHXeAbFPacx8WJl60kYbQSssQg3yH74z3EDDi5eeZwA-7LWu_WsdBUZJthZeKYz5FgdG00mkHXvd7wc9P1Pe2iWcifCEkWBuV4fU-bZImpNxPQSpEtY2V_98TMnn7Lmkdbg7b9l655FPyZ-2t427IM7sCiuFIQmFbXQ_nguit6LfWDNep-nNstvwA&nome=guia-04-camadas-13)

![À esquerda, uma rosca com calda rosa só na metade de cima e o buraco limpo; à direita, uma faixa azul que passa atrás da rosca e aparece pelo buraco](img/04_molde_buraco.png)

- `clip=rosca`: a calda aparece só onde a rosca tem massa. O buraco do meio fica sem calda.
- `cut=massa2`: a toalha some onde está a rosca, mas aparece pelo buraco, como se passasse por trás dela.
- `miolo2` está na camada `massa2`, mas não recorta a toalha: ele é o buraco. Por isso a toalha aparece por ele.
- `inkon=contorno` põe o contorno da primeira rosca por cima da calda.

**Experimente:** apague o `cut=miolo` da primeira rosca. Ela fica inteira, e a calda passa a cobrir o meio também.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `cut=` na camada | a camada some dentro da forma que recorta | **um** nome: de forma fechada ou de camada | sem buraco |
| `cut=` na forma | abre buracos com contorno | um ou mais nomes de formas fechadas, separados por vírgula | sem buraco |

**Cuidado:**
- Numa forma, o `cut=` só aceita nomes de **formas**. O nome de uma camada é erro: `cut: forma "m" não existe`.
- A forma que recorta precisa ser fechada (`ellipse`, `rect` ou `shape`). Com um `stroke`, é erro: `cut: "b" precisa ser uma forma fechada`.
- O `cut=` abre buracos só no `ellipse`, no `rect` e no `shape`. No `stroke`, na `line` e no `text`, ele não faz nada, e o Weasel avisa.

## Camadas que não saem na imagem: `hidden` e `guide`

```
layer nome hidden
layer nome guide
```

### Camada escondida: `hidden`

Uma camada `hidden` não é pintada, mas as formas dela continuam existindo. Ela guarda formas que só emprestam o formato para um `clip=` ou um `cut=`.

<!-- gerar: img/04_hidden.png -->
```weasel
canvas 400 260 bg=#1d2140
palette ink=#2b2a33 line=5

# 1. o que fica atrás da parede: a luz de dentro da casa
layer dentro
rect luz 60,90 280,150 c=#ffd56b

# 2. a parede, com buracos no formato das formas da camada janelas
layer parede cut=janelas
rect frente 60,90 280,150 c=#b5835a ink=line
shape telhado c=#7a3b2c ink=line : 40,94! 200,20! 360,94!

# 3. as formas que recortam: a camada não é pintada, só empresta o formato
layer janelas hidden
rect j1 90,120 60,50 r=4 c=none ink=4
rect j2 250,120 60,50 r=4 c=none ink=4
rect porta 175,160 50,80 r=4 c=none ink=4
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hZFBbtswEEX3OsUPvCWMESUqdgAdZkSOaqUSqZB0geY2QVdd5wi-WEBLSRdZdEdyPv7_b2jZ_-KElgi6Iww_-kPtdN1StfIsOQsm_7M_6EFz02CevPSmqg6ojwh4uQrGyTI4x9tbgmOsHMXJExjz9RVO4MTnGMrIcuJq5t8S98cqis13XUfqTNAnUrUh2P4wjs50QwnSR3y6KtiwYLhGtiHBB4whLpyLedrOactZ2DGe2cvMaU_cHGCvuf8c3NPHKD7L9wKDOTWG7_AFukoXXgVZ5gu7UASP3AzafgnwhJbUuX2AJlKaHtB093thaI7417AsLYoNMfNS9rTX9bc_Abe_WCef2bFCur1DljVKyowv1h1nZ8Blck78hvJc40yq1lRoDCH2LWzvg9_-sN1VGtr8X7aWfqgfjao7giF1-q78AA&nome=guia-04-camadas-14)

![Uma casa marrom à noite, com duas janelas e uma porta pelas quais se vê uma luz amarela por dentro](img/04_hidden.png)

- A parede é um retângulo inteiro. Os buracos vêm de `cut=janelas`, o nome de uma **camada**: valem as três formas dela juntas.
- A camada `janelas` tem `hidden`. As três formas não são pintadas, só servem para recortar.
- Pelos buracos aparece o que foi pintado antes da parede: a camada `dentro`, amarela.
- As três formas têm `c=none ink=4`. Escondidos, isso não muda nada. No **Experimente**, você vê para que serve.

**Experimente:** apague o `hidden` da linha `layer janelas`. As três formas passam a ser pintadas: sem preenchimento e com contorno de 4 pixels, elas viram a moldura das janelas e da porta.

### Camada de construção: `guide`

Uma camada `guide` guarda as **linhas de ajuda** que você usa para desenhar (o meio do rosto, a altura dos olhos, a linha do chão) e que não saem na imagem final.

<!-- gerar: img/04_guide.png -->
<!-- gerar: img/04_guide_on.png --guides -->
```weasel
canvas 300 220 bg=#f4efe6
palette ink=#2b2a33 line=5

layer rosto
ellipse cara 150,110 80 c=#ffd34d ink=line
ellipse olhoE 122,95 8,12 c=ink
ellipse olhoD 178,95 8,12 c=ink
stroke boca w=5 : 115,135 150,155 185,135

# linhas de construção: só no editor e com --guides
layer construcao guide
line meio w=1 c=#c44536 dash=6,4 : 150,8 150,212
line olhos w=1 c=#c44536 dash=6,4 : 40,95 260,95
text nota 156,206 "meio: x=150" size=13 c=#c44536
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dVBBTsMwELz7FaPm6kq2E4cQyTd4iOtsWqupXcUuLXyHAw_gCf0YclqBQOKyq93Z2Z1ZZ8OLTaiFgFICm62pxoZGatnRTpQzwYe9qdRG2brG5AMZzdhkX2nGHFOOjKbJHxPB2dlCasGlFOgEnKnGcaibYdlQmN-jcdrFZ0il-KNGx6WCMz7sf-FPkA_dHzzlOe4Jm-gszkajh5Say1rf7moN2S01Y1XRurMJA8HFkPJ8un5c32OPdP1EiKDB5zijoAes19uTHyjdjd0JzkYsfVbU40A-4mxkceaaRtctBpt2puVNUaIF75aopLoRio30P6MRxZ5qS2KZLhkh5vLClivRYlXu9bgYqcUKyb-RkfXPpi8&nome=guia-04-camadas-15)

| Exportado normalmente | Com `--guides` |
|---|---|
| ![Uma carinha amarela sorridente, sem nenhuma linha de ajuda](img/04_guide.png) | ![A mesma carinha com duas linhas vermelhas tracejadas, uma no meio e outra na altura dos olhos, e a anotação "meio: x=150"](img/04_guide_on.png) |

- A camada `construcao` tem `guide`. As duas linhas tracejadas e a anotação ficam nela.
- Na exportação normal (à esquerda), a camada some.
- Com `--guides` na linha de comando (à direita), ela aparece:

  ```bash
  node cli/weasel.js teste.weasel --guides
  ```

- No editor, quem decide é o menu **Exibir › Guias** ([capítulo 23](23-editor.md#guias)).
- Uma camada `guide` nunca recebe luz, mesmo numa cena iluminada (a luz é do [capítulo 10](10-luz.md)).

**Experimente:** troque `guide` por `hidden`. As linhas somem também com `--guides`: a camada `hidden` nunca é pintada.

## Travar no editor: `lock`

```
layer nome lock
forma … lock
```

O `lock` **trava**: no editor, o desenho não deixa escolher nem arrastar as formas, e o clique passa para o que está embaixo. A imagem não muda. No código, você continua podendo editar a linha.

- Numa camada (`layer fundo lock`), trava todas as formas dela. É bom para o cenário, que você não quer arrastar sem querer.
- Numa forma, trava só ela.
- No editor, **Ctrl+2** trava a escolha e **Ctrl+Alt+2** destrava tudo, menos as camadas. O cadeado do painel Camadas põe e tira o `lock` ([capítulo 23](23-editor.md#travar-e-agrupar)).

Para juntar formas e mexer nelas de uma vez, existe o `group` ([capítulo 6](06-componentes.md#grupos-group)).

## Todas as opções da camada

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `opacity=` | transparência da camada inteira | de 0 (invisível) a 1 | 1 |
| `blend=` | como a camada se mistura com o que está embaixo | `normal`, `multiply`, `screen`, `overlay`, `darken`, `lighten`, `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `difference`, `exclusion`, `hue`, `saturation`, `color`, `luminosity` | `normal` |
| `clip=` | a camada só aparece dentro da forma que recorta | um nome de forma fechada ou de camada | sem recorte |
| `cut=` | a camada some dentro da forma que recorta | um nome de forma fechada ou de camada | sem buraco |
| `hidden` | a camada não é pintada; as formas dela continuam recortando | palavra solta | pintada |
| `guide` | só aparece no editor (com **Exibir › Guias**) e com `--guides` | palavra solta | sempre aparece |
| `lock` | trava as formas no editor; a imagem não muda | palavra solta | destravada |

A camada tem outras opções, que aparecem mais adiante:
- `only=`: a camada só aparece em certas animações ([capítulo 9](09-animacao.md#camadas-que-só-aparecem-em-certas-animações-only));
- `unlit` e `shade=`: a luz na camada ([capítulo 10](10-luz.md));
- `blur=`, `glow=`, `shadow=`, `tint=`, `brightness=`, `saturate=`, `contrast=`, `hue=`, `trail=`, `cast=`, `rim=`: os efeitos ([capítulo 11](11-efeitos.md#efeitos-de-camada));
- `yaw=`, `pitch=`, `persp=`, `pivot=`, `floor`, `horizon=`, `iso`, `zsort`: a profundidade 2.5D ([capítulo 14](14-profundidade.md));
- `depth=`, `screen`, `front`: a distância num filme ([capítulo 14](14-profundidade.md#paralaxe-depth-e-screen)).

A lista completa está na [referência do `layer`](20-referencia.md#layer).

## Juntando tudo

Uma poção mágica na mesa, numa noite de lua. A parede tem um buraco no formato da janela, e a poção só aparece dentro do vidro:

<!-- gerar: img/04_pocao.png -->
```weasel
canvas 480 360 bg=#1f2a55
palette ink=#2b2a33 line=5 madeira=#8a5a3a vidro=#dff1ff66 pocao=#8b4fd8 bolha=#c9a6ff
pattern papel hatch angle=90 gap=26 w=10 c=#e4d2b4 bg=#efe2c9

# o céu da noite: aparece pelo buraco da janela
ellipse lua 150,80 22 c=#fff4c2
ellipse estrela1 90,70 3 c=#ffffff
ellipse estrela2 190,130 2 c=#ffffff
ellipse estrela3 110,150 2 c=#ffffff

# a parede tem um buraco no formato da janela
layer parede cut=janela
rect fundo 0,0 480,300 c=papel

layer recortes hidden
rect janela 60,40 170,150 r=6

layer moldura
rect aro 60,40 170,150 r=6 c=none ink=10 inkc=madeira
rect travessa 141,40 8,150 c=madeira
rect peitoril 48,190 194,14 r=4 c=madeira ink=3

layer mesa
rect tampo 0,290 480,70 c=madeira ink=line
ellipse sombraMesa 330,298 70,8 c=#00000033

# o frasco: vidro claro, um pouco transparente
layer frasco
shape vidro c=vidro ink=line inkon=contorno : 312,112! 348,112! 348,172 382,196 394,236 376,280 330,296 284,280 266,236 278,196 312,172

# a poção só aparece dentro do vidro
layer liquido clip=vidro
shape onda c=pocao : 250,226! 290,216 330,226 370,216 410,226! 410,310! 250,310!
ellipse b1 310,262 7 c=bolha
ellipse b2 344,246 5 c=bolha
ellipse b3 326,284 4 c=bolha

# uma sombra que só escurece e um brilho que só clareia
layer sombra clip=vidro blend=multiply
ellipse s 376,262 70 c=#b9a6d9

layer brilho clip=vidro blend=screen opacity=0.8
ellipse reflexo 296,214 10,30 rot=20 c=#ffffff

layer contorno

layer rolha
rect tampa 314,96 32,22 r=4 c=#c08a55 ink=line
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dVRLkqQ2EN3XKbKDrcKhHyroCB1hDpGIVBe2SmKE6Jk-jxcOr32EvphDQNHj7jAbBPle6qXypRzGV1xAdxyU4TC82EZ4iW17mTFQKQRT_MM2cpCoFIQpkm3hjiNNGW3TYYsK4XUac7LN6L3w3hiYk8Nkm27QfuxgSOGGtnE9Gu8vM5ZCOcKMMwW4YXE3wPgSyPYcXnC20sAPKzg425Ae5aA3UeRJuv5yaSCBe_97hREhpqnQM-CMmRzBTCHBsGZ0qUZ_x0gBLxTCNC8EYUUQLWcdBylrcu-9dvKM01IyBRTQc3bloA6I9_4zRILoOROKg_x_kAIhOBPtf0GXBhCq3JGg0B3W-0NwTOBTvmP5VXvAN8oPvFuLPf5ncgX8GscEnPHaPKZ4PbHtUC8HL5NLudACt2kcKe6sPQMYzjQHcd0lZmsepHsK45qPLTCnr0hwNqa4-0Lw-nL2MMTOKhlfaVkQhBaV223MT6CZppLyFEB3TPQcRK-Z0JCt_kBuW6hTGS2PDfA-18plv9d-5Z841aZnQ5Z0HzJ-owVBqUrq4MpZV7vCt0ep3VY-4-LS8-5mcAFzYrVDc1pdqlXFpbYiFjoU7YTLcsOZHiy7vx8q6iJF61IsKccEz6CEZELIJ1C18nNxlaA6yURvQPWaSWVAXQ2TdS431QZkp7dvacwWl9dux9eMV3mYK73_9f5nguX9n3MwRoolJxjTLvJQH6bv6zTWQqd5V31UkuKI1Ut1iOEZZMuZlOYJZM-ZFGbXI6u-_VuLA1AXSvCnjVIXZw8GAaqijIQrOLvdCB9BCUprJrWB9mtQgZL1HDToM3hpYL3j0Vn4vtJWLi1u3eqlba7yFG7pDNZ20vQYqYP5UToMgeJo72so0xzePsyzd6Hq3m6koUcz9g9LHnt8SbO4TBQhzeim8mb5b92ZMJMP9DOB7A2TQkM9Mg45FSv5rxfFvsHDN-dIb-WfQ4CghGbVApJJeQxP43iHbXta8F8&nome=guia-04-camadas-16)

![Uma sala com papel de parede listrado; pela janela de madeira se vê a noite com a lua e estrelas. Na mesa, um frasco redondo de vidro com uma poção roxa e bolhas, um reflexo branco à esquerda e uma sombra à direita](img/04_pocao.png)

- **O céu:** a lua e as estrelas estão na camada `base`, por trás de tudo. O fundo azul é o `bg=` do `canvas`.
- **A janela:** a camada `parede` tem `cut=janela`, e a `janela` mora numa camada `hidden`. A moldura é um `rect` no mesmo lugar, só com contorno.
- **O vidro:** um `shape` com uma cor transparente (`#dff1ff66`): a parede aparece através dele.
- **A poção:** a camada `liquido` tem `clip=vidro`. A onda e as bolhas podem passar da borda à vontade: o recorte apara no formato do frasco.
- **Sombra e brilho:** duas camadas recortadas pelo mesmo vidro. A `sombra` usa `blend=multiply` e só escurece. O `brilho` usa `blend=screen` com `opacity=0.8` e só clareia.
- **O contorno:** o `inkon=contorno` leva o contorno do vidro para depois da poção, da sombra e do brilho, e ele fica inteiro.
- **A rolha:** a última camada, por cima de tudo.

**Experimente:** apague o `inkon=contorno` do vidro. O contorno fica mais fino onde a poção, a sombra e o brilho passam por cima dele.

## Resumo

- `layer nome` abre uma camada; as formas antes do primeiro `layer` ficam na camada `base`. Uma camada não pode ser aberta de novo (um `layer base` depois dessas formas dá aviso).
- O Weasel pinta as camadas na ordem do arquivo e, dentro de cada uma, as formas na ordem das linhas: o que vem depois fica por cima.
- `opacity=` e `blend=` valem para a camada inteira de uma vez.
- `clip=` mostra a camada só dentro de outra forma; `cut=` abre um buraco nela. Numa forma, `cut=` abre buracos com contorno.
- `inkon=` pinta o contorno de uma forma junto com outra camada, para ele ficar por cima.
- `weld=` junta o contorno de duas peças num só: o joelho dobra sem linha.
- `hidden` não pinta a camada (as formas dela continuam recortando), `guide` só aparece no editor e com `--guides`, e `lock` trava as formas no editor.

[← Cores e contorno](03-cores.md) · [Índice](README.md) · [Próximo: Contas e repetição →](05-contas.md)
