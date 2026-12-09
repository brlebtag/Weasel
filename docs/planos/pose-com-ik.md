# Pose com IK no editor: arrastar a mão e o braço vir junto

**Situação:** feito. O Alt+arrasto no editor na 1.133.0 e o `--reach` na 1.134.0 (09/12/2026; veja "Como ficou").

**Origem:** escrito pelo Claude no Weasel, comparando com a página de apresentação do Spine (`spine-in-depth`). O Spine tem uma ferramenta de pose que usa IK em vários ossos: você arrasta a mão, e o braço inteiro acompanha.

## O problema

No editor, posar é girar um osso por vez ([capítulo 23](../guia/23-editor.md#ossos-no-desenho)): arrastar a ponta da haste gira aquele osso, e o editor escreve a `key` do quadro. Para pôr a mão num lugar (no cabo da arma, na maçaneta, na cintura), é preciso girar o ombro, depois o cotovelo, depois voltar ao ombro, até a mão chegar.

O `ik` resolve isso, mas só para quem já tem a linha `ik` no arquivo ([capítulo 8](../guia/08-ossos.md#ik-nos-ossos-ik)): `ik braco bones=ombro,cotovelo,mao target=alvo`. Isso muda o personagem de vez. A raiz e o meio passam a girar sozinhos em todas as animações, e o alvo vira um osso a mais. Para posar uma `key`, é demais.

As conferências desta conversa mostram o mesmo trabalho:

- **A pose cruzada** do soldado (plano [Acertar uma pose](acertar-uma-pose.md)): o `--joints` dá onde ficam as mãos em número, e cada tentativa é um giro à mão.
- **A mão no cabo do pé de cabra** do Carcereiro: o mesmo vai e volta entre ombro e cotovelo.

## A proposta

1. **Arrastar com Alt a ponta de um osso que tem pai e avô** (a mão de um braço de três ossos): o editor gira o avô e o pai para a ponta chegar ao lugar, com a mesma conta do `ik` do Weasel (a lei dos cossenos, em `ikVals`, [js/scene.js](../../js/scene.js)).
   - O joelho (ou o cotovelo) dobra para o mesmo lado de antes do arrasto, para o braço não virar de repente.
   - Quando o lugar fica longe demais, o braço estica até onde alcança, na direção do mouse.
   - Ao soltar, o editor escreve na `key` daquele quadro o giro dos dois ossos, como se você tivesse girado um por um. O arquivo não ganha nenhum `ik`, e um **Ctrl+Z** desfaz o gesto inteiro.
2. **A corrente de dois ossos é o padrão** (o avô e o pai). Com **Alt+Shift**, um osso só: o pai gira para a ponta apontar para o mouse, como mirar.
3. **O que fica de fora, no começo:**
   - os ossos que já são de um `ik` do arquivo (quem os gira é o `ik`, como hoje);
   - as três vistas (o giro em 3D tem os anéis do painel Pose, e a conta do IK em 3D é outra);
   - correntes de mais de dois ossos (um rabo, um tentáculo): pediriam outra conta, e o Spine também resolve só dois de cada vez.
4. **A mesma conta na linha de comando,** para o Claude: `--key` já soma uma pose sem mexer no arquivo. Uma palavra como `--reach maoD=120,300` calcularia os giros do braço para a mão chegar ali e diria a linha `key` pronta. O `--joints` confere o resultado, e o `--compare` mostra a imagem.

## No Weasel e no jogo

- **Weasel:**
  - o Alt+arrasto na ponta, em [js/app.js](../../js/app.js) (o posar dos ossos);
  - a conta de dois ossos, tirada do `ikVals` para servir também ao editor;
  - o `--reach` (talvez, para decidir);
  - o guia: o capítulo 23 (Ossos no desenho), a ajuda F1 e a tabela de atalhos.
- **O que existe não muda:** o arquivo só ganha as `key` de sempre. Os arquivos, as imagens e as exportações de hoje ficam iguais.
- **Jogo:** as mãos no lugar certo (a arma, a porta, a cintura) em menos tentativas, sem `ik` a mais nos personagens.

## Para decidir

1. **A tecla:** Alt+arrasto na ponta da haste? Recomendo: o arrasto comum continua girando um osso, como hoje. O Alt já tem outros usos: copia uma `key` na linha do tempo, e, na ferramenta Prender, Alt+clique na bolinha de um osso tira os pontos dele da escolha. São outras ferramentas, mas é preciso conferir que não brigam no desenho.
2. **O `--reach` na linha de comando:** agora ou depois? Recomendo junto, numa etapa à parte. É o que me ajudaria nas poses do jogo, que eu faço pela linha de comando.
3. **A ordem:** primeiro a conta de dois ossos separada do `ikVals`, conferida contra o `ik` do arquivo (os mesmos giros para o mesmo alvo); depois o editor; depois o `--reach`. Cada uma uma versão.
4. **Um protótipo antes?** A conta já existe no Weasel. Recomendo começar direto e conferir no editor com o soldado e o Carcereiro.

## Como ficou a primeira parte (1.133.0, 09/12/2026)

- **A conta de dois ossos** saiu do `ikVals` para uma função própria, `W.scene.ik2`, em [js/scene.js](../../js/scene.js). O `ik` do arquivo passou a usá-la sem mudar nada: os testes com `ik` e os exemplos do guia saem iguais. O teste `_naoaparece` confere a conta: a ponta chega ao alvo, com o meio dobrando para um lado ou para o outro, e longe demais estica na direção dele.
- **O Alt+arrasto no editor** ([js/app.js](../../js/app.js), `startReach` e `moveReach`), como o plano propunha:
  - a bolinha de um osso com pai e avô: o avô e o pai giram para ela chegar ao mouse, e o meio dobra para o mesmo lado de antes;
  - longe demais, o braço estica na direção do mouse;
  - **Alt+Shift**: só o pai gira, mirando;
  - a `key` do quadro ganha o giro dos dois ossos, na mesma linha, e um Ctrl+Z desfaz o gesto inteiro;
  - também vale no **Testar ossos** (só na tela), o que o plano não dizia;
  - ficam de fora, com um aviso na barra: os ossos de um `ik` do arquivo, um osso sem pai ou sem avô, e as três vistas.
- **Num pai espelhado** (escala negativa), o giro troca de sinal, como no `ikVals`. Conferido fora do editor: a mão chega ao alvo e o cotovelo fica do mesmo lado.
- **Conferido no editor**, com um braço de três ossos:
  - a mão parou onde o mouse soltou (menos de 1 pixel de diferença na tela), e o código ficou com `key 0 cotovelo=0,0,-19.7 ombro=0,0,-28`;
  - o Ctrl+Z voltou os dois de uma vez;
  - longe demais, o cotovelo ficou em 0 (o braço reto);
  - com Alt+Shift, só o cotovelo mudou;
  - no Testar ossos, a mão foi ao mouse e o código não mudou.
- **O guia:** o capítulo 23 ganhou "Puxar o braço com Alt", com um braço para treinar. Também mudaram a tabela de atalhos, a ajuda F1, o README e a skill do repositório.
- **O que falta:** o `--reach` na linha de comando (item 4), numa versão à parte, esperando o seu "pode fazer".

## Como ficou o `--reach` (1.134.0, 09/12/2026)

- **`--reach "maoD=120,300"`** gira o avô e o pai do osso para a junta dele chegar ao lugar, no quadro do `--frame` da animação do `-a`. A conta é a mesma do editor (`W.scene.ik2`), e o meio dobra para o lado de antes.
- **O que ele diz:** a linha `key` pronta, por exemplo `--reach: key 0 ombro=0,0,-1.2 cotovelo=0,0,-77.3`. A `key` vira um `--key`, somada a um que já houver, e o desenho, o `--joints` e o `--compare` saem com ela.
- **Vários ossos de uma vez:** `"maoD=… maoE=…"`, separados por espaço.
- **Longe demais:** o braço estica, e um aviso diz o tamanho do braço e quanto faltou.
- **Os erros:** um osso sem pai e avô, um osso de um `ik` do arquivo, e um desenho com três vistas (a conta é em 2D; ali o caminho continua o `--key` com o `--joints`).
- **Conferido:**
  - no braço de teste, a mão foi a 110,100;
  - no cavaleiro dos exemplos, a junta da cabeça chegou a 420,1 e 405 (o pedido era 420,405; a diferença vem de arredondar o giro a uma casa).
- **O teste:** o caso novo [test/casos/alcance.weasel](../../test/casos/alcance.weasel), e o `_naoaparece` guarda o que o `--reach` diz (perto, longe e o erro).
- Com isso, o plano está completo.
