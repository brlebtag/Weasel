# Pintura realista: ver um pedaço, e mais rápido

Proposta de 21/12/2026, vinda do uso: um retrato realista do soldado do ZombieEscapeRoom (Weasel 1.149.0; 1200×2140, cerca de 1,5 MB de texto, camadas com `clip=`, `blur=`, `blend=` e texturas). Em ordem de impacto.

## 1. Renderizar só um pedaço

**O que aconteceu:** para conferir o rosto ampliado, a imagem inteira em `-s 2` levou 72 s. Contornei gerando arquivos à parte, um só com a cabeça e outro só com os braços.

**No Weasel:** `--crop x,y,l,a` no PNG, que pinta só aquela caixa (mais a margem do desfoque), na escala do `-s`. Uma opção para mostrar só algumas camadas também ajudaria.

## 2. As camadas com efeito e muitos traços

**O que aconteceu:** só com a cabeça (800×620), uma versão com `-s 4` passou de 2 minutos. O cabelo tinha cerca de 7000 traços em seis camadas com `shadow=`. O desenho inteiro em `-s 1` levou 54 s, com a conferência rodando junto. Não medi que parte custa mais.

**No Weasel:** medir por camada (um `--profile` com o tempo de cada uma) e, se for o caso, pintar cada camada com efeito só na caixa do que ela tem.

## 3. Sombra de volume pronta

**O que aconteceu:** o volume de cada peça veio de um truque repetido em quase todas: uma camada `clip=peca blur=… blend=multiply` com o contorno da peça desenhado de novo, deslocado para o lado da luz.

**No Weasel:** uma opção na forma, como `inner-shadow=cor,dx,dy,desfoque` (e a de luz), que faz isso sem repetir os pontos.

## No jogo

Nada muda no Godot.

## Como ficou

**Item 1, `--crop` e `--layers` (1.154.0):**

- `--crop x,y,largura,altura`, nas unidades do desenho, no PNG e no JPG (e no `--frames`). No GIF, nas folhas, no SVG e no filme, não.
- O rosto do soldado (330×330) em `-s 2`: 1,6 s, contra 7,6 s da imagem inteira. Em `-s 4`: 4,0 s.
- O pedaço bate com a imagem inteira. Só a borda das formas pode mudar um pouquinho no tom.
- `--layers rosto,olhos` mostra só essas camadas.

**Item 2, o tempo (1.152.0 e 1.154.0):** o `--profile` diz o tempo de cada camada, e cada camada com efeito é pintada só na caixa dela. O soldado inteiro em `-s 1`: 2,6 s de pintura.

**Item 3, o volume (1.156.0):**

- `inshadow=cor,dx,dy,desfoque` e `inlight=`, na forma (`shape`, `ellipse`, `rect`), e não na camada.
- `dx,dy` apontam para onde a sombra ou a luz fica, como no `shadow=` da camada. É o lado do desenho: não gira com o osso.
- A sombra mistura com `multiply`, e a luz, com `screen`. Sai igual no SVG.

## Falta decidir

Nada.
