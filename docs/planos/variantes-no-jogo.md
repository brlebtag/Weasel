# Variantes no jogo: o que o soldado achou depois do adesivo

**Situação:** proposta de 30/11/2026. **O item 1 (o defeito) saiu na 1.101.1**, **a etapa 2 (a conta base + adesivo e a mensagem do resto) na 1.102.0** e **a etapa 3 (`--variant a+b` e o aviso dos adesivos que se sobrepõem) na 1.103.0**, no mesmo dia: veja como ficaram o [item 1](#como-ficou-o-item-1-11011-30112026), a [etapa 2](#como-ficou-a-etapa-2-11020-30112026) e a [etapa 3](#como-ficou-a-etapa-3-11030-30112026). Os outros esperam você.

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao passar o soldado para as versões 1.94.1 a 1.101.0 (o plano [Personagem com equipamento](personagem-com-equipamento.md)). As armas passaram a começar escondidas (a `key` as mostra), as sombras foram recortadas em cada parte (`clip=` na forma), e os 7 estágios da evolução saíram como adesivos (`--overlay`), conferidos no Godot 4.7.2. Funcionou, mas no caminho apareceram um resto do defeito da etapa 1, dois limites do adesivo e três conferências que o Claude teve de fazer com scripts por fora. Este plano ainda não entrou no índice (`README.md`).

## O problema

O soldado tem 8 variantes: a lanterna apagada (só troca cores e tira o brilho da lente) e 7 estágios da evolução (mostram peças escondidas, e as versões `_gas` põem a máscara no rosto). No jogo, a lanterna apaga e acende em qualquer estágio. Foram quatro atritos:

- **O escondido ainda muda o desenho base**, em dois casos que a 1.94.1 não cobriu.
- **O adesivo não apaga.** A lanterna apagada tira o brilho em volta da lente, que passa do corpo. O adesivo só pinta por cima, então o brilho fica.
- **Duas variantes ao mesmo tempo** (um estágio e a lanterna apagada) não têm como ser vistas nem conferidas no Weasel.
- **Conferências feitas por fora:** compor a base com o adesivo, comparar duas folhas, achar qual linha escondida mexe no desenho, e ver no Godot se o adesivo acompanha o sprite.

## As propostas

### 1. O escondido de um `def` e o desenho base (o resto do defeito)

A 1.94.1 tira das contas das vistas as camadas `hidden` e põe de lado (`aside`) as formas `hidden` na medida da grossura ([js/views.js:151](../../js/views.js)). Dois casos ainda mexem no desenho base:

- **A forma `hidden` dentro de um `def`, usada com `use … bone=`.** No soldado, o rifle das costas é um `def` só com formas `hidden`, posto em cada vista com `use rifle 182,198 rot=32 flip=x bone=tronco`. Tirar só as 6 linhas do `def` muda **9 das 42 animações** do soldado sem variante (a maior diferença, 212 de 255, no `throw_up`). Tirar o `use` e deixar o `def` vazio não muda nada. O pé de cabra das costas, feito do mesmo jeito, não muda nada: talvez só por sorte. Parece que as cópias do `use` são montadas depois da marca do `ownHidden` ([js/lang.js:2560](../../js/lang.js)) e não ganham a marca.
- **Uma forma `hidden` solta, na mesma camada.** A máscara no rosto (`shape mascara_rosto … bone=cabeca hidden`, na vista de frente) muda 1 quadro do `melee_down` (o 3, maior diferença 6, numa caixa de 8×13 px). Pequeno, mas mostra que a forma escondida ainda entra em alguma conta além da grossura (a ordem que troca, o centro da peça?).

**Proposta:** as cópias de um `use` herdam o `ownHidden` das formas do `def`; e a forma `hidden` fica de fora de todas as contas das vistas, como a camada. **O teste:** o desenho com e sem as linhas escondidas, pelo `--diff --frames` de todas as animações, deve dar "nada mudou". Foi assim que o Claude achou os dois casos, tirando um grupo de linhas por vez.

**Para ajudar a achar o próximo:** uma opção que compare o desenho com ele mesmo sem as peças escondidas (`--diff hidden`?), dizendo quais animações mudaram e, se der, qual peça escondida mexeu na conta.

### 2. O adesivo que não apaga

Com `--overlay`, a lanterna apagada saiu assim:

```
soldado_apagada.png  adesivo da variante apagada: 42889 pontos mudam (em 12240, na borda, a variante
fica mais transparente que a base, e o adesivo não tem como apagar: ali vale o ponto da variante)
```

Compondo a base com o adesivo e comparando com a folha inteira da variante, **6106 pontos ficam diferentes, com até 88 de 255 de transparência a mais**: o brilho continua em volta da lente apagada. A mensagem diz "ali vale o ponto da variante", o que dá a entender que fica certo, mas não fica.

A saída foi tirar a variante do arquivo e fazer um `soldado_apagada.weasel` com `include "soldado.weasel"` e a `variant apagada`, exportado como folha inteira. Funciona, mas é um arquivo a mais só para separar uma variante.

**Propostas:**
- **A mensagem diz o resto que fica:** quantos pontos e quanto de transparência sobra, e que, nesse caso, a variante deveria sair como folha inteira.
- **Escolher no arquivo como cada variante sai:** por exemplo, `variant apagada … sheet` sai como folha inteira mesmo com `--overlay`, ao lado dos adesivos. Na cena, a folha inteira poderia vir como um segundo `SpriteFrames`, que o ajudante troca (`variante("apagada", true)` trocando o `sprite_frames` do `Sprite`, e os adesivos seguindo por cima).
- **Ou um adesivo que apaga:** junto do adesivo, uma máscara do que some, e um material simples no Godot que tira da base o que a máscara marca. É mais trabalho no Godot. Fica para depois de medir se vale.

### 3. Duas variantes ao mesmo tempo

No jogo, o estágio e a lanterna são independentes: são 7 estágios × 2 estados da lanterna. No Weasel, uma variante por vez:

- **Não dá para ver a combinação.** Para conferir o estágio 4 com máscara e a lanterna apagada, o Claude escreveu uma variante nova que repete o `show=` de uma e as cores da outra.
- **Os adesivos se sobrepõem.** O adesivo da lanterna apagada e o de cada estágio `_gas` têm cerca de 6830 pontos em comum, em volta da lente, por cima da máscara. Com a lanterna apagada, a máscara fica com um resto do brilho, cerca de 20 pontos por quadro. Nos estágios sem máscara, são de 0 a 11 pontos.

**Propostas:**
- **`--variant estagio4_gas+apagada`:** soma as variantes, na ordem (os `show=` e `hide=` se juntam, e as cores da última valem). Isso vale no PNG, no `--compare`, no `--contact` e no `--diff`.
- **O `--overlay` avisa quando dois adesivos se sobrepõem:** quais variantes, quantos pontos e em que animações. Assim dá para decidir antes do jogo se a combinação precisa de folha ou adesivo próprio.

### 4. Conferir o adesivo e a cena

O que o Claude fez por fora, com scripts, e que o Weasel poderia fazer e resumir:

- **Base + adesivo = variante?** Compor a folha base com o adesivo e comparar com a folha inteira da variante (o item 2 saiu daí). Proposta: o `--overlay` faz essa conta sozinho e escreve o pior ponto na linha de cada adesivo.
- **Comparar duas folhas PNG**, para ver se a folha da lanterna apagada tem a mesma grade da base: 31845 pontos diferentes em 327 quadros, só em volta da lente, então a grade é a mesma. Proposta: o `--diff` aceitar duas folhas com o JSON delas e responder por animação e quadro, como já faz com dois `.weasel`.
- **No Godot, o adesivo acompanha o sprite?** Um script em Godot sem janela carregou a cena e conferiu: os 7 nós `Adesivo_*` com a mesma grade; o `variante()` ligando e respondendo `false` para uma variante que não existe; e, no `melee_left`, a mesma animação, o mesmo quadro, o mesmo `flip_h` e o mesmo `offset` que o `Sprite`. Proposta: um comando que faça essa conferência com o Godot que o usuário tem (`weasel godot-check cena.tscn --godot caminho`): a cena carrega? as animações e os quadros batem? os adesivos acompanham, também no lado espelhado? Isso vale para toda cena que o Weasel exporta, não só para os adesivos.

### 5. O `clip=` numa peça de um `use`, e o `mirror=` que não serviu nas costas

O soldado foi reescrito com o `clip=` na forma (1.96.0): saíram 31 linhas, e a única mudança no desenho é a borda de fora do contorno, que antes era pintado duas vezes. De quebra, apareceu um defeito antigo: a luz do ombro passava para fora da manga, e agora fica por dentro. Dois atritos:

- **Uma forma da camada não recorta numa peça de um `use`.** A atadura do antebraço esquerdo era desenhada entre o `use antebraco` e o `use antebraco_t` (o contorno de novo). Com o `clip=`, ela precisava recortar no `c` daquela cópia, mas o `c` é o nome da forma em todas as cópias do `def`. A saída foi um segundo `def`, `antebraco_atado`, que repete as duas linhas do antebraço e acrescenta a atadura. **Proposta:** um nome para a cópia (`use antebraco … as=antebracoE`) e o `clip=antebracoE.c`, ou o `clip=` achar a base no `use` logo antes, no mesmo osso.
- **O `mirror=` na camada (1.101.0) não serviu nas costas.** As costas do soldado reaproveitam da frente as pernas, a bacia, os braços e as orelhas. O tronco e a cabeça são outros: sem o "47", outra gola, a cabeça de cabelo, as armas vistas por trás. Com `mirror=frente`, seriam cerca de 30 nomes no `hide=`. E as cópias vêm antes do que se escreve na camada: o tronco das costas, escrito depois, cobriria as cópias do cinto de ferramentas e das sombras dos lados, que teriam de ser escritas de novo. Além disso, a cópia não troca os parâmetros do `def`: as costas usam `luz=bota` (a bota sem o brilho da ponta) e `polegar=none`, e o `l` da bota tem o mesmo nome do `l` da mão, que fica. Hoje as costas já são 1 linha por membro (`use … 360,0 flip=x`), então o soldado ficou como estava. **Propostas:** um `only=` (a lista do que copiar, no lugar do `hide=`), quando a frente e as costas dividem só os membros; e trocar os parâmetros de um `def` na cópia (`mirror=frente bota.luz=bota`).

**Conferido nesta conversa (30/11/2026), antes de decidir:**
- **O `clip=` numa peça de um `use` já funciona.** Com várias formas com o nome da base, o `clip=` da 1.96.0 usa a última antes da linha: `use antebraco 20,10` e logo depois `shape atadura … clip=c` recortam a atadura no `c` daquela cópia, com o contorno dela por cima, e as outras cópias ficam sem nada (conferido num arquivo de teste). Faltava estar escrito de um jeito que se achasse: o capítulo 4 ganhou a linha. Nas três vistas, a atadura precisa estar no mesmo osso do `use`. Não precisa de `as=`.
- **No `mirror=` das costas:** o `only=` (a lista do que copiar) é barato e vale. Trocar os parâmetros de um `def` na cópia é caro (a cópia é feita das formas já montadas; teria de montar de novo cada `use`) e vale pouco, porque as costas do soldado já são uma linha por membro (`use … flip=x`). Recomendação: o `only=`, e deixar os parâmetros de fora.

## No Weasel e no jogo

- **Weasel:** o item 1 corrige um defeito. Os outros são palavras novas (`sheet` na `variant`, `+` no `--variant`, `godot-check`) ou mensagens mais completas. O que existe não muda.
- **Jogo:** o item 2 tira o arquivo `soldado_apagada.weasel` e deixa a troca da lanterna com o ajudante. O item 3 mostra antes do jogo onde duas variantes brigam.

## Ordem sugerida

| Etapa | O quê | Por quê |
|---|---|---|
| 1 | o escondido de um `def` e a forma escondida solta (o defeito) | ainda muda imagens de hoje |
| 2 | a conta base + adesivo e a mensagem do resto (**feita**, 1.102.0) | pequena, e diz quando o adesivo não serve |
| 3 | `--variant a+b` e o aviso dos adesivos que se sobrepõem (**feita**, 1.103.0) | conferir as combinações que o jogo usa |
| 4 | `variant … sheet` com `--overlay` (**feita**, 1.104.0) | tira o arquivo à parte |
| 5 | `--diff` entre duas folhas PNG (**feita**, 1.105.0) | conferir exportações de fora |
| 6 | `godot-check` (**feita**, 1.106.0) | a maior, e precisa do Godot instalado |
| 7 | o `clip=` numa peça de um `use` e o `only=` no `mirror=` (**feita**, 1.107.0, como `copy=`) | tiram repetição, mas já há como fazer |

## Como ficou o item 1 (1.101.1, 30/11/2026)

- **A causa não era a do plano.** As cópias de um `use` ganham a marca `ownHidden`, como as outras formas. O que sobrava eram duas contas das vistas que ainda usavam as formas escondidas: a ponta do osso (até onde vai o bastão de cada osso, de onde saem os cinco pontos em que a grossura é medida) e o pé no chão. A 1.94.1 tirou delas só as **camadas** escondidas. Uma arma escondida e comprida esticava o osso, a grossura era medida em outros pontos, e com ela mudava quem passa na frente de quem.
- **E a ordem:** uma peça escondida entrava na conta da ordem e podia servir de elo entre duas que aparecem, mudando a ordem delas.
- **O conserto** ([js/views.js](../../js/views.js)): a ponta do osso e o pé no chão usam só as peças que aparecem (as escondidas, só num osso que não tem nenhuma outra). Na ordem de cada quadro, a peça com `hidden` que a animação não mostra ali fica de fora da conta e entra depois, logo após a peça que vinha antes dela no arquivo; quando uma `key … show=1` a mostra, ela entra na conta como as outras.
- **Conferido no guarda** com uma arma escondida comprida no braço, uma luva escondida e um `def` só com formas escondidas num `use … bone=` (o rifle do soldado): antes, a grossura e a ordem mudavam nos três, e um quadro mudava; agora tudo fica igual. O teste `_vistas_escondida` ganhou os três casos.
- **O que mudou nas saídas:** só duas linhas do `--info` (a grossura medida) em dois casos de teste que têm uma peça escondida num osso: o braço do `mostrar_escondida` (o clarão na ponta) e o escudo do `recorte_forma`. Nenhuma imagem mudou.
- **O `--diff hidden`** (comparar com o desenho sem as peças escondidas) ficou para depois.

## Como ficou a etapa 2 (1.102.0, 30/11/2026)

- **A conferência** ([js/export.js](../../js/export.js), `overlayCanvas`): para cada adesivo, o `--overlay` pinta o adesivo (como ele fica no PNG, em 8 bits) por cima da base, em números, e compara com a variante. Conta os pontos que ficam diferentes (mais de 2 de 255 numa cor ou na transparência), a maior diferença e a maior transparência que sobra a mais.
- **A mensagem** (na cena do Godot e na folha): a linha de cada adesivo termina em `por cima da base, dá a variante`, ou em quantos pontos ficam diferentes. Quando não dá, um aviso à parte diz quanto sobra e o que fazer: `aviso: o adesivo da variante apagada não dá a variante por cima da base: 2417 pontos ficam diferentes (até 200 de 255; até 144 de transparência a mais, onde a variante apaga alguma coisa da base, e o adesivo só pinta por cima). Para ela, use a folha inteira: --variant apagada, sem --overlay`. A frase antiga ("ali vale o ponto da variante"), que dava a entender que ficava certo, saiu.
- **O teste** (`_adesivo`): o boneco ganhou um brilho meio transparente que passa do corpo e a variante `apagada`, que o esconde. A conta feita à parte no teste bate com a da conferência (2417 pontos, até 200). As variantes que só acrescentam peças ou só trocam cor dão a variante (o pior ponto, 1 de 255).
- **O que mudou nas saídas:** as mensagens do `--overlay`; os adesivos do teste mudaram porque o boneco ganhou o brilho (o recorte ficou maior).
- **O que ficou para a etapa 4:** fazer alguma coisa quando o adesivo não serve (a variante sair como folha inteira, `variant … sheet`). Por enquanto, o aviso manda exportar a variante à parte.

## Como ficou a etapa 3 (1.103.0, 30/11/2026)

- **A soma:** `--variant estagio4_gas+apagada` aplica as variantes na ordem escrita ([js/lang.js](../../js/lang.js)). As cores se somam; uma cor que as duas trocam por valores diferentes fica com a da última, com um aviso (`na soma noite+dia, noite e dia trocam a cor "roupa": vale a de dia, a última`). O `show=` e o `hide=` se juntam, na ordem (o que a última diz de uma peça vale), também dentro dos componentes. Vale no PNG, no `--compare`, no `--contact`, no `--diff`, no `--overlay` e no `variant=` do `actor` (o filme). Uma parte que não existe dá erro com o nome dela.
- **O adesivo da combinação:** `--overlay --variant armado+noite` faz o adesivo da soma contra a base; na cena, o nó `Adesivo_armado+noite`, que o `variante("armado+noite", true)` liga. Conferido no Godot 4.7.2: o nome com `+` vale, e o nó carrega e liga.
- **O aviso dos adesivos que se sobrepõem:** depois de gravar os adesivos, o `--overlay` conta, para cada par, os pontos que os dois mudam, por animação, e escreve um aviso só, com cada par que se cruza (`armado e noite: 428 pontos, em golpe_down`) e o conserto (o adesivo da combinação). Um bloco só, porque pares que o jogo nunca liga juntos (dois estágios) também se cruzam.
- **O que mudou em relação ao planejado:** nada no jeito; a regra da cor que vem da última foi a recomendada.
- **O teste** (`_adesivo`): a soma (o escudo aparece e o brilho some em `armado+apagada`, nas duas ordens), o aviso da cor, o adesivo da combinação pela linha de comando, a variante que falta e o aviso dos adesivos que se cruzam.
- **O guia:** o capítulo 16 (o aviso e o adesivo da combinação), o 22 (o `--variant a+b`), a referência (`variant`), a ajuda da linha de comando e a skill `weasel`.

## Como ficou a etapa 4 (1.104.0, 30/11/2026)

- **A palavra:** `variant apagada sheet hide=brilho` ([js/lang.js](../../js/lang.js)). Sem o `--overlay`, ela não muda nada. Numa soma (`apagada+armado`), basta uma das partes ter a palavra.
- **O `--overlay`** ([cli/weasel.js](../../cli/weasel.js)): a variante com `sheet` sai como folha inteira, na mesma grade, no lugar do adesivo: `boneco_apagada.png` e o `.tres` dela e, na cena, o normal map dela (a folha troca de vez, e a luz precisa do relevo dela). A linha diz `folha inteira da variante apagada (sheet): 3543 pontos mudam da base`, sem a conferência do adesivo. Na folha (`-f sheet`), sai igual, ao lado dos adesivos.
- **Na cena** ([js/godot.js](../../js/godot.js)): a folha não ganha nó. Fica no `AnimationPlayer`, em `metadata/folhas` (o nome e o `SpriteFrames` dela) e `metadata/folha_base`. O `variante("apagada", true)` troca o `sprite_frames` do `Sprite` e mantém o quadro e o andamento dele; `variante("apagada", false)` volta para a base, só se a folha dela é a que está no `Sprite` (desligar uma folha que não está ligada não mexe na outra). Os adesivos seguem por cima.
- **O aviso** do adesivo que não dá a variante agora diz o conserto: `ponha a palavra sheet na linha dela (variant apagada sheet …)`. O dos adesivos que se cruzam marca a folha: `noite e apagada (a folha)`.
- **Conferido no Godot 4.7.2**, com o boneco do teste: a troca com a animação tocando mantém o quadro (1 → 1) e a animação; com a folha trocada, os 12 quadros batem com o Weasel (no máximo 2 de 255); depois de voltar, o lado espelhado fica igual ao de antes, byte a byte.
- **Achado no caminho, consertado na 1.104.1:** o `mostrar_quadro()` não voltava para um quadro anterior. Tocando `golpe_down` no quadro 1, `mostrar_quadro("golpe_down", 0)` continuava no 1; e, com a animação parada no 4, pedir o 2 mostrava o 3 (o `seek` para trás, na animação em que o `AnimationPlayer` já está, deixa o `Sprite` no quadro seguinte ao pedido). Acontecia sem variante nenhuma. O conserto ([js/godot.js](../../js/godot.js)): o ajudante para a animação (`stop()`) antes de ir ao quadro. Conferido no Godot 4.7.2: tocando ou parada, para a frente, para trás e vindo de outra animação, o `Sprite` fica no quadro pedido, e o `play()` depois continua dali.
- **O que mudou em relação ao planejado:** o normal map da folha inteira, que o plano não previa.
- **O teste** (`_adesivo`): o boneco com `sheet` na `apagada`, a cena (sem nó, com `metadata/folhas`), os arquivos, a folha gravada como referência, a folha e a soma com `-f sheet`.

## Como ficou a etapa 5 (1.105.0, 30/11/2026)

- **O comando:** `weasel boneco.png --diff boneco_apagada.png` ([cli/weasel.js](../../cli/weasel.js), `sheetDiff`). Com uma folha na entrada e o `--diff`, o Weasel não traça a imagem: compara as duas folhas.
- **A grade:** vem do JSON ao lado de cada folha (o do `-f sheet`, com `frames` e `meta.frameTags`). A folha sem JSON usa o da outra, porque o `--overlay` grava um JSON só. Cada quadro é recortado de cada folha pelo nome dele, então duas folhas montadas com outra grade (`--cols 3`) também se comparam, cada uma com o JSON dela, e dão o mesmo resultado.
- **A resposta:** como o `--diff … --frames` de dois `.weasel`: quantas animações mudaram e quantos pontos ao todo; de cada animação, os quadros, os pontos, a caixa (nas coordenadas do quadro) e a maior diferença. Com `-o`, uma imagem por quadro que mudou.
- **Os casos de fora:** um quadro que só existe numa folha, ou que tem outro tamanho, vira aviso e fica de fora; sem JSON nenhum, compara a imagem inteira; com tamanhos diferentes e um JSON só, é erro, que pede o JSON da outra; `--variant`, `--expr`, `-a`, `--frame` e `--frames` dão erro.
- **O que mudou em relação ao planejado:** nada no jeito. A grade do `.tres` do Godot ficou de fora: o JSON já sai ao lado de toda folha do `-f sheet`.
- **O teste** (`_adesivo`): a base contra a folha inteira da `apagada` (3539 pontos, só no `golpe_down`, em volta do brilho), a mesma folha contra ela, a mesma variante com `--cols 3` (o mesmo resultado), a folha sem JSON, o erro do tamanho e o do `--variant`.

## Como ficou a etapa 6 (1.106.0, 30/11/2026)

- **O script** ([cli/weasel_check.gd](../../cli/weasel_check.gd)): roda no Godot sem janela (`godot --headless --path <projeto> -s res://<pasta>/weasel_check.gd`) e confere cada cena do Weasel da pasta (ou as que vêm depois de `--`): a cena carrega; cada pista de cada animação acha o nó e a propriedade (e cada `RemoteTransform2D` do esqueleto, a peça); o `Sprite` tem as animações e os quadros que as pistas pedem, e o `mostrar_quadro()` para no quadro certo, indo e voltando; cada adesivo tem a mesma grade e acompanha o `Sprite` em todos os quadros (a animação, o quadro, o `flip_h`, o `offset`, a posição), e o `variante()` mostra e esconde; cada folha inteira tem a mesma grade, e o `variante()` troca no mesmo quadro e volta. Uma linha por conferência, `ok` ou `erro`, e a saída 1 com erro.
- **O comando** ([cli/weasel.js](../../cli/weasel.js) e [cli/godot-check.js](../../cli/godot-check.js)): `weasel cena.tscn --godot-check`, ou `weasel boneco.weasel -o cena.tscn --godot-check` (exporta antes). Grava o script ao lado da cena. Com o Godot (`--godot`, ou a variável `WEASEL_GODOT`, como no `weasel build --godot-check`), roda: no projeto em que a cena está, ou, fora de um projeto, num projeto temporário com uma cópia da pasta da cena. Sem o Godot, diz o comando para rodar no projeto.
- **Conferido no Godot 4.7.2:** o boneco do teste com dois adesivos e uma folha inteira (tudo ok); uma cópia estragada de três jeitos (uma pista para um nó que não existe, um quadro do adesivo com outro tamanho, e o `mostrar_quadro()` de antes da 1.104.1): os três achados, com a animação e o quadro; o `heroi3d` (132 quadros) e quatro cenas com esqueleto (`esqueleto`, `recorte_forma`, `vistas_giro`, com 2594 pistas, e `dobra`), todas ok.
- **O que mudou em relação ao planejado:** o plano falava em `weasel godot-check cena.tscn --godot caminho`; ficou `--godot-check`, a mesma palavra do `weasel build`, com o mesmo jeito de achar o Godot. A conferência anda os quadros também de trás para a frente: foi assim que ela achou o defeito do `mostrar_quadro()`.
- **O teste** (`_godot_conferir`, sem o Godot): o script gravado é o de `cli/`, o comando que ele sugere num projeto (uma pasta com `project.godot`) e fora dele, e as mensagens de erro.

## Como ficou a etapa 7 (1.107.0, 30/11/2026)

- **O `clip=` numa peça de um `use`:** nada mudou no código; já funcionava (veja "Conferido nesta conversa", acima) e o capítulo 4 já o ensina.
- **A lista do que copiar** ([js/lang.js](../../js/lang.js), `mirrorLayer`): `layer costas view=up mirror=frente copy=braco,espada`. O nome ficou `copy=`, e não `only=`: o `only=` da camada já existe e diz em que animações ela aparece. O `copy=` aceita o nome de uma forma ou de um componente posto com `use` na camada da frente: cada forma de um `use` agora guarda o nome do componente (`useDef`), e o nome do componente leva todas as formas de cada `use` dele. Isso é o que o soldado precisa, porque os membros dele são `use`.
- **Com os dois**, o `hide=` tira formas do que o `copy=` levou. Os avisos: um nome do `copy=` que não está na frente; um nome do `hide=` que o `copy=` já deixou de fora; o `copy=` sem `mirror=`.
- **Ficou de fora, como recomendado:** trocar os parâmetros de um `def` na cópia (`bota.luz=bota`).
- **O teste:** o caso `costas_copia` (os braços como componente, a espada solta, o tronco e a nuca das costas escritos na camada; a frente tem rosto, faixa e botão, que não vão) e, no `_costas_espelho`, as cópias e a ordem delas e os três avisos. Nenhuma imagem de antes mudou.
- **O guia:** o capítulo 17, a referência (`layer`), a ajuda F1 e a skill.

## Para decidir

1. **Decidido em 30/11/2026, como recomendado ("pode fazer a etapa 4"):** a folha inteira escolhida no arquivo (`sheet`). O adesivo que apaga (a máscara e um material no Godot) fica de fora por enquanto.
2. **Decidido em 30/11/2026, como recomendado:** na soma, a cor que as duas trocam é a da última, com um aviso.
3. **Decidido em 30/11/2026 (com o "pode fazer a etapa 6"), como recomendado, e com o comando por cima:** o script `.gd` ao lado da cena, que roda sem o Weasel; e o `--godot-check`, que grava o script e, quando sabe onde está o Godot, roda e mostra o resultado.
