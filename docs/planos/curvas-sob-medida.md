# Curvas sob medida: o `ease=` com números e o editor de curva

**Situação:** feito. O `ease=` com números na 1.132.0 e o editor de curva na 1.135.0 (09/12/2026; veja "Como ficou"). O nome para uma curva (item 2) ficou para depois.

**Origem:** escrito pelo Claude no Weasel, comparando com a página de apresentação do Spine (`spine-in-depth`). No Spine, a curva entre duas keys é uma Bézier que se ajusta à mão num gráfico. No Weasel, há seis curvas prontas.

## O problema

O `ease=` da `key` (e do `at`, no filme) aceita seis nomes, em `W.geom.EASE` ([js/geom.js](../../js/geom.js)): `smooth`, `linear`, `in`, `out`, `back` e `step`. Na linha do tempo do editor, o botão direito mostra os seis, cada um com o desenho da curva ([js/ui-anim.js](../../js/ui-anim.js)).

Muita coisa de animação mora entre essas seis:

- **Um golpe que demora a sair e chega de uma vez:** mais forte que o `in`.
- **Um pulo que fica no alto:** sobe rápido, para um instante e desce rápido. Hoje isso pede uma `key` a mais no meio.
- **Uma parada macia que passa pouco do ponto:** um `back` mais suave, ou mais forte.
- **O mesmo jeito de outro programa:** quem vem do CSS já pensa em `cubic-bezier(x1, y1, x2, y2)`, e o Spine usa uma Bézier com dois pontos de controle por `key`.

Hoje, o jeito é pôr mais `key`, e cada `key` a mais é mais uma coisa para manter.

## A proposta

1. **O `ease=` com quatro números:** `ease=0.6,0,0.2,1`.
   - É a curva Bézier do `cubic-bezier` do CSS: os dois pontos de controle, com o começo em 0,0 e o fim em 1,1.
   - O x de cada ponto vai de 0 a 1 (o tempo). O y pode passar de 0 e de 1, e aí a curva passa do ponto e volta, como o `back`.
   - Vale na `key` e no `at`, como os seis nomes. Os nomes continuam iguais.
   - Para o que existe, nada muda: os seis nomes continuam dando as mesmas contas, byte a byte.
2. **Um nome para uma curva** (talvez, para decidir): `curve golpe 0.6,0,0.2,1` no começo do arquivo, e `ease=golpe` nas `key`. Assim, a mesma curva fica num lugar só.
3. **O editor de curva na linha do tempo:**
   - no menu do botão direito, abaixo dos seis, a curva da `key` escolhida num gráfico pequeno, com as duas alças para arrastar;
   - arrastar reescreve o `ease=` com os números, com duas casas;
   - a barra entre os losangos já desenha a curva; com os números, desenha a curva deles.
4. **O que já sai certo sem mudar nada:**
   - a folha de quadros e o vídeo desenham cada quadro com a conta do Weasel;
   - no esqueleto do Godot, os ossos são amostrados pelo menos 30 vezes por segundo (`RATE`, em [js/rig.js](../../js/rig.js)), então a curva vai junto.

   Por isso, a curva nova não precisa de nada no Godot.

## No Weasel e no jogo

- **Weasel:**
  - a conta da Bézier em `W.geom` (achar o t de um x e devolver o y), e o `ease=` aceitando os números na `key` e no `at`;
  - o editor de curva na linha do tempo;
  - o guia: o capítulo 9 (animação), a referência do `ease=`, o F1 e o capítulo 23 (editor).
- **O que existe não muda:** os seis nomes, as contas e as imagens de hoje ficam iguais.
- **Jogo:** golpes, pulos e paradas com o jeito certo em menos `key`. No Godot, nada muda.

## Para decidir

1. **A forma dos números:** `ease=0.6,0,0.2,1` (a mesma ordem do `cubic-bezier` do CSS) ou outra? Recomendo a do CSS: é a mais conhecida, e há muitos sites que mostram a curva de uns números.
2. **O nome para a curva (item 2):** agora ou depois? Recomendo depois: primeiro ver se as curvas com números se repetem muito nos arquivos.
3. **A ordem:** a curva com números no código (uma versão, com um caso de teste e a conta conferida contra a do CSS); depois o editor de curva (outra versão).
4. **Um protótipo antes?** A conta é conhecida (a mesma do CSS). Recomendo conferir só a conta contra uns valores do CSS, sem protótipo à parte.

## Como ficou a etapa 1 (1.132.0, 09/12/2026)

- **A curva com números:** `ease=x1,y1,x2,y2`, na `key` e no `at`, como o `cubic-bezier` do CSS (a forma que o plano recomendava).
  - **A conta:** `W.geom.bezierEase`, em [js/geom.js](../../js/geom.js). Dado o tempo, ela acha o ponto da curva (Newton e, se precisar, divisão ao meio) e devolve o quanto o valor andou.
  - **Conferida contra os valores conhecidos do CSS:** o `ease` padrão (`0.25,0.1,0.25,1`) dá 0,8024 na metade do tempo; o `ease-in`, 0,3154; o `ease-in-out`, 0,5. O teste `_naoaparece` guarda esses números.
- **Como entra no Weasel:** a curva fica na própria tabela `EASE`, com o texto normalizado como nome (`0.60,0,.2,1.0` vira `0.6,0,0.2,1`). Assim, todos os lugares que já usavam o `ease` pelo nome funcionam sem mudar: a animação, o filme, o esqueleto do Godot e o desenho da curva na barra da linha do tempo. Os seis nomes ficam numa lista à parte (`EASE_NAMES`), para a mensagem de erro e o autocompletar do editor não mostrarem números.
- **Os erros:**
  - um número que falta (`ease=0.6,,0.2,1`);
  - o tempo fora de 0 a 1 (o primeiro e o terceiro número);
  - uma palavra desconhecida, agora dizendo também a forma dos números.
- **Conferido:**
  - **numa `key`,** a bola com `ease=0.6,0,0.2,1` passa pelos mesmos lugares da conta, quadro a quadro (20, 21, 24, 33, 53, 76, 88, 95, 98, 100, 100);
  - **num `at` de filme,** o cinza no meio do tempo (180) é o da conta;
  - **no editor,** a barra da linha do tempo desenha a curva com números.
- **O guia:**
  - o capítulo 7 ganhou "Uma curva sob medida", com as três bolas (o `in` e duas curvas);
  - também mudaram a referência do `ease=`, o capítulo 18 (filme), a ajuda F1 e a skill do repositório;
  - há um caso novo, [test/casos/curva_sob_medida.weasel](../../test/casos/curva_sob_medida.weasel).
- **O que existe não mudou:** os seis nomes dão as mesmas contas, e os testes de antes passam iguais.
- **O que falta:** a etapa 2 (o editor de curva na linha do tempo, com as duas alças) e o item 2 do plano (o nome para uma curva, `curve golpe …`), que ficou para depois.

## Como ficou a etapa 2 (1.135.0, 09/12/2026)

- **O editor de curva** fica no menu do botão direito da linha do tempo, embaixo dos seis nomes: um gráfico com a curva da `key` escolhida e as duas bolinhas do `cubic-bezier` ([js/ui-anim.js](../../js/ui-anim.js), `curveEditor`).
- **O arraste:**
  - arrastar uma bolinha reescreve o `ease=` com os quatro números, com duas casas, enquanto você arrasta;
  - o menu fica aberto, e o número aparece embaixo do gráfico;
  - um **Ctrl+Z** desfaz o arraste inteiro;
  - o x das bolinhas fica de 0 a 1, e o y de -0,5 a 1,5.
- **Um nome começa nas bolinhas da curva igual a ele:**
  - `smooth` (0.33,0,0.67,1), `linear`, `in` (0.33,0,0.67,0.33) e `out` são Bézier exatas;
  - o `back` começa na do CSS (0.34,1.56,0.64,1), que é parecida;
  - o `step` começa nas do `smooth`.
- **Conferido no editor:**
  - o menu abriu com `ease=0.6,0,0.2,1`;
  - arrastar a primeira bolinha deixou o código com `ease=0.1,1.4,0.2,1`, e o Ctrl+Z voltou o de antes de uma vez;
  - os nomes `in`, `back` e `smooth` abriram com os números acima.
- **O guia:** os capítulos 7 e 23, os atalhos, a ajuda F1 e o README.
- **O que não foi feito:** o nome para uma curva (`curve golpe …`, item 2), que o plano deixou para quando uma curva se repetir muito.
