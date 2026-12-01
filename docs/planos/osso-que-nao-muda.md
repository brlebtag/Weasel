# O osso que não muda nada: a Vistas em 3D diz por quê

**Situação:** pronto. Os itens 1 e 2 saíram na 1.118.0, e o item 3 na 1.119.0 (01/12/2026; veja "Como ficaram").

**Origem:** pedido seu, depois dos anéis da Vistas em 3D (1.117.0). No soldado, você escolheu um osso, girou pelo anel e a tela não mudou; com outro osso, mudou. Os anéis funcionavam (conferido na cópia do soldado: o `maoE` girado no `shoot_right` mudou a placa de lado e o traço do boneco, e a `key` foi escrita), mas nada na tela dizia por que aquele osso não mexia em nada.

## O problema

Girar um osso não muda o desenho em três casos, e a vista não diz qual é:

1. **O osso não tem peça.** Ele existe para os filhos (um ombro, uma raiz). Girá-lo mexe nos filhos; se os filhos também não têm peça naquela vista, nada aparece. (No soldado, todo osso tem peça: conferido depois, na 1.118.0.)
2. **Numa vista, o osso segue uma `key … view=`.** No soldado, o `expr mira view=down` põe os braços e as mãos em 2D de frente, e a `shoot` usa o `expr mira`. De frente, girar o `maoE` em 3D não muda nada: lá ele segue a pose em 2D. As outras vistas mudam.
3. **As peças do osso estão escondidas nesta animação ou nesta vista.** Uma peça com `hidden` que a animação não mostra, ou que só existe em outra vista (a lanterna de lado, que de costas não aparece).

O posar no desenho já avisa o caso 2 (desde a 1.114.0: `Nesta vista, maoE segue a key … view=down de shoot …`). A Vistas em 3D, não: a barra de baixo diz a profundidade, a linha e, durante o arraste, o valor.

## As propostas

### 1. Ao escolher um osso, a barra diz o que ele mexe

Ao lado do que a barra já diz (a profundidade, a linha), quantas peças seguem o osso em cada vista, e o que isso quer dizer:

```
osso maoE · profundidade 12 (lida nas peças) · linha 82 · peças: de frente 2, de lado 2, de costas 1
osso ombroD · sem peças: mexe nos filhos (antebracoD, maoD, arma: 9 peças)
```

### 2. Durante o arraste, a barra diz onde não muda

Quando o osso segue uma `key … view=` em alguma vista desta animação, a barra diz isso enquanto você arrasta:

```
maoE · pitch 75° (+75) · de frente, segue a key … view=down (o expr mira): lá não muda
```

E, quando nenhuma peça (do osso e dos filhos) aparece em nenhuma vista neste quadro, a barra diz: `nada à mostra segue maoE neste quadro`.

### 3. As peças que seguem o osso acendem nas placas

Como o **Acender o que segue o osso** do Testar ossos, no desenho: com o osso escolhido, o que segue ele fica aceso nas placas, e o resto, apagado. Mostra de um jeito só o que o anel vai mexer. É a parte mais trabalhosa (as placas são pintadas de novo com o realce), e a mais útil para quem está aprendendo o personagem.

## Como ficaram os itens 1 e 2 (1.118.0, 01/12/2026)

- **Decidido, como recomendado:** os itens 1 e 2 juntos, e o 3 depois; as peças de cada vista aparecem sempre (decisão 2: o número de cada vista é a informação, mesmo sem zero).
- **Item 1** ([js/ui-3d.js](../../js/ui-3d.js), `bonePieces` e `piecesText`): com o mouse num osso, a barra ganha as peças dele em cada vista desenhada (as das camadas `view=` da vista; as das camadas sem `view=`, na principal; as camadas `guide` e as cópias dos `turns` ficam de fora). Um osso sem peça diz os filhos e as peças deles; sem peça e sem filhos, que girá-lo não muda o desenho. No soldado, todo osso tem peça (o `maoE`: 4 de frente, 1 de lado, 4 de costas).
- **Item 2** (`dragNotes`): no começo do arraste de um anel, as vistas em que o osso segue uma `key … view=` da animação base, com o `expr` de onde ela veio, e o "nada à mostra" quando nenhuma peça do osso e dos filhos aparece nas vistas neste quadro. A barra repete os avisos enquanto arrasta. Conferido no soldado (o `maoE`, no `shoot_right`): `de frente, segue a key … view=down (o expr mira): lá não muda`, do começo ao fim do arraste; era o caso do osso que "não fazia nada".
- **O que mudou em relação ao planejado:** nada.

## Como ficou o item 3 (1.119.0, 01/12/2026)

- **As placas acendem o osso** ([js/ui-3d.js](../../js/ui-3d.js)): com um osso escolhido, cada placa é pintada como antes, ganha um véu branco e, por cima, é pintada de novo só com o que segue o osso. "O que segue" é a mesma conta do Testar ossos (`A.boneFamily` e `A.followsBone`, agora expostas pelo [js/app.js](../../js/app.js)): o osso, os filhos e os ossos que um `ik` leva, e as formas presas a eles (pelo `bone=`, pelos pontos `@osso`, pelo `bones=`, pelo membro). As placas são pintadas de novo quando o osso escolhido muda (no clique ou pelo cursor do código).
- **A chave Acender o osso**, na barra de cima, ligada no começo; desligada, as placas voltam a ser como antes.
- **Conferido no editor** (o soldado, `shoot_right`, quadro 0): o brilho médio das três placas foi de 54, 52 e 43 para 163, 155 e 161 com o `bracoE` escolhido (o resto atrás do véu), voltou a 53, 52 e 43 com a chave desligada e a 163 de novo com ela ligada. Na tela, o braço esquerdo, o antebraço e a mão ficam acesos, de frente e de lado.
- **O que mudou em relação ao planejado:** nada.

## No Weasel e no jogo

- **Weasel:** só o editor (a Vistas em 3D). O código que ele escreve não muda, nem as imagens.
- **Jogo:** nada muda nos arquivos.

## Ordem sugerida

| # | O quê | Por quê |
|---|---|---|
| 1 | a barra diz as peças de cada vista, e os filhos quando o osso não tem peça | pequeno, e responde a pergunta na hora de escolher |
| 2 | o aviso da `key … view=` e do nada à mostra, durante o arraste | pequeno; é o caso do `maoE` de frente |
| 3 | acender nas placas o que segue o osso | o mais trabalhoso; ajuda a ver de uma vez |

## Recomendações

- Fazer 1 e 2 juntos (são a mesma conta: as peças que seguem o osso em cada vista, e as `key … view=` da animação), e deixar o 3 para depois de ver se a barra basta.

## Para decidir

1. Os itens 1 e 2 juntos, e o 3 depois (recomendado), ou os três de uma vez?
2. Na barra, as peças de cada vista sempre, ou só quando alguma vista tem zero?
