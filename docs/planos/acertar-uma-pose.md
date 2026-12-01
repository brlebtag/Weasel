# Acertar uma pose: as vistas de um quadro lado a lado, a distância entre duas juntas e a pose sem mexer no arquivo

**Situação:** pronto. Os itens 1 e 2 saíram na 1.110.0, os itens 3 e 4 na 1.111.0, e o item 5 na 1.112.0 (30/11/2026; veja "Como ficaram"). O `reach=` e o `upright` ficaram de fora, com a razão no item 5.

**Origem:** escrito pelo Claude no projeto ZombieEscapeRoom, ao fazer a mira do soldado com as duas mãos (`views tilt=30 lateral=flat`, 1.100.0). O `lateral=flat` funcionou como o capítulo 17 diz: de lado, as mãos se encontram, e só mudaram as vistas de lado das animações que giram com `yaw` (6 animações, todas certas no `--contact`). O trabalho foi achar os números da pose (`bracoD.pitch`, `bracoD.yaw`, `bracoE.yaw`, `maoD.pitch`) que servem nas três vistas ao mesmo tempo: cinco tentativas, cada uma conferida no olho.

## O problema

1. **Não há como ver as três vistas de um quadro de animação lado a lado.** O `--compare` é das vistas paradas. Para cada tentativa, o Claude renderizou `aim_down`, `aim_right` e `aim_up` com `--joints` e juntou as três numa imagem com um script (`@napi-rs/canvas`).
2. **A distância entre as mãos só se mede no olho.** O que importa na mira é: as duas mãos se encontram em cada vista? A que altura (no peito ou na barriga)? O `--joints` desenha as bolinhas, mas não diz onde estão. Na primeira tentativa, de frente, as mãos ficaram a uns 50 px uma da outra; foi preciso olhar a imagem para ver, e chutar o próximo `yaw`. O plano [Personagem com equipamento](personagem-com-equipamento.md) mediu essa distância no herói (x=80 e 81), mas pelo código, não pela linha de comando.
3. **Cada tentativa é uma edição no arquivo.** Para não mexer no `.weasel` do jogo, o Claude escreveu um script (`awk`) que troca a `key 0` da animação numa cópia, renderiza e junta as vistas. Mudar a pose de uma animação que aparece em três (aim, walk_aim, shoot) foi depois feito à mão nas três.
4. **De frente, a pose de "apontar para quem joga" fica baixa.** Com `pitch=90` (o braço apontado para a câmera) e `tilt=30`, as mãos descem até o cinto, e a mira parece braços cruzados. Foi preciso `pitch=100` e `maoD.pitch=-10` (para a pistola ficar reta de lado). Isso não é defeito, mas o guia não fala, e o Claude só achou tentando.

## As propostas

### 1. `--compare` num quadro de animação

`weasel soldado.weasel -a aim --frame 0 --compare -o v.png`: as vistas desse quadro lado a lado, na mesma escala, como o `--compare` de hoje (com a linha de cada junta da principal). Com `--joints`, as bolinhas também.

### 2. `--joints maoD,maoE` diz onde estão e a distância

Com nomes de ossos, além de desenhar, escreve na saída, por vista: a posição da ponta de cada osso (nas coordenadas do arquivo) e, com dois nomes, a distância entre eles e o quanto um está acima do outro:

```
aim_down  quadro 0: maoD 176,206  maoE 182,210  distância 7,2 (4 abaixo)
aim_right quadro 0: maoD 246,152  maoE 241,155  distância 5,8 (3 abaixo)
aim_up    quadro 0: maoD 188,128  maoE 172,126  distância 16,1 (2 acima)
```

É o número que o Claude procurava a cada tentativa. Com `--frames`, uma linha por quadro (para ver se as mãos ficam juntas no coice do tiro).

### 3. Uma pose na linha de comando

`--key "bracoD.pitch=100 bracoD.yaw=40"`: soma essa `key` à pose do quadro pedido (por cima do que a animação diz), sem mexer no arquivo. Com o 1 e o 2, uma tentativa é um comando só, que diz os números e grava a imagem das três vistas.

### 4. No capítulo 17: apontar para a câmera

Uma frase junto do `lateral=flat`: de frente, o braço apontado para a câmera (`pitch=90`) desce com o `tilt=`; para as mãos ficarem no peito, levante um pouco mais (`pitch=100`) e acerte a mão (`mao.pitch=-10`) para a arma ficar reta de lado.

### 5. De frente, o braço apontado para a câmera (achado depois, na mesma conversa)

O usuário olhou a mira de frente e disse que as mãos não pareciam certas. Estavam cruzadas na frente da barriga, com a pistola atrás delas e apontada para baixo. Com o giro 3D (`pitch=100`, `yaw=±45`), os dois braços apontados para a câmera viram duas peças chapadas giradas, que se cruzam: nenhum número de `pitch`/`yaw` deu "mão, arma, mão" (o que o usuário pediu). O conserto foi escrever a vista de frente à mão (`anim aim_down`, `shoot_down` e `walk_aim_down mix=walk_down,aim_down bones=bracoD,bracoE`), em 2D, depois de 15 tentativas:

```
key 0 bracoD=0,0,-48 antebracoD=0,0,-50,0.4 maoD=0,0,98,2.5 arma=14,-16 bracoE=0,0,48 antebracoE=0,0,50,0.4 maoE=0,0,-98,2.5
```

- **O encurtamento em 2D tem duas armadilhas.** Encolher só o comprimento do antebraço (`antebracoD=0,0,r,1,0.45`) deforma a mão, que herda a escala depois do giro: ela vira uma fatia. É preciso encolher por igual (`0.4`) e devolver o tamanho na mão (`2.5`). E a mão gira com o braço: para ela ficar em pé, é preciso girar de volta a soma dos giros (`maoD=0,0,98`). As duas contas foram feitas no olho.
- **A ordem da pistola.** Na vista de frente, a pistola estava antes da mão esquerda no arquivo, que a cobria. Foi preciso mudar as linhas de lugar (o `above=` não serve: as mãos são cópias de um `def`, com o mesmo nome).
- **Três animações no lugar de três `key`.** O tiro de frente teve de ser escrito de novo (o tempo, o clarão, o evento), só para trocar a pose dos braços.

**Propostas:**

- **Uma `key` só para uma vista numa animação gerada:** `key 0 view=down bracoD=0,0,-48 …`, por cima do que o 3D dá nessa vista. O tiro, o evento e o clarão ficam escritos uma vez; só a pose de frente muda. Seria o maior ganho: as três animações à mão (com o `mix=`) viram uma linha em cada.
- **Encurtar sem deformar:** um `osso.reach=0.4` (ou `foreshorten=`), que encolhe o osso no comprimento e não passa a escala para os filhos.
- **A mão que fica em pé:** `maoD.upright=1` (ou `keep=angle`), que desfaz o giro dos pais. Serve para a mão que segura a arma, e para um escudo, uma lanterna.
- **O aviso de "braços cruzados":** com o `--joints maoD,maoE` do item 2, dizer quando, de uma vista para a outra, a mão direita passa para o outro lado da esquerda.

## Conferido nesta conversa (30/11/2026), antes de decidir

- **Item 1, confere:** o `--compare` recusa o `-a` (`--compare compara as vistas paradas, sem -a`). A folha já existe (`compareCanvas`, com a linha de cada junta da principal); falta montar a pose de um quadro de cada vista gerada (`aim_down`, `aim_right`, `aim_up`) no lugar da pose parada. Pequeno.
- **Item 2, confere:** o `--joints` só desenha. A conta da posição já existe (é a que desenha a bolinha). A ponta: o osso com `tip=` tem a ponta escrita; sem `tip=`, a ponta das vistas vem das peças do osso (`boneParts`, a mesma da 1.101.1). Recomendação: a distância entre as **pontas** (a mão é a ponta), e, sem ponta, a junta, dizendo qual foi usada. Também é pequeno, e é o que transforma "olhar" em número.
- **Item 3, confere:** existe o `--set nome=n` (troca um `let`), mas não uma `key`. O `--key` pode entrar como uma linha `key` a mais no fim da animação pedida (do `-a`, ou da animação de base de uma vista gerada: `aim` para `aim_down`), no quadro do `--frame`, antes de ler o arquivo. Assim ele vale nas três vistas, como uma `key` escrita. Recomendação: `--key`, a mesma palavra do arquivo.
- **Item 4, cuidado:** o item 5 mostra que a frase proposta (`pitch=100`, `mao.pitch=-10`) não resolve a mira com as duas mãos de frente: os braços viram peças chapadas que se cruzam. A frase do capítulo 17 deveria dizer as duas coisas: `pitch` um pouco acima de 90 levanta as mãos; mas, com as duas mãos na frente do corpo, a vista de frente sai melhor escrita em 2D (hoje, uma `anim aim_down` à mão; depois, a `key … view=down`).
- **Item 5, o maior ganho, e o maior trabalho:**
  - A **`key … view=down`** (uma pose em 2D só nessa vista, por cima do 3D) não existe: a `key` não tem `view=`. Hoje, a saída é a do soldado (escrever a `anim aim_down` inteira, de novo, com o tempo, o clarão e o evento). É uma conta nova nas vistas ([js/views.js](../../js/views.js)): depois de projetar a pose de cada quadro, somar a `key` daquela vista nos ossos que ela cita. Vale um protótipo antes (ela pode brigar com a ordem das peças, que é medida no 3D).
  - **`reach=`** (encolher sem passar a escala) e **`upright`** (desfazer o giro dos pais) também não existem; são duas mudanças na conta da pose ([js/scene.js](../../js/scene.js)), com cuidado para o que existe não mudar. Elas tiram as duas contas feitas no olho (o `0.4` e o `2.5`; o `98`).
  - **O aviso de braços cruzados** depende do item 2, e é pequeno depois dele.
  - **A ordem da pistola:** o `above=` não acha uma cópia de `def`, porque todas têm o mesmo nome. Fica anotado; um nome para a cópia de um `use` já apareceu no plano [Variantes no jogo](variantes-no-jogo.md) e ficou de fora.
- **Ordem recomendada:** o item 2 e o 1 juntos (a resposta em número e em imagem), o 3, a frase do 4 (corrigida), e então o item 5, com um protótipo da `key … view=` antes. O `reach=` e o `upright` depois, se a `key … view=` não bastar.

## Como ficaram os itens 1 e 2 (1.110.0, 30/11/2026)

- **Item 1** ([js/export.js](../../js/export.js), `compareCanvas`; [cli/weasel.js](../../cli/weasel.js)): `--compare -a aim --frame 0` põe as vistas daquele quadro lado a lado (`aim_down`, `aim_right`, `aim_up`); vale `-a aim` ou `-a aim_right`. O recorte é o das peças à mostra no quadro, as linhas ficam nas juntas da principal naquele quadro, e os números dizem o quanto cada junta das outras vistas sai delas (de costas, também o x, contra a frente espelhada). Com `--joints`, as bolinhas. Sem `-a`, a folha é a de antes.
- **Item 2:** `--joints maoD,maoE` (ou `--joints=maoD,maoE`) desenha como antes e escreve, por quadro e por vista, onde fica cada osso e a distância entre os dois primeiros, e quanto um está acima ou abaixo do outro. Vale numa imagem (`-a … --frame`), com `--frames` (uma linha por quadro) e com o `--compare` (uma linha por vista, de um quadro ou paradas).
- **O que mudou em relação ao planejado:** o lugar do osso é o **meio das peças dele** à mostra naquele quadro (a mão inteira), e não a ponta. Só os ossos com `tip=` ou `spring=` têm a ponta guardada, e escrever `tip=` numa mão mudaria a conta das vistas. Sem peça à mostra, a junta, e a linha diz `(junta)`.
- **No soldado** (a cópia de hoje): `--compare -a aim --frame 0 --joints maoD,maoE` dá, de frente, as mãos a 24 pixels (o "mão, arma, mão" escrito à mão), de lado a 13 e de costas a 3, num comando, sem script.
- **O teste** (`_pose`): a folha de um quadro (a imagem fica como referência), as linhas num quadro, com `--frames` e nas vistas paradas, e as mensagens de erro (a animação que as vistas não geram, o quadro que não existe, o osso que não existe, a lista mal escrita).

## Como ficaram os itens 3 e 4 (1.111.0, 30/11/2026)

- **Item 3, `--key`** ([js/lang.js](../../js/lang.js), [cli/weasel.js](../../cli/weasel.js)): `--key "bracoD.pitch=100 bracoD.yaw=40"` entra como uma linha `key` a mais no fim da animação do `-a` (antes da próxima `anim`), no quadro do `--frame`, como se estivesse escrita lá: vale por cima das keys do arquivo. Numa animação das vistas, `-a aim` ou `-a aim_down` (sem uma `anim aim_down` escrita) põem a key na `aim`, e ela vale nas vistas geradas; com a `anim aim_down` escrita à mão, só nela. A linha diz onde a key entrou (`--key: key 2 braco=0,0,-60, na animação golpe`). Um erro nela aponta para a linha da `anim`, com `--key:1:` no texto; as outras linhas continuam com o número certo. Sem `-a`, ou com o quadro escrito no `--key`, a resposta diz o que fazer.
- **Item 4, a frase, corrigida** (capítulo 17, junto do `lateral=flat`): o `pitch` um pouco acima de 90 levanta a mão até o peito, e a mão girada de volta deixa a arma reta, para **uma** mão; com as duas mãos na frente do corpo, de frente, a vista sai melhor escrita em 2D (`anim mira_down` e o `mix=` para andar mirando).
- **O que mudou em relação ao planejado:** a frase do item 4 ganhou o caso das duas mãos (do item 5).
- **O teste** (`_pose`): o `--key` no `--compare` de um quadro e numa vista (as mãos mudam de lugar, em número), o osso que não existe (o erro na linha da `anim`) e o `--key` sem `-a`.

## Como ficou o item 5 (1.112.0, 30/11/2026)

- **O protótipo** (`.claude/prototipos/avisos/vista_key.js`, fora do git): o soldado de hoje, com as três animações de frente escritas à mão (`aim_down`, `walk_aim_down`, `shoot_down`), contra uma cópia em que elas saem e as animações de base ganham `key … view=down` com a mesma pose (16 linhas viram 6). Quadro a quadro, a pose dos braços sai igual ("mão, arma, mão", a pistola na frente das mãos); as diferenças (1600 a 5400 pontos por quadro) são da própria base, que as escritas à mão tinham deixado de fora: a cabeça inclinada da `aim`, o coice do tronco da `shoot` e as pernas da `walk_aim`. A ordem das peças, que continua a do 3D, não atrapalhou.
- **A `key … view=`** ([js/lang.js](../../js/lang.js), [js/views.js](../../js/views.js)): numa animação das vistas, `key 0 view=down bracoD=0,0,-48 …` guarda a pose à parte, por vista. Ao gerar a animação daquela vista, cada osso citado segue essas keys (interpoladas como as outras, com o `ease=`), e os outros, o 3D. Fora da principal, o giro e a escala são em volta do lugar do osso na vista (a mesma conta de uma animação escrita à mão nela). Antes da primeira key da vista, vale a pose dela.
- **Os avisos:** uma vista que não existe ou que o desenho não tem; uma propriedade (`braco.pitch=`, `pistola.show=`) numa `key … view=`; a `key … view=` numa animação que já é de uma vista ou que mistura outras; a vista escrita à mão, que vale no lugar da gerada (a `key … view=` não muda nada); um arquivo sem vistas.
- **O aviso de braços cruzados** ([cli/weasel.js](../../cli/weasel.js), `jointReport`): com `--joints a,b`, de frente e de costas, a linha avisa quando `a` passa para o outro lado de `b` (contra a pose parada; de costas, espelhado) e quando os dois ficam na mesma coluna, um em cima do outro. No soldado sem a vista de frente em 2D, a mira de frente dá `maoD e maoE uma em cima da outra, na mesma coluna: os braços se cruzam?`; com a `key … view=down`, nada.
- **O que ficou de fora, como o plano recomendava:** o `reach=` (encolher sem passar a escala) e o `upright` (desfazer o giro dos pais). O protótipo mostrou que a `key … view=` basta para a mira; os dois mexeriam na conta da pose de todos os desenhos, e as contas que eles tirariam (o `0.4` e o `2.5`, o `98`) já estão escritas no soldado. Ficam para quando outra pose pedir. A ordem da pistola (`above=` numa cópia de `def`) também ficou de fora: com a `key … view=`, a ordem do 3D já pôs a pistola na frente.
- **O teste:** o caso novo `key_vista` (o braço de lado nas keys view=right, as imagens como referência) e, no `_pose`, o giro do braço quadro a quadro, os seis avisos e os dois jeitos de braços cruzados.

## No Weasel e no jogo

- **Weasel:** três entradas novas na linha de comando (o `--compare` com `-a`, os nomes no `--joints`, o `--key`) e uma frase no guia. O que existe não muda.
- **Jogo:** nada muda nos arquivos. A próxima pose que tem de servir nas três vistas (o rifle, no estágio 4, com as duas mãos) sai em poucos comandos.

## Ordem sugerida

| # | O quê | Por quê |
|---|---|---|
| 1 | a distância entre duas juntas (`--joints a,b`) | é a pergunta da pose, em número |
| 2 | o `--compare` num quadro de animação | a imagem que responde no olho, sem script |
| 3 | o `--key` | tentar sem mexer no arquivo |
| 4 | a frase no capítulo 17 | pequena |

## Para decidir

1. O nome do item 3: `--key` (recomendado, a mesma palavra do arquivo) ou `--pose`?
2. No item 2, a distância é entre as pontas dos ossos (recomendado: a mão é a ponta) ou entre as juntas (o começo do osso)?
3. No item 5: começar pela `key … view=` (recomendado, com protótipo) ou pelo `reach=` e o `upright`?
