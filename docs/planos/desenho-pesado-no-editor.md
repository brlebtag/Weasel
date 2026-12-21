# O desenho pesado que trava o editor

Proposta de 21/12/2026, vinda do uso: o soldado realista do ZombieEscapeRoom (`arte/personagens/soldado/conceito/soldado_realista.weasel`) travou o navegador do usuário. Medido na 1.151.0. Este plano responde ao item 2 de [pintura-realista.md](pintura-realista.md), que ainda não tinha medida.

## O desenho

1200×2140, 1,5 MB de texto, 14.994 linhas, 584 camadas (280 com `blur=`, 490 com `clip=`, 473 com `blend=`, 38 com `shadow=`) e 13.006 `stroke`. Desses, **12.446 têm `taper=` e `opacity=` menor que 1**: o cabelo, a barba, os pelos e as dobras do pano.

Ler o código não é o problema: 0,13 a 0,17 s.

## A causa

**1. Cada traço afinado e transparente usa uma tela do tamanho da imagem.** Em `js/geom.js`, `drawVar` limpa uma tela inteira, pinta o traço nela e copia a tela inteira de volta. São 12.446 telas inteiras por pintura, e o custo cresce com o zoom. O filme já não faz isso: usa o `drawVarTight`, com a tela do tamanho do traço (item 4 de [desempenho.md](desempenho.md)). Fora do filme, o `tight` chega desligado (`!!FILM`, em `js/scene.js`).

**2. Cada camada com efeito também.** `drawFxLayer` só usa a tela do tamanho do desenho dela (`paintBox`) no filme.

**3. O editor pinta tudo de novo, na página, a cada gesto.** `draw()`, em `js/app.js`, chama o `renderImage` da imagem inteira e espera. Mover o cursor no código, digitar uma tecla ou girar a roda do mouse fez uma pintura inteira cada um. Vários giros da roda enfileiram várias pinturas, e a página não responde até a última.

**4. O zoom pinta também o que está fora da tela.** Com acabamento (`finish` com `bloom`, `vignette` ou `grain`), a imagem sai inteira na escala do zoom, até 4 vezes: 4800×8560 pontos neste desenho.

## As medidas

O teste (numa cópia, fora do repositório) só trocou `FILM` por `FILM || ligado` nas chamadas do `drawVar` e no `scratchBox` do `drawFxLayer`.

**Linha de comando**, tempo de pintura:

| Escala | Hoje | Só o traço justo (item 1) | Traço e camada justos (itens 1 e 2) |
|---|---|---|---|
| 0,4 (480×856) | 9,1 s | 2,0 s | 1,6 s |
| 1 (1200×2140) | 53,5 s | 8,2 s | 6,0 s |

**Navegador** (painel de navegador do app do Claude, à vista, `devicePixelRatio` 1,5), uma pintura:

| Escala | Hoje | Itens 1 e 2 |
|---|---|---|
| 0,4 | 0,8 a 1,1 s | 0,7 a 0,8 s |
| 0,63 (perto da altura de uma janela comum) | 1,2 a 1,5 s | 0,8 a 0,9 s |
| 0,8 | 2,1 s | 0,9 s |
| 1,5 | 8,4 s | 1,6 s |
| 2,5 | 12,6 s | não medido |
| 3 | não medido | 4,4 s |

As linhas 0,63 e 2,5 contam só o script; as outras esperam a imagem ficar pronta.

**No editor aberto**, com a área do desenho bem pequena (imagem de 324×578): colar o desenho 2,3 s, mover o cursor 1,2 s, uma tecla 1,3 s, cada giro da roda 0,9 s. Uma pintura por gesto.

**O que sobra depois dos itens 1 e 2** (escala 0,63, só o script): 0,7 s dos traços e 0,1 s de todo o resto.

**A imagem muda?** Quase nada. Na escala 1, com os itens 1 e 2, mudam 3.665 de 2.568.000 pontos (0,14%), no máximo 16 níveis de 255; só com o item 1, 168 pontos, também até 16. É mais que os 4 níveis aceitos no filme, então vale olhar onde estão os pontos de 16.

**O que não reproduzi:** a aba não caiu aqui, só ficou parada durante cada pintura. Não sei em que gesto travou para o usuário. Os suspeitos são o zoom e vários gestos seguidos, pelas contas acima.

## O que muda no Weasel, em ordem

### 1. O traço justo fora do filme

Ligar o `drawVarTight` sempre. É a mudança menor e a de maior ganho: 53,5 → 8,2 s na linha de comando. Também acelera PNG, GIF, folha e Godot de qualquer desenho com traço afinado transparente.

### 2. A camada com efeito do tamanho do desenho dela

Usar o `paintBox` do `drawFxLayer` também no desenho parado e nas animações. Atenção à luz: o lugar da tela pequena (`PLACE`) só é guardado no filme, e uma cena com `light` precisa dele. O meu teste não tinha luz.

### 3. Mover e dar zoom sem pintar de novo

- Guardar a última imagem pronta. Mover o cursor e arrastar a vista só copiam essa imagem e pintam as alças por cima.
- Na roda do mouse, esticar a imagem guardada na hora e pintar a nítida quando a roda parar (o `ui-compare.js` já faz isso, com 160 ms).
- Uma pintura por quadro da tela: pedidos seguidos viram um só.

A imagem guardada vale enquanto não mudarem o código, o quadro, a animação, a variante e as chaves de Exibir.

### 4. Pintar só o que aparece

Com zoom, passar ao `renderImage` só o pedaço à vista, com folga para o desfoque. O `rect=` dele já existe. O `bloom`, a `vignette` e o `grain` são calculados pelo tamanho da imagem, então precisam receber o tamanho inteiro. A mesma peça dá o `--crop` do plano [pintura-realista.md](pintura-realista.md).

### 5. O modo desenho pesado

Quando uma pintura passar de um limite (sugestão: 300 ms):

- enquanto se digita, arrasta ou dá zoom, mostrar a imagem guardada ou uma em escala menor, e a nítida depois de uma pausa;
- pintar a nítida no `js/worker.js`, que já faz a exportação e as miniaturas, com a página livre; um pedido novo abandona o anterior;
- avisar na barra: "desenho pesado: 1,5 s por pintura".

### 6. Abrir sem ficar preso

Sem `--dir`, o editor guarda os arquivos e o último aberto no navegador (`saveWorkspace`). Pelo código, um desenho que trava volta a abrir sozinho na próxima visita; não testei. Proposta: marcar "abrindo" antes da primeira pintura e apagar a marca depois. Se a marca estiver lá na abertura, mostrar o código sem pintar, com um botão **Pintar assim mesmo**.

### 7. O `--check` diz o que pesa

Um aviso com o número e o conserto, por exemplo: "12.446 traços com `taper=` e `opacity=`: cada um é pintado numa tela à parte". Depois do item 1, talvez não precise. Um `--profile`, com o tempo de cada camada, serve para qualquer desenho.

### 8. O traço afinado como uma forma só

Depois dos itens 1 e 2, quase todo o tempo é dos traços. Hoje um traço afinado são vários trechos sobrepostos, e é por isso que a transparência pede uma tela à parte. Pintado como um contorno fechado e cheio, ele não se sobrepõe e não precisa de tela nenhuma. Falta medir, e as curvas fechadas demais precisam de cuidado. As bordas mudam um pouco em todos os desenhos.

## Recomendações

- Fazer 1 e 2 primeiro, juntos: são pequenos, e o código já existe e já roda no filme.
- Depois o 3, que resolve a sensação de travado em qualquer desenho, e o 6, para ninguém ficar preso.
- Os itens 4 e 5 só se ainda incomodar. O 8 por último, com medida antes.
- Guardar um desenho pesado nos testes (o soldado, ou um feito com `repeat` e `rand`), com um limite de tempo folgado.

## No jogo

Nada muda no Godot. As folhas exportadas podem mudar em alguns pontos de borda, só nos desenhos com traço afinado transparente ou camada com efeito.

## O que foi decidido

- Os itens 1, 2, 3 e 6 foram feitos. Os itens 4, 5, 7 e 8 esperam: só valem se ainda incomodar.
- **Itens 1 e 2:** para tudo, e não só no editor, para as duas imagens continuarem iguais.
- **Item 6:** a pergunta só aparece depois de uma abertura que travou.

## Como ficou

**1.152.0, as telas do tamanho do desenho (itens 1 e 2):**

- O traço afinado transparente e a camada com efeito usam uma tela do tamanho deles, como no filme. Vale no editor, no PNG, no GIF, nas folhas e no Godot.
- O soldado realista na linha de comando, com o tempo de abrir e gravar: de 9,2 s para 2,6 s na escala 0,4. Na escala 1, 6,1 s (o plano mediu 53,5 s de pintura antes).
- **A luz:** o mapa de luz continua do quadro inteiro, e cada tela pequena lê o pedaço dela.
- **A imagem:** de 592 desenhos do repositório, 9 mudaram, em 1 a 4 pontos cada, no máximo 2 níveis de 255. Nenhuma referência dos testes precisou mudar.
- O teste `_pesado` pinta 3000 traços e falha se passar de 6 s (antes levava 15 s; agora, menos de 1 s).

**1.153.0, o editor (itens 3 e 6):**

- A imagem guardada só existe quando a pintura passa de 40 ms. Um desenho leve é pintado a cada gesto, como antes.
- Medido no soldado, numa área pequena (384×884): cada giro da roda, de 20 a 48 ms, e uma pintura no fim; mover o cursor, nenhuma pintura; quatro teclas, uma pintura. A imagem guardada saiu igual à nova, ponto por ponto.
- A marca da pintura que não terminou fica no navegador com o nome do arquivo. Fechar ou recarregar do jeito normal tira a marca.
- **Não entrou:** o filme, que continua pintando a cada gesto. Cada tecla ainda refaz os painéis e a leitura do código (uns 0,4 s no soldado).

## Falta decidir

- O item 5 (o modo pesado), se os itens feitos não bastarem: o limite, e se ele se desliga em Exibir.
