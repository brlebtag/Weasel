# 18. Filme: atores, planos e câmera

[← Jogo: três vistas](17-jogo-tres-vistas.md) · [Índice](README.md) · [Próximo: Filme: atuação, som e legendas →](19-filme-atuacao.md)

Um arquivo que começa com `film` é um **filme**. Ele põe em cena desenhos que você já fez: os **atores**. Ele divide o tempo em **planos**. E diz o que muda em cada momento. Se você corrigir o personagem no arquivo dele, todo filme que usa esse arquivo muda junto.

O arquivo do filme também desenha: um cenário, um título, uma seta. Tudo o que você aprendeu nos capítulos anteriores vale nele.

Os exemplos deste capítulo usam os personagens da pasta [`exemplos/`](../../exemplos/): o fantasma, o Cavaleiro, a coruja e o cenário de morros. Para rodar um exemplo, salve o arquivo nessa pasta.

## O menor filme: `film` e `canvas`

```
film [fps=n] [dur=tempo]
canvas largura altura [bg=cor]
```

Para testar um personagem em cena, um filme de três linhas basta:

<!-- gerar: img/10_sem_shot.gif -->
```weasel
film fps=12 dur=2s
canvas 480 270 bg=#20263a

# o fantasma tocando a animação "flutua" (hide=ceu tira o céu do arquivo dele)
actor fantasma "fantasma.weasel" 96,20 scale=0.6 anim=flutua hide=ceu
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=Rc07CgIxFIXhPqs4ZBoFGWKUUYss5pqHBjKJ5jEuyEJcx2xMVMTuFD_ncz6McJei1hKmZSUL0xQnKtjuBeRO4HhSnRRy2BBjHRIcxUplJNSkKZoEAkU_0vyY7wnchVYbcSzO3lilbUP1mZCg52fDO8_X5qcEY4NdMtI15f8n_63-ZqnYwHEYVlKgaApWiX74WOqL4Ee8AA&nome=guia-18-filme-1)

![O fantasma flutua sobre um fundo azul-escuro por dois segundos](img/10_sem_shot.gif)

Linha por linha:

- `film fps=12 dur=2s`: um filme de 2 segundos, com 12 quadros por segundo (24 quadros ao todo). Um **quadro** é uma imagem do vídeo.
- `canvas 480 270`: o quadro do vídeo tem 480 pixels de largura e 270 de altura. Para testar, um quadro pequeno é mais rápido. `bg=` é a cor do fundo.
- `actor fantasma …`: põe o arquivo `fantasma.weasel` em cena. As opções do `actor` estão logo abaixo.

**Experimente:** troque `fps=12` por `fps=4`. O filme continua com 2 segundos, mas agora com só 8 quadros: o fantasma anda aos trancos.

O desenho do filme pode ser maior que o quadro: a [câmera](#câmera-camera) escolhe o pedaço que aparece.

| Linha | Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|---|
| `film` | `fps=` | quadros por segundo do vídeo | de 1 a 120 | 24 |
| `film` | `dur=` | quanto o filme dura, num filme sem planos | um tempo (`2s`, `48f`…) | até o último `at`; sem nenhum, 3 s, com um aviso |
| `canvas` | largura, altura | o tamanho do quadro do vídeo | de 1 a 4096 | 1920×1080 |
| `canvas` | `bg=` | a cor do fundo | uma cor, ou `none` | branco |

As opções das legendas (`lang=`, `subs=`, `subsize=` e `subc=`) estão no [capítulo 19](19-filme-atuacao.md#legendas-sub). Um arquivo tem uma linha `film` só.

## Atores: `actor`

```
actor nome "arquivo.weasel" [x,y] [opções]
```

Um **ator** é outro arquivo posto em cena, com tudo o que ele tem: camadas, ossos, animações e luzes.

- `x,y` é o lugar do ator no filme. Sem ele, `0,0`.
- Qual ponto do desenho vai para esse lugar? Se o arquivo tem `unity root=` ([capítulo 16](16-jogo-avancado.md#para-a-unity-unity)), é esse ponto (em geral, entre os pés). Se não tem, é o canto de cima à esquerda do desenho (`0,0`). `origin=` escolhe outro ponto.
- Um ator escrito **antes** do primeiro plano vale para todos os planos. Dentro de um plano, só para aquele.

Os exemplos a seguir mostram cada opção, uma de cada vez.

### O mesmo ator de vários jeitos: `scale=`, `rot=`, `flip=` e `opacity=`

Estas quatro opções mudam **como o ator aparece**, sem mexer no arquivo dele. Aqui, o mesmo Cavaleiro aparece cinco vezes:

<!-- gerar: img/10_ator_jeitos.png -s 0.5 -->
```weasel
film dur=1s
canvas 1800 620 bg=#f4efe6

layer nomes
text t1 180,600 "normal" size=40 align=center c=#1c1f2b
text t2 540,600 "scale=0.5" size=40 align=center c=#1c1f2b
text t3 900,600 "rot=-30" size=40 align=center c=#1c1f2b
text t4 1260,600 "flip=x" size=40 align=center c=#1c1f2b
text t5 1620,600 "opacity=0.35" size=40 align=center c=#1c1f2b

actor a "cavaleiro.weasel" 180,540
actor b "cavaleiro.weasel" 540,540 scale=0.5
actor c "cavaleiro.weasel" 900,540 rot=-30
actor d "cavaleiro.weasel" 1260,540 flip=x
actor e "cavaleiro.weasel" 1620,540 opacity=0.35
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZBBbsMgEEX3PsXI2bbWYIPVLDjMmAwREjYR0DTp6SvaUdWFpXr_nmb-8yGucHnPVpXO0XanAuoNEeYRYbnak9fsee66SE_OsKWVS1f5UaGqBr7MiNBvKa8Ueyjhk61GoBium3W8Vc7g7Ek55cdFvBGMFq84imxxMAfVCc4oak7Vvk54UNSgxllMH8PNPg6KBtQ8iphu5EJ9Whym_x_uyNWUgaB3dKfIIafhg6lw7L-7GY2CLHtIS2Q0wm8hgd0e3KI0WJoIetk93TI09qeCoLyLtuEN_bv7Cw&nome=guia-18-filme-2)

![Cinco Cavaleiros lado a lado: um normal, um com metade do tamanho, um inclinado para a esquerda, um virado para o outro lado e um quase transparente](img/10_ator_jeitos.png)

Repare:

- Os cinco estão com os pés na linha `y=540`. O Cavaleiro tem `unity root=400,560` no arquivo dele: é esse ponto, entre os pés, que vai para o `x,y` do `actor`.
- `scale=0.5` é metade do tamanho (1 é o normal, 2 é o dobro). Com dois números, `scale=1,0.5` muda a largura e a altura separadas.
- `rot=-30` inclina 30 graus. Positivo gira no sentido do relógio; negativo, ao contrário. O giro é em volta do ponto dos pés.
- `flip=x` espelha da esquerda para a direita: o Cavaleiro olha para o outro lado. `flip=y` vira de cabeça para baixo, `flip=xy` faz os dois e `flip=none` desfaz.
- `opacity=0.35` é a transparência, de 0 (invisível) a 1 (normal).

**Experimente:** troque `rot=-30` por `rot=90`. O Cavaleiro deita, com os pés no mesmo lugar.

### O ponto que vai para o `x,y`: `origin=`

O fantasma não tem `unity` no arquivo dele. Sem `origin=`, é o canto de cima à esquerda do desenho que vai para o `x,y`. As cruzes vermelhas marcam o `x,y` de cada um:

<!-- gerar: img/10_ator_origin.png -->
```weasel
film dur=1s
canvas 900 420 bg=#20263a

# front: as cruzes ficam na frente dos atores
layer marcas front
line m1 c=#e94f37 w=4 : 100,90 140,90
line m2 c=#e94f37 w=4 : 120,70 120,110
line m3 c=#e94f37 w=4 : 600,330 640,330
line m4 c=#e94f37 w=4 : 620,310 620,350
text t1 240,400 "sem origin=" size=26 align=center c=#f4efe6
text t2 620,400 "origin=240,350" size=26 align=center c=#f4efe6

actor a "fantasma.weasel" 120,90 scale=0.5 hide=ceu
actor b "fantasma.weasel" 620,330 scale=0.5 hide=ceu origin=240,350
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hY_LasMwFET3_orB2Zpw9YiDA_qYG-UqFdgySErT5uuLHXdREuhqNucMMyGOEy637FRpPKdPLhiIYDXhfHU7Tbo33DQ7hDynegIX-Hx7SEGInickRsiSquAyF3Cds5Rm5G_JmDh7Lk-xGWMSTAre7WSwwRxxdxYnKKJuICi7xEbpV0pTd6Q1lPrFzAvWE3XGEHq75sbZV05TZxQ980BNla-KqqAtdZYIbZEJc47XmFyLEh_idA8e4zU5v5zNS2WwEqTfZL2WrfImLmXmQP_6Dfs6ZzDawKlymXh_Fy4ytuvfgVA8j-Jof8BHvIjzctuc8xtn_WTeSfg77Ac&nome=guia-18-filme-3)

![Dois fantasmas com cruzes vermelhas: no da esquerda, a cruz fica no canto de cima, longe do fantasma; no da direita, a cruz fica na sombra embaixo dele](img/10_ator_origin.png)

Repare:

- **Sem `origin=`**, a cruz fica longe do fantasma, no canto do desenho (onde estaria o céu, que foi escondido). Para pôr esse fantasma no chão, você teria que fazer contas.
- **Com `origin=240,350`**, a cruz fica na sombra embaixo dele. O número é um ponto **do arquivo do fantasma**: lá, a sombra é `ellipse sombra 240,350 …`. Agora o `x,y` é o lugar onde ele pisa.
- As camadas do arquivo do filme ficam atrás dos atores. `front` põe a camada `marcas` na frente deles ([capítulo 19](19-filme-atuacao.md#na-frente-do-ator-front)). Uma camada que um ator cobre inteira, em todos os planos, não aparece: o `--check` avisa e sugere o `front`.

### Esconder camadas e mostrar o fundo: `hide=` e `bg`

Às vezes o arquivo de um personagem traz um cenário próprio: a coruja tem um céu com lua e um galho. `hide=` esconde camadas do ator: os nomes das camadas do arquivo dele, separados por vírgula. `bg` acrescenta o fundo do arquivo do ator (o `bg=` do `canvas` dele).

<!-- gerar: img/10_ator_hide.png -->
```weasel
film dur=1s
canvas 1000 320 bg=#f4efe6

layer nomes
text t1 125,312 "normal" size=22 align=center c=#1c1f2b
text t2 375,312 "hide=ceu" size=22 align=center c=#1c1f2b
text t3 625,312 "hide=ceu,galho" size=22 align=center c=#1c1f2b
text t4 875,312 "bg" size=22 align=center c=#1c1f2b

actor a "coruja.weasel" 125,250 origin=240,404 scale=0.5
actor b "coruja.weasel" 375,250 origin=240,404 scale=0.5 hide=ceu
actor c "coruja.weasel" 625,250 origin=240,404 scale=0.5 hide=ceu,galho
actor d "coruja.weasel" 875,250 origin=240,404 scale=0.5 bg
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdBNbsMgEIbhPacYOVsrgvFPs-EwYzwmVBgkwGmT01dtyaaWGh_geZmPxfkV5i1plYWhcKMMSkoJHUqYrD4tPS88CuHpzglCXDmLwp8FigKFQ9sphCbEtJJvILsHa0Qg72zQhkPhBEaflFELTtUhdG_VXd3M2vB2UHYw4h_ZWvLXeND3cHm-PNmXRpApMQFBY2La3un8wZTZNz-zcZAQk7MuaOxl28sesiHPWp6HCqcd_N79H4Tnqlowu8KIBwu__1I7865zeXXJZL8A&nome=guia-18-filme-4)

![Quatro corujas: a primeira com lua, estrelas e galho; a segunda sem a lua e as estrelas; a terceira sem o galho também; a quarta com o céu noturno inteiro atrás dela](img/10_ator_hide.png)

Repare:

- **normal**: o fundo do arquivo da coruja não aparece, mas as **camadas** dele aparecem. A lua e as estrelas estão na camada `ceu`; o galho, na camada `galho`.
- `hide=ceu` tira a lua e as estrelas; `hide=ceu,galho` tira o galho também. Fica só a coruja, pronta para pousar em qualquer cenário.
- `bg` pinta o fundo do arquivo dela (o degradê da noite), do tamanho do `canvas` dela: um quadrado atrás da coruja.
- Um nome que não é de nenhuma camada do arquivo dá aviso.

### Outras cores: `variant=`

Se o arquivo do ator tem variantes de cor ([capítulo 6](06-componentes.md)), `variant=` escolhe uma. A coruja tem duas, `neve` e `fogo`:

<!-- gerar: img/10_ator_variant.png -->
```weasel
film dur=1s
canvas 750 280 bg=#f4efe6

layer nomes
text t1 125,270 "sem variant" size=22 align=center c=#1c1f2b
text t2 375,270 "variant=neve" size=22 align=center c=#1c1f2b
text t3 625,270 "variant=fogo" size=22 align=center c=#1c1f2b

actor a "coruja.weasel" 125,235 origin=240,404 scale=0.5 hide=ceu,galho
actor b "coruja.weasel" 375,235 origin=240,404 scale=0.5 hide=ceu,galho variant=neve
actor c "coruja.weasel" 625,235 origin=240,404 scale=0.5 hide=ceu,galho variant=fogo
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ndDLbsMgEIXhPU8xcrZWBONbNzzMmAyECoME2L08fZSWRdUsGvUBvl86x_qwwWXPWhVhKB5UYJkk4IuE1emTHdnyLESgD84Q08ZFVH6vUBUonHpcJHSFNzgoe4q1g-I_WSMCBe-iNhwrZzD6pIyyuDaMMCwNN6gjH_ykHmDGX9oml_7UgkxNGQg6k_L-Suc3psKh-14yTJCydz5qHGU_yhGKocBanie4-gtrw3vvKFxT66wPna9Rz3fg5_YWNQ_RGf8XvV9yAw&nome=guia-18-filme-5)

![Três corujas iguais com cores diferentes: marrom, branca e vermelha de olhos azuis](img/10_ator_variant.png)

As três vêm do mesmo arquivo; só a `palette` muda. `variant=none` volta às cores normais.

A variante também troca peças (`show=` e `hide=`), e duas variantes se somam com `+`, como no `--variant` ([capítulo 6](06-componentes.md#trocar-peças-show-e-hide)): `variant=sombra+pedra` põe as cores da `sombra` e a pedra na mão. Assim, um objeto na mão não precisa de uma variante só para cada combinação. Num ator com essas variantes, `at 3s heroi.variant=sombra` tira a pedra no segundo 3.

### Animação e velocidade: `anim=` e `speed=`

`anim=` diz qual animação do arquivo o ator toca. `speed=` muda a velocidade dela: 1 é o normal, 0.5 é a metade, 2 é o dobro e 0 congela.

<!-- gerar: img/10_ator_speed.gif -s 0.4 -->
```weasel
film fps=10 dur=3.2s
canvas 1000 560 bg=#f4efe6

layer chao
rect piso 0,500 1000,60 c=#d8cbb0
text t1 250,545 "anim=jump" size=34 align=center c=#1c1f2b
text t2 750,545 "anim=jump speed=0.5" size=34 align=center c=#1c1f2b

actor a "cavaleiro.weasel" 250,500 scale=0.7 anim=jump
actor b "cavaleiro.weasel" 750,500 scale=0.7 anim=jump speed=0.5
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hc7NTsQwDATge57Caq9V5XSblosfxnGdJSj9UZLdBZ4eASs4AOI-38yEmFYIRyGLsFwynfqhGOHtygUsIoKbEPyZ2jBq0MmYxC-aQR55N1mlwhHLDtg5xI98NyEItcuDeI-m6nOFamFw2LnRQcNbXOnpsh4NlPiqdBqBUzxvJLrV915qrdgw-DsdYP5BoRyqC2Hv_i0xLHXPwNAIXzlpzHt_Uy6ams9PiFCEkxL2M3wt3Jn_jc1_s-9jbw&nome=guia-18-filme-6)

![Dois Cavaleiros pulando: o da esquerda pula duas vezes no tempo em que o da direita, mais lento, pula uma](img/10_ator_speed.gif)

- A animação `jump` do Cavaleiro dura 1,6 segundo (24 quadros a 15 por segundo). Em 3,2 segundos, o da esquerda pula **duas vezes**; o da direita, com `speed=0.5`, pula **uma**.
- Cada ator toca no `fps` da animação dele. Uma animação de 12 fps num filme de 24 fps mostra cada desenho em 2 quadros do vídeo.
- A animação repete até o fim do plano. Uma animação com `once` toca uma vez e para no último desenho.
- Sem `anim=`, o ator fica na pose do desenho, sem animação.

**Experimente:** troque `speed=0.5` por `speed=0`. O Cavaleiro da direita fica parado no primeiro quadro do pulo.

Num ator que anda, `speed=auto` acerta o ritmo das pernas com o andar ([capítulo 19](19-filme-atuacao.md#andar-sem-escorregar-speedauto)).

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `x,y` | o lugar do ator no filme | dois números | `0,0` |
| `origin=` | o ponto do desenho que vai para o `x,y` | um ponto do arquivo do ator | o `unity root=` do arquivo; sem ele, `0,0` |
| `scale=` | o tamanho | um número, ou dois (largura, altura) | 1 |
| `rot=` | o giro, em graus, em volta do `origin=` | um número | 0 |
| `flip=` | o espelho | `x`, `y`, `xy` ou `none` | `none` |
| `opacity=` | a transparência | de 0 a 1 | 1 |
| `anim=` | a animação que ele toca | uma `anim` do arquivo, ou `none` | nenhuma: a pose parada |
| `speed=` | a velocidade da animação | de 0 a 100, ou `auto` ([capítulo 19](19-filme-atuacao.md#andar-sem-escorregar-speedauto)) | 1 |
| `variant=` | as cores e as peças | uma `variant` do arquivo, uma soma (`a+b`), ou `none` | as cores normais |
| `hide=` | esconde camadas do arquivo do ator | nomes de camada, separados por vírgula | nenhuma |
| `depth=` | a distância da câmera ([capítulo 14](14-profundidade.md#paralaxe-depth-e-screen)) | de 0,05 a 1000 | 1 |
| `expr=`, `path=`, `turn=` | a expressão e o caminho ([capítulo 19](19-filme-atuacao.md)) | — | — |
| `hidden` | começa invisível ([abaixo](#aparecer-show-ou-opacity)) | palavra | aparece |
| `bg` | desenha o fundo do arquivo do ator | palavra | sem o fundo |
| `screen` | prende o ator na tela: ele não anda com a câmera | palavra | anda com a câmera |
| `unlit` | ignora a luz do filme ([abaixo](#luz-no-filme)) | palavra | recebe a luz |
| `front` | fica na frente das camadas `front` ([capítulo 19](19-filme-atuacao.md#na-frente-do-ator-front)) | palavra | atrás delas |

A ficha completa está na referência: [`actor`](20-referencia.md#actor).

**Cuidado:**
- Dois atores não podem ter o mesmo nome, e `camera` não pode ser nome de ator. Um ator escrito antes dos planos não pode ser escrito de novo dentro de um plano: dê outro nome.
- O arquivo do ator não pode ser um filme. Para juntar filmes, use `scene` ([capítulo 19](19-filme-atuacao.md#filmes-longos-scene)).

### Um diagrama do Wombat: `actor` com um `.wombat`

O [Wombat](https://github.com/brlebtag/Wombat) é a linguagem de diagramas por código, irmã do Weasel: um arquivo `.wombat` vira um desenho de caixas e setas, arrumadas sozinhas. Um filme que explica um sistema (uma loja, um deploy, o jogo por dentro) mostra o diagrama como um ator:

```
actor loja "docs/loja.wombat" 40,20 scale=0.8
```

- **O Weasel chama o Wombat**, que desenha o diagrama numa pasta ao lado do filme: `.weasel-cache/wombat/`. O diagrama do filme é sempre o do código: mudou o `.wombat`, o filme mostra o novo.
- **Na segunda vez, nada é calculado.** O nome do desenho guardado vem do texto do diagrama: mudou uma caixa, é outro arquivo. A pasta tem um `.gitignore`, então ela não vai para o git.
- **É um ator como os outros:** `x,y` é onde vai o canto de cima, à esquerda, do diagrama; `scale=`, `opacity=`, `at`, a câmera e os planos valem do mesmo jeito. Ele tem uma camada só, `diagrama`, e não tem ossos nem animações.
- **Nítido de perto:** o diagrama é desenhado no tamanho em que aparece. Com a câmera chegando perto (`camera … zoom=3`), as linhas e as letras continuam lisas.
- **Um erro no diagrama aparece no filme**, com a linha do `.wombat` (`loja.wombat:12:5: …`), e o filme não é feito. Os avisos do Wombat (duas caixas uma em cima da outra) viram avisos.
- **Onde está o Wombat:** numa pasta `Wombat` ao lado da pasta do Weasel. Se ele está em outro lugar, diga com a variável `WEASEL_WOMBAT` (a pasta do Wombat).
- **No editor**, o diagrama aparece quando ele é aberto pelo servidor, com a pasta do filme: `npm run web -- --dir pasta` ([capítulo 23](23-editor.md#uma-pasta-do-computador)). Quando o `.wombat` muda na pasta, o diagrama é desenhado de novo. Aberto direto (o `index.html` ou o GitHub Pages), o editor não tem como chamar o Wombat, e avisa.

**Cuidado:** o diagrama tem o fundo branco do Wombat. A exportação de vídeo do próprio editor não mostra o diagrama: exporte pela linha de comando.

## Mudanças no tempo: `at`

```
at tempo alvo.propriedade=valor [alvo.propriedade=valor …] [ease=…]
```

`at` diz o que muda num momento do filme. `at 2s heroi.x=500` põe o herói em `x=500` aos 2 segundos. Ele muda atores, a câmera, luzes, camadas e formas.

**O tempo** se escreve assim: `2s` ou `1.5` (segundos), `500ms` (milissegundos), `48f` (quadros do filme), `1m30s` ou `1m` (minutos). Ele conta do começo do plano; num filme sem planos, do começo do filme.

**Como os valores mudam:**

- O valor escrito na linha `actor` (ou `camera`) é o valor no começo do plano.
- De um `at` para o seguinte, a mudança é **gradual**. O `ease=` diz como ela chega no `at`.
- Para algo ficar parado e só depois andar, repita o valor num `at` anterior: ele fica ali até esse `at`.

### Uma bolinha para os testes

Os próximos exemplos precisam de algo que ande. Este arquivo pequeno é só uma bolinha vermelha:

<!-- arquivo: bolinha.weasel -->
```weasel
canvas 40 40 bg=none
unity root=20,20
ellipse bola 20,20 16 c=#e94f37 ink=3
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=S07MK0ssVjAxAKGkdNu8_LxUrtK8zJJKhaL8_BJbIwMdIwOu1JyczILiVIWk_JxEBbCQgqGZQrKtcqqlSZqxuUJmXratMQA&nome=bolinha)

`unity root=20,20` diz que o ponto que vai para o `x,y` do ator é o **meio da bolinha** (sem isso, seria o canto `0,0`).

### Como o valor chega: `ease=`

Seis bolinhas saem do mesmo lugar ao mesmo tempo e chegam na linha tracejada ao mesmo tempo, cada uma com um `ease=`:

<!-- gerar: img/10_ease.gif -->
```weasel
film fps=12 dur=2.5s
canvas 480 300 bg=#f4efe6

layer nomes
text n1 20,47 "smooth" size=20 c=#1c1f2b
text n2 20,92 "linear" size=20 c=#1c1f2b
text n3 20,137 "in" size=20 c=#1c1f2b
text n4 20,182 "out" size=20 c=#1c1f2b
text n5 20,227 "back" size=20 c=#1c1f2b
text n6 20,272 "step" size=20 c=#1c1f2b
line fim c=#b9ab95 w=2 dash=6,6 : 440,15 440,295

actor b1 "bolinha.weasel" 130,40
actor b2 "bolinha.weasel" 130,85
actor b3 "bolinha.weasel" 130,130
actor b4 "bolinha.weasel" 130,175
actor b5 "bolinha.weasel" 130,220
actor b6 "bolinha.weasel" 130,265

at 0.3s b1.x=130 b2.x=130 b3.x=130 b4.x=130 b5.x=130 b6.x=130
at 2s b1.x=440 ease=smooth
at 2s b2.x=440 ease=linear
at 2s b3.x=440 ease=in
at 2s b4.x=440 ease=out
at 2s b5.x=440 ease=back
at 2s b6.x=440 ease=step
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=dZLNbsMgEITvfooVuVoWLD-OK_Ew4OAG1TaRIU3ap69IQuRK9onRzMcAYgc_TjBcomYIp-uisZGx6s38bSKIIwVOKdhPfRiEG5yqqtH8uAXmMLlYJXdPMDNAWosWSJxCSGcC0f86jRR6fWA9G9C-QMxgh0BGPzuz7IM8g4y3QPy8T4kHdUQg4Zr2MZkxxBaINf3XPqceXItAYnKXLS5fGwY_Zct2xnYSbhrhZOJZq1rBBwhBayYfC3ayqkyfwgKWAbFh9PPZNDdnohsJME5rQQuA28BRFoBvA4y_K8QO0b475DaB-O5QO4TKT0lAGx7BsuauGadgsQhehChCFqGeIu_G114hKORy_RyXEuE6eg5Iifg68nOxxdoO11R8ufbzn5dA_Ts9ucsf&nome=guia-18-filme-8&junto=q1ZKys_JzMtI1CtPTSxOzVGyUkpOzCtLLFYwMQChpHTbvPy81Ji80rzMkkqFovz8ElsjAx0jg5i81JyczILiVIWk_JxEBbCYgqGZQrKtcqqlSZqxuUJmXratsVItAA)

![Seis bolinhas correm até uma linha tracejada: uma acelera e freia, uma vai sempre igual, uma começa devagar, uma chega freando, uma passa da linha e volta, e a última fica parada e pula de uma vez no fim](img/10_ease.gif)

Repare:

- Todas ficam paradas até 0,3 s (o `at 0.3s` repete o lugar de partida) e chegam em `x=440` em 2 s.
- `smooth` (o padrão) sai devagar, acelera e freia. `linear` vai sempre na mesma velocidade.
- `in` sai devagar e chega rápido; `out` sai rápido e **chega freando**.
- `back` passa um pouco da linha e volta.
- `step` fica parada e pula de uma vez quando chega o tempo do `at`.
- Quatro números (`ease=0.6,0,0.2,1`) dão uma curva sob medida, a do `cubic-bezier` do CSS ([capítulo 7](07-movimento.md#uma-curva-sob-medida-ease-com-quatro-números)).
- `b1.x=440` muda só o `x`; o `y` continua o que estava. Para mudar os dois, `b1.pos=440,40`.
- O `ease=` vale para tudo o que está naquele `at`. Para eases diferentes no mesmo tempo, escreva um `at` para cada um, como aqui.

> **Se você já usa a `key`** ([capítulo 7](07-movimento.md)): na `key`, o `ease` diz como o movimento **sai** daquele quadro. No `at`, ele diz como o valor **chega** naquele tempo.

### A mudança só no fim: `in=`

O valor anda **desde o `at` de antes** (ou desde o começo do plano). Num plano de 2 s, `at 2s b.x=440` faz a bolinha andar os 2 s inteiros. Para ela ficar parada e andar só no fim, diga quanto a mudança dura com `in=`:

<!-- gerar: img/18_in.gif -->
```weasel
film fps=12 dur=2.5s
canvas 480 160 bg=#f4efe6

layer nomes
text n1 20,57 "sem in=" size=20 c=#1c1f2b
text n2 20,117 "in=0.4s" size=20 c=#1c1f2b
line fim c=#b9ab95 w=2 dash=6,6 : 440,15 440,145

actor b1 "bolinha.weasel" 130,50
actor b2 "bolinha.weasel" 130,110

at 2s b1.x=440
at 2s b2.x=440 in=0.4s
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=bc7NasMwEATgu55icK7GaFXJaQr7MJKzagSyXLxu8_P0JSS55TTM8B0mlzoj_yiTw_F3ZTcENVNsf1HhPy1otEjfvMtesozG1HiVFW2ZRc0mlw2N4Gwf9uhUZpTGHbTchJ3FxDuaKLv0lO4uifboSmM7eH1Ha2mCXOb7lA4xHQLO7HCMeuKxH_EF721P4RE-GBOnbVmRCF1aammnOJwlqtQO9GH7YF_AvQdE1pi4wSkSDRf23r6qe1Q87_4D&nome=guia-18-filme-9&junto=q1ZKys_JzMtI1CtPTSxOzVGyUkpOzCtLLFYwMQChpHTbvPy81Ji80rzMkkqFovz8ElsjAx0jg5i81JyczILiVIWk_JxEBbCYgqGZQrKtcqqlSZqxuUJmXratsVItAA)

![Duas bolinhas chegam juntas na linha tracejada: a de cima anda o tempo todo; a de baixo fica parada e corre só no fim](img/18_in.gif)

- Com `in=0.4s`, a bolinha de baixo fica parada até 1,6 s e chega em 2 s, como a de cima.
- O `in=` vale para tudo o que anda aos poucos na linha: o lugar, o `zoom=`, as cores, a expressão (`at 5s heroi.expr=bravo in=0.2s`: o rosto muda num instante, em vez de ir mudando desde o `at` de antes).
- Ele nunca começa antes do `at` de antes: se o `in=` é maior que o espaço entre os dois, a mudança dura o espaço todo, como sem `in=`.
- O que troca de uma vez (`anim=`, `show=`, `flip=`) não muda com `in=` (aviso).

### Contando a partir do anterior: `+`

Com `+` na frente, o tempo conta **do `at` de cima**. Assim, para atrasar a sequência inteira, basta mudar o primeiro tempo.

<!-- gerar: img/10_at_mais.gif -->
```weasel
film fps=12 dur=3s
canvas 480 200 bg=#f4efe6

layer pontos
ellipse p1 60,150 5 c=#b9ab95
ellipse p2 180,60 5 c=#b9ab95
ellipse p3 300,150 5 c=#b9ab95
ellipse p4 420,60 5 c=#b9ab95

actor bola "bolinha.weasel" 60,150

at 0.5s bola.pos=60,150
at +0.5s bola.pos=180,60
at +500ms bola.pos=300,150
at +6f bola.pos=420,60
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fc7LCoMwEIXhfZ7ioMuKjJeILvIwE5u0QjTB2Ja-fUEFW0q7nW8O_HZwI2yIqihxvs2qiqLn6c4RdUsoiaAvKrW1saYRwvHTzAh-WnwUxrkhRINQoKGskASJXqW6Y93JQ0sULWXND61Q0Z9xjbr8GgvuFz9De8dItHfDdOX8YTgal-wpQvACymVcv_Lgo9qBF5w-YctbQRKNb7KnrdTY4741vQA&nome=guia-18-filme-10&junto=q1ZKys_JzMtI1CtPTSxOzVGyUkpOzCtLLFYwMQChpHTbvPy81Ji80rzMkkqFovz8ElsjAx0jg5i81JyczILiVIWk_JxEBbCYgqGZQrKtcqqlSZqxuUJmXratsVItAA)

![A bolinha fica parada meio segundo e depois vai de ponto em ponto, em zigue-zague, meio segundo para cada trecho](img/10_at_mais.gif)

Repare:

- `at 0.5s` é o tempo de verdade: a bolinha espera até 0,5 s.
- `at +0.5s` é 0,5 s **depois do anterior**: 1 s. O seguinte é 1,5 s, e o último, 2 s.
- `+0.5s`, `+500ms` e `+6f` são o mesmo intervalo aqui: 500 ms são meio segundo, e 6 quadros (`f`) num filme de 12 quadros por segundo também.

**Experimente:** troque o primeiro `at 0.5s` por `at 1.5s`. A sequência inteira começa um segundo mais tarde, sem mudar mais nada.

### Aparecer: `show` ou `opacity`

Um ator com `hidden` começa invisível. `show=1` faz ele aparecer **de uma vez**. Para aparecer **aos poucos**, use `opacity` de 0 a 1.

<!-- gerar: img/10_aparece.gif -s 0.6 -->
```weasel
film fps=12 dur=2.5s
canvas 800 360 bg=#20263a

layer nomes
text t1 200,345 "hidden + show=1" size=26 align=center c=#f4efe6
text t2 600,345 "opacity de 0 a 1" size=26 align=center c=#f4efe6

actor a "fantasma.weasel" 200,300 origin=240,350 scale=0.6 hide=ceu hidden
actor b "fantasma.weasel" 600,300 origin=240,350 scale=0.6 hide=ceu opacity=0

at 0.5s b.opacity=0
at 1s a.show=1
at 2s b.opacity=1
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jdDBboMwDAbge57iFz2uikyAaJc8jAkGItFQ4bRd9_TTBNN2mLQd_cv69NtjWi4Yrxpqh-G2BWc7NZHznRWvRGg8oZ_CyZHzDRuz8FM25PUiaoq8FZQajujctB2qOQ2DZLxA5_UR6gqa3iU4D17SlEOUXGRDDKexlVH8ATj4L2C9ckzliUFAYPwtGI5l3cCoRs6F9cL2IayyVHsrIqxbmlIOrqVz0xE08iKBrMecBglRbthrH1T_C-X_TR0HBDKGC8h2it5-h1xQK9ju__kc3c-F-gM&nome=guia-18-filme-11)

![O fantasma da esquerda surge de repente; o da direita aparece aos poucos, como uma assombração](img/10_aparece.gif)

- `at 1s a.show=1`: o `show` troca de uma vez, como um interruptor. 1 aparece, 0 some.
- `b.opacity` vai de 0 (em 0,5 s) até 1 (em 2 s): o fantasma da direita vai ficando visível.

Uma **forma** ou uma **camada** do arquivo do filme funciona do mesmo jeito: com `hidden`, ela começa invisível, e `at … nome.show=1` faz ela aparecer.

<!-- gerar: img/10_aparece_forma.gif -s 0.6 -->
```weasel
film fps=12 dur=2s
canvas 800 300 bg=#20263a

ellipse lua 200,150 70 c=#f4efe6 hidden

layer placa hidden
rect fundo 460,100 280,100 r=16 c=#e94f37
text fim 600,168 "Fim" size=48 align=center bold c=#ffffff

at 0.5s lua.show=1
at 1.2s placa.show=1
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=NY67jsMgFER7vmKUtJF1wQ5xCtr9DwKXBAljC3B2N18fOY9pRjrFnAkxTQhLNVLBr8WoKpzNd1sxEqEnwuVq9oqU7q0QnFJcKiOtForoII-EE8GZfRg4sMYtes9ZiGT_uWBJ1tkvK-wawpr9jEHTQRJBje8uRupthM9D6E-i8V9DiBP0ptAjdj9x2qHGB5thhE3xmo3j3LjgMif_8r8ihG2g7li3h129zb9Gbkh2qr7ffOAT&nome=guia-18-filme-12)

![Num fundo escuro, primeiro aparece uma lua clara à esquerda; depois, de uma vez, uma placa vermelha escrita Fim à direita](img/10_aparece_forma.gif)

- `lua` é uma forma com `hidden`: ela some até `at 0.5s lua.show=1`.
- `placa` é uma camada com `hidden`: a camada inteira (o retângulo e o texto) aparece em 1,2 s.
- Sem nenhum `show=1`, uma forma com `hidden` nunca aparece: ela só serve para outras formas usarem (em `cut=`, `clip=`…). Se um `at` muda a `opacity` ou o `draw` dela sem `show=1`, o Weasel avisa.
- Também dá para fazer sem `hidden`: `at 0s nome.show=0` esconde no começo.
- Numa animação, é igual: `key … forma.show=1` mostra uma forma com `hidden` só naquela animação ([capítulo 9](09-animacao.md#peças-que-começam-escondidas-hidden-e-show1)).

### Camadas e formas do filme

O arquivo do filme também desenha: um mapa, uma seta, um título. Essas formas e camadas mudam com `at`, sem precisar de outro arquivo.

<!-- gerar: img/10_rota.gif -->
```weasel
film fps=10 dur=2.8s
canvas 480 270 bg=#9fd3ef

layer mapa
shape ilha c=#e8d9a8 ink=4 inkc=#8d6e4a : 40,210 90,90 220,50 360,40 440,120 420,230 250,250
ellipse lago 250,150 40,26 c=#9fd3ef

layer caminho
stroke rota w=5 c=#e94f37 : 90,200 150,130 250,200 330,110 390,80
shape bandeira c=#e94f37 : 390,80! 390,40! 420,50! 390,60!

layer titulo
text nome 240,262 "A ilha do tesouro" size=26 align=center c=#1c1f2b bold

at 0s titulo.opacity=0 titulo.blur=10 rota.draw=0 bandeira.show=0
at 1s titulo.opacity=1 titulo.blur=0
at 0.5s rota.draw=0
at 2.4s rota.draw=1 bandeira.show=1
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ZZHRbuMgFETf-Yqb5hVZA8auXYmH_ZRrGyeoxFiGbLb79RVuUjW7LyBGV2dmLrMPF5rXZBVoum5WV10SIy-_OZHpQPoVNJzssZ-n2s1CBP5wG114ZZHOvDry4cw02qPrpp478su7NeUc7bGbWmeY3shAagXqIXuQ1pANqG4hDcgYSKVBRkPqGqQbSN1AuBD8mhwFPsVdVA12TlvMntOMfPHLOYqUt_juaIuZ6WabPVVv5vqV3oq3BkgV0sMGoLqGVApU95Ad7pUGXibnN34CfE0c9tvgsAdu7u8Wh0eW7PM1RJHdn0xLvDjSe2hNL7--VjVFyi7F6xZfKPm_zuqWOPjTYke35NLGHtWoZj3QEMMkBGdCunOruPLo84fFQxjCdSt_V0pX08Y3i-_8VTrHm0UhqP8I6omwD6Fq0k9Q0XRlfmrqH7j6BA&nome=guia-18-filme-13)

![Um mapa de ilha: o título surge desfocado e fica nítido, uma linha vermelha se desenha pelo caminho e uma bandeira aparece no fim](img/10_rota.gif)

Repare:

- `titulo` é uma **camada**: `titulo.opacity` e `titulo.blur` (o desfoque, em pixels) mudam a camada inteira. O título aparece desfocado e fica nítido em 1 s.
- `rota` é uma **forma** (um `stroke`): `rota.draw` vai de 0 (nada desenhado) até 1 (inteira), entre 0,5 s e 2,4 s ([capítulo 9](09-animacao.md#desenhar-aos-poucos-draw)).
- `bandeira.show=0` em 0 s esconde a bandeira; `bandeira.show=1` em 2,4 s mostra de uma vez.
- Os `at` não precisam estar em ordem de tempo: cada propriedade junta os tempos dela. Mas os que usam `+` contam a partir da linha de cima.

**Experimente:** no `at 2.4s`, troque `rota.draw=1` por `rota.draw=0.5`. A linha para na metade do caminho, e a bandeira aparece sozinha no fim.

### O que o `at` muda

| Alvo | Muda aos poucos | Troca de uma vez |
|---|---|---|
| ator | `pos`, `x`, `y`, `scale`, `rot`, `opacity`, `depth`; `expr`, `along` e `morph` ([capítulo 19](19-filme-atuacao.md)) | `anim`, `speed`, `flip`, `show`, `variant` |
| câmera ([abaixo](#câmera-camera)) | `pos`, `x`, `y`, `zoom`, `rot`, `shake`, `offset`, `fade`, `fadec`, `lens`, `fog`, `haze` | `follow`, `lag` |
| luz do filme ([abaixo](#luz-no-filme)) | `power`, `radius`, `glow`, `aim`, `cone`, `c` | — |
| camada do filme | `opacity`, `blur`, `glow`, `tint`, `brightness`, `saturate`, `contrast`, `hue`, `yaw`, `pitch` | `show` |
| forma do filme | `draw`, `opacity`, `yaw`, `pitch`, `z` | `show` |

- Trocar `anim` recomeça a animação nova do primeiro quadro. Para misturar uma animação na outra, ou continuar no mesmo ponto do passo, veja o [capítulo 19](19-filme-atuacao.md#trocar-de-animação-blend-e-phase).
- O `tint` de uma camada só muda com `at` se a camada já tem `tint=cor,quanto`. A ordem das camadas (`above=`, `below=`) não muda com `at`.
- A luz muda a força, o tamanho e a cor, mas não muda de lugar.
- O giro em 3D (`yaw`, `pitch`, `z`) está no [capítulo 14](14-profundidade.md#girar-no-filme-at-com-yaw-e-pitch).
- As formas de dentro dos atores não mudam com `at`: elas mudam pelas animações dos atores.

A ficha completa está na referência: [`at`](20-referencia.md#at).

**Cuidado:**
- Num filme com planos, o `at` fica dentro de um plano. Um `at` antes do primeiro `shot` dá erro.
- Um `at` depois do fim do plano dá aviso.

## Câmera: `camera`

```
camera [x,y] [opções]
```

A câmera escolhe o pedaço do filme que aparece no quadro. O ponto `x,y` fica **no centro do quadro**. Sem `x,y`, a câmera olha para o centro do `canvas` do filme, e com `zoom=1` mostra o desenho exatamente como foi feito.

- Uma `camera` **antes** dos planos vale para todos.
- Uma `camera` dentro de um plano começa igual à do filme e muda só o que a linha diz.

### Um cenário para filmar

Para ver a câmera trabalhar, é bom ter um desenho **mais largo que o quadro**. Este arquivo é um desenho comum (não é filme): uma rua com quatro casas numeradas, com 1920 pixels de largura. Os exemplos da câmera põem esta rua em cena como um ator.

![Uma rua comprida com quatro casas coloridas, numeradas de 1 a 4, e um sol no canto](img/10_vila.png)

<details>
<summary>O <code>vila.weasel</code></summary>

<!-- arquivo: vila.weasel -->
<!-- gerar: img/10_vila.png -s 0.5 -->
```weasel
canvas 1920 540 bg=#bfe3f5
palette ink=#1c1f2b line=4

def casa cor=#e94f37
  rect parede -80,-140 160,140 c=cor ink=line
  shape telhado c=#7a3b2e ink=line : -100,-140! 0,-220! 100,-140!
  rect porta -20,-70 40,70 c=#5b3a29 ink=line
end

layer chao
ellipse sol 1760,90 50 c=#ffd34d
rect grama -800,400 3520,400 c=#8bc34a

layer casas
use casa 240,400 cor=#e94f37
use casa 720,400 cor=#f2a65a
use casa 1200,400 cor=#4fc3f7
use casa 1680,400 cor=#b39ddb
text n1 240,315 "1" size=40 align=center c=ink bold
text n2 720,315 "2" size=40 align=center c=ink bold
text n3 1200,315 "3" size=40 align=center c=ink bold
text n4 1680,315 "4" size=40 align=center c=ink bold
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZDNboMwEITvfoptuIK0_iGESn6Ytb1OUFxAmFZtn74CIsKtOdny7DczXk_9F2WQrUKoDYK72sJF1rEWIyWeZ4auv9tCehmVg9T1bI0QgSN4ygR-mGzBrYm6EQAT-xlGmjgwVBcsK2kQ5BnL5fTWD9PqtrgIgHyjkWHmdKMwgLdFQ9op3kfgHSqJm8sbYFkphW-wv-x5wzQTVArLqkEwWDZLVlE7Tap95nEfhEj0wxP4Gw2CU-rGzJCHBLI5Y9ki1CsZY9AmiNX8OtEHLX_B0iCCrtV28ba4OK8N7Z6UKYvPzNtelHnMHfazi406iFHRuaanKBUeVBO9jgdUni8H1ek2BCdm_p6hl2uoljWc5Aly98vWIFDqrr313M9LSdv1d3BDCg9GrV1WRr3K6K3iCulXIbM1XyHzL_QH&nome=vila)

</details>

- A grama vai além das bordas (de `x=-800` até `x=2720`), para não aparecer um buraco quando a câmera inclina ou passa do fim da rua.
- Os filmes usam um quadro de 960×540, a metade da largura da rua. A câmera mostra só um pedaço de cada vez.

### Olhar e aproximar: `x,y` e `zoom=`

<!-- gerar: img/10_camera_zoom.gif -s 0.5 -->
```weasel
film fps=12
canvas 960 540 bg=#bfe3f5
actor vila "vila.weasel" 0,0

shot perto dur=3s
camera 480,270
at 0.5s camera.pos=480,270 camera.zoom=1
at 1.5s camera.pos=720,320 camera.zoom=2
at 2.2s camera.pos=720,320 camera.zoom=2
at 3s camera.pos=480,270 camera.zoom=1
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jc3BDoIwEATQe79ig1fSLFsQOfRjFmyVhNqmWzHx6w1RD3rRyxxmXjJ-XgL4JLYhNfFlZYFhj9C1COPJ7kbvjO8UTyVmWOeFodpS3xyLWyrAGpWScyyQXC4RjtdsjaiJg8sM7QFr6lFxAdSdwLPWKYp9Te_qHmOwzQabL9gT1oY-IW2QNP0Hze_jBw&nome=guia-18-filme-15&junto=jZDNjpwwEIRfpReuELV_GIaR_Ca-tO32DFqvGWH2J1ntu0dAMuGWPdly9VdV7c_qbUz0452pcKoulaf8RgXEIBE6jeCupnaRVexsvlPiZWEY87OphRdROkhjZqNttjlwBE-FwE-zqXnQUfU2A8zsF7jTzIGhPWPTCo0gTtispzd-mjfD1WgdLze6MyycbhQm8KbuSTnJjxm4QCtwt3kCbFop8QkeL_8Sp3khaCU2bY-gsenXtLpziuRwSOQc1vaJfvIM_kaTzZzSeC8MZUog-hM2A0K30TEGpYPNW8J1phdaV8JGI4Lq5H7xpj47rzQdfKlQsfm18P5FUv8ZPX7VQ-3lQY2STh0dVCHxIOvoVTzC4nQ-yE4NITibF_5YIIstWIkObCVsBWX8xUYjUBqv2XjOy9rVjPkZ3JTCX0xujXZMfh9Te9WdU9_n9L7Dzun_c9XXbw)

![A câmera mostra as casas 1 e 2, aproxima até a casa 2 ocupar o quadro, espera e volta](img/10_camera_zoom.gif)

Linha por linha:

- `actor vila "vila.weasel" 0,0`: a rua inteira, com o canto `0,0` dela no `0,0` do filme.
- `shot perto dur=3s`: um plano de 3 segundos ([abaixo](#planos-shot)). Num filme com planos, a câmera e os `at` ficam dentro deles.
- `camera 480,270`: a câmera olha para o ponto `480,270`, que fica no centro do quadro. Como o quadro tem 960×540, ela mostra de `x=0` até `x=960`: as casas 1 e 2.
- `at 0.5s camera.pos=480,270 camera.zoom=1`: em 0,5 s, a câmera ainda está onde começou. Assim ela fica parada até 0,5 s e só depois anda.
- `at 1.5s camera.pos=720,320 camera.zoom=2`: em 1,5 s, ela olha para a casa 2 (`x=720`), com tudo **duas vezes maior**.
- `at 2.2s …` repete o mesmo valor: a câmera espera ali até 2,2 s. Depois volta ao começo em 3 s.

**Experimente:** troque `camera.zoom=2` por `camera.zoom=0.5`. A câmera se afasta e mostra quase a rua toda.

### Inclinar e tremer: `rot=` e `shake=`

`rot=` inclina o quadro, em graus. `shake=` faz a câmera tremer, em pixels: bom para um tombo, uma explosão, um pouso.

<!-- gerar: img/10_camera_rot.gif -s 0.5 -->
```weasel
film fps=12
canvas 960 540 bg=#bfe3f5
actor vila "vila.weasel" 0,0

shot inclina dur=3s
camera 480,270
at 0.5s camera.rot=0
at 1.2s camera.rot=15
at 1.6s camera.rot=15 camera.shake=0
at 1.7s camera.shake=20 ease=linear
at 2.4s camera.shake=20
at 2.5s camera.shake=0 camera.rot=15
at 3s camera.rot=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=Zc5BCoMwEAXQfU4xtFsJYzTaLnKYMU1qaNSSSe31ixUX6mZgHv_D9yEO4N9sSiUsjTMx3BsEXSN0T3PtvKu8FmTzlGAOkeCyXPl1xC5eAAsUgvspQxhtDCPB45NMxcLS4BJBfcNCtSgoA0rNsLJMUzZ_LKXaYalXbQ66fdzTy23VlvesEJZZJobRUVoyStanzOr64HheUe3n_gA&nome=guia-18-filme-16&junto=jZDNjpwwEIRfpReuELV_GIaR_Ca-tO32DFqvGWH2J1ntu0dAMuGWPdly9VdV7c_qbUz0452pcKoulaf8RgXEIBE6jeCupnaRVexsvlPiZWEY87OphRdROkhjZqNttjlwBE-FwE-zqXnQUfU2A8zsF7jTzIGhPWPTCo0gTtispzd-mjfD1WgdLze6MyycbhQm8KbuSTnJjxm4QCtwt3kCbFop8QkeL_8Sp3khaCU2bY-gsenXtLpziuRwSOQc1vaJfvIM_kaTzZzSeC8MZUog-hM2A0K30TEGpYPNW8J1phdaV8JGI4Lq5H7xpj47rzQdfKlQsfm18P5FUv8ZPX7VQ-3lQY2STh0dVCHxIOvoVTzC4nQ-yE4NITibF_5YIIstWIkObCVsBWX8xUYjUBqv2XjOy9rVjPkZ3JTCX0xujXZMfh9Te9WdU9_n9L7Dzun_c9XXbw)

![A câmera inclina, a rua fica torta, a imagem treme por um instante e volta a ficar reta](img/10_camera_rot.gif)

Repare:

- `camera.rot=15` inclina **a câmera** 15 graus. Por isso o desenho aparece torto para o outro lado, como numa foto tirada com a câmera torta.
- O tremor liga rápido (de 1,6 a 1,7 s, com `ease=linear`), fica em 20 pixels até 2,4 s e desliga em 0,1 s. O tremor é macio: a câmera balança, mas não pula de um lugar para outro.

### Seguir um ator: `follow=`, `offset=` e `lag=`

Em vez de dizer a posição da câmera a cada momento, ela pode **seguir um ator**. Aqui o fantasma atravessa a rua duas vezes: no primeiro plano, a câmera vai grudada nele; no segundo, um pouco atrás.

<!-- gerar: img/10_camera_segue.gif -s 0.5 -->
```weasel
film fps=10
canvas 960 540 bg=#bfe3f5
actor vila "vila.weasel" 0,0
actor fantasma "fantasma.weasel" 150,470 origin=240,350 scale=0.5 hide=ceu

layer placa1 screen only=junto
text p1 480,50 "follow=fantasma" size=36 align=center c=#1c1f2b bold
layer placa2 screen only=atrasado
text p2 480,50 "follow=fantasma lag=0.6" size=36 align=center c=#1c1f2b bold

shot junto dur=2s
camera follow=fantasma offset=0,-200
at 0.2s fantasma.pos=150,470
at 1.8s fantasma.pos=1750,470

shot atrasado dur=2s
camera follow=fantasma offset=0,-200 lag=0.6
at 0.2s fantasma.pos=150,470
at 1.8s fantasma.pos=1750,470
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=pdDBbsIwDAbge57CKteuckIL7OCHcVOndApJlQQYe_qJjaINadKmXSJLv-Uvtpv8AdycSaOyHE6c4XmD0LUI_Uir3snadYptiQlOk2eorm9zFs7iK8Aab6HjUDgfGKqlujfpDut2ixDTNE6BTIv1ukPIlr0QNh3sp0HIylEpzxdJMHu2rCHbJBIgBn-hl2MoURV5LTBraHdYdwiVi97HMy1iBXl6E1pvgP00BrISiiSwtNJWO9NDH_3w1TDfDC6JMw8LY35iwPNI2Gx-x6m8jwU-_g_DMZHJyvJBEsPj2OhclkJYPxlExQWwMfl-2GaOmW6nvIa62T2G21v6SS7r_EVdVvuH_g4&nome=guia-18-filme-17&junto=jZDNjpwwEIRfpReuELV_GIaR_Ca-tO32DFqvGWH2J1ntu0dAMuGWPdly9VdV7c_qbUz0452pcKoulaf8RgXEIBE6jeCupnaRVexsvlPiZWEY87OphRdROkhjZqNttjlwBE-FwE-zqXnQUfU2A8zsF7jTzIGhPWPTCo0gTtispzd-mjfD1WgdLze6MyycbhQm8KbuSTnJjxm4QCtwt3kCbFop8QkeL_8Sp3khaCU2bY-gsenXtLpziuRwSOQc1vaJfvIM_kaTzZzSeC8MZUog-hM2A0K30TEGpYPNW8J1phdaV8JGI4Lq5H7xpj47rzQdfKlQsfm18P5FUv8ZPX7VQ-3lQY2STh0dVCHxIOvoVTzC4nQ-yE4NITibF_5YIIstWIkObCVsBWX8xUYjUBqv2XjOy9rVjPkZ3JTCX0xujXZMfh9Te9WdU9_n9L7Dzun_c9XXbw)

![O fantasma atravessa a rua: primeiro sempre no meio do quadro; depois ele escapa para a direita e a câmera chega atrasada até ele](img/10_camera_segue.gif)

Repare:

- `follow=fantasma`: o ponto do fantasma (a base da sombra, por causa do `origin=`) fica no centro do quadro.
- `offset=0,-200`: a câmera olha 200 pixels **acima** desse ponto. Sem isso, o chão ficaria no meio do quadro, e o céu ocuparia metade da imagem.
- `lag=0.6`: a câmera vai atrás do fantasma com atraso, sem trancos. O número é em segundos: quanto maior, maior o atraso. Em 0,6 s, ela anda uns dois terços do caminho até ele.
- `layer placa1 screen only=junto`: um letreiro **preso na tela** (`screen`), que não anda com a câmera e só aparece no plano `junto` (o `only=` com o nome do plano).
- `at 2s camera.follow=coruja` troca de ator no meio do plano, de uma vez, e `follow=none` para de seguir.

**Experimente:** troque `lag=0.6` por `lag=2`. A câmera fica tão atrasada que o fantasma sai do quadro antes de ela chegar.

### Escurecer e clarear: `fade=` e `fadec=`

`fade=` cobre o quadro com uma cor: 0 é a imagem normal; 1 é só a cor. `fadec=` é essa cor: preto, se você não disser outra.

<!-- gerar: img/10_camera_fade.gif -s 0.5 -->
```weasel
film fps=12
canvas 960 540 bg=#bfe3f5
actor vila "vila.weasel" 0,0

shot apaga dur=2s
at 0.5s camera.fade=0
at 1.5s camera.fade=1 ease=linear

shot clarao dur=2s
camera fade=1 fadec=#ffffff
at 0.2s camera.fade=1
at 1.2s camera.fade=0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=XY3LCoMwFET3-YpBt0Wutha6yMeMMbFCfJCo_f2Sxm68i7lwGM640U9wa9R1owzngxGvp6B9CLpBl52zd9cqmm0JOEZPFCmrj2W0voDcRKn4XjZw5UD0e9BNVNwgVRthONnAyrG3WhKtr7RGMmk_zpbhVBnPwOXvym2c7fSMLt3v8k5zMeadC5Uv&nome=guia-18-filme-18&junto=jZDNjpwwEIRfpReuELV_GIaR_Ca-tO32DFqvGWH2J1ntu0dAMuGWPdly9VdV7c_qbUz0452pcKoulaf8RgXEIBE6jeCupnaRVexsvlPiZWEY87OphRdROkhjZqNttjlwBE-FwE-zqXnQUfU2A8zsF7jTzIGhPWPTCo0gTtispzd-mjfD1WgdLze6MyycbhQm8KbuSTnJjxm4QCtwt3kCbFop8QkeL_8Sp3khaCU2bY-gsenXtLpziuRwSOQc1vaJfvIM_kaTzZzSeC8MZUog-hM2A0K30TEGpYPNW8J1phdaV8JGI4Lq5H7xpj47rzQdfKlQsfm18P5FUv8ZPX7VQ-3lQY2STh0dVCHxIOvoVTzC4nQ-yE4NITibF_5YIIstWIkObCVsBWX8xUYjUBqv2XjOy9rVjPkZ3JTCX0xujXZMfh9Te9WdU9_n9L7Dzun_c9XXbw)

![A rua escurece até ficar preta; depois aparece tudo branco, e a rua volta aos poucos de dentro do branco](img/10_camera_fade.gif)

- No plano `apaga`, a imagem escurece de 0,5 s até 1,5 s: o fim de uma cena.
- No plano `clarao`, a `camera` do plano já começa com `fade=1` e `fadec=#ffffff` (tudo branco) e volta ao normal até 1,2 s: um clarão, um raio, um susto.

### Longe e perto: `depth=`

Quando a câmera anda, o que está **longe** deveria andar menos que o que está perto: é a **paralaxe**. No Weasel, ela vem do `depth=` de cada camada ou de cada ator. `depth=1` é a distância da ação, `depth=2` está duas vezes mais longe, e `depth=0.5` passa mais rápido, perto da câmera. Num ator, o `depth=` multiplica o das camadas dele: uma camada `depth=2` num ator `depth=3` fica a 6. A paralaxe, a lente (`lens=`) e a névoa da distância (`fog=` e `haze=`) estão no [capítulo 14](14-profundidade.md#profundidade-no-filme).

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `x,y` | o ponto que fica no centro do quadro | dois números | o centro do `canvas` |
| `zoom=` | aproxima (2 é tudo duas vezes maior) ou afasta (0.5) | de 0,01 a 100 (no `at`, até 1000) | 1 |
| `rot=` | inclina o quadro, em graus | um número | 0 |
| `shake=` | o tremor, em pixels | de 0 a 1000 | 0 |
| `follow=` | segue um ator | o nome de um ator, ou `none` | não segue |
| `offset=` | desloca o ponto seguido | `dx,dy` | `0,0` |
| `lag=` | o atraso ao seguir, em segundos | de 0 a 10 (no `at`, até 100) | 0 |
| `fade=` | cobre o quadro com a cor do `fadec=` | de 0 a 1 | 0 |
| `fadec=` | a cor do `fade=` | uma cor | preto |
| `lens=`, `fog=`, `haze=` | a lente e a névoa ([capítulo 14](14-profundidade.md#andar-ou-aproximar-zoom-e-lens)) | — | — |

A ficha completa está na referência: [`camera`](20-referencia.md#camera).

## Planos: `shot`

```
shot nome dur=tempo [in=tipo[,duração]]
```

Um **plano** é um trecho do filme com a sua câmera e as suas mudanças. Os planos tocam um depois do outro. Tudo o que vem depois de um `shot`, até o próximo, é desse plano.

Cada plano começa do zero: os atores e a câmera voltam ao que está escrito nas linhas `actor` e `camera`. O que um `at` mudou num plano não passa para o seguinte. No plano `ida`, o fantasma anda até a direita. No plano `volta`, ele **começa de novo na esquerda**:

<!-- gerar: img/10_planos.gif -->
```weasel
film fps=10
canvas 480 270 bg=#cfe8f5

layer chao
rect grama 0,220 480,50 c=#7cc56a
layer nome1 only=ida
text t1 240,40 "plano ida" size=26 align=center c=#1c1f2b
layer nome2 only=volta
text t2 240,40 "plano volta" size=26 align=center c=#1c1f2b

actor fantasma "fantasma.weasel" 80,230 origin=240,350 scale=0.4 hide=ceu

shot ida dur=1.5s
at 1.5s fantasma.pos=400,230

shot volta dur=1.5s
actor coruja "coruja.weasel" 400,225 origin=240,404 scale=0.3 hide=ceu,galho
at 1.5s fantasma.pos=240,230
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hY9BboMwEEX3PsUItggNxiTZ-DCTwYArY0e2SZuevoIkCFWVuhpL_v_Nm8G6GYZb0g0KJn-nBOqCIM8I11GXPJjL0Anh6GEi8ERBRMMZxkgzAVZS4pqvOgTW5Zm5O9Er7MNsGgjePbTtSWTzlSE3IBVWCqG4OfIBbE8FJPtttDwBOTt6zcbndZcuG24GeT3g5BN3Dy6_gfIXcPv7FymIc4gwkM-UZoLi_ao_DSXjCrhgJVuEEO1ovV53tB1CYnJGY61gsr3RbBYh0hTyegf0S9RN3SVBGda54-tbSFrhRnzlN81DY9PhEJcPguI5d5WtKbuji0K1u7S7SzWSm8Lf69eWbPEH&nome=guia-18-filme-19)

![No plano ida, o fantasma anda da esquerda até a direita; no plano volta, ele aparece de novo na esquerda, anda até o meio, e uma coruja aparece à direita](img/10_planos.gif)

Repare:

- `shot ida dur=1.5s`: um plano chamado `ida`, de 1,5 segundo.
- O fantasma está escrito **antes** dos planos: ele está nos dois. Cada plano o põe de novo em `80,230`.
- A coruja está escrita **dentro** do plano `volta`: só existe nele.
- `layer nome1 only=ida`: no arquivo do filme, o `only=` de uma camada aceita **nomes de plano**. O letreiro `plano ida` só aparece no plano `ida`.

**Experimente:** acrescente `at 0s fantasma.pos=400,230` no plano `volta`. Agora o fantasma começa onde o plano `ida` o deixou e volta até o meio.

### Transições: `in=`

Sem `in=`, a troca de um plano para o outro é instantânea: um corte. `in=tipo,duração` faz o plano **entrar** com uma transição:

<!-- gerar: img/10_transicoes.gif -s 0.5 -->
```weasel
film fps=12
canvas 480 270 bg=#14182a

layer manha only=manha
rect ceu1 0,0 480,270 c=#9fd3ef
ellipse sol1 380,70 36 c=#ffd34d
rect chao1 0,200 480,70 c=#7cc56a
layer tarde only=tarde
rect ceu2 0,0 480,270 c=#f2a65a
ellipse sol2 130,160 54 c=#ff7a45
rect chao2 0,200 480,70 c=#5c8f4a
layer noite only=noite
rect ceu3 0,0 480,270 c=#1b2140
ellipse lua 360,70 30 c=#f4efe6
rect chao3 0,200 480,70 c=#2f5a3a

shot manha dur=1.5s in=fade,0.8s
shot tarde dur=1.5s in=wipe,0.6s
shot noite dur=2s in=iris,1s
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ZdBLisMwDAbgvU8h6NYUv5NZ-DCqHxODm4Q4maG3Hxxn0tLuBP6lT1ZM-Q5xLpYL4nD8wQKqZyA6Brdve-GK9wIJyfgIC9xxHBCmMT_sXpIluBVc2DgwymojrY3OXr6ilyGSkHOaS4AyZQ6yZ7RjIE0NxOil8seAAac6QbA2o43onNMGD3nFxYcm7-Upi3c5CjQaX2UBXDLKDQOtGt2h0k9afNDa9VH90-OU1oPey5OW7zS_Ca7YSecNQZr257aaCjGYJyw_YBE1SiSkDNN6XNtvi-VXXSCNNqIPlF370gLtKK-B3zTXgDkCbfUaEPtzWlKhvPwB&nome=guia-18-filme-20)

![Um céu azul de manhã surge do preto, uma cortina passa para a tarde alaranjada e um círculo fecha e abre para a noite](img/10_transicoes.gif)

| Tipo | O que faz |
|---|---|
| `fade` | dissolve: o plano novo aparece por cima do anterior |
| `wipe` | cortina: o plano novo entra da esquerda para a direita |
| `slide` | o plano novo empurra o anterior para fora, para a esquerda |
| `zoom` | o plano anterior cresce e some, mostrando o novo |
| `iris` | um círculo fecha sobre o plano anterior e abre sobre o novo, com preto em volta, como no fim dos desenhos animados antigos |

- Durante a transição, o plano anterior fica parado no último quadro dele, e o plano novo já está andando.
- A transição usa o começo do plano novo. Ela não deixa o filme mais longo e não atrasa sons nem legendas.
- No primeiro plano do filme, a transição vem do preto: é o `fade` da manhã.
- Para escurecer até o preto no meio de um plano, use o [`fade=` da câmera](#escurecer-e-clarear-fade-e-fadec).

Agora os outros dois tipos, `slide` e `zoom`. Os números grandes mostram qual plano sai e qual entra:

<!-- gerar: img/10_transicoes2.gif -->
```weasel
film fps=12
canvas 480 270 bg=#14182a

layer um only=um
rect fundo1 0,0 480,270 c=#9fd3ef
text n1 240,160 "1" size=120 align=center c=#1c1f2b bold
layer dois only=dois
rect fundo2 0,0 480,270 c=#f2a65a
text n2 240,160 "2" size=120 align=center c=#1c1f2b bold
layer tres only=tres
rect fundo3 0,0 480,270 c=#b39ddb
text n3 240,160 "3" size=120 align=center c=#1c1f2b bold

shot um dur=1s
shot dois dur=1.5s in=slide,0.8s
shot tres dur=1.5s in=zoom,0.8s
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ldDNbsMgDAfwO09htdeowibt0gMPQ_jokAhMQKa1Tz-RIjXqabsZ7L9-YOfDAu6rSCSmVfxWBcaJA31wmG_yiCNOpBgL6m4zrAukGO5yXVi2uoJbo0kIfOAtNLSQlserM8I6Vu1PhYhAIx_wwuGAByj-YSUSBxX8LUptY7W5ZVCjoxnmFEy3TPLlqbVq59G750hdzqp79PLoX17Ntnut2nni3ZvF1Zi5e-LliT96rHym2nZp1iyxPI_bd7eL07mAj7IEb-zAT1Mf2N63H3iktGz9Xw&nome=guia-18-filme-21)

![O quadro azul com o número 1 é empurrado para a esquerda pelo laranja com o 2; depois o 2 cresce e some, mostrando o roxo com o 3](img/10_transicoes2.gif)

- `in=slide,0.8s`: em 0,8 segundo, o plano `dois` entra pela direita e empurra o `um` para fora.
- `in=zoom,0.8s`: o plano `dois` cresce e fica transparente, e o `tres` aparece por trás.
- O plano `um` não tem `in=`: o filme começa nele de uma vez, sem vir do preto.

**Experimente:** troque `in=slide,0.8s` por `in=slide,0.2s`. A troca fica rápida, quase um corte.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `nome` | o nome do plano | letras, números e `_`; um nome por plano | (obrigatório) |
| `dur=` | quanto o plano dura | um tempo, de 1 quadro para cima | (obrigatório: sem ele, 3 s, com erro) |
| `in=tipo` | a transição de entrada | `fade`, `wipe`, `slide`, `zoom` ou `iris` | um corte |
| `in=tipo,duração` | quanto a transição dura | um tempo, sem `+`; 0 é um corte | 0,5 s |

A ficha completa está na referência: [`shot`](20-referencia.md#shot).

**Cuidado:**
- Uma transição mais longa que o plano é cortada no fim dele, com um aviso.
- Num filme com planos, o `film dur=` não vale (dá aviso): a duração é a soma dos planos.

## Luz no filme

As `light` e o `ambient` do arquivo do filme ([capítulo 10](10-luz.md)) iluminam **o cenário e todos os atores**: o lampião esquenta a cor do Cavaleiro quando ele chega perto.

- As `light` do arquivo de cada ator continuam valendo para ele. O `ambient` não: vale o do filme.
- Se o filme tem uma `light` e nenhum `ambient`, a luz de fundo é branca, com força 0,6: os atores ficam mais escuros do que no arquivo deles. Escreva um `ambient` no filme para escolher.
- `unlit` no `actor` faz o ator ignorar a luz do filme. As luzes do arquivo dele continuam.

Aqui uma lâmpada acende aos poucos entre duas corujas. A da direita tem `unlit`:

<!-- gerar: img/10_luz.gif -s 0.5 -->
```weasel
film fps=10 dur=2.5s
canvas 960 400 bg=#141a33

ambient c=#5866a0 power=0.4
light lampada point 480,120 c=#ffb860 power=0 radius=420 glow=60

layer poste
rect haste 474,120 12,250 c=#24242e
rect chao 0,370 960,30 c=#2b2c42
text n1 240,395 "coruja" size=24 align=center c=#c9c3d8
text n2 720,395 "coruja unlit" size=24 align=center c=#c9c3d8

actor a "coruja.weasel" 240,370 origin=240,404 scale=0.55 hide=ceu,galho
actor b "coruja.weasel" 720,370 origin=240,404 scale=0.55 hide=ceu,galho unlit

at 0.3s lampada.power=0
at 1.8s lampada.power=2
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lZHLboMwEEX3_opRskVoGMwjC3_MYAy4cmxkm6bt11ckpFLbRdXlXN1zdKWZrLvCtCZVIYxbVFQ2SWj2r5zg0iJIRBhmda5kxXUtBF8Ha3wGrc5N37aMsIabiQpLKZydlwyOryuPDGuwPoPssagI9_40DX371YfIo92SkoQwu3BTLQrh-N1EWEPKRkSjMyycsgHZybukooKau4skSTo6euEAWNQd7ouL-lEYSEsS2bxl8BWQxKK-NHDSIW4vfIJkP4wiCezs7JU2Ppu4c_qi67E_OIKOvnGweWfzn7RgnUMEfmLlzXAy7vSY0SGEaGfr1X5KlJA0O6OwbBpY7GiUNlsxs1vCIRp-ie67_iF6DBeCM2BZp-eTyuMZe16V_c-cPgE&nome=guia-18-filme-22)

![Uma noite escura: a coruja da esquerda está quase preta e fica alaranjada quando a lâmpada acende; a da direita fica sempre com as cores normais](img/10_luz.gif)

Repare:

- `ambient c=#5866a0 power=0.4` é a luz de fundo, fraca e azulada: a noite. Ela deixa a coruja da esquerda escura.
- `light lampada point 480,120 … power=0`: uma lâmpada no alto do poste, começando **apagada**. `radius=420` é até onde ela chega, em pixels; `glow=60` é o halo em volta dela.
- `at 1.8s lampada.power=2`: a lâmpada acende até a força 2. A coruja da esquerda ganha o laranja da luz.
- A coruja com `unlit` fica com as cores do arquivo dela, nem escura nem alaranjada. Use `unlit` em letreiros, fantasmas que brilham sozinhos e coisas "fora" da cena.

**Experimente:** acrescente `lampada.c=#7fd3ff` no `at 1.8s`. A luz muda de cor enquanto acende, e a coruja fica azulada.

## Ver e exportar o filme

No editor, o player toca o filme inteiro ou um plano, e a linha do tempo mostra os planos ([capítulo 23](23-editor.md#filme)). Na linha de comando, o vídeo precisa do [ffmpeg](https://ffmpeg.org) instalado:

| Quero… | Comando |
|---|---|
| vídeo MP4 | `node cli/weasel.js filme.weasel -o filme.mp4` |
| prévia rápida, na metade do tamanho | `node cli/weasel.js filme.weasel -o previa.mp4 -s 0.5` |
| um quadro (uma capa, uma miniatura) | `node cli/weasel.js filme.weasel -o capa.png --time 4s` |
| um GIF (filmes curtos) | `node cli/weasel.js filme.weasel -o filme.gif -s 0.25` |
| só um plano, ou um trecho | `--shot susto` · `--from 10s --to 20s` |
| ver os planos, os tempos e os atores | `node cli/weasel.js filme.weasel --info` |

A folha de conferência, o vídeo para o editor de vídeo e o som estão no [capítulo 19](19-filme-atuacao.md#exportar-o-filme). A lista completa das opções está na [linha de comando](22-linha-de-comando.md#filme).

## Opções do filme

| Linha | O que é | Opções |
|---|---|---|
| `film` | o filme: uma linha por arquivo | `fps=` (de 1 a 120; 24), `dur=` (sem planos); as legendas no [capítulo 19](19-filme-atuacao.md#legendas-sub) |
| `canvas` | o tamanho do quadro e o fundo | largura e altura (de 1 a 4096; 1920×1080), `bg=` |
| `actor` | um ator | `x,y`, `origin=`, `scale=`, `rot=`, `flip=`, `opacity=`, `anim=`, `speed=`, `variant=`, `hide=`, `depth=`; `hidden`, `bg`, `screen`, `unlit`, `front` |
| `at` | uma mudança no tempo | `alvo.propriedade=valor`, `ease=` (`smooth`, `linear`, `in`, `out`, `back` ou `step`) |
| `camera` | a câmera | `x,y`, `zoom=`, `rot=`, `shake=`, `follow=`, `offset=`, `lag=`, `fade=`, `fadec=`, `lens=`, `fog=`, `haze=` |
| `shot` | um plano | `nome`, `dur=`, `in=` (`fade`, `wipe`, `slide`, `zoom` ou `iris`) |

As fichas completas estão na referência: [`film`](20-referencia.md#film), [`actor`](20-referencia.md#actor), [`at`](20-referencia.md#at), [`camera`](20-referencia.md#camera) e [`shot`](20-referencia.md#shot).

## Juntando tudo

Um filme curto, com o cenário de morros, o Cavaleiro e o fantasma. Ele tem dois planos de 3 segundos: a chegada do fantasma, com o título, e o susto do Cavaleiro, que foge.

<!-- gerar: img/10_filme.gif -s 0.25 -->
```weasel
film fps=12
canvas 1920 1080 bg=ceu
gradient ceu linear 0,0 0,1080 : #060916 #131a3a@0.62 #26284a

ambient c=#5866a0 power=0.5
light lampiao point 2000,566 c=#ffb860 power=1.6 radius=720 glow=130

actor cenario "cenario.weasel" 0,0
actor heroi "cavaleiro.weasel" 1500,900 scale=0.9 anim=stand
actor fantasma "fantasma.weasel" 3000,880 origin=240,350 scale=1.1 anim=flutua hide=ceu

layer titulo screen unlit only=chegada
text nome 720,250 "O encontro" size=110 c=#f4efe6 align=center font=serif bold

shot chegada dur=3s
camera 1750,600 zoom=1.1 fade=1
at 0s titulo.opacity=1
at 1s camera.fade=0 ease=linear
at 2s titulo.opacity=1
at 2.6s titulo.opacity=0
at 3s fantasma.pos=2350,880 ease=out

shot susto dur=3s
camera 1850,700 zoom=1.4
at 0s fantasma.pos=2350,880
at 0.3s heroi.anim=jump
at 1.5s heroi.anim=dash heroi.flip=x
at 1.8s heroi.pos=1500,900 camera.pos=1850,700
at 2.4s heroi.pos=1000,900 camera.pos=1500,700 ease=out
at 2.4s camera.fade=0
at 3s camera.fade=1 ease=linear
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=bVJbbuMwDPzXKYjk1xAoOXacAgL2BnsGxqYdLWTJkOSm7ekXfiRtd_tHkTOD4Yi9dSP0UzJKi5b8KyVQF42gsEG4DqblWQyROss-Q8szOOuZImCBgMWKeoEj1nhRNRxVqaikXyhrDUdd6-ZEQtB43djmWDV1TQhTuHM0KCvh7HDL4GicLAWYgvUZNCIWVV0vhL6_NvWDoGQNi5U5mbNGGFy4G1WiENTmEKFlT9EGOOyFvDMldofF6w65cQwWDi29kmMbPyGqQiwuiJBacmxQXoC8HU3K5Lud3JPPlEaCw6N60svFctMghGgH640-YVFWDzUl1abWuznPBDfb8RqscPTOEbLNswuQ2sjsYfbOZgjevZv2xgN1JDK_ZfBhZDhrLHSFcPgN7NvgcwwHSPaDjVK4BnbinmsgZwdvWvaZI_TBZ5M42h6uwXVCpFvIsItDN0dTJtHSyJFAnSssakT4CGFcnffUsVGCMmDarcowUWvz-9ZWCTayXKEISyhmu5Nlrn-maVn_N8BlUKZn1HIKyeiy2sJddcOc9wXSnHL4135TYXH-tH_aff8ouM5kmbazkOsX_ZnHaV1KVt_6HaXb_u6dnczbBmoeoEX3eUR7HGtvN7RtfPoGxx_gi8Ti_7nrg_ct4j2mrz31Nfa_&nome=guia-18-filme-23)

![Um filme curto: o título aparece sobre os morros, o fantasma chega, o Cavaleiro pula de susto e foge correndo; a imagem escurece](img/10_filme.gif)

- **O que vale para o filme todo** vem antes do primeiro `shot`: o quadro e o fundo (um degradê), a luz da noite e do lampião, os três atores e o título.
- **O cenário** é um ator também: o `cenario.weasel` tem o céu, a serra, os morros e as moitas, cada um com o seu `depth=`.
- **O título** fica numa camada `screen` (presa na tela), `unlit` (sem a luz da noite) e `only=chegada` (só no primeiro plano). Ele some aos poucos de 2 s a 2,6 s.
- **A chegada:** a câmera começa preta (`fade=1`) e clareia em 1 s. O fantasma, que começa fora do quadro (`3000,880`), chega em 3 s, freando (`ease=out`).
- **O susto:** o plano começa do zero, então o `at 0s fantasma.pos=2350,880` põe o fantasma de novo onde a chegada o deixou. O Cavaleiro pula (`jump`), vira (`flip=x`) e corre (`dash`) de 1,8 s a 2,4 s, com a câmera indo junto. No fim, tudo escurece.

**Experimente:** no plano `susto`, troque `camera 1850,700 zoom=1.4` por `camera follow=heroi offset=0,-200 zoom=1.4` e apague o `camera.pos` dos dois `at`. A câmera segue o Cavaleiro sozinha.

## Resumo

- Um arquivo com `film` é um filme; `canvas` é o tamanho do quadro do vídeo.
- `actor` põe outro arquivo em cena: `x,y`, `origin=`, `scale=`, `anim=`, `hide=`, `variant=`…
- `at tempo alvo.prop=valor` muda as coisas com o tempo; `ease=` diz como o valor chega, e `+` conta do `at` de cima.
- `camera` escolhe o pedaço que aparece: `zoom=`, `rot=`, `shake=`, `follow=`, `lag=` e `fade=`.
- `shot` divide o filme em planos, que começam do zero; `in=` faz a transição.

[← Jogo: três vistas](17-jogo-tres-vistas.md) · [Índice](README.md) · [Próximo: Filme: atuação, som e legendas →](19-filme-atuacao.md)
