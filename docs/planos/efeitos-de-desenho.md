# Efeitos de desenho: contorno, dissolver, carimbo, distorção e pontilhismo

**Situação:** ✅ feito, nas versões 1.174.0 a 1.178.0. O que foi feito está em [Como ficou](#como-ficou). Veio da pergunta "tem funcionalidades novas para a parte de desenho? Novos efeitos visuais? Novos estilos visuais?".

O texto até "Falta decidir" é o da proposta. As imagens dele saíram de scripts à parte, usando os desenhos de `exemplos/`.

## Em resumo

| Ideia | Serve para | Resultado | Recomendo? |
|---|---|---|---|
| Contorno da camada | item escolhido, adesivo | limpo; 3 ms | **sim, primeiro** |
| Pincel de carimbo | folhas, correntes, costura, pelos, trilhas | bom; 11 ms para 105 cópias | **sim** |
| Dissolver | morte, teletransporte, magia | bom, depois de um acerto | **sim** |
| Distorção | água, bandeira, calor | boa na água e na bandeira; o calor precisa ser leve | sim |
| Pontilhismo | desenho e filme em nanquim | bonito; 0,2 s numa imagem de 1200 × 960 | sim |

## 1. Contorno da camada

Uma linha por fora de tudo o que a camada pinta. Hoje o `ink=` contorna cada forma, e não dá para contornar o conjunto.

![O Cavaleiro sem o contorno, com um contorno branco grosso e com uma linha amarela afastada; a coruja com dois contornos, como um adesivo](img/desenho_contorno.png)

```
layer heroi outline=6,#ffffff
layer heroi outline=2.5,#ffd23f,3
```

- **Os números:** a espessura, a cor e a folga entre o desenho e a linha.
- **Animado:** `key 6 heroi.outline=4` faz a linha crescer.
- **O personagem inteiro:** um personagem tem várias camadas, e cada uma ganharia a sua linha por dentro. Para uma linha só em volta de tudo, a mesma opção iria também no `finish`: `finish outline=6,#ffffff`.
- **Cuidado:** tudo o que a camada pinta ganha a linha. Na coruja, as estrelas e a lua também ganharam.

## 2. Dissolver

A camada some em pedaços, com a borda acesa. O valor vai de 0 (inteira) a 1 (sumiu).

![O Cavaleiro sumindo em quatro passos, em manchas com a borda laranja](img/desenho_dissolver.png)

![O Cavaleiro sumindo de cima para baixo, com a borda verde-água](img/desenho_dissolver2.png)

```
layer heroi dissolve=0,#ffb347 dissolvesize=30
anim some 12 fps=12 once
key 0 heroi.dissolve=0
key 12 heroi.dissolve=1
```

- **De cima para baixo:** `dissolvedir=down`. Também `up`.
- **O que precisou de acerto:** no primeiro teste, quase tudo sumia já em 0,75, e a borda saía apagada. O sorteio agora é repartido por igual, e em 0,5 some cerca de metade.
- **Como o contorno**, o personagem inteiro pede a opção no `finish`.

## 3. Pincel de carimbo

Uma peça (`def`) repetida ao longo de um traço, virada na direção dele.

![Uma trepadeira com folhas dos dois lados, uma corrente, um bolso com costura, um bicho com pelos e uma trilha de pedras](img/desenho_carimbo.png)

```
def folha
  shape f c=#5f9a4c ink=line : 0,0! 8,-16 26,-18 34,-10! 24,2 10,4
end
stamp folha gap=24 alt vary=0.2 turn=12 taper=0.45 : 30,120 110,60 190,110 270,60 330,90
```

| Opção | O que faz |
|---|---|
| `gap=24` | a distância entre as cópias |
| `alt` | uma de cada lado do traço |
| `vary=0.2` | o tamanho varia até 20% |
| `turn=12` | o giro varia até 12 graus |
| `taper=0.45` | vai diminuindo até o fim |

- **Como funciona:** cada cópia vira um `use`, que o Weasel já sabe pintar. No protótipo, seis linhas `stamp` viraram 105 `use`, e o desenho saiu em PNG e em SVG sem nenhuma outra mudança.
- **O que falta ver:** as cópias nascem na leitura do código. Se o traço se mexe na animação (um osso só no meio dele, um `key` nos pontos), elas não acompanham a curva. Para uma corrente que balança, isso precisa de outra conta.
- **No canto:** onde o traço dobra, duas cópias podem se cruzar (veja os cantos de cima da costura). Fazer um traço por lado evita.

## 4. Distorção

A camada ondula. O movimento fecha o ciclo sozinho.

![Animação: um lago com o reflexo da casa e do barco ondulando, e uma bandeira ao vento presa no mastro](img/desenho_onda.gif)

![O Cavaleiro sem distorção, com o efeito de calor e com uma onda grande, de sonho](img/desenho_calor.png)

```
layer lago wave=water,5,17
layer pano wave=flag,11,120
layer fundo wave=heat,2,40
```

- **Os números:** a força e o comprimento da onda, em unidades do desenho.
- **`flag`:** precisa de um lado preso, o do mastro. Falta decidir como dizer qual.
- **`heat`:** num personagem com contorno, a linha fica tremida, como na imagem. Serve melhor no cenário atrás dele, e fraca.
- **O reflexo do lago:** o protótipo virou a imagem de cabeça para baixo à parte. No Weasel, seria uma palavra a mais, `reflect=170`: a camada mostra, espelhado, o que está acima da linha y=170.
- **Mais lenta:** 50 a 90 ms por quadro num desenho de 800 × 640. Num filme, pesa; no editor, a prévia pode usar uma imagem menor.

## 5. Pontilhismo

Um estilo novo no `art`: a sombra feita só de pontinhos, como nas ilustrações de nanquim.

![A coruja em pontilhismo: contorno cheio, asas com muitos pontos e a barriga quase branca](img/desenho_pontos_coruja.png)

![Um pedaço da cena da noite em pontilhismo: a máscara clara, a luz do poste e a chuva](img/desenho_pontos_noite.png)

```
art stipple size=1 c=#17151c paper=#f7f3e8
```

- **Nome:** `stipple`, "pontilhado" em inglês, como os outros estilos.
- **Na animação:** os pontos ficam parados na tela, e só aparecem ou somem conforme a sombra. Eles não fervem.
- **Cena escura:** a noite precisou de mais claridade para não virar um borrão preto. A gravura já tem o `levels=` para isso, e o pontilhismo teria o mesmo.
- **O tempo:** a primeira versão travou na cena da noite, porque juntava milhares de círculos num desenho só. Pintar ponto a ponto resolveu.

## O que fica para depois

Não têm protótipo:

- **Espalhar numa área:** grama, pedras ou estrelas dentro de uma forma, sem encostar umas nas outras. Usa quase tudo do carimbo.
- **Texto em curva:** para placas e emblemas.
- **Mapa de cores:** o escuro vira uma cor, e o claro, outra.
- **Planta técnica** (*blueprint*) e **guache**, como estilos.

A **simetria** está no plano [Revisão geral](revisao-geral.md).

## No jogo

- **Tudo sai pronto na folha**, como o `glow=` de hoje: nada muda no Godot.
- **O recorte cresce** com o contorno e a distorção, porque eles pintam fora do desenho. O Weasel precisa contar isso no tamanho do quadro.
- **Contorno e dissolver também são feitos no jogo com um shader.** Aí, um só vale para todos os personagens e não ocupa quadros. No ZombieEscapeRoom, com 351 quadros por soldado, o shader é melhor para o item escolhido. O efeito no Weasel serve melhor para um quadro só, ícones, interface e filme.

## No SVG

O carimbo sai como formas. O contorno, o dissolver, a distorção e o pontilhismo trabalham ponto a ponto, e não têm um jeito simples em SVG: o Weasel avisaria e deixaria de fora.

## Ordem sugerida

| Etapa | O quê |
|---|---|
| 1 | `outline=` na camada e no `finish` |
| 2 | `stamp` |
| 3 | `dissolve=` |
| 4 | `art stipple` |
| 5 | `wave=` e `reflect=` |

Cada etapa é uma versão, com um caso de teste, o guia, a referência e a ajuda. O que não usa a palavra nova sai igual.

## Falta decidir

1. Quais fazer, e em que ordem.
2. Os nomes: `outline`, `stamp`, `dissolve`, `wave`, `reflect` e `stipple`. O `outline` já é uma palavra do `art pixel`, com um sentido parecido (o contorno de um bloco).
3. Se o carimbo precisa acompanhar um traço que se mexe já na primeira versão. Sugiro que não.
4. Como dizer o lado preso da bandeira. Sugestão: `wave=flag,11,120,left`.

## Como ficou

O "pode fazer" veio em 22/12/2026, para todas as etapas, com os nomes propostos e na ordem sugerida.

### 1.174.0: o contorno por fora (etapa 1)

- `outline=espessura,cor,folga` na `layer` e no `finish`, animado com `key heroi.outline=` e `key finish.outline=`.
- **No filme,** o `finish outline=` do arquivo do ator também vale: a linha vai em volta do ator.
- **A borda:** a distância conta o quanto cada ponto da beira está coberto, e olha também os vizinhos. Sem isso, a linha saía com degraus e pontinhos.
- **Sombra macia não ganha linha:** só conta o que tem mais de um terço de opacidade.
- **O tempo:** no Cavaleiro (800×640), a pose foi de 6 para 35 ms. Sem a palavra nova, nada muda.

### 1.175.0: o pincel de carimbo (etapa 2)

- `stamp componente gap= [alt] [vary=] [turn=] [taper=] : pontos`. Além do plano: `closed` (traço fechado), `seed=` (outro sorteio), `smooth=`, e as opções do `use` (`scale=`, `bone=`, `opacity=`, os parâmetros).
- Vale dentro de um `def`, sai em SVG e anda com o `--move`. No editor, os pontos são arrastados no desenho.
- As cópias não acompanham um traço que se mexe: com `bone=`, andam todas juntas.

### 1.176.0: dissolver (etapa 3)

- `dissolve=quanto,cor[,cor2]`, `dissolvesize=` e `dissolvedir=` (`down`, `up`, `left`, `right`), na `layer` e no `finish`.
- Em 0,5 some perto de metade: no Cavaleiro, sobram 83%, 57% e 29% em 0,25, 0,5 e 0,75.
- Com um lado, a borda acesa saía três vezes mais larga. Ela agora tem a mesma largura.
- **O tempo:** no Cavaleiro (800×640), de 7 para 16 ms.

### 1.177.0: o pontilhismo (etapa 4)

- `art stipple size= c= paper= levels= seed= boil=`. Os contornos saem inteiros, em separado, como na gravura.
- **O ladrilho dos pontos** ficou quatro vezes maior que o do protótipo: numa área grande e escura, o pequeno se repetia e aparecia uma grade.
- **O quase preto sai liso.** Só com pontos, o preto ficava cinza, com pontinhos claros.
- **O tempo:** no Cavaleiro, 45 ms, como a gravura e a retícula. A primeira imagem leva uns 0,2 s a mais, para montar o ladrilho.

### 1.178.0: a onda e o reflexo (etapa 5)

- `wave=water|flag|heat,força,comprimento[,lado]` e `wavespeed=` na `layer`. A `key` e o `at` mudam a força. Numa animação em `loop`, a onda dá um número inteiro de voltas, e o fim emenda no começo.
- `reflect=altura[,força]`: a camada mostra o que as de trás pintam, de cabeça para baixo. No protótipo, o lago era montado à mão.
- **Limites:** num filme, o reflexo mostra as camadas do cenário, e não os atores. Um reflexo não aparece dentro do outro. No SVG, os dois ficam de fora. No esqueleto do Godot, a camada sai quadro a quadro.
- **O painel de propriedades** ganhou a Onda e o Reflexo. Ele também deixou de apagar o que não mostra: a força do brilho, a segunda cor do dissolver e o lado preso da bandeira sumiam ao mudar outro campo.
- **O tempo:** numa camada de 800×640, a onda leva uns 50 ms, e o reflexo, uns 3 ms.
