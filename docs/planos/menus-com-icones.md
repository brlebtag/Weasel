# Os menus com ícones e os links da Ajuda

**Situação:** feito em 11/12/2026, na versão 1.147.0. Veja "Como ficou" no fim.

1. no menu **Ajuda**, um link para o projeto no GitHub e outro para o guia;
2. ícones nos menus do topo, como o Wombat já tem.

## O que existe hoje

**No Weasel:**

- O menu **Ajuda** tem só dois itens: "Referência da linguagem" (F1) e "Atalhos do teclado" (Shift+F1). Para achar o guia, a pessoa precisa saber que ele está no GitHub.
- Os menus (`js/ui-menu.js`, montados em `js/ui-shell.js`) têm uns 100 itens, só com texto.
- A barra dos arquivos já tem ícones (novo, renomear, excluir, baixar tudo, galeria). Eles são os mesmos desenhos do Wombat: 16×16, feitos de linhas, na cor do texto.

**No Wombat** (o menu dele foi copiado do Weasel, e depois ganhou os ícones):

- cada item tem um `icon: 'nome'`, desenhado à esquerda do texto;
- os 36 ícones ficam numa lista, em `js/studio/menu.js`, cada um com o caminho de um SVG;
- a Ajuda tem "The guide" (o `docs/guide/README.md` no GitHub) e, depois de uma linha, "Wombat 0.44.0 on GitHub".

## O que muda no Weasel

### 1. Os links da Ajuda

```
Ajuda
  Referência da linguagem        F1
  Atalhos do teclado       Shift+F1
  O guia
  ─────────────────────────────────
  Weasel 1.146.0 no GitHub
```

- **"O guia"** abre o `docs/guia/README.md` no GitHub, numa aba nova.
- **"Weasel 1.146.0 no GitHub"** abre a página do projeto. A versão no nome ajuda a ver qual Weasel está aberto.
- Os dois abrem numa aba nova, sem tirar o desenho da tela.
- No modo pasta (`--dir`), os links também vão para o GitHub. O guia não é servido pela pasta.
- Na referência (F1), a frase que lista os menus ganha um link para o guia, como no Wombat.

### 2. Os ícones

- **`js/ui-menu.js`** aceita `icon: 'nome'` em cada item, igual ao Wombat. Um item sem ícone ganha um espaço vazio do mesmo tamanho, para os textos ficarem alinhados.
- **A lista de ícones** fica num arquivo próprio, `js/icones.js`, com o mesmo formato do Wombat. A barra dos arquivos passa a usar a mesma lista, em vez dos SVG escritos no `index.html`.
- **Do Wombat, prontos:** uns 25. Novo, abrir, exemplos, renomear, excluir, baixar, zip, desfazer, refazer, selecionar tudo, as três vistas (código, dividido, design), aproximar, afastar, ajustar à tela, tamanho real, tema (sol, lua, sistema), ajuda, atalhos, guia, link e pasta.
- **Novos, desenhados no mesmo jeito:** os que são só do Weasel. Contei uns 50:
  - **Editar:** recortar, copiar, colar, colar na frente, colar atrás, duplicar;
  - **Objeto:** organizar (4), alinhar (6) e distribuir (2), agrupar, desagrupar, travar, destravar, as operações do caminho (unir, subtrair, interseção, excluir sobreposição), simplificar, traçado de imagem, símbolo, esconder;
  - **Texto:** negrito, itálico, os três alinhamentos, aumentar e diminuir;
  - **Exibir:** réguas, guias, hitboxes, ossos, papel vegetal, trajetória, câmera, linha do tempo, 3D;
  - **Janela:** um por painel (propriedades, amostras, camadas, símbolos, referências, filme, acabamento, sons).
- **Ficam sem ícone** os itens que são uma lista (os exemplos, os arquivos do projeto, os efeitos, as formas do Inserir). Neles, o ícone ficaria repetido e não ajudaria.
- **A marca ✓** (Réguas, Ossos, a vista escolhida) continua onde está hoje. Num item com ícone e ✓, conferir se os dois cabem sem apertar.
- **O menu do botão direito** usa os mesmos itens, então ganha os ícones sem trabalho extra.

**Como conferir os ícones novos:** uma folha com todos, no tamanho do menu (16 px) e ampliada, no tema claro e no escuro. É o mesmo jeito do `--sizes` da 1.145.0. Os ícones podem até ser desenhados num `.weasel` e passados para o caminho do SVG.

## O que muda no jogo

Nada. É só o editor.

## As etapas

1. **Os links da Ajuda** (uma versão pequena): os dois itens, o link na F1, o guia (capítulo 23, a parte dos menus) e o README.
2. **Os ícones** (uma versão): o `icon` no `js/ui-menu.js`, o `js/icones.js` com os do Wombat e os novos, a barra dos arquivos usando a mesma lista, a folha para conferir, e uma imagem nova do menu no guia.

As duas não dependem uma da outra. A 1 pode sair já; a 2 é a maior, por causa dos ~50 desenhos novos.

## Recomendações

1. Copiar o jeito do Wombat: o mesmo `icon: 'nome'` e os mesmos desenhos. Assim os dois irmãos ficam iguais, e um ícone novo de um serve ao outro.
2. Fazer a etapa 1 primeiro: é pouca coisa e já resolve "onde está o guia?".
3. Ícone só onde a figura diz algo; as listas ficam sem.

## O que falta decidir

1. Os nomes dos itens: "O guia" e "Weasel 1.146.0 no GitHub", como no Wombat, ou outros?
2. Ícones em todos os itens com uma figura clara (recomendado), ou só nos mais usados (Arquivo, Editar, Exibir)?
3. A lista de ícones dividida com o Wombat (copiada nos dois projetos), ou cada um com a sua?

## Como ficou (1.147.0)

As duas etapas saíram juntas, numa versão só: as mudanças moram nos mesmos arquivos (`js/ui-shell.js`, `index.html`), e separar não ajudaria ninguém. As decisões seguiram as recomendações.

- **A Ajuda:** "O guia" (o `docs/guia/README.md` no GitHub) e, depois de uma linha, "Weasel 1.147.0 no GitHub", com a versão aberta. Os dois numa aba nova. A F1 ganhou o link do guia; o capítulo 23 e o README contam.
- **Os ícones:** `js/icones.js`, com 105 desenhos, um para cada item com uma figura clara (as listas ficam sem: exemplos, arquivos, efeitos, formas do Inserir, camadas, símbolos). O `js/ui-menu.js` aceita `icon:`, como o Wombat. Conferido: todo nome usado tem desenho, e todo desenho é usado.
- **De onde vêm:** uns 25 do Wombat (novo, abrir, desfazer, as vistas, o zoom, o tema, a ajuda); uns 30 das barras do próprio Weasel (as ferramentas, como a tesoura, a junção e a varinha; as chaves da barra de baixo; os botões de alinhar do painel Propriedades). O resto é novo, no mesmo jeito: colar na frente e atrás, a ordem, agrupar, travar, as operações do caminho (desenhadas com os pontos certos de encontro dos dois círculos), o texto, os painéis da Janela.
- **O ✓ e o ●** passaram para a direita, como no Wombat; o ícone de um item ligado fica na cor de destaque. Os títulos apagados (`head`) acompanham o texto.
- **O menu do botão direito** ganhou os ícones junto, porque usa os mesmos itens.
- **Conferido no navegador do Claude:** a folha com todos os ícones, no claro e no escuro, e os menus Objeto, Exibir e Ajuda.
- **O que ficou de fora:** a barra dos arquivos continua com os SVG escritos no `index.html` (os desenhos são os mesmos da lista); passar para a lista não muda nada na tela.
