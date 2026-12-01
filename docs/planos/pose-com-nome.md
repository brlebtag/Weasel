# Pose com nome: a mesma pose em várias animações, escrita uma vez

**Situação:** pronto, na 1.113.0 (01/12/2026; veja "Como ficou"), com o `expr`.

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao passar a mira do soldado para a `key … view=down` (1.112.0). Deu certo: as três animações de frente escritas à mão saíram, e a vista de frente ganhou o que elas deixavam de fora (a cabeça, o coice do tronco, as pernas do andar). O `--compare -a aim --frame 1 --joints maoD,maoE` conferiu as três vistas das três animações em três comandos, sem script: de frente, as mãos a 24 px e na mesma altura (mão, arma, mão); de lado, a 13; de costas, a 3. Só sobrou uma repetição.

## O problema

A pose da mira é a mesma em `aim`, `walk_aim` e `shoot`, e está escrita três vezes, nas duas formas:

```
key 0 … bracoD.pitch=100 bracoD.yaw=40 antebracoD.pitch=0 maoD.pitch=-10 bracoE.pitch=98 bracoE.yaw=-50 antebracoE.pitch=8 pistola.show=1
key 0 view=down bracoD=0,0,-48 antebracoD=0,0,-50,0.4 maoD=0,0,98,2.5 arma=14,-16 bracoE=0,0,48 antebracoE=0,0,50,0.4 maoE=0,0,-98,2.5
```

São 6 linhas iguais de 9 ossos cada. Ao acertar a pose (foram 15 tentativas para a frente), cada mudança teve de ser copiada nas três. O `expr` guarda uma pose com nome, mas é para o desenho parado (a expressão do rosto), e uma `key` não o usa.

## A proposta

- **`pose mira bracoD.pitch=100 … pistola.show=1`** e **`pose mira view=down bracoD=0,0,-48 …`**, fora de uma `anim`: uma pose com nome, com as duas partes (o 3D e a de cada vista).
- **`key 0 pose=mira`** numa animação: entra como se as linhas da pose estivessem escritas ali; o resto da linha vale por cima (`key 0 pose=mira cabeca.pitch=-4`). Com `view=`, a parte da vista entra como a `key … view=` de hoje.
- **O `--key "pose=mira"`** também, para tentar uma pose guardada numa animação.
- **Ou:** deixar a `key` usar um `expr` (`key 0 expr=mira`), e o `expr` aceitar `osso.pitch=` e `view=`. Menos palavras novas, mas o `expr` hoje é do desenho parado, e mistura duas ideias.

## Conferido nesta conversa (01/12/2026), antes de decidir

- **O problema confere:** a pose da mira está nas três animações, nas duas formas (a do 3D e a `key … view=down`), e uma tentativa de pose muda seis linhas.
- **O `expr` já é quase a pose com nome.** A referência diz: "a pose de alguns ossos e o jeito de algumas formas, como numa `key`, mas sem o número do quadro". Ele já aceita `osso=dx,dy,giro`, `forma.show=` e o giro 3D (`osso.pitch=`, `osso.yaw=`): a primeira linha da mira cabe nele, igual. O que falta:
  - a parte de uma vista (`expr mira view=down bracoD=0,0,-48 …`);
  - mais de uma linha com o mesmo nome (hoje, a segunda dá `expressão "mira" já existe`): uma sem `view=` e uma por vista;
  - a `key` usar o `expr` (`key 0 expr=mira`), e o `--key "expr=mira"`.
- **A palavra `pose` já tem dono:** é o nome da pose parada (`only=pose` numa camada ou caixa, e uma `anim pose` dá o aviso `"pose" já é o nome da pose parada`). Uma linha `pose mira` misturaria as duas ideias: `only=pose` não teria nada a ver com `pose mira`.
- **O `expr` dá de graça a conferência:** `--expr mira` já desenha a pose parada com a expressão, e o `--compare` e o `--joints` podem usá-la.
- **O cuidado com o `expr`:** no filme, a expressão vale por cima da animação do ator (`ator.expr=`), e manda nos ossos que cita. Na `key`, ela entraria como as linhas escritas naquele quadro. São usos diferentes da mesma pose, e os dois fazem sentido. A parte `view=` só vale na `key` de uma animação das vistas; num filme, o Weasel avisa que ela não é usada.
- **Um nome de osso:** `key 0 expr=mira` (ou `pose=mira`) briga com um osso chamado `expr` (ou `pose`), que hoje vale. Regra para o que existe não mudar: com um osso desse nome, a palavra é o osso, e um aviso diz.
- **Recomendação:** o `expr` (decisão 1), com as três coisas que faltam, e sem uma expressão usar outra (decisão 2), como o plano recomenda. São menos palavras novas, e o `--expr` passa a servir para conferir a pose.

## Como ficou (1.113.0, 01/12/2026)

- **Decidido, como recomendado:** o `expr` (decisão 1), sem uma expressão usar outra (decisão 2).
- **O `expr`** ([js/lang.js](../../js/lang.js)): `expr mira view=down bracoD=0,0,-48 …` é a parte de uma vista. Uma linha sem `view=` e uma por vista podem ter o mesmo nome; duas sem `view=` continuam dando `expressão "mira" já existe`, e duas da mesma vista dão erro. Na parte de uma vista, só a pose dos ossos (uma propriedade dá aviso). Cada linha vira uma parte da expressão; o filme e o `--expr` usam a sem `view=`, como antes.
- **A `key expr=mira`:** as partes da expressão entram naquele quadro como se estivessem escritas ali (a sem `view=` nas tracks da animação, as de cada vista como uma `key … view=`), com o `ease=` da linha; o resto da linha vale por cima. A expressão vem antes da `anim` (senão, erro dizendo isso). Uma `key … view=` com `expr=` dá aviso. Com um osso chamado `expr`, `expr=` é o osso, como antes, com aviso.
- **O `--key "expr=mira"`** vale sem nada novo (o `--key` é uma linha `key`): no soldado, `--compare -a melee --key "expr=mira" --joints maoD,maoE` põe a mira no golpe, nas três vistas.
- **No soldado** (uma cópia, `.claude/prototipos/avisos/pose_expr.js`): a pose da mira, escrita três vezes, virou duas linhas `expr mira` e `key 0 expr=mira` nas três animações; as nove animações das vistas (51 quadros) saem iguais, ponto a ponto.
- **O que mudou em relação ao planejado:** o `expr` no lugar da palavra `pose`, e a regra do osso de mesmo nome.
- **O teste:** o caso novo `expr_key` (a pose do golpe com nome, em duas animações, uma com o resto da linha por cima) e, no `_pose`, o golpe com `expr=` igual ao escrito (12 de 12 quadros), os seis avisos, o osso chamado `expr` e o `--key "expr=nada"`.

## No Weasel e no jogo

- **Weasel:** uma palavra nova (`pose`) e uma opção na `key`. O que existe não muda.
- **Jogo:** a mira do soldado fica com a pose escrita uma vez; as três animações, com `key 0 pose=mira` e o que cada uma muda (o coice, as pernas).

## Para decidir

1. `pose` nova ou o `expr` na `key`? Depois da conferência, recomendo o `expr`: ele já guarda a pose do 3D, e `pose` já é o nome da pose parada.
2. Uma pose pode usar outra (`pose mira_baixa pose=mira bracoD.pitch=80`)? Recomendo não, no começo.
