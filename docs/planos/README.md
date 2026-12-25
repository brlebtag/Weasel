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
| [Mapas de luz](mapas-de-luz.md) | um PNG por camada numa chamada só, degradê inteiro no `art pixel` e os mapas de normal, altura e fundo tirados do `solid` (veio do GameTests) | proposta de 25/12/2026; esperando o "pode fazer" |

### Bloqueados

**Não implementar até o usuário liberar pelo nome.** Um pedido geral, como "implemente todos os planos abertos", não vale para estes: eles são pulados. Só começam quando o usuário disser o nome, como em "vamos implementar o plano da boca de texto" ou "vamos implementar a limpeza da linguagem".

| Plano | Em uma frase | Situação |
|---|---|---|
| [Bocas por texto](bocas-por-texto.md) | você digita uma frase, em português ou inglês, e o personagem fala (pedido do seu irmão, para o storyboard) | 🔒 bloqueado em 25/12/2026 |
| [Limpeza da linguagem](limpeza-da-linguagem.md) | tirar o `finish inner=`, trocar nomes que confundem, componentes isolados | 🔒 bloqueado em 25/12/2026 |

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
| ✅ [Desempenho](desempenho.md) | imagens, vídeos e sons mais rápidos: o que a análise de 15/11/2026 achou, o que já foi feito e o que falta | 1.48.1 a 1.48.8 (itens 1 a 8) e 1.65.1 (item 9, o editor); o 8b não ajudou, e o 2b e o 7c ficaram de lado |
| ✅ [Interface no jeito do Illustrator](interface-illustrator.md) | vistas Código, Dividido e Design (como no Dreamweaver), barra de ferramentas, seleção, painéis e atalhos do Illustrator, e um modo só desenho para quem não programa | 1.50.0 a 1.64.0 (etapas 1 a 7c, todas em 16/11/2026; as escolhas marcadas **(R)** esperam a sua confirmação) e 1.65.0 (o Palco em 3D, seção 13, em 17/11/2026) |
| ✅ [Editor visual](editor-visual.md) | menos código digitado: repetir ou tocar uma vez no player, painéis (propriedades, paleta, efeitos, acabamento, estilo), camadas arrastando, linha do tempo da animação e o filme pela tela | 1.49.0 e, pelas etapas da interface, 1.52.0 a 1.64.0; os itens 6, 10, 11 e 12 ficaram fora |
| ✅ [Ferramentas de desenho](proposta-melhorias-weasel-lucas.md) | pincel de bolha, borracha, Bézier completo, simplificar pontos e vista 3D das camadas (pedido de quem anima um livro) | 1.51.0, 1.56.0, 1.57.0 e 1.58.0 (etapas 1b, 4b, 4c e 5a da interface) |
| ✅ [Guia novo e folha de atalhos](guia-e-atalhos.md) | o guia reescrito para quem está começando (todas as opções, faixas e padrões, com exemplos) e uma folha com todos os atalhos do editor | 1.66.0 a 1.67.9 (etapas 1 a 10, todas em 17/11/2026; tarefa B na 1.66.1 e tarefa A na 1.67.1); tarefa J (a `opacity=` da forma e do `use`) na 1.67.10 |
| ✅ [Problemas achados no código](problemas-achados.md) | os defeitos e os casos sem aviso que as outras sessões e o diagnóstico do guia acharam de passagem | 1.67.10 a 1.67.13 (a lista resolvida, em 17/11/2026) e 1.68.0 (o tema claro) |
| ✅ [Traçado de imagem](tracado-de-imagem.md) | uma imagem em vector art vira um desenho do Weasel, o mais fiel possível (o protótipo erra ΔE 1,67 em média, contra 9,66 do `vetoriza.py` do ForestPatrol) | 1.70.0 (a linha de comando), 1.71.0 (Objeto › Traçado de imagem no editor) e 1.72.0 (sem fundo) |
| ✅ [Testar ossos](testar-ossos.md) | o Prender só prende, e a ferramenta Testar ossos (tecla O) move, gira e estica os ossos só na tela, acende o que vai junto com cada um, diz a que osso uma forma segue e escreve o teste como `key` | 1.73.0 e 1.74.0 (etapas 1 e 2, em 23/11/2026) |
| ✅ [Três vistas, uma animação](tres-vistas.md) | você desenha o personagem de frente, de lado e de costas, e o Weasel monta um esqueleto em 3D: cada movimento é animado uma vez e sai em `_down`, `_right` e `_up` (jogo visto de cima, tipo Zelda); as diagonais, se você desenhar uma vista de 3/4; e os dois lados desenhados, para um personagem assimétrico (também num jogo de plataforma) | 1.75.0 a 1.77.0 (etapas 1a, 1b e 2, todas em 23/11/2026) |
| ✅ [Pacote de assets](pacote-de-assets.md) | o Claude fazendo pacotes de interface, ícones e peças no Weasel, como no vídeo do *Noct Asset Forge*: uma skill no git, `--set` e `--vary`, a borda tremida (`rough=`), `palette strict`, `weasel build`, o editor lendo a pasta ao vivo, texturas procedurais e a interface no Godot (9-slice e `Theme`) | 1.82.1 a 1.86.1 (a etapa 1 sem versão; os consertos, as etapas 2 a 5 e a pergunta 15 do fim de linha, todos em 28/11/2026) |
| ✅ [Conferir o desenho](conferir-o-desenho.md) | o que ajuda o Claude a conferir o que desenha: qual linha pinta um ponto (`--at`), a régua na imagem (`--grid`), o que mudou (`--diff`), os avisos do que não aparece, a foto da interface no Godot (`--godot-check`) e os GIFs do guia gerados de novo | 1.86.2 a 1.91.0 (as etapas 0 a 5, todas em 28/11/2026; da etapa 1 em diante, com as recomendações, a seu pedido) |
| ✅ [Três vistas com arte traçada](proposta-melhorias-weasel-vistas.md) | sete melhorias vindas do soldado do Zombie Escape Room (traçado de imagens geradas e montado em três vistas): medir o osso por todas as formas, a junta desenhada em cada vista, uma tela para comparar as vistas, quanto cada peça encurta, o pé no chão sozinho, o traçado com escala, prefixo e osso, e a troca de ordem por osso | 1.79.0 a 1.82.0 (etapas A a D, em 23/11/2026) e 1.92.0 (etapa E, `anim … ground`, em 29/11/2026); o esticar entre linhas fica para quando fizer falta |
| ✅ [Ferramentas de trabalho](ferramentas-de-trabalho.md) | o que tira o improviso do trabalho no Weasel: a versão de uma vez (`npm run versao`), medir em todos os desenhos (`npm run corpus`), o aviso esperado no guia, o `--diff` numa animação inteira e o editor aberto num estado certo | 1.92.1 a 1.94.0 (as etapas 1 a 5, todas em 29/11/2026; da etapa 2 em diante, com as recomendações, a seu pedido) |
| ✅ [Personagem com equipamento](personagem-com-equipamento.md) | o que o soldado pediu: o que está escondido não muda as vistas, a peça escondida que a animação mostra, `clip=` na forma, conferir todas as animações e variantes de uma vez, `--move`, o equipamento como adesivo (`--overlay`), `views lateral=flat` e as costas a partir da frente (`mirror=` na camada) | 1.94.1 a 1.101.0 (as etapas 1 a 8, todas em 30/11/2026; a 6 e a 7 com protótipo antes) |
| ✅ [Variantes no jogo](variantes-no-jogo.md) | o que o soldado achou depois do adesivo: o escondido que ainda mudava as vistas, a variante que apaga como folha inteira (`variant … sheet`), duas variantes juntas (`--variant a+b`), o `--diff` de duas folhas PNG, a cena conferida no Godot (`--godot-check`) e o `copy=` no `mirror=` | 1.101.1 a 1.107.0 (o item 1 e as etapas 2 a 7, todas em 30/11/2026; de quebra, o `mostrar_quadro()` na 1.104.1) |
| ✅ [Avisos do adesivo](avisos-do-adesivo.md) | o aviso do `--overlay` diz onde e se a diferença se vê (a regra medida no soldado), as variantes que o jogo liga uma de cada vez (`one-of=`), o erro de verdade dos adesivos ligados juntos, o `--diff` de folhas pela grade do `.tres`, e como conferir uma troca de versão | 1.108.0 e 1.109.0 (todos os itens, em 30/11/2026, com protótipo antes) |
| ✅ [Acertar uma pose](acertar-uma-pose.md) | uma pose que serve nas três vistas em poucos comandos: as vistas de um quadro lado a lado (`--compare -a`), a distância entre duas mãos e os braços cruzados (`--joints a,b`), uma pose na linha de comando (`--key`), e uma pose em 2D só numa vista (`key … view=`) | 1.110.0 a 1.112.0 (todos os itens, em 30/11/2026, com protótipo antes do 5; o `reach=` e o `upright` ficaram de fora) |
| ✅ [Pose com nome](pose-com-nome.md) | a mesma pose (a mira) em várias animações, escrita uma vez: `key 0 expr=mira`, com a parte de cada vista no próprio `expr` | 1.113.0 (01/12/2026) |
| ✅ [Posar em 3D no editor](posar-em-3d.md) | animar as três vistas no editor como se anima o 2D: arrastar um osso escreve a `key` em 3D (com o anel do `yaw`), as vistas lado a lado enquanto posa, o painel Pose (só nesta vista e as poses com nome) e os anéis na Vistas em 3D | 1.114.0 a 1.117.0 (01/12/2026; a etapa 3 com protótipo antes; a 5 já existia) |
| ✅ [O osso que não muda nada](osso-que-nao-muda.md) | a Vistas em 3D diz por que girar um osso não muda a tela (as peças de cada vista, a `key … view=`, o nada à mostra) e acende nas placas o que segue o osso | 1.118.0 e 1.119.0 (01/12/2026) |
| ✅ [Personagem grande no Godot](chefe-grande.md) | o `--move` do `use` sem posição, a memória de vídeo e o aviso acima de 4096, a folha apertada (`pack=tight`) e o aviso da peça que achata no esqueleto | 1.120.0 a 1.122.0 |
| ✅ [O tileset conferido no Godot](tileset-no-godot.md) | o `--godot-check` de um TileSet (os blocos, a colisão, os nomes e um `TileMapLayer`), e o personagem na fase de teste com um filme de um quadro | 1.123.0 |
| ✅ [A forma recortada e a ordem](recorte-e-ordem.md) | o aviso quando uma forma escrita entre a base e a recortada (`clip=` na forma) pinta por cima dela, e o `--contact` sem animação apontando para o `--vary variant=all` | 1.124.0 |
| ✅ [A variante que mostra o que ela mesma esconde](variante-que-se-desfaz.md) | o aviso quando o `show=` de uma variante (ou de uma soma `a+b`) mostra uma forma numa camada escondida | 1.125.0 |
| ✅ [O quadro em meio ponto](meio-ponto.md) | o `offset` do Sprite na cena do Godot sempre inteiro (o mais perto, o ,5 para baixo), sem mudar nenhuma imagem; e o aviso no `--godot-check` para as cenas antigas | 1.131.0 |
| ✅ [Pose com IK no editor](pose-com-ik.md) | Alt+arrastar a mão gira o pai e o avô para ela chegar ao lugar, e escreve a `key`, sem `ik` no arquivo; o `--reach` faz a mesma conta na linha de comando | 1.133.0 a 1.134.0 |
| ✅ [Curvas sob medida](curvas-sob-medida.md) | O `ease=` com quatro números, como o `cubic-bezier` do CSS, e o editor de curva no menu da linha do tempo | 1.132.0 a 1.135.0 |
| ✅ [A foto no Godot](foto-no-godot.md) | `--godot-check --foto`: o Godot fotografa a cena por quadros, a com esqueleto e o TileSet, e o Weasel compara | 1.130.0 a 1.137.0 |
| ✅ [Os terrenos do Godot no tileset](terrenos-no-tileset.md) | `tile … terrain= match=` e `terrain nome coluna,linha` gravam os terrenos no TileSet; o `--godot-check` confere; `layer … terrain=` recorta os blocos de passagem | 1.127.0 a 1.138.0 |
| ✅ [Filme longo: sugestões do vídeo "A Lenda dos Homens Sombras"](filme-longo-lenda-homens-sombras.md) | os avisos do texto com `opacity=0` e da camada atrás do ator, a soma de variantes no guia, o `in=` no `at`; renderizar em processos foi medido e não ganha | 1.126.0 e 1.139.0 |
| ✅ [Ideias do Spine](ideias-do-spine.md) | o 2.5D do Spine com a conta certa (`x,y^z`, também nas vistas), a mola com amortecimento, gravidade e vento, o `follow=`, o `blend=` com `misturar()` no Godot e as lições de desenho na skill | 1.140.0 a 1.144.0 |
| ✅ [Ícone em vários tamanhos](icone-em-varios-tamanhos.md) | `--sizes 140,64,32,16`: o ícone ou logo em cada tamanho, no fundo claro e no escuro, e os pequenos ampliados para ver os pixels | 1.145.0 |
| ✅ [A trilha do Ferret no filme](trilha-do-ferret.md) | o `audio` aceita um `.ferret`: o Weasel chama o Ferret, guarda o WAV no cache e emenda o loop; no editor, pelo servidor. Cortar no compasso fica para depois | 1.146.0 |
| ✅ [Os menus com ícones e os links da Ajuda](menus-com-icones.md) | a Ajuda leva ao guia e ao GitHub; cada item dos menus tem um ícone, como no Wombat | 1.147.0 |
| ✅ [Abrir pelo guia](abrir-pelo-guia.md) | cada exemplo do guia tem um link que abre o código na página, com os arquivos de que ele precisa; 503 dos 510 | 1.148.0 |
| ✅ [Um diagrama do Wombat no filme](diagrama-do-wombat.md) | `actor loja "loja.wombat"`: o Weasel chama o Wombat, guarda o SVG no cache e o desenha nítido com a câmera perto; no editor, pelo servidor | 1.149.0 |
| ✅ [A pose em 2D sem sobras do 3D](pose-2d-sem-sobras.md) | o `--check` avisa da mão que estica com o braço em 2D e do quadro sem nada, e para de avisar da camada que a animação mostra; `weld=` junta o contorno de duas peças (o joelho sem linha) | 1.150.0 e 1.151.0 |
| ✅ [O desenho pesado que trava o editor](desenho-pesado-no-editor.md) | telas do tamanho do traço, a imagem pronta no zoom e no cursor, abrir sem ficar preso, só o que aparece e a pintura por trás | 1.152.0 a 1.155.0 (o item 8 foi medido e ficou de fora) |
| ✅ [Pintura realista](pintura-realista.md) | `--crop`, `--layers` e `--profile` na linha de comando, e o volume pronto na forma (`inshadow=`, `inlight=`) | 1.152.0, 1.154.0 e 1.156.0 |
| ✅ [Sólidos](solidos.md) | peças com volume de verdade numa camada `solid`: qualquer ângulo com um boneco só, juntas macias, desenho na superfície, tecido, luz e sombra | 1.157.0 e 1.158.0 (os moldes de pessoa e de bicho); o relevo para o Godot ficou fora |
| ✅ [Folha com só algumas animações](folha-com-algumas-animacoes.md) | `-a "parado andar"` na folha de sprites e no Godot; o nome sem a direção vale por todas | 1.159.0 |
| ✅ [Revisão dos efeitos e dos estilos](revisao-dos-efeitos.md) | o brilho que virava disco chapado, as cores erradas com luz, as quedas de luz suaves, o `bloom=` mais rápido e as partículas com mais cores | 1.161.0 a 1.164.0 |
| ✅ [Revisão geral](revisao-geral.md) | o pacote do Godot mais rápido, o editor que avisa quando não salvou e guarda versões anteriores, o painel Camadas leve, os avisos e as buscas no editor, a folha de leitura (`--review`), a simetria, copiar o link, e os testes em paralelo, no navegador e no GitHub | 1.160.0 e 1.165.0 a 1.174.0 |
| ✅ [Efeitos de desenho](efeitos-de-desenho.md) | o contorno por fora (`outline=`), o pincel de carimbo (`stamp`), dissolver (`dissolve=`), o pontilhismo (`art stipple`), as ondas (`wave=`) e o reflexo (`reflect=`) | 1.174.0 a 1.178.0 |
| ✅ [Parâmetro do `def` no `repeat`](repeat-com-parametro-do-def.md) | a quantidade de cópias de um `repeat` vem de um parâmetro do componente: `use nuvem 640,85 n=40` | 1.179.0 |

A fila combinada de 10/11/2026 (ajudante do Godot, contas novas, folha de conferência e transições) está toda feita.

## O que saiu

- **Traçar uma imagem** (das antigas "ideias soltas", tirado em 15/11/2026): o traçado de verdade fica nos scripts do ForestPatrol; uma versão pequena no Weasel daria muito trabalho para pouco ganho, e nenhum personagem pediu.

## Como manter esta pasta
- Uma ideia nova ganha um arquivo aqui e uma linha em "Ainda abertos".
- Quando um plano vira versão, a linha dele passa para "Já implementados", com as versões. O commit da versão conta o que foi feito.
