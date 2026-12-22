# 11. Efeitos e partículas

[← Luz e sombra](10-luz.md) · [Índice](README.md) · [Próximo: Acabamento →](12-acabamento.md)

Este capítulo mostra o que se põe **por cima** do desenho: os efeitos de camada (desfoque, brilho, sombra, cores), o rastro de movimento e as partículas, como fogo, fumaça, chuva e faíscas. Os efeitos e as partículas se mexem com a animação: você precisa dos capítulos 1 a 10.

## Efeitos de camada

```
layer nome [blur=…] [glow=cor,raio,força] [shadow=cor,dx,dy,desfoque] [tint=cor,quanto]
           [brightness=…] [saturate=…] [contrast=…] [hue=…] [trail=quadros,queda,cor]
           [outline=espessura,cor,folga] [dissolve=quanto,cor]
           [wave=tipo,força,comprimento] [reflect=altura,força]
```

Estas opções da `layer` tratam a camada inteira como uma imagem e aplicam um efeito nela. Cinco estrelas iguais, cada uma na sua camada:

<!-- gerar: img/08_efeitos.png -->
```weasel
canvas 520 180 bg=#2b2f45
palette ink=#14141c line=4

def estrela cor=#ffd34d
shape s c=cor ink=line : 0,-40! 11,-12 40,-10! 17,8 26,38! 0,20 -26,38! -17,8 -40,-10! -11,-12
end

layer normal
use estrela 60,80
layer borrada blur=4
use estrela 160,80
layer brilhante glow=#ffd34d,18,2
use estrela 260,80
layer comSombra shadow=#000000b0,8,8,6
use estrela 360,80
layer outraCor hue=150 saturate=1.4
use estrela 460,80

layer rotulos
text t1 60,160 "normal" size=14 align=center c=#d8dcef
text t2 160,160 "blur=4" size=14 align=center c=#d8dcef
text t3 260,160 "glow=…" size=14 align=center c=#d8dcef
text t4 360,160 "shadow=…" size=14 align=center c=#d8dcef
text t5 460,160 "hue=150" size=14 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdBNbsMgEAXgPaeYxltcAcYuqsSqR-gJsBnHVomJAPdv1dP0YD1JZexU8aphN2I-ad7rzPRqItSCAVcM2qMuRCt6WZOzcZgSwji96IJLLnkHbpxQS0Is9oAxBXQGOh900fe2kpbEwZwRInS68yHLRcAjMFpKdgec05ILkIyWfBkfqALR0ErdAaOCQbkNZf4pL3vl6ghOlhBnPjDA5MPJODJH_DukYVSx7bv1IRhroHVz0HK3xnd7YXSDmRLC0fm3Sw7KFRU7JK5R50_P_tQGA3EwdmEsv5ZRRRVtdrK6ln5OwTz5AMOMmtcMoklzMAk1v99fKVe2ueDT7HwkCd8TJL5E5Q2Dw9rCAeL4iZpLMG48TrrDKS1n6sIq22G_MZGjZ7fWcqOrcvrsckk_X983SpnTZ7k1dbutcwXZbmX9B38B&nome=guia-11-efeitos-1)

![Cinco estrelas: normal, desfocada, com brilho amarelo em volta, com sombra deslocada e com a cor girada para o azul-claro](img/08_efeitos.png)

Repare:

- `blur=4` desfoca a camada: 4 é o raio do desfoque, em pixels, de 0 a 500. Serve para neblina e para um fundo fora de foco. Numa camada com `clip=` ou `cut=` ([capítulo 4](04-camadas.md#recortar-por-dentro-clip)), o desfoque fica dentro do recorte: manchas borradas não saem da forma que recorta.
- `glow=` põe um brilho em volta de tudo o que está na camada. `shadow=` põe uma sombra deslocada. Os números dos dois estão na próxima seção.
- `hue=150` gira as cores no círculo das cores, em graus: o amarelo vira azul-claro. Com 180, cada cor vira a do lado oposto.
- Uma camada pode ter vários efeitos juntos: a última tem `hue=` e `saturate=`.

No editor, o menu **Efeito** e a parte **Camada** do painel **Propriedades** escrevem esses números por você ([capítulo 23](23-editor.md#efeitos-da-camada)).

**Cuidado:**
- As formas que vêm antes da primeira `layer` ficam na camada automática `base`, que não tem efeitos. Para pôr um efeito nelas, escreva uma linha `layer nome` antes.
- Num navegador antigo, o desfoque fica mais grosseiro e os ajustes de cor não aparecem.

### Os números do `glow=` e do `shadow=`

O `glow=` e o `shadow=` têm vários números. Aqui estão eles mudando um de cada vez:

<!-- gerar: img/08_glow_sombra.png -->
```weasel
canvas 480 280 bg=#2b2f45
palette ink=#14141c line=4

def estrela cor=#ffd34d
shape s c=cor ink=line : 0,-34! 9,-10 34,-8! 14,7 22,32! 0,17 -22,32! -14,7 -34,-8! -9,-10
end

layer g1 glow=#ffd34d,6
use estrela 80,60
layer g2 glow=#ffd34d,20
use estrela 240,60
layer g3 glow=#ff4d6d,20,4
use estrela 400,60

layer s1 shadow=#000000b0,6,6,0
use estrela 80,190
layer s2 shadow=#000000b0,6,6,10
use estrela 240,190
layer s3 shadow=#00000080,-14,4,4
use estrela 400,190

layer rotulos
text t1 80,124 "glow=#ffd34d,6" size=13 align=center c=#d8dcef
text t2 240,124 "glow=#ffd34d,20" size=13 align=center c=#d8dcef
text t3 400,124 "glow=#ff4d6d,20,4" size=13 align=center c=#d8dcef
text t4 80,256 "shadow=…,6,6,0" size=13 align=center c=#d8dcef
text t5 240,256 "shadow=…,6,6,10" size=13 align=center c=#d8dcef
text t6 400,256 "shadow=…,-14,4,4" size=13 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZFbboMwEEX_vYpJ-DWSHxNCKnkxjj0QVAQRdvr66mq6sK6kwiFRSCIV_yGfc31ncLZ7swGwFKBKAfvaZGqvKtywo20pRoKmezWZRInSQdt0ZJAxTxVQiAO1Flw_mKyqvEbPwsEeCQI44_ohmaMBLyB4rnEFO55LARp5Xq5AIt-CUlyrFQgut5BPH3m6yScsTxKjzjPW2k8aoJZQt_375VVesFOga59S8EJcSDUnlZihCm9ZfWXRFyPLcUajSPSEBwnhYP0oiHT2ghe84OK-jNxdXgjquSIfW91I-k4qBR8XhE_ajdakDX08tX1gkT4iRJmKKIT1fHFrCM0XGanBtk3dGUddpAGcyXzpHVWTrs6dHnwlFgboc73bgOuOF0bgOILaFLCe1vH7_XNe-MKATRriWYJcGlGkMe4jpr_xX8Yf&nome=guia-11-efeitos-2)

![Seis estrelas. Em cima: brilho amarelo curto, brilho amarelo largo e brilho vermelho largo e forte. Embaixo: sombra nítida para baixo e à direita, sombra borrada no mesmo lugar e sombra clara para a esquerda](img/08_glow_sombra.png)

Repare, na linha de cima (`glow=cor,raio,força`):

- O **raio** é até onde o brilho vai, em pixels (se não escrever, 12): 6 é um brilho curto, 20 é largo.
- A **força** repete o brilho por cima dele mesmo: de 0.1 a 5 (se não escrever, 1). Com 4, o brilho vermelho fica bem mais forte.

E na de baixo (`shadow=cor,dx,dy,desfoque`):

- `dx,dy` é o quanto a sombra anda, em pixels: `6,6` é para a direita e para baixo; `-14,4` é para a esquerda e um pouco para baixo. Se não escrever, `4,6`.
- O **desfoque** é em pixels (se não escrever, 8): 0 dá uma sombra recortada, de borda nítida; 10 dá uma sombra macia.
- A cor com transparência (`b0` no fim, ou `80`, mais clara) deixa ver o fundo através da sombra.

**Cuidado:** uma força do `glow=` fora de 0.1 a 5 é cortada, com um aviso. A `shadow=` desta seção é uma sombra **deslocada**, que não depende da luz; a sombra no chão é o `cast=` do [capítulo 10](10-luz.md#sombra-projetada-no-chão-cast).

### Os ajustes de cor

`tint=`, `brightness=`, `saturate=` e `contrast=` mudam as cores da camada inteira.

<!-- gerar: img/08_ajustes.png -->
```weasel
canvas 480 300 bg=#2b2f45
palette ink=#14141c line=3

def bicho
shape corpo c=#9be38c ink=line : 0,-46 30,-20 34,10! -34,10! -30,-20
ellipse olhoE -9,-20 3,5 c=ink
ellipse olhoD 9,-20 3,5 c=ink
ellipse chapeu 0,-46 20,8 c=#e8504a ink=line
rect laco -30,0 60,10 c=#4a8ae8 ink=line
end

layer c1
use bicho 80,80
layer c2 tint=#ff2020,0.6
use bicho 240,80
layer c3 brightness=0.5
use bicho 400,80
layer c4 brightness=1.6
use bicho 80,220
layer c5 saturate=0
use bicho 240,220
layer c6 contrast=2
use bicho 400,220

layer rotulos
text t1 80,124 "normal" size=13 align=center c=#d8dcef
text t2 240,124 "tint=#ff2020,0.6" size=13 align=center c=#d8dcef
text t3 400,124 "brightness=0.5" size=13 align=center c=#d8dcef
text t4 80,264 "brightness=1.6" size=13 align=center c=#d8dcef
text t5 240,264 "saturate=0" size=13 align=center c=#d8dcef
text t6 400,264 "contrast=2" size=13 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZBBbsMgEEX3nGJab0k0YGzRSuzag2AyTlApRIZUbU9f4aSJE6lqVpY8780fvrPxw2ZQGqFFhGFrGjnIUXVsbwOVQuDjm2mEEko4CD6SaRnb0AiDd7vE8s7uCVya9gmcaZ4GarWbncrCMyBfqR5a5CuJ0Cou8AFW5-_8m1EIfp8JUtilV1g9HVnegTM-vl2NX-CvqauXHE55Ermu95DuUNnzPWwiVyBYl-ZshB65wAoqqy3pC0hxw1iwXzSBE-yQ6fhe0Mg1_g4kFB-LacZRokSO635BSrVEWxgmv92VSDkbXHcLUOESVEtQXG3UyKU8gx1kWw6TLWTwJnZB9eBSLJPNxcibzEqdsCmVQ0iZFfosUERNElLBY0zTuw2PkP03GdGCDX4bjaNY6m7TbPTG0XjS5Jw9e7e13Lmhne-aN1y3daev5or6a13cHd8dy6v-pdo73f5YaXUvhf_n_gA&nome=guia-11-efeitos-3)

![Seis bichinhos verdes de chapéu vermelho e laço azul: normal; tingido de vermelho; escurecido; clareado; em tons de cinza; e com as cores mais fortes](img/08_ajustes.png)

Repare:

- `tint=#ff2020,0.6` pinta 60% de vermelho por cima de tudo, até do contorno. O segundo número é o **quanto** de cor: de 0 (nada) a 1 (vermelho chapado). Se não escrever, 0.5.
- No `brightness=`, no `saturate=` e no `contrast=`, 1 é "como está", 0.5 é a metade e 2 é o dobro. Os três vão de 0 a 10.
- `brightness=0.5` deixa tudo com metade do brilho; `1.6` clareia.
- `saturate=0` tira as cores (fica cinza). Um número maior que 1 deixa as cores mais vivas.
- `contrast=2` separa mais o claro do escuro: as cores ficam mais fortes e o contorno, mais preto.

**Experimente:** troque `saturate=0` por `saturate=0 brightness=1.4`. O bichinho cinza fica claro, como uma foto antiga desbotada.

**Cuidado:** um `tint=` com o quanto fora de 0 a 1 é cortado, com um aviso.

## Contorno por fora: `outline=`

```
layer nome outline=espessura[,cor[,folga]]
finish outline=espessura[,cor[,folga]]
```

O `ink=` contorna **cada forma**. O `outline=` faz uma linha só, por fora de **tudo o que a camada pinta**, como um adesivo:

<!-- gerar: img/11_outline.png -->
```weasel
canvas 480 170 bg=#5a6f8c
palette ink=#22222c line=3

def bicho
ellipse corpo 0,20 34,26 c=#e8743b ink=line
ellipse cabeca 0,-18 24 c=#f2a65a ink=line
ellipse olho1 -9,-20 3.5 c=ink
ellipse olho2 9,-20 3.5 c=ink
end

layer sem
use bicho 80,72
layer adesivo outline=6,#ffffff
use bicho 240,72
layer escolhido outline=3,#ffd23f,4
use bicho 400,72

layer rotulos
text t1 80,154 "sem" size=14 align=center c=#ffffff
text t2 240,154 "6,#ffffff" size=14 align=center c=#ffffff
text t3 400,154 "3,#ffd23f,4" size=14 align=center c=#ffffff
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZBBbsMgEEX3nGIUb3EFGDvugsNgPI5RCFgGR21PX4GjxlUW7Wz_f6M3Y7S_6wiyZ8DPDIaLqlrdTb0hi3aYEoL1V1WJPAac9agaQkacYLBmDgSds0tEMGFdAjAqGDSSig6MqrA_y2YoCzL47OoBjQZGa96DkLk6Cd21-rUa3Bw41O-0zovfWjDK-uuvWMBL6kdCnP7EFSLeyBZxl4We0bN4JHrEaO8BwpbKVR2tpjKHvpAHAKMJbrbjE2kyMopmovIASVagB7WGtLkQScKPBIlnBd5KOEW8nSDaL1Rcgnb24pVBn3At39hFdkYUjQL9OP4TbYpMQQ-uf8Hf&nome=guia-11-efeitos-4)

![Um bicho laranja três vezes: sem contorno por fora, com uma linha branca grossa encostada e com uma linha amarela afastada](img/11_outline.png)

Os três números:

- **A espessura**, em pixels do desenho, de 0 a 200.
- **A cor.** Sem ela, a linha sai branca.
- **A folga** entre o desenho e a linha. Sem ela, a linha encosta no desenho.

A linha pinta só para fora e por baixo: nada do desenho some.

**O personagem inteiro.** Um personagem tem várias camadas, e o `outline=` numa delas passaria por cima das de baixo. Para uma linha só em volta de tudo, ponha a mesma opção no `finish`:

```
finish outline=4,#ffffff
```

O fundo do `canvas` não entra na conta. A folha de sprites já corta cada quadro com a linha dentro.

**Animar:** a `key` muda a espessura: `key 6 heroi.outline=8` na camada, e `key 6 finish.outline=8` no desenho inteiro. A cor e a folga vêm da linha `layer` ou `finish`. Uma camada chamada `finish` fica com esse nome para ela.

**Cuidado:**
- Tudo o que a camada pinta ganha a linha, também uma estrela solta ou uma faísca. O que não deve ganhar vai em outra camada.
- O contorno segue o que está bem visível. Uma sombra macia e um brilho fraco ficam de fora.
- Num filme, use na `layer` ou no `finish` do arquivo do ator: o `finish` do próprio filme não aceita (dá aviso).
- No SVG, o `outline=` fica de fora, com um aviso.

## Sumir em pedaços: `dissolve=`

```
layer nome dissolve=quanto[,cor[,cor2]] [dissolvesize=tamanho] [dissolvedir=down|up|left|right]
```

O `dissolve=` faz a camada sumir em manchas, com a borda acesa. Em 0 ela está inteira, em 0.5 some metade, e em 1 não sobra nada. Uma `key` anima o número:

<!-- gerar: img/11_dissolve.gif -->
```weasel
canvas 420 160 bg=#26304a
palette ink=#22222c line=3

def bicho
ellipse corpo 0,20 34,26 c=#e8743b ink=line
ellipse cabeca 0,-18 24 c=#f2a65a ink=line
ellipse olho1 -9,-20 3.5 c=ink
ellipse olho2 9,-20 3.5 c=ink
end

layer fogo dissolve=0,#ffe08a,#d8432b glow=#ff8a3c,0
use bicho 70,70
layer pedacos dissolve=0,#ffb347 dissolvesize=8
use bicho 210,70
layer magia dissolve=0,#9ff0e8 dissolvedir=down
use bicho 350,70

layer rotulos
text t1 70,144 "duas cores" size=14 align=center c=#ffffff
text t2 210,144 "dissolvesize=8" size=14 align=center c=#ffffff
text t3 350,144 "dissolvedir=down" size=14 align=center c=#ffffff

anim some frames=24 fps=12 once
key 0 fogo.dissolve=0 pedacos.dissolve=0 magia.dissolve=0 fogo.glow=0
key 4 fogo.glow=10
key 20 fogo.dissolve=1 pedacos.dissolve=1 magia.dissolve=1
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZHNksIgEITvPMXU5hot_tR44GEmZIiUCKkQ9-_pt4KuRj3szrGZ_qrpsRjfMYOWHMSWQ9ubSm4V18gGDDRNBD4eTSXnsRB8JKMY68hB6-0hMQrBD5nApnFIwGvJQelabsGaipqdVm0BzMb7LrZkEXi9Eg1IPa86idsNvq6mcEgCVvt6NYPXG7DGx-PDs4SX19gxFvCLRnCpT9D5nFN4J8PryjniDdZV12glW-hD-jCVcw0qW3N2znT5F-x4veNXyEAd2pSfOK3Su5uU_TeZZuGXYgE4Ye_xwb53jlNzkzo_mi59xAVAbQrgShjTdA4ps4k-J5jEHE9oDW_dGfPcPeU3KBmEBgy-j8ZSnGgs3Za5WmVJdvE-ZP-nX5VgD_7f8H8SGEZ_gpxOBG7EE2UjNbghGyEhRUvsSF_Ay83W97J-619KpdClUDzlmLxQ9EIRF0k-k8UrWTyTxQ8&nome=guia-11-efeitos-5)

![Animação: três bichos somem em pedaços: um com a borda amarela e vermelha, um em pedaços pequenos com a borda laranja e um de cima para baixo com a borda verde-água](img/11_dissolve.gif)

- **A cor** é a da borda. Com duas, a borda vai da primeira, do lado do desenho, até a segunda, no fim.
- `dissolvesize=` é o tamanho das manchas, em pixels do desenho. Sem ele, elas acompanham o tamanho do `canvas`.
- `dissolvedir=` é para onde o sumiço anda: `down` começa em cima e desce.
- Para o contrário, um personagem que **aparece**, vá de 1 a 0.

No `finish`, o `dissolve=` vale para o desenho inteiro: `finish dissolve=0,#ffb347` e `key 12 finish.dissolve=1`. As outras regras são as do [`outline=`](#contorno-por-fora-outline): num filme, use na `layer` ou no arquivo do ator, e no SVG ele fica de fora.

**Cuidado:** as manchas ficam paradas no papel. Se a camada anda enquanto some, ela passa por elas.

## Ondas: `wave=`

```
layer nome wave=water,força,comprimento [wavespeed=voltas]
layer nome wave=flag,força,comprimento[,left|right|top|bottom] [wavespeed=voltas]
layer nome wave=heat,força,comprimento [wavespeed=voltas]
```

O `wave=` entorta a imagem da camada em ondas. São três tipos: `water` (água), `flag` (bandeira) e `heat` (o ar quente que treme). Numa animação, a onda anda sozinha, sem `key`:

<!-- gerar: img/11_onda.gif -->
```weasel
canvas 420 180 bg=#bcd7ea
palette ink=#22222c line=3

layer mastro
rect pau 24,16 6,150 r=3 c=#6b4a3a ink=line

layer pano wave=flag,7,80,left
rect a 30,24 110,24 c=#c8433c
rect b 30,48 110,24 c=#f3ead6
rect c 30,72 110,24 c=#2f5fa8

layer poca wave=water,4,16
ellipse agua 230,72 52,42 c=#3f7fb5
ellipse lua 230,64 22,26 c=#fff3c4
ellipse brilho 230,102 26,3 c=#8fc4e6
layer beira
ellipse volta 230,72 52,42 c=none ink=line

layer placa wave=heat,2,26
rect metal 310,34 84,70 r=8 c=#d9a441 ink=line
text aviso 352,78 "QUENTE" size=17 align=center c=ink

layer rotulos
text t1 85,166 "flag" size=14 align=center c=ink
text t2 230,166 "water" size=14 align=center c=ink
text t3 352,166 "heat" size=14 align=center c=ink

anim venta frames=16 fps=12 loop
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZFNbtswEIX3OsXA3nIh_ohiF1xmGyBAeoARPXSI0KRA0UqT0xeUYjdAiqLccPHme_NmxmFacQEleuCmh-lsj5M7jYTdjJFqJQjp1R5Few5iSGRl10V8pwIXXGrJXSFXYcYrCMW4Bs340EOxEpw96kmhxM2jsTdyxpThDVeyPuKZjcz0LJKvuxeC7JlQwPn2OXt0RknpdnVqqjJfVC8JT3pXXVNH8UUVfvBo7p2zw73zG1YqrEXuKMYwLwR4viKI3WAQTInGSz_6abjXxM8SrUAIJvQWwHvp1L1kKiG-5K2K9wKEZtsujHeK9GeOiULBO7HmWL91TjnR981FvA3wQlhZi7BPfqGKESTvmVRgFBvbEUxrfPqBSvE_VpV-VcA1LBnkINho4PD08-Hx-eEAS_ggy0fAGM7JOkqVCjgb0ustQMn1GvOym1QOZmBcazi0Q9549Td-B8S-lkZsB_gPRG4pN6SN_E-iwxQusFKqCL7ghRbLNfh5sVxAzHn-DQ&nome=guia-11-efeitos-6)

![Animação: uma bandeira presa no mastro balança, o reflexo da lua ondula dentro de uma poça e uma placa treme com o calor](img/11_onda.gif)

- **A força** é o quanto a imagem se desloca, em pixels do desenho. **O comprimento** é a distância de uma onda até a próxima. Sem os dois, cada tipo usa os seus.
- **A `water` não mexe na beira:** a água ondula por dentro, e a camada fica com a mesma forma. É assim que um lago ou uma poça não sai do lugar. O contorno (`ink=`) da água fica em outra camada, senão ele ondula para dentro. A `flag` e a `heat` entortam tudo, o contorno também.
- **O lado preso** só vale na bandeira: `left` (o padrão), `right`, `top` ou `bottom`. Perto dele, o pano quase não mexe. O mastro fica em outra camada.
- **`wavespeed=`** é quantas voltas a onda dá por segundo. Um número negativo anda ao contrário, e 0 deixa a onda parada. Numa animação em `loop`, o Weasel arredonda para um número inteiro de voltas, e o fim emenda no começo.
- A `key` muda só a força: `key 6 pano.wave=12`. Assim o vento aumenta aos poucos.
- Na pose parada, a onda aparece, mas não anda.

## Reflexo na água: `reflect=`

```
layer nome reflect=altura[,força]
```

O `reflect=` faz da camada um espelho d'água: ela mostra, de cabeça para baixo, tudo o que as camadas de trás pintam. A `altura` é o y da linha da água, e a `força` vai de 0 a 1 (sem ela, 0.6). Com o `wave=water` na mesma camada, o reflexo ondula:

<!-- gerar: img/11_lago.gif -->
```weasel
canvas 420 240
gradient ceu linear 0,0 0,140 : #27355f@0 #e08a6a@0.8 #ffd9a0@1
gradient lagoa linear 0,140 0,240 : #3a5580@0 #14204a@1

layer fundo
rect tudo 0,0 420,140 c=ceu
ellipse sol 300,104 20 c=#fff0c0

layer margem
shape serra c=#5b4a7a : 0,140! 0,96! 70,60 140,96 220,48 310,108 420,76! 420,140!
rect casa 130,108 36,32 c=#3a2f45
shape telha c=#6e3344 : 122,110! 148,88! 174,110!
rect janela 142,118 11,11 c=#ffd76a

layer lago reflect=140,0.65 wave=water,4,14
rect agua 0,140 420,100 c=lagoa

anim onda frames=20 fps=12 loop
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=RZHBboMwEETvfMWgXK1q1zbgRELKr2xhnaZyIDLQqn9fGRr1aHv2zex4kOlLFnhLsJ6qW5bxrtOKQTek-6SSQYZAhj3hgpPtXNPEK-GkFKSVK70FnGIcz0JX_p9Pcpvln1CmydiD4aRpAhUGe0terlxVSX40I27TOFdZhxXrNs67tbfH-NAPulWa0v25KJY5wREZJg9bHk8xRhroRXpIvumjWj7kqVg0Zyma5t1LJ7gciWqQObc1OjItgX05wVoyPsBxYYfdvWvrV4r6CDfIImB3SFxrnC10Jzb65s9z1fSxe7bqnPe4gK01zFSDfTAh1ODO7xcH81MmTQL2RRXAbJiPvcaulddepVdkjUmHtS-R6a1t8C1f2n_Lqtl4w_4Aym2Tv-r39FRq2v-lqmS6PzBPoyBmeejSW0J8Lj1bpHl-_gI&nome=guia-11-efeitos-7)

![Animação: um pôr do sol com montanhas e uma casinha de janela acesa; o lago embaixo mostra tudo de cabeça para baixo, ondulando](img/11_lago.gif)

- **Quem aparece:** só as camadas de trás do lago. O que vem depois dele no arquivo não é refletido. O fundo do `canvas` também não: pinte o céu numa camada.
- **Onde aparece:** só onde a camada pinta. Uma poça é uma `ellipse` numa camada com `reflect=`.
- Um reflexo não aparece dentro do outro.
- Num filme, a camada reflete as outras camadas do cenário, e não os atores.

**Cuidado:** no SVG, o `wave=` e o `reflect=` ficam de fora, com um aviso. No esqueleto do Godot (as peças separadas), a camada vira uma imagem por quadro, que pesa mais.

**Experimente:** troque `reflect=140,0.65` por `reflect=140,1`. O lago vira um espelho, e a cor da água some.

## Animar os efeitos com `key`

Para desfocar o fundo, clarear a tela num relâmpago ou deixar um personagem vermelho quando leva dano, anime a **camada**: a `key` usa o nome da camada, como usa o nome de uma forma ([capítulo 9](09-animacao.md#animar-formas-formapropriedadevalor)). Cada estrela abaixo está numa camada própria, e cada camada anima um efeito:

<!-- gerar: img/07_camadas.gif -a efeitos -s 0.75 -->
```weasel
canvas 480 370 bg=#2b2f45
palette ink=#14141c line=4

def estrela
shape s c=#ffd34d ink=line : 0,-38! 11,-12 38,-10! 17,8 25,36! 0,20 -25,36! -17,8 -38,-10! -11,-12
end

layer l1
use estrela 80,55
layer l2
use estrela 240,55
layer l3
use estrela 400,55
layer l4 glow=#ff6b4a,0
use estrela 80,175
layer l5 tint=#4a90d9,0
use estrela 240,175
layer l6
use estrela 400,175
layer l7
use estrela 80,295
layer l8
use estrela 240,295
layer l9
use estrela 400,295

layer rotulos
text t1 80,112 "opacity" size=15 bold align=center c=#d8dcef
text t2 240,112 "show" size=15 bold align=center c=#d8dcef
text t3 400,112 "blur" size=15 bold align=center c=#d8dcef
text t4 80,232 "glow" size=15 bold align=center c=#d8dcef
text t5 240,232 "tint" size=15 bold align=center c=#d8dcef
text t6 400,232 "brightness" size=15 bold align=center c=#d8dcef
text t7 80,352 "saturate" size=15 bold align=center c=#d8dcef
text t8 240,352 "contrast" size=15 bold align=center c=#d8dcef
text t9 400,352 "hue" size=15 bold align=center c=#d8dcef

anim efeitos frames=12 fps=6
key 0 l1.opacity=1 l2.show=1 l3.blur=0 l4.glow=0 l5.tint=0 l6.brightness=1 l7.saturate=1 l8.contrast=1 l9.hue=0
key 4 l2.show=0
key 8 l2.show=1
key 6 l1.opacity=0.15 l3.blur=6 l4.glow=24 l5.tint=0.8 l6.brightness=2 l7.saturate=0 l8.contrast=0.3 l9.hue=180
key 12 l1.opacity=1 l3.blur=0 l4.glow=0 l5.tint=0 l6.brightness=1 l7.saturate=1 l8.contrast=1 l9.hue=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=rVPLjqMwELzzFT3JFSy_ADOSP8ZAk6DxQITNzma_fmUTEpJcFmlvblWXq7rabszwyziQioIoKdQnfeQ172SeXIxF7xH64UsfmWSSNWD7AbVMkhY7QOcntCZxZ3NBcNDoY9e1QraRETrhE2iaCfUBjKUZ4yBUmjH6AaxMFfA8FcUH0JRTyG5FFpFs7csWXoJDmyTWXHECy5LZ4SoOiqZ5vkL8CeJyi4knTNItJuFkx59gv6ilSemrAivvrTn4fvD6KE1F2-qlNShueos3yQ1Yvorw6o6pt1s3YPV2awBv6DT62Y4u8fjbg2fRPONwGC-m6f31AK7_g5rlUI-2BWP706AbHDxOYX2tahvsbmS-jBPY7jz-7KGKZdhAre087aHKGIXgcAgr2cPMl6ACNaxoD7VYYgzUeupPZz-gc3suKINrkYeojJ8n43EPW0Xnkd6Mg5-M2-W-iu4j_Tz_o3Bihv4bsMPejw66yXyj04xDd3G6SL7wChQsI7dnoxlYTsIrCCdBwlI1BStJ_DcUbE7it6BgC_KIMHSXZI0kVIqsE4aqIucZNY168i6x1OohGeti64cSlt-NFHcjXD6cEPXihT95oU9eKBGrG6YWfcZfAvjvY_8F&nome=guia-11-efeitos-8)

![Nove estrelas amarelas, cada uma com um efeito que vai e volta: uma fica transparente, uma some e reaparece, uma desfoca, uma ganha brilho vermelho, uma fica azulada, uma fica clara, uma fica cinza, uma fica sem contraste e uma vira azul-clara](img/07_camadas.gif)

Os números vão de "normal", no quadro 0, até o valor do quadro 6, e voltam:

| Estrela | Normal | No quadro 6 | O que o número quer dizer |
|---|---|---|---|
| `opacity` | 1 | 0.15 | a transparência da camada inteira, de 0 (invisível) a 1 |
| `show` | 1 | 0 nos quadros 4 a 7 | aparece (1) ou some (0), **de uma vez** |
| `blur` | 0 | 6 | o desfoque, em pixels |
| `glow` | 0 | 24 | o raio do brilho, em pixels |
| `tint` | 0 | 0.8 | o quanto tinge com a cor, de 0 a 1 |
| `brightness` | 1 | 2 | o brilho: 1 = normal, 2 = o dobro |
| `saturate` | 1 | 0 | a saturação: 0 = cinza |
| `contrast` | 1 | 0.3 | o contraste: menos de 1 = mais apagado |
| `hue` | 0 | 180 | gira as cores, em graus |

Repare:

- `glow` e `tint` precisam de uma **cor**, e ela vem da linha `layer`: `layer l4 glow=#ff6b4a,0` diz a cor (vermelha) e começa sem brilho (raio 0). A `key` muda só o raio do `glow` e só o quanto do `tint`.
- `opacity` e `show` também valem numa forma só; os outros efeitos são só de camada.
- As `key` da camada também trocam a ordem das camadas (`above=` e `below=`, [capítulo 9](09-animacao.md#trocar-quem-fica-na-frente-above-e-below)).

**Experimente:** troque `l9.hue=180` por `l9.hue=90`. A estrela para no verde, em vez de ir até o azul.

**Cuidado:**
- Sem o `tint=cor,…` na linha `layer`, a `key` do `tint` não tem cor para pintar (aviso). Sem o `glow=` na linha, o brilho sai branco.
- Na `key`, os efeitos não têm as faixas da linha `layer` e não dão aviso. Não use números negativos no `brightness`, no `saturate` e no `contrast`.
- O `shadow=`, o `trail=` e as opções de luz da camada (`cast=`, `rim=`, `shade=`) não mudam com a `key`.

### Piscar de vermelho quando leva dano

Um uso clássico num jogo: o personagem pisca de vermelho quando apanha. Escreva a cor do `tint=` na camada com o quanto em **0** (invisível), e mude só o quanto com `key`:

<!-- gerar: img/08_dano.gif -a dano -->
```weasel
canvas 200 150 bg=#2b2f45
palette ink=#14141c line=3

bone corpo pivot=100,130

layer heroi tint=#ff2020,0
shape corpo c=#9be38c ink=line bone=corpo : 100,60 134,90 138,130! 62,130! 66,90
ellipse olhoE 90,92 3,5 c=ink bone=corpo
ellipse olhoD 110,92 3,5 c=ink bone=corpo

anim dano frames=12 fps=12 once
key 0 corpo=0,0,0 heroi.tint=0
key 2 corpo=-10,0,-8 heroi.tint=0.8
key 4 heroi.tint=0
key 6 heroi.tint=0.8
key 8 corpo=0,0,0 heroi.tint=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dY_LasMwEEX3-oop3iphRn5gBbRrP0RWx7WwIgnbBPL3RXYKDW1Wd3HPnOE6G292BYUI1CIMX6ZSgxqbVmQbeNsYfJxNRQ015CD4yKYWYkiRwaUlJ8j-ljZDiJJqFCLYOy8w8ZI8bD5uphpHhQolinWy-efKmUoPXPdu1xctFKc52gsUX4dAdSN1ib7Y36BTj-ykRsEh-LwypDClD9AotYJatuCMj_Mv3xP4DkSvSWGjv8KnjQnGxV55NaRgzHuk6FjMfAc8RhiUKPHYet634l6rR32iApz6J-Lc70zz96z7j-tfvvoG&nome=guia-11-efeitos-9)

![Um bichinho verde é empurrado para trás e pisca de vermelho duas vezes](img/08_dano.gif)

Repare:

- `heroi.tint=0.8` muda o **quanto** do tint da camada `heroi`. A cor (`#ff2020`) vem da linha `layer`.
- O corpo vai para trás e inclina (`corpo=-10,0,-8`) junto com o primeiro piscar, e volta no quadro 8.
- `once` faz a animação tocar uma vez só, como um golpe.

## Rastro: `trail=`

`trail=quadros,queda,cor` desenha, por trás da camada, os quadros **anteriores** da animação. Cada cópia é mais fraca que a anterior, e a cor, se você escrever, tinge as cópias.

<!-- gerar: img/08_rastro.gif -a gira -->
```weasel
canvas 300 220 bg=#14182a

bone braco pivot=150,110
ellipse centro 150,110 6 c=#3a4060

layer cometa trail=6,0.6
ellipse c 236,110 14 c=#9fd0ff emit=#9fd0ff,1 bone=braco

anim gira frames=24 fps=24
key 0 braco=0,0,0 ease=linear
key 24 braco=0,0,360
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=TY7RasQgFETf_YqBvEq5Givtgx9z416D1GgwsrB_X5Lusn0aZoYDJ3K984GZCNYSljVMxpkvy0otrQqWzrFhz_c2gvkkbQwpKSXvhyBKHb3hOcMjhmlmR56UKvyQjtg2GYzROZfgNX34Nww7-4sz7gS_041Sgmx5vIo2OB3C5aAU17xhzZ2ROm9yBOuQ9jPUjzxAf66BNGmC8CGh5Crcr9e6f_fs6Rc&nome=guia-11-efeitos-10)

![Um cometa azul que gira em círculo deixando um rastro que vai sumindo](img/08_rastro.gif)

Repare no `ease=linear` com a rotação de 0 a 360: o giro é constante, e o quadro 24 (360°) é igual ao 0. Assim o loop não tem emenda.

Os três números do `trail=`, comparados em duas bolas que vão e voltam:

<!-- gerar: img/08_rastro_cor.gif -a vai -->
```weasel
canvas 360 160 bg=#14182a

bone vaiA pivot=60,50
bone vaiB pivot=60,120

layer bolaA trail=3,0.5
ellipse a 60,50 12 c=#9fd0ff bone=vaiA
layer bolaB trail=10,0.8,#ff6ad5
ellipse b 60,120 12 c=#9fd0ff bone=vaiB

layer rotulos
text t1 180,20 "trail=3,0.5" size=13 align=center c=#d8dcef
text t2 180,90 "trail=10,0.8,#ff6ad5" size=13 align=center c=#d8dcef

anim vai frames=24 fps=12
key 0 vaiA=0 vaiB=0
key 12 vaiA=240 vaiB=240
key 24 vaiA=0 vaiB=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hZDLasMwEEX3-ooh3powM3aMs9Ai_pOxLQVRxTaSapp-ffGjeUChK8HRnDuX6WSYJUJRIVCF0F51RiXVLEq142BgFneByc1j0hXmJ3zQ5kmJUSkvdxOgHb1cIAVxXhc5Hk_KeO-maEBg9YEYOp2dbY_WwhKmlxUverPrhDke6zyztpL-mdPCtvHvoOa3SBjTpx-jSuYrQSKgGnNGOLxUO0B030ZTAeLdddCdGZIJS2hf952xu8ure364773-DVEyuNtyMLBBbiZqLsFOUROrD3MHXC-s16fRuDLiDXK5Yy63Dy7fp38A&nome=guia-11-efeitos-11)

![Duas bolas azuis vão para a direita e voltam: a de cima deixa três cópias curtas que somem rápido; a de baixo deixa um rastro longo cor-de-rosa](img/08_rastro_cor.gif)

Repare:

- O **primeiro número** é quantos quadros para trás aparecem, de 1 a 30: 3 dá um rastro curto, 10 um rastro longo.
- O **segundo** é a queda: quanto sobra de uma cópia para a próxima, de 0.05 a 0.95 (se não escrever, 0.5). Com 0.5, cada cópia tem metade da força da anterior e some rápido; com 0.8, sobra mais de cada uma.
- O **terceiro**, opcional, é a cor do rastro: a bola continua azul, só as cópias ficam rosa.
- `key 12 vaiA=240`, com um número só, move o osso 240 pixels para a direita ([capítulo 7](07-movimento.md#quantos-números-escrever)).

**Cuidado:** o rastro só aparece com uma animação tocando: na pose parada, não há quadros anteriores. Uma queda fora de 0.05 a 0.95 é cortada, com um aviso; um número de quadros fora de 1 a 30 dá erro.

## Partículas

```
emitter [nome] x,y [rate=…] [burst=…] [life=…] [speed=…] [angle=…] [spread=…]
        [gravity=…] [wind=…] [drag=…] [size=início,fim] [c=início,fim] [fadein=…] [shape=…] [area=…] [seed=…]
```

`emitter` solta **partículas**: fagulhas, fumaça, chuva, neve, bolhas, vaga-lumes. Cada partícula nasce no ponto do emissor, sai numa direção sorteada, vive um tempo e some, mudando de tamanho e de cor no caminho.

<!-- gerar: img/08_fogueira.gif -a queima -->
```weasel
canvas 320 260 bg=#14182a
finish game bloom=0.5 vignette=0.6
palette ink=#14141c line=4

layer chao
ellipse terra 160,232 120,16 c=#4a3d52

layer lenha
rect tora1 104,206 112,18 r=9 rot=-14 c=#7a4a2c ink=line
rect tora2 104,206 112,18 r=9 rot=14 c=#6a3f26 ink=line

layer fogo unlit
emitter fumaca 160,150 rate=5 life=2.4 speed=34 angle=-90 spread=24 wind=14 c=#6a6d8060,#6a6d8000 size=16,48 shape=soft seed=5
emitter chama 160,208 rate=40 life=0.8 speed=70 angle=-90 spread=30 gravity=-60 area=44,4 c=#ffd27a,#ff400000 size=24,4 shape=soft emit=#ff9a4a,0.6
emitter fagulha 160,200 rate=10 life=1.4 speed=100 angle=-90 spread=70 gravity=-20 drag=0.6 c=#ffe2a8,#ff800000 size=4,1 seed=2

ambient c=#3a4270 power=0.5
light fogueira point 160,186 c=#ff9a4a power=1.5 radius=220 glow=80 flicker=0.15

anim queima frames=24 fps=12
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZLRjuMgDEXf-QpL85pWhpA0feBj3MQkaAjJAmk1-_Urmkyn0u6-IfD1PVy7p3CnBLVCUC3CbTQfUstOkbAuuDTBSDPDzS_LbPDcwN2NgXNmg-dWrOTLGVz4fMq07MG7wEYL4emLI_QTLYK9d2tiyBwjgWyxUrUCqbCSLfTmQ1M9NOpb4jlMJCL3GfISSYJEXSlsQUpVyQ6iuUJcsjlJXcQX0qT6J0Kx_hGq_wl3XUu1Ve2P7nC3y7jAFrzLgmeXc7naZup3btkgRMpsGvDOslFnDWllHkytgcLo2ZyuCGmNTINRGh4uDC_Dduiwxeo4IUJyv9nIttIdpIlWNmmxGVLp17zs-4nmIzXsdneNuz2eu8P-gn_b1whjpLvLX-bUIlBkMlpXTxhrB3Wh6sNajfhCUeX1jaQglNoraarKwF-R0Lj56ZvqyEQeVPIVisR_YF3esBTCEGksy7RTsaKuUHVvVLqSeyZKCJpvjkMuxTVpdUFYlwfHsprCu3HKZYAbu0iwLi7kfWrd0b384xDIcwORBrcloxTC6JeH6RCsd_3ns59shKDgZvi1sZsJbKSZU5mpXZOR6g8&nome=guia-11-efeitos-12)

![Uma fogueira à noite: chamas subindo, fagulhas voando, fumaça indo para o lado e a lenha iluminada de laranja](img/08_fogueira.gif)

Repare:

- Três emissores fazem a fogueira: a fumaça, a chama e as fagulhas. Cada um tem a sua direção, a sua velocidade e as suas cores. As seções abaixo mostram cada opção sozinha.
- As partículas precisam de uma **animação tocando** (aqui, `anim queima`, sem `key`), como a chama que tremula do capítulo 10. Na pose parada, aparece um instante "congelado".
- O sorteio é **fixo**: a mesma animação sai sempre igual, e o loop fecha certinho, sem partículas sumindo ou aparecendo na emenda.
- O fogo está numa camada `unlit` (o fogo é a luz), e uma `light` com `flicker=` no meio dele ilumina a lenha ([capítulo 10](10-luz.md#chama-que-tremula-flicker)).
- A linha `finish` do começo faz o claro vazar num brilho e escurece as bordas. Ela está no [capítulo 12](12-acabamento.md#acabamentos-de-cinema-bloom-vignette-e-grain).

Os exemplos a seguir mudam uma opção de cada vez. Quase todos **não têm animação**: a imagem é aquele instante congelado da pose parada, que é ótimo para comparar. Cole qualquer um deles com uma linha `anim teste frames=24 fps=12` no fim para ver as partículas se mexendo.

### O formato: `shape=`

<!-- gerar: img/08_part_formas.png -->
```weasel
canvas 520 180 bg=#14182a

layer faiscas
emitter e1 52,120 rate=20 speed=70 spread=50 size=16,6 c=#ffd27a,#ff6a3d00 shape=dot
emitter e2 156,120 rate=20 speed=70 spread=50 size=16,6 c=#ffd27a,#ff6a3d00 shape=soft
emitter e3 260,120 rate=20 speed=70 spread=50 size=16,6 c=#ffd27a,#ff6a3d00 shape=square
emitter e4 364,120 rate=20 speed=70 spread=50 size=8,3 c=#ffd27a,#ff6a3d00 shape=streak
emitter e5 468,120 rate=20 speed=70 spread=50 size=16,6 c=#ffd27a,#ff6a3d00 shape=star

layer rotulos
text t1 52,168 "dot" size=13 align=center c=#d8dcef
text t2 156,168 "soft" size=13 align=center c=#d8dcef
text t3 260,168 "square" size=13 align=center c=#d8dcef
text t4 364,168 "streak" size=13 align=center c=#d8dcef
text t5 468,168 "star" size=13 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=rZG9bsMwDAZ3PwURrx70Yyla9DCsRKVGXTuVmCLp0xd2VLhT68EblzsQ9wWcPrGAUQKkE_By8a3spVPYNCM-KEPCoQQsDb0PzJSBJBjVSSUgI5NXAsqVKPrzcmTC6I2AMnyRl7azEHybUlRn7NqULOooBJRXvJKPM29SBdLYI6xlTr-0GpQVh2g_bphpE_egbb9L7Dr9l5cz4dvmNdBbd8jDjPlnwjzzbZxLw3Rn4Od-1sEpznyqMg04DpfJB5qWP4Jvo4uBUmXqPAu0BN5J1fortfbbydW4K7f22cnVeE8O83_UNw&nome=guia-11-efeitos-13)

![Cinco jatos de partículas amarelas subindo: bolinhas; bolinhas esfumaçadas; quadradinhos girados; riscos compridos; estrelinhas de quatro pontas](img/08_part_formas.png)

Repare:

- `dot` é uma bolinha lisa (se não escrever). `soft` é uma bolinha de borda esfumaçada, com o dobro do tamanho: boa para fumaça, neblina e chamas.
- `square` é um quadradinho, cada um girado de um jeito: confete, cinzas, pixels.
- `streak` é um **risco** na direção em que a partícula anda: chuva, faíscas rápidas. O comprimento é 4 vezes o `size=`; por isso ele tem um tamanho menor que os outros.
- `star` é uma estrelinha de quatro pontas: magia, brilho.

### A direção: `angle=` e `spread=`

<!-- gerar: img/08_part_direcao.png -->
```weasel
canvas 520 180 bg=#14182a

layer faiscas
emitter e1 52,90 rate=60 speed=60 spread=0 c=#9fd0ff
emitter e2 156,90 rate=60 speed=60 c=#9fd0ff
emitter e3 260,90 rate=60 speed=60 spread=360 c=#9fd0ff
emitter e4 364,90 rate=60 speed=60 angle=0 spread=20 c=#9fd0ff
emitter e5 468,90 rate=60 speed=60 angle=135 spread=20 c=#9fd0ff

layer rotulos
text t1 52,168 "spread=0" size=13 align=center c=#d8dcef
text t2 156,168 "(padrão: 40)" size=13 align=center c=#d8dcef
text t3 260,168 "spread=360" size=13 align=center c=#d8dcef
text t4 364,168 "angle=0" size=13 align=center c=#d8dcef
text t5 468,168 "angle=135" size=13 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdBNTsMwEIbhfU4xajYgsfC_XCQfZrDHUaSQVLZBtNfhKFwMNQ7QhVWy88LPfNLrcX7HDFow4JbBy-B6rrgV2HUTnilBxDF7zB29jqVQAuKgxdORQcJCzjDIJ6JQH4kwOAbe9ccYWIx_SADXpqkanyUIw-5NyLZTII1qOpyHidyvF02uQRl7h3Opmwe2UGkpb9OSu0IfBcpaiRsLh58sB8jj5XoFcBqH2Xmar7Pe9cEGT3GDtdQqH04Y0tfn8gyKPe7ktd3tsDR7p2u_1W7BdsJa7gZyqf-j3w&nome=guia-11-efeitos-14)

![Cinco emissores azuis: um solta tudo numa linha reta para cima; outro num leque estreito para cima; outro para todos os lados; outro para a direita; outro para baixo e para a esquerda](img/08_part_direcao.png)

Repare:

- `angle=` é para onde as partículas vão, em graus. Como no resto do Weasel, 0 = direita, 90 = baixo, 180 = esquerda e −90 = cima (se não escrever).
- `spread=` é o quanto essa direção pode variar, em graus, no total (de 0 a 360). Com 0, todas saem iguais, numa fila; com 40 (se não escrever), num leque; com 360, para todo lado, como uma explosão.
- As partículas de um mesmo emissor não andam todas na mesma velocidade: cada uma sorteia até 30% a mais ou a menos que o `speed=`. Por isso elas se espalham ao longo do caminho.

### As forças: `gravity=`, `wind=` e `drag=`

<!-- gerar: img/08_part_forcas.png -->
```weasel
canvas 520 200 bg=#14182a

layer faiscas
emitter e1 52,130 rate=60 speed=110 spread=10 life=1.2 c=#ffd27a
emitter e2 136,130 rate=60 speed=110 spread=10 life=1 c=#ffd27a gravity=200 angle=-70
emitter e3 260,130 rate=60 speed=40 spread=10 life=1.2 c=#ffd27a gravity=-150
emitter e4 364,130 rate=60 speed=110 spread=10 life=1.2 c=#ffd27a wind=150
emitter e5 468,130 rate=60 speed=110 spread=10 life=1.2 c=#ffd27a drag=3

layer rotulos
text t1 52,188 "nada" size=13 align=center c=#d8dcef
text t2 156,188 "gravity=200" size=13 align=center c=#d8dcef
text t3 260,188 "gravity=-150" size=13 align=center c=#d8dcef
text t4 364,188 "wind=150" size=13 align=center c=#d8dcef
text t5 468,188 "drag=3" size=13 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=nZHBboMwDEDvfIVVrusUJ0C5-GO8xKBILJ2StFv39VMEHUyaNtRbLu_ZebYcrpyg1Qq0UvAyUo0N9pqrauKbRBjYJ8upklefs0QQhFY_oVEQOQt1CtKbiCPE8orCjlDB5AchfNZgqR4Gp0-8CjSg6XYaVh7GyFefb1TW5DBOQseTWq0GdKd-sTZ_r_WtPWK7sTVguuaBX8K7D45-qFpouv4RlYs8krnfIZ7zZTqnKstHhjwfoe_hENjxAZL_FEIDPPkxkJVQRluqXe-sDAukAdtupjYxd8JL3y1cku2kl56FvhfaSS75CjkH-Y_7Ag&nome=guia-11-efeitos-15)

![Cinco jatos amarelos: um sobe reto; um sobe inclinado e cai de volta, como um chafariz; um começa devagar e acelera para cima; um sobe e entorta para a direita; um sobe só um pouquinho e para](img/08_part_forcas.png)

Repare:

- Sem forças, a partícula anda em linha reta, sempre na mesma velocidade (`speed=`, em pixels por segundo; se não escrever, 80).
- `gravity=200` puxa para **baixo**: a partícula sobe, perde força e cai, como a água de um chafariz. O número é em pixels por segundo, a cada segundo: quanto maior, mais forte o puxão.
- `gravity=-150`, negativo, puxa para **cima**: a partícula sai devagar (`speed=40`) e vai acelerando, como fogo e bolhas.
- `wind=150` empurra para a **direita** (negativo: para a esquerda), cada vez mais com o tempo.
- `drag=3` é a resistência do ar, de 0 a 100: a partícula sai rápida e vai **freando** até quase parar. É o que faz a fumaça parar no ar e se espalhar.

### Vida, tamanho e cor: `life=`, `size=` e `c=`

<!-- gerar: img/08_part_vida.png -->
```weasel
canvas 520 200 bg=#14182a

layer faiscas
emitter e1 52,150 rate=40 speed=80 life=0.4 c=#9fd0ff
emitter e2 156,150 rate=40 speed=80 life=1.6 c=#9fd0ff
emitter e3 260,150 rate=20 speed=80 size=2,16 c=#9fd0ff
emitter e4 364,150 rate=20 speed=80 size=16,2 c=#9fd0ff
emitter e5 468,150 rate=40 speed=80 c=#ffffff,#ff400000

layer rotulos
text t1 52,188 "life=0.4" size=13 align=center c=#d8dcef
text t2 156,188 "life=1.6" size=13 align=center c=#d8dcef
text t3 260,188 "size=2,16" size=13 align=center c=#d8dcef
text t4 364,188 "size=16,2" size=13 align=center c=#d8dcef
text t5 468,188 "c=#ffffff,#ff400000" size=12 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdDBTsQgEIDhe59islybZphSggceBumwIaldU9CoT29Q2vWAm879m5n83q3vLsFECIQIz1crpJKGXNct7pM3CC4m71LHLzFn3oAlTNTLCWFzma1CSK_MszUISwxscVDgrXgKM4ZwVwRy0g-YHHSLjUAa74z-sBS_2FIvm07BqNUDJ3VPLTeB0qb9prci_EwvQlBYZm-03fLbcktd5o8M-TeQMXDZg1zq0RHcEq-r9byWa96K2cyeQ4W10SHloE_KmqnII8tJWksdtJQ5SWusQhtx9iX0z5Jv&nome=guia-11-efeitos-16)

![Cinco jatos: um curtinho; um bem alto; um em que as bolinhas crescem enquanto sobem; um em que elas encolhem; e um em que nascem brancas e vão ficando vermelhas e transparentes](img/08_part_vida.png)

Repare:

- `life=` é quanto tempo cada partícula vive, em segundos: de 0.02 a 60 (se não escrever, 1). Cada uma varia até 25% para mais ou para menos. Com a mesma velocidade, vida curta é um jato baixo, e vida longa, um jato alto.
- `size=início,fim` é o **diâmetro**, em pixels, ao nascer e ao morrer (se não escrever, 4). `2,16` cresce (fumaça que se espalha); `16,2` encolhe (fagulha que apaga). Com um número só, o tamanho não muda.
- `c=início,fim` faz a mesma coisa com a cor. O fim `#ff400000` termina em `00`, transparente: a partícula some aos poucos, em vez de sumir de uma vez. Sem `c=`, as partículas saem na cor `ink` da `palette`.

### Mais de duas cores, e nascer aos poucos: `fadein=`

O `c=` aceita **até 8 cores**. A vida da partícula é dividida por igual entre elas: com três, a do meio aparece na metade. O fogo de verdade é assim: amarelo, laranja e, no fim, fumaça.

O `fadein=` faz a partícula **aparecer aos poucos**, em vez de surgir de uma vez. O número é a parte da vida em que ela aparece: `fadein=0.3` são os primeiros 30%.

<!-- gerar: img/11_part_cores.png -->
```weasel
canvas 480 220 bg=#14182a
layer fogo unlit
emitter duas 90,190 rate=30 life=1.2 speed=100 spread=26 size=30,16 c=#ffd84a,#40404a00 shape=soft area=20,4
emitter tres 240,190 rate=30 life=1.2 speed=100 spread=26 size=30,16 c=#ffe27a,#ff6a1c,#50505a00 shape=soft area=20,4
emitter suave 390,190 rate=30 life=1.2 speed=100 spread=26 size=30,16 c=#ffe27a,#ff6a1c,#50505a00 shape=soft area=20,4 fadein=0.35
layer letras
text t1 90,214 "duas cores" size=13 c=#e8e4f4 align=center
text t2 240,214 "três cores" size=13 c=#e8e4f4 align=center
text t3 390,214 "fadein=0.35" size=13 c=#e8e4f4 align=center
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=vZBBaoRAEEX3nqIYt81Q3ZZGF32YilabBqPSXQ5JjjTXmIsFzRCyG0Ig-_94n9fzfOEM1CI4h_A8-tKSbR0XE79LgrCMC2zzFLWQ16gqCYaNM3RobIeQWMVXCFMM4u3ZQV5FBm8RIa9JePCugRw_9pGxDfS-DGFoiU1JSEi8D194FZ-XoMBJ2Ds09C3TJBkc_cEm7olNGULDtjdljTXWD61544tA1f2PFgIPEmeP56q-Z59EE-dC5U1B7V7bWYLTkb5fkuTTl9BWu01aoUDAUxxn38usku6oO9odrKbb9XdwdRQ44B8PH8Gf&nome=guia-11-efeitos-17)

![Três labaredas: a de duas cores, amarela que some; a de três, amarela, laranja e fumaça; e a com fadein, que começa mais fraca embaixo](img/11_part_cores.png)

### Onde nascem: `area=`, e o sorteio: `seed=`

<!-- gerar: img/08_part_area.png -->
```weasel
canvas 520 200 bg=#14182a

layer faiscas
emitter e1 52,150 rate=40 speed=60 spread=10 c=#ffd27a
emitter e2 156,150 rate=40 speed=60 spread=10 c=#ffd27a area=80,0
emitter e3 260,130 rate=40 speed=60 spread=10 c=#ffd27a area=80,60
emitter e4 364,150 rate=10 speed=60 c=#ffd27a size=6
emitter e5 468,150 rate=10 speed=60 c=#ffd27a size=6 seed=2

layer rotulos
text t1 52,188 "sem area" size=13 align=center c=#d8dcef
text t2 156,188 "area=80,0" size=13 align=center c=#d8dcef
text t3 260,188 "area=80,60" size=13 align=center c=#d8dcef
text t4 364,188 "seed=1 (padrão)" size=13 align=center c=#d8dcef
text t5 468,188 "seed=2" size=13 align=center c=#d8dcef
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lZBBbsMgEEX3PsUo3rSSF4CBspnDTGEcWXLsCGjV5jo5Si9WuabBu7o7JPTefD1P8zslMEqAEgJez9hKLZ2ippnokyMMNCZPqeHLmDNHYAlGddIIiJQZtYB0ZQ5o10dkCigFeGyHIagXqpgCaexhDigyoROdqIYelBWd7P9psDuFht7qOkLuFBVM443RVsiAtu4YBGn9UL_t4pLfpiU1mT8y5C2cc3BKfPmZd9ow2QNN43lGz_N60WMbXPA8FLCkW8lHloNoabZH7VG2xNoGc0AJT1cK8eu-PB80lHIPg_qL-wY&nome=guia-11-efeitos-18)

![Cinco emissores amarelos: um solta tudo de um ponto; um de uma faixa larga; um de um retângulo; e os dois últimos, iguais no código, com as bolinhas em lugares diferentes](img/08_part_area.png)

Repare:

- Sem `area=`, todas as partículas nascem **no mesmo ponto**.
- `area=80,0` espalha o nascimento numa **linha** de 80 pixels de largura (0 de altura), com o ponto do emissor no meio. É assim que se faz chuva no céu inteiro: `area=1000,0` em cima da tela.
- `area=80,60` espalha num **retângulo** de 80 × 60: bom para vaga-lumes, poeira no ar, bolhas num aquário. Com um número só (`area=80`), o retângulo é um quadrado.
- Os dois últimos são iguais, menos o `seed=`. O `seed=` é o "número da sorte" do sorteio: com outro número, as partículas saem em outros lugares. Use quando tiver dois emissores iguais lado a lado (duas tochas): senão, as partículas dos dois saem iguaizinhas.

### Uma rajada só: `burst=`

`rate=` é um **fluxo**: partículas nascendo sem parar, tantas por segundo (de 0 a 2000; se não escrever, 20). `burst=` é uma **rajada**: várias de uma vez, no começo de cada volta da animação. Como isso acontece no tempo, este exemplo é uma animação:

<!-- gerar: img/08_rajada.gif -a solta -->
```weasel
canvas 320 180 bg=#14182a

layer faiscas
emitter fluxo 80,90 rate=20 speed=60 spread=360 c=#9fd0ff,#9fd0ff00 size=6,2
emitter rajada 240,90 rate=0 burst=20 speed=60 spread=360 c=#ffd27a,#ffd27a00 size=6,2

layer rotulos
text t1 80,166 "rate=20" size=13 align=center c=#d8dcef
text t2 240,166 "rate=0 burst=20" size=13 align=center c=#d8dcef

anim solta frames=18 fps=12
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hY4xbsMwDEV3nYKIVw-UHKjKwMMwEhWokO1Akos0pw_cCnWndvrk8B6e5-WDK0wGQTuE640GfdbOsFKZP6VA5FQ9VyVzam3_8_ZYweF4QSjchAxCvYsEsvtRhANNFsHTcIkBYxz7IkJNTyE7mh9Z4XcODOZ86BCuW6ntD22Mwbzx2Pe3tieXtW15rarJo0HTe6y2Fk499_QN6Ak4p9tCXpa9xdMQXPASO2e-sg7wCPtXoHhJM9Q1N4ZYeJZK2kG8V9LmBQ&nome=guia-11-efeitos-19)

![À esquerda, bolinhas azuis saem sem parar para todos os lados; à direita, vinte bolinhas amarelas estouram juntas num anel que cresce e some, e o estouro se repete](img/08_rajada.gif)

Repare:

- O `rajada` tem `rate=0`. Isso é importante: o `rate=` vale 20 mesmo quando você não escreve, então um emissor só com `burst=20` solta a rajada **e** o fluxo.
- A rajada acontece no quadro 0 de cada volta. A animação tem 18 quadros (1,5 segundo), então o estouro se repete a cada 1,5 segundo.
- Para um estouro que acontece uma vez só (um pulo, uma explosão), use uma animação com `once`.

**Experimente:** apague o `rate=0` do emissor `rajada`. Ele passa a soltar também o fluxo de 20 por segundo, e a rajada fica escondida no meio das outras bolinhas.

### Partículas presas a um osso: `bone=`

Com `bone=`, o emissor **anda com o osso**. Mas cada partícula, depois que nasce, segue sozinha: ela não volta com o osso. Por isso a fumaça de um foguete fica para trás, desenhando o caminho:

<!-- gerar: img/08_foguete.gif -a gira -->
```weasel
canvas 300 220 bg=#14182a
palette ink=#14141c line=3

bone voo pivot=150,110

layer fumaca
emitter rastro 176,24 rate=20 life=1.2 speed=8 spread=360 size=6,18 c=#c8cce0a0,#c8cce000 shape=soft bone=voo

layer nave
shape foguete c=#e8504a ink=line bone=voo : 124,24! 138,14 176,14! 176,34! 138,34

anim gira frames=24 fps=12
key 0 voo=0,0,0 ease=linear
key 24 voo=0,0,-360
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PVBBbsMwDLv7FRp69QbJdtNggB6jukpmNIkD2w3QvX5I0PUmkaBIKsqySQWPCM4hXEc-UaDeiVll0tYU0nI_sEARprQoe2OueVHYcoY1bbkxndESoTGTPLXA8JglitE5taYFitRWMtClsy5AkabsEKY0KNOXg7qq3riHuhaVG_sOoaZf5c5SD5FPsY9RUdC-JkSoP7Iq1zw02JPwlvO_9yKbmoOHIY8Pbbrf0P6MQY4qe4W3Cr6BXLAufAD53lI4UtK-XjrrX7APxsiSZhhTERiKzFrZBRjWyuTMXZ-A-zcYLVoElaqHjZSDc-FNfvoO_wA&nome=guia-11-efeitos-20)

![Um foguetinho vermelho dá voltas num círculo e deixa uma trilha de fumaça cinza, que vai engrossando e sumindo](img/08_foguete.gif)

Repare:

- O osso `voo` gira em volta do meio do canvas (`pivot=150,110`). O foguete e o emissor estão no alto, a uns 85 pixels do pivô, então dão voltas num círculo.
- O bico do foguete foi desenhado para a esquerda. Por isso o giro é negativo (`-360`, anti-horário): assim ele anda de bico para a frente.
- O emissor fica no ponto `176,24`, a traseira do foguete: a fumaça sai de trás. Ele tem `speed=8` e `spread=360`: a fumaça quase não anda sozinha. Quem desenha o círculo é o foguete andando.
- As bolinhas nascem pequenas e meio transparentes (`a0` no fim da cor) e terminam grandes e invisíveis (`00`). Por isso a trilha engrossa e some.

**Experimente:** troque para `speed=40 angle=90` (para baixo). A fumaça passa a cair do foguete, como de um avião em pane.

### Mais sobre o `emitter`

- O nome é opcional: `emitter 160,200 rate=10` também vale. Com nome, a `key` pode mostrar e esconder o emissor (`key 10 fumaca.show=0`).
- `opacity=` deixa todas as partículas mais transparentes, e `hidden` e `lock` valem como nas formas ([capítulo 4](04-camadas.md#travar-no-editor-lock)).
- `emit=cor,força` no emissor faz as partículas brilharem e ignorarem a luz, como numa forma ([capítulo 10](10-luz.md#coisas-que-brilham-emit)). Sem `emit=` e fora de uma camada `unlit`, cada partícula recebe a luz do ponto onde está.
- Na pose parada, o instante congelado é o de 1,25 vez o `life=` depois do começo (só com `burst=`, 0,35 vez). Num filme, as partículas andam com o tempo do filme.
- Numa animação em loop, o `rate=` se ajusta para dar um número inteiro de partículas por volta: é isso que fecha o loop sem pulo.

**Cuidado:** com `rate=0` e sem `burst=`, o emissor não solta nada, e o Weasel avisa. O `c=` só aceita uma cor `#hex` (ou um nome da `palette` que guarde uma).

### Opções do `emitter`

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `x,y` | onde as partículas nascem | dois números, em pixels | obrigatório |
| `rate=` | quantas nascem por segundo | de 0 a 2000 | 20 |
| `burst=` | uma rajada no começo de cada volta | de 0 a 5000 | 0 |
| `life=` | quanto tempo cada uma vive (±25%) | de 0.02 a 60, em segundos | 1 |
| `speed=` | a velocidade ao nascer (±30%) | 0 ou mais, em pixels por segundo | 80 |
| `angle=` | a direção | graus: 0 = direita, −90 = para cima | −90 |
| `spread=` | a abertura em volta do `angle=` | de 0 a 360, em graus | 40 |
| `gravity=` | puxa para baixo (negativo: para cima) | pixels por segundo, a cada segundo | 0 |
| `wind=` | puxa para a direita (negativo: para a esquerda) | pixels por segundo, a cada segundo | 0 |
| `drag=` | freia com o tempo | de 0 a 100 | 0 |
| `size=início,fim` | o diâmetro | um ou dois números, em pixels | 4 |
| `c=início,fim` | a cor, do nascer ao morrer | de uma a 8 cores `#hex` | a cor `ink` |
| `fadein=` | aparece aos poucos no começo da vida | de 0 a 1 (a parte da vida) | 0 (de uma vez) |
| `shape=` | o formato | `dot`, `soft`, `square`, `streak` ou `star` | `dot` |
| `area=largura,altura` | o retângulo onde nascem | um ou dois números, em pixels | 0 (um ponto) |
| `seed=` | troca o sorteio | qualquer número | 1 |
| `bone=` | o emissor anda com o osso | o nome de um osso | parado |
| `emit=cor,força` | as partículas brilham e ignoram a luz | como nas formas | — |

A ficha completa está na [referência do `emitter`](20-referencia.md#emitter).

## Juntando tudo

O caldeirão de uma bruxa ferve no escuro. A poção muda de cor e pulsa, as bolhas sobem, o vapor sai borrado, estrelinhas piscam no ar e um astro mágico dá voltas, deixando um rastro.

<!-- gerar: img/11_caldeirao.gif -a ferve -s 0.75 -->
```weasel
canvas 360 300 bg=#141224
palette ink=#14141c line=4 ferro=#3a3a48 madeira=#8a5a3c

layer fundo shade=0
rect parede -10,-10 380,262 c=#4a4360
rect chao -10,252 380,60 c=#2a2436

layer placa unlit shadow=#000000a0,5,5,3
rect tabua 22,26 104,38 r=6 c=#7a5234 ink=line
text nome 74,52 "POÇÕES" size=18 bold align=center c=#f4e6c8

layer fogo unlit
emitter chama 180,252 rate=40 life=0.6 speed=60 spread=30 gravity=-60 area=80,4 c=#ffd27a,#ff400000 size=20,4 shape=soft emit=#ff9a4a,0.6

layer caldeirao
rect pe1 128,226 14,28 r=4 c=ferro ink=line
rect pe2 218,226 14,28 r=4 c=ferro ink=line
ellipse panela 180,200 78,50 c=ferro ink=line
rect boca 96,158 168,18 r=9 c=#4a4a5a ink=line

layer pocao glow=#7dff6a,8,2
ellipse liquido 180,160 72,8 c=#5fd35a
emitter bolha 180,160 rate=8 life=1.2 speed=24 spread=20 gravity=-30 area=110,4 size=5,10 c=#9dff8a,#9dff8a00 seed=3

layer vapor blur=3
emitter fumaca 180,146 rate=6 life=2.4 speed=26 spread=20 wind=12 size=20,60 c=#c8cce060,#c8cce000 shape=soft seed=5

layer magia unlit
emitter brilho 180,110 rate=6 life=1.6 speed=10 spread=360 area=150,70 size=8,2 c=#fff6a0,#fff6a000 shape=star emit=#fff6a0,0.6 seed=7

bone orbita pivot=180,150
layer estrela unlit trail=8,0.7,#c9a0ff
ellipse astro 180,76 8 c=#ffe27a emit=#ffe27a,1 bone=orbita

ambient c=#5a5080 power=0.55
light fogueira point 180,250 c=#ff9a4a power=1.6 radius=220 flicker=0.2

anim ferve frames=48 fps=12
key 0 pocao.hue=0 pocao.glow=8 orbita=0,0,0 ease=linear
key 24 pocao.glow=22
key 48 pocao.hue=360 orbita=0,0,360
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hVRLjus2ENzrFI3nLccgKYqiF1xm_R6QE7Slpk0MLSoU7cnkAjlBTvQuFpCS5UmAINroV6qu7qrWgNMDF2g1h5ZzOF_sQSghpWpmDJQzgZ_e6zMlBgh-IqvAUUrRHlpsURm44Ug-oT0Y7LAdmibgJyVw92mMsFxxJMubREOGGRONBG-CszfBoTWcSS1hsAeFqtUbarhirBjZyYrRvEAkStXqJ_sccEC4T8HnWiN-2AOvB3LWsY61K1nG8x1BSiY1CK5YayBZXfh67GSranulrSbT7xmmeCPoFeskfPvx_eefP__65ddvsPg_yAoD5xhGwOAvkx1oypQKj1OkB7N3HS9xldXQzeeKueINQZi1oYSZrOIQvCPLjxqWmWi0msMyJ8LRthwuCR8-f9o3zQEToTWcqVrLjbJHdnBO1V5XZbK8Xa44k12iy1AKF-wJFTJ-3Gc2YKhOxc0NEiCkYbKMRjFZJlOqVHdfc9mwEqT4XyyF4OeFYMaJwtYz59Ab1vH_YD7HAeGkmegMCG2YKNSnLRPY4Qv-dD4OGOESiuP96JxGZpjcSwf_292PsdYWmkMvmSlsnRvbDndTzjFccQdVU8zqiTjKzROpnp7IL560mydC1LEXAzomakRPo3MG2XYu9hSa9qn8gXNMcA73ZNtdiLvfSpKrEqVXJXpVIo_qqUR_UfLhp9EKuXu_rsdghoG45my7KtVfkahCuqeQG148_iul5-TDdRub4P_QIfaUildKn9EUHWf9FkTD5JpSp5Gz7fwSkjHt2ayIGv_C2zfNOU4EMZ19Rpj9I2ZbpXR800xLTiVT68rnhD5Yw_ixZ4fhhNy5PQG45LQ20mswqyCSPe61yw0TUCratWLT4O3saco1Kdhxw2GOH5QsP3ZdE_zlmstq38v6wBz9lLeF5it_WbXtizKthKO_L1ZKDi744b0SyabByd_K3_NB4BLeaLHKgJsXK2TzTp_A13Qfr3eyz-uadLONxnLGGQfChepSYKrfSfUVLFcyZb6wFb--ULSa_w0&nome=guia-11-efeitos-21)

![Um caldeirão de ferro sobre o fogo, num quarto escuro com uma placa escrita POÇÕES; a poção dentro dele muda de verde para azul, roxo, rosa e volta, com um brilho verde que cresce e diminui; bolhas e vapor sobem, estrelinhas piscam, e um astro amarelo dá voltas em volta do caldeirão deixando um rastro lilás](img/11_caldeirao.gif)

- **A poção** é uma camada com `glow=`. A `key` gira o `hue` de 0 a 360 em 4 segundos (as cores dão a volta inteira) e faz o raio do brilho crescer até o quadro 24 e voltar. O `hue` gira as cores das formas e das bolhas da camada; o brilho fica verde.
- **As bolhas** estão na camada da poção: mudam de cor com ela. Sobem com a gravidade negativa e nascem espalhadas pela boca do caldeirão (`area=110,4`).
- **O vapor** é feito de bolinhas `soft` grandes e transparentes, numa camada com `blur=3`, e o `wind=` leva para a direita.
- **As estrelinhas** nascem num retângulo grande (`area=150,70`), quase paradas, e brilham com `emit=`.
- **O astro** gira com o osso `orbita`, numa camada com `trail=8,0.7,#c9a0ff`: o rastro lilás mostra o caminho.
- **A placa** tem uma `shadow=` deslocada, e **o fogo** embaixo é um emissor com uma `light` que tremula (capítulo 10).

**Experimente:** na linha `layer vapor`, troque `blur=3` por `blur=0`. O vapor vira um monte de bolinhas: o desfoque é o que as junta numa nuvem.

## Resumo

- As opções de efeito da `layer` tratam a camada como uma imagem: `blur=` desfoca, `glow=` brilha em volta, `shadow=` faz uma sombra deslocada, e `tint=`, `brightness=`, `saturate=`, `contrast=` e `hue=` mudam as cores.
- O `outline=` faz uma linha por fora de tudo o que a camada pinta; no `finish`, em volta do desenho inteiro.
- O `dissolve=` faz a camada sumir em manchas com a borda acesa, de 0 a 1.
- O `wave=` entorta a camada em ondas (`water`, `flag` ou `heat`), e o `reflect=` mostra nela o que está atrás, de cabeça para baixo.
- A `key` anima os efeitos pelo nome da camada (`key 6 fundo.blur=4`); a cor do `glow` e do `tint` vem da linha `layer`.
- `trail=` deixa as poses anteriores pintadas atrás da camada, cada uma mais fraca.
- `emitter` solta partículas: `rate=` e `burst=` dizem quantas, `life=`, `speed=`, `angle=` e `spread=` dizem como saem, `gravity=`, `wind=` e `drag=` mudam o caminho, e `size=`, `c=` e `shape=` mudam a aparência.
- As partículas precisam de uma animação tocando; o sorteio é fixo, e `seed=` troca o sorteio.

[← Luz e sombra](10-luz.md) · [Índice](README.md) · [Próximo: Acabamento →](12-acabamento.md)
