# A forma recortada sai do lugar na ordem, e a folha das variantes de um objeto parado

**Situação:** feito na 1.124.0 (01/12/2026): o aviso da ordem do `clip=` e a mensagem do `--contact` (veja "Como ficou").

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao desenhar as peças de puzzle da
primeira sala (`arte/cenarios/celas/objetos/`). São sete objetos, como a porta pesada que desce, a
placa de pressão e os painéis com luzes. Saíram com o caminho de sempre: `variant` como adesivo,
animações com ossos e `pack=tight`, conferidos com o `--godot-check`. Duas coisas, porém, deram
trabalho.

## O problema

1. **Uma forma com `clip=` é pintada logo depois da forma que a recorta, e não na linha dela.**
   - Na porta pesada, as formas eram:
     - o vão escuro (`rect vao`);
     - o chão do vão (`rect vao_chao`, na linha seguinte);
     - a folha de aço, recortada no vão (`rect chapa … clip=vao bone=folha`, com as ripas e a faixa de perigo, também `clip=vao`, nas linhas de baixo).
   - Com a porta fechada, a faixa de perigo sumia: o chão do vão ficava por cima dela.
   - O `--at` mostrou a ordem: o `vao_chao`, da linha 32, por cima da `faixa`, da linha 39.

   O caso mínimo:

   ```weasel
   canvas 100 60 bg=none
   layer a
   rect base 0,0 100,60 c=#202020
   rect meio 0,30 100,30 c=#2060ff
   rect recortada 0,20 100,30 c=#ff2020 clip=base
   ```

   `--at 50,40` diz "linha 4: rect meio" por cima de "linha 5: rect recortada". Sem o `clip=`, a
   linha 5 fica por cima, como a skill e o guia ensinam ("dentro de cada camada, a forma de baixo
   fica por cima").

   Parece que as recortadas são pintadas junto com a base, logo depois dela. Faz sentido para a
   sombra de uma peça, que vem logo em seguida, e por isso o soldado nunca mostrou o problema. Mas
   nada avisa, e o guia não diz.
2. **A folha das variantes não sai num desenho sem animação.** Com
   `painel_posto.weasel --contact --variant all -o v.png`, a resposta foi "o desenho não tem
   animações (anim/key): a folha de conferência mostra os quadros delas".
   - Para ver o painel com cada luz acesa, foi preciso `--variant all -o painel.png`, que grava um arquivo por variante, e ler um por um.
   - A skill sugere o `--contact --variant all` para comparar as variantes, mas só funciona num personagem com animação.

## A proposta

1. **A ordem do `clip=`:**
   - ou a forma recortada fica na ordem da linha dela (recortada pela base, mas pintada onde está escrita), o que muda desenhos de hoje;
   - ou o `--check` avisa quando uma forma sem o recorte, entre a base e a recortada, pinta por cima da recortada, e diz a linha. Por exemplo: "a linha 32 (`vao_chao`) fica por cima da `faixa` (linha 39): o que é recortado em `vao` é pintado logo depois dele";
   - e o guia (capítulo 4, `clip=`) e a skill dizem a regra.
2. **A folha das variantes de um desenho parado:** o `--contact --variant all` sem animação mostra a
   pose parada de cada variante, lado a lado, com o nome, como a folha de um pacote.

## Conferido nesta conversa (01/12/2026)

- O caso mínimo acima, com o Weasel 1.122.0: com `clip=base`, `--at 50,40` lista `meio` por cima da
  `recortada`; sem o `clip=`, a `solta` por cima da `meio`.
- Na porta pesada, tirar o `vao_chao` resolveu (o vão escuro basta).

## Analisado no Weasel (01/12/2026)

- **Item 1, a ordem do `clip=`: é de propósito, e o guia diz.**
  - Com `clip=base` numa forma, a base pinta o preenchimento, depois as formas recortadas nela (na ordem do arquivo) e o contorno da base por cima ([js/lang.js](../../js/lang.js), `linkClip`). Por isso a recortada vai junto com a base: o contorno da base tem de ficar por cima dela.
  - O capítulo 4 diz a regra, no "Cuidado" de "Recortar numa forma, na mesma camada": "A forma recortada é pintada logo depois da base, onde quer que a linha dela esteja na camada". Quem não diz é a skill: as duas linhas sobre `clip=peca` falam do contorno por cima, mas não da ordem.
  - Mudar a ordem mudaria a regra do contorno (ele teria de ficar por cima de uma forma pintada depois). Fica como está.
- **O aviso cabe, e não pega nenhum desenho de hoje.** Um protótipo (em `.claude/prototipos/recorte-ordem/medida.js`) faz a conta: uma forma escrita entre a base e a recortada, na mesma camada, sem ser recortada na mesma base, cuja caixa cruza a parte da recortada que fica dentro da base, na pose parada.
  - O caso mínimo do plano dá o aviso.
  - Nos 637 desenhos do repositório (`npm run corpus`), as 24 recortadas não têm nenhuma forma no meio: ninguém ganha o aviso.
  - Nos sete objetos das celas (numa cópia), também nada: a porta já foi corrigida (o `vao_chao` saiu).
  - Recomendação: o aviso, no texto do plano: "a linha 4 (`rect meio`) fica por cima da `recortada` (linha 5): o que é recortado em `base` é pintado logo depois dela (linha 3). Ponha a linha 4 antes da base, ou recorte-a também em `base`". Ele sai na linha da forma do meio. E uma frase na skill, junto do `clip=peca`.
- **Item 2, a folha das variantes de um desenho parado, já existe:** `--vary variant=all` faz o desenho uma vez por variante, lado a lado, com o nome embaixo. No `painel_posto.weasel` (numa cópia), saíram `normal`, `cela` e `energia` numa imagem de 432×172.
  - O que falta é o `--contact` apontar para ele. Hoje o erro diz só "o desenho não tem animações (anim/key)…". Recomendação: a mensagem acrescenta "para ver as variantes lado a lado, use --vary variant=all".
  - A skill global também precisa dizer isso: ela ensina o `--contact --variant all` como a folha das variantes, e ele só vale com animação.

## No Weasel e no jogo

- **Weasel:** um aviso (ou a ordem nova) e uma linha no guia; a folha das variantes paradas.
- **Jogo:** as peças com partes que correm por dentro de um vão (portas, gavetas, a tela de um
  monitor) saem como estão escritas, e os objetos com estados se conferem numa imagem só.

## Para decidir

1. Mudar a ordem do `clip=` ou só avisar? Recomendo avisar: mudar a ordem mexe no que já existe
   (todos os personagens usam `clip=` nas sombras). **Depois da análise:** avisar. A ordem é a regra do contorno por cima, e o aviso não pega nenhum dos 637 desenhos do repositório.
2. A folha das variantes paradas no `--contact` ou num comando novo? Recomendo o `--contact`: é
   onde se procura. **Depois da análise:** nenhum dos dois. O `--vary variant=all` já faz essa folha; o `--contact` só passa a apontar para ele.

## Como ficou (1.124.0, 01/12/2026)

- **O aviso da ordem do `clip=`:**
  - A conta é o `W.scene.clipOrder`, em [js/scene.js](../../js/scene.js). Uma forma escrita entre a base e a recortada, na mesma camada, que não é recortada na mesma base, cuja caixa cruza a parte da recortada que fica dentro da base, na pose parada.
  - O aviso entra junto dos avisos do que não aparece, em [cli/avisos.js](../../cli/avisos.js) (o `--check`, o `--info`, o corpus e o conferidor do guia).
  - Ele sai na linha da forma do meio, com as recortadas que ela cobre e o que fazer: "a forma "vao_chao" fica por cima de "folha" (linha 14) e "faixa" (linha 15), que vêm depois dela no arquivo: …". As cópias de um `repeat` dão um aviso só.
  - O resumo do `npm run corpus` ganhou a conta "da ordem do clip=". Nos desenhos do repositório, só o caso novo ([test/casos/recorte_ordem.weasel](../../test/casos/recorte_ordem.weasel), a porta com o chão do vão) avisa.
- **A ordem não mudou:** a recortada continua logo depois da base, com o contorno da base por cima.
- **A folha das variantes paradas:** o `--contact` num desenho sem animação, com variantes, diz "Para ver as variantes lado a lado, use --vary variant=all".
- **O guia e a skill:**
  - o capítulo 4 diz que o `--check` avisa;
  - a referência e o capítulo 22 também mudaram;
  - a skill do repositório ganhou a ordem do `clip=` e a linha do `--vary variant=all`.
- **Diferente do planejado:** a ordem ficou (como recomendado), e a folha das variantes paradas não foi feita, porque o `--vary variant=all` já fazia.
