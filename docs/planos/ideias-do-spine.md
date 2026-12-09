# Ideias do Spine: a profundidade em cada ponto e o que mais vale trazer

**Situação:** feito em 09/12/2026, nas versões 1.140.0 a 1.144.0 (a parte 5 sem versão). Veja "Como ficou" no fim.

**Origem:** você pediu uma comparação do Weasel com o [Spine](https://pt.esotericsoftware.com/), a partir das transcrições de 52 lives de uma artista que ensina o Spine (em `C:\Users\brleb\Documents\Spine`). As perguntas eram duas: como o Spine faz o 2.5D e as 8 direções, e se vale adotar o jeito dele.

## O que o Spine faz

### As 8 direções

Vistas nas lives "Designing", "Rigging" e "Animating an 8-direction character" (partes 1 a 6, umas 22 horas).

- **Desenha 5 direções e espelha 3.** S, SE, E, NE e N são desenhadas; W, SW e NW saem de uma cópia da animação com escala −1 num osso que segura tudo. Depois do espelho, alguns números ainda precisam do sinal trocado à mão.
- **Um esqueleto só.** Cada peça tem um nome comum (nariz, cabelo da frente), e dentro dela há um desenho por direção, com a direção no nome (`SE nariz`). As skins (as variantes do Spine) ficam para outra roupa ou outro personagem, não para as direções.
- **Cada direção é uma pose numa animação "turnaround"**, um quadro por direção, sem meio-termo: a troca de desenho e a ordem das peças vão em `key` secas. Não há giro suave entre duas direções.
- **Cada animação é feita 5 vezes, à mão.** O andar para a direita foi feito do zero. O de frente foi feito olhando o da direita, numa segunda cópia do projeto aberta ao lado. O de costas é a cópia do de frente com os sinais trocados, e quebrou. As diagonais são cópias do da direita com a pose da diagonal colada por cima. Em cada uma, ela apaga as `key` que sobraram, acerta a ordem das peças, vira o lado em que a perna dobra e troca o desenho do pé.
- **O passo:** um osso anda por um caminho de teste para ver se o pé escorrega e quanto o personagem anda por passada. No isométrico, para cima e para baixo anda a metade.
- **A queixa dela:** "the hard part is repeating the same actions for every direction" (o difícil é repetir as mesmas ações em cada direção). Só o andar de frente levou quase 3 horas e meia.

### O 2.5D

Visto nas lives "Snowglobe Spineboy" (4 partes), "How to rig a body and face to make them seem 3D", "Adding depth and physics to a face rig" e "Fishing in 2.5D" (2 partes).

O 2.5D do Spine nunca é um giro. É uma **malha de pontos com pesos**, esticada entre dois ossos:

- **Controle e inverso.** Um osso "control" fica na frente do objeto, e um "inverse" atrás. O inverso segue o controle a −100%: anda ao contrário. Arrastando o controle para a direita, a frente vai para a direita e o fundo para a esquerda.
- **O peso de cada ponto é a profundidade dele.** A regra que ela ensina: "imagine bater o rosto numa parede; o que encosta primeiro?". O ponto da frente tem 100% do controle, o do fundo 100% do inverso, o do meio 50/50 (e fica parado).
- **No rosto:** um osso "face holder" segue o controle a 60–70%, e um segundo, mais lento, segue a 20–30% (as pálpebras). O nariz vai a 100% do controle, a nuca vai para o inverso, e o cabelo mistura os dois. É um paralaxe por profundidade, feito à mão com pesos.
- **"Missing Link":** o braço e a perna encurtam quando o osso da ponta anda na direção do osso, e os pontos do meio vão junto, o que dá volume.
- **O alcance é pequeno, medido no olho.** Nenhuma live fala em graus. O barco balança ±5°. As poses exageradas servem só para achar os pesos errados.
- **Os truques:**
  - o "moinho": um osso gira dentro de um pai achatado e parece girar num plano deitado (o remo);
  - uma cópia da peça com metade escondida, para ela passar "entre" duas outras;
  - `key` na ordem das peças, para algo dar a volta por trás;
  - uma tampa da cor da água para fingir que a peça afundou.
- **Um desenho só por objeto**, com as partes escondidas pintadas de qualquer jeito, para não aparecer buraco quando a malha estica.

## A comparação

### As 8 direções: o jeito do Weasel é melhor

O jeito do Spine é o problema que o [capítulo 17](../guia/17-jogo-tres-vistas.md#o-problema-uma-animação-para-cada-lado) resolve:

| | Spine | Weasel |
|---|---|---|
| Um esqueleto só | sim | sim |
| Desenhos | 5, e espelha 3 | quantos quiser; o Godot espelha a esquerda, ou `view=left` |
| As animações | cada uma 5 vezes, à mão | uma vez em 3D (`osso.z=`, `pitch=`, `yaw=`); o Weasel gera as das vistas |
| A ordem das peças | `key` à mão em cada animação | troca sozinha, pela profundidade |
| O espelho | escala −1 e sinais trocados à mão | sozinho |
| O pé que escorrega | caminho de teste, no olho | `feet=`, `ground` e `--info` |
| As diagonais | desenhadas e animadas à parte | o ângulo é medido no desenho; a animação sai sozinha |

A única vantagem do Spine é o **controle por direção**: o andar de frente pode ter um exagero que o 3D não daria. O Weasel já tem isso de dois jeitos: a `key … view=down` (uma pose só naquela vista) e a `anim walk_down` escrita à mão, que vale no lugar da gerada.

**Recomendação: não adotar.**

### O 2.5D: cada um tem uma coisa que o outro não tem

O Weasel tem a conta de verdade:
- `round=`: o rosto numa bola;
- `yaw=`, `pitch=` e `persp=` nas formas e nas camadas;
- `z=` com `zsort`;
- nas vistas, `turns` e o encurtar.

Ao Spine falta essa conta, mas ele faz uma coisa que falta ao Weasel: **a profundidade em cada ponto de uma forma qualquer.**
- O `round=` só serve para o que é redondo. Uma aba de chapéu, um nariz que sai do rosto, uma orelha com frente e lado, um cubo ou um barco não são bolas.
- No Weasel, uma forma tem um `z` só e gira como uma carta. Quem quer volume hoje divide a peça em várias, cada uma com o seu `z=`.

**Recomendação: trazer a profundidade em cada ponto** (a parte 1), com a conta certa, sem os pesos digitados à mão do Spine.

## A proposta

### 1. A profundidade em cada ponto (a principal)

Cada ponto de uma forma pode dizer o quanto ele fica na frente (ou atrás) do plano da forma:

```weasel
bone cabeca pivot=200,330

# o nariz sai 40 pixels do rosto; as asas, só 25
shape nariz c=pele ink=3 bone=cabeca : 200,190^40 214,236^25 186,236^25

# a aba do chapéu: a frente sai, o fundo vai para trás
shape aba c=chapeu ink=3 bone=cabeca : 120,150^-30 200,140^50 280,150^-30 200,165^60

anim olha frames=24
key 0 cabeca.yaw=-30
key 12 cabeca.yaw=30
key 24 cabeca.yaw=-30
```

- **A conta:** cada ponto vira um ponto em 3D (o x e o y dele, e o `z=` da forma mais a profundidade do ponto) e passa pelo mesmo giro (`yaw`, `pitch`) e pela mesma perspectiva (`persp=`) que já valem para a forma inteira. Com a cabeça virando 30°, a ponta do nariz anda mais que a base, e a aba do chapéu se deforma como um prato inclinado.
- **Sem giro, nada muda:** a forma parada sai igual ao desenho. A profundidade só aparece quando algo gira.
- **As alças das curvas** ganham a profundidade do ponto delas, e a forma continua lisa.
- **Para o que existe, nada muda:** sem `^`, cada ponto tem profundidade 0, e a forma gira como hoje.
- **Nas vistas (depois, numa etapa à parte):** a cabeça que vira com `yaw` deformaria o desenho atual antes de trocar de desenho com `turns`. Hoje a troca é seca aos 45°; com a profundidade, até uns 30° o rosto vira, e só depois troca. Isso precisa de protótipo: nas vistas, as peças giram e encurtam em 2D, e não passam pela conta das formas.
- **No editor:** um campo "profundidade" no ponto selecionado, e a Vista 3D das camadas mostrando os pontos fora do plano.
- **No SVG:** a forma deformada sai como os outros giros 3D saem hoje.

**Por que vale:** é o 2.5D que o Spine faz com dois ossos, um vínculo e pesos em cada ponto, aqui com um número por ponto, e com a conta certa (giro e perspectiva) no lugar de um arrasto. Serve:
- a cabeça que olha para o lado sem trocar de desenho (no filme e no jogo);
- o barco que balança;
- o objeto que gira um pouco (uma caixa, uma moeda com relevo).

### 2. A mola com mais controle (menor)

O Spine tem uma física por osso, com inércia, força, amortecimento, massa, gravidade e vento, e o vento vale para todos. A artista dá valores um pouco diferentes a cada coisa, para nada balançar junto. O Weasel tem `spring=` (um número só), `sway=` e o `cloth`.

- **A proposta:** `spring=dureza[,amortecimento[,gravidade]]` no `bone`, e um vento comum a todos os ossos com mola (`wind=` numa linha do arquivo, que também pode mudar numa `key`).
- **Tudo continua determinístico:** a conta é a mesma a cada quadro, sem sorteio.
- **Para o que existe, nada muda:** `spring=0.4` continua igual.

### 3. Um osso que segue outro em parte (talvez)

No rosto, o Spine usa um vínculo: o "face holder" anda 70% do que o controle anda. No Weasel, só os pontos têm peso (`@osso:peso`), os ossos não.

- **A proposta:** algo como `bone olhos follow=nariz:0.7`. O osso anda 70% do que o outro anda, além do que o pai dele faz.
- **A parte 1 cobre quase tudo isto**, com a conta certa. Recomendo esperar a parte 1 e só fazer esta se aparecer um caso que ela não resolve.

### 4. Misturar duas animações por um número, no Godot (se o jogo pedir)

No PNGtuber da artista, duas animações ("volume mínimo" e "volume máximo") se misturam pelo volume do microfone. No jogo, é a mira que sobe e desce com o ângulo do mouse, ou o corpo que se inclina na curva.

- **A proposta:** `anim mira blend=mira_baixo,mira_cima` vira, no Godot, um `AnimationTree` com `BlendSpace1D`, e o ajudante ganha `misturar("mira", valor)`.
- **Só se o jogo precisar.** Hoje a mira do soldado do ZombieEscapeRoom é uma pose só em cada vista (`expr mira`), sem subir nem descer.

### 5. As lições de desenho para a skill (sem mudar o Weasel)

Três conselhos das lives que valem para quem desenha com o Weasel:
- braço e perna desenhados retos (dobrar depois é fácil; desdobrar uma peça desenhada dobrada, não);
- pintar o que fica escondido atrás de outra peça, para não aparecer buraco quando ela gira;
- testar as poses exageradas (giro máximo, passo longo) para achar os erros que a animação normal esconde.

Isso entra na skill do repositório (e na global), num parágrafo.

## O que fica de fora

- **O jeito do Spine para as direções** (veja a comparação).
- **A `key` em cada ponto da malha:** a artista se arrependeu ("teria sido 10.000 vezes melhor" com ossos); cada `key` guarda todos os pontos.
- **O recorte do Spine:** lá, "clipping is very heavy and you can just have one" (o recorte é pesado, e só um vale de cada vez). No Weasel, `clip=` vale em qualquer peça.
- **O tamanho do adesivo do Telegram** (512 px, até 512 KB, WebM ou APNG): o Weasel já exporta WebM e WebP. Um aviso de "passou do limite" só se você fizer adesivos.
- **O que o Weasel já tem:**
  - o lip sync com as bocas do Rhubarb (`mouth`, A–H e X);
  - as variantes, no lugar das skins;
  - as partículas com vento e gravidade;
  - a ordem das peças que troca sozinha.

## No Weasel e no jogo

- **Weasel:**
  - a parte 1 mexe na leitura dos pontos (`js/lang.js`) e na conta do giro 3D das formas;
  - a parte 2 mexe na mola dos ossos;
  - cada uma ganha um caso em `test/casos/`, uma seção no capítulo 14 (profundidade) ou 8 (ossos), uma linha na referência e na F1.
- **Jogo:** o ZombieEscapeRoom pode usar a parte 1 na cabeça do soldado quando ela olha para o lado, numa vista só, sem desenho novo. As outras partes só quando aparecer a necessidade.
- **Filme:** a cabeça que vira nos close-ups, com o nariz e o cabelo tendo volume, sem a bola do `round=`.

## Para decidir

1. **A escrita da profundidade no ponto:**
   - `x,y^z` (curta; o `^` ainda não é usado nos pontos);
   - ou `x,y,z` (três números, mas confunde com a alça e com o giro de uma `key`);
   - ou uma lista à parte na forma (`depth=40,25,25`, um número por ponto, fácil de errar a ordem).

   Recomendo `x,y^z`: fica junto do ponto, como o `!` do canto e o `@` do osso.
2. **A ordem:** a 5 primeiro (é texto, sem versão do Weasel); depois a 1, com um protótipo antes (a cabeça do furão e a aba de um chapéu, medindo como fica de 0° a 45°); depois a 2. A 3 e a 4 só se aparecer o caso.
3. **A parte 1 nas vistas:** uma etapa à parte, depois de ver a 1 funcionando nas formas, e com protótipo próprio.

## Como ficou a parte 5 (09/12/2026)

- **A skill do repositório** (`.claude/skills/weasel/SKILL.md`) ganhou a seção "Desenhar o que vai se mexer", logo depois da tabela de "Para… / Use", com os três conselhos.
- **A skill global** (`~/.claude/skills/weasel/SKILL.md`) ganhou os mesmos três, curtos, na parte do personagem de jogo.
- **O que mudou em relação ao plano:** o conselho das poses exageradas ganhou o comando pronto, conferido no herói: `-a walk --key "bracoD.pitch=100 cabeca.yaw=60" --compare -o tenta.png`. O `--key` precisa do `-a`, porque soma a pose a um quadro de uma animação.
- Sem versão nova do Weasel: só a skill mudou.

## Como ficou as partes 1 a 4 (09/12/2026)

Você pediu todas as partes que faltavam de uma vez. Cada uma virou uma versão.

### Parte 1: a profundidade em cada ponto (1.140.0)

- **A escrita é a recomendada:** `x,y^z`, no fim do ponto e antes do `@osso` (`x,y!^20`, `x,y^20@braco`).
- **A conta:** quando a forma, um osso dela ou a camada gira em 3D, cada ponto gira com a sua profundidade. Entre os pontos, a profundidade é a média pesada pelo inverso do quadrado da distância, e soma com o `z=` da forma ou com a bola do `round=`.
- **Parada, a forma sai como foi desenhada**, e sem `^` nada muda. O editor reescreve o ponto só até o `^`: arrastar não perde a profundidade.
- **O protótipo:** a cabeça com o nariz (`^40`) e a aba do chapéu, de 0° a 45°. O nariz sai do rosto e a aba se inclina.
- Guia: capítulo 14, "Cada ponto na sua profundidade". Caso `test/casos/3d_pontos.weasel`.

### Parte 1 nas vistas (1.141.0)

- **Nas animações geradas pelas vistas**, a peça com `x,y^z` ganha duas trilhas por quadro (`dfx` e `dfy`): para onde a frente do desenho dela aponta na tela daquela vista. Cada ponto anda a profundidade dele vezes isso.
- **O focinho acompanha a cabeça** que vira com `osso.yaw=` antes do `turns` trocar o desenho; na cópia de perfil, a conta usa o ângulo dela.
- No Godot com `rig=bones`, a peça vira uma imagem por quadro.
- Guia: capítulo 17, "O focinho que acompanha a cabeça". Caso `test/casos/vistas_pontos.weasel`.

### Parte 2: a mola com mais controle (1.142.0)

- **`spring=dureza,amortecimento,gravidade`:** o amortecimento vai de 0.02 a 1, e o padrão, 0.2, é a mola de antes (nenhuma referência mudou). A gravidade vai de 0 a 10; 1 é a de verdade, com 100 pixels por metro.
- **O que mudou em relação ao plano:** o vento ficou na linha da `anim` (`wind=força,rajada`), e não numa linha do arquivo que muda numa `key`. Assim cada animação tem o seu vento, e a rajada (duas ondas, sem sorteio) dá voltas inteiras no loop. O vento sopra também nos tecidos (`cloth`).
- **O protótipo:** a lanterna numa vara que balança. Com `spring=0.4,0.15,2`, ela fica pendurada para baixo; sem gravidade, gira junto com a vara.
- Guia: capítulo 8, "Amortecimento, gravidade e vento". Caso `test/casos/mola_vento.weasel`.

### Parte 3: um osso que segue outro (1.143.0)

- **A escrita mudou:** `follow=osso,peso`, com vírgula, e não `follow=nariz:0.7`. O `:` fora de aspas começa os pontos de uma forma, e a linha dava erro.
- **A conta:** o osso anda, na tela, o peso do quanto o pivô do outro andou desde o desenho (com o pai dele, as `key` e o `ik`), além do que o pai deste faz. O peso vai de −2 a 2; negativo anda ao contrário, como o osso inverso do Spine.
- **Avisos:** um osso que segue a si mesmo ou um osso que depende dele (filho, ou que o segue); com `rig=bones` (o esqueleto do Godot não tem o `follow=`); nas três vistas (lá ele é feito em 2D, depois do 3D).
- **O protótipo:** o rosto com um osso de controle só. O rosto anda 70%, o nariz tudo e o cabelo de trás −0.5, e a cabeça parece virar.
- Guia: capítulo 8, "Um osso que segue outro". Casos `test/casos/segue.weasel` e `segue_ik.weasel` (o `ik` monta as matrizes por outro caminho).

### Parte 4: misturar duas poses (1.144.0)

- **A escrita é a do plano:** `anim mira blend=mira_baixo,mira_cima [frames=9]`.
- **O que mudou em relação ao plano:** no Godot, não é um `AnimationTree` com `BlendSpace1D`. A cena padrão (`rig=frames`) troca a imagem inteira a cada quadro, e o `AnimationTree` não mistura duas imagens: ficaria uma ou outra. Então o Weasel faz os quadros do meio (o quadro 0 é a primeira pose, o último é a segunda), e a `mira` vai ao Godot como uma animação comum. O ajudante ganhou `misturar("mira", valor)`, com o valor de 0 a 1, que mostra o quadro certo e só troca quando o valor muda o bastante. Funciona igual com `rig=bones` e no editor (o player mostra a mira subindo).
- **Mistura os ossos e as propriedades das formas** (a cor da mão vai de uma à outra). Uma propriedade escrita só numa das duas poses dá aviso.
- **Com as três vistas, cada vista ganha a sua mistura** (`mira_down`, `mira_right`, `mira_up`), porque a mistura é feita antes das vistas.
- Guia: capítulo 9, "Misturar duas poses", e o `misturar()` no capítulo 15. Caso `test/casos/mistura_poses.weasel`.
