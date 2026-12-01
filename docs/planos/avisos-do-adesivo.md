# Avisos do adesivo: dizer onde, o quanto se vê e só das combinações que o jogo usa

**Situação:** pronto. Os itens 1 a 3 saíram na 1.108.0, e os itens 4 e 5 na 1.109.0 (30/11/2026; veja "Como ficaram").

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao passar o soldado para a 1.107.0 (depois do plano [Variantes no jogo](variantes-no-jogo.md)). O soldado ficou com a lanterna apagada no mesmo arquivo (`variant apagada sheet …`) e a cena passou no `--godot-check` de primeira (56 animações, 2092 pistas, 7 adesivos e a folha, tudo `ok`). O que ficou difícil foi ler os avisos do `--overlay`: eles disseram "não serve" onde servia, e "não se soma certo" para 28 pares, dos quais o jogo liga 3. Para decidir, o Claude escreveu três scripts por fora (com o `@napi-rs/canvas` do Weasel).

## O problema

A exportação do soldado (`--overlay`, 7 estágios e a folha `apagada`) escreveu:

1. **Sete avisos "o adesivo não dá a variante"**, um por estágio, com 15 a 52 pontos diferentes, até 64 de 255. Cada um termina mandando pôr `sheet` na variante, o que trocaria um adesivo de 300 KB a 1 MB por uma folha de 2,2 MB. Não diz em que animação nem em que quadro ficam esses pontos. Olhando por fora, são pontos soltos na borda do antialias, onde a peça nova cobre uma borda meio transparente da base. Não se veem. O aviso da `apagada` de antes (2417 pontos, até 200) era de verdade; estes não, e a mensagem é a mesma.
2. **Um bloco de 28 pares de "adesivos que mudam os mesmos pontos"**, com números de 100 mil a 390 mil pontos. Os estágios são um por vez (cada um já soma os anteriores), então 21 desses pares o jogo nunca liga juntos. Os que importam são os 7 com a `apagada`, e deles só os 3 com máscara de gás passam de 11 pontos.
3. **O número desses pares não é o erro.** `estagio4_gas e apagada (a folha): 6837 pontos`. Montando a combinação de verdade (`--overlay --variant estagio4_gas+apagada`) e comparando com a folha `apagada` com o adesivo `estagio4_gas` por cima, deram 4920 pontos diferentes, até 64 de 255, e 80% deles até 16. No quadro pior, lado a lado, não se acha a diferença. Para saber isso foram dois scripts (pintar e comparar, e recortar o pior quadro).
4. **O `--diff` de duas folhas do `--overlay` não acha a grade.** O `--overlay` grava o `.tres` e não o JSON, então `soldado_estagio4.png --diff antes/soldado_estagio4.png` responde pela imagem inteira (`1332 pontos, na caixa 58,3438 a 3104,3696`), e não por animação e quadro. Para achar que era o `death_up` (o cinto de ferramentas, que agora aparece por cima do quadril), foi outro script, e olhar a última linha da folha.
5. **Trocar de versão do Weasel muda imagens, sem aviso.** Da 1.101.0 para a 1.107.0, a folha base mudou 7 pontos e os adesivos dos estágios 3 e 4 mudaram no `death_up` (o conserto do escondido na ordem, 1.101.1). O `--diff` entre dois `.weasel` não mostra isso (o mesmo Weasel desenha os dois), e só deu para ver porque a exportação de antes estava guardada.

## As propostas

### 1. O aviso do adesivo diz onde e se se vê

- **Onde:** a linha do aviso diz as animações e os quadros (como o `--diff --frames`), e a caixa do pior.
- **Se se vê:** separar o resto que importa do que fica na borda do antialias. Uma conta simples: os pontos isolados (sem vizinho também diferente) e até 64 de 255 são "borda"; o resto é "mancha". Com só borda, uma linha de informação (`por cima da base, 15 pontos de borda, até 64: não se vê`), sem aviso e sem mandar pôr `sheet`. Com mancha, o aviso de hoje, com o tamanho da maior mancha.
- **Alternativa:** um `--overlay-tolerance 64` (ou na linha `godot`), para o projeto dizer o que aceita.

### 2. Dizer quais variantes o jogo liga juntas

- **A palavra:** `variant estagio1 group=estagio` (ou `one-of=estagio`): das variantes do mesmo grupo, o jogo liga uma por vez. O aviso dos adesivos que se cruzam não conta os pares do mesmo grupo.
- **O que sobra** no soldado: os 7 pares de um estágio com a `apagada`. Um bloco de 7 linhas, e não de 28.

### 3. O aviso da combinação dá o erro de verdade

- Para cada par que sobra, o `--overlay` monta a soma como o jogo faz (a folha, ou a base, com os adesivos por cima, na ordem dos nós) e compara com a variante somada (`a+b`), como a etapa 2 do plano Variantes no jogo já faz para um adesivo sozinho. A linha diz os pontos diferentes, a maior diferença, a borda e a mancha (item 1), e só manda fazer o adesivo ou a folha da combinação quando há mancha.
- No soldado, isso trocaria o `estagio4_gas e apagada: 6837 pontos` por `estagio4_gas sobre apagada: 4920 pontos de borda, até 64: não se vê`, e o Claude não teria escrito os scripts.

### 4. O `--diff` de folhas lê a grade do `.tres`

- Quando não há JSON ao lado, ler os `AtlasTexture` e as animações do `.tres` do Godot que está ao lado (o mesmo nome). Ou o `--overlay` grava também o JSON da folha base e de cada adesivo. O primeiro serve também para folhas exportadas antes.

### 5. Conferir uma troca de versão

- `weasel heroi.weasel --diff antes/heroi.png --frames` (o desenho de hoje contra uma folha exportada antes), com a grade do JSON ou do `.tres` dela. É o que se faz depois de atualizar o Weasel: exportar, e saber em que animações a imagem mudou.
- E, no `CHANGELOG` ou na mensagem da versão, uma linha quando um conserto muda imagens de quem já exportou ("pode mudar a ordem de peças escondidas que uma `key` mostra").

## Conferido nesta conversa (30/11/2026), antes de decidir

- **Item 1, confere:** o aviso de hoje ([cli/weasel.js](../../cli/weasel.js), `overlayExport`) dá o total de pontos, o pior e a transparência a mais, mas não o onde. A conta do `overlayCanvas` já separa um caso: a `apagada` de verdade tem 144 de transparência a mais (a variante apaga); os estágios do soldado, pelo que o plano conta, não. A regra de borda e mancha é nova e precisa de **protótipo com medidas**: no repositório, o único adesivo que não dá a variante é a `apagada` do teste (que tem de continuar "mancha"); os sete estágios do soldado são o caso de "borda". Medir nos dois antes de fixar a regra (isolado, até 64; e uma borda fina contínua ao longo de um contorno, que tem vizinhos e também não se vê?).
- **Item 2, cuidado com o nome:** na linha `variant`, `nome=valor` troca uma cor da `palette`, e `group` é um nome de cor que vale hoje (`palette group=#f00` e `variant x group=#00f` trocam a cor, sem aviso). Reservar `group=` mudaria esse arquivo. Saídas: `one-of=` (com o hífen, não é um nome de cor), ou `group=` valendo só quando a `palette` não tem uma cor `group` (com um aviso quando tem). Recomendação: `one-of=`.
- **Item 3, confere e é barato:** os adesivos e as folhas já estão na memória na hora do aviso; falta desenhar a soma (`a+b`) de cada par que sobra (uma folha por par: no soldado, 7, depois do item 2) e compor como o jogo (a base ou a folha inteira, e os adesivos por cima, na ordem dos nós). A regra de borda e mancha é a do item 1.
- **Item 4, confere:** a cena (`-o x.tscn`) grava o `.tres`, não o JSON, e o `--diff` de duas folhas sem JSON compara a imagem inteira. O `.tres` do Weasel tem tudo o que falta: um `AtlasTexture` com o `region` de cada quadro e a lista `animations` com o nome e os quadros de cada uma. Ler o `.tres` serve também para o que já foi exportado. Recomendação: ler o `.tres`.
- **Item 5, mais simples de outro jeito:** o desenho contra uma folha de antes pede o mesmo recorte, a mesma escala e a mesma grade da exportação de antes; o JSON tem o `sourceRect`, mas o `.tres` não (o deslocamento fica no `offset` do `Sprite`, na cena). Com o item 4, o caminho fica: exportar de novo numa pasta ao lado, com o mesmo comando, e comparar as folhas (`novo/soldado.png --diff antes/soldado.png`). Recomendação: escrever esse caminho no guia (e na skill), sem uma entrada nova no `--diff`. O Weasel não tem `CHANGELOG`: o que muda nas saídas vai no corpo do commit e no "Como ficou" do plano. A 1.101.1 disse "nenhuma imagem mudou" porque nenhuma imagem dos testes mudou; o soldado mudou no `death_up`. Recomendação: quando um conserto muda a ordem ou o desenho, rodar o `npm run corpus` e escrever "pode mudar …" no commit, mesmo sem imagem de teste mudando.

## O protótipo da regra de "não se vê" (30/11/2026)

Em `.claude/prototipos/avisos/` (fora do git): uma cópia do `soldado.weasel` do ZombieEscapeRoom (327 quadros, a folha de 6310×7418) e o boneco do teste `_adesivo`. Para cada adesivo, o resto (o adesivo lido de volta como fica no PNG, pintado por cima da base, contra a variante), separado em grupos de pontos vizinhos (os 8 lados). Para a combinação (item 3), o adesivo por cima da folha inteira, contra a soma desenhada (`a+b`).

**O que se mediu:**

| | pontos com resto | o maior grupo | a pior diferença | se vê? |
|---|---|---|---|---|
| os 7 estágios do soldado | 18 a 42 | 1 a 3 pontos | 49 a 64 | não (pontos soltos na borda) |
| a máscara de gás por cima da folha `apagada` (o `estagio4_gas`) | 12380 (91% até 16) | 104 pontos, a média 12 | 68 | não: lado a lado, os dois quadros são iguais; só o mapa da diferença, 4 vezes mais forte, mostra um arco embaixo da lanterna |
| a `apagada` como adesivo, no soldado | 32569 | 306 pontos, cheios por dentro | 169 | sim (o halo da lanterna fica) |
| a `apagada` como adesivo, no boneco | 2417 | 607 pontos | 200 | sim |
| o adesivo `noite` por cima da folha `apagada`, no boneco | 625 | 131 pontos | 128 | sim: o adesivo, feito contra a base acesa, pinta o brilho de volta |

**As regras testadas:**

- **A do plano** (um ponto isolado e até 64 é borda; o resto é mancha) erra nos estágios com gás: eles têm pares de pontos vizinhos com 3 ou 4 de diferença, que viriam "mancha". Esses pares vêm do PNG: o canvas guarda a cor multiplicada pela transparência, e o adesivo lido de volta tem 60 pontos a mais de resto, todos até 4. (A conferência de hoje conta antes disso: 23 pontos no `estagio2_gas`, e o PNG dá 84.)
- **A soma das diferenças de cada grupo** ("massa", em pontos inteiros: a soma de cada diferença dividida por 255) separa os estágios (0,25) da `apagada` (a menor mancha, 8,1), mas marca a máscara de gás por cima da `apagada` (4,85), que não se vê: muitos pontos fracos juntos.
- **A escolhida:** um ponto entra num grupo quando a diferença passa de **24** (de 255); o grupo **se vê** quando o que passa de 24, somado, chega a **um ponto inteiro** (255). Resultado:

  | | grupos acima de 24 | se veem | a maior massa |
  |---|---|---|---|
  | os 7 estágios do soldado | 9 a 32 | 0 | 0,16 |
  | a máscara de gás por cima da `apagada` | 78 | 0 | 0,37 |
  | a `apagada` como adesivo, no soldado | 214 | 110 | 12,8 (a menor das que se veem, 1,35) |
  | a `apagada` como adesivo, no boneco | 6 | 6 | 262 (a menor, 20,9) |
  | o `noite` por cima da `apagada`, no boneco | 12 | 6 | 48 |

  O que não se vê fica abaixo de 0,4; o que se vê passa de 12 (o maior de cada caso). Não tem nada a ajustar por projeto.

**O que isso muda nas recomendações:**

- **Decisão 1:** a regra fixa (24 e um ponto inteiro), sem a tolerância por projeto. A conta e os números saem do adesivo **lido de volta como no PNG** (o que o jogo mostra), e não da conta de antes.
- **A linha do aviso:** quando nada se vê, uma linha de informação (`por cima da base, 42 pontos de borda, até 64: não se vê`), sem aviso e sem mandar pôr `sheet`. Quando se vê, o aviso de hoje, com o onde: as animações e os quadros dos grupos que se veem (`walk_aim_right, quadros 1–5; aim_right …`) e a caixa do maior.
- **Item 3:** a mesma regra, no adesivo por cima da folha inteira (ou da base) contra a soma desenhada. No soldado, os 7 pares com a `apagada` dariam "não se vê"; no boneco, o `noite` por cima da `apagada` daria o aviso, com o onde (`golpe_down`, quadros 0 a 5). O custo é uma folha a mais por par (no soldado, uns 5 s cada).

## Como ficaram os itens 1 a 3 (1.108.0, 30/11/2026)

- **A regra** ([cli/weasel.js](../../cli/weasel.js), `restOf`): a do protótipo. Um ponto entra num grupo quando a diferença passa de 24 (de 255); o grupo se vê quando o que passa de 24, somado, chega a um ponto inteiro. A conta usa o adesivo **lido de volta como fica no PNG**, e não a conta de antes: no `estagio2_gas`, 84 pontos de borda, e não 23.
- **Item 1:** a linha de cada adesivo diz `dá a variante`, `N pontos de borda, até W: não se vê` ou `N manchas que se veem`. Só o último vira aviso, com as animações e os quadros das manchas e a caixa da maior (nas coordenadas do quadro), e o conselho do `sheet`. No soldado, os 7 avisos dos estágios viraram 7 linhas de "não se vê".
- **Item 3:** para cada par de adesivos que se cruzam (ou um adesivo e uma folha inteira), nos quadros em que se cruzam, o `--overlay` compõe como o jogo (a folha inteira, ou a base, e os adesivos por cima, na ordem dos nós) e compara com a soma desenhada (`a+b`, de baixo para cima). Os pares com mancha viram um aviso, com o onde; os outros, uma linha de informação. Duas folhas inteiras não se conferem (o `Sprite` mostra uma de cada vez). No boneco do teste, a conferência acha dois erros de verdade: o adesivo `noite` pinta o corpo escuro por cima do escudo do `armado`, e pinta o brilho de volta por cima da folha `apagada`.
- **Item 2, `one-of=`** ([js/lang.js](../../js/lang.js)): `variant estagio1 one-of=estagio …`; os pares do mesmo grupo ficam de fora da conferência, e uma linha diz quantos. A conferência do hífen estava errada: a `palette` aceita `one-of` como nome de cor (como aceita `group`). Então ficou a regra que não muda os arquivos de hoje: com uma cor `one-of` na `palette`, o `one-of=` troca a cor, como antes, com um aviso. Uma variante em dois grupos: vale o primeiro, com aviso.
- **O tempo:** desenhar a soma custa uns 6,7 s por par no soldado (a folha de 6310×7418). Sem o `one-of=`, a exportação foi de 112 s para 272 s, com 21 pares de estágios acusados; com `one-of=estagio` nos 7 estágios, 108 s, sem nenhum aviso, e sobram os 3 pares da máscara de gás com a `apagada` (os 4 outros estágios não se cruzam com ela), todos "não se vê". Desenhar só o pedaço do quadro em que os adesivos se cruzam seria mais rápido, mas não sai igual ao mesmo pedaço do quadro inteiro (medido nos exemplos e casos: até 255 de diferença): ficou o quadro inteiro.
- **O que mudou em relação ao planejado:** o nome `one-of=`, e a regra da cor de mesmo nome; o "isolado e até 64" do plano deu lugar à regra do protótipo.
- **O teste** (`_adesivo`): as linhas e os avisos novos (onde e se se vê), os pares com mancha, o `one-of=` (os grupos, a cor de mesmo nome, a variante em dois grupos, o par que sai da conta).

## Como ficaram os itens 4 e 5 (1.109.0, 30/11/2026)

- **Item 4** ([cli/weasel.js](../../cli/weasel.js), `sheetDiff`): sem JSON ao lado, o `--diff` de duas folhas lê o `.tres` do Godot: o `region` de cada `AtlasTexture` e, na lista `animations`, o nome e os quadros de cada animação. Os quadros ganham os nomes do JSON (`golpe_down_00`), então uma folha com JSON se compara com uma com `.tres`. O cabeçalho diz de onde veio cada grade (`cada uma com a grade dela: boneco.tres e boneco_apagada.tres`). Duas folhas de exportações diferentes, em que nenhum quadro tem o mesmo tamanho, dão erro (`nenhum quadro se compara`), e não "nada mudou nas 0 animações".
- **Item 5, como recomendado:** sem entrada nova no `--diff`. O capítulo 22 ganhou "Depois de atualizar o Weasel": exportar de novo numa pasta ao lado e comparar as folhas. A skill global também. E o `CLAUDE.md` ganhou a regra: um conserto que pode mudar o desenho de quem já exportou passa pelo `npm run corpus`, e o commit diz "pode mudar …", mesmo sem imagem de teste mudando.
- **O teste** (`_adesivo`): a cena contra a folha inteira, pelos dois `.tres`; a mesma folha pelas duas grades; a folha com JSON contra a com `.tres` de outra exportação (o erro).

## No Weasel e no jogo

- **Weasel:** os itens 1 e 3 mudam mensagens (e somem avisos que não pedem nada). O item 2 é uma palavra nova na `variant`. Os itens 4 e 5 são entradas novas do `--diff`. O que existe não muda.
- **Jogo:** nada muda nos arquivos. O soldado ganharia `group=estagio` nas 7 variantes, e a exportação deixaria de escrever 7 avisos e 21 linhas que não pedem nada.

## Ordem sugerida

| # | O quê | Por quê |
|---|---|---|
| 1 | borda e mancha no aviso do adesivo, com onde | hoje o aviso manda trocar 7 adesivos por folhas, sem razão |
| 2 | `group=` na `variant` | tira 21 das 28 linhas do aviso do soldado |
| 3 | o erro de verdade da combinação | responde a pergunta que o aviso levanta |
| 4 | a grade do `.tres` no `--diff` de folhas | conferir exportações do `--overlay` por quadro |
| 5 | o desenho contra uma folha de antes | conferir uma troca de versão |

## Recomendações

- Fazer 1 e 3 juntos: são a mesma conta (pintar por cima e comparar) e a mesma regra de borda e mancha.
- No `group=`, aceitar também uma variante em dois grupos? No soldado não precisa. Recomendo começar com um grupo por variante.

## Para decidir

1. A regra de "não se vê": a regra fixa do protótipo (recomendado: um grupo de pontos que passam de 24 se vê quando o que passa soma um ponto inteiro) ou uma tolerância que o projeto escolhe?
2. O nome da palavra: `one-of=` (recomendado depois da conferência: `group` é um nome de cor que vale hoje na `palette`) ou `group=` só quando a `palette` não tem essa cor?
3. Item 4: ler o `.tres` (recomendado, serve para o que já foi exportado) ou gravar o JSON no `--overlay`?
4. Item 5: a entrada nova no `--diff` (o desenho contra uma folha de antes) ou o caminho escrito no guia (exportar de novo e comparar as folhas, recomendado)?
