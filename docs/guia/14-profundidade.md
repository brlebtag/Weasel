# 14. Profundidade (2.5D)

[← Estilos de arte](13-estilos.md) · [Índice](README.md) · [Próximo: Jogo: o personagem no Godot →](15-jogo-personagem.md)

O Weasel continua desenhando no plano, mas cada forma pode ter profundidade: ir para perto ou para longe, girar como uma carta, ter espessura, deitar como um chão. É o truque do **2.5D**: peças chatas, arrumadas em 3D. Dá para fazer uma carta que vira, uma cabeça que olha para os lados, uma estrada que some no horizonte e um mapa isométrico. Se você não usa estas opções, o desenho fica igual. Você precisa dos capítulos 1 a 9. A parte do fim, sobre o filme, usa o capítulo 18.

## Os três eixos e os dois giros

- **x** vai para a direita e **y** para baixo, como sempre.
- **z** sai da tela, na sua direção: `z=40` está 40 pixels **mais perto** de você; `z=-40`, mais longe.
- `yaw=` gira em volta de um eixo vertical, como uma porta. Positivo: a frente vira para a direita.
- `pitch=` gira em volta de um eixo deitado. Positivo: a parte de cima vai para longe.

Os giros são em graus. O `z=`, o `yaw=` e o `pitch=` valem em todas as formas: `shape`, `ellipse`, `rect`, `stroke`, `line` e `text`.

## Perto ou longe: `z=` e `zsort`

Sem `zsort`, as formas são pintadas **na ordem do código**: a forma que vem depois cobre as de antes, mesmo com `z=`. Com `zsort` na camada, o Weasel pinta de longe para perto, e o `z=` decide.

<!-- gerar: img/11_zsort.png -->
```weasel
canvas 640 300 bg=#f4efe6
palette ink=#1c1f2b line=4

layer sem
ellipse perto1 130,130 70 c=#e94f37 ink=line z=40
ellipse meio1 180,160 70 c=#ffd23f ink=line z=0
ellipse longe1 230,190 70 c=#2e86ab ink=line z=-40

layer com zsort
ellipse perto2 410,130 70 c=#e94f37 ink=line z=40
ellipse meio2 460,160 70 c=#ffd23f ink=line z=0
ellipse longe2 510,190 70 c=#2e86ab ink=line z=-40

layer nomes
text t1 180,290 "sem zsort" size=22 align=center c=ink
text t2 460,290 "com zsort" size=22 align=center c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ldDBbsMgDIDhO09hNddOMobR5sDDEGoiVEKigKotT1-lbbruMq13f_Db3uWLK2A0gkKErrdN0BzYiMklrpUh5rNtpJeBOkgxs9VCJPfNMxQeBKcUp8Iw8VxHCVLhXiqEA4K3Dbc6qMPthVXCYjU-xcBxBUfcS7OBEE6kwiv4mU9j7lkCrT-0GyA-Gte9gg-NW58fB1jKONfflQRavlVJoM1blQSf8t-VeRy4iMpfFer9HtQi7Ao_4ndQ4sKWCFyKfbaec12XszGfH-weeGPPnf9iVw&nome=guia-14-profundidade-1)

![Dois grupos de três círculos: à esquerda o azul fica por cima de todos; à direita o vermelho fica por cima](img/11_zsort.png)

Repare:

- Nos dois grupos, o código é igual: o vermelho (`z=40`, perto) vem primeiro e o azul (`z=-40`, longe) por último.
- **sem zsort:** o azul é pintado por último e cobre os outros, mesmo estando longe.
- **com zsort:** o vermelho, o mais perto, fica por cima.
- Sem nenhum giro, o `z=` não muda o tamanho nem o lugar das formas: só a ordem, e só com `zsort`. O `zsort` refaz a ordem a cada quadro, então ela muda quando as formas giram.

**Experimente:** no grupo da direita, troque `z=40` do vermelho por `z=-80`. Ele vai para trás de todos.

## Girar uma forma: `yaw=` e `pitch=`

Numa forma, o giro acontece em volta do meio dela:

<!-- gerar: img/11_giro.png -->
```weasel
canvas 720 300 bg=#f4efe6
palette ink=#1c1f2b line=5 carta=#e94f37

rect parada 40,60 160,190 r=14 c=carta ink=line
rect deitada 280,60 160,190 r=14 c=carta ink=line pitch=55
rect virada 520,60 160,190 r=14 c=carta ink=line yaw=50

text t1 120,290 "parada" size=22 align=center c=ink
text t2 360,290 "pitch=55" size=22 align=center c=ink
text t3 600,290 "yaw=50" size=22 align=center c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jc69jsIwEATg3k8xIm2KtRObS7EPs5gNZxFZUVhxP0-PSEJ7Rz_fzGSpd7nhGAgdEU4XbsZeR01ulknNFKVeufHZj-GEqVTliCyLCTc69GN3dG7RbJhlkbOgpzYRfKLWD4SFfY_Ma34tehZs-bMWe4Lw8b_AXCx_cowbvZd1KoY35I98cSTnTL8N5uEDtWEgHLa_B9zKr3IIkKlcKmetpgsyl3rdTUCXXma_8YbqkGhX24W_zAM&nome=guia-14-profundidade-2)

![Três cartas vermelhas: uma parada, uma deitada para trás (mais estreita em cima) e uma virada de lado (mais estreita à direita)](img/11_giro.png)

- O lado que vai para longe fica **menor**: é a **perspectiva**.
- A forma que vira de lado fica **mais escura**, como uma carta que sai da luz.

**Experimente:** troque `yaw=50` por `yaw=-50`. A carta vira para o outro lado: agora é a esquerda que fica menor.

No editor, as alças de uma forma girada ficam onde ela aparece na tela, e arrastar muda o número certo no código ([capítulo 23](23-editor.md#formas-em-3d)).

### Perto ou longe do olho: `persp=`

A perspectiva depende de **onde está o seu olho**. Olho perto da carta (um número pequeno) deforma muito, como uma foto tirada bem de perto. Olho longe deforma pouco. As três cartas abaixo têm o mesmo `yaw=50`:

<!-- gerar: img/11_persp.png -->
```weasel
canvas 720 300 bg=#f4efe6
palette ink=#1c1f2b line=5 carta=#e94f37

rect perto 40,60 160,190 r=14 c=carta ink=line yaw=50 persp=300
rect normal 280,60 160,190 r=14 c=carta ink=line yaw=50
rect plana 520,60 160,190 r=14 c=carta ink=line yaw=50 persp=0

text t1 120,290 "persp=300" size=22 align=center c=ink
text t2 360,290 "sem persp=" size=22 align=center c=ink
text t3 600,290 "persp=0" size=22 align=center c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lc5BbsIwEIXhvU_xRLZZjO3ENIs5zGBNkIUxkWNB29NX0KgSG0T3871_opSrrNg7gifC4cjdPOiswSyStTVFKifubLSzOyCnojwiSm3CnU7D7PfGVI0Ni9Z2wUB9INhAvZ0Ile2AyI_zx87d40tuPNIdrAt7ol9fLvUsGe7j7YWtm6UIRvffMBnT9LOhWVhHvZsIu7-XdljTt7JzkJyOhaOWphWRUzltzMGHja163kbfcB6BnnIvYz8&nome=guia-14-profundidade-3)

![Três cartas viradas do mesmo jeito: a primeira bem deformada, com a esquerda grande e a direita pequena; a do meio um pouco; a última só mais estreita, sem ficar menor de um lado](img/11_persp.png)

- `persp=300`: o olho está a 300 pixels da carta. O lado que vem para perto (a esquerda) **cresce**, e o que vai para longe encolhe bastante.
- Sem `persp=`, o olho fica no dobro do lado maior do desenho: aqui, 1440 pixels (2 × 720). Uma deformação suave.
- `persp=0` tira a perspectiva: a carta só fica mais estreita, com os dois lados da mesma altura. Serve para desenho técnico e jogos de estilo plano.

### Mais escuro de lado: `shade=`

O `shade=` da **camada** diz quanto uma forma virada escurece. Cada carta abaixo está numa camada diferente, todas com `yaw=60`:

<!-- gerar: img/11_shade.png -->
```weasel
canvas 720 300 bg=#f4efe6
palette ink=#1c1f2b line=5 carta=#e94f37

layer sem shade=0
rect c1 40,60 160,190 r=14 c=carta ink=line yaw=60
layer meio
rect c2 280,60 160,190 r=14 c=carta ink=line yaw=60
layer forte shade=1.5
rect c3 520,60 160,190 r=14 c=carta ink=line yaw=60

layer nomes
text t1 120,290 "shade=0" size=22 align=center c=ink
text t2 360,290 "sem shade= (0.5)" size=22 align=center c=ink
text t3 600,290 "shade=1.5" size=22 align=center c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ldBNTsMwEIbhfU7xqdmAFEVjO3bJYg7jmkmxmjiVY9GW0yMqg8QGlQM87_wEn979hr0mGCIcjtxOg0zimrOfpRRBTCduVVCTPmCOSdgi-Fw8tzIOk9k3zexvkrHJgu3NvwpTkyUUBIWBOkdQjjo1EjKrAYHv-p79yuHmL-yoRhaJa9Ua-uW_fFpzkbqF6m0tGVj9eKmm0rrI1hS5FhQFpanTI2FXL9xhix_CWsPP8Zg4SCqSETimU0Uaxn2jn9fgiXr7_IA2cPRrpOrtX-wT&nome=guia-14-profundidade-4)

![Três cartas viradas: a primeira com o vermelho original, a do meio um pouco mais escura e a última quase marrom](img/11_shade.png)

- O escuro aumenta quanto mais a carta vira: de frente, nada; de lado (`yaw=90`), o máximo.
- `shade=` vai de 0 (não escurece) a 2 (escurece muito). Se não escrever, 0.5.
- É o mesmo `shade=` que controla o claro e o escuro da luz ([capítulo 10](10-luz.md#claro-e-escuro-shade)).

## Espessura: `thick=` e `thickc=`

`thick=` dá espessura: a forma vira um bloco, que vai **para trás** dela. A frente fica onde a forma foi desenhada. Os lados ganham a cor da forma um pouco mais escura; `thickc=` escolhe outra cor. Os dois blocos abaixo têm 60 pixels de espessura e o mesmo giro:

<!-- gerar: img/11_thickc.png -->
```weasel
canvas 560 300 bg=#f4efe6
palette ink=#1c1f2b line=4 caixa=#2e86ab

rect bloco1 70,70 140,140 c=caixa ink=line thick=60 yaw=35 pitch=-25
rect bloco2 350,70 140,140 c=caixa ink=line thick=60 yaw=35 pitch=-25 thickc=#ffd23f

text t1 140,285 "thick=60" size=22 align=center c=ink
text t2 420,285 "thick=60 thickc=#ffd23f" size=22 align=center c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=nczBbsIwEIThu59iRK4g2Rs7cNmHcbZrsBIZBKuW9ukRKUgVhx44z_yf5PaZL0iDR-89xj13JWrRwZ3yrGaK2ibugoRCI-balCMk12vmjnQ35NG5s4phnI9yDNj69dYjRL8O0UN4uS7GvYUdqkw8eHznL-4TTtXkwBtKfxBCn95UfhfhrpQP6otzpleDhYWiXcLqma5wqT_KRMhz3TcWbaZnCNc2PSpCpJfqxf8PuQE&nome=guia-14-profundidade-5)

![Dois blocos azuis vistos de lado e de cima: o primeiro com os lados num azul mais escuro, o segundo com os lados amarelos](img/11_thickc.png)

- `yaw=35 pitch=-25`: o bloco está virado para o lado, com a parte de cima mais perto de você. Assim os lados aparecem.
- Os lados não ficam todos iguais: o de cima é mais claro que o da esquerda, porque a luz vem de cima, à esquerda.
- `thick=` vai de 0 a 10000 e só vale nas formas fechadas (`shape`, `ellipse`, `rect`).

**Experimente:** troque `thick=60` do primeiro bloco por `thick=10`. Ele vira uma placa fina.

## Uma carta que vira: `back=`

Para girar **várias peças juntas**, ponha todas num osso e gire o osso: `yaw=` e `pitch=` também valem no `bone`, em volta do pivô. Aqui, uma carta com um sol desenhado gira e mostra o verso:

<!-- gerar: img/11_carta.gif -a gira -s 0.5 -->
```weasel
canvas 400 400 bg=#f4efe6
palette ink=#1c1f2b line=6 frente=#fff6e0 verso=#2e86ab sol=#ffd23f

bone carta pivot=200,200

layer cartas zsort
rect frente 100,60 200,280 r=18 c=frente ink=line thick=10 thickc=#d8cbb0 back=costas bone=carta
rect costas 100,60 200,280 r=18 c=verso ink=line hidden
ellipse sol 200,180 56 c=sol ink=5 z=1 bone=carta
text nome 200,300 "SOL" size=40 align=center c=ink z=1 bone=carta bold

anim gira frames=36
key 0 carta.yaw=0 ease=linear
key 36 carta.yaw=360
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=bVDNagMhEL77FEP2Gsq4m8he5g0KPfQJ1B0TWaNBJW3y9EU30FB6GJD5vvl-tDredIEDYh9zosEd2LESVx24VgYfVxqklW40EHxkUuAyx8o0OOcUI9w4l0TDyLPSBkoKDVnGyQlhUmSwOlcNV39LlUbE_YgoRNB3zhtU4FFSriKzrU9tkIh7hdDpM0ImOYOlJ9gitShQz96uJHF7WBqW2RqDYLRdyabStFsE6j6bwXP9v0Gv8qt_9svCUXAI_lq4VesHckY4KrDUFo18hAfJV6fK3xViunDnT4iw-_x430HxD6YDgg7-FMm2Nhks-bj-UQCTwiKEjv4CJ581uKwvXGhSYuU74PZzb3f9RQisC_fAOnd0Ui_wpPAH&nome=guia-14-profundidade-6)

![Uma carta com um sol desenhado gira no lugar, sempre na mesma velocidade: mostra a borda, depois o verso azul, e volta para a frente](img/11_carta.gif)

Repare:

- `back=costas` diz qual forma aparece quando a carta fica **de costas**. O verso tem que ser uma forma fechada, **no mesmo lugar** da frente: ele é desenhado onde está no código, virado em volta do meio da frente. Ponha `hidden` no verso, senão ele também aparece sozinho.
- O sol e o nome têm `z=1`: estão 1 pixel na frente da carta. Sem isso, eles empatam com ela. No empate, vale a ordem do código, e eles cobririam o verso.
- O `zsort` na camada faz o sol sumir atrás do verso quando a carta vira.
- `key 0 carta.yaw=0`: o giro do osso anima como qualquer outra coisa. Numa forma sem osso, use `nome.yaw=` (e `nome.pitch=`, `nome.z=`).
- O `ease=linear` na `key 0` faz a carta girar sempre na mesma velocidade, sem parar na frente a cada volta ([capítulo 7](07-movimento.md)).

**Cuidado:** sem `back=`, uma forma de costas mostra ela mesma, espelhada.

## Girar a camada inteira: `yaw=`, `pitch=` e `pivot=`

Às vezes o que gira é **tudo** de uma camada: uma placa, uma porta, um mapa. `yaw=` e `pitch=` na camada giram todas as formas dela juntas, sem osso. `pivot=x,y` diz onde fica o **eixo** do giro; se não escrever, o eixo passa pelo meio do `canvas`.

<!-- gerar: img/11_porta.gif -a gira -s 0.75 -->
```weasel
canvas 640 320 bg=#f4efe6
palette ink=#1c1f2b line=5

layer fundo
rect vao 400,40 160,250 c=#3b3355

layer placa pivot=160,165
rect p 80,90 160,150 r=12 c=#ffd23f ink=line
text pt 160,180 "ABERTO" size=30 align=center c=ink bold

layer porta pivot=400,165
rect folha 400,40 160,250 c=#c0392b ink=line
ellipse macaneta 535,170 9 c=#ffd23f ink=3

layer nomes
text t1 160,310 "pivot=160,165 (o meio)" size=20 align=center c=ink
text t2 480,310 "pivot=400,165 (a dobradiça)" size=20 align=center c=ink

anim gira frames=24
key 0 placa.yaw=0 ease=linear
key 24 placa.yaw=360
key 0 porta.yaw=0
key 12 porta.yaw=75
key 24 porta.yaw=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fZFNTsMwEIX3OcWo3YBUobGdhHbhBUiskRAXmDjjYtWxI8cUyoU4CBdDSdryI8R25r3n740NhT0NUJcISiI0W720JVuui54858zgwk4vhRFWNuBdYF0VhacDJ7DPoY1FYpNhTxFKxFWJIGpcyQrB6KVqlKrO8t6TIejdPmY9ikRdzeYe1rjazE5RISQt5Gi3tpXKTgDjw0Xm1wx9nnVrhMXN7d3D4_0CBvfGWiGQd9ugDYfMCYx2YQdN9O0ZIKZ8AhhhzwA2-if6g9-g2sjmC4C9d_3A0JGhwJmgUtVKXCNsfuGq05MhdjzM4FlM0UogLH4cAS4idOzi5bGI_KvIMUNCuf6RcewBFwRtbBK17uOd_k8qKLgOti4R2EQdD1qWxY4PgPMXXR3oRSMwDTzVpjRtZfltrWo8WcajzpZpIuS30XV1tn7JPgE&nome=guia-14-profundidade-7)

![À esquerda, uma placa amarela escrita ABERTO gira em volta do próprio meio e mostra o texto espelhado por trás; à direita, uma porta vermelha abre para dentro, presa pela borda da esquerda, e fecha de novo](img/11_porta.gif)

Repare:

- `layer placa pivot=160,165`: o eixo passa pelo meio da placa (o retângulo vai de `x=80` a `240`). A placa e o texto giram juntos.
- `layer porta pivot=400,165`: o eixo passa pela borda esquerda da porta, como uma dobradiça.
- `key 12 porta.yaw=75`: no meio da animação, a porta está aberta 75 graus. Positivo: o lado da maçaneta vai para longe (a porta abre para dentro).
- De costas, o texto da placa aparece **espelhado**. Para um verso de verdade, use `back=`.
- O giro da camada **não escurece** as formas: o `shade=` vale só para o giro das formas e dos ossos. A camada também aceita `persp=`.

**Experimente:** apague o `pivot=400,165` da porta. O eixo vai para o meio do desenho (`x=320`): a porta sai do batente e anda para o lado enquanto gira.

## Uma cabeça que olha para os lados: `round=`

Se uma cabeça desenhada de frente gira como uma carta, o rosto fica achatado. Com `round=raio` no osso, as peças dele ficam **na superfície de uma bola**: o olho do lado que vai embora chega mais perto da borda e encolhe, e o que passa para trás da bola some aos poucos. Assim a cabeça parece redonda, sem você desenhar a vista de lado.

<!-- gerar: img/11_cabeca.gif -a olha -s 0.5 -->
```weasel
canvas 400 400 bg=#f4efe6
palette ink=#1c1f2b line=5 pele=#f2c9a0 nariz=#e0a77e

bone pescoco pivot=200,360
bone rosto parent=pescoco pivot=200,330 round=110,200,200

layer cabeca zsort
ellipse cranio 200,200 110 c=pele ink=line bone=pescoco
ellipse orelhaE 92,210 18,28 c=pele ink=line bone=rosto z=-40
ellipse orelhaD 308,210 18,28 c=pele ink=line bone=rosto z=-40
ellipse olhoE 160,185 11,16 c=ink bone=rosto
ellipse olhoD 240,185 11,16 c=ink bone=rosto
shape nariz c=nariz ink=4 bone=rosto : 200,200 212,232 188,232
stroke boca w=5 bone=rosto : 165,262 200,278 235,262

anim olha frames=32
key 0 rosto.yaw=-35 rosto.pitch=0
key 8 rosto.yaw=0 rosto.pitch=-15
key 16 rosto.yaw=35 rosto.pitch=0
key 24 rosto.yaw=0 rosto.pitch=15
key 32 rosto.yaw=-35 rosto.pitch=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=nZHPbsIwDIfveQpLXMtku38ok3IbD-Jm7ogoSZV2Q_D0U1s2wcR22CGyknw_51PsJHzIAAXivJo3u2oLbbUyvXQ6jgo-HOyKHLXcQOeD2hJ67dSuWnZbQQiS_MWuFGWzUWOaGBR6HVx0EXr_EUfLiFle4XKV4jBG6CVpGO0DLkdI8T28WiLMphNGNKaTsyZw0qgTuAwxjUa7zveDgksSfIQrCkQIzk6Gs_lkDNPDX29952LSbi872HLGhEB1xvXj5KJ8sesCf6RfIMf6X_FuH3dAFWZUl0CUUQXO-nC4idzBL8DFn_Cwl16XYYCzS508iluJ5-9vYuKMcwaq66maYUzxMAk7gZMt70NUlRlXvIQ3NXA-742R4I-TnkCb5KiDzdkc9Ay4jPnpLCe7zsvrrvej21ucifqGwLv7NZUzQdUN8rAHF782ufbI-S-RTw&nome=guia-14-profundidade-8)

![Uma cabeça redonda olha para a esquerda, para baixo, para a direita e para cima; os olhos, o nariz e a boca correm pela bola e as orelhas trocam de lado por trás dela](img/11_cabeca.gif)

Repare:

- `round=110,200,200` é o raio e o centro da bola, os mesmos do crânio. Com `round=`, o osso gira em volta do **centro da bola**, e não do pivô.
- O **crânio** fica no osso `pescoco`, que não gira: ele é o fundo, sempre redondo. Só o **rosto** corre por cima dele.
- As **orelhas** ficam fora da bola: uma peça com `z=` próprio não vai para a superfície. Ela continua uma peça chata, aqui 40 pixels atrás do meio da cabeça. Com `zsort`, a orelha que vai para trás fica atrás do crânio, e a outra aparece na frente.
- O `round=` vale também para os ossos filhos do `rosto`: uma pálpebra num osso filho corre pela mesma bola. Os olhos podem piscar e a boca falar enquanto a cabeça vira.

**Experimente:** troque `round=110,200,200` por `round=60,200,200` (uma bola menor que o crânio). Nos giros, o olho que vai embora quase some, e o nariz se achata.

**Cuidado:**
- O raio tem que ser maior que 0. Escreva o raio sozinho (`round=110`) ou o raio e o centro (`round=110,200,200`): dois números é erro. Só com o raio, o centro é o meio das peças presas no osso.
- Uma peça maior que a bola não tem onde ficar na superfície: quando a cabeça vira, ela passa por cima do rosto. O cabelo e as orelhas vão numa peça com `z=` (como as orelhas aqui) ou no osso de cima.

## Cada ponto na sua profundidade: `x,y^z`

O `round=` serve para o que é redondo. Um nariz que sai do rosto, a aba de um chapéu ou a quina de uma caixa não são bolas. Com `^z` no fim de um ponto, **cada ponto tem a sua profundidade**: quanto ele sai da forma para perto (positivo) ou vai para longe (negativo), em pixels. Quando a forma gira, o ponto mais perto anda mais, e a forma se deforma como um objeto de verdade.

<!-- gerar: img/14_pontos.gif -a olha -s 0.5 -->
```weasel
canvas 300 300 bg=#f4efe6
palette ink=#1c1f2b line=4 pele=#f2c9a0 nariz=#e0a77e chapeu=#5a4a8a

bone pescoco pivot=150,280
bone cabeca parent=pescoco pivot=150,250

layer rosto zsort
ellipse cranio 150,160 80 c=pele ink=line bone=cabeca z=-40
ellipse olhoE 120,150 8,12 c=ink bone=cabeca z=20
ellipse olhoD 180,150 8,12 c=ink bone=cabeca z=20
# o nariz: a ponta sai 45 pixels; as asas, 30
shape nariz c=nariz ink=3 bone=cabeca : 150,150^45 164,192^30 150,198^38 136,192^30
stroke boca w=4 bone=cabeca : 125,215^22 150,225^28 175,215^22
# a aba do chapéu: a frente vem para perto, os lados vão para trás
shape aba c=chapeu ink=3 bone=cabeca : 60,100^-40 150,85^70 240,100^-40 150,118^60

anim olha frames=24
key 0 cabeca.yaw=-45
key 12 cabeca.yaw=45
key 24 cabeca.yaw=-45
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hVJBjtswDLzrFQP46hSULDnOFrp1v2GA0TJdI45lWN7sJr8peuo78rFCcdoiwQI9CAKGHJLDYeDhyAkV0fVtv_tiZ2UntRq5l3kWdMPeFzrondmi7wbxFqP04oudCRsmDDx1Z18I8XotCK88ypsvHFtuWKltHASjpBBDxNgd4-y1o9I0tIQCbyUwRp5kmP0niY6U6vkkE6aY5ohzitOspO-7MQnCxEMXkTN1TWgIwefprlPnaZG7-FuXs19Z-suN_Wt8hjZUakdoSm0QfDfsHyjmnvENuvk_o0BcFvMExhiHmZG4g3UYuw_p01dwAidOJSpSKS9tyUfwy58FVHeFnxaZjlrroGtb6o1pK1rQTdNWDXRV31CV5inus_zAePf2sZJxpdGuNeZKN8a1poFe_0FVAQZvGS_xaunl11tWsssuCY5yyI4xRpnmWCIm9PwSE46Xn3GJzNPlR7oJy3WCXy7jU101lZqoXdlFTOPaNcHYe1Trpq1JKR66Q3YiT8MHSd5YtZcT6HZLX0787lfWXcHs0D_0Bhr7kPob&nome=guia-14-profundidade-9)

![Uma cabeça vira de um lado para o outro; o nariz sai do rosto e anda mais que os olhos, e a aba do chapéu se inclina como um prato](img/14_pontos.gif)

Repare:

- **Parada, a forma fica como foi desenhada.** A profundidade só aparece quando algo gira: a forma (`yaw=`, `pitch=`), um osso dela (`cabeca.yaw=`) ou a camada.
- **A ponta do nariz (`^45`) anda mais que as asas (`^30`).** Virada para a direita, ela passa da bochecha, e o nariz aparece de perfil.
- **A aba do chapéu** tem a frente perto (`^70`) e os lados longe (`^-40`). Quando a cabeça vira, um lado da aba encurta e o outro estica.
- **O `^z` vem no fim do ponto, antes do `@osso`:** `150,150^45`, `60,100!^-40`, `200,190~10,0^20`, `120,80^20@braco`. Um ponto sem `^` fica com 0.
- **Entre os pontos,** a profundidade é uma mistura das dos pontos mais perto. Por isso a curva continua lisa, e o meio da forma fica com uma profundidade parecida com a das bordas.
- **Com `zsort`,** a forma entra na ordem pela profundidade do meio dela: o nariz (em média uns 36) fica na frente dos olhos (`z=20`).
- Junto com o `z=` da forma, as duas somam: `z=20` mais `^10` deixa o ponto a 30.

**Experimente:** troque `150,150^45` por `150,150^90`. O nariz fica comprido, como o de um boneco de madeira. Depois troque a `key 12 cabeca.yaw=45` por `key 12 cabeca.pitch=-30`: a cabeça olha para baixo, e o nariz desce mais que os olhos.

**Cuidado:**
- A profundidade vale no `shape`, no `stroke` e na `line`. A `ellipse` e o `rect` não têm pontos: para eles, use `z=`.
- Com `billboard`, a forma fica sempre de frente, e o `^` não vale (aviso).
- Um giro grande mostra o que o desenho não tem: a 90°, o nariz é só uma linha. Para um giro grande, desenhe a outra vista (`turns`, no [capítulo 17](17-jogo-tres-vistas.md#6-o-desenho-que-vira-turns)).

## Peças com volume de verdade: `solid`

```
layer nome solid [soft] [ground=altura] [dirs=quantas] [yaw=graus] [pitch=graus] [pivot=x,y]
```

Tudo o que você viu até aqui são peças chatas, arrumadas em 3D. Numa camada com `solid`, as formas de sempre ganham **volume**: elas têm frente, lado e costas, fazem sombra umas nas outras e se atravessam no lugar certo. Você desenha a frente, e o Weasel gira.

<!-- gerar: img/14_solid.png -s 2 -->
```weasel
canvas 560 200 bg=#f4ead6
palette ink=#1c1f2b

layer pecas solid ground=160 pitch=-18 pivot=280,160
ellipse bola 65,122 34 c=#e8542e ink=3 shine=0.6
rect caixa 135,98 60,60 r=5 c=#3f7fc4 ink=3 yaw=30
stroke tubo w=22,8 c=#58b368 ink=3 : 240,148 258,96 290,106 298,56
shape vaso c=#e0a030 ink=3 solid=lathe : 340,60! 380,60! 374,82 392,116 376,158! 344,158! 328,116 346,82
shape estrela c=#ffd84a ink=3 thick=14 yaw=-20 smooth=0 : 480,66 489,95 518,95 495,112 503,142 480,125 457,142 465,112 442,95 471,95
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=NY9BbuswDET3PsUU2aofJEUpcgAdRnbk2oh_bFhq2t6-cOKuhsQM8YZ9uj9SgfMEIUL3EU-D5nT1zZrmXGvGdL_FE_c8SNc0c_rJG9bcp4KyzNMVH9vyeb9G9oR1qv0Y3zlgnR5LjRLIsKcmz_O0loxumRO8MywCq-jjKQen8kJYlHG650j_fLPlvqJP03cCW2faAE_GE7bo9is7nIdej6uf9BUtNaVuyy2jfnYLvqKICXvShc76cCQvECXDGiAumNZDWjJMuwbjfFPGtGY8Ulme1SiRpb9q-6txTnXMuMDq3uYNNhx6VhMEthXD7GHP3rALb7CqxyDh5ag3QQ5QLnXLc9pZw3ANmg5WHaf-Flmfn70LofxfljpGwgW6Ez00tKZ1cBx20dYZZoEja1jlGWJxUHd-7f7lq8ozfmbTul8&nome=guia-14-profundidade-10)

![Uma bola vermelha, um cubo azul, um tubo verde que afina, um vaso e uma estrela grossa, todos com luz, sombra e a sombra no chão](img/14_solid.png)

Cada forma vira uma peça:

| A forma | Vira | A profundidade |
|---|---|---|
| `ellipse` | uma bola (ou um ovo) | o menor dos dois raios, para a frente e para trás; `thick=` escolhe a grossura inteira |
| `rect` | uma caixa, com os cantos do `r=` | o menor lado; `thick=` escolhe |
| `stroke`, `line` | um tubo de pontas redondas; `w=22,8` dá uma grossura em cada ponta, e o `taper=` afina | a grossura do tubo; `x,y^z` leva cada ponto para a frente ou para trás |
| `shape` | uma placa com o contorno desenhado | um décimo do menor lado; `thick=` escolhe |
| `shape … solid=lathe` | uma peça de torno (vaso, tronco, sino): o lado direito do desenho gira em volta do meio | redonda; `thick=` achata |

Repare:

- **`pitch=-18` olha um pouco de cima** (negativo: a câmera sobe). `yaw=` gira a camada inteira, e o `pivot=` é o pé dela.
- **`ground=160` é a altura do chão.** A sombra cai nele. Ela só aparece com a câmera um pouco acima, com `pitch=` negativo.
- A luz vem do `light=` do [`canvas`](03-cores.md#contorno-que-engrossa-no-lado-da-sombra-weight), como no contorno `weight=`.
- `ink=` é o contorno, também nos tubos. A linha é inteira na borda da peça e mais fina onde duas peças se encontram.
- `shine=` é o brilho de coisa lisa, de 0 a 1.

**Experimente:** troque `pitch=-18` por `pitch=-50`, para olhar de cima, e ponha `yaw=40` na camada.

### Um personagem: `merge=`, `paint=` e `drape=`

Um boneco são peças presas aos ossos, como sempre. Quatro opções deixam ele com cara de personagem, e não de boneco de encaixe:

<!-- gerar: img/14_solid_gente.png -s 2 -->
<!-- gerar: img/14_solid_anda.gif -a andar -->
```weasel
canvas 200 240 bg=#e9eef2
palette ink=#1c1f2b pele=#f0b48c tunica=#3f8f6f calca=#4a5470 bota=#5a3a28 cabelo=#7a3b1e
bone corpo pivot=100,140
bone cabeca pivot=100,84 parent=corpo
bone braco_e pivot=80,96 parent=corpo
bone braco_d pivot=120,96 parent=corpo
bone perna_e pivot=90,146 parent=corpo
bone canela_e pivot=89,178 parent=perna_e
bone perna_d pivot=110,146 parent=corpo
bone canela_d pivot=111,178 parent=perna_d

layer gente solid ground=214 pitch=-12 yaw=25 pivot=100,214
# as pernas: duas peças por perna, fundidas no joelho
stroke coxa_e w=20,16 c=calca ink=2 merge=perna bone=perna_e : 90,146 89,178
stroke perna_e w=16,12 c=calca ink=2 merge=perna bone=canela_e : 89,178 89,202
stroke coxa_d w=20,16 c=calca ink=2 merge=perna bone=perna_d : 110,146 111,178
stroke perna_d w=16,12 c=calca ink=2 merge=perna bone=canela_d : 111,178 111,202
stroke bota_e w=15,14 c=bota ink=2 bone=canela_e : 89,207^-1 88,208^11
stroke bota_d w=15,14 c=bota ink=2 bone=canela_d : 111,207^-1 112,208^11
# o tronco e as mangas são uma roupa só
shape tronco c=tunica ink=2 solid=lathe thick=34 merge=roupa bone=corpo : 88,90 112,90 122,102 118,125 121,146 79,146 82,125 78,102
stroke manga_e w=17,14 c=tunica ink=2 merge=roupa bone=braco_e : 82,98 72,126
stroke manga_d w=17,14 c=tunica ink=2 merge=roupa bone=braco_d : 118,98 128,126
stroke mao_e w=11 c=pele ink=2 bone=braco_e : 72,128 69,140
stroke mao_d w=11 c=pele ink=2 bone=braco_d : 128,128 131,140
# a saia segue as duas pernas
shape saia c=tunica ink=2 drape=canela_e,canela_d folds=9,0.07 thick=38 bone=corpo : 81,136! 119,136! 130,176! 70,176!
# o rosto é desenhado na cabeça
ellipse rosto 100,58 25,27 thick=50 c=pele ink=2 shade=flat bone=cabeca
ellipse olho_e 90,62 3.4,5 c=ink paint=rosto
ellipse olho_d 110,62 3.4,5 c=ink paint=rosto
stroke boca w=2 c=#a04a3a paint=rosto : 94,72 100,75 106,72
# o cabelo: uma touca e mechas que afinam
ellipse touca 100,50 28,26 thick=52 z=-7 c=cabelo ink=2 merge=cabelo bone=cabeca
stroke mecha_e w=16 taper=0.1,0.8 c=cabelo ink=2 merge=cabelo bone=cabeca : 104,32^10 88,36^23 76,56^18
stroke mecha_d w=16 taper=0.1,0.8 c=cabelo ink=2 merge=cabelo bone=cabeca : 98,32^10 112,36^23 125,56^17
stroke rabo w=20 taper=0.2,0.8 c=cabelo ink=2 merge=cabelo bone=cabeca : 100,42^-26 100,64^-42 100,98^-38

anim andar frames=16 fps=12 loop
key 0 perna_e.pitch=-28 canela_e.pitch=0 perna_d.pitch=28 canela_d.pitch=-10 braco_e.pitch=26 braco_d.pitch=-26
key 4 canela_d.pitch=0 canela_e.pitch=-40
key 8 perna_e.pitch=28 canela_e.pitch=-10 perna_d.pitch=-28 canela_d.pitch=0 braco_e.pitch=-26 braco_d.pitch=26
key 12 canela_e.pitch=0 canela_d.pitch=-40
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=pVZLjuM2EN3rFDXwlm6Q1I8ywKs4KJOUrVgWFUmeTuc6WQyyzhH6YgF_bss9Mz2NrChRj69efSmFw1ecgVMKvKBwOMqNaYxpeTZib5bFQDec5YYp1vIDjKY3ctPSQyEULNehUyg3eSvaqgWFvXsrsCxqCge7oNyUmCMXoPBgeis3NeYHZrKDHQwoO40Wxu6rXSSjlLCCxg94MArvvogCRpzMsEh_JqAOEyr7m4kwQUlT_RClExn_AWw004A3ssaJ-R5M4WD6N5xoCKtFwkWOe8KbXfYB4xuQvafUWdbji5ngaIbFwGz7TsNxstdBS84KGLtFneSWcXjBZ8nLu8hxVmQbwDnomXegr_7l9Ztb7BT2CbTXQXcaZxgs_G5Nf7LZvEz27LL0p3P4WXJKWAVK-iz7muBwMdPRBJXg3EkxgB3EGIYQJbL0-VmyijD-Edst3LvI4xZO-Uqb_pw2DTtI6YjRXqvTn1QXCEPa3Hqnz7VA8LYkrAAl3Uak-46DnNb7LQMhCKdiz9iKRn9Mk5REHsZ4ItqAhWWyg7JgXDVccDjiDPPr3xauF4TJXkeE-fXfbD7haBJWydDh0ZYvPNnjcjKwnDp1lnkRwxIIghjf1jvnRkO9CLdwThjlwJggjJfAOPMZqJtQJdzv1sKBktteZAhfHfxeqXlnOA2EnaNrBNSOtFqz6U-yhZAKR8e4WPPZoI2Bkm4q3ifkTYoXIaBq_Hi7O6t_ftYb9hYFsJz50xtAmLFDmM3x6vMYu9m1dsyc__7gm55wfKs1cquW1vZ6lg2hT7ROCRUPSWSE5dUXYKyJDzklrK6-QB1WX1qTnRcLr_-ANrMZTqgtDOjH-Os3zEzfd-NsIspNpVIALwlPRku6DsN8Qm1k2-OSytvdBzce259cbBtKKg75U0FKULIbzjBiNyzSm1mDte_4n6BvjabQTRNQcoO0wBzvUW6oFaTm3oW6BEYrUnMfgHC97XwvLfaqEAxcjDrhDH-4TLXdgJebpoDwgaDABeFVCgSHv-S29oPHEa5qM27dRySVk7MUpyosOJpJ0idG6JP4VSZXbLQgOd8z6ho3r_Y8h7oiZbVnYm1H_z87jYhm3GQIdhgvvaE6GZrwYP1Uv1nhn_aGkoLvt7zyj1Wx3xYhcY3Yb3ORZTh0F8BB4wTthBczO6facZaMQ2_tmJ3NC9B0Yz3FO9b_yoQ-ilsJouP7GyLtbBlNPysJU6X_khtv5e0Vj2fpo7ltQT1SPCh7L8yZXUvbvtf2qGz7TlpU5q7DR8cf_Szofw&nome=guia-14-profundidade-11)

![Uma menina de túnica verde e cabelo castanho, vista de lado e um pouco de cima, com sombra no chão](img/14_solid_gente.png)

![A menina andando: a saia abre com as pernas e os joelhos dobram sem linha](img/14_solid_anda.gif)

- **`merge=perna`: a junta macia.** As peças com o mesmo nome se fundem, como barro. Entre dois ossos, só perto da junta (o `pivot=` do osso de baixo): o joelho dobra sem linha e sem quina, e o braço não gruda no corpo. `merge=perna,6` escolhe a maciez, em pixels; `merge=perna,0` só tira a linha.
- **`paint=rosto`: desenhar em cima da peça.** O olho, a boca, um remendo, um texto: qualquer forma vira um desenho na superfície do `rosto` e anda com ele, sem `bone=`. `paint=tronco,back` pinta nas costas.
- **`drape=canela_e,canela_d`: o tecido.** A `shape` é a frente da saia (ou da capa, ou da barra da túnica). Ela abre para acompanhar os ossos da lista, até a coxa. `folds=9,0.07` faz 9 pregas; o segundo número é a força. `drape=none` não segue ninguém.
- **`shade=flat`: o rosto quase sem sombra.** A sombra do cabelo e do nariz suja um rosto pequeno; assim ele fica limpo.
- **O cabelo é um truque de tubos:** uma touca atrás (`z=-7`) e mechas com `taper=0.1,0.8`, que terminam em ponta, tudo com o mesmo `merge=`.

Para os membros girarem para a frente e para trás, use o `pitch=` do osso (positivo leva a ponta de baixo para a frente). O giro de sempre, no plano, continua valendo.

### Todas as direções de uma vez: `dirs=`

Com `dirs=` na camada, cada animação sai uma vez por direção. Você escreve um `andar`, e o Weasel faz `andar_down`, `andar_right`… São os nomes que o [Godot](15-jogo-personagem.md) já entende, e o lado esquerdo que faltar sai espelhado no jogo.

| `dirs=` | As direções |
|---|---|
| 3 | frente, direita e costas |
| 4 | as três e a esquerda |
| 5 | frente, costas, direita e as duas diagonais dela |
| 8 | todas |

```
layer gente solid dirs=5 ground=214 pitch=-12 pivot=100,214
```

Uma animação que já tem a direção no nome (`atacar_right`) fica como está.

### A luz suave: `soft`

Sem mais nada, os sólidos têm luz de desenho: três tons, com a borda marcada. Com `soft`, a luz muda aos poucos e os cantos apertados escurecem, como num brinquedo de vinil:

<!-- gerar: img/14_solid_soft.png -s 2 -->
```weasel
canvas 420 170 bg=#e9eef2
palette ink=#1c1f2b

layer desenho solid ground=140 pitch=-20 pivot=100,140
ellipse corpo1 100,104 40,38 c=#e8a23a ink=3 merge=pato
ellipse cabeca1 100,60 26 z=14 c=#e8a23a ink=3 merge=pato
ellipse bico1 100,66 12,6 z=42 c=#d8562e ink=2
ellipse olho1a 89,54 3.4,4.4 c=ink paint=cabeca1
ellipse olho1b 111,54 3.4,4.4 c=ink paint=cabeca1

layer vinil solid soft ground=140 pitch=-20 pivot=310,140
ellipse corpo2 310,104 40,38 c=#e8a23a merge=pato shine=0.5
ellipse cabeca2 310,60 26 z=14 c=#e8a23a merge=pato shine=0.5
ellipse bico2 310,66 12,6 z=42 c=#d8562e shine=0.5
ellipse olho2a 299,54 3.4,4.4 c=ink paint=cabeca2
ellipse olho2b 321,54 3.4,4.4 c=ink paint=cabeca2
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdDBboMwDIDhO09hiStDsQkMDnmYENwSNUsiSJG2p59o0apuqOwWWfnl5DPaL3oGSQLwXUB_Vjl3zCfKonacEoP1F5WjwRP1Web0J08w8Mx-DDAHZwc4T-HqB4VSQLTJjOqN1tMSkkIhCpQiY-dsnBlMmGJAuI2FBCmKqgWjcm41Vfq2qoIPns6sok7h0emejb6HjQBq4Euh_E_ZW7MtbBpAKtZS0loObd3Q_Xv0cz24MaCGtitqCVUpC1mua6y_QNTWJ7W95DnoARGPis1usd66TW4Op_SKr8IdPoLbeIfv8X2YR-tZibL-RXiPdwlf1ivj1u4z_k1WGdJA3YHlMz71UNGBJX0D&nome=guia-14-profundidade-12)

![O mesmo patinho duas vezes: à esquerda, com contorno e três tons de luz; à direita, liso, com a luz suave e brilho](img/14_solid_soft.png)

**Cuidado:**
- **É pesado:** cada ponto da imagem é calculado. Um personagem de 200 × 240 leva perto de meio segundo por quadro. Na linha de comando, a folha e o Godot usam várias threads (`-j`); no editor, o desenho pesado é pintado por trás.
- **Uma camada por personagem.** As peças só fazem sombra e só se atravessam dentro da mesma camada, e a finura dos detalhes acompanha o tamanho do `canvas`.
- Os sólidos são vistos sem perspectiva e são opacos: `persp=`, `view=`, `opacity=` na forma, `clip=`, `weld=`, `bones=` e `cloth=` não valem, e o Weasel avisa o que usar no lugar. `cut=` vale: tira o volume da outra peça.
- **No SVG**, a camada entra como imagem. No `rig=bones` do Godot, ela não vale: use os quadros prontos.
- **Os estilos de arte** que pintam a imagem pronta ficam bem (`pixel`, `comic`, `manga`, `halftone`, `riso`, `toon`…). Os que pintam forma por forma (`watercolor`, `clay`, `neon`…) não veem o volume: cada peça sai chapada, com um aviso.
- O rosto pintado some quando a cabeça vira de lado, e um bicho de quatro patas visto de frente é difícil de ler. Confira todas as direções antes de animar.

### Os mapas para a luz do jogo: `--maps`

Num jogo, uma tocha anda, e a luz dela precisa cair certo na peça. Para isso, o jogo usa **mapas**: imagens do mesmo tamanho da peça, em que a cor é um número. Como os sólidos têm volume, o Weasel sabe esses números, e a linha de comando grava os mapas ao lado da imagem:

```
node cli/weasel.js barril.weasel -t --maps normal,height,depth -o barril.png
```

<!-- gerar: img/14_mapas.png -s 2 -t --maps normal,height,depth -->
```weasel
canvas 120 130
palette madeira=#a8683a ferro=#5b6470 ink=#1c1f2b
layer peca solid ground=112 pitch=-35 pivot=60,112
shape barril c=madeira ink=2 solid=lathe : 38,44! 82,44! 86,56 88,78 86,100 82,112! 38,112! 34,100 32,78 34,56
shape aro1 c=ferro ink=2 solid=lathe : 34,54! 86,54! 88,62! 32,62!
shape aro2 c=ferro ink=2 solid=lathe : 32,94! 88,94! 86,102! 34,102!
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fY9NasQwDIX3OYVCti5Y8s94Cj6M4nga0zQOTjrQ2xfHKd2Urp6Qnr4nBV6fvAOSBFSy23iJxxHhg6eYCvuBnXWK4RFLyX4wo9U3CWl99wMGfNDYLfwVC2wxMOx5SRO8lfy5Th6RYEtHmP2LMrClZz68lQKRun3mLcLIpaQFgr-yTio1iF_4mCO8gnJC6x4cNbHCWHBO3FytUco6QaS-Gpvqs62oepQWxl5xXDJC8Ocjf0dpYa6MKk7YiqMqvwj6H0Hi3nbvjYTy5yTqvwE&nome=guia-14-profundidade-13)

| A cor | `normal` | `height` | `depth` |
|---|---|---|---|
| ![Um barril de madeira com dois aros de ferro, visto um pouco de cima](img/14_mapas.png) | ![O mesmo barril em azul, verde e rosa: cada cor é uma direção](img/14_mapas_normal.png) | ![O mesmo barril em cinza: escuro no pé e claro em cima](img/14_mapas_height.png) | ![O mesmo barril em cinza: claro no meio e escuro nas bordas](img/14_mapas_depth.png) |

- **`normal`**: para onde cada ponto olha. É o normal map que o Godot usa na luz 2D. O `--normal` deduz um relevo do desenho; este sai do volume.
- **`height`**: a altura do ponto acima do chão (o `ground=` da camada; sem ele, o pé do `canvas`). Preto é o chão.
- **`depth`**: o quanto a peça vai para trás a partir do ponto, na mesma altura. Preto é fino.

No `height` e no `depth`, o branco vale o lado maior do `canvas` (aqui, 130 unidades), e a linha de comando escreve quanto é. Para o mesmo número em todas as peças do jogo, use `--maps-range 200`.

- No editor, eles ficam na janela **Exportar**, em **Mapas do volume** ([capítulo 23](23-editor.md#jogo)).
- Os mapas saem também na sprite sheet, no `-f godot` e na cena (`.tscn`), na mesma arrumação da folha. No Godot, a `normal` já entra ligada. A `height` e a `depth` pedem um shader seu, de sombra ou de luz.
- A sombra do `ground=` não entra nos mapas, e o contorno (`ink=`) leva o valor do ponto da peça mais perto.
- Com `art pixel`, cada bloco leva um valor só, com a silhueta da imagem de cor.
- Só as camadas `solid` entram na `height` e na `depth`. Na `normal`, as outras levam o relevo deduzido.

### Moldes prontos: uma pessoa e um bicho

Você não precisa montar o boneco do zero. O Weasel traz dois moldes, em [`exemplos/`](../../exemplos/): `pessoa.weasel` e `bicho.weasel` (de quatro patas). Cada um já tem o corpo, as cinco direções e as animações. Você muda as **medidas** e as **cores**.

Copie o molde para a pasta do seu desenho (no editor, abra ele em **Arquivo › Exemplos**). Depois, num arquivo novo, junte o molde com `include` e escreva embaixo só o que muda:

<!-- gerar: img/14_molde_duende.png -s 2 -->
```weasel
include "pessoa.weasel"
# um duende: baixinho, de orelha pontuda, careca e de manga curta
let perna=20 tronco=22 cabeca=17 braco=28 mao=5 pe=9
let cabelo=0 franja=0 orelha=0 pontuda=13 nariz=3.6 olho=3
let manga=0 calca=0 cinto=3
palette pele=#7fae5a roupa=#7a5a3a calca=#5a4632 sapato=#5a3a28 olho=#5a1f1f
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=NY3basMwEETf8xVD_BqCL3WcFPZjxvK6dlG0QpZo6dcXu-nTMjtzOGtwvkyKc9RtM16_lJv686lCeWIqGiZ9x8j1ew2LXTApLKlfiGghl4kXOCZ1hO7dk-GDcCVlnrxmRE2B0tbIyYIzaVs4juoozYAxcX_d8aRJj6jyOKB94U1qzInhk1K_lFL_S6XpEJjWH-muN5hfTLoDPfxSw9G7464h712k15wVUb1KNczUnkhWIqUa2LPjC6l6vt26Fhsjs-2xY3v_U1Q9m7mZfwE&nome=guia-14-profundidade-14)

![Um duende verde, de cabeça grande, orelhas compridas, túnica marrom e cinto](img/14_molde_duende.png)

- **O que vem depois do `include` vale** no lugar do que está no molde.
- **Uma medida 0 tira a peça:** `cabelo=0` é careca, `cinto=0` é sem cinto.
- **As animações servem para qualquer medida**, porque são feitas de ângulos.

O bicho funciona igual. Sem mudar nada, ele é um cachorro. Aqui, vira um cavalo:

<!-- gerar: img/14_molde_cavalo.gif -a correr_right -->
```weasel
include "bicho.weasel"
let perna=42 corpo=13 comprimento=48 gpata=8 casco=7
let pescoco=26 avanco=16 gpescoco=13 crina=7
let cabeca=9 focinho=15 gfocinho=10 nariz=0 empe=6 caida=0
let rabo=22 grabo=7
palette pelo=#8a5a34 orelha=#8a5a34 focinho=#6b4426 pe=#3a2a22
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PYxBjsIwEATvvGJE7qvEMSZ7mMd0hiGx5Hgsx4C0r1-BgFt3q6tilnS7KB3nKKv9PBS7puMhaaOiNYO9I7FajIeRxLZS46a5GfuJloIGnkiwi_H5De1iYuwC4Y4sxkOg5bM-HTVmvM-CWQX8S1eTmFfj4UTLN_eUUeMf96RbUQ4kiBdw_0IrZmPnaHmF86EgaWtKRZNxN-GE0ZNVTSu-9WPuwuy9C1SUuxEOzv0D&nome=guia-14-profundidade-15)

![Um cavalo marrom de crina escura galopando para a direita](img/14_molde_cavalo.gif)

As medidas são em pixels, menos as que a tabela diz.

| Molde | Medidas | Animações |
|---|---|---|
| `pessoa` | **corpo:** `perna` `tronco` `cabeca` `ombro` `quadril` `cintura` `barriga` `gperna` e `gbraco` (a grossura) `braco` `mao` `pe`<br>**rosto:** `olho` `boca` `nariz` `orelha` `pontuda`<br>**cabelo:** `cabelo` (1 é o normal) `franja` `comprido` `rabo` `coque` `barba`<br>**roupa:** `manga` e `calca` (de 0, curta, a 1, comprida) `saia` `cinto` `chapeu` | `parado` `andar` `correr` `pular` `acenar` `socar` `sentar` |
| `bicho` | **corpo:** `perna` `corpo` `comprimento` `barriga` `gpata` `casco`<br>**pescoço:** `pescoco` (o quanto sobe) `avanco` (o quanto vai para a frente) `gpescoco`<br>**cabeça:** `cabeca` `focinho` `gfocinho` `nariz` `olho`<br>**orelhas:** `empe` `caida` `comprida`, e `chifre`<br>**o resto:** `rabo` `grabo` `tufo` `crina` `juba`<br>**manchas:** `clara` (a barriga, 0 ou 1) `meia` (de 0 a 1) | `parado` `andar` `correr` `comer` |

Os dois têm também `traco` (a grossura do contorno) e `passo` (1 é o normal; 0.5 é um passo curto). As cores estão nas linhas `palette` de cada molde.

**Cuidado:**
- **Perna, tronco e cabeça grandes** podem passar do alto do papel. Ponha um `canvas` maior depois do `include`.
- **`sentar` com uma saia comprida** não fica bom: ela vira uma tábua. Use a calça, ou outra pose.
- **A folha inteira demora:** a pessoa tem 320 quadros nas cinco direções, perto de meio minuto num computador de oito núcleos. Leve só o que o jogo usa: `-a "parado andar"`, na folha e no Godot.
- **O molde é uma cópia sua:** pode abrir e mudar. Se uma versão nova do Weasel melhorar o molde, a sua cópia continua como está.

## Chão em perspectiva: `floor`

`floor` **deita a camada** como um chão: a linha de baixo do desenho fica onde está, e quanto menor o `y`, mais longe. O que está muito longe encosta no **horizonte**:

<!-- gerar: img/11_chao.png -->
```weasel
canvas 640 360 bg=ceu
gradient ceu linear 0,0 0,110 : #8fc9ee #d9eef7
palette ink=#1c1f2b line=3 grama=#7cb342 asfalto=#5d5d5d faixa=#ffffff tronco=#8d5a3b folha=#4caf50

def arvore
  rect tronco -8,-60 16,60 c=tronco ink=line
  ellipse copa 0,-95 40,48 c=folha ink=line
end

layer chao floor horizon=110 zsort
rect campo -20000,-20000 40640,20360 c=grama
rect estrada 260,-20000 120,20360 c=asfalto
repeat i 0..7
  rect faixa{i} 314,{300 - i*170} 12,70 c=faixa
end
repeat i 0..5
  use arvore 180,{360 - i*300} billboard
  use arvore 460,{360 - i*300} billboard
end
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZDNbuQgEITvPEVJvkU4avw_kXiYNm5mUIixsCfKZjTvvrIzu9k9BA5Ira_oqnI8v_OKriHUHWE8WydXdc48BZk3OLkihlk4gzSBtDGEFxSDdycRFNNJxPdq4SjbJgjzqy2MM74aD5mtcc78xrbo3Vg3FXj1HLdki3baLzyHD7aFPw62nGaXbDFMLdcjfIoXtkXj2Lek1CQenN9TFgVkcduDRznosiOYTncEZx_T3cvuQQESY1hWgUsLg3R5atGQbgY4e-z4ZmWelIr8SzLchRN8TCnjknL4TLPdw3-uKW_qWO_4bUkoKyIi_fWgoa4hXVF9WDnCf8GybpknRtX9ZU31TT6KUVkW4Q0B9Pzc_8l5tHQLd9Sm0beaCCXCk-npDlPpftcfyGH_3x9aBVxXedQGM5C-7ft2eU10xxhiHBPn6X-w6X4GZZ5-Aw&nome=guia-14-profundidade-16)

![Uma estrada reta que some no horizonte, com faixas brancas e árvores dos dois lados, cada vez menores](img/11_chao.png)

Repare:

- `horizon=110` é a altura do horizonte na tela. Se não escrever, 30% do desenho, de cima para baixo.
- Desenhe o chão **comprido**: a grama e a estrada vão até `y=-20000` para chegar no horizonte. Um chão curto acaba no meio do caminho.
- As árvores usam `billboard` (abaixo): ficam de pé, de frente para você, e diminuem com a distância.
- Sem `pitch=` e sem `persp=`, o chão deita 45°.

### De pé ou deitado: `billboard`

Uma forma num chão `floor` deita junto com ele, como um desenho pintado no asfalto. Com `billboard`, ela fica **de pé**, de frente para você, apoiada no meio da base dela. Os quatro pinheiros abaixo têm a mesma forma; dois estão na frente (`y=270`) e dois mais longe (`y=-130`):

<!-- gerar: img/11_billboard.png -->
```weasel
canvas 640 300 bg=#bfe3f5
palette ink=#1c1f2b line=3 pinho=#2f6e3a

layer chao floor horizon=90 zsort
rect grama -20000,-20000 40640,20300 c=#8bc34a
shape p1 c=pinho ink=line : 150,270! 150,250! 115,250! 160,150! 205,250! 170,250! 170,270!
shape p2 c=pinho ink=line : 150,-130! 150,-150! 115,-150! 160,-250! 205,-150! 170,-150! 170,-130!
shape p3 c=pinho ink=line billboard : 470,270! 470,250! 435,250! 480,150! 525,250! 490,250! 490,270!
shape p4 c=pinho ink=line billboard : 470,-130! 470,-150! 435,-150! 480,-250! 525,-150! 490,-150! 490,-130!

layer nomes
text t1 160,40 "sem billboard" size=22 align=center c=ink
text t2 480,40 "billboard" size=22 align=center c=ink
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZLLboMwEEX3fMUkbIk0fgBJJH-McU2w4tjIWFXL11cG0xBVVbviaKS5Zy6gpHuXEzQcgSFCdxNl12vW18UorY5Rg3F3URJFetqBNU4LBqNxgxcl7RvNZFFY-akDqEF66K33AQYfzOyduCDMkw-xCFpFuAX5kHCiiIjV-gCODceKYnIrUZ47xbgspkGOGkYCSiyq5YbkhiuQGiva4mGFOgGpMzRYkQQUt0mLO2jxsEXT36JPhOXsE9nCMzXp6i0-z1p8IfY0sJ-GzljbeRne4Ao8H7RCSuAsH83PuUZNt8kFd7Crwf-WrIX496FJk-m8FUqiPLvgC6VC-fs6_9BTEfVHhEiWt8ERjpN-PJVHmMysBaUgrbk5obSL6c8Qxt3zJl20afNfW18&nome=guia-14-profundidade-17)

![À esquerda, dois pinheiros achatados deitados na grama, como desenhos no chão; à direita, dois pinheiros de pé, o de trás menor](img/11_billboard.png)

- **sem billboard:** o pinheiro deita com o chão. Bom para o que é mesmo do chão: faixas, poças, sombras, um tapete.
- **billboard:** o pinheiro fica de pé. Ele continua diminuindo com a distância, porque o ponto de apoio está no chão.
- O ponto de apoio é o **meio da base** da forma (aqui, o pé do tronco). Num `use … billboard`, é o próprio ponto do `use`.
- O `billboard` vale também numa camada girada e num osso girado. Uma forma `billboard` não tem espessura (`thick=`).

### Olhar de cima ou rente ao chão: `pitch=` e `pivot=` no `floor`

As três estradas abaixo são iguais e têm o mesmo horizonte; muda só o `pitch=` de cada chão. O círculo vermelho está sempre no mesmo lugar do chão: 300 pixels além da linha de baixo.

<details>
<summary>Código das três estradas</summary>

<!-- gerar: img/11_chao_pitch.png -->
```weasel
canvas 720 300 bg=#bfe3f5
palette faixa=#ffffff asfalto=#5d5d5d placa=#e94f37

layer grama
rect g 0,100 720,200 c=#8bc34a

layer estrada1 floor horizon=100 pivot=120,300 pitch=20
rect e1 75,-20000 90,20300 c=asfalto
repeat i 0..40
  rect f1_{i} 114,{270 - i*60} 12,30 c=faixa
end
ellipse p1 190,0 18 c=placa ink=3 billboard

layer estrada2 floor horizon=100 pivot=360,300
rect e2 315,-20000 90,20300 c=asfalto
repeat i 0..40
  rect f2_{i} 354,{270 - i*60} 12,30 c=faixa
end
ellipse p2 430,0 18 c=placa ink=3 billboard

layer estrada3 floor horizon=100 pivot=600,300 pitch=70
rect e3 555,-20000 90,20300 c=asfalto
repeat i 0..40
  rect f3_{i} 594,{270 - i*60} 12,30 c=faixa
end
ellipse p3 670,0 18 c=placa ink=3 billboard

layer nomes
text t1 120,40 "pitch=20" size=22 align=center c=#1c1f2b
text t2 360,40 "sem pitch= (45)" size=22 align=center c=#1c1f2b
text t3 600,40 "pitch=70" size=22 align=center c=#1c1f2b
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ndLBatwwEAbgu57iJ76kxQkjyV5nD3qWMtaONyJa28gipAl59yB1l5ZC6Db2yaB_Rp9nPM_PvGEwBEuE8eiacRI79WrlKDkLJg4v7JqpPuBt4pgX1_SH8mKN7Nk1su8mOygV-ackHBOfWCXxGUdQq4lKg9YQwbvmYfS248tZ2XLiA2tMcVkSHpcUXpfZlcwanpfstKHW1q_sH52hX3VFY-jbO0NEhH2pbWv18_1UklU4I4Du7ztSQE1N-sdbeIfWXftmBsIdwvcdvUOb1pZ0tSqZD0piDOsmWDX0nlqCfoB3VYswPzmLMcQ4LpwOf0nMpxK7q5IzwMDqLwhMFdj-eoFBZ_9LYD8V7OjPWQwXikXff4FiK6XfX0-x2A3XUeblJJvK8pKRNcoOdYSbyw7dYAuv4owBx3CcnZc5SyrLqb2ezHgOGpSRleAmpzMat13_7cq8RflhvxsP_2z8AQ&nome=guia-14-profundidade-18)

</details>

![Três estradas que somem no mesmo horizonte: na primeira, as faixas encolhem muito depressa e o círculo vermelho já está lá no alto, pequeno; na última, as faixas ficam baixinhas e juntas e o círculo está bem embaixo, grande](img/11_chao_pitch.png)

Repare:

- Cada chão tem o seu `pivot=` (120,300, 360,300 e 600,300): é a linha que fica parada. A estrada some no horizonte, acima do x do pivô. Se não escrever, o pivô é o meio da linha de baixo do `canvas`.
- `pitch=20`: o chão **foge depressa** para o horizonte. Aos 300 pixels, o círculo já parece longe e pequeno: é como olhar de cima.
- `pitch=70`: o chão foge devagar, e o círculo ainda parece perto: é como olhar rente ao chão.
- Também dá para usar `persp=` no lugar de `pitch=`: o Weasel calcula o ângulo para o chão chegar no horizonte. Use um ou outro.

**Cuidado:**
- O `horizon=` só vale com `floor` (sem ele, aviso).
- Se o horizonte ficar abaixo do pivô, o chão não deita, e o Weasel avisa.

## Mapa isométrico: `iso`

`layer … iso=x,y` faz da camada um **mapa isométrico**: os quadrados do código viram losangos, e `thick=` levanta blocos. É o jeito dos jogos de estratégia e de fazenda vistos de cima e de lado.

<!-- gerar: img/11_iso.png -->
```weasel
canvas 560 290 bg=#20242e
palette ink=#1c1f2b line=3 grama=#9ccc65 caixa=#d7a86e pedra=#90a4ae agua=#4fc3f7 telhado=#c0392b parede=#f4efe6

layer chao iso=280,60
rect piso 0,0 200,200 c=grama ink=line
rect caminho 90,0 30,200 c=#d9c49a

layer coisas iso=280,60 zsort
rect caixa1 20,20 44,44 c=caixa ink=line thick=40
rect caixa2 20,68 30,30 c=caixa ink=line thick=24
rect torre 140,24 40,40 c=pedra ink=line thick=120
rect casa 130,120 56,50 c=parede ink=line thick=46
shape telhado c=telhado ink=line z=46 thick=14 : 126,116! 190,116! 190,174! 126,174!
ellipse poco 50,150 24 c=pedra ink=line thick=20
ellipse agua 50,150 16 c=agua z=20
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZLBjqNADETvfIUjrn1wG9MJI_XHOMaE1jBpBMwom69fQQSKdjU3y67XVSq1yv1HZqgDAjUI11ssCYnJilEGWxaDdP-MpVff0RWGdLdYwW2SL4llo6qhBpX0kFi2Z7kEg9Haab2hsBjI7VtiyZ1W3RkWG3ppcywVq4auMMpkrcWyY-ssFMUgf2wC7SVDmnOkC7qAxWS6wJjmDOgQCNERImjcQmzp1lQvmcpXuvcZmlVa7cqybZQbOQxymmV-s4DnnKdlfyE9xAOtLDA7ZtC4LQ8rWPqkn5HxjaCVCJfVs8LfCOIXseRpMvCMjhgYHa_E1tu_hKfDZBbwFTpPCHVw9YZs_f2XKxRzL6PtdYPGfTqUz8hht2D4AE_BeR9O4Bt8G858ep3OfCpsGNI4G4xZM9TofI1A_FtywgNY_8AO-AAat8UzEv4F&nome=guia-14-profundidade-19)

![Um gramado em losango com um caminho de terra, duas caixas, uma torre alta de pedra, uma casa de telhado vermelho e um poço com água](img/11_iso.png)

Repare:

- No código, **x e y são o mapa visto de cima**: o piso é um quadrado de 200×200. Na tela, x anda para a direita e para baixo; y, para a esquerda e para baixo.
- `iso=280,60` é onde fica o canto 0,0 do mapa. Com `iso` sozinho, ele fica em cima, no meio do `canvas`.
- No mapa, `thick=` **sobe**: a forma vira o tampo de um bloco daquela altura. Os lados ganham luz diferente.
- `z=` levanta sem fazer bloco: a água do poço está na altura da borda (`z=20`), e o telhado fica em cima das paredes da casa (`z=46`).
- O **chão vai numa camada própria**, sem `zsort`, embaixo da camada das coisas. Se o chão e as caixas estiverem na mesma camada com `zsort`, o chão cobre as caixas do fundo.

**Experimente:** troque `thick=120` da torre por `thick=200`. A torre fica mais alta, e a ponta sai do desenho por cima. Para caber, troque também o `canvas` para `560 370` e desça o mapa 80 pixels com `iso=280,140` nas duas camadas.

**Cuidado:** o `iso` não junta com `yaw=`, `pitch=` nem `floor` na mesma camada (aviso).

### Empilhar e escrever: `use … z=` e texto no mapa

Um componente com `use … z=` sobe inteiro: todas as formas dele ganham aquele `z=`. Assim dá para **empilhar caixas** sem desenhar cada uma. E um `text` numa camada `iso` fica pintado no chão.

<!-- gerar: img/11_iso_pilha.png -->
```weasel
canvas 480 340 bg=#20242e
palette ink=#1c1f2b line=3 caixa=#d7a86e grama=#9ccc65

def caixa
  rect tampa 0,0 40,40 c=caixa ink=line thick=40
end

layer chao iso=240,150
rect piso 0,0 180,180 c=grama ink=line
text placa 90,160 "DEPOSITO" size=22 align=center c=ink bold

layer pilha iso=240,150 zsort
use caixa 20,20
use caixa 20,20 z=40
use caixa 20,20 z=80
use caixa 110,30
use caixa 110,30 z=40
use caixa 60,100
text nome 40,40 "3 caixas" size=18 align=center c=#f4efe6 z=150 billboard
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ZZCxbsMgEIZ3nuIUrwwHIa4zsKVDp1RqX-CMzwkKAcvQKvXTV3aiKEpGfuD77ztH8ZcymAZhbRDag600aqNZDBS4FAYfT7ZSTvW6heAj2zU48heyVfdGTc1wGOlMtto65-qNEB331wcCYGRXoNB5IECJYFAaBGeX6wU8A6EcvTtZg4JjJ0SgPx7BHSmBz8lqg1JtUCyowee0kFSDUjUza2m_s0ThS4EhkCPYolQ1wmr3_rn_-vjeryD7ia3WQMEfonUcy9xkfTxBm8K9e_DhSI_lMOU0FvGT-WoGGqXG5zNMs8Nr2DyGSqFcvwbPf2uUCvFqE9OZb6tb3Xafby6qeXapesM91zDZee7Wh9AmGrt_&nome=guia-14-profundidade-20)

![Um gramado em losango com a palavra DEPOSITO pintada no chão, na diagonal; uma pilha de três caixas, uma de duas e uma caixa sozinha; em cima da pilha alta, a legenda 3 caixas de pé](img/11_iso_pilha.png)

- `use caixa 20,20 z=40` põe a segunda caixa **em cima** da primeira: ela começa a 40 pixels do chão, onde a de baixo termina.
- `text placa … "DEPOSITO"` está na camada do chão: as letras deitam no mapa, como tinta no gramado.
- `text nome … z=150 billboard` fica **de pé**, a 150 pixels de altura, sempre de frente: uma etiqueta em cima da pilha.

### Tileset isométrico

Os blocos de um mapa isométrico também podem ir para o Godot: `tileset … iso` faz um TileSet de losangos, e cada bloco vai numa camada `iso=`. Como o tileset é assunto de jogo, ele está no [capítulo 16](16-jogo-avancado.md#tileset-isométrico).

## Profundidade no filme

Esta parte usa o filme ([capítulo 18](18-filme.md)). Se ainda não chegou lá, pule para o [Juntando tudo](#juntando-tudo) e volte aqui depois.

### Paralaxe: `depth=` e `screen`

Quando a câmera anda, o que está **longe** deveria andar menos que o que está perto. Olhe pela janela de um carro: o poste passa voando, o morro anda devagar e a lua parece ir junto com você. Isso é a **paralaxe**, e no Weasel ela vem do `depth=` de cada camada ou de cada ator:

- `depth=1` (o padrão) é a distância da ação.
- `depth=2` está duas vezes mais longe: quando a câmera anda ou dá zoom, anda e cresce menos. Vai de 0.05 a 1000.
- `depth=0.5` está perto da câmera e passa mais rápido (as moitas da frente).
- `layer … screen` fica **preso na tela** (títulos, molduras): não anda com a câmera.
- Fora de um filme, `depth=` não muda nada.

Cada camada tem o número do `depth=` dela escrito em cima. A câmera anda 960 pixels para a direita:

<!-- gerar: img/10_paralaxe.gif -s 0.5 -->
```weasel
film fps=10 dur=3s
canvas 960 540 bg=#bfe3f5

layer longe depth=8
ellipse sol 300,80 45 c=#ffd34d
text t8 300,160 "8" size=34 align=center c=#1c1f2b bold

layer montes depth=4
shape serra c=#8fa9c7 : -300,540! -300,300 100,200 450,290 800,190 1150,280 1500,200 1800,300 1800,540!
repeat i 0..2
  text t4_{i} {i*700+100},300 "4" size=34 align=center c=#1c1f2b bold
end

layer morros depth=2
shape morro c=#6fae6a : -300,540! -300,360 300,320 900,370 1500,310 2100,370 2700,330 2700,540!
repeat i 0..4
  text t2_{i} {i*500+220},400 "2" size=34 align=center c=#1c1f2b bold
end

layer chao
rect terra -300,430 3000,110 c=#c9a66b
repeat i 0..9
  rect poste{i} {i*240+100},360 14,80 c=#6b4a30
  text t1_{i} {i*240+107},480 "1" size=34 align=center c=#1c1f2b bold
end

layer frente depth=0.5
repeat i 0..7
  ellipse moita{i} {i*420+150},575 130,70 c=#2f6e3a
  text t05_{i} {i*420+150},532 "0.5" size=34 align=center c=#f4efe6 bold
end

layer letreiro screen
text tela 940,40 "screen" size=34 align=right c=#c0392b bold

at 0.3s camera.x=480
at 2.7s camera.x=1440
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lZPdjpswEIXveYope9ewaPwHphLPEhkyTpAIINuttl3x7pWJiTZNK3WvPBrP8XxnbNthvIJdfMsQTt9dK3zWm-mH8dBUCEoidOf2pbMkrMqy0fwkB-M8nQlOtIRLqzMax2HxBH4eQSAWGkEq6NsXa09CnrJAbwGC3vZYhZDrHPzwi1ohwYzDeWp7mgK5KGE9s7yDbh5Pe7PrPAXyqZvM_MUsBJ6cM1GgrWn6Gr7BazxeSfxyiwQiMMSCY6TBgjcIOgI0CIzFhEZgKlUwvUt0OiVztJAJMACWJc8Abi7k8X1Y4X34WiMeGOK6qXL5f45o-uDKuXl3xZOrLRlFlTVUmb-4qnAbo-AITVzrZEIwBM5ShtcxECl4ciPvbvjuRiEeOMe1kNEN_7Sb_mLmzFEfIGwXs8FKscFiwRhGbd-YquoeUJoMYJMtsw-UYLjcR1shMBnfUxxJJ43AOzo7PlTXayE1Qs4-jW5drEgXgaV64KszgP15X-chmNRUcjwwhWuhagVMYFFvjNxWJMydEdXxqV5wyLFU_8a0kixVT5gjBUeDm8H3jmhKn4pGA43EQiLkt40_D3bD-RK26aNo7j_LBMBSeOjNlZwp31qpMSZ5WX9IMinxNw&nome=guia-14-profundidade-21)

![A câmera anda para a direita: as moitas da frente passam rápido, os postes andam, os morros andam devagar, a serra quase não se mexe, o sol fica quase parado e a palavra screen não sai do canto](img/10_paralaxe.gif)

Repare, com a câmera andando 960 pixels:

- As **moitas** (`depth=0.5`) andam o **dobro**: 1920 pixels. Os **postes** (`depth=1`) andam os 960 da câmera.
- Os **morros** (`depth=2`) andam a metade (480), a **serra** (`depth=4`) um quarto (240) e o **sol** (`depth=8`) um oitavo (120).
- O letreiro `screen` fica sempre no canto: ele não está no mundo, está no vidro da câmera.
- Quanto mais perto (número menor), mais largo o desenho precisa ser: a câmera passa por mais coisa dele. Por isso as moitas se repetem até `x=3090`, e o sol é um só.

**Experimente:** ponha `depth=1` nas montanhas (`layer montes`). Elas passam a andar junto com os postes, e o fundo perde a distância.

### Andar ou aproximar: `zoom=` e `lens=`

Atenção aos nomes: no Weasel, `zoom=` **aproxima a câmera, andando**, e `lens=` é o zoom da lente, com a câmera parada. O mesmo filme tem dois planos: no primeiro só o `zoom=` muda, de 1 para 2; no segundo, só a `lens=`. As duas imagens saem do mesmo código, uma com cada plano (`--from` e `--to` escolhem o trecho do filme):

<details>
<summary>Código dos dois planos</summary>

<!-- gerar: img/11_zoom.gif --from 0s --to 2s -s 0.4 -->
<!-- gerar: img/11_lente.gif --from 2s --to 4s -s 0.4 -->
```weasel
film fps=12
canvas 960 540 bg=#cfe3ef

layer montanhas depth=8
shape monte c=#5b7c99 : 0,330 180,90 380,290 600,70 800,270 960,130 960,540 0,540
layer arvores depth=3
rect tronco1 160,200 20,140 c=#6b4a30
ellipse copa1 170,190 60 c=#2f6e3a
rect tronco2 780,200 20,140 c=#6b4a30
ellipse copa2 790,190 60 c=#2f6e3a
layer palco
rect chao 0,330 960,210 c=#7aa35a
ellipse heroi 480,270 40,64 c=#e94f37 ink=4

layer nome1 screen only=zoom
text n1 30,60 "zoom= de 1 a 2" size=40 c=#1c1f2b bold
layer nome2 screen only=lente
text n2 30,60 "lens= de 1 a 2" size=40 c=#1c1f2b bold

shot zoom dur=2s
at 0.3s camera.zoom=1
at 1.7s camera.zoom=2

shot lente dur=2s
at 0.3s camera.lens=1
at 1.7s camera.lens=2
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZDNauQwEITvfooiuYqhJXn8s6CHaWvaa7O2ZCxtSPL0QfbMkrC7kIsERfVX1T3Oy4pxS06bynN44YS-IVxrwvDTPftRrIxVtfCb7FhjyBwmTrjJlifXVWniTQ5d4N3zdWh93-MHSFlL0B2pnmA7UqYnNESqJXREyrRUcpS251_yjveexPtL3OWRY6tdfEbeY_BRQzekDBEMKV1TyW2Gmi1VsizzlgQ-bqyhW1L6iC0WMzZi-TPIoO2-ATJo-3-Azp4bLz6eUD9xvO9dNjL6cLfM9sp_gJPscUbdnReoSTV1cUlfj7bFHH65-nHsEFfRSH4XCYhheXPvMa5VlteMoGFJNYSnojncBBoM84Q0v4s7d9Fej2bAEJfbJ6T5glwkZLkzzYO5SEjfYFZpihmlAG6_d2dSxRl0sQmeV9n5cnTTRdWX9qtq7tNH_n_Gjxp_jR-q-QA&nome=guia-14-profundidade-22)

</details>

| `zoom=` (a câmera anda) | `lens=` (a lente aproxima) |
|---|---|
| ![Com zoom, o herói vermelho dobra de tamanho, as árvores crescem um pouco e as montanhas quase nada](img/11_zoom.gif) | ![Com a lente, tudo dobra de tamanho junto: o herói, as árvores, que saem do quadro, e as montanhas](img/11_lente.gif) |

- Com `zoom=2`, o herói (`depth=1`) fica duas vezes maior, as árvores (`depth=3`) crescem só um pouco e as montanhas (`depth=8`) quase nada. É o que acontece quando você **anda** na direção do herói.
- Com `lens=2`, **tudo** fica duas vezes maior, até as montanhas. A `lens=` vai de 0.01 a 100 (se não escrever, 1).
- Os letreiros são camadas `screen`: não crescem com nenhum dos dois.

### A névoa da distância: `fog=` e `haze=`

Ao ar livre, o que está longe fica mais claro e apagado, da cor do céu. `fog=` é essa cor; `haze=` diz **a que distância** a névoa já cobriu metade. Este filme tem quatro planos, um com cada névoa; cada imagem é o primeiro quadro de um plano (`--time` escolhe o momento). As camadas têm todas a **mesma cor**, e o número em cada uma é o `depth=` dela.

<details>
<summary>Código dos quatro planos</summary>

<!-- gerar: img/11_nevoa_sem.png --time 0s -s 0.3 -->
<!-- gerar: img/11_nevoa_20.png --time 1s -s 0.3 -->
<!-- gerar: img/11_nevoa_6.png --time 2s -s 0.3 -->
<!-- gerar: img/11_nevoa_2.png --time 3s -s 0.3 -->
```weasel
film
canvas 960 540 bg=#dfe9f0

layer d12 depth=12
shape s12 c=#3d5a80 : 0,300 240,140 480,260 720,120 960,240 960,540 0,540
text t12 720,200 "12" size=44 align=center c=#ffffff bold
layer d6 depth=6
shape s6 c=#3d5a80 : 0,360 300,240 620,330 960,250 960,540 0,540
text t6 300,310 "6" size=44 align=center c=#ffffff bold
layer d3 depth=3
shape s3 c=#3d5a80 : 0,420 360,330 700,410 960,350 960,540 0,540
text t3 830,420 "3" size=44 align=center c=#ffffff bold
layer d15 depth=1.5
shape s15 c=#3d5a80 : 0,480 260,420 560,470 960,430 960,540 0,540
text t15 260,480 "1.5" size=44 align=center c=#ffffff bold
layer d1
rect chao 0,505 960,35 c=#3d5a80
text t1 600,535 "1" size=30 align=center c=#ffffff bold

layer nome0 screen only=sem
text n0 30,70 "sem fog=" size=50 c=#1c1f2b bold
layer nome1 screen only=pouca
text n1 30,70 "haze=20" size=50 c=#1c1f2b bold
layer nome2 screen only=normal
text n2 30,70 "haze=6 (padrão)" size=50 c=#1c1f2b bold
layer nome3 screen only=muita
text n3 30,70 "haze=2" size=50 c=#1c1f2b bold

shot sem dur=1s
shot pouca dur=1s
camera fog=#dfe9f0 haze=20
shot normal dur=1s
camera fog=#dfe9f0
shot muita dur=1s
camera fog=#dfe9f0 haze=2
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lZRRjtsgEIbffYqR96WV0GpggHgrcRiCcRzJNpFxqt29zh6lF6swuK2jpt34AWRr_P3fMBLdeRgrZ6fvNsKLRlAS4XgyT23nXzqsqsG--RlaLqD1l6U3XFSxtxcPkQtw5olaZRuEb4CMEEFIZFwiyAaZ0AgHgYwLTGgmZN5TxLpWi39dYOFiLROIUHNRQzy_eyMl2OF8mozz0-LnFNWtDxzD0G5auljpTUrfOmkEwpytBTKi4qL-7qLXauIItX7IhIoJbSZ0YyIFAulscEBkkmcDumNC0FD-q6aHTLjaRvWsfs1K3do0CEJnvkr7IVtIujMjlcubNKNn9ZhQNXu3gOttSExUpe_fSlsIaESmSEHNSwLhPxNKxBRGjxDd7P0EYRreTPRjhk5p_uyAUEc_QhdOppAVJhh3vBPHP3UTi-9Yl3B1ttD4RuvtuzcCPwETO9gU5tEOhSZ2NA1fLradf3yEr5_A0g47Xs_L5kh7x7usKvZhgXQs7XU2POb3tdvti7Ojn-16bOVGgNJ4Ls7d3K_OVavcf5E_AQ&nome=guia-14-profundidade-23)

</details>

| | |
|---|---|
| ![Sem névoa: todos os morros da mesma cor azul, um colado no outro](img/11_nevoa_sem.png) | ![Com haze=20: os morros de longe ficam só um pouco mais claros](img/11_nevoa_20.png) |
| ![Com haze=6: cada fileira de morros mais clara que a da frente](img/11_nevoa_6.png) | ![Com haze=2: os morros de longe quase somem no céu; só os da frente aparecem](img/11_nevoa_2.png) |

Repare:

- **sem fog=:** tudo da mesma cor. Os morros viram um bloco só, e não dá para saber o que está longe.
- `fog=#dfe9f0` é a **cor do céu** (a mesma do `bg=`). Use sempre a cor do fundo: assim o longe some no céu. `fog=none` tira a névoa.
- `haze=6` (o padrão): a camada `6` está meio apagada, e a `12`, bem mais. O `haze=` vai de 1.05 a 1000.
- `haze=2`: névoa forte. A `6` e a `12` quase desaparecem no céu.
- A névoa só pega o que tem `depth=` maior que 1. A camada da ação (`1`), as mais perto e as `screen` não recebem névoa.

### O efeito de vertigem

Juntando a lente e o zoom, sai o efeito de vertigem do cinema (o "dolly zoom", do filme *Um corpo que cai*): a câmera se afasta (`zoom=` diminui) enquanto a lente aproxima (`lens=` aumenta). O herói fica do mesmo tamanho, e o fundo cresce atrás dele:

<details>
<summary>Código do efeito</summary>

<!-- gerar: img/11_vertigo.gif -s 0.4 -->
```weasel
film fps=12
canvas 960 540 bg=#cfe3ef

layer montanhas depth=8
shape monte c=#5b7c99 : 0,420 180,170 380,380 600,150 800,360 960,210 960,540 0,540
layer morros depth=3
shape morro c=#4f8a56 : 0,470 240,330 520,450 760,320 960,440 960,540 0,540
layer arvores depth=1.6
rect tronco1 160,330 20,140 c=#6b4a30
ellipse copa1 170,320 60 c=#2f6e3a
rect tronco2 780,330 20,140 c=#6b4a30
ellipse copa2 790,320 60 c=#2f6e3a
layer palco depth=1
rect chao 0,460 960,80 c=#7aa35a
ellipse heroi 480,400 40,64 c=#e94f37 ink=4

shot vertigo dur=2s
camera fog=#cfe3ef haze=4
at 0s camera.zoom=1 camera.lens=1
at 2s camera.zoom=0.5 camera.lens=2 ease=linear
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZLdisMgEEbvfYqB3koZf6JmwYeZ2kkTNo1Bs4Xt0y9JtmULvdgbxfHznFHshvEK3Vyj0iLRdKMKrUNoLMLpEg-pY8OdECN9c4Frnhaaeqpw5nnpYxC1p5m3OkOKh-bkU9vCB6C0GkEFlMojmIDSBASHKFWDEBClcbiapFb7vBq38ekqJT9E5ikqJa8i2wVq3C7yCNqiNAah0Shtg-AdSqN3sLXvBVRuufDDoI5OFE4LLCVPKStQbkdqlMri6nQnSwYFj-MwV4aUZ1Kg_G5yW0R3jg39BWnw4R8gDb59A9o7nWlM-dHnDk895fXuv48YtkOeyDT05PZc8gA2oLSIYFE6u6a4tZ3xMEyf0QpR-7zAjcsyXDKcv0rUVSS6ciHo8vMDQE93jlbQAlhh3z_ec75G9ViNPNWo1oR-TeCxecloYKocx2FiKj8&nome=guia-14-profundidade-24)

</details>

![O herói vermelho fica do mesmo tamanho enquanto as árvores, os morros e as montanhas enevoadas crescem atrás dele](img/11_vertigo.gif)

- O herói (`depth=1`) fica do mesmo tamanho porque `zoom=0.5` (metade) e `lens=2` (o dobro) se cancelam nele. Nas camadas de longe, o `zoom=` quase não muda nada, mas a `lens=` dobra tudo: elas crescem.
- `lens=`, `fog=` e `haze=` mudam com `at`, como o resto da câmera (`camera.lens=2`).

### Girar no filme: `at` com `yaw=` e `pitch=`

No filme, o giro muda com `at`, do mesmo jeito que a posição de um ator. Aqui um mapa deita para trás e uma carta vira de costas, ao mesmo tempo:

<!-- gerar: img/11_filme_giro.gif -s 0.75 -->
```weasel
film fps=12 dur=3s
canvas 640 360 bg=#f4efe6
palette ink=#1c1f2b line=5

layer mapa pivot=180,180
rect papel 60,60 240,240 c=#e8d9a8 ink=line
stroke rio w=10 c=#4fc3f7 : 90,100 160,170 120,240 200,290
ellipse vila 230,140 22 c=#e94f37 ink=4

layer carta zsort pivot=485,190
rect frente 400,80 170,220 r=14 c=#fff6e0 ink=line back=verso
rect verso 400,80 170,220 r=14 c=#2e86ab ink=line hidden
text sol 485,205 "SOL" size=40 align=center c=ink z=1 bold

at 0.5s mapa.pitch=0 carta.yaw=0
at 2.5s mapa.pitch=60 carta.yaw=180
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZBLauQwEIb3OsVPeiuakqxW2wHdIDCLnECWS4loxTaS0pn06YPdmQcDsyuo__FVxZTfENfqlMb0XlxXRfDz1VdYQ-gsYXxxh2g4shWrz9waI80Xd1BBRT0ip5ndSYjsP7ngza8ea7ouzamepOpJFA4Nq185w5K0BG1IakMI7sD9NPh-z9tyRG1luTBKWvDh1C4xMXTxjEcMJBURlCWpzgSl7ymaSOqBBOec1sq4puyhO5JqW-q9ZTCxO-8t5hdo8KV53OpS2jev6U9SDd-8sfDcGIZI9gR1Jqk1oThltsAYo2X6jY3Rh4u7cqnL3b2P_zNr7q0f_5hf0zTxLBr_bKhLxsah6YSH5x9PD6jpxs4QfE4vswsbVUFwab7g5hTGJU9C-AY6nur-_eOaWnh1dL_w-Ok_HG0C_Y_A_q1QPX0B&nome=guia-14-profundidade-25)

![Um mapa com um rio deita para trás, ficando achatado; ao lado, uma carta escrita SOL vira e mostra o verso azul](img/11_filme_giro.gif)

- `mapa.pitch=60`: a camada `mapa` inteira deita 60 graus para trás, em volta do `pivot=180,180`.
- `carta.yaw=180`: a camada `carta` dá meia volta. De costas, aparece o verso azul.
- O `at 0.5s` com os valores 0 segura tudo parado até 0,5 s; depois os dois giram até 2,5 s.
- Para girar uma forma só, use o nome dela: `at 2.5s frente.yaw=180`. Isso vale para as formas do próprio arquivo do filme: as formas de dentro de um ator não giram com `at`.

## Opções de profundidade

| Opção | Onde | O que faz | Valores | Se não escrever |
|---|---|---|---|---|
| `z=` | formas, `use`, `emitter` | a distância da tela; positivo é mais perto | qualquer número | 0 |
| `yaw=`, `pitch=` | formas, `layer`, `bone` | os giros em 3D | graus | 0 |
| `persp=` | formas, `layer`, `bone` | a distância do olho; `0` tira a perspectiva | de 0 a 100000 | o dobro do lado maior do `canvas` |
| `thick=` | formas fechadas | a espessura do bloco (no `iso`, a altura) | de 0 a 10000 | 0 |
| `thickc=` | formas fechadas | a cor dos lados do bloco | uma cor (`#hex` ou nome da `palette`) | a cor da forma, um pouco mais escura |
| `back=` | formas fechadas | a forma do verso | o nome de uma forma fechada | a própria forma, espelhada |
| `billboard` | formas, `use` | sempre de pé e de frente | palavra | desligado |
| `zsort` | `layer` | pinta de longe para perto | palavra | a ordem do código |
| `shade=` | `layer` | quanto uma forma virada escurece | de 0 a 2 | 0.5 |
| `pivot=` | `layer` | o eixo do giro; no `floor`, a linha parada | dois números | o meio do `canvas`; no `floor`, o meio da linha de baixo |
| `floor` | `layer` | deita a camada como um chão | palavra | desligado |
| `horizon=` | `layer` com `floor` | a altura do horizonte | pixels, de cima para baixo | 30% da altura |
| `iso` | `layer` | mapa isométrico; `iso=x,y` põe o canto 0,0 em x,y | palavra, ou dois números | desligado (com `iso` sozinho, o canto fica em cima, no meio) |
| `round=` | `bone` | as peças ficam numa bola | raio maior que 0, ou raio,x,y | desligado |
| `^z` | o fim de um ponto (`x,y^z`) de `shape`, `stroke` e `line` | a profundidade do ponto no giro 3D | pixels (positivo: perto) | 0 |
| `solid` | `layer` | as formas da camada ganham volume; com ele: `soft`, `ground=`, `dirs=` | palavra | desligado |
| `merge=`, `paint=`, `shine=`, `shade=`, `solid=lathe`, `drape=`, `folds=` | formas de uma camada `solid` | [as peças com volume](#peças-com-volume-de-verdade-solid) | veja a seção | desligadas |
| `depth=` | `layer`, `actor` (filme) | a distância no filme | de 0.05 a 1000 | 1 |
| `screen` | `layer`, `actor` (filme) | preso na tela | palavra | desligado |
| `lens=` | `camera` (filme) | a lente | de 0.01 a 100 | 1 |
| `fog=` | `camera` (filme) | a cor da névoa | uma cor (`#hex` ou nome da `palette`), ou `none` | sem névoa |
| `haze=` | `camera` (filme) | a distância da meia névoa | de 1.05 a 1000 | 6 |

Na `key`, mudam aos poucos o `z=`, o `yaw=` e o `pitch=` das formas e o `yaw=` e o `pitch=` das camadas e dos ossos. As fichas completas estão na referência: [opções de todas as formas](20-referencia.md#opções-de-todas-as-formas), [`layer`](20-referencia.md#layer), [`bone`](20-referencia.md#bone) e [`camera`](20-referencia.md#camera).

**Cuidado:**
- Fora de uma camada `solid`, é ilusão de peças chatas. Uma forma girada continua chata; o volume vem da espessura, da bola e da ordem. Para um objeto que muda de forma quando gira, use [`solid`](#peças-com-volume-de-verdade-solid), ou desenhe as vistas e troque com `.show=` ([capítulo 9](09-animacao.md#animar-formas-formapropriedadevalor)).
- No Godot, o esqueleto de verdade (`rig=bones`) não gira em 3D. Com `yaw=`, `pitch=`, `z=` ou `iso`, exporte cada quadro pronto (`rig=frames`, o padrão; [capítulo 16](16-jogo-avancado.md#esqueleto-de-verdade-rigbones-experimental)).

## Juntando tudo

Uma vila num mapa isométrico, com casas, uma torre, um poço, caixas empilhadas e árvores. Uma caixa vermelha pula no caminho.

<!-- gerar: img/14_vila_iso.gif -a vila -->
```weasel
canvas 480 330 bg=#26283b
palette ink=#1c1f2b line=3 grama=#9ccc65 terra=#d9c49a caixa=#d7a86e pedra=#90a4ae agua=#4fc3f7 parede=#f4efe6 folha=#4caf50 tronco=#8d5a3b

def caixa
  rect tampa 0,0 30,30 c=caixa ink=line thick=30
end

def arvore
  rect tronco -4,-26 8,26 c=tronco ink=line
  ellipse copa 0,-46 18,24 c=folha ink=line
end

layer chao iso=240,80
rect piso 0,0 220,220 c=grama ink=line
rect caminho 100,0 30,220 c=terra
text placa 172,206 "VILA" size=22 align=center c=ink bold

layer coisas iso=240,80 zsort
rect casa1 20,24 60,56 c=parede ink=line thick=48
shape telhado1 c=#c0392b ink=line z=48 thick=14 : 16,20! 84,20! 84,84! 16,84!
rect torre 150,14 34,34 c=pedra ink=line thick=96
rect casa2 150,120 50,50 c=parede ink=line thick=36
shape telhado2 c=#2e86ab ink=line z=36 thick=12 : 146,116! 204,116! 204,174! 146,174!
ellipse poco 56,176 20 c=pedra ink=line thick=16
ellipse agua 56,176 13 c=agua z=16
use caixa 20,106
use caixa 20,106 z=30
use caixa 56,112
rect pula 102,150 26,26 c=#e94f37 ink=line thick=26
use arvore 210,206 billboard
use arvore 200,80 billboard
use arvore 24,214 billboard

anim vila frames=16 fps=12
key 0 pula.z=0 ease=out
key 6 pula.z=50 ease=in
key 12 pula.z=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZNNb6MwEIbv_IpJubrVeGwcspIPe1xpz3sfjEmsEIyAVG1-_comadJu9wS88_Uwfu14eOUZdI2gFEKztyUZqlVTjNz7ZfEQhqMtpZMdNdCHwVsF-4lPbMudc85UsPhpYlu2O6d3DI7DW_racm08jL5NsR2yZg-8P7MtdedUt4WRJ996W3bad95AF_tDCjruKoRlioOLtqzbilVTFK3v1s4FwOTdAgufRgYUCAqFQnA2hzNtooTlENzRKiz80K71PL3GyX80yBPgWYtnMlALMuDsVbw1KQB834dx9uBiHvesDchakAZnM_E9N8_p-d1P4A4cIczRkkZRY5EHjmGOGZgIBVFCznu8d8hpjk9hOESQeP25NTUvuVj82wJjz45BbkkQGnj68-v3zyeYw8VbIuA-7Afr_LAkDhuGIzSxv5PFMPP8wAaXOU7LbfTMEhKdBoOiShtZT-nrWnVdzAcePSy-P3AbJThbOlQ7au6pF6vra77U8AOkEYQbqPXtUetNEmu9WecvcZo8yAqF1KC0UGnL2UFf5-_MnZjWCkKoUFT4X2ZlPjNTYiZfG_7ErMyNmRKzNkJKswFC_fCyTeQptNWb4maRMboIVRIN5DP7Fl2aj4J0HW4FUoGzWbiklHOyXDY0oZD4r5BI8UFNbSRdnXbuGSSSkBUCmdXapd_pTm2_4tDaer0bQBKzqZrQ903kqf0UxGyY72NakNQPsYKHcILX0DN0E5_8bKWBbpytpOLo3wEz5cvFInievY3nJevmplfXQBiyLumj4C8&nome=guia-14-profundidade-26)

![Uma vila isométrica à noite: um gramado em losango com um caminho de terra e a palavra VILA pintada no chão, uma casa de telhado vermelho, uma torre alta de pedra, uma casa de telhado azul, um poço com água, caixas empilhadas e três árvores de pé; uma caixa vermelha sobe e desce no caminho](img/14_vila_iso.gif)

- **O mapa:** duas camadas com o mesmo `iso=240,80`. O chão fica embaixo, sem `zsort`; as coisas ficam em cima, com `zsort`, para a torre esconder o que está atrás dela.
- **Os blocos:** as casas e a torre são retângulos com `thick=`. Os telhados são quadrados um pouco maiores, levantados com `z=` até o alto das paredes, com `thick=` próprio.
- **A pilha:** o `def caixa` é um bloco de 30 de altura, e `use caixa 20,106 z=30` põe uma caixa em cima da outra.
- **As árvores:** `use arvore … billboard` deixa cada árvore de pé, presa no ponto do `use`.
- **O pulo:** `key 6 pula.z=50` levanta a caixa vermelha 50 pixels no quadro 6. O `ease=out` e o `ease=in` fazem ela frear no alto e acelerar na descida.

**Experimente:** troque o `thick=96` da torre por `thick=140`, e ponha uma terceira caixa na pilha com `use caixa 20,106 z=60`.

## Resumo

- `z=` é a distância da tela, e o `zsort` da camada faz o mais perto ficar por cima.
- `yaw=` e `pitch=` giram formas, camadas e ossos em 3D. `persp=` é a distância do olho, e `shade=` escurece o que vira.
- `thick=` dá espessura, `back=` dá um verso, e `round=` faz um rosto correr por uma bola.
- `x,y^z` dá a cada ponto a sua profundidade: o nariz que sai do rosto, a aba do chapéu.
- `solid` na camada dá volume de verdade às formas: `merge=` funde, `paint=` desenha na superfície, `drape=` faz tecido e `dirs=` gira para todas as direções. Com `include "pessoa.weasel"` ou `"bicho.weasel"`, o boneco já vem pronto, e você só muda as medidas.
- `floor` deita a camada como um chão, com `billboard` para o que fica de pé. `iso` faz um mapa isométrico, em que `thick=` e `z=` sobem.
- No filme, `depth=` dá a paralaxe, `lens=` é a lente e `fog=` e `haze=` são a névoa da distância.

[← Estilos de arte](13-estilos.md) · [Índice](README.md) · [Próximo: Jogo: o personagem no Godot →](15-jogo-personagem.md)
