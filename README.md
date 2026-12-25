<p align="center"><img src="docs/logo.svg" width="140" alt="Logo do Weasel: uma doninha de frente num selo escuro, com uma pincelada laranja"></p>

# Weasel — desenho por código

**[Abrir o editor online →](https://brlebtag.github.io/Weasel/)** Roda direto no navegador, sem instalar nada.

**[Guia da linguagem →](docs/guia/README.md)** Aprenda passo a passo, com um exemplo e a imagem que ele gera em cada capítulo.

Weasel é um editor web onde você **escreve uma pequena linguagem de desenho e vê a imagem sendo pintada ao vivo**. A linguagem tem formas, curvas, camadas, recortes, gradientes, hachuras, texto, componentes reutilizáveis, variáveis, esqueleto com molas, tecido que balança, braços e pernas com IK, animação com morph e eventos, **luzes que mudam a cor dos personagens, sombras projetadas, partículas e efeitos** (brilho, desfoque, rastro, bloom). Tudo exporta em **PNG, JPG, SVG, GIF e WebP animados, vídeo MP4, sprite sheet e SpriteFrames do Godot**, e filmes saem em **vídeo** (MP4, ProRes, WebM) ou sequência de PNG, com a **linha do tempo pronta para o editor de vídeo** (FCPXML e EDL), tanto no navegador quanto pela **linha de comando**.

A ideia veio do vídeo [*Claude simplesmente clonou Hollow Knight em menos de uma hora*](https://www.youtube.com/watch?v=X2cFbpQCZec&t=517s) (trecho de 8:37 a 8:42), que mostra uma ferramenta assim desenhando o Cavaleiro. O vídeo não documenta a linguagem: ela foi reconstruída a partir dos quadros. As capturas e a transcrição do código que aparece na tela estão em [`referencia/`](referencia/).

| Do vídeo | Feito no Weasel |
|---|---|
| ![Quadro do vídeo](referencia/08m37s_quadro_completo.jpg) | ![Cavaleiro pulando](docs/cavaleiro_pulo.gif) ![Coruja](docs/coruja.gif) |

![Cavaleiro à noite: a lanterna balança e a luz dela muda a cor dele](docs/noite.gif)

## Jogo e filme

O Weasel atende a dois usos, sem um atrapalhar o outro:

- **Jogo** (Godot, plataforma, top-down…): cada personagem é um arquivo `.weasel` com desenho, ossos e animações (`stand`, `jump`, `dash`…). Sai como [cena pronta do Godot](#godot) — AnimatedSprite2D, colisão, hitbox e hurtbox que mudam a cada quadro, eventos, normal map para a luz 2D e direções espelhadas —, como TileSet, ou em sprite sheet para qualquer motor. A interface (botões, painéis, barras e divisórias) sai como estilos que esticam sem deformar os cantos (9-slice), com um estado por variante, e o `weasel build` junta tudo num tema do Godot.
- **Filme** (animação longa para o YouTube): um arquivo com `film` coloca esses **mesmos arquivos** em cena como atores, divide o tempo em planos (`shot`), diz o que muda e quando (`at`) e para onde a câmera olha, com profundidade (paralaxe). A fala de referência (`audio`) mexe a boca dos personagens (lip sync) e vira legenda. No editor, a **linha do tempo** mostra planos, sons (com a forma de onda) e legendas, e arrastar um bloco muda o tempo no código. Sai em vídeo (com o som de referência) ou sequência de PNG, mais as legendas em `.srt` e a [linha do tempo para o editor de vídeo](#do-weasel-para-o-editor-de-vídeo) (FCPXML/EDL), onde ficam a mixagem final e a montagem.

**Aprendendo a linguagem?** Comece pelo [Guia da linguagem](docs/guia/README.md): aulas em ordem, do primeiro círculo até ossos, animação, luz, Godot, filme e profundidade (2.5D), com um exemplo em cada passo e a imagem que ele gera. Para consultar, o guia tem a [referência completa](docs/guia/20-referencia.md) (todo comando, com todas as opções, faixas e padrões), as [funções das contas](docs/guia/21-funcoes.md), a [linha de comando](docs/guia/22-linha-de-comando.md), o [editor](docs/guia/23-editor.md), os [atalhos do teclado](docs/guia/24-atalhos.md), os [problemas comuns](docs/guia/25-problemas.md) (o que quer dizer cada mensagem de erro) e um [glossário](docs/guia/26-glossario.md).

Corrigiu o personagem? A correção vale para o jogo e para o filme. Tudo o que é de filme está em instruções novas, e os [testes de regressão](#testes) (`npm test`) conferem que os desenhos e as exportações de jogo continuam idênticos.

![Quadros do filme de exemplo: letreiro, câmera descendo da lua, o fantasma chegando, a coruja falando com legendas e o pulo](docs/filme.jpg)

## Como rodar

O editor web não precisa de instalação nem de compilação: é HTML, CSS e JavaScript puro, sem dependências.

**Opção 1 — abrir o arquivo direto.** Dê dois cliques em `index.html` (Chrome, Edge ou Firefox).

**Opção 2 — servidor local** (útil se o navegador bloquear algo em `file://`). Na pasta do projeto (só precisa do Node.js, sem `npm install`):

```bash
npm run web
```

Depois abra <http://localhost:5317> (o endereço aparece no terminal e dá para clicar). Também mostra o endereço em IPv4 (`127.0.0.1`) e o da rede, para abrir no celular; `npm run web -- --port 8080` usa outra porta. Os arquivos ficam guardados por endereço: `localhost` e `127.0.0.1` não veem os mesmos.

**Uma pasta do computador:** `npm run web -- --dir vitoriano` abre os `.weasel` dessa pasta no lugar dos guardados no navegador. O editor grava no disco a cada mudança, recarrega o que outro programa grava lá (o Claude, o `weasel build`) e acha o `include` pelo caminho, como a linha de comando. Em `/galeria`, as peças exportadas da pasta, que se atualizam sozinhas ([guia, cap. 23](docs/guia/23-editor.md#uma-pasta-do-computador)). O endereço abre um quadro certo: `?abrir=heroi.weasel&anim=walk&frame=3&view=right&variant=noite`. Gravar só vale do próprio computador.

**Opção 3 — na internet, pelo GitHub Pages.** Abra <https://brlebtag.github.io/Weasel/>. É o mesmo `index.html` deste repositório, servido pelo GitHub: não tem servidor nem banco de dados por trás, tudo roda no seu navegador.

- **Funciona tudo o que o editor faz:** desenhar, animar, os exemplos e todas as exportações da janela **Exportar** (PNG, JPG, SVG, GIF, WebP, sprite sheet, Godot, sequência PNG, legendas). O vídeo (MP4 ou WebM) é gravado pelo próprio navegador, sem som, no Chrome e no Edge.
- **Fica só na [linha de comando](#linha-de-comando):** MP4, ProRes, vídeo com som e o render em paralelo, porque precisam do Node e do ffmpeg no seu computador.
- **Seus arquivos ficam no navegador de quem abre a página.** Cada pessoa tem a própria cópia, e nada vai para o GitHub. Como os arquivos ficam guardados por endereço, o que você salvou em `localhost:5317` não aparece no site, e vice-versa: use **Arquivo › Baixar todos os arquivos** num endereço e **Arquivo › Abrir…** no outro para levar os arquivos.

Para publicar a sua cópia (num fork, por exemplo): no GitHub, vá em **Settings → Pages**, escolha **Deploy from a branch**, o branch `master` e a pasta `/ (root)`, e salve. Em um ou dois minutos o editor aparece em `https://<seu-usuário>.github.io/Weasel/`. O arquivo vazio `.nojekyll` avisa o GitHub para publicar os arquivos como estão, sem passar pelo Jekyll.

Os arquivos ficam salvos automaticamente no navegador (localStorage, e IndexedDB quando são grandes). **Arquivo › Versões anteriores…** guarda as 20 últimas versões de cada um e traz de volta um arquivo excluído. **Arquivo › Abrir…** (Ctrl+O) aceita vários `.weasel` de uma vez (arrastar os arquivos para a janela faz o mesmo), **Salvar** (Ctrl+S) grava no mesmo arquivo do computador (Chrome e Edge; nos outros, baixa uma cópia) e **Baixar todos** junta todos num `.zip`.

## Linha de comando

A mesma linguagem roda no terminal, com o mesmo leitor e o mesmo desenho do editor web (os arquivos de `js/` são compartilhados), então a imagem sai igual. Precisa de [Node.js](https://nodejs.org) 18 ou mais novo. Instale a dependência de desenho uma vez, na pasta do projeto:

```bash
npm install
```

Depois:

```bash
node cli/weasel.js exemplos/cavaleiro.weasel
```

Isso gera `cavaleiro.png`. Também funciona `npm run weasel -- <argumentos>`, e `npm link` instala o comando `weasel` no sistema.

A entrada pode ser um arquivo, um texto direto (`-e`, com `;` separando as linhas) ou a entrada padrão (`-`):

```bash
node cli/weasel.js -e "canvas 200 200; ellipse sol 100,100 60 c=#ffb000 ink=4" -o sol.png
```

```bash
cat desenho.weasel | node cli/weasel.js - -o desenho.png
```

O formato sai da extensão de `-o` (`.png`, `.jpg`, `.gif`, `.webp`, `.svg`, `.tres`, `.zip`; vídeo em `.mp4`, `.mov`, `.webm`, `.mkv`) ou de `-f`:

| Quero… | Comando |
|---|---|
| PNG da pose parada | `node cli/weasel.js exemplos/cavaleiro.weasel -o cavaleiro.png` |
| JPG de um quadro, em 2× e recortado | `node cli/weasel.js exemplos/cavaleiro.weasel -a jump --frame 11 -s 2 --trim -o pulo.jpg` |
| Um PNG por quadro | `node cli/weasel.js exemplos/cavaleiro.weasel -a jump --frames -o quadros/pulo.png` |
| Folha de conferência: os quadros numerados, uma linha por animação, com os eventos, os pés no chão e o escorregão | `node cli/weasel.js exemplos/cavaleiro.weasel --contact -o folha.png` |
| SVG vetorial | `node cli/weasel.js exemplos/coruja.weasel -o coruja.svg` |
| Texto de um desenho com `art ascii` | `node cli/weasel.js meu.weasel -o meu.txt` |
| GIF de uma animação | `node cli/weasel.js exemplos/cavaleiro.weasel -a jump --trim -t -o pulo.gif` |
| GIF da pintura passo a passo | `node cli/weasel.js exemplos/cavaleiro.weasel -f build -o pintura.gif` |
| WebP animado (cores de verdade, transparência suave) | `node cli/weasel.js exemplos/cavaleiro.weasel -a jump --trim -t -o pulo.webp` |
| Vídeo MP4 de uma sequência de animações (para o WhatsApp) | `node cli/weasel.js exemplos/furao.weasel -a "idle_down walk_down*3" -o furao.mp4 --small` |
| Figurinha do WhatsApp (512×512, até 500 KB) | `node cli/weasel.js exemplos/furao.weasel -a idle_down -o figurinha.webp --sticker` |
| Sprite sheet (PNG + JSON) | `node cli/weasel.js exemplos/cavaleiro.weasel -f sheet -a all -s 0.5 --trim -t -o sprites.png` |
| Cena pronta do Godot (folha, normal map, .tres, .tscn e ajudante) | `node cli/weasel.js exemplos/furao.weasel -o godot/furao.tscn` |
| SpriteFrames do Godot (PNG + .tres) | `node cli/weasel.js exemplos/coruja.weasel -f godot -a all --trim -t -o godot/coruja.tres` |
| Os mapas de normal, altura e grossura de um desenho com `layer … solid`, para a luz do jogo | `node cli/weasel.js barril.weasel -t --maps normal,height,depth -o barril.png` |
| TileSet do Godot (com normal map) | `node cli/weasel.js exemplos/blocos.weasel -f godot -o godot/blocos.tres --normal` |
| Só algumas animações, em todas as direções (folha e Godot) | `node cli/weasel.js exemplos/furao.weasel -a "idle walk" -o godot/furao.tscn` |
| Todas as variantes de cor | `node cli/weasel.js exemplos/coruja.weasel -o coruja.png --variant all` |
| Exportar de novo a cada mudança | `node cli/weasel.js exemplos/coruja.weasel -a pia -o coruja.gif --watch` |
| Só verificar o código (e o que não aparece: fora do `canvas`, escondido, menor que o bloco da pixel art, um quadro de animação sem nada, texto sem contraste) | `node cli/weasel.js meu.weasel --check` |
| Ver camadas, componentes, ossos, animações e eventos | `node cli/weasel.js meu.weasel --info` |
| Achar a linha que pinta um ponto da imagem (ou as formas numa caixa) | `node cli/weasel.js meu.weasel --at 120,48` (ou `--at 100,40..140,60`) |
| Só um pedaço, ampliado (rápido num desenho pesado) | `node cli/weasel.js meu.weasel --crop 400,120,300,260 -s 4 -o rosto.png` (`--layers a,b`: só essas camadas; `--split`: um arquivo por camada; `--profile`: o tempo de cada camada) |
| A imagem com a régua do arquivo (as coordenadas do `--at`) | `node cli/weasel.js meu.weasel --grid -s 4 -o regua.png` |
| O que mudou desde outra versão (outro `.weasel` ou uma imagem) | `node cli/weasel.js meu.weasel --diff antes.weasel -o mudou.png` |
| Os quadros de uma animação que mudaram (contra outro `.weasel` ou um GIF) | `node cli/weasel.js meu.weasel --diff antes.gif -a walk --frames` |
| Mover o desenho no papel (um `.weasel` novo; depois, aumente o `canvas`) | `node cli/weasel.js meu.weasel --move 0,40 -o meu_alto.weasel` |
| Todas as animações que mudaram, com os quadros e a caixa de cada uma | `node cli/weasel.js meu.weasel --diff antes.weasel --frames` |
| Duas folhas prontas, quadro a quadro pela grade do JSON | `node cli/weasel.js folha.png --diff outra.png` |
| Todas as variantes numa folha só (uma linha por variante; também no `--compare`) | `node cli/weasel.js meu.weasel --contact --variant all -o folha.png` |
| O equipamento e as outras versões como adesivo: a folha base e, de cada variante, só o que ela muda (no Godot, `variante("armado", true)`) | `node cli/weasel.js meu.weasel --overlay -o godot/meu.tscn` |
| A interface de um pacote conferida no Godot 4 (a foto e o estilo de cada controle) | `node cli/weasel.js build pacote --godot-check --godot C:/Godot` |
| A cena do personagem conferida no Godot 4 (as pistas, os quadros, os adesivos) | `node cli/weasel.js godot/meu.tscn --godot-check --godot C:/Godot` |
| A cena fotografada no Godot, quadro a quadro, e comparada com as folhas | `node cli/weasel.js godot/meu.tscn --godot-check --foto --godot C:/Godot` |
| A cena com esqueleto fotografada no Godot e comparada com o desenho | `node cli/weasel.js meu.weasel -o godot/meu.tscn --godot-check --foto --godot C:/Godot` |
| O TileSet fotografado no Godot: cada bloco com o nome, e os terrenos pintados | `node cli/weasel.js godot/blocos.tres --godot-check --foto --godot C:/Godot` |
| O TileSet conferido no Godot 4 (os blocos, a colisão, os nomes contra os `tile`) | `node cli/weasel.js blocos.weasel -o godot/blocos.tres --godot-check --godot C:/Godot` |
| Os personagens na fase de teste, com a luz (um filme de um quadro, com a fase e os personagens como `actor`) | `node cli/weasel.js amostra.weasel -o amostra.png --frame 0` |
| As vistas de um quadro de animação lado a lado, e a distância entre as mãos em cada uma | `node cli/weasel.js meu.weasel --compare -a mira --joints maoD,maoE` |
| Tentar uma pose sem mexer no arquivo | `node cli/weasel.js meu.weasel --compare -a mira --key "bracoD.pitch=100" --joints maoD,maoE` |
| Pôr a mão num lugar (o ombro e o cotovelo giram) | `node cli/weasel.js meu.weasel -a pega --frame 4 --reach "maoD=120,300" --joints maoD` |
| Menos pontos num desenho vetorizado (grava `vetorizado_simple.weasel`) | `node cli/weasel.js vetorizado.weasel --simplify 1.5` |
| Traçar uma imagem: vira um desenho `.weasel` (formas, cores e degradês da imagem) | `node cli/weasel.js imagem.png -o desenho.weasel` |
| Olhar uma peça clara num fundo escuro, sem mexer no arquivo | `node cli/weasel.js icone.weasel --bg 5a6070 -s 4 -o olhar.png` |
| A peça noutro estilo (no lugar da linha `art`) | `node cli/weasel.js botao.weasel --art "pixel size=2" -t -o botao_pixel.png` |
| Uma imagem por expressão (`expr`): os retratos de um diálogo | `node cli/weasel.js goblin.weasel --expr all -t` |
| O valor de um `let` só nesta exportação | `node cli/weasel.js estrela.weasel --set pontas=7 -o estrela7.png` |
| Folha de leitura: o desenho, a silhueta, os valores em cinza e pequeno (`-a`: uma linha por animação) | `node cli/weasel.js heroi.weasel --review -o ler.png` |
| Um ícone ou logo em vários tamanhos, no fundo claro e no escuro, e os pequenos ampliados para ver os pixels | `node cli/weasel.js logo.weasel --sizes 140,64,32,16 -o tamanhos.png` |
| Uma folha de opções: o desenho uma vez por valor (dois `--vary`: uma tabela) | `node cli/weasel.js estrela.weasel --vary pontas=4..7 --vary seed=0,1 -o opcoes.png` |
| Os estilos de um botão para o Godot (`godot ui=`): a imagem e o StyleBoxTexture de cada estado | `node cli/weasel.js botao.weasel -o ui/botao.tres` |
| Um pacote de peças inteiro: `pasta/src/*.weasel` → `pasta/assets/`, com as linhas `export`, o relatório e a folha `_folha.png` ([guia, cap. 22](docs/guia/22-linha-de-comando.md#um-pacote-de-peças-weasel-build)) | `node cli/weasel.js build vitoriano` |
| A versão em pixel art do pacote | `node cli/weasel.js build vitoriano --art "pixel size=2" -o vitoriano/assets/pixel` |

No `.tscn`, `--no-normal` tira o normal map, `--no-mirror` não gera o lado espelhado e `--rig` exporta com [esqueleto de verdade](#esqueleto-de-verdade-experimental) (`--no-rig` volta para os quadros); no `-f godot`, `--normal` acrescenta o normal map. Outras opções: `-q` (qualidade do JPG), `--layout grid|rows`, `--cols`, `--padding`, `--speed` (velocidade da pintura), `--dither` (GIF com pontilhado, menos faixas em brilhos e degradês), `--guides` (inclui camadas `guide`), `--refs` (desenha as imagens guia por baixo), `--trajectory[=pontos]` (o caminho dos pés de `feet=`, ou desses pontos, em todos os quadros, numerado), `--quiet`. A lista completa sai com `--help`. Com `--watch`, mudanças nos arquivos de `include` também disparam a exportação.

### Filmes na linha de comando

| Quero… | Comando |
|---|---|
| Vídeo MP4 (H.264) do filme todo | `node cli/weasel.js exemplos/filme.weasel -o filme.mp4` |
| ProRes para o editor de vídeo, um arquivo por plano | `node cli/weasel.js exemplos/filme.weasel -o render/filme.mov --shots` |
| ProRes 4444 com fundo transparente | `node cli/weasel.js titulo.weasel -o titulo.mov -t` |
| Prévia rápida em meia resolução | `node cli/weasel.js exemplos/filme.weasel -o previa.mp4 -s 0.5` |
| Só um plano, ou só um trecho | `--shot pulo` · `--from 10s --to 20s` (também `48f`, `1m30s` ou `00:01:12`) |
| Sequência de PNG | `node cli/weasel.js exemplos/filme.weasel --frames -o quadros/q.png` |
| Um quadro (capa, miniatura) | `node cli/weasel.js exemplos/filme.weasel -o capa.png --time 4s` |
| Folha de conferência: uma linha por plano, um quadro a cada segundo (`--contact=5`: a cada 5), com o tempo | `node cli/weasel.js exemplos/filme.weasel --contact -o folha.png` |
| Planos, tempos, atores, sons e legendas | `node cli/weasel.js exemplos/filme.weasel --info` |
| Só o som de referência (a mistura dos `audio`) | `node cli/weasel.js exemplos/filme.weasel -o som.wav` |
| Revisão com as legendas desenhadas | `node cli/weasel.js exemplos/filme.weasel -o revisao.mp4 -s 0.5 --burn-subs` |
| Vídeo menor, para mandar (WhatsApp, e-mail) | `node cli/weasel.js exemplos/filme.weasel -o para_mandar.mp4 --small --burn-subs` |
| Vídeo sem som, legendas em .vtt | `node cli/weasel.js exemplos/filme.weasel -o filme.mp4 --no-audio --subs vtt` |
| Um vídeo por plano e a linha do tempo para o editor de vídeo | `node cli/weasel.js exemplos/filme.weasel -o render/filme.mov --shots --fcpxml --edl` |
| Só a linha do tempo (os vídeos já foram renderizados) | `node cli/weasel.js exemplos/filme.weasel -o render/filme.fcpxml --shots --ext mov` |

Vídeo precisa do [ffmpeg](https://ffmpeg.org) instalado (no Windows: `winget install ffmpeg`; ou `--ffmpeg <caminho>`). Os quadros são renderizados em paralelo (`-j`, padrão: núcleos − 1, até 8) e entram no ffmpeg em ordem; o vídeo sai idêntico ao render numa thread só. MP4 sai em H.264 BT.709 (qualidade `--crf`, padrão 18), `.mov` em ProRes 422 HQ (ou 4444 com `-t`), o que os editores de vídeo abrem com mais facilidade, e `.webm` em VP9. O padrão é pensado para o YouTube e para o editor de vídeo, que recomprimem; para mandar o vídeo direto para alguém, `--small` gasta um pouco mais de tempo no ffmpeg (preset `slow` com `tune animation`, que comprime bem as cores lisas do desenho) e usa CRF 23 e som a 128k: no filme de exemplo, de 4,1 MB para 1,8 MB, sem diferença que se veja. No `.webm`, `--small` usa CRF 36 e som a 96k; `--crf` continua valendo junto. A sequência de imagens leva o número do quadro do filme no nome (`q_00264.png`), então um trecho exportado depois se encaixa no lugar certo.

Os `audio` do filme entram misturados no vídeo (AAC no MP4/MKV, PCM no MOV, Opus no WebM), no lugar e no volume certos, para conferir o tempo; `--no-audio` tira. As legendas saem ao lado do vídeo, com o mesmo nome (`filme.srt`; outras línguas como `filme.en.srt`), contadas do começo do trecho exportado; `--subs vtt` troca o formato, `--subs none` não grava, `--burn-subs` (ou `film subs=burn`) desenha na imagem e `--lang` escolhe a língua desenhada.

### Do Weasel para o editor de vídeo

```
node cli/weasel.js exemplos/filme.weasel -o render/filme.mov --shots --fcpxml --edl
```

Sai um vídeo por plano (`filme_abertura.mov`, `filme_encontro.mov`…), as legendas e a linha do tempo em dois formatos:

| Arquivo | Abre em | O que tem |
|---|---|---|
| `filme.fcpxml` | DaVinci Resolve (**Arquivo → Importar → Linha do tempo**) e Final Cut Pro (**Arquivo → Importar → XML**) | Os vídeos em sequência na trilha de vídeo; cada `audio` numa trilha de som, no lugar certo e com o volume (`vol=`) aplicado; um marcador no começo de cada plano. Aponta para os arquivos pelo caminho completo. |
| `filme.edl` | Premiere (**Arquivo → Importar**), Resolve e quase todos os editores | Os mesmos cortes, no formato CMX3600. O EDL acha cada arquivo pelo nome (`* FROM CLIP NAME`): ponha os vídeos e os sons no projeto antes de importar. O volume vai só como comentário. |
| `filme.srt` | Todos (e o YouTube) | As legendas do trecho, alinhadas com a linha do tempo. |

- Com `--fcpxml`/`--edl` o vídeo sai **sem o som misturado**: cada som vai na sua trilha, para a mixagem ser feita no editor. Os sons são os arquivos originais dos `audio` (`som/coruja_fala.wav`); um `loop` vira um clipe por volta.
- Sem `--shots` sai um vídeo só, com os planos como marcadores. Com `--shot pulo`, a linha do tempo é só daquele plano.
- Já renderizou os vídeos? `-o render/filme.fcpxml` (ou `.edl`) grava só a linha do tempo, apontando para os vídeos com os nomes que a linha de comando dá; `--ext mov` diz a extensão deles (padrão `mp4`).
- O EDL começa em 01:00:00:00, como as linhas do tempo dos editores; o FCPXML começa em 0.
- No editor web, **Exportar → Editor de vídeo** faz o mesmo `.zip` (FCPXML, EDL e `.srt`). Escolha se os vídeos estão num arquivo só ou num por plano, o formato deles e a pasta do projeto (onde ficam os vídeos e o `.weasel` com a pasta dos sons); a pasta fica guardada no navegador.

Erros aparecem como num compilador, com arquivo, linha e coluna:

```
ruim.weasel:3:22: erro: cor desconhecida "nada"
  3 | ellipse a 100,100 40 c=nada bone=x
    |                      ^^^^^^
weasel: 1 erro(s); nada foi exportado (use --force para exportar ignorando as linhas com erro).
```

Com erros, nada é exportado e o código de saída é 1 (`--force` exporta ignorando as linhas com erro, como o editor faz). Opções erradas saem com 2. Avisos não impedem a exportação.

## A interface

No alto ficam a barra de menus (Arquivo, Editar, Objeto, Exibir, Janela e Ajuda), as três vistas e o **Exportar**. À esquerda do desenho fica a barra de ferramentas e, embaixo de tudo, a barra de status. Os botões das barras mostram só um ícone: pare o mouse em cima de um para ver o nome, a letra e o que ele faz. As chaves (Guias, Ossos, Réguas…) ficam no menu **Exibir**, com ✓ quando estão ligadas. Cada item dos menus tem um ícone, o mesmo dos botões das barras quando existe um (as ferramentas, as chaves, os botões de alinhar).

| Área | O que faz |
|---|---|
| **Arquivos** (acima do código) | Troca de arquivo, cria, renomeia e exclui. `include` encontra os outros arquivos da lista pelo nome. |
| **Editor** (esquerda) | Código com cores, números de linha, erros na margem e sugestões enquanto você digita. A barra de baixo mostra os erros (clique para ver a lista) e o que está sob o cursor. |
| **Desenho** (direita) | Redesenha a cada tecla (num desenho pesado, o cursor, o zoom e a Mão usam a imagem já pronta, e a nítida é pintada por trás, sem travar a página; se a aba travar, o arquivo abre depois só com o código e o botão **Pintar assim mesmo**). Roda do mouse aproxima; a **Mão** (H), o **Espaço** segurado ou o botão do meio movem a vista; **Ctrl+0** (ou o botão no canto da barra de baixo) enquadra de novo. |
| **Vistas** (no alto, à direita) | **Código** (só o código), **Dividido** (o código e o desenho) e **Design** (só o desenho, com os erros na barra de baixo: clicar num abre o Dividido na linha). Também no menu Exibir; a vista fica guardada no navegador. |
| **Ferramentas** (à esquerda do desenho) | **Seleção** (V): clique escolhe a forma, com a caixa de mover, girar e esticar; apertar e arrastar move; **Alt**+arrastar leva uma cópia; arrastar no vazio faz a **caixa de seleção** (Shift soma, Alt tira); clique no vazio tira a escolha. **Seleção direta** (A): os pontos e as alças (arrastar no vazio também faz a caixa). **Varinha mágica** (Y): clique numa forma escolhe todas com a mesma cor de preenchimento. **Laço** (Q): arraste em volta das formas. **Caneta** (P): o clique põe um canto, e arrastar puxa as alças (Alt, no meio: só a de saída). **Curvatura** (Shift+~): cada clique, um ponto liso (duplo clique, um canto). Nas duas, clicar no primeiro ponto fecha um `shape`, e Enter ou Esc termina um `stroke`. **Ponto de ancoragem** (Shift+C): clique num ponto troca canto e liso; arrastar puxa alças; arrastar um lado da alça mexe só nele. **Retângulo** (M), **Elipse** (L), **Polígono**, **Estrela** e **Linha** (`\`): arraste para desenhar (Shift: quadrado, círculo, 45° ou em pé; Alt: do centro; ↑ e ↓ mudam os lados e as pontas; um clique põe uma de tamanho padrão). **Pincel** (B): o arraste vira um `stroke` com as pontas afinando (`taper=`). **Lápis** (N): o arraste vira um `stroke` com poucos pontos (terminando perto do começo, um `shape`). Nos dois, `[` e `]` mudam a grossura. **Pincel de bolha** (Shift+B): o arraste pinta uma área cheia, que se junta às formas da mesma cor que toca. **Borracha** (Shift+E): tira área das formas escolhidas (sem escolha, das da camada); num `stroke`, corta o traço. Nos dois, `[` e `]` mudam o tamanho. Na casa da Borracha, a **Tesoura** (C: um clique corta o traço; numa forma fechada, dois cliques na borda a dividem numa reta) e a **Faca** (o arraste corta as formas que atravessa). Na casa do Lápis, a **Junção** (da ponta de um traço até a de outro), a **Borracha de caminho** (apaga o pedaço do traço por onde passa) e o **Suavizar** (alisa a forma escolhida onde o arraste passa). **Construtor de formas** (Shift+M): com duas formas ou mais escolhidas, o arraste junta as regiões por onde passa (com Alt, apaga). **Texto** (T): um clique põe o texto e abre a caixinha das letras (clicar num texto muda as letras). **Conta-gotas** (I): clique numa forma copia a pintura dela para as escolhidas (Alt+clique pinta a forma com as caixinhas). **Degradê** (G): arraste sobre a forma para criar ou mudar o `gradient` dela. As casas com um triangulinho guardam mais de uma ferramenta: segure o botão (ou o botão direito nele) para escolher. No pé da barra, as **caixinhas de preenchimento e contorno**: as formas novas saem com elas; com uma forma escolhida, mostram a pintura dela e pintam a forma. **Medir**, **Prender** (Shift+P), **Testar ossos** (O), **Mão** (H; ou segure o Espaço) e **Zoom** (Z; Alt+clique afasta). No filme, só as duas seleções, a Mão e o Zoom. Escolher no desenho não leva o foco para o código: o código vai até a linha, e as teclas continuam no desenho. |
| **Barra de status** (embaixo) | Os erros, o caminho da escolha (`arquivo › camada › forma`; clicar na camada escolhe ela inteira, no Design), a linha do código, as coordenadas, a variante de cores, a prévia do def e o zoom (clicar no número volta a 100%). |
| **Exibir:** Guias / Hitboxes / Ossos / Papel vegetal / Trajetória; a **variante** (barra de baixo) | Mostram as camadas `guide`, as luzes (ícone e alcance), os pontos de encaixe e a grade do tileset, as caixas de colisão do jogo (desligado, só a da linha do cursor), o esqueleto (ossos com mola ou movimento sozinho em amarelo), os quadros vizinhos da animação, o caminho dos pontos em todos os quadros (com `feet=`, também quanto o personagem anda sem os pés escorregarem) e escolhem a variante de cores. Com **Ossos** ligado, uma animação escolhida e o player parado, arrastar a bolinha de um osso o move e arrastar a alça verde o gira: o Weasel escreve a `key` daquele quadro. Com Alt, arrastar a bolinha de uma mão puxa o braço: o pai e o avô dela giram para ela chegar ao mouse (Alt+Shift: só o pai, mirando). Na ponta de um `ik` com `target=`, a bolinha move o alvo (a `key` vai para o osso do alvo). |
| **Referências** (menu Janela) | O painel das imagens guia (`ref`): **Adicionar imagem…** escreve a linha `ref` e guarda a imagem no navegador; em cada uma, liga/desliga, opacidade e cadeado (`lock`). Uma imagem solta arrasta no desenho (por dentro move, pelo canto muda o tamanho). Não saem na exportação. Arrastar uma imagem do computador para a janela também escreve o `ref`, abaixo do `canvas` (solta no desenho, fica no ponto onde caiu). |
| **Camadas** (coluna da direita; menu Janela) | A árvore das camadas, na ordem do código, cada uma com as linhas que desenham nela (a cópia de um componente é a linha do `use`; o que vem de um `include`, a linha do `include`). Clique escolhe uma linha, **Ctrl+clique** soma ou tira, **Shift+clique** pega um trecho, e o nome da camada escolhe todas as linhas dela; no desenho, **Shift+clique** numa forma também soma ou tira. Com duas ou mais escolhidas, as formas ganham um contorno azul e uma caixa tracejada: arraste uma delas (ou o **✥** do meio) para mover todas, e a bolinha verde para girar em volta do meio da caixa (**Shift**: de 15 em 15 graus). Os pontos de `shape`, `stroke` e `line` giram; `ellipse`, `rect`, `text` e `use` mudam de lugar e ganham `rot=` (ou têm o `rot=` somado); o círculo e o `emitter` só mudam de lugar. Os quadradinhos azuis nos cantos e no meio dos lados da caixa esticam tudo junto: o lado de lá fica parado (**Alt**: o meio), **Shift** mantém a proporção e passar para o outro lado espelha. Os pontos e as alças de curva esticam; a `ellipse` muda o raio (o círculo vira `rx,ry` se a largura e a altura mudam diferente); o `rect` muda a largura e a altura; o `text` muda o `size=` pela altura (esticar só para o lado não muda as letras); o `use` ganha `scale=` e, espelhando, `flip=`; o `emitter` só anda. Uma forma girada esticada de lado não entorta: ganha o giro e o tamanho mais perto. O `w=`, o `ink=` e o `r=` dos cantos não mudam. Um arraste é um Ctrl+Z só, e **Esc** solta a escolha. Ficam paradas, apagadas no painel, as linhas com `{contas}` na posição, as cópias de `repeat`, o que vem de `include`, os espelhos (`mirror=`) e os membros com IK; ao esticar, também as que têm `{contas}` no tamanho, no `size=`, no `scale=` ou no `rot=`. O **olho** à direita de cada linha e de cada camada liga e desliga o `hidden` dela (fechado e laranja: escondida; a linha fica em itálico). **Ctrl+3** faz o mesmo nas linhas escolhidas ou, sem escolha, nas linhas do cursor (com o foco no código, também o **Ctrl+H**): se alguma aparece, todas somem; se todas estão escondidas, todas voltam. O `hidden` entra depois da última palavra antes do `:`, e um Ctrl+Z desfaz. Vale para `shape`, `stroke`, `line`, `ellipse`, `rect`, `text`, `emitter`, `layer`, `ref` e `actor`; o `use` e o `include` não têm `hidden` (o olho não aparece). **Arrastar** uma linha muda o lugar dela no código (solta no nome de uma camada, vai para a frente dela, e **Objeto › Mandar para a camada** faz o mesmo com a escolha); arrastar o nome de uma camada muda a ordem das camadas (o bloco dela anda no código). O **＋** cria `layer layer1` logo acima da camada onde se desenha (marcada com uma barrinha laranja), o **duplo clique** num nome renomeia a linha e as que apontam para o nome (`clip=`, `cut=`, `inkon=`, `key forma.prop=`…) e a **lixeira** apaga a camada com as formas dela. O título de cada parte da coluna da direita dobra e desdobra. Não aparece em filmes. |
| **Camadas em 3D** (menu Exibir, ou o botão de camadas na barra de status) | Afasta as camadas no espaço para ver o que fica na frente de quê: cada linha do painel Camadas vira uma peça, a camada de baixo no fundo. Arraste para girar; Espaço, a Mão ou o botão do meio movem; a roda aproxima; Ctrl+0 volta de frente. Clique numa peça escolhe a linha dela (Shift soma ou tira), e as setas, Ctrl+3, Ctrl+D e Ctrl+Z valem como no desenho. A barrinha de cima tem Explodir, De frente, De lado, Juntar, quanto as camadas e as formas de cada camada se afastam e as molduras com os nomes (o olho de cada nome esconde a camada só ali). O mouse numa linha do painel Camadas apaga as outras peças. Acompanha o player, sem estilo de arte e sem os halos das luzes. Num filme, vira o **Palco em 3D** (abaixo); num desenho com três vistas, as **Vistas em 3D** (abaixo). |
| **Vistas em 3D** (num desenho com `layer … view=`: menu Exibir, ou o mesmo botão) | O boneco que o Weasel montou em 3D, com as vistas desenhadas em pé em volta dele (só aparece a virada para quem olha; a escondida deixa a marca no chão): o corpo em cinza, os ossos em vermelho e uma bolinha em cada junta, verde quando a profundidade foi lida nas peças, azul quando é o `side=` (ou o `lat=`) e vermelha quando foi adivinhada. **Por fora**, **De cima**, um botão para cada vista desenhada (gira até ela e mostra só aquela) e **Câmera do jogo** (a inclinação do `views tilt=`); Ctrl+0 alinha com a vista principal. Clique num osso: a profundidade e de onde veio, a linha do `bone` no código e, em amarelo, o caminho da ponta dele na animação do player. |
| **Palco em 3D** (num filme: menu Exibir, ou o mesmo botão) | O filme visto de fora, no quadro do player: cada camada e cada ator vira uma placa na distância do `depth=` dela, e a câmera do filme é uma pirâmide amarela. **Por fora**, **Da câmera** (o quadro do player, com o que fica fora escurecido) e **De lado**; **Distâncias** aperta as distâncias para tudo caber (toda à direita, as de verdade), e **Mesma distância** afasta as placas de mesma profundidade. Clique numa placa escolhe o ator (painel Filme) e leva o código à linha dele ou à da camada. Só para olhar, sem transição, estilo de arte, acabamento e escurecer da câmera. |
| **Propriedades e Amostras** (coluna da direita; menu Janela) | Propriedades mostra o que está escolhido (sem escolha, a forma da linha do cursor; sem forma, o tamanho do `canvas` e o fundo): X, Y, largura, altura e ângulo; preenchimento, contorno, grossura, largura do traço, cantos, afinar, pontas, tracejado e opacidade; no texto, as letras, o tamanho, a fonte, negrito, itálico e alinhamento; e a camada (opacidade, mistura e efeitos). Enter grava, ↑ e ↓ mudam o número, arrastar o nome do campo também, ↺ tira o atributo; cada mudança é um Ctrl+Z. Amostras são a `palette`: clique numa cor pinta o preenchimento (Alt, ou Contorno marcado, o contorno; sem escolha, a cor vai para as caixinhas da barra de ferramentas), as espessuras vão para o `ink=` ou o `w=`, os gradientes e padrões também, as variantes trocam com um clique, e **+ nova** guarda a cor da forma escolhida. Os menus **Texto** e **Efeito** fazem o mesmo pelo menu. |
| **Escolher e organizar** (menus Editar, Objeto e Selecionar) | **Ctrl+C**, **Ctrl+X** e **Ctrl+V** copiam, recortam e colam as formas escolhidas: o que vai para a área de transferência é o texto das linhas (dá para colar no código ou em outro arquivo), e o Ctrl+V põe as formas no fim da camada, no meio da vista. **Ctrl+F** cola logo na frente da escolha, no mesmo lugar, e **Ctrl+B** logo atrás. Um nome que já existe ganha número (`asa_1`); depois de um Ctrl+X, colar devolve os nomes. **Delete** apaga as formas (na Seleção direta, o ponto escolhido) e avisa se o nome de uma ainda aparece em outra linha. **Ctrl+]** e **Ctrl+[** sobem e descem a forma na camada, e com **Shift** ela vai para a frente ou para trás de tudo: a linha muda de lugar no código, com os comentários logo acima dela. **Ctrl+D** repete a última transformação (mover, girar ou esticar, pelo desenho, pelas setas ou por Propriedades); depois de um Alt+arrastar, ele faz outra cópia com o mesmo passo (cópias em fila). **Selecionar**: Tudo (Ctrl+A; sem as escondidas e as das camadas guia), Nada (Ctrl+Shift+A ou Esc), Inverter e A mesma (cor de preenchimento, cor do contorno ou camada). As linhas de dentro de um `repeat` não se copiam nem se apagam pelo desenho. |
| **Grupos, travas e alinhar** (menu Objeto) | `group nome` … `end` junta linhas, e `lock` trava uma forma, um `use`, um grupo ou uma camada: os dois só valem no editor (a imagem não muda). Um clique com a Seleção (V) numa forma de um grupo escolhe o grupo inteiro; a Seleção direta (A) pega uma forma só; o duplo clique entra no grupo (o resto do desenho fica apagado e parado) e o Esc sai. **Ctrl+G** agrupa as escolhidas (o editor escreve `group group1` … `end` em volta delas, no lugar da de cima) e **Ctrl+Shift+G** desfaz o grupo. **Ctrl+2** trava a escolha (o clique passa para o que está embaixo), **Ctrl+Alt+2** destrava tudo menos as camadas, e o cadeado do painel Camadas põe e tira o `lock` de uma linha. **Alinhar** (no menu e no painel Propriedades): à esquerda, ao centro, à direita, em cima, no meio, embaixo, e distribuir três ou mais; pela caixa de todas, ou na prancheta quando é uma peça só. Copiar, colar, apagar, organizar e o Alt+arrastar levam o grupo inteiro. |
| **Prévia do def** | Com o cursor entre `def` e `end`, o desenho dá lugar ao componente sozinho, num papel do tamanho dele, com uma cruz rosa no `0,0` (o ponto que vai para o `x,y` do `use`). Um `def` sem `use` aparece na hora; um já usado, com esta chave ligada (na barra de baixo; ela só aparece com o cursor num `def`). O painel **Prévia** tem cada parâmetro: número (escreva ou arraste o nome para os lados; Shift, 10×), cor (seletor, `#hex`, nome da `palette` ou `none`), gradiente ou padrão (lista). Ele não muda o código: os valores ficam enquanto a página está aberta; **Voltar ao padrão** desfaz e **Copiar como use** copia uma linha `use` com o que mudou. As alças mudam as linhas do `def`, nas coordenadas dele. A prévia é parada (sem animação, luzes, caixas, camada e osso do `use`); um erro que só um valor do painel causa aparece no painel. |
| **Símbolos** (coluna da direita; menu Janela; Objeto › Símbolo) | Os símbolos do Weasel são os componentes: o `def` é o símbolo e cada `use` é uma cópia dele. O painel mostra cada `def` com uma miniatura (com os parâmetros padrão) e o número de `use`. **Arraste** uma miniatura para o desenho e sai `use nome x,y` na camada onde se desenha (**Colocar**: no meio da vista). **F8** (ou o ＋) faz das formas escolhidas um `def` novo (`symbol1`…), com o `0,0` no meio delas, logo depois do último `def` do arquivo, e deixa um `use` no lugar. **Duplo clique** num `use` (ou na miniatura, ou **Editar**) entra no símbolo, com a prévia: lá dentro, escolher, mover, esticar, girar, apagar, agrupar e criar outro símbolo valem como no desenho; **Esc** ou duplo clique no vazio sai e escolhe de novo o `use`. **Quebrar vínculo** troca os `use` escolhidos pelas formas do `def`, no lugar, tamanho, giro e espelho deles: os parâmetros e as `{contas}` viram valores, `ink=` e `w=` engrossam com o `scale=`, e o `opacity=` e o `z=` do `use` passam para cada forma (não vale com `repeat` no `def`, nem com `bone=`, `cloth=`, `billboard` ou `{contas}` na posição do `use`). **Duplo clique no nome** renomeia o `def` e os `use`; **Apagar** só apaga um `def` sem `use`. Um gesto, um Ctrl+Z. Não aparece em filmes. |
| **Réguas** (Ctrl+R) | Réguas em pixels em cima e à esquerda do desenho. Arraste de uma régua para dentro do desenho e sai uma **linha guia** (da régua de cima, deitada; da da esquerda, em pé). Arraste a linha para mudá-la de lugar; solte-a em cima de uma régua para apagá-la; duplo clique no quadradinho do canto apaga todas. Os pontos arrastados, a forma inteira (pelas bordas e pelo meio), o lado ou o canto que você estica e a escolha do painel **Camadas** grudam nas linhas a menos de 6 pixels da tela; segure **Ctrl** durante o arraste para não grudar. A linha nova gruda nas bordas e no meio do papel e nos pontos da forma do cursor. As linhas ficam neste navegador, por arquivo (vão junto ao renomear), e não entram no código nem na exportação. Não é o **Guias** do menu Exibir (que mostra as camadas `guide`). Não aparece em filmes. |
| **Medir** (barra de ferramentas) | Arraste no desenho de um ponto a outro: a régua amarela mostra a distância, o ângulo (em graus, como no `rot=`: positivo gira no sentido do relógio) e quanto anda em x e em y. As pontas grudam nos pontos da forma do cursor e nas linhas guia (**Ctrl**: não grudam); com **Shift**, de 45 em 45 graus. Arraste uma ponta para ajustar; um clique ou **Esc** tira a medida. Com o Medir ligado, arrastar no desenho mede em vez de mexer nos pontos. Não aparece em filmes. |
| **Prender** (Shift+P) | Mostra os pontos de todos os `shape`, `stroke` e `line`, cada um na cor do osso a que está preso (`@osso`); os soltos ficam cinza. Clique escolhe (**Shift** soma, **Alt** tira) e arrastar no fundo faz uma caixa; pontos no mesmo lugar (formas coladas) vêm juntos, e clicar de novo pega só o de uma forma. O botão direito abre o menu: os ossos (o mais perto primeiro), o peso (`@osso:0.5`), **Cada um no osso mais perto** e **Soltar**; um Ctrl+Z desfaz tudo. Com o painel Camadas aberto, só as formas escolhidas nele. Um clique na bolinha de um osso escolhe os pontos presos a ele; **Esc** tira a escolha. Nas três vistas, na vista de lado, arrastar a bolinha de um osso para os lados escreve o `side=` dele (num jogo de plataforma, o `lat=`, de frente ou de costas), e o duplo clique apaga. O Prender só prende: para mexer nos ossos, use o **Testar ossos**. Não aparece em filmes. |
| **Testar ossos** (O) | Mexe nos ossos **só na tela**, para ver se tudo está conectado: arrastar a bolinha move, a ponta da haste gira (Shift: de 15 em 15 graus), o quadradinho no meio da haste estica (Shift: por igual); duplo clique numa alça volta o osso; Alt ao arrastar a bolinha de uma mão puxa o braço (o pai e o avô giram). O `ik` continua valendo. Alças no mesmo lugar: clique de novo para pegar o osso de baixo. Começa no quadro do player (sem animação, na pose parada). Com o mouse numa alça (ou um osso na mão), o que vai junto com o osso fica aceso e o resto, apagado; os pontos presos aparecem na cor do osso. Um clique numa forma diz a que osso ela segue (`bicho: bone=corpo · 2 pontos em canela`). O painel **Testar ossos**, na coluna da direita, mostra os valores do osso na mão para digitar (x, y, giro, escala; `along`, `yaw` e `pitch` quando o osso usa). Nada vai para o código até **Escrever como key** (no quadro do player, ou numa `anim teste` nova; um Ctrl+Z desfaz): **Esc** zera, e trocar de ferramenta volta tudo. Nas três vistas, o teste mexe na animação base (`walk`), com os campos `z`, `yaw` e `pitch`: a bolinha anda no plano da vista (de lado, para a frente e para trás), a ponta da haste gira o giro de frente e de costas e o `pitch` de lado, e **Escrever como key** grava na `walk`. Não aparece em filmes. |
| **Player** (embaixo) | Escolhe a animação, toca/pausa, avança quadro a quadro e muda a velocidade. Quadros com `event` aparecem com ⚑. Nas três vistas, o menu mostra `walk` uma vez, e os botões de direção (↓ → ↑ ←; oito com as diagonais; → ← num jogo de plataforma) escolhem a vista; a esquerda sem `view=left` aparece espelhada, como o Godot faz, só para ver. A linha do tempo de uma gerada (`walk_right`) mostra e muda as `key` da `walk`. Num filme, escolhe o filme inteiro ou um plano e mostra o tempo (min:seg:quadro), o plano e o tempo dentro dele. |
| **♪ e CC** (filmes) | Tocam o som dos `audio` junto com o player e mostram as legendas na tela. O botão **♪ N** na barra de arquivos lista os sons guardados no navegador. |
| **Câmera** (filmes, menu Exibir) | Ligada, mostra o que a câmera filma, como vai sair no vídeo. Desligada, mostra o mundo inteiro como foi desenhado, com a moldura tracejada do quadro parado e a moldura laranja da câmera naquele momento. |
| **Linha do tempo** (filmes, menu Exibir) | Embaixo do desenho: os planos, os sons (com a forma de onda e as letras das bocas do lip sync) e as legendas no tempo. Clique ou arraste na régua para ir a um momento; clique num bloco para ir à linha dele no código. Arraste um som ou uma legenda para mudar quando começa (`at=` ou o tempo do `sub`); a borda direita muda o `dur=` (num plano, só a borda). Gruda nos quadros, na cabeça de leitura e no começo dos planos (Alt solta). A roda anda, Ctrl+roda dá zoom, duplo clique no vazio mostra tudo e, num bloco de outro arquivo (`scene`), abre esse arquivo. |
| **Linha do tempo da animação** (desenhos com `anim`; menu Exibir) | Com uma animação escolhida no player, fica entre o desenho e o player, no jeito do Adobe Animate: uma linha por osso ou `forma.propriedade` das `key`, um losango em cada `key` e, entre dois, uma barra com a curva do `ease` (roxa para osso, verde-água para propriedade, cinza para `step`; a volta do loop mais apagada); em cima, **todas** (as `key` de cada quadro) e **eventos** (os `event`). Clique num losango leva o player ao quadro e o código à linha. **Arrastar** muda o quadro da `key` (**Alt**: copia; a `key` de um alvo numa linha com outros sai para uma linha nova); na linha **todas**, arrasta o quadro inteiro. **Shift**+clique soma, o nome da linha escolhe as `key` dela, **Ctrl+A** todas, **Delete** apaga, **← →** empurram (**Shift**: 5). O botão direito escolhe o `ease` (com o desenho da curva; o gráfico embaixo tem duas bolinhas, e arrastar uma escreve a curva sob medida, `ease=0.6,0,0.2,1`) e tem as ações do Animate: **F6** põe uma `key` no quadro do player com o valor que ele mostra, **Shift+F6** tira, **F5** e **Shift+F5** põem e tiram um quadro (as `key` e os `event` seguintes andam, e o `frames=` muda). A alça laranja no fim da régua muda o `frames=` (as `key` do último quadro vão junto); as bandeirinhas dos `event` arrastam. A roda anda, Ctrl+roda dá zoom. Tudo reescreve as linhas `key`, `event` e `anim`, um Ctrl+Z por gesto. |
| **O filme pela tela** (filmes; Janela › Filme) | No jeito do Adobe Animate. **Faixas dos `at`** na linha do tempo, embaixo dos planos: uma por ator, uma da câmera e uma de cada luz, camada ou forma, com um losango em cada `at`. Arrastar muda o tempo (**Alt**: copia; o alvo de uma linha com outros sai para uma linha nova; os `at +…` seguintes andam junto). **Shift**+clique soma, o nome da faixa escolhe as dela, **Ctrl+A**, **Delete**, **← →** (**Shift**: 5). O botão direito escolhe o `ease` (como o valor chega). O botão direito num plano escolhe a **transição** `in=`, com uma prévia de cada uma. **Painel Filme** na coluna da direita: o plano (duração e transição), a câmera (`zoom`, giro, tremor, escurecer) e o ator escolhido (animação numa lista, velocidade, tamanho, giro, espelho, opacidade, aparece). Ele escreve no `at` do cursor ou, fora dele, na declaração; **+ at aqui** cria um `at` no momento do player. **Alças no desenho**: os cantos do ator mudam o `scale=` e a bolinha verde o `rot=`; os cantos da moldura da câmera (vista do mundo) mudam o `zoom=`. Clicar num ator escolhe ele. Um Ctrl+Z por gesto. |
| **Acabamento e estilo** (desenhos e filmes; Janela › Acabamento e estilo) | Na coluna da direita. **Acabamento**: `finish game` ou `flat` e um controle deslizante para cada número do `finish` (brilho, vinheta, granulado, posterizar, com a caixinha das cores da `palette`, pixel, traço de dentro e os efeitos de tela filme antigo, VHS, tubo e falha); arrastar escreve na linha `finish`, o padrão tira o atributo, e sem a linha ela nasce depois do `canvas`. **Estilo de arte**: uma miniatura de cada um dos 26 estilos (e nenhum) feita com o desenho aberto, na pose ou no quadro do player (num desenho grande, um pedaço do meio); um clique escreve a linha `art`, e embaixo ficam as opções do estilo (campos com o padrão apagado, listas da `palette=` e do `dither=`, caixinhas das palavras). No filme, muda o `art` do plano do player quando ele tem um próprio (nenhum vira `art none`), senão o do filme todo. As miniaturas são feitas no worker da exportação, sem travar a digitação. Um Ctrl+Z por gesto. |
| **Pintar** | Repete a pintura traço a traço, com o pincel laranja, como no vídeo. |
| **Exportar** | PNG, JPG, GIF ou WebP animado, vídeo MP4, SVG, sprite sheet ou Godot, com prévia; uma variante ou todas; uma animação ou uma sequência delas. Num filme: quadro atual, GIF, vídeo MP4 ou WebM, sequência PNG, legendas ou a linha do tempo para o editor de vídeo. |
| **Referência** (menu Ajuda) | A referência completa da linguagem, dentro do app (F1). |
| **O guia** e **Weasel no GitHub** (menu Ajuda) | Abrem o guia e a página do projeto no GitHub, numa aba nova. |

Editando pelo desenho e pelo teclado:

- Com a **Seleção direta** (A), os pontos da forma escolhida (ou da linha do cursor) aparecem no desenho; o ponto sob o cursor do código fica **laranja**. Com a **Seleção** (V), aparece a caixa de mover, girar e esticar, também com uma forma só.
- **Clique** numa forma do desenho (sem arrastar) e o código vai até a linha dela (o foco continua no desenho). Clicar de novo no mesmo lugar pega a forma de baixo; numa cópia de um componente, vai para a linha do `use`.
- **Forma nova:** arraste no desenho com o **Retângulo** (M), a **Elipse** (L), o **Polígono**, a **Estrela** ou a **Linha** (`\`), ou clique com o **Texto** (T). A forma entra na frente de tudo na camada da linha do cursor (com **Shift+D**, atrás de tudo; num grupo isolado, dentro do grupo), com nome em inglês (`rect1`, `polygon1`…) e a pintura das caixinhas, e vira a escolha, com as alças à mão. Uma camada travada não aceita formas novas. O **botão direito** no desenho abre o menu do objeto: os itens de Editar e Objeto que valem ali, **Selecionar** e **Inserir forma** (`ellipse`, `rect`, `shape`, `stroke`, `line` ou `text` pronto, onde você clicou); **Objeto › Inserir** põe no meio da tela.
- **Arraste** um ponto para movê-lo (o código é atualizado). Funciona na "pose parada", também dentro de componentes (o código recebe as coordenadas do componente). Pontos cinza vêm de `{contas}` e não arrastam.
- **Duplo clique** num ponto liga/desliga o canto vivo (`!`); num ponto com alça, tira a alça.
- **Apagar um ponto:** clique num ponto (ele fica laranja) e aperte **Delete** (ou Backspace). Só ele sai do código, com a alça de curva dele. Vale para `shape`, `stroke` e `line`. A forma não fica com menos pontos do que precisa (3 no `shape`, 2 no `stroke` e na `line`), e pontos de `{contas}` não se apagam pelo desenho. Um Ctrl+Z desfaz, mesmo com o foco no desenho.
- **Alças de curva:** cada alça aparece como dois losangos azuis, um de cada lado do ponto. Na inteira (`~dx,dy`), os dois lados andam juntos; com **Alt**, só um, e a alça quebra (`~ax,ay~bx,by`). No ponto escolhido (o laranja), um ponto liso mostra clarinhas as alças automáticas: arrastar uma escreve as duas do jeito que a curva está, sem pular. Duplo clique num losango junta a quebrada, ou tira a inteira; soltar o losango em cima do ponto também tira. O **Ponto de ancoragem** (Shift+C) puxa uma alça nova de um ponto. **Alt+arrastar** um ponto, na Seleção direta, leva uma cópia da forma (como no Illustrator).
- **Simplificar** (menu **Objeto › Caminho**): tira pontos das formas escolhidas, com a tolerância em pixels, uma prévia (a forma de antes cinza, a nova azul por cima) e o número de pontos antes e depois; Enter aplica, Esc desiste. Os pontos que ficam não mudam, e as pontas finas ganham `!`. O mesmo na linha de comando: `--simplify 1.5`.
- **Unir, Subtrair, Interseção e Excluir** (menu **Objeto › Caminho**, o Pathfinder do Illustrator): as formas fechadas escolhidas viram uma (ou mais), com os pontos novos escritos no código. Os cantos onde as bordas se cruzam ficam exatos, os pontos que a conta não tocou não mudam, um pedaço solto vira `nome_1` e um buraco vira `cut=`. O Pincel de bolha e a Borracha usam a mesma conta.
- **Juntar** (Objeto › Caminho, Ctrl+J): os dois traços escolhidos viram um, pelas pontas mais perto. A Tesoura, a Junção e a Borracha de caminho cortam e juntam no lugar exato: a curva que fica é a mesma de antes.
- **Ponto novo:** num `shape`, `stroke` ou `line`, uma bolinha clara fica no meio de cada lado. Arraste-a (ou clique) e ela vira um ponto, escrito no código entre os dois vizinhos (entre dois `!`, o novo também é canto). Num lado curvo, o desenho não muda: o ponto novo e os vizinhos ganham as alças de como a curva estava. Um Ctrl+Z desfaz.
- **Mover a forma inteira:** num `shape`, `stroke` ou `line`, arraste o **✥** do meio dos pontos, ou use **Shift+arrastar** em qualquer ponto. Todos os pontos andam juntos, com os `!` e as alças. Para copiar uma forma, duplique a linha no código (**Ctrl+D**) ou, no desenho, arraste a forma com **Alt** (Alt+arrastar leva uma cópia).
- **Esticar a forma:** num `shape`, `stroke` ou `line`, uma caixa tracejada azul envolve a curva, com quadradinhos azuis nos cantos e no meio de cada lado. Arrastar um canto muda a largura e a altura; o meio de um lado, só uma delas. O lado de lá fica parado (com **Alt**, o meio); **Shift** mantém a proporção; passar para o outro lado espelha. Os pontos e as alças de curva (`~dx,dy`) mudam juntos e o `!` fica; o `w=` e o `ink=` não mudam. A caixa segue as coordenadas do código: dentro de um componente ou num osso girado, gira junto; uma forma girada pela bolinha verde ganha uma caixa reta em volta dos pontos novos. Uma linha em pé ou deitada só tem os dois quadradinhos das pontas, e os do meio somem num lado curto na tela (dê zoom). Pontos de `{contas}` deixam a forma parada (quadradinhos cinza). Com as réguas, o lado que anda gruda nas linhas guia. Um Ctrl+Z desfaz o arraste inteiro.
- **Duplicar com nome novo:** o **Ctrl+D** no código (no desenho, **Alt+arrastar**, ou **Ctrl+C** e **Ctrl+F**) numera o nome da cópia (`asa` → `asa_1` → `asa_2`): formas, `ref`, `layer`, `bone`, `anim`, `def`… Duplicando várias linhas juntas, as referências a esses nomes mudam junto (`bone=braco` → `bone=braco_1`, `key braco.rot=` → `key braco_1.rot=`). As cores da `palette` não mudam, e as formas de dentro de um `def … end` copiado inteiro também não.
- **Tamanho:** os quadradinhos mudam o raio da `ellipse` (um no círculo, um em cada eixo na elipse, girando com o `rot=`) e a `largura,altura` do `rect` (no canto de baixo, à direita). **Shift** mantém a proporção. O losango azul na borda de cima do `rect` muda o `r=` (e escreve um, se a linha não tem); de volta ao canto, `r=0`.
- **Texto:** com o cursor num `text`, uma caixa tracejada mostra as letras, e o **quadradinho** no canto de cima dela muda o `size=` (escreve um, se não houver; **Shift** vai de 4 em 4). **Duplo clique nas letras** abre uma caixinha para trocar o texto: **Enter** grava, **Esc** desiste.
- **Girar:** a bolinha **verde** numa haste em cima da forma gira. Na `ellipse` (não no círculo), no `rect` e no `text`, muda o `rot=` (e escreve um, se a linha não tem); duplo clique nela volta a `rot=0`. No `shape`, `stroke` e `line`, que não têm `rot=`, gira os próprios pontos (e as alças de curva) em volta do meio. **Shift** gira de 15 em 15 graus.
- **Direção da luz:** o `light=` do `canvas` e a `light … dir` não são lugares, são direções. Com o cursor numa dessas linhas, uma seta amarela sai do centro do quadro e aponta para a luz, com um sol na ponta. Arraste o sol para girar a seta: o código recebe a direção com duas casas (`-0.6,-0.8`), e **Shift** gira de 15 em 15 graus. Num `canvas` sem `light=`, a seta mostra o padrão, e arrastar escreve o `light=` no fim da linha. A barra de baixo diz de que lado a luz vem.
- **Gradiente:** com o cursor numa linha `gradient`, ou numa forma pintada com um, abre o painel do gradiente. Na barra, arraste as marcas para mudar a posição das cores, clique para pôr uma cor nova e use o botão direito numa marca para tirá-la. Embaixo ficam a cor, a opacidade e a posição da marca escolhida; em cima, `linear`/`radial` e `box`. No desenho, as alças mudam o começo e o fim (ou o centro, o raio e o foco). A ferramenta **Degradê** (G) cria um arrastando sobre a forma: o arraste vira o começo e o fim (Alt troca linear e radial; Shift anda de 45 em 45 graus). Uma forma sem gradiente ganha um novo (`gradient1`, da cor dela clara até ela); um que só as escolhidas usam muda; um clique faz um gradiente deitado de lado a lado.
- **Ctrl+clique** no desenho escreve a coordenada na posição do cursor do código (não no Design).
- **Alt+arrastar** sobre um número no código muda o valor (Shift deixa 10× mais rápido). **Alt+clique** numa cor `#hex` abre o seletor de cor.
- Sugestões de comandos, atributos, cores, ossos, camadas, componentes e propriedades aparecem enquanto você digita; **Ctrl+Espaço** abre na hora, **Enter** ou **Tab** aceitam.
- Com o cursor numa linha `key` ou `event`, o player pula para aquele quadro; numa linha `at` ou `shot` de um filme, pula para aquele momento. A posição dos atores e a de cada `at … .pos=` aparecem como alças que arrastam, nas duas vistas (as coordenadas do mundo são calculadas de volta pela câmera).

Atalhos: todos estão na folha **Ajuda › Atalhos do teclado** do editor (**Shift+F1** ou **Ctrl+?**, com uma busca) e no [capítulo 24 do guia](docs/guia/24-atalhos.md). Os mais usados: no código, `Ctrl+Z` desfaz, `Ctrl+/` comenta, `Ctrl+D` duplica a linha e `Ctrl+H` esconde; em qualquer lugar, `Ctrl+S` salva, `Ctrl+O` abre, `Ctrl+E` exporta e `F1` abre a referência; com o foco no desenho, as letras das ferramentas (`V` Seleção, `A` Seleção direta, `P` Caneta…), `Espaço` toca e pausa, `,` e `.` trocam de quadro e `Ctrl+D` repete a última transformação.

## A linguagem

Esta seção é a lista de referência. Para aprender com calma, com exemplos e imagens, veja o [Guia da linguagem](docs/guia/README.md).

Uma instrução por linha:

```
comando nome atributo=valor ... : x,y x,y x,y!
```

- `#` começa um comentário.
- Depois do `:` vêm os pontos. Pontos comuns formam **curvas suaves**; `x,y!` é um **canto vivo**; `x,y~dx,dy` fixa a **alça da curva** naquele ponto (relativa ao ponto; a do outro lado é espelhada); `x,y~ax,ay~bx,by` é a **alça quebrada**: a curva chega andando na direção `ax,ay` e sai na `bx,by`. Qualquer ponto de `shape`, `stroke` ou `line` pode terminar em `@osso` (ou `@osso:0.5`, um peso de 0 a 1): só ele segue o osso, e a linha e o preenchimento esticam.
- Cores: `#rgb`, `#rrggbb`, `#rrggbbaa`, um nome da `palette`, um `gradient` ou `none`. Espessuras: número ou nome numérico da `palette`.
- Qualquer número pode ser uma conta entre chaves: `{cx+20}`, `{r*1.6}`, `{sin(30)*r}`.

Exemplo mínimo:

```
canvas 480 360 bg=#f4efe6 light=-0.6,-0.8
palette ink=#1d1b26 line=6 ball=#ff6b4a

layer bola
ellipse b 240,180 60 c=ball ink=line weight=0.3
layer brilho clip=b
ellipse reflexo 218,156 22,14 rot=-30 c=#ffc2ad
```

### Configuração

| Instrução | Para quê |
|---|---|
| `canvas L A bg= light=x,y` | Tamanho, fundo (cor, gradiente ou `none` = transparente) e direção da luz (engrossa o contorno do lado da sombra). |
| `finish game\|flat inner= pixel= bloom= vignette= grain= posterize= oldfilm= vhs= crt= glitch= outline= dissolve=` | `flat` tira os contornos; `inner` é a opacidade dos traços dentro de camadas com `clip`; `pixel=4` deixa pixelado; `bloom` faz o claro vazar em brilho; `vignette` escurece as bordas; `grain` põe granulado; `posterize=palette` (ou um número de níveis) reduz às cores da palette. Os efeitos de tela, de 0 a 1, só no filme, no vídeo, no GIF e no PNG: `oldfilm` (filme antigo em sépia), `vhs` (fita de vídeo), `crt` (televisão de tubo) e `glitch` (falha digital). |
| `art pixel\|ascii\|toon\|engraving\|woodcut\|halftone\|stipple\|comic\|manga\|riso\|stencil\|silhouette\|sketch\|marker\|pencil\|crayon\|chalk\|watercolor\|lines\|neon\|cutout\|clay\|glass\|embroidery\|stitch\|mosaic\|knit\|none ...` | Pinta o desenho pronto em outro estilo, sem mudar as formas ([guia, cap. 13](docs/guia/13-estilos.md)). `art pixel size=8 palette=own\|free\|gameboy\|nes\|pico8\|mono dither=bayer outline small`: pixel art nítido, por voto de cor em cada bloco; uma cor com transparência continua transparente (`small`: a sprite sheet e o Godot com 1 pixel por bloco). `art ascii size=6,12 chars= color`: letras, que também saem em `.txt`. `art toon steps=3 shadow=0.3`: cel shading (faixa de sombra dura e luz em degraus). `art engraving gap=5`: gravura em hachura. `art halftone size=6 angle=45 color`: retícula de jornal. `art stencil tones=3 c=`: estêncil com spray. `art silhouette c=`: silhueta. `art woodcut gap=8`: xilogravura. `art comic`, `art comic old`, `art comic old bw`: HQ moderna, gibi antigo e tira de jornal. `art manga tones=3`: mangá com retícula. `art riso inks=`: risografia em 2 ou 3 tintas. `art sketch`, `art marker`, `art pencil`: esboço, marcador e lápis de cor, pintados forma por forma, com o traço que ferve a cada 2 quadros. `art crayon`, `art chalk`, `art watercolor`: giz de cera, giz no quadro-negro e aquarela (caneta e aguada). `art lines w= c=`: só os contornos. `art neon`: contornos de neon num fundo escuro. `art cutout`, `art clay`: recorte de papel e massinha, cada forma uma peça com sombra. `art glass size= lead= frame`: vitral, com o desenho cortado em vidros presos com chumbo. `art embroidery`: bordado à mão no linho. `art stitch size=6`: ponto-cruz, um X de linha em cada casa, no pano. `art mosaic size= grout=`: mosaico de pastilhas com rejunte. `art knit size=8`: tricô, um V de lã em cada casa. `levels=escuro,claro` e `paper=` ajustam os tons; `boil=` prende a textura à forma ou à tela. No filme vale para o filme, a cena, o plano (`art` dentro do `shot`) ou um ator (`actor=`). |
| `palette [strict] nome=valor ...` | Cores e espessuras com nome. `ink` é a cor padrão dos contornos. Com `strict`, uma cor escrita direto (`#hex`) numa forma, num `use`, num `def` ou numa camada dá aviso: todas as cores vêm da `palette`. |
| `pattern nome hatch\|dots [cross] c= bg= gap= w= r= angle=` | Preenchimento de hachura (linhas paralelas; `cross` cruza) ou de pontos, para usar em `c=` de formas fechadas. O padrão acompanha a forma quando ela se mexe. |
| `pattern nome noise\|stain\|speck\|wood c= bg= scale= amount= seed= angle=` | Textura sorteada: nuvens (`noise`), manchas (`stain`), pontinhos soltos, como grão (`speck`), ou veios de madeira (`wood`). `scale=` é o tamanho, `amount=` a força (ou o quanto cobre, ou quantos pontinhos), `seed=` outro sorteio. Sai igual sempre, acompanha a forma e, com uma cor transparente e sem `bg=`, junta com outras por cima: pedra, parede velha, papel, sujeira. |
| `let nome=valor ...` | Variáveis para as contas: `let cx=400 r={cx/8}`. Funções: `sin`, `cos`, `tan` (em graus), `atan2`, `sqrt`, `abs`, `min`, `max`, `round`, `floor`, `ceil`, `pow`, `lerp`, `clamp`, `smoothstep(a,b,x)` (de 0 a 1 com começo e fim suaves), `mod(x,n)` (o resto que não fica negativo), `dist(x1,y1,x2,y2)` (a distância em linha reta), `rand(x)` e `rand(x,a,b)` (um número "sorteado", sempre o mesmo para o mesmo `x`); constante `pi`. Comparações `< <= > >= == !=` (dão 1 ou 0) e `c ? a : b` (se `c` não é 0, `a`; senão, `b`). |
| `repeat i 0..29 [if={conta}]` … `end` | Repete as linhas até o `end`, com `i` valendo 0, 1, … 29 nas contas: grama, cercas, estrelas sem copiar linhas (até 1000 vezes; um dentro do outro também). Com `if=`, só as cópias em que a conta não dá 0. Dentro de um `def`, os limites e o `if=` aceitam os parâmetros dele: `use flor 40,40 n=9`. |
| `gradient nome linear x1,y1 x2,y2 [box ou canvas] : cores` | Gradiente linear. Cores com posição opcional: `: #fff@0 #889@1`, ou só `: pena penad`. Com `box`, as coordenadas vão de 0 a 1 dentro de cada forma que usa o gradiente; com `canvas`, ele fica parado, um só para todas as cópias de um componente. |
| `gradient nome radial cx,cy r [fx,fy] [box ou canvas] : cores` | Gradiente circular, com foco opcional. Use o nome em `c=`, `inkc=` ou `bg=`. Os gradientes seguem os ossos da forma. |
| `variant nome chave=valor ... show= hide=` | Outra versão das cores: troca valores da `palette` (inimigos recoloridos, dia/noite...). `hide=elmo,espada` esconde formas ou camadas nessa versão e `show=chapeu` mostra as que têm `hidden`: peças trocáveis (outra arma, um chapéu, sem o elmo). |
| `include "arquivo.weasel"` | Usa outro arquivo: palette, componentes, ossos. No terminal, o caminho é relativo ao arquivo que inclui. |
| `export "arquivo.png" scale= format= anim= frame= variant= expr= bg= art= [trim] [frames]` | O que o `weasel build` grava desta peça de um pacote, na pasta dela; as opções são as da linha de comando. Sem nenhuma, sai a pose parada em PNG. |
| `ref nome "imagem.png" x,y scale= rot= opacity= only= frames=a..b [lock] [hidden] [front]` | **Imagem guia**: um rascunho ou foto por baixo, para desenhar por cima. Nunca sai na exportação (só no editor e com `--refs`). `lock` não deixa arrastar, `hidden` esconde, `front` põe por cima das formas, `only=`/`frames=` mostram só em certas animações e quadros. No editor, a imagem fica guardada no navegador; no terminal, o caminho é relativo ao arquivo. |
| `unity unit= root=x,y collider=l,a,dx,dy` | Pixels por unidade, ponto raiz e colisor para a Unity (vão no JSON da sprite sheet). |

### Camadas e formas

| Instrução | Para quê |
|---|---|
| `layer nome [guide] [hidden] [lock] clip= cut= only= opacity= blend=` | Camada. `guide` só aparece no editor; `lock` trava a camada no editor (o desenho não deixa escolher as formas dela); `clip=` recorta por dentro de uma forma ou camada; `cut=` recorta por fora; `only=` limita a certas animações; `mirror=frente hide=rosto` começa a camada com a frente espelhada na raiz (as costas de um personagem em três vistas), menos as formas do `hide=`. |
| `shape nome c= inshadow= inlight= ink= inkc= weight= inkon= weld= smooth= : pontos` | Forma fechada. `inshadow=cor,dx,dy,desfoque` e `inlight=` põem uma sombra e uma luz dentro da forma (volume; também em `ellipse` e `rect`). `inkon=camada` desenha o contorno em outra camada (por cima de outras coisas). `weld=canela` (ou `use coxa … weld=canelaD`, com o nome do osso) junta o contorno das duas peças num só: o joelho dobra sem linha. |
| `stroke nome w= c= taper=a,b cap= : pontos` | Traço aberto, com pontas afinando (`taper`). |
| `stroke nome limb=w1,w2 hip=x,y on=osso foot=chão,x bend=` | Perna com IK: a raiz segue o osso, o pé fica na `line` chamada *chão*; dobra ao agachar e pendura no pulo. |
| `stroke nome limb=w1,w2 hip=x,y on=osso target=mão` | Braço com IK: a ponta vai atrás do osso *mão* (anime a mão com `key`). |
| `line nome c= w= dash=a,b : pontos` | Linha reta (boa para guias). |
| `ellipse nome cx,cy rx,ry rot=` | Elipse ou círculo. |
| `rect nome x,y l,a r= rot= corner=` | Retângulo com cantos arredondados; `corner=notch` morde os cantos para dentro e `corner=chamfer` corta reto (o tamanho é o `r=`). |
| `text nome x,y "texto" size= font= align= rot= [bold] [italic]` | Texto; `ink=` contorna as letras. |

Todas as formas aceitam `rough=força,tamanho` (a borda tremida, como feita à mão; `boil=2` sorteia de novo a cada 2 quadros; também na `layer`, para as formas dela), `join=miter|bevel` (o canto do contorno e da `line`: vivo ou cortado, no lugar do redondo), `bone=`, `cloth=`, `opacity=`, `cut=forma` (abre um buraco com o formato de outra forma, com contorno; vale toda forma com esse nome), `clip=forma` (pinta só por dentro de outra forma fechada da mesma camada, e o contorno dela vai por cima: a sombra e o brilho de uma peça sem outra camada) e a opção `hidden` (a forma não aparece, mas serve de molde para `clip`, `cut` e morph; num filme, `at … forma.show=1` mostra).

**Espelho:** `shape asaD mirror=asaE@400` copia a forma *asaE* refletida na linha x=400 (`@y300` reflete na horizontal; sem `@`, usa o meio do canvas). O que for escrito na linha substitui o da original — por exemplo, `bone=asaD`.

### Componentes

```
def estrela cor=#fff6d8
shape s c=cor : 0,-9! 2,-2 9,0! 2,2 0,9! -2,2 -9,0! -2,-2
end

use estrela 60,58
use estrela 300,40 scale=0.8 rot=15 cor=#ffe7a3
use estrela 452,206 flip=x
```

| Instrução | Para quê |
|---|---|
| `def nome param=padrão ...` … `end` | Define um desenho reutilizável, com coordenadas em volta de 0,0. Parâmetros numéricos viram variáveis (`{param}`) e espessuras (o valor pode ser um nome numérico da `palette`: `borda=line`); os outros, cores. Todo parâmetro precisa de um valor padrão. |
| `use nome x,y scale= rot= flip=x\|y\|xy bone= cloth= opacity= param=valor` | Desenha o componente na camada atual. As formas de dentro seguem o `bone=` do use. Um componente pode usar outro. |
| `stamp nome gap= [alt] [closed] vary= turn= taper= seed= : x,y x,y …` | O componente repetido ao longo de um traço, a distâncias iguais e virado na direção dele: trepadeira, corrente, costura, pelos, pedras. `alt` põe uma cópia de cada lado. |
| `group nome [lock]` … `end` | Só o editor lê (a imagem não muda): junta as linhas para escolher e mover juntas (Ctrl+G no desenho). Fica dentro de uma camada e pode ter outro `group` dentro. Qualquer forma, `use`, `group` ou `layer` aceita `lock`: o desenho não deixa escolher nem arrastar (Ctrl+2). |

### Esqueleto e animação

| Instrução | Para quê |
|---|---|
| `bone nome parent= pivot=x,y` | Osso. Formas com `bone=nome` seguem o osso. |
| `bone ... sway=graus,s bob=px,s jitter=px` | Movimento sem keys: balanço, sobe-e-desce e tremor. O período se ajusta para o loop fechar. |
| `bone ... spring=0.4[,0.2[,1]]` · `anim … wind=900,600` | Mola: o osso gira atrasado quando o pai se mexe (orelhas, antenas, cabelo, a espada do Cavaleiro). O segundo número é o amortecimento e o terceiro a gravidade (a lanterna que fica pendurada para baixo); o `wind=` da animação sopra nas molas e nos tecidos, com rajadas sem sorteio. |
| `bone … follow=outro,0.7` | O osso anda uma parte do quanto outro osso andou (negativo: ao contrário), além do pai: um osso de controle só mexe o rosto, o nariz e o cabelo de trás, cada um o seu tanto, e a cabeça parece virar. |
| `shape … bones=a,b,c` | Forma que dobra: cada ponto segue os ossos mais perto dele (rabo, cobra, tentáculo, corpo que se curva). |
| `shape … : x,y x,y@osso x,y@osso:0.5` | Pontos presos a um osso: só os marcados andam com o osso (o peso diz quanto), os outros seguem o `bone=` da forma ou ficam parados, e a forma estica entre eles. Vale em `shape`, `stroke` e `line`. |
| `ik nome bones=raiz,meio,ponta foot=chão,x bend=1\|-1` | IK nos ossos: a raiz e o meio giram para a ponta chegar ao pé (`foot=chão,x` numa linha, `foot=x,y` ou `target=osso`). A ponta fica no ângulo do desenho, e o joelho dobra para o lado em que foi desenhado (`bend=` escolhe). |
| `bone … path=linha [turn=0]` · `key quadro osso.along=0…1` | O osso anda por uma linha, traço ou forma, e vira junto com a curva (o desenho virado para a direita). |
| `cloth nome pivot=x,y tension= drag= swing=` | Tecido: os pontos longe do pivô balançam atrasados quando o osso se move. |
| `anim nome frames= fps= [once]` | Começa uma animação. |
| `anim nome … feet=pontos` | Os pés (pontos na sola, separados por vírgula): o Weasel mede quanto o personagem anda por segundo para os pés no chão não escorregarem (personagem andando no lugar, visto de lado). A medida sai no `--info`, no JSON da sprite sheet (`groundSpeed`) e na cena do Godot (`velocidade()`); `--trajectory` e o botão **Trajetória** mostram o caminho dos pés, e um aviso diz qual pé escorrega. |
| `anim nome from=anim to=anim frames= every=` | Transição para a sprite sheet: o Weasel gera as peças `nome_0`, `nome_2`…, cada uma partindo de um quadro do `from` (a cada `every=` quadros, 2 por padrão; numa animação `once`, só do último quadro, a não ser que `every=` esteja escrito) e chegando no primeiro quadro do `to` em `frames=` quadros (4), no fps do `from`. Com direções, `from=walk to=idle` acha `walk_right` → `idle_right`… e as peças ficam `nome_0_right`. As peças tocam uma vez e entram na folha, no Godot, no GIF e no player; sem `from=`/`to=`, nada muda. |
| `anim nome from=anim to=anim turn pairs= born=` | Virada: com `turn` no fim, a peça transforma as partes da vista do `from` (de lado) nas da vista do `to` (de frente). As partes casam sozinhas pelo nome, pelo osso e pelo lugar; `pairs=olhoL->olhoE` casa à mão. Uma parte que só existe numa vista nasce de dentro de uma parte da outra (ou some nela); `born=olhoD->cabecaL` diz qual. O `--info` mostra os pares. No Godot com `rig=bones`, a virada sai quadro a quadro numa peça só (`virada`). |
| `layer nome view=down\|right\|up…` · `views tilt=30` · `key quadro osso.z=px osso.pitch=graus osso.yaw=graus` · `bone … tip=x,y,z turns` | Três vistas, uma animação: o personagem desenhado de frente, de lado e de costas (e nas diagonais, ou com o lado esquerdo), cada vista numa camada, todas com o mesmo esqueleto. Cada animação é escrita uma vez, sem direção no nome, e o Weasel gera `walk_down`, `walk_right`, `walk_up`…; `osso.z=` anda o osso para a frente ou para trás, e a ordem de pintura troca sozinha. A profundidade vem da vista de lado (`side=` no osso corrige; `lat=` no jogo de plataforma); `tilt=` é o quanto a câmera olha de cima; com `lateral=flat`, ela só faz descer o que anda para a frente, e as mãos que se juntam na frente do corpo ficam na mesma altura em todas as vistas. `osso.pitch=` e `osso.yaw=` giram o osso em 3D: em cada vista a peça gira, encurta e inclina (`tip=` diz para onde o osso aponta), e com `turns` o osso troca as peças pelas de outra vista (a cabeça que olha para o lado aparece de perfil). Funciona também com `godot rig=bones` (giro, escala e `skew` dos ossos). Com `ground` na `anim`, o corpo sobe ou desce em cada quadro para o pé encostar no chão (`ground=floor`: só não afunda; o pulo continua no ar), para usar o andar de um personagem noutro de pernas de outro tamanho. O `--info` mostra a profundidade, o ângulo das diagonais, a direção de cada osso, o pé no chão, quanto o `ground` corrigiu e o desenho que o `turns` escolhe em cada quadro. O [capítulo 17 do guia](docs/guia/17-jogo-tres-vistas.md) explica tudo, com cinco personagens. |
| `anim nome mix=base,ação bones=ossos` | Junta duas animações: a base inteira, com os ossos listados (e os filhos deles) vindos da ação, como andar e atacar. O tempo, as caixas e os eventos são os da ação. Os quadros são copiados pelo tempo: num loop, escolha um tempo que feche o ciclo de onde os ossos vêm, senão eles pulam de volta ao recomeçar (o editor avisa). |
| `key quadro osso=dx,dy,rot,sx,sy ... ease=` | Pose dos ossos naquele quadro; o resto é interpolado (`smooth`, `linear`, `in`, `out`, `back`, `step`). |
| `key quadro forma.prop=valor` | Anima uma forma: `opacity`, `c`, `inkc` (cores se misturam), `w`, `ink`, `show` (1/0), `shape` (morph para outra forma: fechada com fechada, traço com traço, de qualquer tipo e número de pontos) e `draw` (0 a 1: desenha aos poucos, do primeiro ponto ao último; num texto, as letras aparecem uma a uma). Camadas: `camada.opacity` e `camada.show`. Uma forma ou camada com `hidden` começa escondida, e `show=1` a mostra só naquela animação (o clarão do tiro, a arma sacada). |
| `key quadro forma.above=outra` | Muda a ordem de pintura a partir daquele quadro: `above=` pinta logo depois da outra forma (na frente), `below=` logo antes (atrás), `none` volta à ordem do arquivo. Entre formas da mesma camada, ou entre camadas (`bracoD.above=corpo`). |
| `event quadro nome` | Marca um evento (passo, som, golpe). Aparece no player e vai no JSON da sprite sheet. |

```
bone bola pivot=240,300            # pivô na base: a bola amassa contra o chão

anim quica frames=24 fps=24
key 0  bola=0,0,0,1.25,0.78 ease=out
key 12 bola=0,-170,0,1,1 ease=in
key 24 bola=0,0,0,1.25,0.78
event 0 quique
```

Piscar com morph — a forma `fechado` não aparece, só serve de molde:

```
ellipse olho 100,100 17,28 c=ink
ellipse fechado 100,104 17,3 c=ink hidden

anim parado frames=24 fps=12
key 16 olho.shape=olho
key 18 olho.shape=fechado
key 20 olho.shape=olho
```

### Luz

```
ambient c=#5866a0 power=0.5                                   # luz geral: noite azulada
light lampiao point 644,194 c=#ffb860 power=1.7 radius=560 glow=110 flicker=0.12 rim=5 bone=lanterna
light lanterna spot 120,80 aim=60 cone=30 c=#ffffff
light lua dir -0.45,-0.85 c=#9fb4ff power=0.22
rect vidro 634,177 20,34 c=#ffe2a8 emit=#ffb860,1.4          # brilha e não recebe luz
```

| Instrução | Para quê |
|---|---|
| `ambient c= power=` | Luz geral da cena. Sem `ambient`, vale branco × 0.6 quando há luzes. |
| `light nome point x,y c= power= radius= glow= flicker= rim= bone=` | Lâmpada. Ilumina e tinge o que está perto; `glow` desenha o halo, `flicker` faz tremular, `rim` põe um fio de luz na borda das formas (na cor da luz), `bone=` faz a luz andar com um osso. |
| `light nome spot x,y aim= cone= ...` | Lanterna/holofote: só ilumina dentro do cone (`aim` em graus: 0 = direita, 90 = para baixo). |
| `light nome dir dx,dy c= power=` | Sol/lua: luz que vem de uma direção, igual em tudo. |
| `emit=cor[,força]` (em qualquer forma) | A forma brilha e não recebe luz: olhos, janelas, vidro da lâmpada, fagulhas. |

Com luz na cena, **toda camada é iluminada**, a não ser as marcadas com `unlit` (céu, interface, efeitos). Cada forma fica com a cor da luz que chega nela, mais clara do lado da luz e mais escura do outro. **Tudo é recalculado a cada quadro**: se o personagem anda até a lâmpada, ou se a lâmpada balança num osso, a cor e a sombra mudam junto. As luzes também animam com `key` (`lampiao.power`, `radius`, `c`, `glow`, `aim`, `cone`).

### Efeitos de camada

| Atributo da camada | Efeito |
|---|---|
| `blur=px` | Desfoque (neblina, fundo fora de foco). Com `clip=` ou `cut=`, fica dentro do recorte. |
| `glow=cor,raio[,força]` | Brilho em volta de tudo da camada. |
| `shadow=cor,dx,dy,desfoque` | Sombra deslocada. |
| `tint=cor,quanto` `brightness=` `saturate=` `contrast=` `hue=` | Tingir, brilho, saturação, contraste e girar o matiz. |
| `outline=espessura[,cor[,folga]]` | Uma linha por fora de tudo o que a camada pinta, como um adesivo. No `finish`, em volta do desenho inteiro. |
| `dissolve=0 a 1[,cor[,cor2]]` `dissolvesize=` `dissolvedir=` | A camada some em manchas, com a borda acesa. `dissolvedir=down`: de cima para baixo. Também no `finish`. |
| `wave=water\|flag\|heat,força,comprimento[,lado]` `wavespeed=` | Entorta a camada em ondas (água, bandeira, calor), que andam numa animação. |
| `reflect=altura[,força]` | Mostra na camada o que está atrás dela, de cabeça para baixo: um lago, uma poça. |
| `terrain=nome[,borda[,onda]]` | Nos blocos de um terreno do tileset, a camada só aparece onde o terreno continua, com a beira ondulada: a grama desenhada uma vez vira os 13 blocos de passagem. |
| `trail=quadros,queda[,cor]` | Rastro de movimento: os quadros anteriores aparecem cada vez mais fracos. |
| `cast=chão[,opacidade[,desfoque]]` `from=camadas` | Sombra projetada no chão (uma `line`), inclinada para longe de cada luz. `from=` usa a silhueta de outras camadas — útil para dar sombra a um personagem que vem de um `include`. |
| `rim=cor[,largura]` `shade=` | Fio de luz na borda virada para a luz; `shade` controla o claro/escuro (padrão 0.5). |
| `lit` / `unlit` | Recebe ou não a luz. |

Os efeitos animam com `key`: `neblina.blur=8`, `aura.glow=40`, `fantasma.tint=0.5`...

### Partículas

```
emitter fagulha 380,90 rate=25 life=1.2 speed=60 spread=120 angle=-90 gravity=-20 drag=0.5 c=#ffd27a,#ff600000 size=5,0 shape=soft emit=#ffb054,0.6
emitter gotas 400,-30 rate=70 life=1.1 speed=640 angle=100 spread=4 area=1000,0 c=#a8b8ff60 size=4 shape=streak
```

`rate` (por segundo) ou `burst` (uma rajada a cada volta), `life`, `speed`, `angle` (−90 = para cima), `spread`, `gravity`, `wind`, `drag`, `size=início,fim`, `c=cor_início,cor_fim`, `shape` (dot, soft, square, streak, star), `area` (espalha a origem), `seed` e `bone=` (a origem anda com o osso). O sorteio é fixo, então a animação fecha o loop certinho e a exportação sai igual toda vez.

### Profundidade (2.5D)

As formas continuam chatas, mas podem ser arrumadas num mundo com fundo: uma carta que vira, uma cabeça que olha para os lados, uma estrada que some no horizonte, um mapa isométrico. O [capítulo 14 do guia](docs/guia/14-profundidade.md) mostra cada um com exemplo.

```
bone carta pivot=200,200
layer cartas zsort
rect frente 100,60 200,280 c=#fff6e0 thick=10 back=costas bone=carta
rect costas 100,60 200,280 c=#2e86ab hidden
anim gira frames=36
key 36 carta.yaw=360 ease=linear
```

| Onde | Para quê |
|---|---|
| formas: `z= yaw= pitch= persp= [billboard]` | `z` é a profundidade (positivo = perto de você); `yaw` gira como uma porta e `pitch` deita para trás, em graus, em volta do meio da forma; `persp` é a distância do olho (padrão: o dobro do lado maior do desenho; 0 = sem perspectiva). `billboard` fica sempre de frente. A forma que vira de lado escurece (`shade=` da camada). |
| formas fechadas: `thick= thickc= back=forma` | Espessura (os lados aparecem quando gira), a cor dos lados e a forma que aparece quando ela fica de costas (com `hidden`). |
| `bone … yaw= pitch= persp= round=raio[,x,y]` | O osso gira em 3D em volta do pivô, levando as peças dele. Com `round=`, as peças ficam na superfície de uma bola: a cabeça desenhada de frente vira para os lados (os olhos correm e o que vai para trás some). |
| `shape … : x,y^20 x,y!^-10` | A profundidade de cada ponto, para o que não é redondo: quando a forma ou o osso gira em 3D, o ponto que sai da forma anda mais (o nariz que sai do rosto, a aba do chapéu que se inclina); nas três vistas, o focinho acompanha a cabeça que vira, antes do `turns` trocar o desenho. Vem no fim do ponto, antes do `@osso`; vale em `shape`, `stroke` e `line`. |
| `use … z= [billboard]` | Profundidade do componente; `billboard` deixa o componente de pé, de frente, no ponto do `use` (árvores num chão). |
| `layer … yaw= pitch= persp= pivot=x,y` | Gira a camada inteira. |
| `layer … floor horizon= pivot=x,y` | Deita a camada como **chão**: a linha do pivô (padrão: a de baixo) fica parada e o que está mais acima vai para longe, até o horizonte (padrão: 30% da altura). |
| `layer … iso=x,y` | **Mapa isométrico**: os quadrados viram losangos, `thick=` levanta blocos e `z=` levanta sem bloco. `x,y` é onde fica o canto (0,0) do mapa. Ponha o chão numa camada `iso` própria, embaixo das coisas. |
| `layer … zsort` | Pinta de longe para perto a cada quadro, em vez de seguir a ordem do código. |
| `layer … solid soft ground=y dirs=5` | As formas da camada ganham **volume de verdade**, com luz, sombra e interseção: `ellipse` vira bola, `rect` caixa, `stroke w=12,8` tubo, `shape` placa (`solid=lathe`: torno; `drape=ossos folds=9`: tecido). `ground=` é a altura do chão da sombra, `soft` a luz suave, e `dirs=` faz cada animação em todas as direções ([guia](docs/guia/14-profundidade.md#peças-com-volume-de-verdade-solid)). |
| `forma … merge=nome paint=forma shine= shade=flat` | Numa camada `solid`: funde as peças (a junta macia), desenha na superfície de outra (`paint=forma,back`: nas costas), brilho e peça quase sem sombra. |

- Tudo isso anima: `key 12 carta.yaw=180`, `forma.pitch=`, `forma.z=`, `camada.yaw=`; no filme, com `at`.
- Sem giro, nada sai do lugar: quem não usa o 2.5D vê os desenhos exatamente como antes.

### Jogo: caixas, Godot e tileset

```
godot body=character root=80,128                    # nó raiz da cena e o ponto que vira a origem
box corpo_pes body rect 66,116 28,14                # colisão do corpo
box dano hurt rect 54,42 52,90                      # onde o personagem leva dano
box golpe_right hit rect 106,78 40,46 only=attack_right off   # o golpe, desligado...

anim attack_right frames=6 fps=12 once
key 2 golpe_right.show=1                            # ...liga no quadro 2
key 4 golpe_right.show=0                            # ...e desliga no 4
event 2 golpe
```

| Instrução | Para quê |
|---|---|
| `box nome body\|hit\|hurt rect x,y l,a` | Caixa do jogo: `body` é a colisão do corpo, `hit` é o golpe (hitbox), `hurt` é onde leva dano (hurtbox). Também `circle cx,cy raio` e `capsule cx,cy l,a`. |
| `box … bone= only= [off]` | `bone=` faz a caixa seguir a posição e a rotação do osso; `only=` liga só nessas animações; `off` começa desligada. `key quadro caixa.show=1` (ou `0`) liga e desliga quadro a quadro. |
| `godot body=character\|static\|area\|rigid\|node root=x,y name= normal= rig=frames\|bones pack=grid\|tight` | O nó raiz da cena (CharacterBody2D, StaticBody2D, Area2D, RigidBody2D ou Node2D), o ponto que vira a origem (padrão: `unity root=`, ou o meio da base do desenho), o nome do nó e a força do relevo do normal map (padrão 1). `pack=tight` recorta cada quadro e junta os pedaços numa folha apertada (os quadros iguais dividem o mesmo pedaço): a folha encolhe muito, e a cena continua igual. `rig=bones` exporta com [esqueleto de verdade](#esqueleto-de-verdade-experimental) (experimental). |
| `godot ui=button\|panel\|progress\|separator slice= pad= fontc= stretch= default` | A peça vira o estilo de um controle da interface do Godot (`StyleBoxTexture`): a pose parada é o estado normal, e as variantes `hover`, `pressed`, `disabled`, `focus` (no botão) e `fill` (na barra) viram esses estados. `slice=` são as margens que não esticam (os cantos com ornamento), `pad=` o espaço até o texto, `fontc=` a cor do texto de cada estado, `stretch=tile\|fit` repete em vez de esticar. O `weasel build` junta as peças no tema `_tema.tres` (`default` escolhe a peça do tipo; as outras viram variações), o `--contact` mostra cada estado em três tamanhos, e o `weasel build --godot-check` confere tudo no Godot 4 (a foto e o estilo que cada controle achou). O [capítulo 16 do guia](docs/guia/16-jogo-avancado.md#a-interface-do-jogo-botões-e-painéis-que-esticam) explica. |
| `tileset size=32 [auto] [iso]` | O canvas vira uma folha de blocos (`size=l,a` para blocos retangulares). `auto` cria também um bloco sem colisão para cada célula desenhada que não tem `tile`. `iso` faz um TileSet isométrico (losango de largura × metade embaixo de cada célula; o resto, em cima, é para a altura de caixas e paredes), desenhado com camadas `iso=`. |
| `tile nome coluna,linha [solid] [oneway] collision=forma terrain=nome match=vizinhos` | Um bloco: `solid` colide no quadrado todo, `oneway` só por cima (plataforma), `collision=` usa o formato de uma forma (rampa, meio-bloco). O nome vai junto no bloco (dado `nome`). `terrain=` e `match=` põem o bloco num terreno do Godot, e o pincel de terreno escolhe a borda e o canto certos ([capítulo 16](docs/guia/16-jogo-avancado.md#bordas-e-cantos-sozinhos-os-terrenos-terrain)). |
| `terrain nome coluna,linha [solid] [oneway]` | Os 13 blocos de sempre de um terreno (os 9 em volta e os 4 cantos de dentro), numa linha: a célula do `tile` que já existe ganha só o terreno, e a célula vazia vira um bloco novo. |
| `point nome x,y bone=` | Ponto de encaixe que segue a posição e a rotação do osso: de onde sai o tiro, onde a mão segura a arma, onde nasce a poeira do passo. Na cena do Godot vira um `Marker2D` movido quadro a quadro; na sprite sheet, vai no JSON de cada quadro (`points`). |

- No editor, com **Hitboxes** (ligado de início), as caixas aparecem no desenho: corpo em verde, golpe em vermelho, dano em amarelo; desligadas ficam tracejadas. Com **Hitboxes** desligado, só aparece a da linha do cursor. Com **Guias**, os pontos de encaixe aparecem em roxo, com uma seta para onde o osso aponta. O tileset mostra a grade, o nome de cada bloco e a colisão.
- **Direções (top-down):** anime `walk_down`, `walk_up` e `walk_right` (e as diagonais `_down_right`, `_up_right`, se quiser). Na cena do Godot, o lado que falta (`walk_left`) sai espelhado, com as caixas espelhadas também. Camadas de cada vista usam `only=`; `only=pose,idle_down,…` também aparece na pose parada.
- A sprite sheet em JSON também leva as caixas ligadas em cada quadro (`boxes`), para usar em outros motores.

### Filme

Um arquivo com `film` é um filme. Personagens e cenários continuam sendo arquivos comuns (os mesmos do jogo): o filme só os coloca em cena e diz o que muda com o tempo.

```
film fps=24
canvas 1920 1080 bg=ceu                       # tamanho do quadro e fundo
ambient c=#5866a0 power=0.5
light lampiao point 2000,566 c=#ffb860 power=1.6 radius=720   # ilumina os atores também

actor cenario "cenario.weasel" 0,0
actor heroi "cavaleiro.weasel" 1720,900 scale=0.9 anim=stand
actor fantasma "fantasma.weasel" 3400,880 origin=240,350 anim=flutua hide=ceu

shot encontro dur=5s
camera follow=fantasma offset=-260,-300 lag=0.5 zoom=1.15
at 4.2s fantasma.pos=2200,880 ease=out

shot pulo dur=4.5s
camera 1800,690 zoom=1.6
at 0.4s heroi.anim=jump
at 2s heroi.anim=stand
at 2.6s heroi.anim=dash heroi.flip=x heroi.pos=1720,900
at 3.2s heroi.pos=1050,900 ease=out
at 3.4s camera.fade=0
at 4.5s camera.fade=1 ease=linear
```

| Instrução | Para quê |
|---|---|
| `film fps= dur=` | Marca o arquivo como filme. `canvas L A bg=` é o tamanho do quadro (padrão 1920 × 1080) e o fundo. `dur=` só vale sem `shot`. |
| `actor nome "arquivo.weasel" x,y scale= rot= flip= depth= anim= speed= opacity= origin= variant= hide= expr= path= turn= [screen] [bg] [hidden] [unlit] [front]` | Põe outro arquivo em cena. `path=linha` faz o ator andar pelo caminho com `at … ator.along=0…1`. `anim=` é a animação que começa tocando (`speed=auto` faz ela acompanhar o quanto o ator anda, pela passada do `feet=`), `hide=` esconde camadas do arquivo (o céu que só faz sentido no jogo), `hidden` começa invisível, `bg` desenha o fundo do arquivo. Declarado antes do primeiro `shot`, vale para todos os planos. Um `.wombat` (um diagrama do [Wombat](https://github.com/brlebtag/Wombat), irmão do Weasel) entra como um ator: o Weasel o desenha sozinho em `.weasel-cache/wombat/`, ao lado do filme. |
| `shot nome dur= in=tipo,duração` | Um plano. Os planos tocam em sequência; atores, `camera` e `at` abaixo dele valem só para ele, e cada plano começa com tudo como foi declarado. `in=` é a transição de entrada: `fade` (dissolve), `wipe` (cortina), `slide` (empurra), `zoom` ou `iris` (o círculo de desenho animado), com 0.5s se a duração faltar. O plano anterior fica parado no último quadro durante a troca, e a duração do filme não muda. |
| `camera x,y zoom= rot= shake= follow= offset= lag= fade= fadec= lens= fog= haze=` | Para onde a câmera olha (o centro do quadro). `follow=ator` segue um ator (mais `offset=`), `lag=` (segundos) faz a câmera chegar atrasada e macia, `shake=` treme (px), `fade=1` escurece tudo (`fadec=` muda a cor). `zoom=` é a câmera andando (o perto cresce mais que o longe); `lens=` é a lente (tudo cresce igual): os dois juntos, um subindo e o outro descendo, dão o efeito do *Vertigo*. `fog=cor` é a névoa da distância: as camadas com `depth=` maior que 1 somem nessa cor, metade na profundidade `haze=` (6). |
| `at tempo alvo.prop=valor … ease= in= blend= phase` | Muda algo num momento do plano. Com `in=0.2s`, a mudança começa 0,2 s antes e chega no tempo (sem ele, ela anda desde o `at` de antes). Ator: `pos`, `x`, `y`, `scale`, `rot`, `opacity`, `depth`, `flip`, `show`, `anim`, `speed`, `variant`, `expr`, `along` e `morph` (`at 5s aranha.morph=jacare dur=1.5s`: a aranha vira o jacaré aos poucos, parte por parte; no fim, ela some e ele aparece; `pairs=` e `born=` corrigem os pares, como na virada). Câmera: `pos`, `x`, `y`, `zoom`, `rot`, `shake`, `follow`, `offset`, `lag`, `fade`, `fadec`, `lens`, `fog`, `haze`. Luzes do filme: `power`, `radius`, `c`, `glow`, `aim`, `cone`. Camadas do filme: `opacity`, `show`, `yaw`, `pitch` e os efeitos. Formas do arquivo do filme: `draw`, `opacity`, `show`, `yaw`, `pitch` e `z` (`at 1s rota.draw=0` e `at 4s rota.draw=1` desenham a rota de um mapa). |
| `scene "arquivo.weasel"` | Acrescenta, nesse ponto da sequência, os planos de outro arquivo de filme. |
| `expr nome osso=… forma.prop=…` | No arquivo do personagem: uma expressão com nome (como uma `key` sem quadro). No filme, `at 3s heroi.expr=bravo` muda aos poucos para ela. |
| `mark nome tempo` | Um momento com nome; `at trovao`, `at trovao+0.3s` usam o nome. Na linha do tempo do editor, arrastar o marcador reescreve o tempo, e tudo o que depende dele vai junto. |
| `layer … depth= [screen] [front]` | Profundidade da camada (em qualquer arquivo; só vale num filme). `only=` no arquivo do filme também aceita nomes de plano. |

- **Tempo:** `2s`, `1.5` (segundos), `500ms`, `48f` (quadros do filme), `1m30s`; `at +1s` conta a partir do `at` anterior. O tempo do `at` conta do começo do plano.
- **Como o `at` muda as coisas:** o valor declarado no `actor` ou na `camera` vale como um `at 0s`; de um `at` para o seguinte a mudança é gradual, e o `ease=` diz como ela **chega** naquele `at` (padrão `smooth`; `linear` para andar em velocidade constante; `step` troca de uma vez). Para algo ficar parado e só depois andar, repita a posição num `at` anterior. `anim`, `flip`, `show`, `follow`, `speed` e `variant` trocam de uma vez. Trocar `anim` sempre recomeça a animação do quadro 0; animações com loop repetem até a próxima troca. Com `blend=` na mesma linha (`at 1.2s capivara.anim=idle blend=0.6s`), a troca de `anim` vira uma mistura: a animação de antes continua tocando e vai virando a nova nesse tempo (ossos, números e cores aos poucos; o que liga e desliga troca no meio). Sem `blend=`, o corte continua seco. Com `phase` na mesma linha (`at 3s capivara.anim=trote phase`), a nova animação continua no mesmo ponto da passada em vez de recomeçar do quadro 0: com `feet=` nas duas, o meio do apoio do primeiro pé cai no mesmo ponto; sem, vale a fração do ciclo. Só entre animações em loop.
- **Animação no tempo do filme:** cada ator toca a animação no fps dela (um ciclo de 12 fps num filme de 24 fps fica "em dois", como no desenho animado). Sem animação, partículas, `sway`, `bob`, `jitter` e `flicker` andam com o relógio do filme.
- **Profundidade:** `depth=1` é o plano da ação. Com `depth=2` (no ator ou na camada) a coisa está duas vezes mais longe: quando a câmera anda ou dá zoom, ela anda e cresce menos; `depth=0.5` está perto da câmera e passa mais rápido. Na câmera parada (centro do quadro, zoom 1) tudo fica exatamente como foi desenhado, então dá para compor a cena sem pensar na paralaxe. `screen` prende na tela (títulos, legendas) e `front` põe a camada na frente dos atores da mesma profundidade (a moita na frente do personagem).
- **Luz:** `light` e `ambient` do arquivo do filme iluminam o cenário e todos os atores — o lampião esquenta a cor do personagem quando ele chega perto. As luzes do próprio ator continuam valendo para ele; `unlit` no ator ignora a luz do filme.
- **Onde o ator fica:** `x,y` é onde vai o `root=` do `unity` do arquivo (o ponto entre os pés, o mesmo do jogo); sem `unity`, o canto 0,0 do desenho. `origin=` escolhe outro ponto.
- **Filmes longos:** um arquivo por cena (`cena01.weasel`, `cena02.weasel`…, cada um com seus planos), um arquivo principal que só junta as cenas com `scene`, e personagens e cenários em arquivos próprios, compartilhados com o jogo. Exporte o filme todo (os planos saem na ordem, com o mesmo código de tempo do player) ou cada plano com `--shots`, e monte com o som no editor de vídeo.

### Fala: som, lip sync e legendas

```
# no arquivo do personagem (coruja.weasel): as bocas, por morph de uma forma
shape bico c=bico ink=line bone=cabeca : 240,256 252,270 240,292! 228,270
shape bicoAberto c=bico ink=line bone=cabeca hidden : 240,254 255,270 240,304! 225,270
mouth bico A=bico B=bicoAberto@0.3 C=bicoAberto@0.6 D=bicoAberto E=bicoAberto@0.45 F=bicoAberto@0.2

# no filme
audio grilos "som/grilos.wav" loop vol=0.35                 # fora de shot: o filme inteiro
shot conversa dur=5s
actor coruja "coruja.weasel" 2059,512 origin=240,404 scale=0.5
audio fala "som/coruja_fala.wav" at=0.4s lips=coruja        # o bico segue a fala
sub 0.65s "Uh-uuh! Boa noite, Cavaleiro." dur=2s
sub +0.2s "Cuidado com o fantasma…" dur=1.6s
```

| Instrução | Para quê |
|---|---|
| `audio nome "arquivo" at= from= dur= vol= lips=ator cues="arquivo" text="…" lang= [loop]` | Som de referência (fala, música, efeito). Dentro de um `shot`, `at=` conta do começo dele; fora, do começo do filme. `from=` pula o começo do arquivo, `dur=` corta, `vol=` é o volume, `loop` repete o arquivo. Um `.ferret` (a música do [Ferret](https://github.com/brlebtag/Ferret), irmão do Weasel) é gravado sozinho em `.weasel-cache/ferret/`, ao lado do filme; com `loop`, a música toca inteira e depois repete o `_loop.wav`. `lips=` faz a boca do ator seguir a fala; `cues=` usa as bocas calculadas pelo [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) (`.json` ou `.tsv`). `text=` vira a legenda durante o som. |
| `sub tempo "texto" dur= lang=` | Legenda. `+0.3s` começa 0,3 s depois do fim da anterior; sem `dur=`, dura o tempo de ler. `\n` quebra a linha. |
| `mouth boca A=forma B=forma@0.4 … X=forma` | No arquivo do personagem: qual forma é a boca e a forma de cada boca do lip sync, por morph (mesmo tipo e mesmo número de pontos). `@0.4` é quanto do morph. Sem uma letra, vale a mais parecida; sem nenhuma, a boca fica parada. Num jogo, não muda nada. |
| `film … lang= subs=burn subsize= subc=` | Língua das legendas (padrão `pt`), legendas desenhadas no vídeo por padrão, tamanho e cor. |

- **As bocas** seguem o padrão do Rhubarb (os desenhos de boca clássicos da animação): **A** fechada (M, B, P), **B** pouco aberta, **C** aberta, **D** bem aberta, **E** arredondada (O), **F** biquinho (U), **G** dentes no lábio (F, V), **H** língua (L), **X** descanso.
- **Lip sync automático:** sem `cues=`, o Weasel ouve o `.wav`: o volume diz o quanto a boca abre e o timbre (os formantes) diz qual vogal soa — a → D, e → C, i → B, o → E, u → F —; pausas curtas fecham a boca (A). É bom para rascunho e para vozes de brincadeira; para voz de verdade, rode o Rhubarb (`rhubarb -f json fala.wav -o fala.json`) e use `cues="fala.json"`, que acerta as consoantes.
- **Sons no editor:** abra os arquivos com **Arquivo › Abrir…** (`.wav`, `.mp3`, `.ogg`, `.m4a`, `.flac`); eles ficam guardados no navegador e aparecem no **♪ N**. O `audio` acha o som pelo nome do arquivo, com ou sem a pasta. O lip sync automático precisa do `.wav`; os outros formatos servem para ouvir.
- O som e as legendas são de **referência**: servem para animar no tempo certo. A mixagem final (música, efeitos, vozes) continua no editor de vídeo — exporte o vídeo com a [linha do tempo](#do-weasel-para-o-editor-de-vídeo) (`--fcpxml`/`--edl`), que já leva cada som na sua trilha, e monte lá.

## Exportar

| Formato | O que sai |
|---|---|
| **PNG** | O quadro da tela, com fundo transparente opcional. |
| **JPG** | O quadro da tela, com qualidade ajustável. |
| **SVG** | O quadro da tela em vetor, com gradientes, recortes e texto. Abre no navegador, no Inkscape ou no Figma. |
| **GIF animado** | Uma animação (no fps dela), uma **sequência de animações** ou a **pintura passo a passo**. Paleta de até 256 cores; a transparência do GIF é de 1 bit. A opção **pontilhado** troca as faixas de cor de brilhos e degradês por um padrão fino. |
| **WebP animado** | O mesmo do GIF, com cores de verdade e transparência de borda suave, num arquivo em geral menor; abre no navegador, no Telegram e no Discord. **Qualidade** 100 = sem perdas. **Figurinha do WhatsApp**: 512×512, fundo transparente, o desenho centrado com folga e a qualidade baixando até caber em 500 KB (no WhatsApp, WebP só entra como figurinha). |
| **Vídeo** (desenho) | MP4 (H.264) gravado pelo próprio navegador, de uma animação, de uma sequência ou da pintura: toca no WhatsApp e no celular. Sem som e sem transparência (o fundo é o do desenho). A animação repete inteira até a **duração** escolhida (no mínimo 3 s, por padrão). |
| **Sprite sheet** | Um `.zip` com todos os quadros num PNG e um `.json` no formato do TexturePacker/Phaser (`frames`, `animations`, `meta.frameTags`, com `groundSpeed` nas animações com `feet=`), com os eventos de cada quadro e o pivô e os pixels por unidade da Unity quando houver `unity`. Arranjo em grade ou uma linha por animação. |
| **Godot** | Um `.zip` para uma pasta do projeto: a folha (.png), o `SpriteFrames` (.tres) e, com as opções (ligadas por padrão), o normal map, a **cena pronta** (.tscn) e o `weasel_anim.gd` (veja [Godot](#godot)). Num arquivo com `tileset`, sai o **TileSet**; numa peça com `godot ui=`, a imagem e o `StyleBoxTexture` de cada estado. Com as opções desligadas, sai só a folha e o .tres, como antes. |
| **Vídeo** (filme) | MP4 (H.264) ou WebM (VP9) gravado pelo próprio navegador, sem som, do filme inteiro ou de um plano. Vídeo com som, ProRes e filmes longos saem pela linha de comando. |
| **Sequência PNG** (filme) | Um `.zip` com um PNG por quadro, numerado pelo quadro do filme. |
| **Legendas** (filme) | `.srt` e `.vtt` do filme inteiro ou de um plano, uma língua por arquivo. Nas outras abas do filme, **Legendas na imagem** desenha as legendas no quadro. |
| **Editor de vídeo** (filme) | Um `.zip` com a linha do tempo do filme inteiro ou de um plano em `.fcpxml` e `.edl`, mais as legendas `.srt` (veja [Do Weasel para o editor de vídeo](#do-weasel-para-o-editor-de-vídeo)). A prévia é a linha do tempo. |

Num filme, PNG e JPG exportam o quadro que está no player; GIF, vídeo e sequência exportam o filme inteiro ou um plano e só são gerados ao clicar (fechar a janela cancela).

**Sequência de animações** (GIF, WebP e vídeo): em **Origem**, escolha *Sequência de animações* e escreva os nomes na ordem, `idle walk*3 jump` (`*3` repete três vezes); **Acrescentar** põe uma animação no fim sem precisar digitar. Na linha de comando, o mesmo texto vai no `-a`: `-a "idle walk*3 jump"`. No vídeo, a sequência inteira repete até dar a duração (`--min-length` na linha de comando, padrão 3 s; `0` = uma volta só); animações com fps diferentes entram cada uma no seu ritmo.

Num desenho, a sprite sheet, o Godot, o GIF, o WebP e o vídeo são feitos em segundo plano (um Web Worker, `js/worker.js`), com uma barra de progresso: o editor continua respondendo, e mudar uma opção ou fechar a janela cancela o que estava sendo feito. Num navegador sem `OffscreenCanvas`, eles são feitos na própria página, como antes.

Todos aceitam escala (25% a 400%) e **recortar ao desenho**: o recorte cobre todos os quadros da animação, então os quadros ficam alinhados. Com variantes, dá para exportar uma ou todas de uma vez (num `.zip`).

| Padrão | `variant neve` | `variant fogo` |
|---|---|---|
| ![Coruja](docs/coruja.png) | ![Coruja neve](docs/coruja_neve.png) | ![Coruja fogo](docs/coruja_fogo.png) |

## Godot

A cena exportada (`-o personagem.tscn` ou a aba Godot com "Cena pronta") é um personagem pronto para instanciar:

```
Furao (CharacterBody2D)            ← godot body=; a origem é o ponto raiz (os pés)
├── Sprite (AnimatedSprite2D)      ← o SpriteFrames, com o normal map
├── corpo_pes (CollisionShape2D)   ← box … body
├── Hitbox (Area2D)                ← box … hit: golpe_down, golpe_up, golpe_right
├── Hurtbox (Area2D)               ← box … hurt: dano
├── saida (Marker2D)               ← point (se houver)
└── AnimationPlayer                ← weasel_anim.gd
```

- O **AnimationPlayer** tem uma animação para cada `anim` (mais as espelhadas). Cada uma troca o quadro do Sprite, liga, desliga e move as caixas quadro a quadro e chama os `event` na hora certa. Toque pelo AnimationPlayer, não pelo Sprite.
- Os **eventos** chegam pelo sinal `evento(nome)` do AnimationPlayer. Dois ou mais no mesmo quadro (`event 8 pata_e pata_d`, ou duas linhas `event 8`) chegam um depois do outro, na ordem do código.
- Os **pontos** (`point`) são `Marker2D` com o nome do ponto: `$saida.global_position` diz de onde sai o tiro e `$saida.global_transform.x`, para onde o osso aponta. Nas animações espelhadas, o ponto e a direção também espelham.
- **Hitbox** e **Hurtbox** são Area2D: a Hitbox procura (`monitoring`) e a Hurtbox é encontrada (`monitorable`). As duas ficam na camada de colisão 1; num jogo com times, ajuste as camadas e máscaras, e ignore a própria Hurtbox (`area.owner != self`).
- **`tocar(acao, direcao)`** escolhe a animação pela direção: `tocar("walk", velocity)` toca `walk_down`, `walk_up`, `walk_right` ou `walk_left` (e as diagonais, se existirem) e só recomeça quando a animação muda. Parado (`Vector2.ZERO`), vale a última direção. Num personagem só de lado (só `_right` e `_left`), ele olha para o lado para onde vai; reto para cima ou para baixo, continua virado para o lado de antes. Com `true` no terceiro parâmetro (`tocar("trote", velocity, true)`), a troca entre duas animações em loop continua no mesmo ponto da passada; com `feet=`, a cena guarda em `fases` onde fica o apoio do primeiro pé.
- **`trocar(acao, direcao, mistura)`** troca sem corte seco: com as peças de `anim … from= to=` (a cena guarda em `transicoes` quais existem), toca a peça do quadro atual e, no fim, a nova; na volta, a mesma peça de trás para a frente. Sem peças, mantém o passo entre loops e, com esqueleto, mistura em `mistura` segundos (padrão 0,2). Pode ser chamado a cada quadro.
- **`quadros(acao)`** e **`fps(acao)`** dizem quantos quadros a animação tem e quantos toca por segundo; **`mostrar_quadro(acao, quadro, direcao)`** para a animação num quadro, sem avisar os eventos; **`misturar(acao, valor, direcao)`** mostra o ponto (de 0 a 1) de uma `anim mira blend=mira_baixo,mira_cima`, que faz os quadros entre as duas poses.
- Para virar, use as animações `_left` pelo `tocar()`, não `flip_h`: o sprite espelha, mas o `offset` não, e o desenho pula para o lado.
- **`velocidade()`** (animações com `feet=`): quantos px por segundo o personagem anda na animação tocando agora sem os pés escorregarem, já na escala da cena; `velocidade("walk")` vale para `walk` virada para a última direção. Para o passo acompanhar o jogo: `anim.speed_scale = absf(velocity.x) / anim.velocidade()`.
- O **normal map** é gerado das formas: cada forma vira um relevo arredondado, apoiado no que ela cobre; como na cor, a forma de cima esconde a de baixo, então a borda do que ficou atrás (o tronco atrás da máscara, a orelha atrás da cabeça) não aparece na luz. Uma `PointLight2D` ilumina o personagem de lado; sem luzes, ele aparece normal.
- O **TileSet** tem uma camada de física (blocos `solid`, `oneway` e `collision=`) e o dado `nome` em cada bloco: `tile_data.get_custom_data("nome")` diz se é `espinhos`, `moeda`… O `.png` e o `.tres` precisam ficar na mesma pasta (os caminhos são relativos).

```gdscript
extends CharacterBody2D   # script do jogo, na cena do furão

@onready var anim: AnimationPlayer = $AnimationPlayer

func _ready() -> void:
	anim.evento.connect(_quando_evento)
	$Hitbox.area_entered.connect(_quando_acerta)

func _physics_process(_delta: float) -> void:
	velocity = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down") * 120.0
	move_and_slide()
	if anim.current_animation.begins_with("attack") and anim.is_playing():
		return
	if Input.is_action_just_pressed("ui_accept"):
		anim.tocar("attack", velocity)
	else:
		anim.tocar("walk" if velocity else "idle", velocity)

func _quando_acerta(area: Area2D) -> void:
	if area.owner != self:  # o golpe também encosta na própria Hurtbox
		print("acertou ", area.owner.name)

func _quando_evento(nome: StringName) -> void:
	if nome == &"passo":
		pass  # toque o som do passo aqui
```

### Esqueleto de verdade (experimental)

Com `godot … rig=bones` no arquivo (ou `--rig` na linha de comando, ou **Esqueleto (Bone2D)** na aba Godot), a cena sai de outro jeito: cada `bone` vira um **`Bone2D`** e cada pedaço do desenho, uma imagem presa a ele. O AnimationPlayer anima os ossos, e o Godot calcula o movimento entre um momento e outro. A cena por quadros continua sendo o padrão; os dois saem do mesmo arquivo.

![No Godot, o mesmo personagem andando e golpeando: à esquerda por quadros, aos saltos; à direita com esqueleto, liso](docs/godot_esqueleto.gif)

```
Lagarto (CharacterBody2D)
├── Visual (Node2D)                  ← vira de lado nas animações espelhadas (_left)
│   ├── Esqueleto (Skeleton2D)
│   │   └── corpo (Bone2D)           ← um Bone2D para cada bone, na mesma hierarquia
│   │       ├── tronco_2 (RemoteTransform2D)   → leva a peça junto com o osso
│   │       └── braco (Bone2D) …
│   │           └── pernaE_coxa (Bone2D) → pernaE_canela   ← criados para a perna com IK
│   └── Pecas (Node2D)
│       ├── pernaE_0 (Polygon2D)     ← a perna: uma malha que dobra com a coxa e a canela
│       ├── tronco_2 (Sprite2D)      ← as peças, na ordem de pintura, todas da mesma folha
│       └── …
├── corpo_caixa · Hitbox · Hurtbox · ponta   ← caixas e pontos, como na cena por quadros
└── AnimationPlayer                  ← weasel_anim.gd
```

- **Movimento liso:** os ossos são amostrados pelo menos 30 vezes por segundo, e o Godot interpola entre as amostras, também em câmera lenta.
- **Arquivos menores:** uma imagem por peça em vez de uma por quadro. A folha do Cavaleiro caiu de 1,6 MB para 52 KB, a do Chefe de 1,3 MB para 32 KB e a do Furão de 344 KB para 24 KB.
- **Mistura de animações e ossos pelo código:** dá para misturar animações no AnimationTree, e um osso que nenhuma animação mexe pode ser girado pelo script do jogo (a cabeça olhando para o mouse, o braço mirando).
- **O que dobra vira malha com pele (`Polygon2D`):** pernas e braços com IK (o Weasel cria a coxa e a canela), tecido (um osso que balança), formas com `bones=` e formas com pontos `@osso` (os pontos soltos ficam num osso parado, `parado`, ou no `bone=` da forma).
- **`ik` nos ossos** sai calculado: as rotações que o IK dá à raiz e ao meio vão direto para as faixas da animação.
- **O que muda de forma** troca de imagem: morph, `draw` e cores, presos ao osso (a imagem só troca quando a forma muda); partículas, rastro e sombra no chão, quadro a quadro no mundo.
- **Normal map** por peça (`--no-normal` tira), **`above=`/`below=`** viram `z_index`, e o que as **luzes animadas** do Weasel iluminam troca de imagem quadro a quadro.
- Caixas, pontos de encaixe, eventos, `tocar()` e as animações espelhadas funcionam como na cena por quadros.
- **Três vistas:** o giro em 3D vira o giro, a escala e o `skew` de cada `Bone2D`, e o brilho das camadas (`glow=`) sai nas peças. Uma peça que o giro achata a menos de um terço da grossura (um braço que aponta para quem olha) dá aviso: no Godot, a imagem achata com o contorno junto e fica mais fina que no quadro do Weasel.

O Furão, o Chefe, o Cavaleiro, o Fantasma e um lagarto de teste ([`test/casos/esqueleto.weasel`](test/casos/esqueleto.weasel)) foram abertos no Godot 4.7.2 e comparados quadro a quadro com o Weasel: ficam iguais, em todas as direções, com as pernas, a capa e o corpo do Fantasma dobrando no próprio Godot.

Tudo foi conferido dentro do Godot 4.7.2: a cena carrega, as animações (inclusive as espelhadas) trocam os quadros, a hitbox liga só nos quadros do golpe, os eventos chegam no tempo certo, o personagem pisa nos blocos do TileSet e a luz 2D age pelo normal map.

![No Godot: Cavaleiro e dois furões (um espelhado) iluminados por uma PointLight2D pelo normal map, sobre blocos do TileSet](docs/godot_luz.png)

## Exemplos incluídos

- **Cavaleiro (do vídeo)**: a reconstrução do desenho, com as mesmas linhas-guia e camadas, e as animações `stand` (com piscada), `jump` e `dash`. A espada balança com mola.
- **Coruja**: mostra os recursos novos — `let`, componentes com parâmetros, `mirror`, gradientes `box`, morph do bico e das pálpebras, texto que aparece no pio, eventos, `sway`, molas nos tufos e duas variantes de cor.
- **Noite**: o Cavaleiro (por `include`) numa rua à noite. A lanterna balança num osso e a luz dela vai junto, mudando a cor dele e a sombra no chão; tem chuva, mariposas que brilham, neblina com desfoque, janelas acesas, calçada em hachura e bloom/vinheta/granulado.
- **Gravura**: maçã em estilo nanquim, só com hachura, hachura cruzada e pontos.
- **Primeiros passos (fantasma)**: comentado, bom para aprender a sintaxe.
- **Bola quicando**: squash & stretch com um osso só, com rastro de movimento.
- **Filme**: quatro planos com o Cavaleiro, o fantasma e a coruja — os arquivos do jogo — num cenário de morros em camadas de profundidade: letreiro que aparece e some, câmera descendo da lua com paralaxe, câmera seguindo o fantasma com atraso, o lampião iluminando todo mundo, a coruja pousada no poste falando (o bico segue a fala, com legendas), grilos o filme inteiro, tranco da câmera no pouso do pulo e fade no fim. Os sons são gerados por código (uma fala de brincadeira e os grilos), em [`exemplos/som/`](exemplos/som/).
- **Cenário**: o cenário do filme, um desenho comum em camadas com `depth` (lua, serra, morros, chão, poste, vaga-lumes e moitas na frente).
- **Furão**: personagem top-down para o Godot, com três vistas (frente, costas, lado), parado, andando e atacando com espada; caixas de corpo, dano e golpe (que liga só nos quadros do ataque), eventos `passo` e `golpe`; o lado esquerdo sai espelhado.
- **Três vistas**: o furão, o herói, o guarda e o homem desenhados de frente, de lado e de costas com um esqueleto só, cada animação escrita uma vez, e o herói de plataforma, com a vista principal de lado (`lat=`). O herói tem as diagonais e o lado esquerdo; o guarda, a lança, a capa e a cabeça que vira (`turns`); o homem, joelho e cotovelo, andando e correndo. São os personagens do [capítulo 17 do guia](docs/guia/17-jogo-tres-vistas.md).
- **Moldes**: uma pessoa (`pessoa.weasel`) e um bicho de quatro patas (`bicho.weasel`) com volume (`layer … solid`), em cinco direções, com as animações prontas (parado, andar, correr, pular, acenar, socar, sentar; e o bicho come). Você faz o seu com `include` e troca só as medidas e as cores, como a **Menina** ([guia](docs/guia/14-profundidade.md#moldes-prontos-uma-pessoa-e-um-bicho)).
- **Blocos**: tileset de plataforma — grama, terra, pedra em hachura, plataforma de uma via, rampa com colisão no formato da forma, espinhos, caixa, moeda que brilha, flor e uma nuvem que o `auto` vira três blocos.

| Noite | Gravura |
|---|---|
| ![Noite](docs/noite.png) | ![Gravura](docs/gravura.png) |

Os mesmos exemplos estão em [`exemplos/`](exemplos/) como arquivos `.weasel`.

## Testes

`npm test` confere primeiro que a versão é a mesma no `package.json`, no `package-lock.json` e nos `?v=` do `index.html` (`npm run versao 1.x.y` troca os três de uma vez). Depois, renderiza todos os exemplos e compara com as referências guardadas em [`test/ref/`](test/ref/): a pose, cada variante, um quadro do meio de cada animação, a sprite sheet de todas as animações com o JSON, o `.tres` do Godot, o SVG, a ordem da pintura, o resumo do `--info` e o codificador de GIF. Os arquivos de [`test/casos/`](test/casos/) testam uma função nova cada (pontos de encaixe, peças das variantes, ordem de pintura, desenhar aos poucos, transições, o esqueleto do Godot, expressões e marcadores, e as formas que dobram, caminhos, animações combinadas, morph e repeat), com o SVG do meio de cada animação. No filme, confere a linha do tempo de 6 em 6 quadros (onde está cada ator, que quadro da animação toca, para onde a câmera olha), alguns quadros prontos, os sons, bocas e legendas, o EDL e o FCPXML para o editor de vídeo e o desenho da linha do tempo do editor.

As referências dos desenhos foram gravadas antes de o filme existir, então o teste mostra que os desenhos e as exportações de jogo continuam iguais. Quando algo muda, o teste diz o que foi e grava a saída nova em `test/out/`, com uma imagem dos pixels diferentes em vermelho. Se a mudança foi de propósito, `npm run test:update` regrava as referências; `node test/regress.js coruja` roda só os casos com esse nome.

Os casos rodam vários ao mesmo tempo, e a conferência inteira leva perto de 1 minuto. Para rodar um de cada vez: `node test/regress.js -j 1`.

`npm run editor` testa o **editor num navegador de verdade**, sem abrir janela: ele abre cada exemplo, compara a tela com o desenho, dá zoom, digita, desfaz e exporta. Usa o Edge ou o Chrome que já está no computador e o Node 22 ou mais novo; sem eles, diz que pulou. Fica fora do `npm test`.

`npm run corpus -- --antes HEAD` pinta todos os desenhos do repositório com o Weasel de agora e com o do último commit, e diz quais mudaram, em quantos pontos e quanto. Uma folha mostra os que mais mudaram, antes e agora.

O `npm test` também roda os exemplos do [guia](docs/guia/README.md) que geram uma imagem ou estão marcados para conferir, e falha se algum der erro ou aviso; ele também confere se a referência do guia tem todo comando e toda opção, se os atalhos do guia são os do editor e se os links entre os capítulos levam a um título que existe; `npm run docs` gera as imagens do guia de novo, e os links **✎ Abrir na página** de cada exemplo, que abrem o código no editor (o `npm test` confere que cada link abre o código do seu bloco).

A comparação tolera diferenças mínimas de antialiasing, para os testes passarem em outras máquinas; `node test/regress.js --strict` exige pixels idênticos. As referências foram geradas no Windows; em outro sistema, textos podem sair um pouco diferentes por causa das fontes.

## Estrutura do projeto

```
index.html          página, painel de referência e janela de exportação
css/style.css       visual (tema escuro, como no vídeo)
js/geom.js          matrizes, curvas suaves, traço de espessura variável, cores
js/lang.js          leitura da linguagem: linhas → modelo, com contas, componentes, include e mensagens de erro
js/art.js           estilos de arte (art pixel, ascii, toon, engraving…): a imagem pronta pintada de outro jeito
js/pixfx.js         efeitos ponto a ponto na imagem de uma camada: o contorno por fora (outline=), o sumiço (dissolve=) e a onda (wave=)
js/scene.js         ossos, molas, tecido, membros IK, morph, gradientes, luz, sombras, partículas, hachura,
                    efeitos de camada, acabamentos, desenho por camadas, pintura passo a passo
js/solid.js         sólidos (layer … solid): as formas com volume, a luz, a sombra, as juntas e o tecido
js/normal.js        normal maps (relevo das formas) para a luz 2D do Godot
js/godot.js         Godot 4: SpriteFrames, cena .tscn (caixas, eventos, direções), ajudante, TileSet e a interface (StyleBoxTexture e Theme)
js/audio.js         som: lê e escreve WAV, lip sync (automático e do Rhubarb), legendas .srt e .vtt
js/film.js          filme: planos em sequência, atores, at, câmera com profundidade, luz do filme nos atores
js/nle.js           linha do tempo para o editor de vídeo: EDL (CMX3600) e FCPXML 1.9
js/timeline.js      a linha do tempo do editor: planos, sons com forma de onda, legendas, arrastar para mudar o tempo
js/webm.js          vídeo no navegador (WebCodecs) e o arquivo .webm
js/mp4.js           vídeo MP4 (H.264) no navegador: o arquivo .mp4 em volta dos quadros do WebCodecs
js/webp.js          WebP animado: junta os quadros (cada um gravado em WebP pelo canvas) num arquivo só
js/svg.js           exportação em SVG
js/editor.js        editor com cores, sugestões, Alt+arrastar números, seletor de cor e desfazer
js/gif.js           codificador de GIF animado (median cut + LZW)
js/zip.js           .zip simples para a sprite sheet
js/export.js        PNG, JPG, GIF, SVG, sprite sheet, Godot, vídeo e a janela de exportação
js/worker.js        a folha, o Godot, o GIF, o WebP e o vídeo da janela de exportação, em segundo plano (Web Worker)
js/examples.js      exemplos do menu
js/icones.js        os ícones dos menus (16×16, de linhas), muitos iguais aos do Wombat
js/avisos.js        os avisos do que não aparece (o --check e a lista do editor)
js/store.js         o banco do navegador (IndexedDB): os arquivos grandes, as versões anteriores e o arquivo do Ctrl+S
js/ui-find.js       buscar e trocar no código (Ctrl+F) e buscar um comando (Ctrl+K)
js/ui-sym.js        Exibir › Simetria: o eixo e a linha mirror= do outro lado
js/ui-versions.js   a janela Arquivo › Versões anteriores…
js/guia-link.js     o link "Abrir na página" do guia: o código comprimido no endereço (#codigo=…)
js/app.js           a interface: arquivos, editor, desenho ao vivo, arrastar pontos, player
cli/weasel.js       linha de comando (usa os mesmos arquivos de js/)
cli/runtime.js      carrega os arquivos de js/ no Node (para a linha de comando e os testes)
cli/video.js        filme na linha de comando: ffmpeg, sequência, GIF, render em paralelo
cli/film-worker.js  thread que renderiza quadros de um filme
cli/solid-worker.js thread que pinta os sólidos de alguns quadros de um desenho
cli/media.js        acha e lê os sons (audio) para a linha de comando
cli/diagrama.js     o diagrama do Wombat: chama o Wombat para um actor com .wombat e guarda o SVG no cache
cli/trilha.js       a trilha do Ferret: chama o Ferret para um audio com .ferret e guarda o WAV no cache
cli/web.js          servidor local do editor (npm run web), só com o Node; com --dir, a pasta e a galeria
cli/godot-check.js  o --godot-check: o projeto do Godot que confere a interface (build), a cena e o TileSet, e a foto (--foto)
cli/weasel_check.gd o script que confere a cena no Godot (gravado ao lado dela)
cli/weasel_foto.gd  o script que fotografa a cena no Godot, quadro a quadro (--foto, num projeto temporário)
cli/avisos.js       chama o js/avisos.js, para o --check, o --info, o corpus e o conferidor do guia
cli/gifread.js      lê os quadros de um GIF, para o --diff … --frames
.nojekyll           arquivo vazio: o GitHub Pages publica o editor como está, sem o Jekyll
test/regress.js     testes de regressão; test/ref/ guarda as referências; test/casos/ tem um arquivo por função
tools/versao.js     a versão nos três arquivos de uma vez (npm run versao 1.x.y); o npm test confere que batem
tools/corpus.js     o --check em todos os desenhos do repositório, com o tempo (npm run corpus); --each mede um protótipo
tools/antes.js      a comparação com outro commit (npm run corpus -- --antes HEAD)
tools/editor.js     o editor testado num navegador (npm run editor); editor-casos.js tem os casos
exemplos/           os exemplos do menu como arquivos .weasel
docs/               imagens deste README, geradas pela linha de comando
docs/logo.weasel    o logo, desenhado no próprio Weasel (logo.svg, logo.png e icone.png saem dele)
docs/guia/          guia da linguagem: capítulos com exemplos; gerar.js faz as imagens e os links (npm run docs), blocos.js acha os exemplos, links.js escreve e confere os links
referencia/         capturas do vídeo e transcrição do código mostrado
```

## Limitações

- O vídeo mostra a linguagem por poucos segundos e corta as linhas compridas. A sintaxe (`layer`, `shape`, `stroke`, `ellipse`, `line`, `bone`, `cloth`, `palette`, `clip=`, `inkon=`, `limb=`, `x,y!`...) segue o vídeo, mas o significado de alguns atributos foi deduzido (`weight`, `inner`, `limb`, `foot`), e o resto da linguagem foi criado aqui.
- A linha de comando precisa do `npm install` (a biblioteca `@napi-rs/canvas` desenha fora do navegador); o editor web não precisa de nada.
- No navegador, `include` só encontra arquivos que estão na lista de arquivos do editor (abra-os com **Arquivo › Abrir…**). As imagens guia e os sons ficam guardados no navegador, separados do código: em outro navegador ou computador, abra-os de novo.
- Num filme, a imagem guia (`ref`) ainda não aparece; use no desenho ou no personagem.
- O `.tres` do Godot aponta para a folha pelo nome do arquivo, então os dois precisam ficar na mesma pasta.
- A luz é 2D: não há volume de verdade nem sombra de uma forma sobre outra; o "lado claro/escuro" vem de um degradê orientado para a luz em cada forma. A sombra projetada é a silhueta achatada no chão.
- No SVG, a luz vira uma cor por forma (mais o degradê do lado iluminado) em vez do mapa de luz contínuo; efeitos viram filtros do SVG (programas como o Inkscape podem mostrar alguns de forma diferente). O SVG ignora `pixel=` e `posterize=`.
- Desfoque e ajustes de cor usam `ctx.filter` do navegador. Onde ele não existe, o desfoque vira uma aproximação (diminui e aumenta a imagem) e os ajustes de cor são ignorados.
- Texto usa as fontes instaladas: o resultado pode variar de uma máquina para outra.
- Granulado e pontilhado deixam GIFs bem maiores (ruído não comprime).
- Os arquivos de `exemplos/` são cópias dos exemplos embutidos em `js/examples.js` (que ficam no código para o editor funcionar abrindo o `index.html` direto).
- O GIF tem no máximo 256 cores e transparência de 1 bit (as bordas ficam serrilhadas em fundo transparente).
- O som do filme é de referência: o Weasel posiciona e mistura os `audio` para conferir o tempo, mas não edita som (sem fades de áudio, equalização ou efeitos). A mixagem final é no editor de vídeo.
- O lip sync automático é uma estimativa pelo volume e pelo timbre (não reconhece fonemas); para voz de verdade, as bocas do Rhubarb (`cues=`) acertam mais. Ele precisa do `.wav`.
- `loop` repete o arquivo inteiro (o `from=` vale só para a primeira vez).
- A linha do tempo para o editor de vídeo leva cortes, trilhas, volumes e marcadores; não leva fades nem efeitos. Os arquivos foram conferidos lendo com o [OpenTimelineIO](https://opentimeline.io); cada editor tem suas manias na importação (no EDL, o volume vai só como comentário e os arquivos são achados pelo nome).
- Na linha do tempo do editor, arrastar muda só o que está no arquivo aberto; os blocos de um `scene` se editam no arquivo deles (duplo clique abre). Arrastar uma legenda escrita com `+0.3s` troca o tempo dela por um tempo fixo dentro do plano.
- No navegador, os sons ficam guardados no próprio navegador (não vão no **Baixar todos**) e o vídeo sai sem som; para vídeo com som, use a linha de comando.
- Vídeo no navegador sai em MP4 (H.264) ou WebM (VP9 ou VP8), sem som nem transparência, e precisa do WebCodecs (Chrome, Edge, Firefox recente). Para filmes longos, com som ou em ProRes, use a linha de comando, que precisa do ffmpeg.
- O WebP animado precisa de um navegador que grave WebP (Chrome, Edge, Firefox); no Safari, use a linha de comando.
- A figurinha do WhatsApp só fica animada se entrar pelo celular, por um aplicativo de figurinhas que importa `.webp`. O WhatsApp do computador a deixa parada, tanto arrastando o arquivo quanto pelo **Criar figurinha**, e o visualizador de fotos do Windows mostra só o primeiro quadro. Para mandar a animação no chat, use o vídeo MP4.
- A luz do filme ilumina os atores, mas a sombra projetada (`cast`) continua dentro de cada arquivo: o chão do cenário não recebe a sombra de um ator.
- Cada camada é desenhada inteira numa profundidade: para partes de um mesmo desenho ficarem em profundidades diferentes, separe-as em camadas.
- Os sólidos (`layer … solid`) são pesados (perto de meio segundo por quadro num personagem de 200 × 240), não têm perspectiva, entram no SVG como imagem e não valem no `rig=bones`; os estilos de arte que pintam forma por forma os mostram chapados.
- Fora do `solid`, o 2.5D é feito de peças chatas: não há modelo 3D, sombra de uma peça sobre outra nem interseção (duas peças que se cruzam no espaço não se cortam; vale a ordem do `zsort`, pelo meio de cada uma). O esqueleto de verdade do Godot (`rig=bones`) não gira em 3D: com `yaw=`, `pitch=`, `z=` ou `iso`, exporte por quadros (`rig=frames`, o padrão).
- No Godot, a caixa segue a posição e a rotação do osso, mas não a escala (o formato da colisão é fixo). A cápsula deitada (`l` maior que `a`) vira uma cápsula em pé girada 90°.
- O normal map é calculado a partir das formas (relevo arredondado), não desenhado à mão; camadas com `clip`, `unlit`, texto e partículas não fazem relevo. Força com `godot normal=`.
- No tileset, o tamanho do bloco vezes a escala precisa dar um número inteiro de pixels (32 × 0,5 serve; 32 × 0,3 não).
- A cena do Godot usa o formato do Godot 4 (testado no 4.7.2). O `.tscn` e o `.tres` apontam para os outros arquivos pelo nome: mantenha o pacote na mesma pasta.
