# Revisão dos efeitos e dos estilos que já existem

**Situação:** proposta de 22/12/2026, feita da 1.161.0 à 1.164.0; veja [Como ficou](#como-ficou). Veio dos pedidos "revise os efeitos que já existem procurando melhorias (na qualidade final e performance)" e "revise os estilos também". Os efeitos **novos** estão em [Efeitos de desenho](efeitos-de-desenho.md).

Olhei e medi os efeitos de camada, as partículas, o acabamento, os 4 efeitos de tela e os 26 estilos, com a coruja e a cena da noite.

## Em resumo

- **Velocidade:** está boa. Nenhum efeito passa de 0,14 s numa imagem de 1920 × 1080, e nenhum estilo passa de 0,55 s com 1080 de altura. Há dois ganhos fáceis.
- **Qualidade:** achei **quatro defeitos** nos estilos e quatro efeitos que podem ficar mais bonitos.

## 1. Defeitos nos estilos

### 1.1 O brilho que some vira um disco chapado

O halo da lua da coruja é um círculo com um degradê que termina transparente. O estilo trata esse círculo como uma peça de papel ou de tinta, com borda e tudo.

![A coruja em quatro estilos, antes e depois: o disco branco em volta da lua vira um brilho suave; no recorte de papel, só a lua fica](img/revisao_halo.png)

- **Disco chapado:** `marker`, `pencil`, `crayon`, `watercolor` e `cutout`.
- **Um círculo a mais no contorno:** `lines`, `neon`, `sketch`, `mosaic` e `glass`.
- **Uma faixa de sombra no meio do brilho:** `toon` e `comic`.

**A causa:** esses estilos pintam o papel, a borda e a sombra na forma inteira, sem olhar a transparência do degradê.

**O conserto testado:** uma forma sem contorno, com um degradê que chega a transparente, é luz, e não peça. O estilo a pinta como brilho, sem papel nem borda. No `lines` e no `neon`, ela não aparece.

### 1.2 Cores que não existem, numa cena com luz

No mosaico da cena da noite, a borda da máscara saiu **vermelha**, e o lampião, **verde**.

![A cena da noite em mosaico e em ponto-cruz, antes e depois: somem o vermelho da máscara e o verde do lampião; some o buraco escuro em volta do lampião](img/revisao_luz.png)

**A causa:** a luz entra comparando o desenho com luz e sem luz, cor por cor. Quando o desenho é quase branco e o estilo pôs ali um contorno escuro, um pouco a mais de vermelho vira vermelho puro.

**O conserto testado:** limitar o quanto o ponto clareia ao quanto o desenho clareou. A conta vale para os estilos desenhados à mão, e as cores certas ficam como estavam.

### 1.3 O buraco escuro em volta do lampião

No ponto-cruz (`stitch`), as casas em volta do lampião ficavam sem luz nenhuma. O teste acerta o buraco. O vidro do lampião ainda fica azulado, e isso falta olhar.

### 1.4 As passadas do marcador param antes da borda

No `marker`, as passadas do fundo cobrem a esquerda e acabam antes da borda direita. Parece um sinal trocado: de um lado elas passam da borda, e do outro, param antes. O conserto é de um caractere, e a imagem de cima já mostra.

### Outros que vi e não testei

- **`riso`:** uma faixa fina de cor errada nas bordas da imagem, onde as tintas são deslocadas.
- **`embroidery`:** o galho perde as pontas redondas e fica mais curto.
- **`glass`:** as janelas alaranjadas da noite saem verde-limão.
- **`chalk`:** o que é escuro (o galho, as asas) quase some no quadro.
- **`ascii`:** a cena escura fica quase toda vazia. Outros estilos têm o `levels=` para isso; o `ascii` não.

## 2. Efeitos que podem ficar mais bonitos

![O halo da lâmpada e a partícula macia, antes e depois: somem o anel no meio do halo e a borda visível](img/revisao_efeitos.png)

| Efeito | O que se vê hoje | O conserto testado |
|---|---|---|
| Halo da luz (`glow=` da `light`) | um anel claro no meio e uma borda visível | uma queda curva, sem quinas, quase do mesmo tamanho |
| Partícula `soft` | um cone, com um bico no centro | uma bola macia |
| `vignette=` | um círculo nítido onde o escuro começa | o escuro começa aos poucos |
| `grain=` | o grão se repete a cada 128 pontos, com riscos em pé | um quadrado de 512, sem repetição visível |

**Outras ideias, sem teste:**
- **Partícula com nascimento suave:** hoje ela aparece de uma vez. E a cor vai só de uma a outra; o fogo pediria três (amarelo, laranja, fumaça).
- **`trail=` sem buracos:** num movimento rápido, o rastro vira cópias separadas. Tentei pôr cópias no meio, e não adiantou: a pose dos ossos só existe em quadro inteiro.
- **`grain=` com tamanho:** o grão é sempre de 1 ponto. Numa exportação em 2x, ele fica duas vezes mais fino.

## 3. Velocidade

Imagem de 1920 × 1080:

| O quê | Hoje | Testado |
|---|---|---|
| `bloom=` | 44 ms | **10 ms** |
| `cast=` com desfoque, num desenho pequeno | 24 ms | **14 ms** |
| A cena da noite, em 2x | 145 ms | **105 ms** |

- **`bloom=`:** desfocar uma cópia menor da imagem. O filme já faz isso. A maior diferença foi de 4 níveis em 255, num desenho pequeno, e 3 nos grandes.
- **`cast=`:** desfocar só o pedaço da sombra, e não a tela toda, como as camadas com efeito já fazem.
- **`crt=` (138 ms), `oldfilm=` (102 ms) e `vhs=` (95 ms):** são os mais lentos. Num filme de 1 minuto a 30 quadros por segundo, o `crt` soma uns 4 minutos de conta, divididos entre os processadores. No `crt`, a curva da tela é a mesma em todo quadro e poderia ser calculada uma vez só. Não testei.
- **Estilos:** os mais lentos são `glass`, `knit` e `cutout`, perto de meio segundo na noite. Não vale mexer.

## O que muda nos desenhos que já existem

Este plano **muda imagens que hoje saem de outro jeito**, e a regra do projeto é não mudar. Por isso, proponho separar:

- **Os defeitos (parte 1)** mudam para todo mundo: ninguém escolheu um disco branco ou uma borda vermelha. O commit diz "pode mudar …".
- **Os mais bonitos (parte 2)** dependem de você. Dos 200 desenhos do repositório, poucos usam essas opções: `vignette=` em 2, `grain=` em 1, `shape=soft` em 2, e o halo da luz em até 6. Sugiro mudar para todos também. Uma palavra nova para cada um deixaria a linguagem mais cheia sem necessidade.
- **O `bloom=` (parte 3)** muda no máximo 4 níveis de cor, que não dá para ver. O `cast=` deve sair igual, e o `npm test` confere.

Antes de cada etapa, o `npm run corpus` e a comparação dos desenhos mostram o que mudou.

## No jogo

- As folhas com `art` e halo mudam, para melhor. Se o ZombieEscapeRoom usa algum estilo, vale exportar de novo e olhar.
- O SVG tem a sua própria conta do halo da luz, e muda junto.

## Ordem sugerida

| Etapa | O quê |
|---|---|
| 1 | Os quatro defeitos dos estilos (1.1 a 1.4) |
| 2 | Halo, partícula macia, vinheta e grão (parte 2) |
| 3 | `bloom=` e `cast=` mais rápidos |
| 4 | Os outros defeitos vistos (`riso`, `embroidery`, `glass`, `chalk`, `ascii`), com teste antes |
| 5 | Partículas com nascimento suave e três cores |

## Falta decidir

1. A parte 2 muda para todos, ou só com uma palavra nova?
2. No `neon`, o brilho some (como no teste) ou vira uma luz fraca?
3. Quais etapas fazer.

## Como ficou

O "pode fazer" veio em 22/12/2026, para tudo. As decisões que faltavam: a parte 2 muda para todos, e no `neon` o brilho some, como nos testes.

### 1.161.0: os quatro defeitos dos estilos

- **O brilho é luz:** vale para um círculo ou outra forma sem contorno, com um degradê `radial` que chega a transparente. Um degradê `linear` que some (o corpo de um fantasma) continua sendo peça.
- **As cores com luz e o buraco do lampião** saíram como no teste.
- **O vidro azulado do lampião**, no `stitch`, foi visto na etapa 4.
- Dos 677 desenhos do repositório, mudaram só os que têm um desses estilos.

### 1.162.0: mais bonito e mais rápido (partes 2 e 3)

- **O halo da lâmpada, a partícula `soft`, a vinheta e o grão** mudaram para todos, como no teste. O SVG usa as mesmas quedas, e a partícula `soft` dele virou uma bola macia (era um círculo liso).
- **`bloom=`** é desfocado numa cópia menor também fora do filme, e a sombra do **`cast=`** só no pedaço dela.
- Dos 678 desenhos comparados, 37 mudaram, 5 deles em até 8 níveis de cor. Na sombra projetada, a diferença foi de 1 ou 2 pontos, em 1 nível.

### 1.163.0: os outros defeitos vistos (etapa 4)

- **`riso`:** na borda da imagem, a tinta deslocada repete o último ponto, e a faixa some.
- **`embroidery`:** o traço largo ganhou as pontas redondas.
- **`glass`:** a cor fica mais forte sem mudar de cor; o laranja das janelas não vira mais verde-limão.
- **`chalk`:** uma forma escura com cor ganha um pouco de giz mais claro. O quase preto continua sendo o quadro.
- **`ascii`:** ganhou `levels=`, para as cenas escuras. Sem ele, sai igual.
- **`stitch` e `knit`:** o vidro azulado do lampião. O brilho do `emit=` agora clareia o pano em volta da lâmpada.

### 1.164.0: partículas (etapa 5)

- **Mais de duas cores:** o `c=` do `emitter` aceita até 8, repartidas por igual na vida da partícula. Antes, da terceira em diante eram ignoradas.
- **Nascimento suave:** `fadein=0.3` faz a partícula aparecer nos primeiros 30% da vida.
- **Ficaram de fora:** o `trail=` sem buracos (o teste não adiantou), o `grain=` com tamanho e a curva do `crt=` guardada de um quadro para o outro. Eram ideias sem teste, fora das etapas.
