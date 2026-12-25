# Mapas de luz: altura, fundo e normal por peça

**Situação:** ✅ feito, nas versões 1.180.0 a 1.184.0 (veja [Como ficou](#como-ficou)). Proposta de 25/12/2026, vinda do projeto GameTests (`luz-pixel/`, pixel art com luz e sombra 3D, Weasel 1.178.1).

## O que aconteceu

Um motor 2D com sombra entre os pixels precisa de quatro imagens por peça, com a mesma silhueta: cor, normal, altura e fundo (a grossura do objeto). Deu para fazer tudo no Weasel, com uma camada por mapa e `--layers cor|nrm|alt|fun` numa exportação cada. Foi preciso contornar quatro coisas:

1. **O `art pixel` troca os tons do degradê pelas cores do desenho.** No mapa de altura, o degradê de `#c6c6c6` a `#000000` virou meia dúzia de degraus, alguns com as cores da `palette` da pedra. Nada avisa. O contorno foi tirar o `art pixel`, exportar 4 vezes maior e pegar 1 ponto de cada 4 com o ffmpeg (`luz-pixel/exportar_weasel.mjs`).
2. **O degradê sem `box` usa as coordenadas do `def` onde a forma está.** Está no guia, mas um tijolo (`use laje … cm=g1`) dentro do muro pega o degradê inteiro no lugar errado. O muro precisou de um segundo componente só para a altura.
3. **O cilindro foi feito com 32 tiras** (`def cil` em `luz-pixel/weasel/tema.weasel`), porque a altura da frente segue a curva da base.
4. **Uma exportação por mapa:** 42 chamadas para 10 peças, com um script à parte.

O `--normal` de hoje deduz o relevo do desenho. Para esta luz, a normal precisa ser a da peça (frente, tampo, lado).

## O que mudaria no Weasel

1. `art pixel colors=free` (ou um nome melhor): cada bloco fica com a cor do ponto do meio, sem reduzir a paleta. E um aviso do `--check` quando o `art pixel` achata um `gradient`.
2. `--layers cor,nrm,alt --split`: um PNG por camada numa chamada só (`peca_cor.png`, `peca_nrm.png`…), e o mesmo no `build`.
3. No `layer … solid`, que já tem o volume de verdade: `--maps normal,height,depth` grava os mapas exatos ao lado da folha. Seria o maior ganho: a peça seria desenhada uma vez só, e as tiras e os degradês de altura sumiriam.
4. `gradient … space=canvas`, para o degradê não mudar dentro de um componente.

**No jogo (Godot):** o normal map já entra; a altura e o fundo pedem um shader próprio de sombra.

## Recomendações

- Começar pelo 1 e pelo 2, que são pequenos. O 3 é o que mais economiza trabalho.

## O que falta decidir

1. A escala da altura no cinza (aqui: 2 tons por unidade, e a câmera a 45 graus).
2. Se o `solid` consegue dar o fundo (a distância até a parte de trás) sem ficar bem mais lento.

## Como ficou

O "pode fazer" veio em 25/12/2026, para os quatro itens. Cada um é uma versão.

### 1.180.0: o `art pixel` que guarda os tons (item 1)

- **`art pixel palette=free`**, em vez de uma opção nova `colors=`: a `palette=` já dizia de onde vêm as cores. Cada bloco leva a cor do ponto do meio dele.
- **O aviso do `--check`** só sai quando o degradê ganha a cor de **outra peça**, o caso que ninguém espera. Um degradê que vira faixas das cores dele é o normal da pixel art. Conferido em 223 desenhos: nenhum aviso à toa.

### 1.181.0: um arquivo por camada (item 2)

- **`--split`**: com `--layers cor,nrm,alt`, saem `x_cor.png`, `x_nrm.png` e `x_alt.png`, do mesmo tamanho. Na linha `export` do pacote: `layers=cor,nrm,alt split`.
- **A camada com `hidden` sai quando está na lista.** Assim o desenho mostra só a cor, e os mapas ficam guardados no mesmo arquivo.
- **Conferido com o GameTests:** `art pixel size=4 palette=free`, `--split` e `-s 0.25` (1 ponto por bloco) deram, no pilar e na parede, os mesmos quatro mapas do script com o ffmpeg, ponto a ponto. O script de 42 chamadas vira uma chamada por peça.

### 1.182.0: o degradê preso ao canvas (item 4)

- **`gradient … canvas`**, uma palavra solta como o `box`, em vez de `space=canvas`. Os pontos são os do canvas para todas as cópias do componente, e o degradê não anda com o osso. Vale também no SVG e no texto.
- No painel do gradiente do editor, uma caixa `canvas` ao lado do `box`: ligar e desligar refaz os pontos, e a forma continua igual.

### 1.183.0: os mapas exatos dos sólidos (item 3)

- **`--maps normal,height,depth`**, num desenho com `layer … solid`, no PNG, na sprite sheet, no `-f godot` e na cena. Na linha `export`: `maps=` e `range=`.
- **A escala do cinza** (faltava decidir): o branco vale o lado maior do canvas, e a linha de comando escreve quanto é. O `--maps-range` escolhe outro número, igual para todas as peças do jogo. Os 2 tons por unidade do GameTests são `--maps-range 127.5`, em unidades do desenho.
- **O fundo não ficou lento** (faltava decidir). O protótipo mediu, numa pose de personagem com 4 vezes o tamanho: a cor leva 2,6 s, e os três mapas juntos, 1,2 s, porque eles não calculam a sombra.
- **O `depth` é medido deitado**, como o chão, e não na direção do olhar: é a conta do GameTests. Com a câmera reta, dá no mesmo.
- **Conferido com a conta exata** de uma esfera e de um cilindro visto a 45 graus, num canvas de 100 unidades: a normal erra até 0,5 tom, a altura até 0,45 unidade e a grossura até 0,83. O teste `_mapas` guarda essa conferência.
- **Diferença para o GameTests:** a `normal` sai no jeito do Godot, vista da tela (x para a direita, y para cima, z para quem olha). O GameTests usa a normal do mundo; o shader dele precisa girar a nossa pelo ângulo da câmera, ou continuar com a camada desenhada.
- **Não vale** para tileset nem `--rig`.

### 1.184.0: os mapas na janela Exportar

- Num desenho com sólidos, o PNG, a Sprite sheet e o Godot ganharam a caixa **Mapas do volume**: Normal, Altura, Grossura, quanto vale o branco e qual imagem aparece na prévia.

### Conferido no Godot 4.7.2

- **A normal:** uma esfera branca com uma luz da esquerda, da direita, de cima e de baixo, e também espelhada (`flip_h`). A foto do Godot difere da conta exata em até 1 tom de 255. Com a normal deduzida do desenho, a diferença média é de uns 50 tons.
- **A altura e a grossura:** num shader, o Godot lê os três mapas do barril iguais ao arquivo, ponto por ponto. Com eles, um shader de teste fez a tocha iluminar o barril e a sombra dele cair no chão, para o lado oposto da luz.
