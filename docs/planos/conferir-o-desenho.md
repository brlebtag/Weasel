# Conferir o desenho: o que ajuda o Claude

**Situação:** proposta de 28/11/2026. Veio da pergunta "existe algo mais que poderia ser adicionado para ajudá-lo?", feita depois do [pacote de assets](pacote-de-assets.md). **A etapa 0 (os GIFs do guia) saiu na 1.86.2**, no mesmo dia: veja [como ficou](#como-ficou-a-etapa-0-1862-28112026). Depois do "pode fazer" da etapa 1, você precisou sair e pediu para concluir todas as etapas, com um commit e um envio para cada versão. As perguntas ainda abertas ficaram com as recomendações, e cada "Como ficou" diz o que foi escolhido. **A etapa 1 (`--at`) saiu na 1.87.0**, **a etapa 2 (`--grid`) na 1.88.0** e **a etapa 3 (`--diff`) na 1.89.0** , **a etapa 4 (os avisos do que não aparece) na 1.90.0** e **a etapa 5 (`--godot-check`) na 1.91.0**: veja como ficaram a [etapa 1](#como-ficou-a-etapa-1-1870-28112026), a [etapa 2](#como-ficou-a-etapa-2-1880-28112026), a [etapa 3](#como-ficou-a-etapa-3-1890-28112026), a [etapa 4](#como-ficou-a-etapa-4-1900-28112026) e a [etapa 5](#como-ficou-a-etapa-5-1910-28112026). **O plano está completo.**

## O problema

O Claude desenha num laço: escreve o código, gera a imagem pela linha de comando, olha a imagem e corrige. Esse laço funciona bem, mas em alguns pontos ele ainda adivinha:

- **Qual linha pintou aquilo?** Ele vê um ponto errado na imagem, mas não sabe qual forma é. Procura pela posição, linha por linha.
- **Onde exatamente?** Ele calcula as posições no olho. Num botão de 48 px ampliado 4 vezes, errar 2 px é fácil, e o `slice=` precisa da posição certa.
- **O que mudou?** Depois de mexer num detalhe, ele olha as duas imagens e tenta achar a diferença. O `npm test` já faz uma imagem com a diferença em vermelho, mas só para os testes.
- **No Godot, à mão.** Na etapa 5 do pacote de assets, ele escreveu um projeto e um script do Godot só para tirar as fotos dos botões.
- **O que não aparece.** Uma forma fora do `canvas` ou escondida atrás de outra não dá aviso. Numa imagem pequena, ele não percebe que ela sumiu.

As três primeiras também ajudam quem usa a linha de comando sem o editor.

## O que já existe (e fica como está)

Na linha de comando: o `--check` (os erros com arquivo, linha e coluna), o `--info` (camadas, ossos, animações e o pé que afunda), o `--contact` (a folha de quadros e a folha da interface), o `--compare` (as três vistas lado a lado), o `--vary` (a folha de opções), o `--bg`, o `--joints` e o `--trajectory`.

No editor: o clique acha a forma e mostra a linha dela (clicar de novo pega a de baixo), e as réguas contam os pixels do desenho.

As propostas abaixo levam o que o editor já faz para a linha de comando, e acrescentam o que ainda não existe em nenhum dos dois.

## As propostas

### 1. Qual linha pinta este ponto: `--at`

```
weasel botao.weasel --at 31,12
```

Sairia assim:

```
botao.weasel, no ponto 31,12 (pose parada), de cima para baixo:
  linha 14: ellipse brilho (camada luz)
  linha 9:  rect corpo (camada base)
  tema.weasel:6, pelo use da linha 11: rect moldura
```

- As formas que passam pelo ponto, **da de cima para a de baixo**, cada uma com o arquivo e a linha. A forma de um componente diz também a linha do `use`. A de um arquivo incluído diz o arquivo dela.
- **As coordenadas são as do arquivo**, as mesmas das réguas do editor e do `canvas`. Uma imagem feita com `-s 4` tem as coordenadas multiplicadas por 4.
- `--at` pode repetir. O `-a`, o `--frame`, o `--variant`, o `--expr` e o `--art` valem: a pergunta é feita naquele quadro.
- **Como:** a conta do clique do editor (`eachShown` e `hitsAt`, em `js/app.js:5143`) vai para `js/scene.js`, e o editor e a linha de comando usam a mesma. A linha de comando já tem o `Path2D` (`cli/runtime.js`). O modelo guarda também o arquivo e a linha de verdade das linhas incluídas. Hoje ele guarda só a linha do `include` (`js/lang.js:3745`), que continua valendo para o editor.
- **O limite:** é o que o clique pega, a forma e o contorno dela. O brilho de um `glow`, o borrão de um `blur`, as partículas e as texturas do `art` não contam.

### 2. A régua na imagem: `--grid`

```
weasel botao.weasel --grid -s 4 -o olhar.png
```

- Uma linha fina a cada 10 unidades do arquivo, uma mais forte a cada 50, e os números na borda de cima e na da esquerda, **fora do desenho**, como as réguas do editor. `--grid=16` escolhe o passo.
- Com `art pixel size=N`, o passo padrão é o bloco (N), para contar os blocos.
- A cor da linha contrasta com o fundo (clara num fundo escuro, escura num claro).
- Vale no PNG e no JPG. Com `--contact` da interface, cada célula ganha a régua dela.
- **Para que serve:** o Claude lê "o brilho termina em y=34" na imagem, em vez de calcular. Junto com o `--at`, ele vai da imagem para a linha certa.

### 3. O que mudou: `--diff`

```
weasel botao.weasel --diff antes.weasel -o diferenca.png
weasel botao.weasel --diff antes.png -o diferenca.png
```

Sairia assim:

```
diferenca.png: 212 pontos mudaram (1,4%), todos na caixa 18,6 a 40,20; maior diferença de cor: 96
```

- A imagem mostra em vermelho os pontos que mudaram e o resto clarinho, como o `.diff.png` dos testes. O terminal diz quantos pontos mudaram e **a caixa onde estão**, para o Claude saber onde olhar.
- O outro lado pode ser um `.weasel` (gerado com as mesmas opções: `-s`, `-a`, `--frame`, `--variant`, `--art`) ou uma imagem que já existe.
- Sem diferença, o terminal diz "nada mudou", e a imagem não é gravada.
- **Como:** a conta do `test/regress.js:113` vai para uma função que os testes e a linha de comando usam. Os testes continuam com a mesma tolerância. O `--diff` conta qualquer diferença.
- **Para que serve:** confirmar que mexer num detalhe só mudou aquele detalhe. É a regra "para o que existe, nada muda", aplicada ao desenho.

### 4. Conferir no Godot sozinho

```
weasel build vitoriano --godot-check
```

- Depois do build, o Weasel monta um projeto do Godot numa pasta temporária. Ele carrega o `_tema.tres`, põe cada peça com `ui=` em cada estado (o botão parado, com o mouse por cima, apertado, desligado e com foco; a barra em 60%; o painel grande e pequeno), abre o Godot, tira a foto e fecha.
- Sai `assets/_godot.png` (a foto) e, no terminal, o estilo que cada controle achou no tema e os erros do Godot (um `.tres` que não abre, uma imagem que falta).
- **Onde está o Godot:** `--godot <caminho>` ou a variável `WEASEL_GODOT`, como o `--ffmpeg`. Sem o Godot, o build sai igual e diz como apontar o caminho.
- **O limite:** a foto precisa de uma janela (o Godot `--headless` não desenha). A janela aparece por um ou dois segundos. Fica fora do `npm test`, porque nem toda máquina tem o Godot.
- **Depois, se der certo:** o mesmo para um personagem (`.tscn`). O Godot toca cada animação, e a foto dos quadros é comparada com a sprite sheet do Weasel.
- **De onde vem:** o projeto que foi escrito à mão na etapa 5 do pacote de assets. Eram 46 linhas de script para aquele pacote; o Weasel as escreveria a partir do tema.

### 5. Avisos do que não aparece

- **Uma forma fora do `canvas`:** na pose parada e em todos os quadros das animações. Ninguém vê essa forma, e quase sempre é um número errado.
- **Uma forma escondida inteira** atrás de outras, opacas, na pose parada.
- **Um detalhe menor que o bloco** na pixel art: com `art pixel size=N`, uma forma menor que N pode sumir ou virar um pontinho solto.
- **O texto sem contraste:** o `fontc=` de um botão ou de uma barra (`ui=`) quase da mesma cor do meio do desenho, em algum estado. A conta é a do contraste das páginas da web (WCAG).
- **Como:** essas contas desenham o arquivo (ou cada quadro), e isso é lento demais para o editor fazer a cada tecla. Elas ficariam no `--check` e no `--info`, como avisos normais (arquivo, linha, coluna e o que fazer).
- **Primeiro um protótipo, com medidas:** a forma escondida é a parte incerta. Uma forma meio transparente por cima não esconde, e uma forma com `glow` aparece fora dela. O protótipo mede quantos avisos sairiam nos exemplos e nos casos de teste, quantos seriam falsos e quanto tempo leva.

### 6. Os GIFs do guia (investigado em 28/11/2026, feito na 1.86.2)

Na etapa 5 do pacote de assets, o `npm run docs` regravou 86 GIFs do guia com bytes diferentes, e a troca foi descartada. A dúvida era se o GIF saía sempre igual, como manda o `CLAUDE.md`.

- **Sai sempre igual.** Os 12 GIFs do capítulo 7, gerados duas vezes seguidas, saíram iguais byte a byte.
- **A diferença vem da 1.48.8 (16/11/2026),** que passou a gravar no GIF só a parte que muda de um quadro para o outro. Os GIFs do guia gravados antes disso ficaram no jeito antigo. No capítulo 7, 10 dos 12 eram assim; os outros 2 já saíam iguais.
- **Os quadros são os mesmos:** nesses 10 GIFs, os quadros, ponto por ponto, e as pausas são iguais (conferido com um leitor de GIF feito para o teste). Só o arquivo é menor: os 10 juntos passam de 737 KB para 399 KB (46% a menos).
- **A proposta:** gerar de novo, de uma vez, todos os GIFs do guia (hoje, 105 GIFs com 12 MB), conferir que os quadros são os mesmos e fazer um commit só com eles. Depois disso, o `npm run docs` para de mudar arquivos que ninguém mexeu, e o guia fica mais leve no GitHub Pages.

## No Weasel e no jogo

- **Weasel:** as propostas 1 a 3 são opções novas da linha de comando, e cada uma só age com a palavra nova. A 1 muda o editor por dentro (a conta do clique muda de lugar), mas o clique continua igual. A 4 é uma opção nova do build. A 5 traz avisos novos no `--check` e no `--info`, e nenhuma imagem muda. A 6 só regrava as imagens do guia.
- **Jogo:** nada muda nos arquivos exportados. A 4 confere, no Godot de verdade, o que o Weasel já exporta. A 5 avisa do texto sem contraste antes de o botão chegar ao jogo.
- **A skill `weasel`:** cada etapa ensina a ferramenta nova na skill, na parte de conferir o desenho. É para isso que as ferramentas existem.
- **O guia:** o capítulo 22 (a linha de comando), a referência, a ajuda da linha de comando e o README, como sempre. O `--godot-check` entra no capítulo 16, junto da interface.

## Ordem sugerida

| Etapa | O quê | Versão |
|---|---|---|
| 0 | Os GIFs do guia gerados de novo (item 6): **feita** | 1.86.2 |
| 1 | `--at` (item 1): **feita** | 1.87.0 |
| 2 | `--grid` (item 2): **feita** | 1.88.0 |
| 3 | `--diff` (item 3): **feita** | 1.89.0 |
| 4 | O protótipo dos avisos, fora do repositório, e depois os avisos (item 5): **feita** | 1.90.0 |
| 5 | `--godot-check` (item 4): **feita** | 1.91.0 |

Por que essa ordem:
- **0 primeiro:** é pequena e tira o ruído do `npm run docs`. Cada etapa seguinte gera as imagens do guia de novo, e o commit dela teria 86 GIFs mudados sem motivo.
- **1 a 3:** são pequenas, não mudam nada do que existe e ajudam em todo desenho.
- **4 antes de 5:** os avisos valem para todo desenho. O Godot só para as peças do Godot, e é a maior das etapas.

## Recomendações

- Fazer as etapas 0 a 3 primeiro, uma de cada vez. Juntas, elas fecham o laço de conferir: onde (`--grid`), quem (`--at`) e o que mudou (`--diff`).
- No `--at` e no `--grid`, usar as coordenadas do arquivo, as mesmas das réguas do editor.
- Deixar o git fora do `--diff` por enquanto. Para comparar com o último commit, basta gerar a imagem antes de mexer.

## O que ficou de fora

- **O `--info` em JSON:** o Claude lê bem o texto do `--info`, e nenhum script precisa dele agora.
- **Ver a animação:** o `--contact` já mostra os quadros numerados, e o Claude lê a folha melhor que um GIF.

## Como ficou a etapa 0 (1.86.2, 28/11/2026)

O `npm run docs` gerou de novo as 405 imagens do guia. Mudaram 86 GIFs e 1 PNG; o resto saiu igual, byte a byte. Nenhum texto do guia mudou.

- **Os 86 GIFs ficaram 39% menores:** de 8,4 MB para 5,1 MB. Todos os 105 GIFs do guia passaram de 12,0 MB para 8,7 MB.
- **84 deles têm os mesmos quadros**, ponto por ponto, e as mesmas pausas. Foi conferido com o leitor de GIF feito para o teste.
- **Em 2, as 256 cores do GIF mudaram um pouco.** Um GIF guarda no máximo 256 cores, e o jeito novo escolhe as cores só da parte que muda. Por isso, ele escolhe um pouco diferente. Para saber qual ficou melhor, os dois foram medidos contra os quadros em PNG, que guardam todas as cores:
  - `07_camadas.gif` (as estrelas com efeitos, capítulo 11): o novo fica **mais perto** do desenho, com uma diferença média de 0,173 contra 0,225 do antigo, e de 38 contra 54 no pior ponto;
  - `10_aparece.gif` (capítulo 18): 1 ponto mudou, em 4 (de 255), e os dois ficam igualmente perto do desenho.
- **O PNG `10_ator_jeitos.png`** (capítulo 18) tinha sido gerado em 01/11/2026. Hoje, 53 pontos saem diferentes, em no máximo 5 (de 255), na última figura. Não se vê a diferença, e a imagem agora mostra o que o Weasel desenha hoje.
- **Sai sempre igual:** o capítulo 7 e o capítulo 18 (34 imagens) foram gerados duas vezes e saíram iguais, byte a byte. Depois desta versão, o `npm run docs` só muda as imagens que mudaram de verdade.

## Como ficou a etapa 1 (1.87.0, 28/11/2026)

O item 1, com as perguntas 1 e 2 respondidas pela recomendação: as coordenadas do arquivo, e a caixa junto.

- **`--at x,y`** lista as formas que pintam o ponto, da de cima para a de baixo: a linha, o comando e o nome, e a camada (quando o desenho tem mais de uma). Uma forma de um componente diz também a linha do `use`; uma de um arquivo incluído diz o arquivo (`linha 3 de tema.weasel`); uma cópia do `repeat` diz a variável (`no repeat, i=1`). `(na borda)` marca o ponto que só pega a borda, e `(o contorno do inkon=)`, o contorno pintado em outra camada.
- **`--at x1,y1..x2,y2`** lista as formas com um pedaço do contorno na caixa, como a caixa de seleção do editor.
- `--at` pode repetir. `-a`, `--frame`, `--variant` e `--expr` escolhem a pose; `--guides` põe as camadas guia na conta. Um ponto fora do `canvas` avisa que ali nada aparece. Sozinho, o `--at` não salva nada; com `-o` ou `-f`, salva também.
- Erros: num filme, com `--variant all` e `--expr all`, um `--frame` que não existe e um ponto mal escrito, cada um dizendo o que fazer.
- **A conta mudou de lugar, não de jeito:** `eachShown`, `shapesAt`, `shapesIn` e `segInRect` foram do `js/app.js` para o `js/scene.js`, e o editor chama os mesmos. A folga da borda é a do editor (10 pixels da tela) no clique, e meia unidade do arquivo de cada lado no `--at`. Conferido no navegador: o clique pega a forma certa, o segundo clique no mesmo ponto pega a de baixo, e a caixa de seleção escolhe as formas que toca.
- **O modelo guarda de onde veio cada linha** (`srcLines` e `srcMain`, em `js/lang.js`): o arquivo, a linha nele e as variáveis do `repeat`. Nada mais mudou no modelo.
- **O que mudou em relação ao planejado:** o exemplo do plano dizia `tema.weasel:6`; ficou `linha 6 de tema.weasel`, mais fácil de ler.
- **Testes e guia:** o caso `_ponto` (`test/casos/ponto/`, com um `include`, `def`, `repeat`, `inkon=`, uma camada guia, uma variante e uma animação com osso, e as mensagens de erro). O guia: a seção "Qual linha pinta este ponto" no capítulo 22, a linha da tabela "Opções que só valem juntas" e o resumo; a ajuda da linha de comando, o README e a skill `weasel` (o `--at` no ciclo de conferir).

## Como ficou a etapa 2 (1.88.0, 28/11/2026)

O item 2, com a pergunta 3 respondida pela recomendação: o passo 10, ou o bloco da pixel art.

- **`--grid`** (`gridCanvas`, em `js/export.js`) põe a régua por cima do PNG ou do JPG: uma linha fina a cada passo e uma mais forte a cada 5, e os números do arquivo numa faixa em cima e noutra à esquerda, fora do desenho. `--grid=4` escolhe o passo. Vale com `-s`, `--trim` (a régua começa no recorte, com os números do arquivo), `-a`/`--frame`, `--frames`, `--variant`, `--expr` e `--art`.
- **A cor das linhas** segue o brilho médio da imagem: claras num desenho escuro, escuras num claro. O transparente conta como branco, que é como os visualizadores mostram.
- **O passo cresce** (2, 5, 10 vezes…) quando as linhas ficariam a menos de 4 pixels uma da outra, com um aviso que diz o passo usado. Os números aparecem a cada 1, 2, 5, 10… linhas, para caberem lado a lado, e um número que encostaria no vizinho (perto da borda) fica de fora.
- **Erros:** noutro formato, com `--contact`, `--compare`, `--trajectory` e `--vary`, e num filme, cada um dizendo o que fazer.
- **O que mudou em relação ao planejado:** a régua não entrou na folha do `--contact` da interface. A folha já tem as linhas do `slice=`, e cada célula tem um tamanho diferente; uma régua em cada uma deixaria a folha confusa. Para medir uma peça da interface, `--grid` no PNG dela.
- **Testes e guia:** o caso `_regua` (o passo padrão, o `--trim` com um quadro da animação, a pixel art, o passo que cresce e as mensagens de erro, com as imagens). O guia: a seção "A régua na imagem" no capítulo 22, com a imagem de um botão, a tabela "Opções que só valem juntas" e o resumo; a ajuda da linha de comando, o README e a skill `weasel`.

## Como ficou a etapa 3 (1.89.0, 28/11/2026)

O item 3, com as perguntas 4 e 5 respondidas pela recomendação: sem o git, e uma versão para cada etapa.

- **`--diff outro`** compara o desenho, com as opções do comando, com outra versão: outro `.weasel` (desenhado com as mesmas opções: `-s`, `-a`/`--frame`, `--variant`, `--expr`, `--art`, `--set`, `--bg`, `-t` e `--trim`; o `include` dele a partir da pasta dele) ou uma imagem que já existe (`.png`, `.jpg`, `.webp`).
- **A resposta** diz quantos pontos mudaram, quanto isso é da imagem, a caixa onde estão todos (nas coordenadas do arquivo, as do `--at` e do `--grid`) e a maior diferença de cor. Sem diferença, `nada mudou`. Com tamanhos diferentes, `o tamanho mudou`, com os dois tamanhos.
- **Com `-o`**, a imagem da diferença: o que mudou em vermelho, o resto clarinho. Com `--grid`, com a régua. Sem diferença, nada é gravado.
- **A conta é uma só:** `diffImages` (em `js/export.js`) é a do `npm test` de antes, e os testes passaram a usá-la. O `--diff` conta qualquer diferença; os testes continuam com a tolerância deles.
- **Erros:** um arquivo que não existe, uma extensão que não serve, outro formato no `-o`, junto com as folhas (`--frames`, `--contact`, `--compare`, `--trajectory`, `--vary`), `--variant all`, `--expr all`, um filme, e a animação, a variante ou a expressão que faltam no outro arquivo.
- **Testes e guia:** o caso `_diferenca` (o traço mais grosso e as bolas descidas numa cópia, a própria cópia, a imagem do mesmo tamanho e de outro, a imagem da diferença com a régua e os erros). O guia: a seção "O que mudou" no capítulo 22, a tabela "Opções que só valem juntas" e o resumo; a ajuda da linha de comando, o README e a skill `weasel` (copiar antes, mexer, conferir).

## Como ficou a etapa 4 (1.90.0, 28/11/2026)

O item 5, com as perguntas 6 e 7 respondidas pela recomendação: os avisos no `--check` e no `--info`, e o contraste mínimo de 3 para 1.

### O protótipo

Fora do repositório (na pasta de rascunho da sessão), o protótipo rodou as três contas nos 535 desenhos que não são filmes: os exemplos, os casos de teste e os exemplos do guia.

- **A primeira versão** deu 81 formas fora do `canvas` e 85 escondidas, quase todas falsas: as partículas (`emitter`, sem forma fixa), as janelas que ligam e desligam com `opacity=0`, as cópias de um `repeat` ou de um componente que caem umas atrás das outras (estrelas, pétalas, tufos de pelo), o cenário do filme (mais largo que o quadro, com camadas `depth=`), a porta que a animação abre e as peças que se escondem ao girar (`zsort`, as três vistas, o sapato de trás no andar).
- **As regras que ficaram:** as cópias de uma linha contam juntas (o aviso sai quando todas estão assim); as partículas, `opacity=0`, as camadas guia e o cenário com `depth=` ficam de fora; uma forma escondida na pose parada é olhada em cada quadro das animações, até aparecer; e, na conta das escondidas, as camadas com efeitos, rastro, `zsort` ou `view=` ficam de fora. Só cobre uma forma de cor opaca, sem `opacity`, sem `cut=` e numa camada sem `clip=`, `cut=` nem mistura.
- **A segunda versão** deu **2 avisos nos 535 desenhos, os dois certos**: a lua fora da folha do capítulo 1 e o sol atrás do céu do capítulo 25, os dois exemplos de propósito ("O que passa da borda da folha é cortado" e "A forma não aparece"). Nenhum falso.
- **O tempo:** 2,9 s nos 535 desenhos (5 ms em média; o mais lento, a cidade do capítulo 6, 150 ms). Rápido para o `--check`, mas não para o editor a cada tecla.

### Como ficou

- **`W.scene.unseen`** (em `js/scene.js`) faz as três contas: fora do `canvas` (a caixa da forma, na pose parada e em todos os quadros), escondida (um mapa de quem cobre cada ponto, com cada forma opaca pintada com a cor do número dela, e a máscara de cada forma; os pontos da beirada, misturados pelo serrilhado, contam como à mostra) e menor que o bloco (com `art pixel size=N`, a forma menor que N nos dois lados).
- **`W.godot.uiContrast`** (em `js/godot.js`) compara, em cada estado com cor de texto (o `focus` fica de fora), o `fontc=` com a média dos pontos opacos dentro das margens do conteúdo (as do `pad=`, ou as do `slice=`), pela conta de contraste da WCAG.
- **A linha de comando** (`lookWarnings`) junta os avisos aos do código no `--check` e no `--info`, só quando o código não tem erros, no mesmo formato: arquivo, linha e coluna do nome da forma; numa forma de um `include`, a linha do `include` e o `arquivo:linha` na mensagem, como nos outros avisos. Cada aviso diz o que fazer.
- **Conserto na 1.92.0:** a conta de fora do `canvas` pulava todo desenho com uma linha `layer`. O cenário de filme era reconhecido por uma camada com `depth=`, mas toda camada tem `depth=1` sem escrever; agora vale só um `depth=` diferente de 1. Medido de novo nos 535 desenhos: os mesmos 2 avisos, nenhum novo.
- **O que mudou em relação ao planejado:** o aviso de forma escondida nomeia a forma que cobre e a linha dela; com `--art "pixel size=N"`, o `--check` confere a versão em pixel art sem mexer no arquivo.
- **Testes e guia:** o caso `_naoaparece` (os quatro avisos, o `--info`, o `include` e as cópias de um componente, e o que não avisa: a fileira que só em parte sai, a porta que a animação abre, `opacity=0`, a forma de cima meio transparente ou com `cut=`, o `zsort`, o `depth=` e o código com erro). O guia: o `--check` no capítulo 22, "A forma não aparece" no capítulo 25, a pixel art no capítulo 13 e o texto da interface no capítulo 16; a ajuda da linha de comando, o README e a skill `weasel`.

## Como ficou a etapa 5 (1.91.0, 28/11/2026)

O item 4, com a pergunta 8 respondida pela recomendação: `--godot-check`.

- **`weasel build pasta --godot-check`** (`cli/godot-check.js`): depois do build, o Weasel copia `assets/` para um projeto do Godot numa pasta temporária, escreve o `project.godot`, a cena e o script, importa (`--headless --import`) e abre o Godot com janela. O script carrega o `_tema.tres` e põe cada peça com `ui=` numa linha: o botão parado, com o mouse por cima, apertado, desligado, com foco e num tamanho maior; o painel em dois tamanhos; a barra em 30%, 60% e 100%; a divisória. Depois tira a foto, diz o estilo que cada controle achou no tema e fecha. A pasta temporária é apagada.
- **O mouse por cima e o foco:** só um controle de cada vez fica com o mouse ou com o foco. No lugar do mouse, o estilo do `hover` entra no lugar do `normal` daquele botão; no lugar do foco, o estilo do `focus` é desenhado por cima, como o Godot faz. O que o Godot acha no tema é conferido em todos os estados, com o `get_theme_stylebox` de cada controle.
- **O relatório:** a linha `✓ Godot 4.7.2 → assets/_godot.png` e, por peça, se cada estado achou o estilo que o Weasel gravou (com o `uiFrom`: o estado que falta usa outro). Um estado errado e um erro do Godot viram avisos, e o código de saída é 1.
- **Onde está o Godot:** `--godot <caminho>` (o executável ou a pasta dele) ou a variável `WEASEL_GODOT`. Numa pasta, e com um `.exe` que tem o `_console.exe` do lado, o Weasel usa o `_console.exe`, porque no Windows só ele escreve no terminal. Sem o Godot, o build nem começa, com uma mensagem que diz o que fazer. O `--godot-check` não vale com `--watch`, e um programa que não é o Godot 4 dá `✗`.
- **Conferido no Godot 4.7.2,** com o pacote de teste da interface: as 7 peças, com os estados todos certos, em 5 s (o build e o Godot juntos).

![No Godot 4.7.2, pelo --godot-check: as divisórias, a barra em 30, 60 e 100%, o botão Perigo (escala 2) e o Talisma em cada estado, e os painéis em dois tamanhos](conferir-o-desenho/godot.png)

- **O que mudou em relação ao planejado:** o personagem (`.tscn`) ficou para depois, como o plano previa ("Depois, se der certo"). A interface deu certo; o personagem pede outra conta (tocar cada animação e comparar os quadros com a sprite sheet) e vale um plano dele.
- **Testes e guia:** o caso `_godot_conferir` confere, sem o Godot, o projeto que o `--godot-check` monta, a comparação do que o Godot diria com o que o tema devia dar, como ele acha o executável numa pasta e as mensagens do build. A conferência com o Godot fica fora do `npm test`. O guia: a seção "Conferir no Godot de verdade" no capítulo 16 e as opções do build no capítulo 22; a ajuda da linha de comando, o README e a skill `weasel`.

## Para decidir

1. **Decidido em 28/11/2026, como recomendado:** as coordenadas do `--at` e do `--grid` são as do arquivo.
2. **Decidido em 28/11/2026, como recomendado:** o `--at` com uma caixa entrou junto, na 1.87.0.
3. **Decidido em 28/11/2026, como recomendado:** o passo padrão do `--grid` é 10; na pixel art, o bloco.
4. **Decidido em 28/11/2026, como recomendado:** o `--diff` com o git ficou de fora; compara com uma cópia do arquivo ou com uma imagem.
5. **Decidido em 28/11/2026, como recomendado:** uma versão para cada etapa (1.87.0, 1.88.0 e 1.89.0).
6. **Decidido em 28/11/2026, como recomendado:** os avisos do item 5 aparecem no `--check` e no `--info`; o editor fica para depois.
7. **Decidido em 28/11/2026, como recomendado:** o contraste mínimo do texto é 3 para 1.
8. **Decidido em 28/11/2026, como recomendado:** a conferência no Godot se chama `--godot-check`.
9. **Decidido em 28/11/2026, como recomendado:** os GIFs do guia gerados de novo, na etapa 0 (1.86.2).
