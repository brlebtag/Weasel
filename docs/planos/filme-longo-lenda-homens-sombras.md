# Filme longo: sugestões do vídeo "A Lenda dos Homens Sombras"

**Situação:** feito. Itens 2, 4 (o guia) e 5 na 1.126.0, o 3 na 1.139.0; o 1 foi medido e ficou como está (09/12/2026; veja "Como ficou").

Vídeo de 12,5 minutos, 45 cenas, feito com 1.125.0 em outro projeto.

## O que muda no Weasel

1. **Renderizar cenas em paralelo.** O filme tem 18.033 quadros, a cerca de 22 por segundo num processo só. Foi escrito à parte um `renderizar.mjs`: 10 processos, um por cena, juntados com o ffmpeg. Sugestão: `--jobs N`.
2. **Avisar quando um `opacity=0` na forma esconde o texto.** `text t … opacity=0` com `at … t.opacity=1` continuou invisível, e o `--check` não avisou. Contorno: tirar o `opacity=0` e começar com `at 0s`.
3. **Mudança de `expr` sem `at` anterior.** Sem um `at` antes, a troca dura desde o começo do plano (segundos). Contorno: um script que escreve a expressão antiga 0,18 s antes. Sugestão: `exprblend=0.2s`, como o `blend=` das animações, ou um aviso.
4. **Objeto na mão do ator.** Cada objeto pediu uma `variant`, e a soma (`sombra` com `pedra`) precisou de uma variante própria. Sugestão: `show=`/`hide=` de camada do ator no `at`.
5. **Camada `layer` do filme fica atrás do ator de fundo.** A água escrita no filme sumiu atrás do cenário. Contorno: um arquivo só para ela. Sugestão: aviso no `--check`.

## O que muda no jogo

Nada: é um vídeo.

## Recomendações

Fazer 1, 3 e 4 primeiro.

## O que falta decidir

Os nomes das opções. Não confirmei no código se os itens 2 e 5 são bug ou comportamento esperado, nem conferi um por um se já estão em outro plano.

## Analisado no Weasel (09/12/2026)

Cada item foi conferido no código e reproduzido num filme pequeno (em `.claude/prototipos/filme`). Dos cinco, três já têm jeito no Weasel de hoje; o que falta é o aviso, ou o guia dizer.

1. **Renderizar em paralelo: já existe, até 8.** O `-j`/`--jobs` desenha vários quadros ao mesmo tempo, em threads, num processo só (padrão: os núcleos menos 1, até 8). No filme de exemplo (`exemplos/filme.weasel`, 492 quadros de 1920×1080, numa máquina de 16 núcleos):

   | `--jobs` | Tempo | Quadros por segundo |
   |---|---|---|
   | 1 | 38,2 s | 12,9 |
   | 8 | 9,0 s | 54,8 |
   | 15 | 11,5 s | 43,0 |

   - Acima de 8, piora. Os 22 quadros por segundo do filme longo podem ser o limite das threads, ou de outra parte do caminho (a montagem de cada quadro, o ffmpeg), e não dá para saber sem medir o próprio filme.
   - **Recomendação:** antes de qualquer `--jobs` novo, medir o filme das 45 cenas com `-j 1`, `-j 8` e o `renderizar.mjs` (10 processos). Se os processos ganharem bem, o Weasel faria o mesmo que o script: o `--shots` já grava um arquivo por plano, e faltaria rodar os planos em processos ao mesmo tempo e juntar com o ffmpeg.
2. **O texto com `opacity=0`: é a regra, e falta o aviso.** A transparência da `key` e do `at` **multiplica** a `opacity=` da linha. A referência diz isso nas tabelas do `at` e da `key`, e a conta é a mesma num desenho (`ownOp(el) * pr.opacity`, em [js/scene.js](../../js/scene.js)). Com `opacity=0` na linha, o resultado é sempre 0.
   - Reproduzido no filme (`at 1s t.opacity=1`) e num desenho (`key 3 t.opacity=1`): o texto nunca aparece, e o `--check` diz "sem erros".
   - **Recomendação:** um aviso, como o que já existe para a `key` que muda a aparência de uma forma `hidden` sem `show=1`. Algo como: "a forma t tem opacity=0 na linha, e a key (ou o at) muda a opacity dela: as duas se multiplicam, e ela nunca aparece. Tire o opacity=0 da linha e comece com uma key (ou at 0s) t.opacity=0". Vale no desenho e no filme.
3. **A troca de `expr` que dura o plano todo: é a regra do `at`.** Todo valor que anda "aos poucos" vai do `at` anterior (ou do começo do plano) até o novo; a `expr=` do ator é um deles. O contorno do script (escrever a expressão antiga um pouco antes) é o jeito de hoje para **qualquer** valor (`x=`, `zoom=`, `expr=`), não só para a expressão.
   - **Recomendação:** em vez de um `exprblend=` só para a expressão, uma palavra no `at` que diga quanto a mudança dura, para todos os valores da linha. Por exemplo, `at 5s heroi.expr=bravo in=0.2s`: começa em 4,8 s e chega em 5 s. O `dur=` do `at` já é a duração da metamorfose; o nome é para decidir. Um aviso não ajuda aqui: a mudança lenta é o que se quer na maioria dos `at`.
4. **O objeto na mão: a soma de variantes já funciona no ator.** Num ator, `variant=sombra+pedra` vale (testado: o tronco escuro da `sombra` e a pedra da `pedra`), e `at … h.variant=pedra` troca no tempo certo. A soma `a+b` existe desde a 1.103.0, mas a referência do `actor` e do `at` diz só "o nome de uma variante": a variante própria para a soma não era preciso.
   - **Recomendação:** primeiro, o guia (capítulos 18 e 19, e a referência) dizer que o `variant=` do ator aceita a soma. Depois, se ainda faltar, o `show=` e o `hide=` no `at` (`at 2s h.show=pedra`), para mostrar uma peça sem escrever uma variante para ela.
5. **A camada do filme atrás do ator: é a regra, e falta o aviso.** No filme, as camadas e os atores se ordenam pela distância (`depth=`). Na mesma distância, a camada fica atrás dos atores, a não ser que tenha `front`, como diz a referência da `layer`.
   - Reproduzido: a água numa `layer agua` some atrás do cenário (um ator); com `layer agua front`, aparece. Não precisava de um arquivo só para ela.
   - **Recomendação:** um aviso quando uma camada do filme fica escondida inteira atrás de um ator da mesma distância, dizendo o `front`. Hoje os avisos do que não aparece não olham os filmes (`W.scene.unseen` devolve nada num filme), então é preciso medir quanto custa a conta num filme longo.

**Ordem recomendada** (diferente da do plano, que pedia 1, 3 e 4):
- primeiro, os avisos dos itens 2 e 5 e o guia do item 4, que são pequenos;
- depois, o item 3, com a palavra no `at`;
- o item 1, só depois de medir o filme longo.

**Para decidir:**
- o nome da duração no `at` (`in=`, ou outro);
- se o `show=`/`hide=` no `at` entra agora ou espera o guia da soma.

## Como ficou (1.126.0, 09/12/2026)

- **O aviso da `opacity=0` na linha (item 2):** no parse ([js/lang.js](../../js/lang.js), `zeroOpacity`), ao lado do aviso da `key` numa forma `hidden`. Ele sai quando uma `key` (num desenho) ou um `at` (num filme) muda a `opacity` de uma forma ou camada que tem `opacity=0` na linha: "a forma t tem opacity=0 na linha dela, e o at muda a opacity: as duas se multiplicam, e ela nunca aparece. Tire o opacity=0 da linha e comece invisível com at 0s t.opacity=0". Um aviso por nome.
- **O aviso da camada atrás do ator (item 5):**
  - A conta é o `W.film.hiddenLayers`, em [js/film.js](../../js/film.js). Em três quadros de cada plano (o começo, o meio e o fim), num quadro pequeno (o lado maior com 160 pontos): a camada não aparece quando o quadro fica igual sem ela, e é a ordem quando, com `front`, ela aparece.
  - O aviso sai na linha da `layer` e sugere o `front` ou um `depth=` menor.
  - Os avisos do que não aparece ([cli/avisos.js](../../cli/avisos.js)) passaram a valer nos filmes também: o `--check`, o `--info`, o corpus e o conferidor do guia.
  - Nos 19 filmes do repositório (o exemplo e os casos de teste), nenhum avisa, e a conta levou menos de 100 ms em cada um; os exemplos de filme do guia também não avisam.
- **O guia da soma no ator (item 4):** o capítulo 18 diz que o `variant=` do ator troca também as peças e aceita a soma (`variant=sombra+pedra`), e a referência do `actor` e do `at` diz o mesmo.
- **Os testes:** o teste dos avisos do que não aparece guarda os quatro casos: o texto num desenho, a camada num desenho, o filme da água com o texto, e o mesmo filme com `front`, sem o aviso da camada.
- **O que ficou:**
  - o item 3, a duração no `at`, espera o nome;
  - o item 1 espera a medida do filme longo, com `-j 8` e com o `renderizar.mjs`;
  - o `show=`/`hide=` no `at` (item 4) só se a soma não bastar.

## Como ficou o item 3 (1.139.0, 09/12/2026)

- **O nome:** `in=`, o recomendado. `at 5s heroi.expr=bravo in=0.2s`: a mudança começa 0,2 s antes e chega em 5 s. Sem `in=`, tudo fica como antes (anda desde o `at` de antes).
- **Vale para tudo o que anda aos poucos na linha** (o lugar, o `zoom=`, as cores, a `expr=`), não só para a expressão: é o contorno do script do filme, feito pelo Weasel.
- **A conta** ([js/film.js](../../js/film.js), `spanU`): o trecho entre dois `at` começa em `max(at de antes, tempo − in)`. Nunca começa antes do `at` de antes.
- **Avisos:** `in=` numa linha só com o que troca de uma vez (`show=`, `anim=`); `in=+…` e `in=0` são erro.
- **Conferido** num caso novo (`test/casos/at_in.weasel`, a folha de conferência a cada 0,2 s): o rosto com `in=0.4s` fica parado até 0,6 s e chega em 1 s, ao lado de um sem `in=` que anda o plano todo; a expressão fica neutra até 1,3 s.
- **Falta:** o item 1 (o `--jobs` em processos) espera a medida do próprio filme longo, que não está neste computador.

## Como ficou o item 1 (medido em 09/12/2026, sem mudança no Weasel)

Medido no próprio filme (`C:\Users\brleb\Documents\Historias\LendaHomensSombra\video`, 1920×1080, `-s 1.5 --crf 18`), num notebook Intel Core 7 240H (10 núcleos, 16 threads), sem mudar nada na pasta do filme.

- **Um processo com uma thread** (`-j 1`): 2,1 quadros por segundo. O filme todo (18.033 quadros) levaria 2 h 20 min.
- **Por cena, uma rodada depois da outra** (10 cenas, 4760 quadros):

  | Jeito | Quadros por segundo |
  |---|---|
  | um processo, `-j 8` | 7,4 |
  | 10 processos, um por cena (o `renderizar.mjs`) | 8,0 |
  | 10 processos `-j 1` | 10,4 |
  | 5 processos `-j 2` | 17,6 |
  | pedaços de 96 quadros, 15 processos `-j 1`, juntados com `concat -c copy` | 5,8 |

- **Essas rodadas não se comparam.** O notebook muda de velocidade no meio do teste: o mesmo laço de conta com 8 processos usou 8 núcleos duas vezes e 3,5 na terceira, minutos depois. Rodadas de 10 minutos, uma depois da outra, pegam momentos diferentes.
- **Intercalado** (os mesmos 1440 quadros de 3 cenas, três jeitos, A B C A B C):

  | Jeito | Rodada 1 | Rodada 2 |
  |---|---|---|
  | um processo, `-j 8` | 8,2 | 6,7 |
  | uma cena por processo (3), `-j 4` | 6,6 | 6,7 |
  | pedaços de 96 quadros, 12 processos `-j 1` | 6,6 | 11,1 |

- **Conclusão:** nesta máquina, nenhum jeito ganha sempre. Na maior parte do tempo, os três ficam perto de 7 quadros por segundo, e o limite é a máquina (quantos núcleos ela dá naquele momento), não o jeito de dividir. O ffmpeg usa pouco (meio núcleo para 8 vídeos), e começar um pedaço custa 1,7 s.
- **Os pedaços juntam certo:** `--from Nf --to Mf` dá exatamente M−N quadros, e `concat -c copy` junta sem codificar de novo (4760 de 4760 quadros).
- **Decisão:** o Weasel não ganha um `--jobs` em processos. O `-j 8` de hoje faz o mesmo que o `renderizar.mjs` nesta máquina. Se um dia o filme for renderizado numa máquina que não muda de velocidade, a medida pode ser refeita com os scripts de `.claude/prototipos` descritos aqui.
- Com isso, os cinco itens do plano estão resolvidos.
