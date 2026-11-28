# Pacote de assets: o Claude fazendo interface, ícones e peças no Weasel

**Situação:** proposta de 28/11/2026. **Etapa 1 feita no mesmo dia**, sem versão (nenhum código do Weasel mudou): a skill, o `CLAUDE.md` e o teste com o pacote vitoriano. Veja [como ficou](#como-ficou-a-etapa-1-28112026). Com o teste, a ordem das etapas mudou (decidido no mesmo dia), e **os consertos saíram na 1.82.1**, também no mesmo dia: veja [como ficou](#como-ficou-a-1821-28112026). **A etapa 2 (as texturas) saiu na 1.83.0**, no mesmo dia: veja [como ficou](#como-ficou-a-etapa-2-1830-28112026). **A etapa 3 (o fluxo) saiu na 1.84.0**, no mesmo dia: veja [como ficou](#como-ficou-a-etapa-3-1840-28112026). **A etapa 4 (os itens pequenos da linguagem) saiu na 1.85.0**, no mesmo dia: veja [como ficou](#como-ficou-a-etapa-4-1850-28112026). **A etapa 5 (a interface no Godot) saiu na 1.86.0**, no mesmo dia: veja [como ficou](#como-ficou-a-etapa-5-1860-28112026). Com ela, as cinco etapas estão feitas. **A pergunta 15 (o fim de linha) saiu na 1.86.1**, também no mesmo dia: veja [como ficou](#como-ficou-a-pergunta-15-1861-28112026). **O plano está completo.**

**Origem:** um vídeo do YouTube sobre fazer arte de jogo por código com um agente, sem IA de imagem (a transcrição que você mandou, `https___www.youtube.com_watch.srt`). O autor mostra a ferramenta dele, o *Noct Asset Forge*. A transcrição não foi copiada para o repositório: o resumo abaixo basta. Os tempos entre parênteses são do vídeo.

## O que o vídeo mostra

A ideia: a arte de uma IA de imagem sai em bitmap, com a densidade dos pixels desigual, textura mal colocada e ruído que aparece no zoom, e não dá para mudar um detalhe sem gerar a imagem de novo. Desenhada por código, cada detalhe é de propósito, a resolução é uma variável e cada peça sai separada (5:42).

O fluxo do agente (14:32 e 17:21):

1. **Guia de estilo** (`style.md`): o agente lê o pedido e as imagens de referência e escreve as regras do estilo e a lista das peças.
2. **Tema** (`theme.ts`, obrigatório em todo projeto, 20:42): as cores, as paletas e as configurações de linha, de pintura e de cel shading que a biblioteca dele já tem.
3. **Utilitários do projeto:** scripts que o agente cria para todas as peças usarem (uma textura procedural própria, uma fonte provisória).
4. **Um script por peça:** botões, painéis, slots, modais, ícones, divisórias.
5. **Revisão rápida:** primeiro algumas peças. Se a coesão e o pedido batem, ele faz o resto do pacote; senão, refaz.
6. **Exportar:** tudo vira PNG numa pasta `assets/`, separado por tipo, pronto para arrastar para o motor. No fim: "24 outputs, apenas um falhou" (32:15).

E mais:

- **Ferramentas que poupam código** (19:49): "a orelha é só um triângulo com uma linha deformada". O agente chama a função da linha deformada com alguns parâmetros, em vez de escrever cada ponto. O mesmo vale para um gerador de texturas com máscaras (a pele do ferreiro).
- **Uma tela que se atualiza sozinha** (25:25): cada vez que o agente renderiza, a página mostra as peças novas.
- **Uma skill** (22:05): onde está a documentação de cada parte, as regras, os "critérios de qualidade universais" e um modo de brainstorm, que pula o guia e o tema e faz peças soltas para dar opções.
- **Um módulo de pixel art:** o mesmo pacote refeito em pixel art nítida, o que mais surpreendeu o autor.
- **Recolorir em vez de refazer** (6:36): o agente deveria ter feito uma peça e mudado a cor, e não um monte de peças parecidas.
- **Personagens em camadas** (8:53): o goblin e o ferreiro com as expressões (neutro, feliz, bravo, assustado…) e as peças separadas para o rig.

O que o próprio autor diz: para interface, HUD e ícones, já está ótimo; para personagens, ainda é o gargalo (23:19), principalmente de lado e de costas.

## O que o Weasel já tem

O Weasel já é esse tipo de linguagem, e vai além justamente nos personagens: três vistas com um esqueleto só, `expr`, `turns`, `rig=bones` e o traçado de imagem.

| No vídeo | No Weasel |
|---|---|
| o tema (`theme.ts`) | um arquivo com `palette`, `pattern`, `gradient`, `art`, `finish` e `def`, usado por `include` ([capítulo 6](../guia/06-componentes.md)) |
| recolorir uma peça | `variant`, que troca valores da `palette` e mostra ou esconde peças |
| fonte provisória, que não entra no asset | uma camada `guide` (só aparece no editor) |
| pixel art com a mesma densidade em tudo | `art pixel size= palette= dither= small` ([capítulo 13](../guia/13-estilos.md)) |
| cel shading | `art toon steps= shadow=` |
| brilho em volta do ícone | `glow=` da camada |
| a resolução numa variável | é vetor: `-s 2`, `-s 4` |
| hachura e pontilhado | `pattern hatch`, `cross` e `dots`, e `art engraving` |
| peças separadas para o rig | `godot rig=bones` (uma imagem por peça) |
| ver o resultado | a linha de comando renderiza o PNG, e o Claude lê a imagem |

## O que falta

O Weasel foi feito para uma pessoa desenhar um personagem por arquivo. O vídeo mostra um agente fazendo 30 peças que parecem do mesmo jogo. O que falta é desse lado:

- **O agente não sabe usar o Weasel.** Não há skill nem `CLAUDE.md` no repositório. A pasta `.claude/` inteira é ignorada pelo git, e por isso os protótipos dos planos (`.claude/vetorizar/`, `.claude/juntas/`, `.claude/tres-vistas/`) sumiram na formatação de 28/11/2026. A skill `imagem-para-weasel` provavelmente também.
- **Um arquivo é um desenho.** Não há como exportar 30 peças de uma vez, com um relatório no fim.
- **O editor não vê o que o agente grava.** O editor guarda os arquivos no navegador (`weasel.files`, no localStorage), e o `npm run web` só serve arquivos (só GET). O Claude escreve no disco, e você só vê o resultado abrindo o PNG.
- **A linha tremida vale só para o desenho inteiro.** `art sketch`, `marker` e `pencil` tremem tudo; não há como tremer a borda de uma forma só.
- **Textura é só hachura e pontos.** O fundo "com textura procedural própria com ruído e manchas", pedido no vídeo (10:27), não tem como ser feito.
- **Nada para a interface do jogo.** O Godot recebe personagens (cena, SpriteFrames) e blocos (TileSet), mas não painéis que esticam (9-slice), estados de botão nem um `Theme`.
- **Nada confere a coesão.** Uma cor `#hex` solta no meio de uma peça passa sem aviso.

**Weasel:** uma skill e um `CLAUDE.md` (sem código); na linha de comando, `--set`, `--vary` e `weasel build`; na linguagem, `rough=`, `palette strict`, os padrões novos, `export` e `godot ui=`; no servidor e no editor, `npm run web -- --dir`. **Jogo:** as peças saem prontas para a pasta do projeto do Godot; na etapa 5, saem também os `StyleBox` e o `Theme` da interface.

**Para o que existe:** tudo depende das palavras novas. Sem elas, nada muda, e os desenhos dos testes (`npm test`) ficam iguais, byte a byte.

## A proposta

### 1. A skill do Weasel e o `CLAUDE.md`, no git

Não muda o código do Weasel. É o item que mais pesa, e ele protege contra outra formatação.

**O `.gitignore`.** Trocar a linha `.claude/` por:

```
.claude/*
!.claude/skills/
```

O resto da pasta (`settings.local.json`, os protótipos) continua fora do git.

**A skill, em `.claude/skills/weasel/SKILL.md`** (o Claude Code acha sozinho nessa pasta):

- **Rodar e olhar:** `npm install` uma vez; depois `node cli/weasel.js peca.weasel -o peca.png`, `--check`, `--info` e `--contact`. O Claude lê o PNG e corrige. Esse é o ciclo de tudo.
- **O fluxo de um pacote**, o do vídeo, no jeito do Weasel:
  1. `estilo.md`: o pedido e as referências viram regras (cores, linha, luz, formas, o que não fazer) e a lista das peças.
  2. `tema.weasel`: a `palette` (cores e espessuras com nome), `pattern`, `gradient`, `art` e `finish`, e os `def` que todas as peças usam (moldura, canto, ornamento, divisória).
  3. Três peças de amostra e uma folha com elas. O Claude confere pelos critérios e refaz o tema ou segue.
  4. O resto do pacote, um arquivo por peça, cada um com `include "tema.weasel"`.
  5. Exportar e olhar a folha final.
- **Os critérios de qualidade:**
  - toda cor e toda espessura vêm da `palette` (com `palette strict`, o Weasel avisa; veja o item 4);
  - o mesmo `light=` e o mesmo `art pixel size=` em todas as peças;
  - peças vazias e separadas: o slot sem o item dentro, o painel sem o texto (texto só na camada `guide`);
  - fundo transparente e tamanhos combinados (16, 32, 64…);
  - legível no tamanho do jogo: olhar a peça em 1×, e não só ampliada;
  - silhueta clara, e nenhum detalhe que o `estilo.md` não pede;
  - repetir com `repeat`, `def` e `mirror=`, e não ponto a ponto.
- **O modo rascunho:** sem `estilo.md` e sem tema, peças soltas para dar opções, numa folha (veja o item 2).
- **O que o Weasel já tem para cada coisa**, numa tabela curta (moldura: `def` com `mirror=`; ornamento: `stroke` com `taper=`; brilho: `glow=`; recolorir: `variant`; pixel: `art pixel`…), com links para a [referência](../guia/20-referencia.md), as [funções](../guia/21-funcoes.md), a [linha de comando](../guia/22-linha-de-comando.md) e os [problemas comuns](../guia/25-problemas.md).

Se você tiver um backup da `imagem-para-weasel`, ela volta junto para `.claude/skills/`.

**O `CLAUDE.md` na raiz**, curto, com as regras de trabalho que hoje só estão no [README dos planos](README.md) e nos commits:

- toda ideia nova vira um plano aqui;
- nada começa sem o seu "pode fazer";
- primeiro um protótipo, com medidas;
- cada etapa é uma versão (`Weasel 1.x.0: …`);
- `npm test` antes do commit;
- o guia e o README acompanham cada mudança;
- português simples.

### 2. `--set` e a folha de opções (`--vary`)

Hoje, para ver uma peça com outro valor, é preciso mudar o arquivo. Na prévia do `def`, o editor já deixa mudar os parâmetros só na tela. Este item leva a mesma ideia para a linha de comando.

```
weasel botao.weasel --set raio=8 --set borda=3 -o botao.png
weasel caveira.weasel --vary seed=1..12 -o opcoes.png
weasel botao.weasel --vary raio=4,8,12 --vary borda=2..4 -o opcoes.png
```

- `--set nome=valor` troca o valor de um `let`, no arquivo inteiro e nos `include`. Um nome sem `let` dá um aviso.
- `--vary nome=a..b` (ou `a,b,c`) desenha uma vez por valor e junta tudo numa folha, com o valor embaixo de cada desenho (a mesma grade da folha de conferência, `contactGrid` em `export.js`). Dois `--vary` fazem uma tabela.
- `--vary variant=all` põe as variantes lado a lado.
- O `rand(x)` não muda, porque os desenhos de hoje sairiam diferentes. Para mudar o sorteio, o arquivo tem um `let seed=0` e usa esse valor nas contas: `rand(i+seed*100)`. A skill ensina isso.

**Weasel:** só a linha de comando. **Jogo:** nada muda.

### 3. `rough=`: a borda tremida de uma forma

É a "orelha que é um triângulo com uma linha deformada": o agente escreve três pontos, e o Weasel treme a borda.

```
shape orelha c=pele ink=line rough=2,14 : 40,10! 60,50! 20,50!
stroke risco w=2 rough=1.5,8 seed=3 : 10,10 90,30
layer ornamentos rough=1,10
```

- `rough=força[,tamanho]`: quanto a borda sai do lugar (em px) e o tamanho de cada onda (em px; padrão 12). Vale em `shape`, `stroke`, `line`, `ellipse` e `rect`, e na `layer` (para todas as formas dela).
- **Sempre igual:** o tremido vem do nome da forma e do `seed=`, e só muda com outro `seed=`.
- **Anda com a forma:** o tremido é calculado nos pontos da forma, antes do osso; com `bones=` e `@osso`, ele dobra junto.
- **Parado** (o padrão) ou **fervendo**: `boil=2` sorteia de novo a cada 2 quadros, como no `art sketch`.
- Vale em tudo o que usa a forma: o preenchimento, o contorno, `clip=`, `cut=`, o SVG (a curva tremida vira pontos), o normal map e qualquer `art`.
- No editor, os pontos e as alças continuam sendo os do código, sem o tremido.

A diferença para o `art sketch`: o estilo treme o desenho inteiro, pintando por cima; o `rough=` muda a própria forma, então dá para tremer só a moldura e deixar o ícone limpo.

**Weasel:** a linguagem e o desenho. **Jogo:** nada muda (o tremido já sai na imagem).

### 4. `palette strict`: o aviso de cor fora da palette

```
palette strict ink=#e8e4da fundo=#1c2230 sangue=#8a1c1c line=3
```

- Com `strict`, toda cor escrita como `#hex` numa forma, num `use` ou numa camada dá um aviso: `cor fora da palette: #ff0000 (use um nome da palette)`.
- As linhas `palette`, `gradient` e `variant` continuam aceitando `#hex`.
- Posto no `tema.weasel`, o aviso vale em todas as peças que fazem `include` dele. É a "coesão" do vídeo, conferida pelo `--check`.

**Weasel:** só o leitor (os avisos). **Jogo:** nada muda.

### 5. `weasel build`: o pacote inteiro de uma vez

A pasta de um pacote, no jeito do vídeo:

```
vitoriano/
  estilo.md
  src/
    tema.weasel
    botoes/talisma.weasel
    icones/cruz.weasel  icones/lanterna.weasel  …
    paineis/inventario.weasel
  assets/              ← o build grava aqui
```

```
weasel build vitoriano/
weasel build vitoriano/ --watch
```

- **Cada `.weasel` de `src/` vira um PNG** em `assets/`, no mesmo caminho (`src/icones/cruz.weasel` vira `assets/icones/cruz.png`): a pose parada, no tamanho do `canvas` e com o fundo dele (com `bg=none`, transparente).
- **Um arquivo que outro inclui** (como o `tema.weasel`) é uma biblioteca: não é exportado. Um filme também só sai com `export` (abaixo).
- **Variantes e expressões:** com variantes, sai um PNG por variante, com o sufixo (`botao_hover.png`), como no `--variant all`. Com `expr`, sai um PNG por expressão (`goblin_feliz.png`): são os retratos de um diálogo. Hoje a `expr` só vale no filme.
- **Mais saídas**, quando a peça pede, vêm numa linha nova do arquivo, com as opções da linha de comando escritas como atributos:
  ```
  export "cruz.png" scale=2
  export "cruz@4x.png" scale=4
  export "goblin.tscn"
  export "fogo.png" format=sheet anim=all trim
  ```
- **O relatório**, no fim: uma linha por peça (✓ ou ✗, e o que saiu) e o resumo, `24 peças, 31 arquivos, 1 com erro`. O erro aparece como hoje, com arquivo, linha e coluna. Com um erro, o código de saída é 1, e as outras peças saem mesmo assim.
- **A folha do pacote:** `assets/_folha.png`, com todas as peças numa grade, cada uma com o nome. É a imagem que o Claude olha para conferir a coesão de uma vez só, em vez de abrir 30 arquivos.
- **`--watch`:** refaz só o que mudou e as peças que incluem o arquivo que mudou.

**Weasel:** a linha de comando, mais a linha `export` e a `expr` fora do filme. **Jogo:** as peças saem prontas para a pasta do projeto do Godot (ou de qualquer motor).

### 6. `npm run web -- --dir`: ver o que o Claude faz, ao vivo

```
npm run web -- --dir vitoriano/
```

- **O editor lê a pasta.** A lista de arquivos passa a ser a dos `.weasel` dela, e não a dos guardados no navegador. O `include` e as imagens do `ref` vêm da pasta (hoje, o `include` só acha o que está na lista do editor).
- **Atualiza sozinho.** O servidor avisa o editor quando um arquivo muda no disco (por Server-Sent Events), e o editor redesenha o arquivo aberto, mantendo a vista e o cursor.
- **Grava no disco.** Salvar grava o arquivo na pasta, e o Claude vê na hora o que você mudou no editor. Se o mesmo arquivo mudou nos dois lados, o editor pergunta qual versão fica.
- **Grava só do seu computador:** com `--dir`, o servidor só aceita gravar do próprio computador. O celular na rede continua vendo, mas sem gravar.
- **A galeria:** uma página com as peças de `assets/` em grade, com o nome e o tamanho de cada uma, que se atualiza a cada `weasel build`. Clicar numa peça abre o arquivo dela no editor.
- **O GitHub Pages não muda:** sem o servidor, o editor é o de hoje, com os arquivos no navegador.

**Weasel:** o servidor e o editor; a linguagem não muda. **Jogo:** nada muda.

### 7. Texturas procedurais: `pattern noise`, `stain`…

```
pattern pedra noise c=#2a3140 bg=#1c2230 scale=40 amount=0.6 seed=2
pattern sujeira stain c=#0e1118a0 scale=90 amount=0.4
rect fundo 0,0 400,300 c=pedra
```

- **Os tipos:** `noise` (ruído suave, como nuvem ou pedra), `stain` (manchas de borda mais dura), `speck` (pontinhos soltos, como grão) e `wood` (veios numa direção, com `angle=`).
- **As opções:** `c=` e `bg=` (as duas cores; sem `bg=`, só a mancha por cima), `scale=` (o tamanho das manchas, em px), `amount=` (o contraste), `angle=` e `seed=`.
- **Anda com a forma**, como a hachura: a textura fica presa à forma e gira com o osso. O Weasel já faz isso com a textura dos estilos (`texFill` em `scene.js`), e o ruído que se repete sem emenda também já existe (`noiseP` em `art.js`).
- **A máscara é a forma:** a textura só pinta dentro dela. Para texturizar várias formas juntas, use uma camada com `clip=`, como hoje.
- **No SVG**, o azulejo da textura vai como imagem dentro do `<pattern>`, para sair igual ao PNG.
- **Sempre igual:** sem um `seed=` novo, a textura é a mesma em toda exportação.

**Weasel:** a linguagem e o desenho. **Jogo:** nada muda (a textura já sai na imagem).

### 8. A interface no Godot: 9-slice, estados e `Theme`

Para a interface, o jogo precisa de mais do que o PNG: um painel tem de esticar sem deformar os cantos, e um botão tem estados.

```
canvas 96 48 bg=none
include "tema.weasel"
godot ui=button slice=14,14,14,14
variant hover borda=ouro
variant pressed fundo=fundo_escuro
variant disabled borda=cinza fundo=cinza_escuro
```

- **`slice=esquerda,cima,direita,baixo`:** as margens que não esticam (os cantos com ornamento). Sai um `StyleBoxTexture` (`.tres`) com essas margens.
- **`ui=button`:** cada variante com o nome de um estado (`hover`, `pressed`, `disabled`, `focus`) vira o estilo daquele estado, e a pose parada é o `normal`.
- **`ui=panel`**, **`ui=icon`** (só a textura) e outros tipos de `Control`, a decidir.
- **O `Theme`:** o `weasel build` junta os `ui=` da pasta num `tema.tres` (`Button/styles/normal`, `PanelContainer/styles/panel`…). As cores do texto vêm de nomes da `palette` (`texto=`).
- **Ver se estica bem:** no editor, as linhas do `slice=` aparecem com Guias ligado, e o `--contact` mostra o painel em três tamanhos, para ver se o meio estica sem quebrar o ornamento.
- **Pixel art:** com `art pixel small`, as margens são divididas pelo tamanho do pixel, e uma margem que não divide certo dá um aviso.
- Tudo conferido no Godot 4.7.2, como o resto.

**Weasel:** a linguagem (`godot ui= slice=`) e a exportação. **Jogo:** um `Theme` pronto para pôr no nó de cima da interface.

## O que fica de fora

- **IA de imagem dentro do Weasel.** As imagens geradas continuam entrando pelo traçado, como no Zombie Escape Room.
- **Os shaders do jogo do vídeo** (pixel, pontilhado e paleta dentro do motor, com zoom sem mudar a densidade dos pixels). O `finish` e o `art pixel` continuam saindo prontos na imagem. Isso pode virar um plano próprio, se algum jogo pedir.
- **Trocar a linguagem por TypeScript ou HTML**, como na ferramenta do vídeo. O Weasel já é a biblioteca, e o editor, os testes e o guia dependem da linguagem.
- **Um "Asset Forge" separado.** A galeria e o build ficam dentro do Weasel.

## Etapas

Cada etapa só começa com o seu "pode fazer".

- **Etapa 1, a skill e o teste (sem código no Weasel): feita em 28/11/2026,** veja [como ficou](#como-ficou-a-etapa-1-28112026). O pedido era este: o `.gitignore`, a skill e o `CLAUDE.md` (item 1). Depois, o teste: com o Weasel de hoje e a skill, o Claude faz um pacote pequeno (3 botões, 2 painéis, um modal de diálogo, 6 ícones, 2 divisórias e 2 slots), em vetor e em `art pixel`. O resultado é um mapa, como o das [três vistas](tres-vistas.md#o-protótipo-etapa-0): o que saiu bom, o que precisou de mais rodadas, quantas linhas tem cada peça e o que o Claude escreveu à mão que uma função faria. Os originais ficam ao lado deste plano, em `pacote-de-assets/`. O mapa pode mudar a ordem das outras etapas.
- **1.82.1, os consertos** que o teste da etapa 1 achou: o `blur=` que vaza do `clip=`, o `use` que recusa um número da `palette` num parâmetro e o `art pixel` que deixa opaco o que é semitransparente (e ver se a faixa da vinheta some junto).
- **Etapa 2, as texturas** (item 7): **feita na 1.83.0 (28/11/2026)**, com o `dither=full` da pergunta 14; veja [como ficou](#como-ficou-a-etapa-2-1830-28112026).
- **Etapa 3, o fluxo: feita na 1.84.0 (28/11/2026),** veja [como ficou](#como-ficou-a-etapa-3-1840-28112026). O pedido era este: o `weasel build`, com a linha `export`, a `expr` fora do filme, a folha do pacote e a versão em pixel art (um `--art`, ou `art=` no `export`), e o `--bg` para olhar uma peça num fundo (item 5); e o `npm run web -- --dir` com a galeria (item 6).
- **Etapa 4, os itens pequenos da linguagem: feita na 1.85.0 (28/11/2026),** veja [como ficou](#como-ficou-a-etapa-4-1850-28112026). O pedido era este: `palette strict` (item 4), `--set` e `--vary` (item 2), `rough=` (item 3), os cantos do `rect` (`corner=notch` ou `chamfer`), o `join=` do contorno e pular cópias no `repeat`.
- **Etapa 5, a interface no Godot: feita na 1.86.0 (28/11/2026),** veja [como ficou](#como-ficou-a-etapa-5-1860-28112026). O pedido era este: o item 8, conferido no Godot 4.7.2.

A ordem mudou depois do teste da etapa 1 (decidido em 28/11/2026): antes, os itens pequenos vinham na etapa 2 e as texturas na 4.

Cada etapa leva o guia (um capítulo novo ou seções nos que existem), a referência, a ajuda da linha de comando, o README e um caso em `test/casos/`.

## Como ficou a etapa 1 (28/11/2026)

Sem versão: nenhum código do Weasel mudou.

### O que entrou

- **O `.gitignore`:** `.claude/*` e `!.claude/skills/`. Só as skills entram no git; o `settings.local.json` e os protótipos continuam fora.
- **A skill `weasel`** ([`.claude/skills/weasel/SKILL.md`](../../.claude/skills/weasel/SKILL.md)): o ciclo de escrever, renderizar e olhar; a linguagem numa página; o fluxo do pacote, com os laços de exportar e a folha feita com `ref`; os critérios; o modo rascunho; as armadilhas; e onde procurar. Os exemplos dela passam no `--check`.
- **O [`CLAUDE.md`](../../CLAUDE.md)** na raiz: o que é o Weasel, como o trabalho anda (planos, "pode fazer", protótipo, versão, guia), as regras do código, os testes e a escrita.

### O teste

- **O pacote:** o pedido do vídeo (a interface vitoriana de caçar vampiros), e não um jogo seu, porque o Zombie Escape Room não está nesta máquina. Não havia imagens de referência, só o texto do pedido.
- **Quem fez:** um agente novo, que só conhecia a skill e o guia (não leu este plano), para medir o que uma sessão nova consegue. Levou uns 26 minutos, 136 passos (ler, escrever, renderizar, olhar) e uns 340 mil tokens.
- **O que saiu:** as 16 peças (3 botões com `hover`, 2 painéis, o modal de diálogo lateral, 6 ícones, 2 divisórias e 2 slots), em vetor e em pixel art (`art pixel size=2 dither=bayer`), em [`pacote-de-assets/vitoriano/`](pacote-de-assets/vitoriano/). O `exportar.sh` refaz tudo (41 PNGs) em 11 s. O [diário](pacote-de-assets/diario.md) conta cada rodada e dá a nota de cada peça.
- **O tamanho:** 515 linhas no total. O tema tem 118, e as peças vão de 6 (uma divisória) a 77 (o modal). Por causa da textura, o modal vira umas 11 000 formas, e mesmo assim exporta em 0,6 s.

![A folha do pacote em vetor: o modal de diálogo lateral, os botões, os painéis, os slots, os ícones em três tamanhos e as divisórias, tudo em branco-osso sobre ardósia manchada](pacote-de-assets/vitoriano/assets/folha_vetor.png)

![A mesma folha em pixel art, com size=2](pacote-de-assets/vitoriano/assets/folha_pixel.png)

### O mapa

- **Bom, em vetor:** os 3 botões, o painel opaco, o modal, a cruz, a lanterna, o relógio, as presas, a divisória de contas e os 2 slots. As peças se leem como um conjunto: o mesmo branco, os mesmos cantos mordidos, a mesma textura.
- **Aceitável:** o painel de vidro (a moldura leve fica fina demais perto das outras), a estaca (5 versões; sozinha parece um lápis, e só se lê cruzada com o malho), a pistola (o cão fica pequeno em 32 px) e a divisória de floreio (desajeitada em 1×).
- **Na pixel art:** as molduras, a cruz, a lanterna, o relógio, os slots e os botões sobrevivem, porque o agente passou a desenhar na grade de 2 px desde a segunda rodada. Ficam fracos o vidro (fica opaco), as presas (perdem as pontas) e a estaca (vira uma cenoura), e o modal ganha uma faixa preta embaixo.

### O que foi escrito à mão

| À mão | Quanto | Item do plano |
|---|---|---|
| a textura de ruído e manchas | 3 `def` no tema (`gota`, `manchas`, `ruido`) e de 10 a 16 linhas de camadas em cada peça com textura: umas 130 linhas copiadas | 7, as texturas: **o maior gasto** |
| exportar o pacote | o `exportar.sh`, com 24 linhas e um segundo laço para a pixel art | 5, o `weasel build` |
| a folha para conferir | 68 linhas por folha, cada posição calculada à mão (uma vez os ícones saíram uns em cima dos outros) | 5, a folha do pacote |
| a versão em pixel art | 16 arquivos de 3 linhas, feitos por um laço | **novo:** um `--art` na linha de comando, ou o `build` fazer as duas versões |
| olhar uma peça clara | o truque de uma segunda linha `canvas` no `-e` | **novo:** um `--bg` na linha de comando |
| os cantos mordidos | um `def recorte` de 12 pontos com contas | **novo:** cantos no `rect` (`corner=notch` ou `chamfer`) |
| contorno com cantos vivos | a cruz feita com três formas e `cut=` | **novo:** a junção do contorno (`join=`) |
| pular cópias num `repeat` | um `opacity={…}` com comparações | **novo:** um jeito de pular, ou de espalhar cópias ao longo de uma forma |
| tirar o `#hex` da `variant` | à mão, pelos critérios | 4, o `palette strict` |
| escolher o ornamento do canto | 3 candidatos numa folha de rascunho | 2, o `--vary` |
| a linha tremida | não fez falta (o estilo pedido é limpo) | 3, o `rough=`: não foi testado |

### Os defeitos achados

Todos conferidos de novo, com os comandos do [diário](pacote-de-assets/diario.md#6-defeitos-do-weasel):

1. **O `blur=` da camada vaza do `clip=`:** o Weasel recorta e depois desfoca, e a mancha borrada sai da forma que recorta.
2. **O `use` não aceita um nome da `palette` que guarda número num parâmetro numérico** (`use r w=linha` dá `"linha" na palette é número, não cor`), embora a referência diga que o parâmetro numérico vale como espessura.
3. **O `art pixel` deixa opaco o que é semitransparente:** um `#ff000080` sai com alfa 255 (sem o estilo, 128).
4. **O `art pixel` endurece um degradê escuro** (a vinheta do modal) numa faixa preta, mesmo com `dither=bayer`. Pode ser o mesmo caso do 3.
5. **O contorno não tem junção de canto vivo:** os cantos de fora saem sempre redondos. Não é bem um defeito; falta a opção.

O `--variant all` num arquivo sem variantes sai com o código 2. Isso não é defeito: o README diz que uma opção errada sai com 2. A skill é que dizia "1", e foi corrigida.

### A skill depois do teste

O que o agente achou que faltava na skill entrou nela:

- olhar uma peça clara sobre um fundo escuro;
- olhar um ícone no tamanho do jogo (`-s 0.6667`);
- os códigos de saída 1 e 2;
- escolher o `size=` da pixel art no `estilo.md` e desenhar na grade;
- o `let` por trás de uma grossura que vai para um `def`;
- o laço da pixel art;
- o `front` e os caminhos na folha;
- as armadilhas novas: a tinta que engorda, a transparência e o brilho que somem na pixel art, o `blur=` com `clip=`, o contorno redondo e o efeito ligado por uma `variant`;
- e o pacote vitoriano como exemplo.

### O que muda no plano

- **A ordem.** O maior gasto foi a textura (item 7); o segundo foi o fluxo (exportar, a folha e a versão em pixel art, item 5). Os itens 2 e 3 pesaram pouco num estilo limpo. A ordem que sugiro:
  - **1.82.1, os consertos:** os defeitos 1 a 3 (ver se o 4 some junto com o 3).
  - **Etapa 2, as texturas** (item 7), já com o `blur=` consertado.
  - **Etapa 3, o fluxo:** o `weasel build` com a folha do pacote e a versão em pixel art (um `--art`, ou `art=` no `export`), mais o `--bg` (item 5); e o `--dir` com a galeria (item 6).
  - **Etapa 4, os itens pequenos da linguagem:** `palette strict` (item 4), `--set` e `--vary` (item 2), `rough=` (item 3), e os novos: os cantos do `rect`, o `join=` do contorno e pular cópias no `repeat`.
  - **Etapa 5, a interface no Godot** (item 8), como antes.
- **O `--dir`** não fez falta ao agente, que olha os PNGs. Ele serve para você acompanhar o trabalho, e continua na etapa 3.

## Como ficou a 1.82.1 (28/11/2026)

Os três consertos que o teste da etapa 1 achou. Nenhuma imagem dos testes de antes mudou, nem no modo estrito (pixel a pixel).

- **O `blur=` fica dentro do `clip=` e do `cut=`** (`js/scene.js`, na camada com efeito). O desfoque espalha a camada para fora do molde, então o recorte vale de novo depois dele. O SVG já fazia assim, porque lá o `clip-path` e o `filter` ficam no mesmo grupo; agora o PNG faz igual. Nenhum exemplo nem caso usava os dois juntos.
- **Um parâmetro de número aceita um nome da `palette` que guarda número** (`js/lang.js`): `use moldura w=grosso`, e também como padrão do `def` (`def moldura w=linha`) e nas contas (`{w*2}`). Para isso, a leitura das linhas passou a conhecer os nomes numéricos da `palette` antes de ler a `palette` de verdade. Num parâmetro de cor, um número continua dando erro. A prévia do `def` no editor mostra esse parâmetro como número.
- **O `art pixel` mantém a transparência** (`js/art.js`). Cada bloco fica com a maior opacidade entre os pontos da cor que ganhou. Numa forma opaca, há sempre um ponto inteiro (255), então nada muda; num vidro `#…b0`, todos os pontos têm 176, e o bloco também. Um ponto com menos da metade da opacidade continua contando como vazio (o `glow=` some como antes). No pacote vitoriano, o painel de vidro em pixel art deixa ver as listras de trás.
- **A faixa da vinheta (defeito 4) não é o mesmo caso.** Ela fica numa área opaca. O `dither=bayer` só pontilha onde a cor de um bloco difere da do vizinho em mais de 2 níveis, e um degradê escuro e suave, como a vinheta do modal, nunca passa disso: ele vira degraus duros. Mudar essa regra mudaria o pontilhado de todo desenho que já existe, então ficou para decidir (pergunta 14).
- **Testes:** três casos novos (`test/casos/desfoque_recorte.weasel`, `parametro_palette.weasel` e `estilo_pixel_transparente.weasel`). O `npm test` passa inteiro (1358 conferidos, 479 exemplos do guia) com os dois casos que dependem do fim de linha em LF. Nesta máquina, o Git para Windows tira os arquivos com CRLF, e o `_trocar` e o `_velocidade` falham sem isso (ver a pergunta 15).
- **No editor** (servido pelo `npm run web`), o desenho abre sem erro, o caso dos parâmetros não tem erro e o vidro em pixel art sai com alfa 128.
- **O guia:** os parâmetros no capítulo 6 e na referência; o desfoque com recorte no capítulo 11 e na referência; a pixel art com transparência no capítulo 13. Também o README e a ajuda F1. A skill perdeu os três contornos que ensinava (o `let` por trás da grossura, o vidro opaco e o `blur=` que vazava).

## Como ficou a etapa 2 (1.83.0, 28/11/2026)

As texturas do item 7 e o `dither=full` da pergunta 14.

- **Três texturas no `pattern`** (`js/lang.js`, `js/scene.js`): `noise` (nuvens, do `bg=` até a cor `c=`), `stain` (manchas) e `speck` (pontinhos soltos, como grão), com `c=`, `bg=`, `scale=`, `amount=`, `seed=` e `angle=`. O `amount=` é a força no `noise`, a fração da área coberta no `stain` (exata: o corte vem da distribuição do próprio ruído) e a chance de um pontinho no `speck`. O `wood` ficou para depois (pergunta 16).
- **Como é feita:** um azulejo que se repete sem emenda (ruído de gradiente que volta ao começo a cada 8 células; 4 oitavas no `noise`, 2 no `stain`, para as manchas saírem redondas), com sorteios de números inteiros. O azulejo é feito uma vez por padrão e por tamanho na tela (em degraus de meia oitava, até 1024 pontos) e preso à forma como a hachura: anda e gira com o osso, e usa as coordenadas da forma antes do osso, então duas formas paradas lado a lado continuam a mesma textura.
- **Igual no navegador e na linha de comando:** a média de cada textura, desenhada nos dois, deu 49,4/49,4 (`noise`), 43,0/42,9 (`stain`) e 44,5/44,6 (`speck`). Os pontinhos primeiro saíam diferentes (círculos menores que um pixel, com `arc()`, cada motor suaviza de um jeito); agora são pintados ponto a ponto.
- **SVG** (`js/svg.js`): o azulejo vai como PNG dentro de um `<pattern>`, com um ponto por unidade. No navegador, sai igual ao PNG. O leitor de SVG da própria linha de comando (o da `@napi-rs/canvas`) não desenha imagem dentro de `<pattern>` nenhum, nem num SVG mínimo: é limite dele, e o guia avisa.
- **Para o que existe, nada muda:** `hatch` e `dots` juntos continuam valendo `dots`, sem aviso; o aviso novo só aparece quando uma textura se mistura com outro tipo. Uma opção do tipo errado (`gap=` numa textura, `scale=` na hachura) dá aviso.
- **`dither=full`** (`js/art.js`): pontilha todo bloco que não é uma cor exata da paleta. A faixa da vinheta do modal (o defeito 4) vira um pontilhado. O `dither=bayer` não mudou: os 443 casos de estilo saem iguais no modo estrito.
- **No editor:** as sugestões (`noise`, `stain` e `speck` depois de `pattern nome`, e `full` no `dither=`), as cores do código, a lista do `dither=` em Acabamento e estilo e a amostra das texturas em Amostras (manchas, no lugar das listras). Conferido no editor servido pelo `npm run web`: um painel com três texturas desenha, com `sem erros`.
- **O ganho, medido no painel opaco do pacote vitoriano,** refeito em [`pacote-de-assets/etapa2/painel_textura.weasel`](pacote-de-assets/etapa2/painel_textura.weasel) (os originais do teste não mudaram):
  - a textura feita à mão (os `def` `gota`, `manchas` e `ruido`, 19 linhas no tema, mais 13 linhas com `repeat` em cada peça) virou 4 linhas `pattern` no tema e 6 linhas na peça (duas camadas com `clip=` e quatro `rect`);
  - as formas do painel caíram de 3686 para 28 (no modal, que tinha 11 082, o ganho seria maior);
  - a exportação foi de uns 350 ms para uns 290 ms (com a partida do Node);
  - o jeito ficou bem perto, como mostra a imagem abaixo. Na primeira tentativa, as manchas saíram angulosas, com cara de camuflagem; com 2 oitavas e a borda um pouco mais macia, ficaram redondas como as do agente.

![À esquerda, o painel opaco do pacote vitoriano, com a textura feita à mão; à direita, o mesmo painel com as texturas stain e speck: as mesmas manchas redondas e suaves e o mesmo grão](pacote-de-assets/etapa2/painel_comparacao.png)

- **Testes:** os casos `textura` (os três tipos, `seed=`, `angle=`, três texturas juntas e uma tábua que gira com o osso) e `estilo_pixel_full`. O `npm test` passa inteiro (1376 conferidos, 482 exemplos do guia), com os dois casos do fim de linha em LF.
- **O guia:** a seção "Texturas sorteadas" no capítulo 3, com a imagem, a tabela e os cuidados; o `dither=full` no capítulo 13, com as duas imagens; a referência do `pattern` e do `art`; o README e a ajuda F1. A skill ensina as texturas e o `dither=full`.

## Como ficou a etapa 3 (1.84.0, 28/11/2026)

O item 5 (`weasel build`) e o item 6 (`npm run web -- --dir` e a galeria), com o `--art`, o `--bg` e a `expr` fora do filme. As perguntas 4, 5 e 6 foram respondidas pelas recomendações.

### Na linha de comando (`cli/weasel.js`, `js/export.js`, `js/lang.js`)

- **`--bg <cor>`:** o fundo no lugar do `bg=` do `canvas`, para olhar uma peça clara num fundo escuro sem mexer no arquivo. Aceita a cor sem o `#` (`--bg 5a6070`), porque no terminal o `#` começa um comentário.
- **`--art "<estilo>"`:** o estilo no lugar da linha `art`. Uma linha `art` vai no fim do arquivo, e a leitura ganhou a opção `artLast` para ela ganhar (antes, com duas linhas `art`, valia a primeira, com um aviso, e isso continua valendo sem o `--art`).
- **`--expr <nome|all>`:** o desenho com uma expressão, como no filme (`exprPose`), em PNG, JPG e SVG; `all` grava uma imagem por expressão (`rosto_feliz.png`), também com `--variant all`.
- **A linha `export`:** `export "arquivo.png" scale= format= anim= frame= variant= expr= bg= art= [trim] [frames]`, com o caminho preso à pasta da peça (sem caminho absoluto e sem `..`). Ela só vale no `build` e só no arquivo da peça (a de um tema incluído não sai).
- **`weasel build <pasta>`:** cada `.weasel` de `pasta/src` sai em `pasta/assets`, no mesmo caminho, pela mesma exportação de sempre, uma peça depois da outra. Saem a pose parada (fundo transparente), uma imagem por variante e por expressão, ou o que as linhas `export` pedem. Um arquivo que outro inclui (o tema) e um filme só saem com `export`. Um erro numa peça não para o build: a mensagem sai com arquivo, linha e coluna, a peça ganha um `✗`, e o código de saída é 1. No fim, a folha `assets/_folha.png` (as imagens por pasta, com o nome; as maiores que 360 pixels diminuem, e o nome diz quanto) e o resumo. `-o` escolhe a pasta, `--art` faz o pacote inteiro num estilo, `--bg` muda o fundo da folha, `--no-sheet` tira a folha e `--watch` refaz só a peça que mudou e as que incluem ela.

### No editor e no servidor (`cli/web.js`, `js/app.js`)

- **`npm run web -- --dir pasta`:** o editor abre os `.weasel` da pasta (pelo caminho, com as subpastas), e não os guardados no navegador. O `include` acha o arquivo a partir do que inclui, como na linha de comando, e as imagens guia vêm da pasta.
- **Grava no disco** um instante depois de cada mudança (o Ctrl+S grava na hora), **só do próprio computador**: aberto de outro aparelho, mostra e não grava.
- **Recarrega o que muda no disco** (Server-Sent Events): o arquivo aberto, mantendo o cursor, e os outros (um tema que muda redesenha a peça aberta). Se você também mexeu no arquivo, pergunta qual fica.
- **A galeria** (`/galeria`, e um botão na barra dos arquivos): as peças de `assets/` em grade, por pasta, com o tamanho e o peso; o fundo (escuro, claro, branco ou xadrez), o zoom e os pixels nítidos; ela se atualiza sozinha a cada exportação e marca de laranja o que mudou. Um clique abre a peça no editor (`/?abrir=src/…`), achando o `.weasel` mesmo com o sufixo da variante ou da expressão.
- **Sem `--dir`, nada muda:** o editor pergunta `/__dir/info` ao abrir (uma vez; no GitHub Pages e no `index.html` aberto direto, nem pergunta) e, ouvindo "sem pasta", usa os arquivos do navegador, como sempre.
- **No modo pasta, ficam de fora:** renomear e apagar (o editor manda fazer na pasta e vê sozinho), os exemplos (eles seriam gravados na pasta) e os sons do `audio` (continuam vindo do navegador).

### Conferido

- **No pacote vitoriano:** `weasel build` faz as 16 peças, 19 imagens e a folha em uns 1,7 s; a versão em pixel art inteira, com `--art "pixel size=2 dither=bayer" -o …/pixel`, em uns 2,1 s. No teste da etapa 1, isso eram o `exportar.sh` (24 linhas), 16 arquivos de 3 linhas em `pixel/` e duas folhas de 68 linhas montadas à mão. As duas folhas que o build gravou estão abaixo (os originais do teste não mudaram).
- **O `--watch`:** mudar um ícone refez 1 peça (0,5 s); mudar o tema refez as 16.
- **Pela tela** (no navegador do app, numa cópia do pacote): o modo pasta abre a peça com o `include "../tema.weasel"`; o que escrevi no editor chegou ao disco; o arquivo mudado no disco recarregou no editor; o tema mudado no disco redesenhou a peça aberta; a galeria se atualizou depois de um `build`; o `?abrir=` abriu a peça certa. O clique na galeria abre o editor numa janela nova, e o navegador do app não abre janelas: ele foi conferido pelo endereço, não pelo clique.
- **Testes:** o caso `_pacote` roda o `build` num pacote pequeno (`test/casos/pacote/`: um tema, um botão com variante, um ícone com três `export`, um rosto com expressão e uma peça com erro) e confere o relatório, os arquivos e a folha, também com `--art`. O `npm test` passa inteiro (1378 conferidos, 483 exemplos do guia), com os dois casos do fim de linha em LF.
- **A skill** usa o `build` no lugar dos laços e da folha montada com `ref`, o `--bg` no lugar do truque da segunda linha `canvas`, e sugere o `--dir` para o usuário acompanhar.

![A folha que o weasel build gravou do pacote vitoriano: as peças por pasta, cada uma com o nome; o modal diminuído a 50%](pacote-de-assets/etapa3/folha_build.png)

![A mesma folha do pacote inteiro em pixel art, feita com --art](pacote-de-assets/etapa3/folha_build_pixel.png)

## Como ficou a etapa 4 (1.85.0, 28/11/2026)

Os itens 2, 3 e 4 e os itens novos que o teste da etapa 1 pediu, mais o `wood` (pergunta 16). As perguntas 7, 8 e 16 foram respondidas pelas recomendações.

- **`palette strict`** (`js/lang.js`): com a palavra `strict` em qualquer linha `palette` (também na do tema incluído), toda cor escrita direto (`#hex` ou nome em inglês) numa forma, num `use`, num `def` ou numa camada (`glow=`, `shadow=`…) dá o aviso `cor fora da palette`. As linhas `palette`, `gradient`, `pattern` e `variant` continuam aceitando `#hex`. Só as cores, sem as espessuras.
- **`--set nome=número`** (pode repetir): o valor de um `let` ganha do arquivo em todas as passadas da leitura, então os `let` que dependem dele e os limites dos `repeat` mudam junto. Um nome sem `let` dá aviso.
- **`--vary`:** a folha de opções, o desenho uma vez por valor, com o valor embaixo; `a..b`, `a..b:passo`, `a,b,c` ou `variant=all`; dois `--vary` fazem uma tabela (no máximo 64 desenhos). O sorteio muda pelo jeito ensinado no guia e na skill: um `let seed` dentro do `rand()`.
- **`rough=força[,tamanho[,sorteio]]`** (`js/scene.js`, `roughen`): a curva vira pontos a cada 1,5 unidade, e cada ponto anda pela normal por um ruído suave ao longo do comprimento (ondas do tamanho, mais uma oitava miúda), sorteado pelo nome da forma e pela cópia do `use`. Numa forma fechada, o número de ondas é inteiro e o tremido emenda. Vale no `shape`, no `stroke`, na `line`, na `ellipse`, no `rect` e na `layer` (para as formas dela). Muda a forma inteira: preenchimento, contorno, `clip=`, `cut=`, SVG e normal map. **`boil=N`** sorteia de novo a cada N quadros.
- **`corner=notch`** e **`chamfer`** no `rect` (`js/geom.js`): o canto do `r=` mordido (o mesmo arco, com o centro no canto) ou cortado reto. É o `def recorte` de 12 pontos do pacote vitoriano numa palavra.
- **`join=miter`** e **`bevel`** no contorno do `shape` e do `rect` e na `line`, também no SVG. Com `weight=`, o contorno de grossura variável continua com o canto redondo (aviso).
- **`if={conta}` no `repeat`:** só as cópias em que a conta não dá 0. As contas do oval do modal, que o agente escondia com um `opacity=` cheio de comparações, viram um `if=`.
- **A textura `wood`:** veios de madeira, um a cada `scale=` pixels, entortados por um ruído largo (duas ondas por azulejo, para ele emendar) e com a força e a grossura variando pelo ruído miúdo. Na primeira tentativa, o ruído que entortava tinha o tamanho dos veios e o resultado parecia um mapa de relevo; com o ruído largo, ficou madeira.
- **Igual no navegador e na linha de comando:** os quatro casos novos dão a mesma média de cor nos dois.
- **Testes:** os casos `rough` (com uma camada que ferve numa animação), `cantos`, `textura_madeira`, `repeat_if` e `opcoes`, e o caso `_opcoes` da linha de comando: as duas folhas do `--vary`, o `--set` no `--info`, e as mensagens do `strict`, do `rough=`, do `corner=`, do `join=` e do `if=`. O `npm test` passa inteiro (1424 conferidos, 489 exemplos do guia) com os dois casos do fim de linha em LF, e os casos de estilo e de textura saem iguais no modo estrito.
- **O guia:** o `corner=` e o `rough=` no capítulo 2, o `join=`, o `strict` e o `wood` no 3, o `if=` no 5, o `--set` e o `--vary` no 22, com cinco imagens novas; a referência de cada um; o README, a ajuda F1 e a ajuda da linha de comando. A skill ensina o `strict` no tema, o `--vary` no modo rascunho, os cantos, o `join=`, o `rough=` e o `if=`.

![Três retângulos: de cantos redondos, mordidos e cortados](../guia/img/02_corner.png)

![Um triângulo, um quadrado e um círculo com a borda tremida](../guia/img/02_rough.png)

![A folha de opções do --vary: as pontas nas colunas e o sorteio nas linhas](../guia/img/22_opcoes.png)

## Como ficou a etapa 5 (1.86.0, 28/11/2026)

O item 8, com a pergunta 10 respondida pela recomendação: `StyleBoxTexture` e `Theme`.

### A linguagem (`js/lang.js`)

- **`godot ui=tipo`:** o desenho vira o estilo de um controle da interface. Quatro tipos: `button` (`Button`), `panel` (`PanelContainer` e `Panel`), `progress` (`ProgressBar`) e `separator` (`HSeparator`, ou `VSeparator` quando o `canvas` é mais alto que largo). A pose parada é o primeiro estado (`normal`, `panel`, `background`, `separator`), e cada variante com o nome de um estado vira aquele estado: `hover`, `pressed`, `disabled`, `focus` e `hover_pressed` no botão, `fill` na barra. Uma variante que não é estado fica de fora, com aviso; a barra sem `fill` também avisa.
- **`slice=`** (1, 2 ou 4 números, como no CSS) são as margens que não esticam; **`pad=`**, o espaço até o conteúdo; **`fontc=`**, a cor do texto (no `button` e no `progress`), lida em cada variante; **`stretch=tile|fit`**, repetir em vez de esticar; **`default`**, a peça do tipo no tema; **`name=`**, o nome da variação.
- Avisos: as margens que não deixam meio para esticar (na divisória, só no comprimento), a margem que não é múltiplo do bloco com `art pixel size=N`, `body=`/`root=`/`rig=`/`normal=` com `ui=`, as palavras novas sem `ui=`, e o `ui=` num arquivo com `tileset` (vale o TileSet).

### A exportação (`js/godot.js`, `cli/weasel.js`)

- **`-o botao.tres`** (ou `-f godot`) numa peça com `ui=`: uma imagem e um `StyleBoxTexture` para **cada estado**, de uma vez (`botao.tres`, `botao_hover.tres`…). A imagem é o `canvas` inteiro, transparente em volta, na escala do `-s`; com `art pixel … small`, 1 pixel por bloco, e as margens divididas junto. O `--variant` não vale e o `.tscn` é erro, com mensagens que dizem o que fazer.
- Na divisória, o `StyleBoxTexture` leva as margens do conteúdo que dão a altura da imagem (no Godot, a divisória tem a altura da soma delas), e o tema leva o `separation`.
- **O tema** (`themeText`): o `weasel build` exporta cada peça com `ui=` em `.tres`, sem linha `export`, e grava `assets/_tema.tres`. Em cada tipo, a peça com `default` (ou a primeira, com aviso quando há mais de uma) é o estilo do tipo; todas viram **variações** (`theme_type_variation`) com o nome do arquivo. O estado que falta usa outro (`hover`, `pressed` e `disabled` a pose parada; `hover_pressed` o `pressed`), e a cor do texto também, para o Godot não misturar a cor dele com as do desenho. Sem variante `focus`, o foco é um `StyleBoxEmpty`: o quadro azul do Godot não aparece por cima do desenho. O relatório ganha a linha `✓ tema`.
- **`--contact`** (`js/export.js`, `uiContactCanvas`): a folha de conferência da peça, cada estado em três tamanhos, esticado como o Godot estica (`drawNine`, também com `tile` e `fit`), com as linhas do `slice=` tracejadas e a palavra `Texto` na cor de cada estado.
- **O editor:** com Guias, as linhas do `slice=` aparecem tracejadas; o botão Godot da janela Exportar salva o `.zip` com os estados; o autocompletar conhece os tipos e o `stretch=`. O `--info` mostra o tipo, as margens e os estados.

### Conferido no Godot 4.7.2

Um projeto com o pacote de teste (`test/casos/interface/`) e o tema carregado no `Control` de cima: um botão com foco (o anel por cima), um desligado, um de ligar e desligar ligado, um com o mouse por cima (por um evento de mouse), a variação `Perigo` em escala 2 (margem 24), a divisória deitada e a em pé, a barra em 60% com a cor do texto, o painel do inventário e a variação `Janela` com o meio repetido. O script imprimiu o estilo que cada controle achou no tema, e todos eram os esperados.

![No Godot 4.7.2: os botões nos estados, a variação Perigo, as divisórias, a barra em 60% e os dois painéis](pacote-de-assets/etapa5/godot.png)

O primeiro botão de teste tinha uma faixa de brilho que passava da linha do `slice=`: no botão alto, a parte de baixo dela esticou e virou uma faixa grossa. A folha do `--contact` mostrou o mesmo antes do Godot. Isso virou um "Repare" no guia e uma armadilha na skill: os ornamentos e os brilhos ficam inteiros dentro das margens.

### O que mudou em relação ao planejado

- **`ui=icon` saiu:** um ícone não precisa de estilo; a imagem dele já serve no `TextureRect` e no ícone do botão. No lugar, entraram `progress` e `separator`, que o pacote do teste tinha (barras e divisórias).
- **`texto=` virou `fontc=`,** no jeito do `inkc=` e do `fadec=` (a cor no fim do nome), e lida em cada variante.
- **`pad=` e `stretch=` são novos:** sem `pad=`, um botão com ornamentos grandes ficava com espaço demais em volta do texto (o Godot usa as margens do corte); e esticar deforma padrões e fileiras de pontinhos.
- **O tema se chama `_tema.tres`,** e não `tema.tres`: o `_` é o das saídas do próprio build, como a `_folha.png`, e não esbarra numa peça chamada `tema`.
- **O `focus`:** o Godot o desenha por cima do estado de baixo. A variante `focus` desenha só o anel e apaga o resto com cores `#00000000`; o guia ensina a receita.

### Igual no navegador e na linha de comando

As imagens dos estados saem iguais ao PNG comum em cada um (a mesma média de cor). Entre o navegador e a linha de comando, a média muda menos de 1 ponto, a mesma diferença que o PNG com fundo transparente já tinha; com fundo opaco, as duas batem. Os `.tres` são iguais.

### Testes e guia

- Os casos `interface_botao` (as quatro margens, o `pad=`, os cinco estados e uma variante que não é estado) e `interface_barra` (a barra na pixel art `small`, com `fit`), que conferem os `.tres` e o tema de cada um; e o caso `_interface`: o build do pacote de teste (o relatório, os arquivos e o `_tema.tres`), a folha do `--contact` e as mensagens da linha de comando. O `npm test` passa inteiro (1458 conferidos, 493 exemplos do guia) com os dois casos do fim de linha em LF; os casos de antes saem todos iguais.
- **O guia:** a seção "A interface do jogo" no capítulo 16 (com a folha de conferência como imagem), a referência do `godot`, os capítulos 22 e 23, o README, a ajuda F1 e a ajuda da linha de comando. A skill ensina o `ui=` no pacote, a conferência pelo `--contact`, o `slice=` que estica o que passa da linha e o `focus` por cima.

## Como ficou a pergunta 15 (1.86.1, 28/11/2026)

O `.gitattributes` na raiz, com `* text=auto eol=lf`: todo arquivo de texto sai em LF, em qualquer máquina, mesmo com o `core.autocrlf=true` que o Git para Windows liga sozinho. As imagens e os sons ficam como estão (o git os reconhece como binários).

- **Os arquivos do repositório não mudaram.** No git, todos os arquivos de texto já estavam em LF (1060 de texto, 1022 binários, nenhum em CRLF); só a cópia nesta pasta estava em CRLF (906 arquivos). Por isso, o commit leva só o `.gitattributes` e a versão.
- **Nesta pasta,** os 906 arquivos foram trocados para LF, o que o git faria ao tirá-los de novo, e cada um conferido, byte a byte, contra o que está no git. Depois, um `git add -u` atualizou o registro de tamanho dos arquivos (o git os marcava como mudados só porque o tamanho mudou), sem nada para o commit.
- **Conferido:** um arquivo tirado do git de novo sai em LF, e o `npm test` passa inteiro (1458 conferidos, 493 exemplos do guia) **sem o truque** de converter os dois casos à mão.
- **Noutra máquina com o clone antigo,** os arquivos continuam em CRLF até o git tirá-los de novo. A troca, uma vez só: `git rm --cached -r -q .` e `git reset --hard`, com a pasta sem mudanças (o `reset --hard` desfaz o que não foi para um commit).

## Para decidir

1. **Feito na etapa 1, como recomendado:** a skill em `.claude/skills/weasel/`, no git.
2. **Feito na etapa 1, como recomendado:** o `CLAUDE.md` na raiz.
3. **O pacote do teste:** o pedido do vídeo, porque o Zombie Escape Room não está nesta máquina. Quando ele voltar, a interface dele pode ser o próximo teste.
4. **Decidido em 28/11/2026, como recomendado:** no `build`, um arquivo por peça; as regiões (várias peças num arquivo) ficam para depois, se fizerem falta.
5. **Decidido em 28/11/2026, como recomendado:** a linha `export` entra.
6. **Decidido em 28/11/2026, como recomendado:** o `--dir` grava no disco, só do próprio computador.
7. **Decidido em 28/11/2026, como recomendado:** o `rough=` começa parado, e o `boil=` faz ferver.
8. **Decidido em 28/11/2026, como recomendado:** o `palette strict` confere só as cores.
9. **Feito na etapa 2:** `noise` e `stain`, como recomendado, e também o `speck`, porque o pacote do teste usou grão (o `ruido`, 600 pontos por azulejo). O `wood` ficou para depois (pergunta 16).
10. **Decidido em 28/11/2026, como recomendado:** `StyleBoxTexture` e `Theme`. Os tipos, que estavam "a decidir", ficaram `button`, `panel`, `progress` e `separator` (veja a etapa 5).
11. **Decidido em 28/11/2026:** a nova ordem (consertos, texturas, fluxo, itens pequenos, Godot), já em [Etapas](#etapas).
12. **Decidido em 28/11/2026:** os consertos numa 1.82.1, antes da etapa 2.
13. **Decidido em 28/11/2026, com a nova ordem:** os itens novos (`--art`, `--bg`, os cantos do `rect`, o `join=` e pular cópias no `repeat`) entram neste plano, nas etapas 3 e 4.
14. **A faixa do degradê escuro na pixel art:** deixar como está, ou dar ao `dither=` um jeito de pontilhar também os degradês suaves (por exemplo, `dither=bayer all`, que pontilha tudo o que não é uma cor exata da paleta)? Recomendo a opção nova, sem mudar o `dither=bayer` de hoje, junto da etapa 2 (as texturas, que também são tons suaves). **Feito na etapa 2, como recomendado**, com o nome `dither=full` (um valor só, como `bayer` e `none`).
15. **Decidido em 28/11/2026, como recomendado:** o `.gitattributes`, na 1.86.1 (veja [como ficou](#como-ficou-a-pergunta-15-1861-28112026)).
16. **Decidido em 28/11/2026, como recomendado:** o `wood` entrou na etapa 4.
