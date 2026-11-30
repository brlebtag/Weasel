# Personagem com equipamento: o que o soldado pediu

**Situação:** proposta de 30/11/2026. **A etapa 1 (o que está escondido não muda o resto) saiu na 1.94.1**, **a etapa 2 (a `key` mostra a peça escondida) na 1.95.0**, **a etapa 3 (`clip=` na forma) na 1.96.0**, **a etapa 4 (conferir tudo de uma vez) na 1.97.0**, **a etapa 5 (`--move`) na 1.98.0**, **a etapa 6 (o adesivo, `--overlay`) na 1.99.0**, **a etapa 7 (`views lateral=flat`) na 1.100.0** e **a etapa 8 (`mirror=` na camada) na 1.101.0**, no mesmo dia: veja como ficaram a [etapa 1](#como-ficou-a-etapa-1-1941-30112026), a [etapa 2](#como-ficou-a-etapa-2-1950-30112026), a [etapa 3](#como-ficou-a-etapa-3-1960-30112026), a [etapa 4](#como-ficou-a-etapa-4-1970-30112026), a [etapa 5](#como-ficou-a-etapa-5-1980-30112026), a [etapa 6](#como-ficou-a-etapa-6-1990-30112026), a [etapa 7](#como-ficou-a-etapa-7-11000-30112026) e a [etapa 8](#como-ficou-a-etapa-8-11010-30112026). **O plano está completo.**

**Origem:** oito sugestões que vieram de outro projeto, onde o Claude desenhou um soldado em três vistas, com quatro estágios de evolução, armas que aparecem só em algumas animações, máscara e lanterna. Cada uma é algo que deu atrito ali. Elas foram conferidas no código e no guia antes de virar este plano: uma é um defeito (a etapa 1), e as outras não existem ainda nem estão em outro plano. O `shorten=` por osso e o `--diff --frames`, que também apareceram lá, já existem.

## O problema

Um personagem de jogo raramente é um desenho só. Ele troca de arma, ganha uma armadura, acende uma lanterna. No soldado, isso deu cinco tipos de atrito:

- **Linhas demais.** Nas três vistas, a ordem das peças só troca dentro de uma camada. A sombra recortada (`clip=`) e o contorno por cima (`inkon=`) pedem outra camada. Então cada parte foi desenhada três vezes: a cor, as sombras e o contorno de novo, por cima, com `c=none`. Isso é quase um terço das linhas do soldado.
- **Peças que não sabem começar escondidas.** Numa animação, uma `key` não mostra uma forma `hidden`. Então a pistola, o clarão, o pé de cabra e a granada ficaram à vista por padrão, e as 14 animações repetem `pistola.show=0 clarao.show=0 pe_cabra.show=0 granada.show=0`. A pose parada e o `--compare` mostram todas as armas juntas.
- **Um defeito.** As camadas da evolução, todas `hidden`, mudaram o soldado base: 1734 pixels em 10 animações, porque a ordem entre o braço e o tronco trocou em alguns quadros.
- **Folhas grandes demais para o Godot.** Cada variante sai como uma folha inteira. Com 4 estágios, a máscara e a lanterna apagada, seriam 16 folhas de 2,2 MB.
- **Trabalho feito por fora.** Um script para mover 190 linhas, outro para pôr os estágios lado a lado, e o `--diff` rodado 42 vezes, uma por animação.

## O que já existe (e fica como está)

- `clip=` e `cut=` na camada; `cut=` na forma; `inkon=` na forma (o contorno noutra camada).
- `hidden` na forma e na camada; o `show=` e o `hide=` da `variant`; o `show=` da `key` (que não mostra o que é `hidden`, e avisa).
- Por dentro, o `turns` já mostra numa animação uma cópia escondida: a pose dela tem um `reveal` (em `js/app.js` e `js/views.js`). A etapa 2 usa isso.
- `mirror=forma@x` na forma; `use … flip=x` no componente.
- `--simplify`, que regrava um `.weasel`; `--diff`, `--diff … -a walk --frames`, `--compare`, `--contact`, `--variant all`.

## As propostas

### 1. O que está escondido não muda o resto (o defeito)

A conta das vistas mede a grossura de cada osso pelas peças dele. Ela já deixa de fora as formas `hidden` e as camadas `guide`, mas esquece as **camadas** `hidden` ([js/views.js:148](../../js/views.js)). A grossura decide quem passa na frente de quem, e por isso a ordem trocou no soldado.

Repetido no furão de `exemplos/`: uma camada `layer extra view=down hidden` com uma luva no `bracoE` muda a grossura do braço de 14 para 9,7 no `--info`. No furão, a imagem não mudou, mas só por sorte.

- **O conserto:** a peça de uma camada `hidden` também fica de fora da medida, como a de uma forma `hidden`.
- **A regra, escrita no guia:** o que uma variante mostra não mexe no desenho base. As medidas das vistas vêm sempre do desenho sem variante.
- **Conferir junto:** as outras contas das vistas (a profundidade, o pé no chão, a ordem que troca) com a mesma regra.
- **O teste:** um caso em `test/casos/` com uma camada `hidden` que, sem o conserto, muda o `--info` e a imagem.

Isso muda a imagem de um desenho que já tem camadas `hidden` nas vistas. Mas é a correção de um defeito: o guia já diz que o que está escondido não entra na medida. O `npm run corpus` mostra antes quantos desenhos do repositório mudam.

### 2. Uma peça escondida que a animação mostra

```weasel
ellipse clarao 120,60 8 c=#ffe08a hidden bone=mao
anim atira frames=6
key 2 clarao.show=1
key 3 clarao.show=0
```

- **A `key` com `show=1` mostra uma forma ou uma camada `hidden`**, só naquela animação. Hoje isso só avisa e não faz nada. Nenhum desenho depende disso, já que dá aviso (o `npm run corpus` confere).
- **O resto fica como está:** a pose parada, o `--compare` e as outras animações não mostram a peça. Assim, só a animação que usa a arma escreve a arma.
- **Nas três vistas:** a peça escondida entra nas animações geradas, como as cópias do `turns`.
- **No Godot:** com `rig=frames`, nada muda (a peça aparece no quadro). Com `rig=bones`, a peça ganha a trilha `visible`, como as cópias do `turns`.
- **Num filme:** o `at forma.show=1` já faz isso. Nada muda.

### 3. Sombra por dentro, na mesma camada: `clip=` na forma

```weasel
layer frente view=down
shape braco c=pele ink=line : …
shape bracoSombra c=sombra clip=braco : …
shape bracoBrilho c=brilho clip=braco : …
```

- **`clip=forma` na forma** pinta a forma só por dentro da outra. É o `clip=` da camada, numa forma só.
- **O contorno da base vai por cima:** quando outras formas se recortam numa forma com contorno, o contorno dela é pintado depois delas. A sombra nunca cobre o contorno. Hoje isso pede uma terceira linha com `c=none`.
- **Nas três vistas:** a base e as recortadas nela andam juntas, como uma peça só. Elas trocam de ordem juntas com as outras peças e ficam na mesma camada.
- **Em todo lugar:** editor, PNG, SVG (com `clipPath`), GIF, sprite sheet, Godot, os estilos de `art`.
- **O que não vale:** recortar numa forma de outro osso (aviso), e um recorte de um recorte (aviso). Os dois deixam a ordem difícil de seguir.

No soldado, isso tira perto de um terço das linhas. No filme, vale do mesmo jeito.

### 4. Conferir tudo de uma vez

```
weasel soldado.weasel --diff antes.weasel --frames
```

```
soldado.weasel contra antes.weasel: 3 de 42 animações mudaram
  walk_down: 2 de 8 quadros (o 3 e o 6), na caixa 40,60 a 88,110
  atira_right: 6 de 6 quadros, na caixa 90,40 a 130,80
  idle_up: 1 de 8 quadros (o 4), na caixa 60,30 a 70,40
```

- **O `--diff … --frames` sem `-a`** compara todas as animações e resume. Com `-a`, fica como hoje.
- **A folha das variantes:** o `--compare` e o `--contact` com `--variant all` põem as variantes numa folha só, uma linha por variante. Assim se veem os quatro estágios lado a lado sem um script por fora.

Isso continua o plano [Conferir o desenho](conferir-o-desenho.md).

### 5. Mover o desenho no papel: `--move`

```
weasel soldado.weasel --move 0,40 -o soldado_movido.weasel
```

- Regrava o arquivo com tudo 40 pixels para baixo, como o `--simplify` regrava: os pontos, os centros, os `pivot=`, o `root=`, as caixas, os pontos do jogo, o espelho do `mirror=`.
- **Não mexe no que é relativo:** os deslocamentos das `key`, o que está dentro de um `def` (o `use` é que anda) e os tamanhos.
- **As contas:** um número escrito numa conta (`{cx+20}`) ganha a soma no fim (`{cx+20+40}`), e um `let` usado como posição não muda. Onde não dá para saber, o Weasel avisa com a linha.
- **O papel:** `--move` não muda o `canvas`. Para aumentar o papel 40 pixels para cima, você muda o `canvas` e roda `--move 0,40`.
- **A conferência:** o `--diff` do arquivo novo contra o velho, deslocado, tem de dar zero. O caso de teste faz isso.

### 6. O equipamento em folhas à parte, para o Godot

Hoje, cada variante é uma folha inteira. A proposta é que uma variante que só **acrescenta** peças (a armadura, a máscara) saia só com as peças dela, na mesma grade de quadros da folha base:

- **Duas folhas por variante:** uma com o que fica atrás do corpo e outra com o que fica na frente. O Weasel já sabe a ordem em cada quadro. No Godot, o nó empilha três sprites, que tocam juntos.
- **O que não cabe em duas folhas:** um braço que passa na frente da arma no meio do golpe. O protótipo mede quantas vezes isso acontece no soldado e no guarda. Se for raro, esses quadros saem com o personagem inteiro (o que já existe hoje). Se for comum, a ideia volta para cá.
- **Uma variante que só troca cores** (a lanterna apagada) não precisa de outra folha. Mas há um problema: no vetor, a borda de cada forma mistura a cor com a do lado. Um shader que troca uma cor exata deixa uma franja na borda. Na pixel art isso funciona; no vetor, o protótipo precisa medir a franja antes. Se ela aparecer, essas variantes continuam saindo como folha inteira.

#### O protótipo (30/11/2026): duas folhas não servem; uma folha da diferença serve

Os scripts estão em `.claude/prototipos/etapa6/` (fora do git). Sem o soldado aqui, o equipamento foi o dos personagens de `exemplos/`: a espada e o escudo do herói, a lança e a capa do guarda, a espada do furão; e, para a armadura, uma cópia cinza da primeira peça de cada braço e perna (como uma ombreira e uma joelheira), logo depois dela, no herói e no homem. Todas as animações geradas, todos os quadros.

**Duas folhas (atrás e na frente do corpo):** em cada quadro, cada peça do equipamento foi para a folha que erra menos. Um quadro "não cabe" quando alguma peça erra mais de 4 pontos nas duas.

| Equipamento | Quadros que não cabem |
|---|---|
| herói, espada e escudo | 98 de 132 |
| guarda, lança | 119 de 120 |
| guarda, capa | 28 de 120 (só as de costas) |
| furão, espada | 44 de 66 |
| herói, armadura nos braços e pernas | 132 de 132 |
| homem, armadura nos braços e pernas | 46 de 48 |

Não é o golpe que atrapalha: é segurar. A lâmina fica por cima da túnica, e a mão por cima do cabo; a ombreira, por cima da manga e por baixo da mão. A peça fica **entre** duas peças do corpo, até parada. Então a ideia das duas folhas não serve.

**Uma folha da diferença:** a folha da variante guarda só os pontos em que ela muda a folha base (o resto, transparente), na mesma grade de quadros. No Godot, um segundo `Sprite2D` com o mesmo quadro, por cima da base; esconder o sprite tira a variante. Assim não importa quem fica na frente de quem: a diferença já vem pintada certa.

| Variante | Erro montada por cima da base | Folha inteira | Folha da diferença |
|---|---|---|---|
| herói com espada e escudo | 868 pontos em 132 quadros (0,026%), o pior 64 de 255 | 559 KB | 164 KB |
| guarda com a lança | 1120 pontos em 120 quadros (0,024%), o pior 62 de 255 | 621 KB | 133 KB |
| guarda, só a cor da capa | 1 ponto | 626 KB | 132 KB |
| guarda em pixel art, só a cor da capa | 0 | 58 KB | 26 KB |

- O erro fica só na borda, onde a base e a variante são meio transparentes no mesmo ponto (o contorno sobre o fundo vazio). Dá para zerar quase todo com a conta certa da transparência (a diferença com a transparência que, por cima da base, dá a variante); só não dá onde a variante é mais transparente que a base (uma variante que esconde uma peça).
- A folha da diferença tem de 21% a 46% do tamanho da folha inteira. Com os 16 casos do soldado (4 estágios, a máscara, a lanterna), seriam umas 16 folhas de 0,5 a 1 MB em vez de 2,2 MB, e o mesmo número de sprites por cima.
- **A troca de cor por shader** erra mais: no vetor, 0,95% dos pontos (a franja na borda); e, na pixel art, 0,49%, porque trocar a cor também muda a regra dos blocos (na capa azul-escura, 64 pontos de contorno viraram capa num quadro). A folha da diferença cobre a troca de cor sem erro, então o shader fica de fora.
- **O que não vale:** duas diferenças que mudam o mesmo ponto (um estágio e a máscara, os dois na cabeça) não se somam certo: cada uma foi feita contra a base sozinha. Para elas, a combinação precisa da folha dela (a diferença da combinação contra a base), ou da folha inteira.

**Separar o corpo em mais folhas** resolve só um quadro: a ordem muda com o movimento (o braço vai para trás do corpo no golpe, a vista de costas inverte tudo), e cada caso pede um corte novo. No fim, cada parte do corpo vira uma imagem, e o Godot troca a ordem delas a cada quadro. Isso é o `godot rig=bones`, que já existe.

#### O caminho do esqueleto (`rig=bones`), medido no Godot 4.7.2 (30/11/2026)

O herói de `exemplos/heroi3d.weasel` com `rig=bones`, a espada e o escudo com `hidden` e a variante `armado` que os mostra. As duas cenas (sem e com as armas) foram abertas no Godot 4.7.2; um script parou cada animação no começo de cada quadro e tirou a foto, e cada foto foi comparada com o quadro do Weasel (os scripts estão em `.claude/prototipos/etapa6/esqueleto/`).

- **A ordem sai certa** nos 132 quadros, com e sem as armas: a espada entre a túnica e a mão, o escudo atrás do braço quando ele vira. O que sobra é borda de um pixel (as peças giradas caem meio pixel para o lado), de 20 a 130 pontos num quadro de 25.600.
- **Um engano da conferência, corrigido:** na primeira medida, o `attack_up`, quadro 5, parecia errar (o braço da espada na frente das costas, com e sem as armas). Era a foto: tirada no instante exato da troca de quadro, a ordem das peças (`z_index`, que troca de uma vez) ainda era a do quadro 4. Com a foto 0,2 milésimo de segundo depois do começo do quadro, as duas cenas saem sem nenhuma mancha nos 132 quadros. O `rig=bones` não tem esse defeito.
- **Como conferir uma cena do Godot quadro a quadro:** com esqueleto, logo depois do começo do quadro (`seek(quadro / fps + 0.0002)`): no meio, os ossos já andaram para o quadro seguinte, e no começo exato, o que troca de uma vez pode ainda ser o do quadro de antes. Por quadros, no meio do quadro (o `mostrar_quadro()` do ajudante).

| | Sem as armas | Com as armas | Por variante a mais |
|---|---|---|---|
| Folha de quadros (como hoje) | 469 KB | 564 KB (outra folha inteira) | 564 KB |
| Folha de quadros com o adesivo | 469 KB | + 163 KB de adesivo | 163 KB |
| Esqueleto: as imagens das peças | 29 KB | 35 KB | 6 KB |
| Esqueleto: a cena (`.tscn`, texto) | 912 KB (92 KB compactada) | 1060 KB (105 KB compactada) | 148 KB (13 KB compactada) |

- No esqueleto, as imagens são pequenas, e o peso fica na cena (as `key` de cada osso em cada quadro, em texto). Compactada, como o Godot guarda no jogo, ela tem um décimo disso.
- **O que falta no Weasel para o esqueleto:** hoje, a cena sai com uma variante só (a do `--variant`). Para o equipamento, ela teria de sair com as peças de **todas** as variantes, escondidas, e um jeito de ligar cada variante no jogo (no ajudante, algo como `variante("armado", true)`). A troca de cor (a lanterna) viraria outra imagem só das peças que mudam de cor, ligada do mesmo jeito.
- **Os limites do esqueleto** valem também aqui: a troca de forma e os estilos de `art` saem quadro a quadro, e o jogo usa a cena com o `Skeleton2D`, não a folha.

### 7. O `yaw` na vista de lado

Para fechar as duas mãos na frente do corpo, de lado, uma mão subia e a outra descia. Com a câmera inclinada, isso é certo no começo: a mão de perto vai para longe da câmera, e a de longe vem para perto. O erro é outro: a conta parte do desenho de lado, que é chapado (as duas mãos na mesma altura). Por isso, no fim, quando as duas estão no meio, elas não ficam na mesma altura.

- **A ideia:** usar o x da frente (a distância de cada ombro até o meio) como a posição de lado a lado de cada osso, também na vista de lado.
- **O problema:** isso muda as animações de hoje nas vistas de lado. Pela regra "para o que existe, nada muda", entra com uma opção nova na linha `views`, desligada por padrão.
- **O protótipo:** mede a diferença no guarda, no herói e no homem, de lado, antes de decidir.

#### O protótipo (30/11/2026): o tilt só deve contar o andar para a frente

Os scripts estão em `.claude/prototipos/etapa7/` (fora do git): eles trocam a conta numa cópia do `js/views.js`, carregada só no script. Hoje, a altura de cada osso numa vista é `y + K·(dep − dep parado)`, com `K` o seno do `tilt` e `dep` o quanto o osso está para o lado da câmera naquela vista: de frente, o andar para a frente (`z`); de lado, o de lado a lado (`x`); nas diagonais, uma mistura.

**O caso do soldado no herói:** uma animação `mira`, os dois braços para a frente (`pitch=80`) e para o meio (`yaw=50` e `-50`). De frente, as mãos se encontram (x=80 e 81). Medida a distância entre as duas mãos em cada vista:

| Conta | De frente e de costas | Diagonais (3/4) | De lado |
|---|---|---|---|
| A, a de hoje | 0,7 px | 8,5 a 9 px | 16 px |
| B, a ideia do plano (o lado a lado de verdade, o da frente, nas vistas de lado) | igual | igual | 1,9 px, mas a pose parada de lado sai do desenho |
| C, sem tilt nas vistas de lado | igual | 8,5 a 9 px | 0,1 px |
| **C+, o tilt só conta o andar para a frente (`z`), nunca o de lado a lado** | igual | **0,1 px** | **0,1 px** |

- **A B perde:** ela muda quase todo quadro de lado, também a pose parada (no guarda, os 40 quadros de lado; no homem, até 3847 pontos por quadro), porque o desenho de lado é chapado e ela põe o braço de longe 7 px mais alto. O desenho deixaria de valer.
- **A C+ resolve** a mira de lado e nas diagonais, e de frente e de costas a conta é a mesma de hoje (nada muda). O motivo: o desenho de cada vista é chapado, então ele não mostra o lado a lado; contar o lado a lado só na animação faz duas peças que se juntam terminarem em alturas diferentes.
- **O que a C+ muda nas animações de hoje** (de lado e nas diagonais, uma diferença acima de 100 de cor): no herói, 20 de 88 quadros (o ataque, em que a espada passa de um lado ao outro: hoje ela sobe até a cabeça de lado, com a C+ fica na altura da mão); no homem, os 16 (o tronco torce a cada passo: os braços um pouco mais altos ou baixos, quase não se vê); no furão, 1 quadro (2 pontos); no guarda e no de plataforma, nada. A pose parada não muda em nenhum.
- **O que se perde:** um osso que anda de lado a lado numa vista de lado não sobe nem desce mais com a câmera inclinada. Como o desenho de lado já não mostra isso parado, é o mesmo jeito chapado do resto do desenho.

### 8. As costas a partir da frente: `mirror=` na camada

```weasel
layer costas view=up mirror=frente swap=D,E hide=rosto,rasgo
```

- **A camada parte da frente espelhada**, com os ossos D e E trocados (`bracoD` vira `bracoE`). O que muda é escrito na própria camada: `hide=` tira peças, e as formas escritas nela entram por cima.
- **O nome** segue o `mirror=` da forma. O `from=` da camada já existe (a sombra do `cast=`), por isso não serve.
- **Hoje** isso já se faz com `use … flip=x bone=…` (o soldado fez assim). Esta proposta só deixa mais curto. Por isso ela vem por último.

## No Weasel e no jogo

- **Weasel:** a etapa 1 corrige um defeito. As outras são palavras novas (`clip=` na forma, `--move`, `mirror=` na camada), combinações que hoje só avisam (`show=1` numa peça escondida, `--diff --frames` sem `-a`) ou uma opção desligada (`views`). O que existe não muda.
- **Jogo:** a 2 e a 6 mudam o que vai para o Godot: a trilha `visible` da peça escondida e as folhas do equipamento.
- **Filme:** a 3 e a 5 valem igual no filme. As outras não mudam nada nele.
- **A skill `weasel`:** a 2 e a 3 entram na "linguagem numa página" e nas armadilhas. A 4 e a 5 entram no ciclo de conferir.
- **O guia:** a 1 nos limites do capítulo 17; a 2 nos capítulos 9 e 17; a 3 no capítulo 4; a 4 e a 5 no capítulo 22; a 6 no capítulo 15; a 7 e a 8 no capítulo 17. A referência, a ajuda F1 e o README acompanham.

## Ordem sugerida

| Etapa | O quê | Versão |
|---|---|---|
| 1 | o que está escondido não muda o resto (o defeito): **feita** | 1.94.1 |
| 2 | a `key` mostra a peça escondida: **feita** | 1.95.0 |
| 3 | `clip=` na forma, com o contorno da base por cima: **feita** | 1.96.0 |
| 4 | o `--diff --frames` de todas as animações e a folha das variantes: **feita** | 1.97.0 |
| 5 | `--move`: **feita** | 1.98.0 |
| 6 | o equipamento como adesivo (`--overlay`), depois do protótipo: **feita** | 1.99.0 |
| 7 | o `yaw` de lado, depois do protótipo (`views lateral=flat`): **feita** | 1.100.0 |
| 8 | `mirror=` na camada: **feita** | 1.101.0 |

Por que essa ordem:
- **1 primeiro:** é um defeito, e está mudando imagens de hoje.
- **2 e 3 em seguida:** são as que mais tiram linhas de um personagem com equipamento. A 2 é pequena, porque o `reveal` já existe.
- **4 e 5:** são ferramentas de conferir e de mexer. Elas não mudam nenhum desenho e ajudam nas etapas seguintes.
- **6 e 7 só com protótipo:** as duas têm um ponto incerto (a ordem que não cabe em duas folhas, a franja da cor; a diferença nas animações de lado).
- **8 por último:** já tem um jeito de fazer hoje.

## O que ficou de fora

- **Trocar a cor por shader numa folha de vetor sem medir a franja:** fica dentro do protótipo da etapa 6.
- **Juntar a sombra e o contorno numa forma só** (uma forma com "sombra por dentro" automática): o `clip=` na forma resolve com regras que já existem, e a sombra continua sendo desenhada por você.

## Como ficou a etapa 1 (1.94.1, 30/11/2026)

- **O conserto** ([js/views.js](../../js/views.js)): as peças de uma camada `hidden` ficam de fora de todas as contas das vistas, não só da grossura: a profundidade, para onde o osso aponta, o bastão de cada osso, o chão e a ordem que troca. O desenho base sai como se a camada não existisse.
- **O que mudou em relação ao planejado:** o defeito era maior. Com a variante ligada, o Weasel tira o `hidden` antes de medir, então a variante `armado` media o soldado com a armadura. Agora as vistas olham o `hidden` escrito na própria linha (`ownHidden`, marcado em [js/lang.js](../../js/lang.js)), e não o da variante. Com ou sem a variante, as medidas são as do desenho base. O que a variante esconde (`hide=`) continua contando.
- **O `turns` também:** as peças de uma camada escondida viravam cópias nas camadas que aparecem. Com a cabeça girada, a armadura aparecia sem a variante. Agora as camadas escondidas trocam de desenho só entre elas: o elmo de lado da armadura aparece quando a cabeça vira, e só com a variante.
- **O teste** (`_vistas_escondida` em `test/regress.js`): o guarda com uma armadura em duas camadas escondidas (o ombro, o elmo de frente e de lado, uma bota abaixo do chão) e a variante `armado`. As medidas saem iguais às do guarda sem a armadura, com e sem a variante. Os 120 quadros das 12 animações saem iguais, pixel a pixel. Nenhuma cópia do `turns` vai para uma camada que aparece, e com a variante a armadura aparece em 80 quadros. Sem o conserto, o teste falha.
- **O que mudou nas saídas:** nada. Nenhum desenho do repositório tem uma camada `hidden` com `view=`, e as referências ficaram iguais.
- **O guia:** o capítulo 17 ganhou a seção "8. O que está escondido não conta", e a referência (`views`, "Como o Weasel faz") ganhou a regra e a linha do `turns`.

## Como ficou a etapa 2 (1.95.0, 30/11/2026)

- **A linha:** `key 2 clarao.show=1` mostra uma forma com `hidden`, e `key 2 fumaca.show=1` uma camada com `hidden`, só naquela animação. `show=0` esconde de novo. A pose parada, o `--compare` e as outras animações não mostram a peça.
- **Antes da primeira `key`:** numa animação sem loop, a peça fica escondida até a primeira `key` dela. Com loop, ela segue a última `key`, como as outras trilhas.
- **Como:** a pose do quadro ganha o `reveal` (o mesmo das cópias do `turns` e do `at … show=1` do filme) na forma ou na camada ([js/scene.js](../../js/scene.js)). Numa transição ou numa mistura entre duas animações, o `reveal` troca de uma vez, junto com o `show`.
- **O aviso:** o `show=1` numa peça escondida não avisa mais. O `opacity=` e os efeitos numa peça escondida avisam só quando a animação não tem um `show=1` para ela (`"bola" tem hidden e não aparece em surge: opacity= não muda isso…`).
- **Nas três vistas:** as animações geradas levam a trilha do `show`, e a peça aparece nos mesmos quadros em cada vista onde foi desenhada.
- **No Godot:** com `rig=frames`, nada muda (a peça está no quadro). Com `rig=bones`, a forma escondida vira uma peça com a trilha `visible`, e a camada escondida, uma peça quadro a quadro, desenhada só nos quadros em que aparece ([js/rig.js](../../js/rig.js)).
- **O que mudou em relação ao planejado:** o SVG não mostrava nenhuma peça com `reveal`: nem esta, nem as cópias do `turns`, nem o `at … show=1` do filme ([js/svg.js](../../js/svg.js)). Agora mostra. Por isso, os 3 SVG do `look` do caso `vistas_giro` mudaram: antes, a cabeça sumia no quadro em que ela vira; agora o SVG bate com o PNG.
- **O corpus:** nenhum desenho do repositório usava `show=1` numa peça escondida, e os avisos do `npm run corpus` ficaram iguais.
- **O teste:** o caso `test/casos/mostrar_escondida.weasel` (um clarão escondido na mão e uma fumaça numa camada escondida, em duas vistas, com `rig=bones`): a folha, os SVG, a cena do Godot com a trilha `visible` e a pose parada sem as duas peças.
- **O guia:** o capítulo 9 ganhou "Peças que começam escondidas: `hidden` e `show=1`", com um exemplo e o GIF `09_escondida.gif`; o capítulo 25 trocou "A `key` de `show` não faz a forma aparecer" por "A forma escondida não aparece com `opacity`"; o 17, o 18, a referência, o README, a ajuda F1 e a skill `weasel` acompanham.

## Como ficou a etapa 3 (1.96.0, 30/11/2026)

- **A linha:** `shape bracoS c=sombra clip=braco : …` pinta a forma só por dentro de `braco`, uma forma fechada da mesma camada (a base). A base pinta o preenchimento, depois as formas recortadas nela (na ordem do arquivo) e o contorno por cima. Os furos do `cut=` da base continuam furos. Vale em todas as formas, menos o `emitter`.
- **Como:** a forma recortada não se pinta no lugar dela: quem a pinta é a base ([js/scene.js](../../js/scene.js), `drawClipped`; [js/svg.js](../../js/svg.js), `clipped`, com um `clipPath`). Por isso, a base e as formas recortadas andam juntas em tudo o que trata a base como uma peça: a ordem que troca nas três vistas, as peças do Godot com `rig=bones`, a cópia transparente, o `hidden` e o `show=` (a sombra aparece e some com a base).
- **O que mudou em relação ao planejado:** a forma recortada é pintada logo depois da base, onde quer que a linha dela esteja na camada, e não no lugar da linha. Isso deixa a base e a sombra sempre juntas na ordem, sem precisar de uma regra para quem fica entre as duas.
- **O resto do Weasel:** o `--at` e o `--check` veem a forma recortada logo depois da base, e só por dentro dela (o `--at` fora da base não a acha; ela não conta como cobrindo outras). No normal map, ela não faz relevo, como a camada com `clip=`. Os estilos de `art` (conferidos o `pixel`, o `toon`, o `engraving` e o `comic`) recortam do mesmo jeito.
- **Os avisos:** a base que não existe, que é a própria forma ou que não é fechada (erro); numa outra camada, um recorte de um recorte, no `emitter` e, nas três vistas, num osso diferente do da base (aviso).
- **O que mudou nas saídas:** nada; o `clip=` na forma é novo.
- **O teste:** `test/casos/recorte_forma.weasel`, um boneco em duas vistas com `rig=bones`: o tronco com um furo e a sombra recortada, o braço com sombra e brilho que gira em 3D, e um escudo escondido que aparece no golpe com a sombra dele.
- **O guia:** o capítulo 4 ganhou "Recortar numa forma, na mesma camada: `clip=` na forma", com a imagem `04_clip_forma.png`; o 17, a referência, o README, a ajuda F1 e a skill `weasel` acompanham.

## Como ficou a etapa 4 (1.97.0, 30/11/2026)

- **O `--diff outro.weasel --frames` sem `-a`** compara todas as animações, também as geradas das três vistas e as peças das transições, e escreve uma linha por animação que mudou: quantos quadros, quais (em trechos: `quadros 0–5`), a caixa de tudo o que mudou nela e a maior diferença. As animações que só existem num dos dois arquivos viram aviso (`… é nova`, `… sumiu`). Com `-o`, uma imagem por quadro que mudou, com o nome da animação (`mudou_walk_down_003.png`). Funciona com `--variant` e `--expr` ([cli/weasel.js](../../cli/weasel.js), `diffAll`).
- **O que mudou em relação ao planejado:** até a 1.96.0, o `--diff … --frames` sem `-a` comparava só a primeira animação (estava no guia). Agora compara todas; com `-a`, fica como era. Contra um GIF, que guarda uma animação só, sem `-a` continua valendo a primeira.
- **A folha das variantes:** com `--variant all`, o `--contact` põe todas as variantes numa folha só, uma linha por variante em cada animação (`golpe_down · noite`), no mesmo recorte (o de todas juntas) e na mesma escala; o `--compare` empilha uma folha de comparar vistas por variante, cada uma com o título (`variante: noite`). A variante sem nome se chama `normal`, como no `--vary`. Antes, as duas opções gravavam um arquivo por variante ([js/export.js](../../js/export.js), `contactCanvas` e `stackCanvas`).
- **O teste:** o caso `_diferenca` ganhou o `--diff --frames` sem `-a` (com mudança, sem mudança, com `--variant` e `-o`, com uma animação a mais no outro arquivo e com `--frame`), e o `_conferencia` ganhou as duas folhas, do boneco do `recorte_forma` com duas variantes.
- **O guia:** o capítulo 22, a ajuda da linha de comando, o README e a skill `weasel` acompanham.

## Como ficou a etapa 5 (1.98.0, 30/11/2026)

- **A linha:** `weasel soldado.weasel --move 0,40 -o soldado2.weasel` grava um `.weasel` novo com o desenho 40 pixels para baixo. O `canvas` não muda. Sem `-o`, grava `soldado_movido.weasel` ao lado; com `-e` ou `-`, o código sai no terminal, como o `--simplify` ([cli/weasel.js](../../cli/weasel.js), `moveFile`).
- **Como:** [js/move.js](../../js/move.js) trabalha no texto, linha a linha (`W.lang.splitLine`), e só troca os números das posições: o número ganha o deslocamento, e a `{conta}` ganha a soma no fim (entre parênteses, com `? :` ou uma comparação). O que está num `def` e o que é relativo (os tamanhos, as alças, as `key`) fica.
- **O que mudou em relação ao planejado:**
  - Uma `{conta}` com `? :` ou uma comparação precisa de parênteses: `{alto>0 ? 150 : 190+40}` somaria só no 190. A conferência nos casos de teste achou isso no `contas.weasel`.
  - **As camadas também andam.** Numa camada `iso`, as formas estão no mapa: quem anda é a origem (`iso=`, escrita quando falta). Numa camada que gira em 3D (`floor`, `yaw=`, `pitch=` ou uma `key` do giro), o `pivot=` e o `horizon=` entram escritos, já andados, quando faltam: o giro é em volta deles, e o padrão depende do papel. Isso não estava no plano.
  - O `round=` do osso também tem um centro, que anda.
  - **Avisos** do que não anda: o `include` que desenha alguma coisa fora de um `def` (um tema não avisa), a textura dos `pattern` e dos estilos de `art` e os blocos da pixel art (que ficam presos ao papel, em `0,0`).
- **A conferência:** em todos os exemplos e casos de teste (menos os filmes e o `tileset`), o desenho movido 17,40 num `canvas` 17,40 maior é o de antes, deslocado, pixel a pixel, na pose parada e no meio de até 6 animações: 64 iguais. Os outros 29 são os presos ao papel (os estilos de `art`, as texturas, os efeitos de tela, a pixel art), o `noite.weasel` (o cavaleiro vem de um `include`) e dois com a perspectiva 3D padrão, que muda com o tamanho do papel.
- **O teste:** `_mover` em `test/regress.js`: a conferência acima, as linhas que mudam em casos escolhidos (contas, `def`, `repeat`, ossos, jogo, luz, camadas, `gradient`, `mirror=`) e as mensagens e os erros da linha de comando.
- **O guia:** o capítulo 22 ganhou "Mover o desenho no papel: `--move`"; a ajuda da linha de comando, o README e a skill `weasel` acompanham.

## Como ficou a etapa 6 (1.99.0, 30/11/2026)

- **A linha:** `weasel boneco.weasel --overlay -o godot/boneco.tscn` grava a cena por quadros do desenho sem variante e, de cada variante, um adesivo (`boneco_armado.png` e o `.tres` dele). Com `-f sheet` (ou `-o boneco.png`), a folha, o JSON (o mesmo para todos) e um adesivo por variante; com `-f godot`, cada um com o `.tres`. `--variant nome` faz só o adesivo daquela variante. Sem `--overlay`, nada muda: `--variant all` continua gravando uma folha inteira por variante.
- **O adesivo** ([js/export.js](../../js/export.js), `overlayCanvas`) guarda só os pontos que a variante muda, com a cor e a transparência que, pintadas por cima da base, dão a variante; onde as duas são meio transparentes, a conta da transparência (a do protótipo deixava a borda errada). O recorte junta o de todas as versões, para a grade ser a mesma ([cli/weasel.js](../../cli/weasel.js), `overlayExport`).
- **Na cena** ([js/godot.js](../../js/godot.js)): um `AnimatedSprite2D` escondido para cada variante (`Adesivo_armado`), com as mesmas pistas do `Sprite` (a animação, o quadro e, no lado espelhado, o `flip_h` e o `offset`), então ele toca junto sem nenhum código. O ajudante (`weasel_anim.gd`) ganhou `variante("armado", true)`, que liga, e `variante("armado")`, que diz se está ligada; ele é o mesmo arquivo para todas as cenas, então ganhou a função em todas.
- **Conferido no Godot 4.7.2:** o herói de `exemplos/heroi3d.weasel` com a espada e o escudo como variante, 132 quadros, cada um parado pelo `mostrar_quadro()` e fotografado com o adesivo desligado e ligado. Desligado, difere do Weasel em 6 pontos ao todo; ligado, em 9 (a maior diferença, 52 de 255, numa borda). O `variante()` respondeu certo, também para uma variante que não existe.
- **O que mudou em relação ao planejado:** no lugar de duas folhas (atrás e na frente do corpo), que o protótipo mostrou não servirem, uma folha da diferença por variante; e a troca de cor também vira adesivo, sem o shader.
- **O que mudou nas saídas:** só o `weasel_anim.gd`, com a função nova (a referência `_godot/weasel_anim.gd` foi regravada).
- **O teste:** `_adesivo` em `test/regress.js`: o boneco do `recorte_forma` com uma variante que mostra o escudo e outra que só troca cores. Por cima da base, o adesivo dá a variante ponto a ponto (o pior ponto, 1 de 255); a cena com os nós e as pistas, a folha e os erros (sem variantes, com `rig=bones`, um formato que não vale, uma variante que não existe) ficam no texto; a cena e os dois adesivos, como referência.
- **O guia:** o capítulo 16 ganhou "Equipamento e outras versões no jogo: o adesivo (`--overlay`)"; o capítulo 22, a ajuda da linha de comando, o README e a skill `weasel` acompanham.

## Como ficou a etapa 7 (1.100.0, 30/11/2026)

- **A linha:** `views tilt=30 lateral=flat`. Com ela, a câmera inclinada só faz descer na tela o que anda para a frente (o `z` do osso, girado pela vista), nunca o de lado a lado; sem ela (ou com `lateral=tilt`), a conta é a de sempre. Outra palavra no `lateral=` é erro.
- **Como** ([js/views.js](../../js/views.js), `proj`): a altura de cada osso na vista passou a usar `lift`, e não `dep`. Com `lateral=tilt`, `lift` é o próprio `dep`; com `lateral=flat`, só o `z` girado pela vista. O `dep` continua decidindo quem fica na frente (a ordem das peças não muda com a opção).
- **No herói, com a mira** (os dois braços para a frente e para o meio): a diferença de altura entre as mãos foi de 16 para 0,1 px de lado, de 9 para 0,1 nas diagonais, e ficou igual de frente e de costas (0,7 e 0,1).
- **O `--info`** diz a opção na linha `vistas` (`lateral=flat: o que anda de lado a lado não desce`).
- **O que mudou em relação ao planejado:** a conta não é a do plano (o lado a lado de verdade, o da frente, nas vistas de lado), que tirava a pose parada de lado do desenho; é a C+ do protótipo, que vale também nas diagonais.
- **O que mudou nas saídas:** nada; sem a palavra, os 156 quadros do herói saem iguais.
- **Um caso de teste que não deu:** um boneco pequeno, com os braços apontando reto para baixo, não reproduz o problema (as mãos se encontram com as duas contas). O teste ficou no herói (`_vistas_lateral` em `test/regress.js`): a distância entre as mãos em cada vista, com as duas contas; sem a palavra, igual à de sempre, quadro a quadro; de frente e de costas, as duas iguais; o `--info`; o erro; e a folha da mira com `lateral=flat`, como referência.
- **O guia:** o capítulo 17 ganhou "As duas mãos que se juntam: `views lateral=flat`" e a linha na tabela das opções; a referência (`views`), a ajuda F1, o README e a skill `weasel` acompanham.

## Como ficou a etapa 8 (1.101.0, 30/11/2026)

- **A linha:** `layer costas view=up mirror=frente hide=rosto,olhoD`. A camada começa com uma cópia de cada forma da camada `frente` (escrita antes), espelhada numa linha em pé na raiz (o x do `root=` do `godot`, ou o meio do `canvas`; `mirror=frente@80` escolhe o x). O `hide=` deixa de fora as formas com esses nomes; as formas escritas na camada vêm depois das cópias, por cima.
- **O que mudou em relação ao planejado: os ossos não trocam.** O plano previa `swap=D,E`, trocando os ossos direito e esquerdo. Não precisa, e seria um erro: a vista de costas já é um espelho em volta da raiz (o osso direito, à esquerda de quem olha de frente, fica à direita de costas). Espelhando na raiz, cada peça continua no osso dela e cai no lugar dele de costas; foi assim que o herói foi desenhado à mão (a manga do braço direito em x=64 de frente e em x=96 de costas, no `bracoD`).
- **Como** ([js/lang.js](../../js/lang.js), `mirrorLayer`): quando a passada principal chega na camada, cada forma da fonte é copiada com o espelho somado à transformação dela. As cópias ganham um `inst` só delas (como as cópias de um `use`), para o `cut=`, o `clip=` e o `back=` acharem o furo, a base e o verso copiados, e não os da frente. As cópias têm o nome da forma da frente, então uma `key` com esse nome muda as duas. O contorno que a frente pinta em outra camada (`inkon=`) não entra na cópia.
- **No herói:** com as costas feitas assim, a camada de costas cai de 21 linhas para 9, e os quadros de costas diferem dos desenhados à mão em 73 a 104 pontos: só a ordem do escudo (no desenho à mão ele fica atrás do braço; escrito na camada, vai por cima). Para o que fica atrás das cópias, uma camada de costas antes desta.
- **Os erros e avisos:** a camada que não existe, a escrita depois desta, a própria camada e o eixo deitado (`@y`) são erro; o `hide=` de uma forma que não está lá, o `hide=` sem `mirror=` e o espelho de um espelho avisam.
- **Um defeito achado no caminho:** a primeira versão tomava a raiz do `godot`, que o Weasel só lê depois de montar as formas; sem ela, o espelho caía no meio do canvas. No caso de teste, os dois coincidiam (60), e o erro só apareceu na conferência do `--move` (etapa 5), que move o desenho num papel maior: as cópias saíam 17 px para o lado. Agora a raiz vem direto da linha `godot`, onde quer que ela esteja, e o teste confere um `root=` diferente do meio do canvas.
- **O que mudou nas saídas:** nada; o `mirror=` na camada é novo.
- **O teste:** o caso `test/casos/costas_espelho.weasel` (frente, lado e costas espelhadas, com um furo, uma sombra recortada e a espada de um lado só) e a conferência `_costas_espelho` em `test/regress.js`: as cópias, o que o `hide=` tirou, o furo e a base copiados, a espada espelhada na raiz, as mensagens e o herói contra as costas desenhadas à mão.
- **O guia:** o capítulo 17 ganhou "As costas a partir da frente: `mirror=` na camada" e a linha na tabela das opções; a referência (`layer`), a ajuda F1, o README e a skill `weasel` acompanham.

## Para decidir

1. **Decidido em 30/11/2026, como recomendado:** a etapa 1 foi tratada como defeito. Nenhum desenho do repositório mudou (nenhum tem uma camada `hidden` com `view=`).
2. **Decidido em 30/11/2026, como recomendado:** a `key` mostra a peça escondida; nenhuma palavra nova na `anim`.
3. **Decidido em 30/11/2026, como recomendado:** o contorno da base vai sempre por cima das formas recortadas nela.
4. **Na etapa 6, o que fazer com os quadros em que a ordem não cabe em duas folhas?** O protótipo mediu: quase nenhum quadro cabe (veja [o protótipo](#o-protótipo-30112026-duas-folhas-não-servem-uma-folha-da-diferença-serve)). Os dois caminhos que funcionam foram medidos ([o esqueleto](#o-caminho-do-esqueleto-rigbones-medido-no-godot-472-30112026)): **a folha da diferença** (o adesivo), para um jogo que usa a folha de quadros, e **o esqueleto com todas as variantes numa cena**, para um jogo que usa o `rig=bones`. **Decidido em 30/11/2026:** o adesivo, como recomendado. O esqueleto com todas as variantes fica para quando o jogo passar para ele. (O erro do `attack_up` no `rig=bones` era da conferência, não do Weasel: veja [o caminho do esqueleto](#o-caminho-do-esqueleto-rigbones-medido-no-godot-472-30112026).)
5. **Na etapa 7, a conta nova e o nome da opção na linha `views`.** O protótipo mediu (veja [o protótipo](#o-protótipo-30112026-o-tilt-só-deve-contar-o-andar-para-a-frente)): a conta é a C+ (o tilt só conta o andar para a frente). Ela muda as animações de hoje que giram em `yaw` de lado e nas diagonais, então entra com uma opção, desligada por padrão. **Decidido em 30/11/2026, como recomendado:** `views lateral=flat`, desligado por padrão (`lateral=tilt`, a conta de sempre).
