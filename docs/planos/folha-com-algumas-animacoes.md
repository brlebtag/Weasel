# Folha com só algumas animações

**Situação:** feito na 1.159.0 (22/12/2026); veja [Como ficou](#como-ficou). Veio dos [moldes prontos](solidos.md#os-moldes-11580): uma pessoa tem 7 animações em 5 direções, e quase nenhum jogo usa todas.

O texto abaixo é a proposta.

## O problema

Tentei exportar só o `andar_down` e o `andar_right` da menina, e não deu:

```
weasel: uma sequência de animações (-a "idle walk*3") vale para gif, webp e vídeo
```

A folha aceita **uma** animação ou **todas**. Para levar duas, hoje é preciso apagar as outras do arquivo.

Testando, achei um caso pior. Na cena do Godot (`.tscn`), o `-a` **é ignorado sem aviso**: sai a folha inteira, até com o nome de uma animação que não existe.

| Comando | Hoje |
|---|---|
| `-f sheet -a andar_down` | certo: só ela |
| `-f sheet -a "andar_down andar_right"` | erro |
| `-f sheet -a andar` | erro: a animação "andar" não existe |
| `-o bicho.tscn -a andar_down` | sai tudo, sem aviso |
| `-o bicho.tscn -a andar` | sai tudo, sem aviso |

## O que muda no Weasel

### 1. A lista, na folha e no Godot

```
weasel menina.weasel -f sheet -a "parado andar" -o menina.png
weasel menina.weasel -a "parado andar" -o godot/menina.tscn
```

- **Vários nomes**, entre aspas, separados por espaço ou vírgula, como já é no GIF.
- **O nome sem a direção vale por todas:** `andar` leva `andar_down`, `andar_right` e as outras. Um nome exato ganha: se existe uma animação `andar`, é ela.
- **A ordem na folha** é a do arquivo, e não a do comando. Assim, trocar a ordem no comando não muda a imagem.
- **Um nome repetido** entra uma vez. `andar*3` dá erro, porque repetir só faz sentido no GIF e no vídeo.
- **Um nome errado** dá erro, com a lista dos que existem.

### 2. O `-a` na cena do Godot

O `.tscn` passa a obedecer ao `-a`. As caixas, os pontos e os eventos das animações que ficam vão junto.

**Isto muda o que sai para quem já usa `-a` com `.tscn`:** hoje ele é ignorado; depois, a cena sai menor. Sem `-a`, nada muda.

Duas coisas precisam de cuidado:

- **As transições** (`trocar()`) para uma animação que ficou de fora não podem ir para a cena.
- **O `rig=bones`** (esqueleto) é outro caminho. Sugiro que ele avise que o `-a` não vale, em vez de ignorar.

### 3. O nome do arquivo

Sem `-o`, a folha se chama `menina_todas.png` ou `menina_andar_down.png`. Com uma lista, sugiro juntar os nomes, como `menina_parado_andar.png`, e usar `menina_escolhidas.png` com mais de três.

## O que se ganha

Medido com a menina, numa folha em 1x, com oito núcleos:

| Folha | Quadros | Tempo | Imagem | Arquivo |
|---|---|---|---|---|
| todas | 320 | 18 s | 2360 × 2234 | 1000 KB |
| só `parado` e `andar` | 120 | 7 s | 1355 × 1234 | 344 KB |

Para medir a segunda, apaguei as outras animações de uma cópia do molde. O recorte também ficou menor (121 × 110, em vez de 129 × 122), porque o pulo e o soco pedem mais espaço.

## O que muda no jogo

Nada nos projetos de hoje. Um personagem novo pode ocupar perto de um terço da memória, conforme o que ele usa.

## O que não recomendo agora

- **Escolher no código** (`godot anims=parado,andar`). Seria bom para o `weasel build`, que não tem linha de comando para cada peça. Mas é palavra nova na linguagem, e o pedido nasceu na linha de comando. Se fizer falta, vira outro plano.
- **Tirar animações da lista** (`-a "all -sentar"`): com poucos nomes, escrever os que ficam é mais claro.
- **A janela Exportar do editor**, que hoje também escolhe uma ou todas. Uma lista de caixinhas é um trabalho de interface à parte.

## Tamanho

Pequeno: **uma versão só**. A parte que monta o pacote do Godot já aceita uma lista de animações por dentro; falta a linha de comando mandar, e conferir as transições. Entram também um teste, o guia ([linha de comando](../guia/22-linha-de-comando.md)), o `--help` e as skills.

## Falta decidir

1. **`andar` vale por todas as direções?** Sugiro que sim. Sem isso, cinco direções são cinco nomes para digitar.
2. **O `.tscn` passa a obedecer ao `-a`?** Sugiro que sim, mesmo mudando o que sai para quem já escrevia `-a` ali: ignorar em silêncio é um defeito.

## Como ficou

Feito na **1.159.0**, com as duas sugestões: `andar` vale por todas as direções, e o `.tscn` obedece ao `-a`.

O que mudou em relação à proposta:

- **O `.tscn` não ignorava o `-a` por descuido:** o guia dizia que a cena leva sempre todas. Agora o guia diz a regra nova.
- **O `rig=bones` também obedece**, em vez de só avisar. O esqueleto já aceitava a lista por dentro.
- **As transições** vão junto quando as duas pontas estão na lista: `-a "walk idle"` leva as peças de `walk` para `idle`.
- **O `--overlay`** (os adesivos) e o `-f godot` seguem a mesma regra.
- **De brinde:** num desenho com `solid`, o GIF e o vídeo pintavam de antemão todas as animações. Agora pintam só as que saem.

Conferido: a folha da menina com `-a "parado andar"` é idêntica, byte a byte, à de uma cópia com as outras animações apagadas, e leva 7 s.
