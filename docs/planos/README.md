# Planos de melhorias

Esta pasta guarda propostas de melhorias. Cada arquivo explica uma ideia:
- o que muda no Weasel;
- o que muda no jogo (Godot);
- as recomendações que já foram dadas;
- o que falta decidir.

Nada aqui é documentação do Weasel. O guia fica em [docs/guia](../guia/README.md), e os testes não leem esta pasta.

Antes de fazer qualquer item, a proposta é explicada de novo, e o trabalho só começa com o seu "pode fazer".

## Ainda abertos

| Plano | Em uma frase | Situação |
|---|---|---|
| [Pacote de assets](pacote-de-assets.md) | o Claude fazendo pacotes de interface, ícones e peças no Weasel, como no vídeo do *Noct Asset Forge*: uma skill no git, `--set` e `--vary`, a borda tremida (`rough=`), `palette strict`, `weasel build`, o editor lendo a pasta ao vivo, texturas procedurais e a interface no Godot (9-slice e `Theme`) | proposta de 28/11/2026; etapa 1 (a skill `weasel` no git, o `CLAUDE.md` e o teste com o pacote vitoriano, feito por um agente novo só com a skill) feita no mesmo dia, sem versão; o teste achou 5 defeitos e mudou a ordem (consertos, texturas, fluxo, itens pequenos, Godot; decidido no mesmo dia); os consertos do `blur=` com `clip=`, do `use` com um número da `palette` e da transparência no `art pixel` na 1.82.1, no mesmo dia; a etapa 2 (as texturas `noise`, `stain` e `speck` no `pattern`, e o `dither=full`) na 1.83.0, no mesmo dia: o painel do pacote caiu de 3686 formas para 28; a etapa 3 (o `weasel build` com a linha `export`, o relatório e a folha, o `--art`, o `--bg`, o `--expr`, e o editor numa pasta do computador com a galeria) na 1.84.0, no mesmo dia; a etapa 4 (`palette strict`, `--set` e `--vary`, `rough=` e `boil=`, os cantos do `rect`, o `join=`, o `if=` do `repeat` e a textura `wood`) na 1.85.0, no mesmo dia; a etapa 5 (a interface no Godot: `godot ui=` com `slice=`, os estados pelas variantes, o `--contact` e o tema `_tema.tres` do build, conferidos no Godot 4.7.2) na 1.86.0, no mesmo dia: **as cinco etapas feitas**; a pergunta 15 (o fim de linha) espera você |
| [Traçado de imagem](tracado-de-imagem.md) | uma imagem em vector art vira um desenho do Weasel, o mais fiel possível (o protótipo erra ΔE 1,67 em média, contra 9,66 do `vetoriza.py` do ForestPatrol) | feito: etapa 1 (o módulo e a linha de comando) na 1.70.0, ΔE 1,67, igual ao protótipo, 5 a 10 vezes mais rápido; etapa 2 (Objeto › Traçado de imagem no editor) na 1.71.0, com o editor e a vista 3D aguentando os traçados grandes (uma tecla no gato: 8,6 → 0,25 s); depois, sem fundo (`--no-bg` e a caixa Fundo) na 1.72.0, igual ao Python |
| [Três vistas, uma animação](tres-vistas.md) | você desenha o personagem de frente, de lado e de costas, e o Weasel monta um esqueleto em 3D: cada movimento é animado uma vez e sai em `_down`, `_right` e `_up` (jogo visto de cima, tipo Zelda); as diagonais, se você desenhar uma vista de 3/4; e os dois lados desenhados, para um personagem assimétrico (também num jogo de plataforma) | proposta de 23/11/2026, com o teste do bichinho; as diagonais e os dois lados como possibilidades no mesmo dia; etapa 0 (o protótipo com quatro homens e o furão) feita no mesmo dia: bom para andar, correr, pular e golpear, quebra na estocada para a câmera; os originais do teste ao lado do plano; a vista Vistas em 3D proposta no mesmo dia; os 13 pontos decididos no mesmo dia (todas as recomendações); etapa 1a (as vistas, `osso.z=`, a ordem que troca, as diagonais, os dois lados e o jogo de plataforma) feita na 1.75.0, no mesmo dia; etapa 1b (os giros em 3D, `tip=`, `turns` e o Godot com esqueleto) feita na 1.76.0, no mesmo dia; etapa 2 (o editor: a vista Vistas em 3D, os botões de direção no player, o Testar ossos com `z`, `pitch` e `yaw` e o `side=` no Prender) feita na 1.77.0, no mesmo dia: plano terminado |
| [Três vistas com arte traçada](proposta-melhorias-weasel-vistas.md) | sete melhorias vindas do soldado do Zombie Escape Room (traçado de imagens geradas e montado em três vistas): medir o osso por todas as formas, a junta desenhada em cada vista, uma tela para comparar as vistas, quanto cada peça encurta, o pé no chão sozinho, o traçado com escala, prefixo e osso, e a troca de ordem por osso | proposta importada em 23/11/2026, com a análise no fim (todas fazem sentido; duas contas mudadas, a do item 1 e a do item 3; ordem sugerida em 5 etapas); etapa A (itens 3 e 7: medir pela união e pelo centro pesado, a troca por par de ossos) na 1.79.0; etapa B (itens 4 e 6: `shorten=` no `bone`, e `--out-scale`, `--prefix` e `--bone` no traçado) na 1.80.0; etapa C (item 1: `side=x,y` e `back=x,y`, a diferença pela corrente, o soldado sem esticar sem fresta nas juntas, e o `--joints`) na 1.81.0, depois do protótipo; etapa D (item 2: a `--compare`, com as linhas das juntas, do alto e do chão, e a pista das juntas pelas peças, também no `--info`; e a tela Exibir › Comparar vistas no editor, com arrastar a junta, mover a peça e a fresta na animação) feita no mesmo dia, na 1.82.0; a etapa E espera |
| [Bocas por texto](bocas-por-texto.md) | você digita uma frase, em português ou inglês, e o personagem fala (pedido do seu irmão, para o storyboard) | proposta de 12/11/2026, ampliada para inglês em 13/11; esperando você ler o capítulo de filme |
| [Limpeza da linguagem](limpeza-da-linguagem.md) | tirar o `finish inner=`, trocar nomes que confundem, componentes isolados | esperando você |
| [Problemas achados no código](problemas-achados.md) | os defeitos e os casos sem aviso que as outras sessões e o diagnóstico do guia acharam de passagem | lista de 17/11/2026, sendo resolvida (pedido de 17/11): J na 1.67.10, F, G e H na 1.67.11, os consertos pequenos na 1.67.12, os avisos e o 2 na 1.67.13: **lista resolvida**; o tema claro (Exibir › Tema) na 1.68.0 |
| [Desempenho](desempenho.md) | imagens, vídeos e sons mais rápidos: o que a análise de 15/11/2026 achou, o que já foi feito e o que falta | itens 1 a 4 na 1.48.1, item 6 na 1.48.2, item 5b na 1.48.3, item 7a na 1.48.4, item 8 na 1.48.5, item 5a na 1.48.6, itens 7d e 7e na 1.48.7 e item 7b na 1.48.8; item 9 (o editor, 9a a 9e) na 1.65.1; 8b não ajuda, 2b e 7c ficaram de lado; nada aberto |

### Ordem sugerida para o editor (editor visual e ferramentas de desenho)

**Substituída em 16/11/2026** pelas etapas da [interface no jeito do Illustrator](interface-illustrator.md) (seção 11). A tabela fica como registro; a coluna "Situação" diz onde cada item entrou. Com a etapa 7c (1.64.0), todos os itens que não ficaram fora estão feitos.

| # | O quê | Plano | Situação |
|---|---|---|---|
| 1 | Player: um botão que alterna entre repetir e tocar uma vez; ao escolher a animação, ele segue o `once`/`loop` dela. Só para ver: não escreve no código | editor visual, item 1 | ✅ 1.49.0 |
| 2 | Painel de propriedades da linha (a base dos outros painéis) | editor visual, item 2 | ✅ 1.52.0 (riscado e depois de volta: etapa 2 da interface) |
| 3 | Bézier completo (alças quebradas, ver as automáticas, dividir sem mudar a forma) | ferramentas, item 3 | ✅ 1.56.0 (etapa 4b, com a Caneta; dobrar o lado direto ficou para depois) |
| 4 | Simplificar pontos | ferramentas, item 4 | ✅ 1.57.0 (etapa 4c, com o Lápis e o Pincel; o `--simplify` na linha de comando) |
| 5 | ~~Luzes com alças e efeitos da camada~~ | editor visual, itens 6 e 4 | ➖ as luzes com alças continuam fora; os efeitos voltaram na 1.52.0 (etapa 2) |
| 6 | Ordem das camadas arrastando, e paleta | editor visual, itens 5 e 3 | ✅ paleta 1.52.0 (Amostras); camadas arrastando 1.60.0 (etapa 6a) |
| 7 | Borracha (Shift+E) | ferramentas, item 2 | ✅ 1.58.0 (etapa 5a; um buraco vira `cut=`) |
| 8 | Pincel de bolha (Shift+B) | ferramentas, item 1 | ✅ 1.58.0 (riscado e depois de volta: etapa 5a da interface) |
| 9 | Linha do tempo da animação (as `key` e o `ease`) | editor visual, item 7 | ✅ 1.62.0 (etapa 7a) |
| 10 | Filme: `at` na linha do tempo, zoom e escala com alça, transições | editor visual, item 8 | ✅ 1.63.0 (etapa 7b) |
| 11 | Acabamento e estilo de arte com prévia | editor visual, item 9 | ✅ 1.64.0 (etapa 7c) |
| 12 | ~~Emissores, caixas do jogo e exportar pelo editor~~ | editor visual, itens 10 a 12 | ➖ fora (16/11/2026) |
| 13 | Vista 3D das camadas (já existe um protótipo fora do Weasel, `weasel-camadas3d`: ver a seção 4.4 da [interface no jeito do Illustrator](interface-illustrator.md)) | ferramentas, item 5 | ✅ 1.51.0 (etapa 1b); no filme, o Palco em 3D na 1.65.0 |

Por que essa ordem:
- **1:** pequeno e já pedido.
- **3 e 4:** o Bézier e o simplificar mexem nos pontos que a borracha vai criar. Fazendo antes, ela já sai com curvas boas e poucos pontos.
- **13:** a vista 3D é a maior e a que menos muda o resultado, por isso fica no fim.

Riscados em 16/11/2026 (2, 5, 8 e 12). No mesmo dia, com a interface decidida, o 2 voltou (etapa 2), os efeitos do 5 também (as luzes com alças, não) e o 8 voltou (etapa 5); o 12 continua fora.

## Já implementados

| Plano | Em uma frase | Versões |
|---|---|---|
| ✅ [Contas novas](expressoes.md) | `smoothstep`, comparações, `c ? a : b` e `mod()` dentro de `{}` | 1.38.0 |
| ✅ [Outros estilos](estilos.md) | pixel art, ASCII, esboço, marcador, lápis de cor, giz, aquarela, cel shading, HQ, recorte, vitral, massinha e outros, a partir do mesmo desenho | 1.30.0 a 1.37.0 (fases 1 a 6) |
| ✅ [Transições](transicoes.md) | de qualquer animação para qualquer outra: `blend=` no filme, peças na sprite sheet e `trocar()` no Godot | 1.40.0, 1.41.0 e 1.43.0 |
| ✅ [Ajudante do Godot](ajudante-godot.md) | `quadros()`, `fps()`, `mostrar_quadro()` e trocar de animação na mesma fase da passada | 1.42.0 |
| ✅ [Folha de conferência](folha-de-conferencia.md) | `--contact`: um PNG com o número de cada quadro | 1.44.0 |
| ✅ [Virada e metamorfose](metamorfose.md) | o personagem de lado virando de frente (`anim … turn`, jogo) e a aranha virando jacaré (`morph=`, filme) | 1.45.0 e 1.46.0 |
| ✅ [IK e pinos: o que ficou de fora](ik-e-pinos.md) | "Testar giro" no Prender (gira os ossos só na tela) e a ponta do `ik` que move o alvo (o resto saiu na revisão de 15/11/2026) | 1.47.0; o Testar giro deu lugar ao [Testar ossos](testar-ossos.md) na 1.73.0 |
| ✅ [Velocidade automática](velocidade-automatica.md) | `speed=auto` no filme: a animação acompanha o ator andando no palco, e os pés não escorregam | 1.48.0 |
| ✅ [Interface no jeito do Illustrator](interface-illustrator.md) | vistas Código, Dividido e Design (como no Dreamweaver), barra de ferramentas, seleção, painéis e atalhos do Illustrator, e um modo só desenho para quem não programa | 1.50.0 a 1.64.0 (etapas 1 a 7c, todas em 16/11/2026; as escolhas marcadas **(R)** esperam a sua confirmação) e 1.65.0 (o Palco em 3D, seção 13, em 17/11/2026) |
| ✅ [Editor visual](editor-visual.md) | menos código digitado: repetir ou tocar uma vez no player, painéis (propriedades, paleta, efeitos, acabamento, estilo), camadas arrastando, linha do tempo da animação e o filme pela tela | 1.49.0 e, pelas etapas da interface, 1.52.0 a 1.64.0; os itens 6, 10, 11 e 12 ficaram fora |
| ✅ [Ferramentas de desenho](proposta-melhorias-weasel-lucas.md) | pincel de bolha, borracha, Bézier completo, simplificar pontos e vista 3D das camadas (pedido de quem anima um livro) | 1.51.0, 1.56.0, 1.57.0 e 1.58.0 (etapas 1b, 4b, 4c e 5a da interface) |
| ✅ [Guia novo e folha de atalhos](guia-e-atalhos.md) | o guia reescrito para quem está começando (todas as opções, faixas e padrões, com exemplos) e uma folha com todos os atalhos do editor | 1.66.0 a 1.67.9 (etapas 1 a 10, todas em 17/11/2026; tarefa B na 1.66.1 e tarefa A na 1.67.1); tarefa J (a `opacity=` da forma e do `use`) na 1.67.10 |
| ✅ [Testar ossos](testar-ossos.md) | o Prender só prende, e a ferramenta Testar ossos (tecla O) move, gira e estica os ossos só na tela, acende o que vai junto com cada um, diz a que osso uma forma segue e escreve o teste como `key` | 1.73.0 e 1.74.0 (etapas 1 e 2, em 23/11/2026) |

A fila combinada de 10/11/2026 (ajudante do Godot, contas novas, folha de conferência e transições) está toda feita.

## O que saiu

- **Traçar uma imagem** (das antigas "ideias soltas", tirado em 15/11/2026): o traçado de verdade fica nos scripts do ForestPatrol; uma versão pequena no Weasel daria muito trabalho para pouco ganho, e nenhum personagem pediu.

## Como manter esta pasta
- Uma ideia nova ganha um arquivo aqui e uma linha em "Ainda abertos".
- Quando um plano vira versão, a linha dele passa para "Já implementados", com as versões. O commit da versão conta o que foi feito.
