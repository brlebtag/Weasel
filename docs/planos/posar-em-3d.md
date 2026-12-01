# Posar em 3D no editor: animar as três vistas como se anima o 2D

**Situação:** proposta de 01/12/2026. **pronto.** As etapas 1, 2, 4 e 3 saíram da 1.114.0 à 1.117.0 (veja "Como ficou"); a etapa 5 já existia.

**Origem:** pedido seu, depois do 3D (as três vistas, a `key … view=` e o `expr`): poder editar as poses em 3D no editor web e fazer a animação como no 2D.

## O que existe hoje

- **No 2D,** com **Ossos** ligado, uma animação escolhida e o player parado, arrastar a bolinha de um osso o move e arrastar a haste o gira. O Weasel escreve a `key` daquele quadro na hora, e um Ctrl+Z desfaz o gesto.
- **Nas três vistas,** esse jeito está desligado: a animação que o player mostra (`walk_down`) é gerada pelo Weasel, a partir da `anim walk`. Para posar, é preciso:
  1. ligar o **Testar ossos** (tecla **O**), que mexe nos valores da animação base (x, y, giro, escalas, e `z`, `pitch` e `yaw` no painel) e mostra a vista calculada deles;
  2. arrastar: a bolinha anda no plano da vista; a ponta da haste gira em volta do eixo que aponta para a câmera (de frente, o giro; de lado, o `pitch`);
  3. clicar em **Escrever como key**, que grava na `anim walk` (`osso.z=`, `osso.pitch=`, `osso.yaw=`).
- **Os limites desse caminho** (anotados no plano [Três vistas](tres-vistas.md)):
  - são dois passos, e não um, como no 2D;
  - numa diagonal, a haste não gira: só pelos campos;
  - o `yaw` (o giro em volta do eixo de pé) só se muda pelo campo, em qualquer vista;
  - com o pai girado em 3D, o giro pela haste é aproximado;
  - só se vê uma vista por vez: para saber se a pose serve nas outras, é preciso trocar de vista (ou usar o `--compare -a` na linha de comando).
- **A vista Vistas em 3D** mostra o boneco em 3D, com as placas de cada vista em volta, e gira com o mouse. Ela só serve para olhar: clicar num osso o escolhe e mostra o caminho da ponta, mas não muda a pose, e ela não mostra a pose do Testar ossos.
- **O que veio depois** (1.110.0 a 1.113.0) ainda não está no editor: a pose em 2D de uma vista (`key … view=down`), a pose com nome (`key 0 expr=mira`) e a distância entre as mãos (`--joints a,b`).

## As propostas

### 1. Posar direto nas três vistas, como no 2D

Com uma animação das vistas no player, parado, arrastar um osso escreve a `key` na animação base, na hora, como no 2D. É o mesmo cálculo do Testar ossos de hoje, sem o passo do botão:

- a bolinha move no plano da vista (de frente, x e y; de lado, a profundidade `osso.z=` e y; numa diagonal, pelo ângulo dela);
- a ponta da haste gira em volta do eixo da câmera (de frente, o giro; de lado, o `pitch`), com a conta exata quando o pai está girado em 3D;
- uma alça nova para o `yaw`: um arco em volta da bolinha, que gira o osso em volta do eixo de pé (é o que leva o braço para a frente ou para o lado). Ela resolve também as diagonais;
- um Ctrl+Z por arraste, e o código vai para a linha da `key` na base;
- o Testar ossos continua existindo, para experimentar sem escrever.

### 2. As três vistas juntas enquanto posa

Uma faixa (ou janelinhas) com as vistas do quadro, lado a lado, que se atualiza enquanto o osso é arrastado, como o `--compare -a mira --frame 0`. Escolhendo duas juntas (as mãos), aparece a distância entre elas em cada vista e o aviso de braços cruzados, como o `--joints maoD,maoE`. Assim, a pose que serve de frente e quebra de lado aparece na hora, sem trocar de vista.

### 3. Mexer na Vistas em 3D

Na vista em 3D, escolher um osso e girá-lo com três anéis em volta da bolinha (o giro, o `pitch` e o `yaw`, cada um de uma cor), como nos programas de 3D. Arrastar um anel escreve a `key`, como no item 1, e as placas de cada vista acompanham. A câmera continua girando com o mouse fora dos anéis. É o jeito mais direto de pensar em 3D, mas é o mais trabalhoso: precisa de um protótipo antes (o arrastar de um anel visto de lado é a parte incerta).

### 4. A pose de uma vista e a pose com nome

- **Só nesta vista:** uma chave no painel que faz o arrastar escrever em 2D na vista mostrada (`key 0 view=down bracoD=0,0,-48`), em vez do 3D. É a mira de frente com as duas mãos.
- **As poses com nome:** o painel lista os `expr` do arquivo; um clique põe a pose no quadro (`key 0 expr=mira`), e um botão guarda os ossos mexidos como um `expr` novo (a linha do 3D e, se houver, a parte da vista).

### 5. A linha do tempo com o 3D

Conferir se a linha do tempo da animação base mostra as `key` de `osso.z=`, `osso.pitch=` e `osso.yaw=` como as outras, e se arrastar uma `key` de quadro funciona igual para elas. É a parte que talvez já exista; a etapa começa medindo.

## Como ficou a etapa 1 (1.114.0, 01/12/2026)

- **Posar direto** ([js/app.js](../../js/app.js), `posing3`): com **Ossos** ligado, uma animação das vistas no player e o player parado, arrastar a bolinha ou a haste de um osso posa em 3D. Por baixo, é a conta do Testar ossos: durante o arraste, a vista mostra a pose calculada (sem reler o arquivo); ao soltar, a `key` vai para a animação base, pelo mesmo caminho do **Escrever como key**, com um Ctrl+Z para o gesto inteiro, e o teste some.
- **O anel do `yaw`:** uma elipse azul deitada em volta de cada bolinha (16 por 5 pixels da tela), no posar das vistas e no Testar ossos das vistas. Arrastar para os lados gira o `yaw`, um grau por pixel; de costas, ao contrário (medido no herói: com o braço apontado para a frente, `yaw` +30 leva a mão 10 pixels para a direita de frente e 10 para a esquerda de costas). Com Shift, de 15 em 15. O cursor vira a seta para os lados em cima dele.
- **O aviso:** um osso que segue uma `key … view=` na vista mostrada não muda ali; ao começar o arraste, o editor diz que o arraste muda o 3D.
- **Conferido no editor** (o herói, `npm run web`, com eventos de mouse e um arraste de verdade): de frente (`attack_down`), o anel do `bracoD` arrastado 30 pixels escreveu `bracoD.yaw=30` na `key 0` da `anim attack`, e o arraste com o mouse no quadro 2 escreveu `bracoD.yaw=-39` (a espada foi para a esquerda); a haste do `corpo` escreveu `corpo=0,0,45`; de lado (`attack_right`, quadro 2), a bolinha do `escudo` arrastada 20 pixels escreveu `escudo.z=19.9`. Cada Ctrl+Z voltou a linha como estava. Nenhum erro no console.
- **O que mudou em relação ao planejado:** a conta exata do giro com o pai girado em 3D ficou como estava (aproximada pela haste; os campos do Testar ossos são exatos). E a etapa 5 (a linha do tempo com o 3D) já existe: a linha do tempo da animação base mostra as linhas `corpo.yaw`, `bracoD.pitch`, `bracoD.yaw`, como as outras.
- **O guia:** o capítulo 17 ganhou "Posar nas três vistas", e o 23, uma linha em "Ossos no desenho".

## Como ficou a etapa 2 (1.115.0, 01/12/2026)

- **Decidido, como recomendado:** a faixa embaixo do desenho (decisão 2).
- **A faixa** ([js/ui-strip.js](../../js/ui-strip.js), **Exibir › Vistas lado a lado**): cada vista desenhada no quadro do player, lado a lado e na mesma escala, com o recorte de todas as vistas da animação em todos os quadros (a faixa não pula de um quadro para o outro). A pose de cada vista vem do editor (`A.viewPose`, em [js/app.js](../../js/app.js)), com o teste aplicado: o osso que está sendo arrastado (no posar das vistas e no Testar ossos) aparece em todas as vistas enquanto o mouse anda. A vista do player fica marcada. Sem animação, as vistas paradas. A faixa some com a Vistas em 3D e a Comparar vistas, que tomam o lugar do desenho.
- **As mãos:** duas caixas na barra da faixa escolhem os ossos (os nomes com `mao` ou `hand` vêm escolhidos). Cada vista ganha a linha entre os dois, a distância e a altura, e a legenda vermelha dos braços cruzados. A conta saiu da linha de comando para o [js/export.js](../../js/export.js) (`X.jointPlaces` e `X.jointInfo`): o `--joints` e a faixa usam a mesma, e a saída do `--joints` ficou igual (o teste `_pose` não mudou).
- **Conferido no editor** (o herói, seis vistas): no quadro 2 do `attack`, a faixa deu as mesmas distâncias do `--compare -a attack --frame 2 --joints bracoD,bracoE` (31,2; 17,8; 16,7; 33,7; 15,3; 33,8). Com o anel do `bracoD` apertado e arrastado, a faixa mudou antes de soltar (de frente, 31,2 → 22) e ficou igual depois de escrita a `key`.
- **O que mudou em relação ao planejado:** nada no jeito. A faixa pinta uma vez por quadro de tela (com uma reserva para a página escondida, em que o navegador não pinta).

## Como ficou a etapa 4 (1.116.0, 01/12/2026)

- **O painel Pose** ([js/ui-pose.js](../../js/ui-pose.js)), na coluna da direita, com o player pausado numa animação das vistas. As contas ficam em [js/app.js](../../js/app.js) (`A.pose3`).
- **Só nesta vista:** o arraste (bolinha e haste) escreve `key F view=V osso=dx,dy,giro[,sx,sy]` na animação base, como o posar do 2D (escreve enquanto arrasta, um Ctrl+Z por gesto). Ele parte do valor das `key … view=` do osso ou, sem elas, do que a vista mostra (a key gerada, com a conta de volta do giro em volta do lugar do osso fora da principal). Na primeira `key … view=` de um osso, o editor avisa que ele passa a seguir só as dessa vista. O anel do `yaw` fica desligado. Conferido no herói: a bolinha do `bracoD`, arrastada 20 pixels de frente no quadro 2 do `attack`, escreveu `key 2 view=down bracoD=20.1,0.6,-2.2,0.997,0.596` (o braço encurtado pelo 3D continua encurtado), e só a vista de frente mudou (de lado, o `bracoD` ficou em 81,3, na linha de comando com e sem a linha).
- **Pôr neste quadro:** `expr=nome` na `key` do 3D do quadro; o que a expressão manda sai da linha (senão o resto valeria por cima). Conferido no soldado: no quadro 0 do `melee`, saíram `bracoD.pitch`, `antebracoD.pitch`, `bracoE.pitch` e `antebracoE.pitch`, e as mãos de frente ficaram a 24,4 pixels, a mira.
- **Guardar:** as `key` do quadro (a do 3D e as `key … view=`) viram `expr nome …` antes da `anim`, sem `ease=` e `expr=`. Conferido: o quadro 3 do `melee` virou `expr golpe_alto bracoD.pitch=165 antebracoD.pitch=55 …`, sem erro; o quadro 4, sem `key`, avisa.
- **Achado no caminho:** desde a 1.114.0, o posar das vistas escrevia na primeira linha `key` do quadro, e ela podia ser uma `key … view=`: um valor do 3D iria parar na linha de uma vista. Agora a escrita separa as linhas com `view=` das sem.
- **O que mudou em relação ao planejado:** o "Pôr" tira da linha o que a expressão manda (o plano só falava em escrever `expr=`), e o "Guardar" guarda as `key` do quadro, e não os ossos do Testar ossos (o posar direto não deixa teste para guardar).

## Como ficou a etapa 3 (1.117.0, 01/12/2026)

- **O protótipo** (`.claude/prototipos/posar/aneis.js`, fora do git): a dúvida era se o eixo de cada anel é o eixo certo. Pela conta do [js/views.js](../../js/views.js) (o osso gira `yaw · pitch · giro`, dentro do giro do pai), o eixo do `yaw` é o y do pai, o do `pitch` é o x depois do `yaw`, e o do giro é o z depois dos dois. Medido no herói, com o pai girado em 3D (quatro ossos, quadros 1 a 4 do `attack`, os três anéis, +25 e −40 graus, 96 giros): a ponta girada pelo Weasel e a girada em volta do eixo do anel diferem em menos de 10⁻¹³ pixel, e o pivô fica parado. Então girar pelo anel é exato, e o sentido também (a mão direita, de e1 para e2).
- **Os anéis** ([js/ui-3d.js](../../js/ui-3d.js)): com uma animação no player, parado, o osso escolhido ganha três anéis em volta da bolinha, cada um no plano do seu giro (azul, o giro; vermelho, o `pitch`; verde, o `yaw`), com uns 34 pixels de raio. Num jogo de plataforma, o giro e o `pitch` são o mesmo eixo, e fica só o vermelho. O anel debaixo do mouse acende, e a barra diz o que ele faz.
- **O arraste:** o mouse vira um ângulo no plano do anel (a projeção dele na tela); visto de perfil, o arraste anda ao longo da linha. O valor anda sem pular uma volta, com Shift de 15 em 15, e a barra mostra o valor e quanto mudou. A prévia é a do posar das vistas (`A.pose3.begin`, `set`, `end`, em [js/app.js](../../js/app.js)): o boneco e as placas acompanham (a Vistas em 3D refaz as placas com a pose do teste); ao soltar, a `key` vai para a animação base, com um Ctrl+Z. Fora dos anéis, arrastar continua girando a câmera.
- **Conferido no editor** (o herói, quadro 2 do `attack`, o `bracoD`): arrastar ao longo de cada anel escreveu `bracoD.yaw=43.4` (45° do anel, visto quase de perfil), `bracoD.pitch=145.5` (+60,5 por 60°) e `bracoD=0,0,30.1` (+30,1 por 30°) na `key 2`, e cada Ctrl+Z voltou a linha como estava. Nenhum erro no console.
- **O que mudou em relação ao planejado:** nada no jeito. Um anel visto bem de perfil conta pelo comprimento do arraste, e não pelo ângulo (a diferença dos 43,4 para os 45 do `yaw`).

## No Weasel e no jogo

- **Weasel:** só o editor muda. O código que ele escreve é o de hoje (`key` com `osso=`, `osso.z=`, `osso.pitch=`, `osso.yaw=`, `view=`, `expr=`), então a linha de comando e as imagens não mudam. O Testar ossos continua.
- **Jogo:** nada muda nos arquivos. Animar o soldado (a mira, o tiro, o rifle do estágio 4) passa a ser arrastar no editor, vendo as três vistas juntas, em vez de escrever números e conferir pela linha de comando.

## Ordem sugerida

| # | O quê | Por quê |
|---|---|---|
| 1 | posar direto nas três vistas, com a alça do `yaw` | o maior ganho, e reaproveita o Testar ossos |
| 2 | as três vistas juntas, com a distância das mãos | mostra na hora se a pose serve nas três |
| 4 | só nesta vista, e as poses com nome | o que veio na 1.112.0 e na 1.113.0, no editor |
| 5 | a linha do tempo com o 3D | começa medindo; pode já estar quase pronta |
| 3 | mexer na Vistas em 3D, com os anéis | o mais trabalhoso, com protótipo antes |

## Recomendações

- Começar pelo item 1, que é o pedido em si (animar o 3D como o 2D), e logo depois o 2. Juntos, eles já dão o jeito de trabalhar do 2D: arrastar, ver e seguir para o próximo quadro.
- Deixar o item 3 para o fim, com um protótipo: girar por anéis numa vista 3D desenhada com CSS e SVG (sem three.js, como a Vistas em 3D de hoje) precisa ser testado antes.
- Cada item é uma etapa e uma versão, com o guia (capítulo 22, a seção do editor) e a ajuda F1.

## Para decidir

1. No item 1, o arrastar direto substitui o caminho do Testar ossos (que continua só para experimentar), ou o Testar ossos ganha um "escrever sempre"? Recomendo o arrastar direto, como no 2D.
2. No item 2, uma faixa embaixo do desenho (as três vistas pequenas) ou o desenho dividido em três? Recomendo a faixa, que não tira espaço do desenho.
3. A ordem: começar pelo 1 e o 2 (recomendado), ou pela Vistas em 3D (o 3)?
