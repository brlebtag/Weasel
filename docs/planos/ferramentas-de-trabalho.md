# Ferramentas de trabalho: mudar e conferir o Weasel com menos improviso

**Situação:** proposta de 29/11/2026. Veio da pergunta "durante as implementações, encontrou mais coisas para implementar para tornar o weasel mais próximo de um harness para você?", feita depois dos planos [Conferir o desenho](conferir-o-desenho.md) e [Três vistas com arte traçada](proposta-melhorias-weasel-vistas.md). **A etapa 1 (`npm run versao`) saiu na 1.92.1**, no mesmo dia: veja [como ficou](#como-ficou-a-etapa-1-1921-29112026). Depois, você pediu para fazer todas as etapas, com um commit e um envio para cada versão; as perguntas abertas ficaram com as recomendações, e cada "Como ficou" diz o que foi escolhido. **A etapa 2 (`npm run corpus`) saiu na 1.92.2**, **a etapa 3 (o aviso esperado no guia) na 1.92.3**, **a etapa 4 (`--diff … --frames`) na 1.93.0** e **a etapa 5 (o editor num estado certo) na 1.94.0**: veja como ficaram a [etapa 2](#como-ficou-a-etapa-2-1922-29112026), a [etapa 3](#como-ficou-a-etapa-3-1923-29112026), a [etapa 4](#como-ficou-a-etapa-4-1930-29112026) e a [etapa 5](#como-ficou-a-etapa-5-1940-29112026). **O plano está completo.**

## O problema

Nas etapas de 28 e 29/11/2026, o Claude teve de escrever ferramentas por fora, na pasta de rascunho da sessão, ou contornar um limite. Cada vez, o trabalho funcionou, mas com mais risco ou mais tempo:

- **A versão.** Cada etapa muda o `package.json`, o `package-lock.json` (em dois lugares) e os 47 `?v=` do `index.html`. Um script de rascunho (`versao.js`) fazia isso; numa das vezes, ele parou no meio: o `package.json` e o `package-lock.json` mudaram, e o `index.html` não.
- **O aviso no guia.** Um exemplo do guia não pode dar aviso: o conferidor conta qualquer aviso como problema. Na etapa E das três vistas, o andar que afunda (o exemplo do problema) saiu do exemplo e ficou só no texto.
- **O editor no navegador.** Para conferir o player, os cliques na lista de animações não pegaram; a animação foi escolhida pelo seletor por fora, e as formas foram achadas varrendo a tela com o `hitsAt`.
- **Animações inteiras.** O `--diff` compara um quadro. Para provar que os GIFs do guia tinham os mesmos quadros, foi preciso escrever um leitor de GIF (`gifcmp.js`, umas 70 linhas, sem dependências).
- **Medir em todos os desenhos.** O protótipo dos avisos do que não aparece rodou num script de rascunho (`medir.js`) nos exemplos, nos casos de teste e nos exemplos do guia. Foi ele que mostrou 166 avisos, quase todos falsos, na primeira versão, e 2 certos na segunda. Um protótipo novo teria de escrever de novo a mesma coisa.

Os três rascunhos (`versao.js`, `gifcmp.js` e `medir.js`) estão na pasta de rascunho da sessão, que pode ser apagada; cada etapa refaz o que precisar no repositório.

## O que já existe (e fica como está)

- `npm test`, `npm run test:update` e `node test/regress.js nome` (só os casos com esse nome); `npm run docs` e o filtro dele (`node docs/guia/gerar.js 17-jogo`).
- No guia, as marcas `<!-- gerar: … -->`, `<!-- conferir -->` e `<!-- arquivo: … -->` antes de um exemplo.
- No modo pasta (`npm run web -- --dir pasta`), o endereço `?abrir=caminho.weasel` abre um arquivo (a galeria usa).
- O `--diff` de um quadro (1.89.0), o `--check` com os avisos do que não aparece (1.90.0).

## As propostas

### 1. A versão de uma vez: `npm run versao`

```
npm run versao 1.93.0
```

```
package.json: 1.92.0 → 1.93.0
package-lock.json: 1.92.0 → 1.93.0 (2)
index.html: 1.92.0 → 1.93.0 (47 ?v=)
```

- Confere antes de mudar: os três arquivos têm de estar na mesma versão, e todos os `?v=` do `index.html` iguais. Senão, não muda nada e diz qual arquivo está diferente.
- A versão nova tem de ter três números (`1.93.0`).
- **No `npm test`:** uma conferência curta de que as três versões batem. Um commit com a versão pela metade não passa.

### 2. Um aviso esperado no guia: `<!-- aviso: … -->`

```
<!-- gerar: img/17_chao.png --contact --guides -s 0.7 -->
<!-- aviso: o pé afunda no chão -->
```

- O exemplo pode dar o aviso que contém aquele texto, e só ele. Um aviso a mais é problema, como hoje. Uma marca sem o aviso também é problema: o guia não promete um aviso que não sai.
- **Os avisos do que não aparece também:** o conferidor passa a olhar, além dos avisos da linguagem, os do `--check` (fora do `canvas`, escondida, menor que o bloco). Nos exemplos do guia de hoje, saem 2, os dois de propósito: a lua do capítulo 1 e o sol do capítulo 25. Eles ganham a marca, e um exemplo novo com uma forma escondida sem querer é pego. O custo: uns 3 s a mais no `npm test` (o tempo medido do protótipo, nos 535 desenhos).
- **Depois:** o andar que afunda volta para o exemplo do capítulo 17, e o capítulo 25 mostra o aviso do `--check` junto com o exemplo errado.

### 3. Medir em todos os desenhos: `npm run corpus`

```
npm run corpus
```

```
536 desenhos (os exemplos, os casos de teste e os exemplos do guia), 3,2 s; o mais lento: 06-componentes.md:602, 151 ms
avisos: 2 (fora do canvas 1, escondida 1)
  01-primeiros-passos.md:149: a forma "lua" fica fora do canvas…
  25-problemas.md:299: a forma "sol" fica escondida inteira atrás de "ceu"…
```

- Roda o `--check` em todos os desenhos do repositório: os exemplos, os casos de teste e os exemplos do guia (com os arquivos das marcas `arquivo:`, como o `npm run docs`). Os filmes ficam de fora das contas que não valem para eles.
- **`npm run corpus -- --each medida.js`:** para um protótipo, um arquivo que devolve, para cada desenho, as linhas a mostrar (e o que somar). É o `medir.js` dos avisos, sem precisar escrevê-lo de novo.
- **Como:** o jeito de achar os exemplos do guia (o `blocks` do `docs/guia/gerar.js`) passa para um arquivo que o `gerar.js` e o `corpus` usam.

### 4. O que mudou numa animação: `--diff … --frames`

```
weasel walk.weasel --diff antes.weasel -a walk --frames
```

```
walk.weasel contra antes.weasel (walk): 3 de 8 quadros mudaram
  quadro 3: 212 pontos, na caixa 18,6 a 40,20; maior diferença 96
  quadro 5: 40 pontos, na caixa 30,8 a 36,14; maior diferença 12
  quadro 6: 198 pontos, na caixa 18,6 a 40,22; maior diferença 90
```

- Com `--frames`, o `--diff` compara todos os quadros da animação e diz quais mudaram. Hoje, `--diff` com `--frames` dá erro, e sem `--frames` continua comparando um quadro: nada muda para o que existe.
- Com `-o`, uma imagem por quadro que mudou (`mudou_003.png`, como o `--frames` faz).
- **Um GIF do outro lado:** `--diff antes.gif -a walk --frames` lê os quadros do GIF (o leitor do rascunho vai para a linha de comando, sem dependências) e compara pelo tempo, como o teste dos GIFs do guia fez.

### 5. O editor aberto num estado certo

```
npm run web -- --dir test/casos
http://localhost:5317/?abrir=vistas_chao.weasel&anim=andar&frame=2&view=right
```

- O `?abrir=` do modo pasta ganha `anim=`, `frame=` e `view=` (a direção do player nas três vistas), e também `variant=` e `expr=`. O editor abre o arquivo e põe o player ali, parado.
- Só muda o que se vê: o código não muda, e o Ctrl+Z não ganha nada.
- **`W.app.state()`:** o arquivo, a animação, o quadro, a vista e a linha do cursor, para o Claude ler no navegador sem olhar a tela.
- Serve também para você: um endereço que mostra "este quadro, desta animação" a quem abrir a mesma pasta.

## No Weasel e no jogo

- **Weasel:** as propostas 1, 2 e 3 são do trabalho no repositório (o `npm test`, o guia e as medidas); nenhuma muda o que o Weasel desenha. A 4 é uma combinação nova de opções, que hoje dá erro. A 5 é um endereço novo do editor, que só muda o que se vê.
- **Jogo:** nada muda.
- **A skill `weasel`:** a 4 entra no ciclo de conferir (mexi numa animação: só esses quadros mudaram?). O `CLAUDE.md` ganha o `npm run versao` e o `npm run corpus` na parte "Como o trabalho anda".
- **O guia:** a 4 no capítulo 22 e a 5 no capítulo 23 (o modo pasta); a 2 muda o jeito de escrever o guia (o README do guia, se ele explicar as marcas).

## Ordem sugerida

| Etapa | O quê | Versão |
|---|---|---|
| 1 | `npm run versao` e a conferência no `npm test`: **feita** | 1.92.1 |
| 2 | `npm run corpus`: **feita** | 1.92.2 |
| 3 | `<!-- aviso: … -->` no guia, com os avisos do `--check`; o andar que afunda volta para o capítulo 17: **feita** | 1.92.3 |
| 4 | `--diff … --frames`, também com um GIF: **feita** | 1.93.0 |
| 5 | o editor aberto num estado certo, e o `W.app.state()`: **feita** | 1.94.0 |

Por que essa ordem:
- **1 primeiro:** é a menor, e cada etapa seguinte já a usa.
- **2 antes de 3:** o corpus divide com o guia o jeito de achar os exemplos, e a etapa 3 usa os avisos do `--check` nos exemplos do guia, que o corpus já roda.
- **4 e 5 por último:** são as que mudam o que você usa (uma opção da linha de comando e um endereço do editor); as outras são do trabalho no repositório.

## O que ficou de fora

- **Testes do editor num navegador automático:** precisariam de uma dependência (um navegador por fora), e o editor não ganha dependências. O endereço da etapa 5 e o `W.app.state()` deixam a conferência no navegador do app mais firme, sem isso.
- **O `--info` em JSON:** continua de fora, como no plano [Conferir o desenho](conferir-o-desenho.md).

## Como ficou a etapa 1 (1.92.1, 29/11/2026)

O item 1, com as perguntas 1, 2 e 8 respondidas pela recomendação: a pasta `tools/`, a conferência no `npm test` e a versão 1.92.x.

- **`tools/versao.js`** (`npm run versao 1.92.1`): acha a versão no `package.json`, nas duas linhas do `package-lock.json` (no começo e no pacote `""`; as versões das dependências ficam como estão) e em todos os `?v=` do `index.html`, e troca as três de uma vez. Diz o que mudou em cada arquivo, ou que ele já estava na versão nova.
- **Ele recusa,** sem mudar nada e dizendo o que fazer: os três arquivos em versões diferentes (diz qual está em qual), uma versão menor que a de agora e um texto que não é versão (três números). **`--force`** troca mesmo assim, para consertar uma troca que parou no meio.
- **`--check`** só confere. O `npm test` roda primeiro `node tools/versao.js --check`: uma versão pela metade para o teste com a mensagem `as versões não batem: …` e o comando que acerta.
- **`--dir pasta`:** outra pasta do Weasel; os testes usam uma cópia de mentira dos três arquivos.
- **Esta versão foi trocada pelo comando novo** (`npm run versao 1.92.1`).
- **O que mudou em relação ao planejado:** o `--force`, que o plano não tinha. Sem ele, uma troca pela metade (o caso que deu origem ao item) só se consertaria à mão.
- **De passagem:** a "Estrutura do projeto" do README não tinha o `cli/godot-check.js`, da 1.91.0; ganhou a linha junto com a do `tools/versao.js`.
- **Testes e guia:** o caso `_versao` (conferir, trocar, a versão pela metade com o `--check`, a recusa e o `--force`, a mesma versão, a menor, a que não é versão, sem a versão e sem o `index.html`; a versão da dependência no lock não muda). O `CLAUDE.md` e o README (a estrutura e os testes) ensinam o comando. O guia não muda: ele é de quem desenha, e o comando é de quem muda o Weasel.

## Como ficou a etapa 2 (1.92.2, 29/11/2026)

O item 3 do plano (a ordem sugerida o pôs como etapa 2).

- **`tools/corpus.js`** (`npm run corpus`) roda o `--check` em todos os desenhos do repositório: os 17 exemplos, os 114 arquivos dos casos de teste (com as subpastas, como os pacotes e os `include`) e os 495 exemplos do guia (os blocos com as marcas; um `<!-- arquivo: … -->` vale para os exemplos seguintes do capítulo, como no `npm run docs`). Mostra os erros e os avisos de cada um, com o arquivo e a linha (no guia, a linha do capítulo), e o resumo: quantos desenhos, o tempo, o mais lento e os avisos por tipo.
- **Hoje:** 626 desenhos em 3,8 s (o mais lento, a cidade do capítulo 6, 157 ms); 1 erro e 17 avisos, todos de propósito: o erro e quase todos os avisos são dos casos de teste que conferem as mensagens, e os do guia são a lua do capítulo 1 e o sol do capítulo 25.
- **`--each medida.js`:** um arquivo com `module.exports = (d) => …`, chamado em cada desenho com o modelo, o código, o `parse` (para as variantes) e os avisos; ele devolve as linhas a mostrar e, se quiser, números para somar no fim. `test/corpus_medida.js` é um exemplo (quantas formas e camadas).
- **`--only texto`** escolhe os desenhos pelo nome; **`--quiet`** mostra só o resumo; **`--no-time`** tira os tempos (os testes usam).
- **Dividido com o resto:** o jeito de achar os exemplos do guia (`blocks` e `resolver`) foi do `docs/guia/gerar.js` para `docs/guia/blocos.js`, e os avisos do que não aparece (`lookWarnings`) foram do `cli/weasel.js` para `cli/avisos.js`, com o tipo de cada aviso (`fora`, `escondida`, `pequena`, `contraste`). A linha de comando e o guia saem iguais.
- **O que mudou em relação ao planejado:** no guia, o corpus não confere as imagens guia (`ref`), como o `npm run docs` não confere; nos arquivos, confere, como a linha de comando. A primeira rodada achou um aviso falso por isso (`não achei a imagem "rascunho.png"`, num exemplo da referência).
- **Testes:** o caso `_corpus` (`--only` em três grupos, a medida com a soma, o `--quiet` e os dois erros). O `CLAUDE.md` (no protótipo, com medidas) e o README (a estrutura do projeto) ensinam o comando.

## Como ficou a etapa 3 (1.92.3, 29/11/2026)

O item 2, com as perguntas 3 e 4 respondidas pela recomendação: só a marca de aviso, e os avisos do `--check` também.

- **`<!-- aviso: texto -->`** antes de um exemplo do guia: o exemplo pode dar o aviso que contém aquele texto. Um aviso a mais é problema, como antes; uma marca sem o aviso também (`o aviso esperado "…" não saiu`); um erro nunca é esperado; uma marca vazia avisa. A conta é `expectedWarnings`, em `docs/guia/blocos.js`.
- **O conferidor olha os avisos do `--check`:** além dos avisos da linguagem, os do que não aparece (`cli/avisos.js`). Os 2 de propósito ganharam a marca: a lua fora da folha no capítulo 1 (`<!-- aviso: "lua" fica fora do canvas -->`) e o sol atrás do céu no capítulo 25. Antes, eles passavam porque o conferidor só via os avisos da linguagem.
- **O andar que afunda voltou** para o exemplo do capítulo 17 (`copiado`, com `<!-- aviso: o pé afunda no chão -->`). A folha de conferência mostra, agora, o pé passando da linha no `copiado` e encostando nela no `andar`, com as mesmas `key`.
- **O tempo:** o `npm test` ficou uns 3 s mais lento no guia, como o plano previa.
- **Testes e guia:** o caso `_guia_avisos` (o aviso esperado, um a mais, a marca sem o aviso, um erro com a marca, a marca vazia, sem marca nem aviso). O README do guia e o `CLAUDE.md` ensinam a marca; o `gerar.js` também, no comentário do começo.

## Como ficou a etapa 4 (1.93.0, 29/11/2026)

O item 4, com as perguntas 5 e 6 respondidas pela recomendação: uma imagem por quadro, e o GIF junto.

- **`--diff outro -a anim --frames`** compara todos os quadros da animação (sem `-a`, a primeira) e diz quantos mudaram e, para cada um, quantos pontos, a caixa (nas coordenadas do arquivo) e a maior diferença. Sem diferença, `nada mudou nos N quadros`. Com `-o`, uma imagem por quadro que mudou (`mudou_003.png`), também com `--grid`.
- **Contra outro `.weasel`:** quadro a quadro, com as mesmas opções. Com outro número de quadros, compara os primeiros e avisa.
- **Contra um `.gif`:** o desenho é gravado como o `-o x.gif` gravaria, os dois GIFs são lidos (`cli/gifread.js`, o leitor do rascunho, sem dependências) e cada quadro de agora é comparado com o que o GIF de antes mostrava no mesmo momento. Com outra duração, avisa.
- **O que mudou em relação ao planejado:** no GIF, **uma diferença de até 8 em cada cor não conta**. O GIF tem uma paleta só, de 256 cores, para todos os quadros: quando uns quadros mudam, as cores dos outros mudam um pouco. No teste, um quadro que não mudou aparecia com 595 pontos diferentes, em no máximo 4; com a folga, o GIF e o `.weasel` dizem os mesmos quadros, com as mesmas caixas. A resposta diz que a folga existe.
- **Para o que existe, nada muda:** sem `--frames`, o `--diff` continua comparando um quadro. A única mensagem que mudou é a de `use --diff sozinho`, que não cita mais o `--frames`. Um `.gif` sem `--frames`, `--frame` com `--frames` e uma imagem com `--frames` dão erro, dizendo o que fazer.
- **Testes e guia:** o caso `_diferenca` ganhou o `--frames` contra a cópia, contra o GIF de antes (igual e mudado, com as imagens gravadas) e os três erros. O guia: "Uma animação inteira" no capítulo 22 e a tabela "Opções que só valem juntas"; a ajuda da linha de comando, o README (o uso e a estrutura do projeto) e a skill `weasel`.

## Como ficou a etapa 5 (1.94.0, 29/11/2026)

O item 5, com a pergunta 7 respondida pela recomendação: só no modo pasta.

- **O endereço:** no modo pasta (`npm run web -- --dir pasta`), junto com o `?abrir=`, `anim=`, `frame=`, `view=` e `variant=` põem o player ali, parado (`urlState`, em `js/app.js`). Nas três vistas, `anim=` é o nome sem a direção e `view=` a direção; um nome com a direção também vale. Só muda o que se vê: o código fica como está.
- **O que não existe** (uma animação, um quadro fora da animação, uma vista num arquivo sem três vistas, uma variante) vira um aviso embaixo do desenho, dizendo cada um, e o resto vale.
- **`Weasel.app.state()`:** o arquivo, a animação (e a base, nas três vistas), o quadro, a vista, a variante, a linha do cursor e se o player está tocando. `Weasel.app.urlState('?anim=…')` aplica um endereço sem recarregar a página.
- **Conferido no navegador,** com `npm run web -- --dir test/casos`: `?abrir=vistas_chao.weasel&anim=andar&frame=2&view=right` abre o andar de lado, parado no quadro 2 (o player mostra "3 / 8"), e o `state()` diz o mesmo; `?abrir=ponto/ponto.weasel&variant=noite&anim=anda&frame=3` abre a variante e o quadro; um endereço com quatro pedidos errados mostra os quatro no aviso; nenhum erro no console.
- **O que mudou em relação ao planejado:** o `expr=` ficou de fora. O editor não tem um seletor de expressão no player (a expressão aparece pelas `key` e pelo `at` do filme), então não há o que o endereço escolher.
- **Testes e guia:** os testes não abrem o editor, como antes; a conferência foi no navegador. O guia: "Abrir num quadro certo" no capítulo 23; o README e a skill `weasel` (como ver um quadro no editor e ler o `state()`).

## Para decidir

1. **Decidido em 29/11/2026, como recomendado:** os scripts de trabalho ficam na pasta nova `tools/`.
2. **Decidido em 29/11/2026, como recomendado:** o `npm test` confere que as versões batem.
3. **Decidido em 29/11/2026, como recomendado:** só a marca `<!-- aviso: … -->`; um erro nunca é esperado.
4. **Decidido em 29/11/2026, como recomendado:** o conferidor do guia olha também os avisos do `--check`, e os 2 exemplos de hoje ganharam a marca.
5. **Decidido em 29/11/2026, como recomendado:** com `-o`, o `--diff --frames` grava uma imagem por quadro que mudou.
6. **Decidido em 29/11/2026, como recomendado:** o `--diff` com um GIF entrou na etapa 4.
7. **Decidido em 29/11/2026, como recomendado:** o endereço vale no modo pasta, junto com o `?abrir=`.
8. **Decidido em 29/11/2026, como recomendado:** as etapas 1 a 3 saem como 1.92.x.
