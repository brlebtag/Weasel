# A pose em 2D sem sobras do 3D

Proposta de 21/12/2026, vinda do uso: o soldado do ZombieEscapeRoom redesenhado do zero (Weasel 1.149.0; 14 animações em três vistas, 351 quadros, 8 variantes). Em ordem de impacto.

## 1. A mão que estica quando só o braço tem `key … view=`

**O que aconteceu:** na `death` de lado, escrevi em 2D (`key 0 view=right bracoD=… antebracoD=…`) e não citei a `maoD`. Ela continuou com a pose calculada pelo 3D, que desfazia o encurtamento do braço em 3D (`shorten=off` na mão). Com o braço já em 2D, sem encurtar, a mão saiu esticada, quase com o dobro do comprimento. Aconteceu também na `run`, na `interact` e na `melee`. Só vi ampliando um quadro; o `--check` não disse nada.

**Como contornei:** `maoD=0,0,0 maoE=0,0,0` na `key 0` de cada vista.

**No Weasel:** quando um osso tem `key … view=` e um filho dele não tem, o filho podia perder a compensação do pai (ficar na pose do desenho, mais o giro próprio), ou o `--check` avisar: "death, vista right: antebracoD está em 2D, e a filha maoD ainda desfaz o encurtamento do 3D (estica até 1,6 vez): escreva maoD=0,0,0 na mesma key".

**Recomendação:** o aviso primeiro, com o número. Mudar a conta altera desenhos que já existem.

## 2. O aviso da camada escondida não vê a `key … show=1`

**O que aconteceu:** as camadas `rolo_frente`, `rolo_costas1`… são `hidden`, e só a `dodge` as mostra (`key 3 rolo_frente.show=1`). Dentro delas há o pé de cabra do estágio 1 (`pe_cabra_costas hidden`), que a variante mostra. Na folha ele aparece certo, mas o `--check` diz em cada uma das 7 variantes que ele "não aparece", com quatro camadas em cada aviso. Os avisos que importavam ficaram no meio.

**No Weasel:** não avisar quando alguma animação mostra a camada com `show=1`. Juntar numa linha só o que se repete em várias variantes também ajudaria.

## 3. A camada que some antes da primeira `key`

**O que aconteceu:** `key 3 frente.show=0` numa animação `once`, sem `key 0`, apagou a camada desde o quadro 0. É a regra escrita no guia, mas os três primeiros quadros saíram vazios, sem aviso.

**No Weasel:** avisar quando um quadro de uma animação sai sem nenhuma forma visível: "dodge_down, quadros 0 a 2: nada aparece (frente.show=0 na key 3 vale desde o começo; ponha frente.show=1 na key 0)". Vale para qualquer causa.

## 4. A emenda do joelho

**O que aconteceu:** duas peças com contorno (coxa e canela) deixam uma linha preta no joelho. Contornei com um círculo sem contorno, da cor da calça, em cima da junta (a `tampa`). Fica bom, mas o raio é achado no olho, e quando a ordem das peças troca a tampa some.

**No Weasel:** uma opção na forma, como `weld=canelaD`, que não pinta o contorno de uma peça por dentro da outra, em qualquer ordem.

## No jogo

Nada muda no Godot: os quatro itens são da escrita e da conferência.

## O que foi decidido

- **Item 1:** só o aviso. A conta nova mudaria desenhos que já existem, e escrever `maoD=0,0,0` resolve.
- **Item 4:** a opção se chama `weld=`. No esqueleto (`rig=bones`) ela não vale, porque cada peça é uma imagem à parte: o Weasel avisa e faz o contorno inteiro de cada uma.

## Como ficou

**1.150.0, os avisos (itens 1 a 3):**

- **A mão que estica:** o aviso diz a animação, a vista, o osso, o quanto estica e o que escrever. A causa é mais estreita do que o plano dizia: só acontece com uma mão que desfaz o encurtamento do braço, por ter `shorten=off` ou um giro 3D só dela. O limite para avisar é 1,15 vez. Medido: nenhum aviso nos 663 desenhos do `npm run corpus`; no soldado, sem os `maoD=0,0,0`, o aviso sai na `run`, `aim`, `walk_aim`, `shoot`, `melee`, `interact`, `push`, `pull` e `death` (até 1,6 vez); e apareceu um caso que ninguém tinha visto, na `attack` de frente da `cobaia` (os antebraços, 1,6 vez).
- **A camada escondida:** a camada que alguma animação mostra com `show=1` não avisa mais. No soldado, os 7 avisos sumiram. Juntar os avisos repetidos de várias variantes não foi feito: sem os falsos, não sobrou nenhum para juntar.
- **O quadro sem nada:** o `--check` avisa dos quadros em que nada aparece e, quando a causa é um `show=0` sem `key` antes, diz qual e o que escrever. As vistas com os mesmos quadros dão um aviso só. Os quadros vazios do fim de uma `once` ficam de fora: é o jeito de um efeito sumir.

**1.151.0, o `weld=` (item 4):**

- `weld=canela` na forma, ou `use coxa bone=coxaD weld=canelaD` (o nome do osso) com componentes: aí vale a peça principal de cada lado, a primeira forma com contorno.
- Cada peça risca só o pedaço do contorno que está fora da outra. Como a conta é a mesma dos dois lados, a ordem das peças pode trocar.
- No soldado, numa cópia sem as tampas e com `weld=` no joelho e no pulso, a linha some, e o contorno de fora fica inteiro (a tampa comia um pedaço dele na perna de trás).
- Vale no PNG, no SVG, na folha de quadros, no editor e nos estilos de arte. As peças precisam se cobrir um pouco e ficar na mesma camada. A sombra de cada peça continua terminando na borda dela.
