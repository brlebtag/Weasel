# Diário: pacote vitoriano (teste da skill `weasel`)

O pacote está em `docs/planos/pacote-de-assets/vitoriano/`. Este diário foi escrito durante o trabalho, na ordem em que as coisas aconteceram (seções 0 e 2). A tabela das peças (seção 1) e as seções 3 a 6 foram fechadas no fim.

O que ficou na pasta:

- `estilo.md`: as regras (paleta, linha, luz, textura, ícones, o que não fazer, a lista das peças com os tamanhos).
- `src/tema.weasel`: as cores, as grossuras, o degradê da vinheta, o `pattern` da hachura e os `def` (`recorte`, `losango`, `canto`, `moldura`, `moldura_leve`, `floreio`, `contas`, `gota`, `manchas`, `ruido`).
- `src/<grupo>/<peca>.weasel`: as 16 peças. `pixel/<grupo>/<peca>.weasel`: as 16 versões em pixel art (3 linhas cada).
- `exportar.sh`: o laço da skill, mais a pasta `pixel/` e as folhas.
- `assets/`: 19 PNGs em vetor (16 peças e 3 `hover`), 19 em `assets/pixel/`, e as folhas `folha_amostras`, `folha_vetor` e `folha_pixel` (`.weasel` e `.png`).

## 0. Antes de desenhar

- Li a `SKILL.md` inteira e, do guia: a referência (`canvas`, `finish`, `art`, `art pixel`, `palette`, `let`, `gradient`, `pattern`, `variant`, `include`, `ref`, `layer`, as opções das formas, `shape`, `stroke`, `line`, `ellipse`, `rect`, `text`, `def`, `use`, `repeat`, `group`), o `clip=` do capítulo 4, o começo do capítulo 11 (efeitos de camada), o `grain=` do capítulo 12, o `rand` do capítulo 21 e a parte de pixel art do capítulo 13.
- Procurei uma função de ruído (`noise`) no capítulo 21 e no guia inteiro: não há. Há só o `rand()`. A textura de ruído e manchas vai ter de ser feita à mão com `repeat` e `rand()`.
- O `grain=` do `finish` existe, mas vale para a imagem inteira (pegaria também o branco das molduras e o fundo transparente). Não serve para a textura de um painel só.
- Escrevi o `estilo.md` primeiro, como a skill manda.

## 1. As peças

As linhas contam o arquivo da peça em `src/` (com comentários e a camada `guide`). O tema tem 118 linhas; cada arquivo de `pixel/` tem 3. "Rodadas" são as vezes em que olhei a peça e mudei alguma coisa nela (ou no tema por causa dela), mais a última olhada que aprovou.

| Peça | Linhas | Rodadas | Nota |
|---|---|---|---|
| `botoes/botao_largo` (+ `hover`) | 31 | 4 | **boa.** Moldura dupla, cantos mordidos, losangos nas pontas, textura discreta. O `hover` (branco puro, fundo mais claro, brilho) se vê bem. |
| `botoes/botao_medio` (+ `hover`) | 29 | 1 | **boa** em vetor (o vidro deixa ver o que está atrás). Na pixel art o vidro fica opaco (defeito do Weasel). |
| `botoes/botao_redondo` (+ `hover`) | 32 | 1 | **boa.** Círculo duplo com quatro losangos nos pontos cardeais. |
| `paineis/painel_opaco` | 33 | 3 | **boa.** A peça que mais parece "vitoriana": moldura dupla, losangos no meio, cantos com losango e traços. |
| `paineis/painel_vidro` | 25 | 1 | **aceitável.** Em vetor, boa (transparente de verdade). A moldura leve (só o filete de 1 px) fica fina demais perto das outras. Na pixel art perde a transparência: **fraca** lá. |
| `modais/dialogo_lateral` | 77 | 2 | **boa** em vetor: a coluna lê como Disco Elysium (retrato oval com contas, placa do nome, falas, floreio, respostas numeradas). Na pixel art as manchas ficam fortes e uma faixa preta aparece embaixo: aceitável. |
| `icones/cruz` | 15 | 3 | **boa.** Faixa, vão e cruz cheia, com o furo no meio. Limpa e legível em 32 px; pouco "vitoriana" (sem o alargamento das pontas, que estragava a pixel art). |
| `icones/estaca` | 21 | 5 | **aceitável** em vetor (estaca e malho cruzados; sozinha a estaca parecia caneta, depois lápis). **fraca** na pixel art (a estaca vira uma cenoura). |
| `icones/pistola` | 21 | 2 | **aceitável.** Lê como pederneira; o cão e o guarda-mato ficam pequenos em 32 px. |
| `icones/lanterna` | 14 | 1 | **boa.** O melhor uso de positivo e negativo: a chama cheia dentro do vidro vazado. Sobrevive à pixel art. |
| `icones/relogio` | 23 | 1 | **boa.** Ponteiros e marcas cheios dentro do mostrador vazado. Sobrevive à pixel art. |
| `icones/presas` | 11 | 3 | **boa** em vetor (lábios em anel, presas dentro da boca aberta). **fraca** na pixel art (as pontas das presas viram barrinhas). |
| `divisorias/divisoria_floreio` | 6 | 1 | **aceitável.** Elegante em 2x; em 1x as volutas ficam desajeitadas no encontro com o traço. Na pixel art as volutas viram setas (`→◇←`). |
| `divisorias/divisoria_contas` | 6 | 1 | **boa** em vetor; na pixel art as contas viram um tracejado. |
| `slots/slot_vazio` | 21 | 1 | **boa.** Limpo, o ícone cabe com folga (testei a cruz dentro, na folha). |
| `slots/slot_bloqueado` | 32 | 1 | **boa.** O mesmo slot com a tinta gasta, hachura e cadeado com o buraco da chave vazado. |

## 2. As rodadas

### Rodada 1: o tema e as três amostras (botão largo, painel opaco, cruz)

Primeira versão do `tema.weasel`: a paleta, a forma `recorte` (o retângulo com os cantos mordidos para dentro), a `moldura` dupla, o `canto` e a textura (`gota`, `manchas`, `ruido`).

O que vi e o que mudei:

- **Erro logo no primeiro `--check`:** `use recorte … w=linha` dá `"linha" na palette é número, não cor`. O parâmetro `w=0` do `def` é um número, mas o `use` não aceita um nome da `palette` que guarda número. Contornei com `let wlinha=2 wfino=1 wgrosso=3` e `palette linha={wlinha} …`: os `def` recebem `w={wlinha}`, as formas soltas usam `ink=linha`. Duas linhas a mais, e a grossura passa a ter duas fontes (o `let` e a `palette`). Anotado nos defeitos.
- **O `blur=` escapa do `clip=`.** As manchas (camada com `clip=fundo blur=3`) saíram 3 px para fora do botão, como uma sombra suja. O Weasel recorta e só depois desfoca. Contornei com uma camada `miolo hidden`, 4 px menor que o fundo, só para recortar as manchas. Anotado nos defeitos.
- **Para olhar a peça num fundo escuro**, a skill não diz como. Com `-t`, o Read mostra o transparente como branco, e o branco-osso das molduras some. Truque: `node cli/weasel.js -e 'include "peca.weasel";canvas 200 52 bg=#5a6070' -s 4 -o …` (o segundo `canvas` vale, como diz a armadilha da skill). Usei isso o tempo todo.
- **Os ornamentos do canto:** fiz três candidatos numa folha de rascunho (suporte em L com volutas, losango com dois traços que afinam, arco que segue o recorte). A voluta saiu tremida e confusa em 1x; o arco, estranho. Fiquei com o **losango e os dois traços com `taper=`**, o mais limpo.
- No botão (44 px de altura), os traços em pé dos cantos de cima e de baixo se encontravam no meio e faziam uma linha. Pus os parâmetros `ch` e `cv` (o comprimento de cada traço) e `orn` no `canto`; o botão usa `cv=0`.
- **A textura parecia camuflagem** no painel (muitas manchas, contraste alto) e **céu estrelado** no botão (grãos claros soltos). Diminuí as manchas (6 claras e 4 escuras por ladrilho, opacidade de 0.15 a 0.45, maiores) e o ruído passou a ter grãos claros fraquinhos (0.03 a 0.13) e grãos escuros. Agora lê como ardósia velha.
- **A cruz com contorno (`ink=`) saiu com os cantos de fora redondos** e os de dentro vivos. Não há opção de junção do contorno (`join=`) no guia. Refiz como três polígonos: a cruz de fora cheia com `cut=` da cruz do vão, e a cruz de dentro cheia. Cantos vivos em tudo.
- O `hover` funciona: a moldura vai para o branco puro, o fundo clareia e o brilho aparece (`glow=halo,5`, com `halo` transparente fora do `hover`; `glow=#ff000000` não pinta nada, confirmei).

**Teste antecipado da pixel art** (fiz antes de seguir, porque ela pode mudar o desenho das peças): com `art pixel size=2`, `3` e `4`, a moldura do botão virou uma faixa branca grossa e **a cruz virou um borrão** (o vão sumiu, o braço de cima quase sumiu). A causa: a tinta (`ink`) ganha o bloco com 1/4 dele, então **a tinta engorda e engole os vãos estreitos**. A skill só avisa do contrário (o detalhe fino de outra cor some). Como o pedido é fazer a pixel art "sem mexer nas peças", decidi já desenhar as peças **alinhadas à grade de 2 px**: o contorno de 2 px centrado num x ímpar (cobre um bloco inteiro), o filete de 1 px centrado em x,5, e os vãos com pelo menos um bloco limpo. Testei numa moldura simples: com o alinhamento, `size=2` dá uma linha de 1 bloco, um vão de 1 bloco e o filete de 1 bloco, limpos. Escolhi **`size=2`** para o pacote.

### Rodada 2: as amostras na grade de 2 px

- Mudei o tema: o filete de dentro passou a `d=4.5` (fica centrado em x,5), e cada peça põe a moldura num `x0,y0` ímpar com `l,a` pares. Os nomes do `hover` foram para a `palette` (`ardosia_viva`, `vidro_vivo`, `halo_aceso`); a `variant` só copia nomes (`ardosia=ardosia_viva`), sem `#hex` solto.
- O botão cresceu para 208 × 60: o brilho do `hover` (raio 5) estava cortado na borda do `canvas`.
- **A cruz ainda virava borrão na pixel art**, agora só no braço de baixo: o alargamento das pontas (`f=2`) deixava as bordas tortas, e um vão torto de 2 px sempre tem blocos com 1/4 de tinta. Tirei o alargamento (`f=0`): todas as bordas retas e em números pares. A cruz em `size=2` ficou perfeita (faixa, vão, cruz de dentro e o furo do meio).
- Na pixel art, o brilho do `hover` some (ele é de outra cor e semitransparente: perde todos os votos). O `hover` em pixel fica só com a moldura mais branca e o fundo mais claro. Aceitável.
- Folha `assets/folha_amostras.png`: as três peças combinam (mesma linha, mesmo branco, mesmo canto). A cruz se lê em 32 px. Passam pelos critérios. A cruz ficou simples demais para "vitoriano", mas limpa; deixei.

### Rodada 3: o resto do pacote (botões, painel de vidro, modal, ícones, divisórias, slots)

Escrevi o resto de uma vez, com o tema pronto, e olhei por grupo (folhas de rascunho ampliadas, fora do pacote, e depois a `assets/folha_vetor.png`).

- **Tema:** entraram a `moldura_leve` (só o filete de fora, para o vidro), o `floreio` e as `contas` (as duas divisórias viraram `def`, porque o modal usa o floreio) e o `pattern grade` (a hachura do slot bloqueado).
- **Ícones, primeira folha (4x, 48 px e 32 px):** a lanterna, o relógio e a cruz se leram de primeira. A **estaca** parecia uma caneta-tinteiro (o vão da ponta virou o corte de uma pena) e, depois, um lápis (topo reto e duas amarras = a virola do lápis). Tentei uma estaca talhada torta: ficou desajeitada. A solução foi **a estaca cruzada com o malho**, com uma folga vazia de 3 px em volta da estaca que fura o malho (`cut=folga`, com a `folga` dentro de outro `def`: funcionou, o `cut=` acha a forma pelo nome dentro da cópia). Lê como "kit de caçador"; sozinha, a estaca ainda lembra um lápis. Foram 4 versões (e uma quinta na rodada 4).
- A **pistola** de primeira parecia um revólver moderno. Alonguei o cano, pus a madeira até perto da boca, o cão em pescoço de ganso (um `stroke` grosso) e o cabo curvo com a soleira riscada. Lê como pederneira.
- As **presas** de primeira eram um lábio de cima e um de baixo soltos (parecia um bigode e um sorriso). Refiz como **lábios em anel** (positivo) em volta da boca aberta (negativo, `cut=`), com as duas presas dentro (positivo dentro do negativo). Lê bem em 32 px.
- **Modal:** saiu bom de primeira na composição (retrato oval com 36 contas em volta, placa do nome, falas, floreio, respostas numeradas, tudo o que é texto na camada `guide`). Dois acertos: as manchas no `noite` (mais escuro) ficavam fortes demais, então a camada de manchas do modal tem `opacity=0.45`; e as contas do oval batiam no losango do topo e na placa. Escondi essas contas com uma comparação no `opacity=` (`opacity={(abs(k*10-270)>25)*(abs(k*10-90)>40)}`): funciona, mas é um truque; um `if` ou um `skip` no `repeat` seria mais claro.
- **Slot bloqueado:** pus `palette ink=apagado` na própria peça, depois do `include`. A moldura e o cadeado saem no branco gasto e continuam sendo a tinta (importante para a pixel art). Funciona porque "vale o último" na `palette`.
- **Folha `assets/folha_vetor.png`:** o pacote se lê como um conjunto: o mesmo branco, os mesmos cantos mordidos, a mesma textura. O vidro (botão médio e painel de vidro) deixa ver as listras de trás. Corrigi só a arrumação da folha (os ícones de 32 px em cima dos de 2x).

### Rodada 4: a pixel art

- Gerei os 16 arquivos de `pixel/` com um laço de shell (cada um: um comentário, o `include` da peça e `art pixel size=2`). Ampliei o `exportar.sh` para a pasta `pixel/` e montei a `folha_pixel.weasel` (a mesma da `folha_vetor`, com os caminhos trocados por um `sed`).
- **Primeira folha em pixel:** as molduras sobreviveram inteiras (a grade de 2 px valeu a pena). Mas: **o vidro ficou opaco** (o botão médio e o painel de vidro escondem as listras; confirmei num teste mínimo, é defeito do Weasel); **as presas viraram um olho** (as presas grudaram nos lábios); **a estaca virou uma cenoura** e os aros do malho viraram farelo; as volutas do floreio viraram setas; as contas viraram um tracejado; no modal, as manchas ficaram fortes e com borda dura, e a vinheta virou uma faixa preta embaixo.
- Testei `dither=bayer` no modal: as manchas ficam com a borda pontilhada, mais perto do vetor. Passei os 16 arquivos para `art pixel size=2 dither=bayer` (as mesmas opções em todos). A faixa preta continua.
- **Mudei duas peças em vetor** (a mudança é boa para os dois): as **presas** com a boca mais aberta e as presas longe dos cantos e do lábio de baixo (vãos de 4 px ou mais); a **estaca** (quinta versão) com o malho liso e uma amarra só. Em pixel, as presas agora são uma boca com dois dentes (sem as pontas); a estaca melhorou pouco.
- Não consegui resolver, sem mexer no Weasel: a transparência do vidro na pixel art e a faixa preta da vinheta no modal.

## 3. O que deu trabalho e o que escrevi à mão

As três coisas que mais deram trabalho:

1. **Desenhar já pensando na pixel art.** O pedido proíbe mexer nas peças depois, e a regra da tinta (1/4 do bloco) engole os vãos. Tudo foi posto na grade de 2 px à mão: `x0,y0` ímpares e `l,a` pares em cada peça, o filete em `d=4.5`, a cruz sem o alargamento das pontas, o relógio com o centro em `x=25`, os vãos dos ícones com 2 px em números pares ou 3 a 4 px quando tortos. Isso custou uma rodada inteira e limitou o desenho (nada de bordas tortas finas).
2. **A textura de ruído e manchas.** Ver abaixo.
3. **Ícones que se leem em 32 px.** A estaca levou 5 versões e continua só aceitável. Uma estaca é, em silhueta, um lápis.

O que escrevi à mão e uma função do Weasel deveria fazer:

- **A textura (ruído e manchas).** No tema: `def gota` (3 linhas, uma mancha irregular de raio 1), `def manchas` (8 linhas: 6 manchas claras e 4 escuras por ladrilho de 128 px, cada `use` com 6 sorteios: x, y, as duas escalas, o giro e a opacidade, `rand(i+seed*997+100)` etc.), `def ruido` (8 linhas: 400 grãos claros e 200 escuros de 1 px, com `floor()` para o grão cair num pixel inteiro). Em cada peça: uma camada `miolo hidden` (porque o `blur=` sai do `clip=`), duas camadas com `repeat` duplo para cobrir a peça de ladrilhos (o painel usa 3 × 2, o modal 3 × 6) e a vinheta: de 10 a 16 linhas por peça, repetidas em 10 peças (uns 130 linhas de cópia). O modal se expande para umas 11 000 formas (18 ladrilhos × 610); mesmo assim sai em 0,6 s. O Weasel deveria ter um `pattern … noise` e um `pattern … stains` (com `seed=`, duas cores, escala) ou um `grain=` por camada, que respeitassem o `clip=`.
- **Os cantos mordidos.** `def recorte`: uma linha `shape` de 12 pontos com contas (`{l-r*0.707},{r*0.707}`…). Deveria ser uma opção do `rect` (`corner=notch r=8`, ou `chamfer`).
- **Os quatro cantos.** Cada moldura tem 4 linhas `use canto … flip=x/y/xy`. Um `use … corners=l,a` (ou um `mirror=` nos dois eixos) economizaria.
- **O losango vazado.** Precisa de uma forma `hidden` e `cut=`: 2 linhas. Funciona bem; não precisa de função.
- **As contas em volta do oval.** `repeat` com `cos`/`sin` e um `opacity=` com comparação para pular as contas tapadas. Deveria haver um `skip`/`if` no `repeat`, ou um jeito de espalhar cópias ao longo de uma forma (`along=oval count=36`).
- **O "desligado" do brilho.** O `hover` precisa ligar o `glow=` da camada, mas a `variant` só troca a `palette`. Truque: `glow=halo,5` com `halo=#00000000` fora do `hover`.
- **Exportar o pacote.** `exportar.sh` (24 linhas): o laço da skill, outro laço para `pixel/` (com o `grep` olhando a peça de `src/`, porque o `variant` não está no arquivo da pasta `pixel/`) e as folhas. Deveria ser um comando (`weasel --pack pasta/`).
- **Montar a folha.** `folha_vetor.weasel` tem 68 linhas, com cada coordenada calculada à mão; errei a arrumação uma vez (ícones uns em cima dos outros). Deveria haver uma folha automática de arquivos (`weasel --sheet assets/ --labels`).
- **A versão em pixel.** 16 arquivos de 3 linhas, gerados por um laço. Deveria ser uma opção da linha de comando (`--art "pixel size=2 dither=bayer"`).
- **Olhar num fundo escuro.** O truque do `-e 'include …; canvas … bg=…'`. Deveria ser um `--bg #hex`.
- **O contorno com cantos vivos.** Não há `join=`; a cruz virou três polígonos com `cut=`.
- **Tremido de linha:** não usei; o estilo pedido é limpo.

## 4. A pixel art

- **`size=2`** em todas as peças, com `dither=bayer`. Por quê: o filete de 1 px precisa caber num bloco sem engolir o vão de 3 px até o contorno; com `size=3` ou `4` toda moldura teria de ser redesenhada com vãos de 3 a 4 px (o que muda o vetor) e os ícones de 48 px viram 16 × 16 ou 12 × 12, pequenos demais para o positivo e negativo. Com `size=2`, os ícones ficam 24 × 24.
- **Sobreviveu:** as molduras duplas (contorno, vão e filete, um bloco cada), os cantos mordidos (em degraus), as contas dos recortes, os losangos (cheios), a cruz (perfeita), a lanterna, o relógio, o cadeado, os slots, os botões, o oval do retrato e a textura (as manchas viram blocos chapados, até bonitos no painel opaco).
- **Perdeu-se:** a **transparência do vidro** (o botão médio e o painel de vidro ficam opacos); o brilho do `hover`; o ruído de 1 px; o furo dos losangos pequenos; as pontas que afinam (`taper=`), que viram pontinhos soltos (no fim do floreio do modal); os traços dos cantos (viram marquinhas); a forma redonda das contas (marquinhas no oval, tracejado na divisória); as volutas (setas); as pontas das presas; o desenho da estaca. A vinheta do modal virou uma faixa preta dura embaixo, e as manchas ficaram mais fortes que no vetor.

## 5. A skill

**O que ajudou:**

- **O ciclo** ("O ciclo: escrever, renderizar, olhar", linhas 10 a 26): renderizar e ler o PNG a cada mudança, em `-s 1` e `-s 4`. Achei quase todos os problemas assim.
- **O fluxo do pacote** (linhas 67 a 84): `estilo.md`, tema, três amostras e uma folha antes do resto. A regra "se o problema é de todas, mude o tema" aconteceu duas vezes (a textura e a grade de 2 px), e o resto saiu muito mais rápido por causa disso.
- **Os critérios** (linhas 132 a 146): me fizeram tirar os `#hex` da `variant` (foram para a `palette`), deixar todo texto na `guide` e usar o mesmo `size=`.
- **A tabela "Para… Use"** (linhas 48 a 64): um índice ótimo. Usei `def`/`use`, `mirror=`, `repeat`, `rand`, `variant`, `guide`, `clip=`/`cut=`, `glow=`, `gradient`, `pattern`, `art pixel` e `include` a partir dela.
- **As armadilhas** do `-t` (154), do `taper=` (161), do que vale num `def` (162), do caminho do `include` (163) e do `rot=` (160: girei a estaca com `use … rot=45`, como ela sugere). A da cópia na `palette` (164) me ajudou a entender o `palette ink=apagado` do slot bloqueado.
- O exemplo da folha com `ref … opacity=1` (linhas 119 a 130) e o `--variant all` com o `grep` (linhas 99 a 110).

**O que faltou ou estava errado:**

1. **Pixel art, linha 155 ("Na pixel art, o detalhe mais fino que o bloco some").** Diz só metade. Falta: a tinta **engorda** (ganha o bloco com 1/4) e **engole os vãos** menores que um bloco; vãos tortos somem mesmo maiores; e, para a pixel art sair limpa, **é preciso desenhar na grade** (a grade começa em `0,0`: um contorno de 2 px centrado num número ímpar cobre um bloco de `size=2`; um de 1 px, em x,5). Isso tem de vir **no passo 1 ou 2 do fluxo** ("se vai ter pixel art, escolha o `size=` antes e desenhe na grade"), porque o pedido "sem mexer nas peças" não deixa corrigir depois. Descobri isso por um teste que fiz por conta própria.
2. **A pixel art deixa opaco o que é semitransparente.** Nem a skill nem o guia avisam. Para um pacote com painéis de vidro, é decisivo.
3. **Exportar o pacote (linhas 99 a 110).** O laço só cobre `src/`. Se a gente copia o laço para `pixel/`, o `grep -q '^variant '` olha o arquivo de 3 linhas (o `variant` está na peça incluída), não acha nada, e o `hover` some sem aviso. A skill deveria dar o laço da pixel art também.
4. **Olhar a imagem (linha 23).** A ferramenta Read mostra o transparente como branco. Num pacote de peças brancas, a moldura some. Falta dizer como olhar num fundo escuro (o truque do segundo `canvas` com `-e`, ou sempre pela folha).
5. **A folha (linhas 119 a 130).** Faltou dizer: a `ref` é pintada **embaixo** das camadas, então, para mostrar o vidro sobre listras, as `ref` precisam de `front`; o caminho é a partir do `.weasel` (no Git Bash, um caminho `/c/Users/…` não é achado; `C:/Users/…` é); e `ref … scale=4` amplia borrando (para ver o detalhe, melhor exportar com `-s 4`).
6. **O tema (linha 81) e as texturas.** "Só `palette`, `gradient`, `pattern`, `let` e `def`" está certo, mas uma textura precisa de camadas (`clip=`, `blur=`, `opacity=`), e a camada não entra num `def`. Cada peça repete umas 12 linhas de camadas. A skill poderia mostrar a receita do "painel com textura" (o fundo, o `miolo hidden`, as camadas recortadas).
7. **"Toda grossura vem da `palette`" (linha 136)** bate de frente com o `def`: `use moldura … w=linha` é erro. É preciso um `let` por trás. Vale uma armadilha.
8. **Os ícones (linha 141).** O critério de 32 px é ótimo; faltou o comando (`-s 0.6667` para um ícone de 48).
9. **O código de saída (linha 26).** A skill diz "1 com erros". O `--variant all` num arquivo sem `variant` sai com 2 (`o desenho não tem variantes`). Detalhe.
10. Faltou uma armadilha sobre o `blur=` com `clip=` e sobre o contorno sempre com os cantos redondos.

**Confuso:** nada grave. A tabela de "Para… Use" mistura o `rand()` (uma função) com comandos; e "Olhe a peça no tamanho do jogo (`-s 1`) e ampliada (`-s 4`)" não diz que, para o vidro e para o branco, o fundo da imagem importa tanto quanto o tamanho.

## 6. Defeitos do Weasel

Todos os comandos rodam da raiz do repositório.

1. **O `blur=` da camada sai do `clip=`.** O Weasel recorta e depois desfoca; a mancha borrada vaza para fora da forma que recorta.
   `node cli/weasel.js -e 'canvas 160 100 bg=#ffffff;layer a;rect caixa 40,30 80,40 c=#888888;layer b clip=caixa blur=6;ellipse e 40,50 20 c=#000000' -s 3 -o clipblur.png`
   A elipse preta borrada passa da borda esquerda da caixa cinza. O capítulo 4 ensina o `clip=` justamente para "manchas", então o esperado seria desfocar e depois recortar.
2. **O `use` não aceita um nome da `palette` que guarda número num parâmetro numérico.**
   `node cli/weasel.js -e 'canvas 100 50 bg=none;palette linha=2;def r w=0;rect a 5,5 40,40 ink=w c=none;end;use r 0,0 w=linha' --check`
   Dá `erro: "linha" na palette é número, não cor`. O parâmetro `w=0` é número; o `use` trata `linha` como cor. (A referência diz que o `use` troca "uma cor ou um número da `palette`", mas não por um parâmetro.)
3. **O `art pixel` deixa opaco o que é semitransparente.**
   `node cli/weasel.js -e 'canvas 40 20 bg=none;rect a 0,0 20,20 c=#ff000080;art pixel size=2' -t -o a.png`
   O pixel (5,5) sai com alfa 255; sem o `art pixel`, sai com 128. Os painéis de vidro perdem a transparência.
4. **O `art pixel` endurece os degradês escuros.** No modal, a vinheta (um `gradient` radial `box` de transparente a `#00000080`) vira uma faixa preta dura embaixo, mesmo com `dither=bayer`.
   `node cli/weasel.js docs/planos/pacote-de-assets/vitoriano/pixel/modais/dialogo_lateral.weasel -t -o modal_px.png` (comparar com o PNG de `src/`).
5. **Falta a junção do contorno.** O contorno (`ink=`) de um `shape` tem sempre os cantos de fora redondos, mesmo com os pontos `!`. Não é bem um defeito, mas não há `join=miter`.
   `node cli/weasel.js -e 'canvas 60 60 bg=#ffffff;shape q c=none ink=6 : 10,10! 50,10! 50,50! 10,50!' -s 4 -o join.png`
6. **(pequeno)** Na pixel art, a ponta de um `stroke` com `taper=` vira pontinhos soltos, longe do traço (no fim do floreio do modal, em `assets/pixel/modais/dialogo_lateral.png`, perto de x = 350). É a regra do voto, mas o resultado parece sujeira.
7. **(pequeno)** `--variant all` num arquivo sem `variant` sai com código 2, não 1:
   `node cli/weasel.js docs/planos/pacote-de-assets/vitoriano/src/icones/cruz.weasel --variant all -t -o x.png; echo $?`

Não houve travamento nem lentidão: o pacote inteiro (38 PNGs e 3 folhas) exporta em uns 10 s.
