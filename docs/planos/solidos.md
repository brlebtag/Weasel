# Sólidos: peças com volume de verdade

**Situação:** feito na 1.157.0 e, os moldes, na 1.158.0 (22/12/2026), menos o relevo para o Godot; veja [Como ficou](#como-ficou). Veio da pergunta "como eu poderia chegar em um resultado melhor (bem próximo de um 3D real)?".

O texto abaixo é a proposta, feita com um protótipo à parte. **Os exemplos de código dela não funcionam:** os nomes mudaram. Os que valem estão no fim e no [capítulo 14 do guia](../guia/14-profundidade.md#peças-com-volume-de-verdade-solid).

## Em resumo

Hoje o 2.5D gira **peças chatas**. O protótipo usa **peças com volume**: bola, cápsula, caixa, cilindro, torno e placa. O computador calcula, ponto a ponto, quem está na frente, a luz e a sombra.

![O herói andando enquanto gira. À esquerda, o de hoje, que troca entre seis desenhos; à direita, o de sólidos, que gira liso e tem sombra no chão](img/solidos_gira.gif)

- **Deu certo:** o herói inteiro saiu com 29 peças e serve para **qualquer ângulo**. O de hoje tem 128 formas, para seis vistas.
- **Serve para corpos diferentes:** testei também robôs, monstros, sete objetos de cenário e dezenove pessoas, humanoides e animais.
- **Com um molde, um personagem novo é só uma lista de medidas**, e a mesma animação serve para todos.
- **O melhor para personagens** é misturar: corpo em sólidos e cabeça desenhada em 2D.
- **O custo:** 0,1 a 0,35 s por quadro no tamanho do desenho, e 0,6 s em 2x para o herói.
- **Recomendo**, como um jeito a mais de desenhar. O 2D continua melhor para rosto expressivo, traço solto e interface.

## O que não dá hoje

![O desenho de teste no Weasel de hoje: a caixa e o cilindro têm volume, a bola girada é uma elipse fina, e das duas placas cruzadas só se vê uma](img/solidos_hoje.png)

- A bola girada vira uma moeda.
- Duas placas em X não se cruzam: uma esconde a outra inteira.
- Nada faz sombra no chão, e as peças parecem flutuar.

## O que o protótipo faz

![Os mesmos objetos em sólidos, com contorno e luz em degraus em cima, e com luz suave embaixo: caixa, cilindro, bola, vaso e duas placas que se cruzam em X](img/solidos_objetos.png)

- **As peças se atravessam** no lugar certo.
- **A sombra** cai no chão e de uma peça na outra, e escurece onde a peça toca o chão.
- **Duas aparências:** com contorno e luz em degraus, que combina com os seus desenhos, ou com luz suave, que parece um boneco de vinil.
- **O contorno** aparece sozinho na borda, onde uma peça passa na frente de outra, e nas quinas.

### O herói

![O herói de sólidos em sete ângulos, com contorno em cima e com luz suave embaixo](img/solidos_heroi.png)

As medidas saíram da vista de frente e da de lado do `heroi3d.weasel`. Os olhos e a boca são **desenhados na superfície** da cabeça e somem sozinhos quando ela vira.

### O ataque

![O ataque em 3/4: em cima, o de hoje; embaixo, o de sólidos](img/solidos_ataque.png)

O braço passa na frente do corpo e encurta certo quando aponta para quem olha.

### Outros personagens

![O furão e o robô de quatro pernas andando enquanto giram](img/solidos_bichos.gif)

![Os mesmos dois em quatro ângulos](img/solidos_bichos.png)

| Personagem | Peças | O que ele testa | Resultado |
|---|---|---|---|
| Furão | 15 | bicho redondo, focinho, rabo, máscara no rosto | muito bom |
| Robô | 25 | quatro pernas com joelho, caixas, luz acesa | muito bom |
| Zumbi | 40 | corpo curvado, roupa rasgada, dedos | a pose é boa; perdeu detalhe |
| Soldado | 46 | número no peito, faixa, bolsos, lanterna | dá para reconhecer; perdeu detalhe |

O zumbi e o soldado vieram de um jogo que já existe, e as imagens deles ficam fora daqui.

**O que aprendi:**

- **Quanto mais redondo ou mecânico, melhor.** O furão e o robô ficam prontos com poucas peças.
- **O detalhe desenhado não aparece sozinho.** Dobra de roupa, costura, cicatriz e mecha de cabelo precisam ser desenhadas em cima da peça.
- **As vistas nunca se contradizem.** A altura do ombro e a da mão são as mesmas em todos os ângulos.

Os testes também pediram quatro coisas ao motor, já feitas no protótipo:

- **Peças fundidas:** o braço e a mão viram uma massa só, sem linha no meio.
- **Rosto com pouca sombra:** a sombra das outras peças não corta mais o olho.
- **Traço fino** numa peça fina: a lâmina da espada voltou a aparecer.
- **Desenho aceso:** o olho do robô e a lanterna não escurecem.

### O corpo em sólidos com a cabeça desenhada

![Em cima, o herói todo em sólidos; embaixo, o mesmo corpo com a cabeça 2D de hoje](img/solidos_misto.png)

**É a melhor mistura para personagens.** O corpo ganha volume, luz e sombra. O rosto continua o que você desenhou, e troca de vista como hoje. A cabeça sólida fica escondida e só faz a sombra.

- **O limite:** como a cabeça troca de desenho, só as seis vistas ficam boas, e não qualquer ângulo.
- **O cuidado:** a cabeça é pintada por cima de tudo. Uma mão na frente do rosto precisaria de uma ordem à parte.

### Objetos de cenário

![Barril, caixote, baú, mesa com luminária, cadeira, tambor e arma, cada um em dois ângulos](img/solidos_cenario.png)

![Os objetos numa sala, com sombra no chão e de um no outro](img/solidos_sala.png)

**É onde o ganho é mais fácil.** Um objeto não tem rosto nem animação, e a mesma mesa serve para qualquer sala e qualquer ângulo. Os objetos vazados, como a cadeira, saem com a sombra certa.

### Chefe mecânico e dragão

![O chefe de esteiras, com garra e serra, e o dragão, os dois andando enquanto giram](img/solidos_monstros.gif)

O chefe tem 56 peças e o dragão, 86. São os corpos mais difíceis de desenhar vista por vista: muitas partes, umas na frente das outras. A asa fina vira um risco quando fica de lado.

### Pessoas, humanoides e animais, com moldes

![Dezenove personagens andando: homem, mulher, criança, idoso, cozinheiro, goblin, minotauro, alienígena, elfa, esqueleto, cachorro, gato, cavalo, leão, vaca, coelho, galinha, coruja e polvo](img/solidos_elenco.gif)

Dezesseis destes dezenove saíram de só **dois moldes**: um de pessoa e um de bicho de quatro patas. A galinha, a coruja e o polvo foram montados à mão. Cada personagem é uma lista de medidas: altura da perna, largura do ombro, tamanho da cabeça, tipo de cabelo, cores.

![Goblin, minotauro, alienígena, elfa e esqueleto, de frente, em 3/4, de lado e de costas](img/solidos_humanoides.png)

![Cachorro, gato, cavalo, leão e vaca, nos mesmos quatro ângulos](img/solidos_animais.png)

**Uma animação serve para todos do mesmo molde.** Correr, pular, sentar, socar e acenar foram escritos uma vez, em ângulos:

![O homem, a criança e o esqueleto fazendo as mesmas cinco poses](img/solidos_poses.png)

**Um personagem pode montar em outro**, e a perna passa na frente do cavalo no lugar certo:

![A elfa a galope no cavalo, girando](img/solidos_cavaleiro.gif)

**De perto**, o rosto é de desenho animado. É bom para um diálogo de jogo, mas não parece gente de verdade:

![Seis rostos de perto, com contorno em cima e com luz suave embaixo](img/solidos_rostos.png)

O que ainda atrapalha:

- **Gente com proporção real** tem a cabeça pequena, e o rosto some no tamanho de jogo. Cabeça maior, como a da criança, lê melhor.
- **A roupa** é um tubo. A perna atravessava a saia, e o jeito foi encurtar o passo.
- **O ombro** aparece como uma peça encaixada, com cara de boneco articulado.
- **O cabelo liso** parece um capacete. O comprido e o de franja ficaram melhores.
- Três destes pontos (a roupa, o ombro e o cabelo) melhoraram no teste seguinte.
- **De frente, os bichos** perdem leitura: o corpo se esconde atrás da cabeça. Em 3/4 e de lado, ficam muito bons.

### Para ficar melhor, mais sólidos?

Testei quatro melhorias, somando uma por vez. A última coluna é a prova contrária: só mais sólidos, sem o resto.

![O homem e a mulher em seis versões: hoje, com juntas, com desenho, com tecido, com mais sólidos, e só com mais sólidos](img/solidos_hipoteses.png)

![Os dois andando: antes, só com mais sólidos, e com as quatro melhorias](img/solidos_hipoteses.gif)

| Melhoria | O que mudou | Tempo a mais | Vale? |
|---|---|---|---|
| **Juntas macias:** o braço se funde no ombro, e a perna no quadril | some a cara de boneco articulado | 50 a 60% | sim |
| **Desenho na superfície:** olhos, boca, gola, bolso, barra | o rosto ganha vida, e a roupa vira roupa | 2 a 4% | sim, é o melhor negócio |
| **Tecido:** a saia e a barra da camisa seguem as pernas | a saia ganha pregas e abre no passo, e o passo não precisa mais ser curto | 15% | sim na saia; na camisa, muda pouco |
| **Mais sólidos:** mechas, dedos, músculos | o cabelo melhora muito; o músculo quase não aparece | 50 a 60% | só no cabelo |
| **Só mais sólidos** | três vezes mais peças, e o ombro e a saia continuam ruins | 50 a 90% | não |

No tamanho de jogo, o dedo e o músculo somem, mas o cabelo, o ombro e a saia continuam aparecendo:

![As mesmas seis versões no tamanho de jogo](img/solidos_hipoteses_jogo.png)

**A conclusão:** a qualidade vem das juntas, do desenho e do tecido. Peça a mais só compensa no cabelo. Com as quatro, o quadro leva perto de três vezes o tempo de antes: 0,5 s no homem e 0,6 s na mulher, em 1x.

As medidas valem para dois bonecos numa animação só, e o "vale?" é o meu julgamento, olhando as imagens.

### Os estilos por cima

![Furão e dragão com pixel, comic, watercolor, engraving, clay e cutout](img/solidos_estilos.png)

- **`pixel` funciona**, mas a sombra no chão some, e um personagem pequeno perde o rosto.
- **`engraving` muda bastante**, mas o verde e o marrom ficam pretos.
- **`comic`, `watercolor`, `clay` e `cutout` quase não aparecem** sobre a imagem pronta. O `art` desenha a cena várias vezes (sem luz, sem contorno, com a textura presa à forma), e aqui ele só recebeu a imagem pronta. O sólido teria de entregar essas versões também.

### O que ainda não ficou bom

- **O cabelo:** feito de bolas, fica com cara de massinha. Mechas pedem outra peça.
- **Roupa e detalhe:** um personagem com muito desenho na roupa fica mais pobre que o de hoje.
- **A expressão:** o rosto de hoje, desenhado vista por vista, ainda é mais bonito de frente.

## Como seria no Weasel

```
layer corpo solid
ball rosto 80,65 20 c=pele bone=cabeca
capsule braco 66,93 64,107 5,6 c=tunicad bone=bracoD
lathe tunica 80,88 c=tunica bone=corpo : 0,0 12,2 17,20 21,36 0,36
box fivela 80,106,14 6,7,2 c=ouro bone=corpo
ellipse olho 72,68 3,4 c=olho on=rosto
```

- **`layer … solid`:** as peças da camada têm volume.
- **Os ossos são os de hoje**, com `pitch=`, `yaw=` e `z=`. As animações já escritas servem.
- **As vistas saem sozinhas:** `walk_down`, `walk_right` e as outras, sem desenhar cada uma.
- **`on=rosto`:** o desenho 2D colado na superfície da peça.
- **`merge=braco`:** as peças com o mesmo nome se fundem. Entre dois ossos, a fusão só vale perto da junta; senão, o braço gruda no corpo inteiro.
- **`cloth`:** a peça de tecido, que passa pelos joelhos e abre em pregas.
- **`face`:** a peça quase sem sombra, para o rosto.
- **Os moldes** podem ser arquivos prontos, como `use pessoa.weasel`, com as medidas trocadas em cada personagem. A forma exata precisa ser desenhada.
- **Junto com o 2D:** uma camada `solid` pode ficar entre camadas comuns. O corpo em sólidos e o rosto desenhado à mão, por exemplo.
- **Os estilos do `art`** precisam de um trabalho à parte: hoje só alguns funcionam sobre o sólido.

## Velocidade

Um quadro do herói, de 120 × 124 unidades, num processador só:

| Tamanho | Com sombra no chão | Sem |
|---|---|---|
| 1x | 0,17 s | 0,14 s |
| 2x | 0,56 s | 0,46 s |

- **Os outros, em 1x:** gato 0,08 s, homem, robô e cavalo entre 0,16 e 0,18 s, esqueleto 0,2 s, minotauro 0,3 s e soldado 0,35 s.
- **O que já ajudou:** a primeira versão levava 2 s por quadro em 2x. Testar só as peças no caminho da luz e apertar a área de cada peça baixou para 0,6 s, com a mesma imagem.
- **Numa folha grande**, de 351 quadros do tamanho do herói, daria 1 minuto em 1x e uns 3 em 2x, **pela conta**.
- **Em vários processadores, medido:** 64 quadros do herói em 1x levaram 10,2 s com um, 3,0 s com quatro e 2,4 s com oito. A folha de 351 quadros cairia para uns 15 segundos com oito, pela conta.
- **Os maiores:** a sala inteira, com 68 peças em 600 × 400, levou 1,6 s.
- **No editor**, é lento para arrastar. A prévia precisaria ser em tamanho menor, e a versão cheia viria depois, no worker que já existe.

## No jogo

- Sai como folha de sprites comum: a cena do Godot não muda.
- **O normal map ficaria melhor:** o sólido sabe para onde cada ponto aponta. Hoje o relevo é adivinhado pelo contorno.
- **Oito ou dezesseis direções** custam só o tempo de exportar e o espaço na folha.
- **A sombra** pode sair numa folha à parte, para o jogo pôr no chão.

## O billboard

A sombra de contato serve também para o que é chato: uma árvore `billboard` ganharia a mancha macia no pé. As outras ideias são a névoa pela distância no `floor` e um `billboard` que troca de desenho conforme o ângulo. Elas não dependem dos sólidos e não têm protótipo.

## O que não recomendo

- **Pele, tecido e rosto realistas:** o caminho é o Blender. Ele exporta os quadros prontos para o Godot.
- **Importar modelos 3D (`.obj`, `.glb`):** é outro programa dentro do Weasel, e o código deixa de ser a fonte do desenho.

## No SVG

O sólido entraria como imagem dentro do arquivo, com um aviso.

## Ordem sugerida

| Etapa | O quê |
|---|---|
| 1 | `layer solid` com bola, cápsula, caixa e cilindro, peças fundidas, contorno, luz e sombra entre as peças; PNG e GIF |
| 2 | Torno, placa, o desenho colado (`on=`) e as juntas macias |
| 3 | As vistas sozinhas, a folha e a cena do Godot, em vários processadores |
| 4 | O editor: prévia rápida e as alças |
| 5 | Os moldes de pessoa e de bicho, com as animações prontas, e o tecido |
| 6 | Sombra no chão, também para o `billboard`, e o normal map |

## Falta decidir

1. Se vale a pena para o seu jogo, ou só para filme e objetos (caixas, barris, armas, móveis). **Sugiro começar pelos objetos de cenário**, depois robôs, bichos e chefes, e só então personagens com a cabeça desenhada.
2. A aparência padrão: contorno com degraus (sugestão) ou luz suave.
3. Os nomes: `solid`, `ball`, `capsule`, `box`, `tube`, `lathe`, `plate`, `merge=` e `face`.

## Como ficou

Feito na **1.157.0**. As quatro melhorias testadas entraram: juntas macias, desenho na superfície, tecido e mechas de cabelo.

### O que mudou em relação à proposta

**Não há formas novas.** Numa camada `solid`, as formas de sempre ganham volume. Assim, um desenho que já usa o nome `face` ou `box` numa forma não quebra.

| Na proposta | Como ficou |
|---|---|
| `ball` | `ellipse` (`thick=` é a profundidade) |
| `box` | `rect` |
| `capsule`, `tube` | `stroke` e `line`, com `w=começo,fim` |
| `plate` | `shape` |
| `lathe` | `shape … solid=lathe` |
| `cloth` | `shape … drape=osso,osso folds=9` |
| `face` | `shade=flat` |
| `on=rosto` | `paint=rosto` (`on=` já existe) |
| `merge=` | `merge=`, igual |
| as vistas sozinhas | `dirs=3`, `4`, `5` ou `8` na camada |
| a sombra no chão | `ground=altura` na camada |

- **A aparência padrão** é a de desenho, com três tons. `soft` troca pela luz suave.
- **O editor** escolhe e mostra as alças das peças. Tocando ou arrastando, pinta um rascunho serrilhado; parado, pinta liso.
- **A folha, o GIF e o Godot** usam vários processadores.

### Velocidade, medida

- Uma personagem de 200 × 240, em 1x: de 0,3 a 0,6 s por quadro, conforme a carga do computador.
- Uma folha de 80 quadros: 28,5 s com um processador e 11,3 s com oito. A folha sai igual, byte a byte.
- No editor, com zoom de 108%: 1,7 s a imagem lisa e perto de 0,1 s o rascunho.

### Achado no caminho

O `--move` pulava os pontos com profundidade (`x,y^z`), e a peça ficava para trás. O defeito era antigo e foi consertado junto. O `--move` também passou a levar o `ground=`.

### O que ficou de fora

- **O relevo para o Godot** (normal map) tirado do sólido. O `--normal` continua adivinhando pelo contorno.
- **A sombra numa folha à parte** e a sombra de contato do `billboard`.
- **Os estilos que pintam forma por forma** (`watercolor`, `clay`, `cutout` e outros) mostram a peça chapada, com um aviso. `pixel`, `comic`, `riso` e `halftone` funcionam.
- **A exportação pelo navegador** usa um processador só.

### Os moldes (1.158.0)

São dois arquivos, em `exemplos/`: `pessoa.weasel` e `bicho.weasel`. Quem usa escreve `include "pessoa.weasel"` e, embaixo, só as medidas e as cores que mudam. Não há palavra nova.

- **Testados com** menina, velho, duende, fazendeira, guarda, cachorro, gato, cavalo, vaca, coelho e leão.
- **Uma medida 0 tira a peça.** Vale em toda camada `solid`.
- **Conserto no `let`:** trocar uma medida depois do `include` não mudava as contas do outro arquivo (`yq=chao-perna` ficava com a perna antiga). Agora elas acompanham.
- **O bicho é desenhado de lado**, porque o osso não tem profundidade, e um osso raiz vira ele de frente.
- **Fica ruim:** `sentar` com saia comprida, que vira uma tábua.
- **Do protótipo, ficaram de fora:** óculos, capa, gravata, cauda na pessoa, montar no cavalo, e a galinha, a coruja e o polvo.

### Limites

- A maciez da luz e a grossura dos detalhes seguem o tamanho do `canvas`: o mesmo boneco num papel maior muda um pouco.
- Sem perspectiva. No SVG, a camada entra como imagem. No `rig=bones`, não vale (aviso).
- O rosto desenhado some quando a cabeça fica de lado, porque está na frente da peça. De lado, vale desenhar outro.
- Pele e tecido realistas continuam sendo trabalho para o Blender.
