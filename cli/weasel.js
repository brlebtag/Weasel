#!/usr/bin/env node
/* Weasel — linha de comando: lê o código (arquivo, texto ou stdin) e exporta igual ao editor web. */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const { W, loadImage, createCanvas } = require('./runtime');
const GC = require('./godot-check');
const { lookWarnings } = require('./avisos');
const { decodeGif } = require('./gifread');
const X = W.exporter;
const V = require('./video');
const { makeMediaResolver } = require('./media');
const VERSION = require(path.join(__dirname, '..', 'package.json')).version;

const HELP = `weasel ${VERSION} — desenho por código na linha de comando

Uso:
  weasel <arquivo.weasel> [opções]
  weasel -e "<código>" [opções]
  weasel - [opções]                 (lê o código da entrada padrão)
  weasel <imagem.png> [opções]      (traça a imagem: grava um .weasel com o desenho)
  weasel build <pasta> [opções]     (exporta um pacote de peças: pasta/src → pasta/assets)

Entrada:
  -e, --eval <código>     código direto no comando; ";" ou "\\n" separam as linhas
                          (include procura arquivos a partir do arquivo de entrada,
                          ou da pasta atual com -e e stdin)

Saída:
  -o, --out <arquivo>     arquivo de saída; a extensão escolhe o formato
                          (.png .jpg .gif .webp .svg .tres .tscn; .zip = sprite sheet em zip;
                          .txt = as letras do art ascii; vídeo: .mp4 .mov .webm .mkv)
  -f, --format <tipo>     png | jpg | gif | webp | svg | sheet | godot | tscn | build (a pintura;
                          GIF, ou o formato do -o: -f build -o pintura.mp4) | txt (art ascii)
                          | mp4 | mov | webm | mkv
  -a, --anim <nome>       animação usada (gif, webp, vídeo, sheet, godot, png/jpg/svg). Na folha
                          (sheet) e no Godot, uma, várias (-a "idle walk") ou "all" = todas (o
                          padrão); o nome sem a direção vale por todas (walk: walk_down, walk_right…).
                          No gif, no webp e no vídeo, uma sequência de animações:
                          -a "idle walk*3 jump" (na ordem; *3 repete 3 vezes)
      --frame <n>         quadro do png/jpg/svg (o mesmo número usado em key; começa em 0)
      --frames            png/jpg/svg: salva todos os quadros, um arquivo por quadro
      --variant <nome>    variante de cores; "all" exporta todas (sufixo _variante); a+b soma as variantes,
                          na ordem (o show= e o hide= se juntam, e a cor trocada pelas duas é a da última)
      --overlay           folha (sheet, png) e Godot por quadros (tscn, godot): a versão sem variante
                          inteira e, de cada variante, um adesivo na mesma grade, só com os pontos que
                          ela muda (sufixo _variante); na cena, o nó Adesivo_variante, que o ajudante
                          liga com variante("nome", true); a variante com a palavra sheet (variant
                          apagada sheet …) sai como folha inteira, e o variante() troca a folha do Sprite.
                          Avisa só do que se vê, com a animação e o quadro; as variantes do mesmo grupo
                          (variant … one-of=estagio) ficam de fora da conferência dos pares
      --expr <nome>       png/jpg/svg: o desenho com essa expressão (expr) do arquivo; "all" =
                          o desenho e uma imagem por expressão (sufixo _expressao)
      --art "<estilo>"    pinta neste estilo, no lugar da linha art do arquivo: --art "pixel size=2
                          dither=bayer" (o mesmo texto da linha art; "none" tira o estilo)
      --set <nome=n>      o valor de um let, no lugar do que está no arquivo (pode repetir)
      --key "<pose>"      uma key a mais no quadro do --frame da animação do -a, por cima das do
                          arquivo, sem mexer nele: --key "bracoD.pitch=100 bracoD.yaw=40"; numa animação
                          das vistas (-a aim ou aim_down), vale nas vistas que ela gera
      --reach "<osso=x,y>" gira o avô e o pai do osso (o ombro e o cotovelo da mão) para a junta
                          dele chegar ao lugar, no quadro do --frame do -a; diz a key pronta e o
                          desenho sai com ela: --reach "maoD=120,300 maoE=80,300" (só em 2D)
      --sizes <a,b,…>    png/jpg: a folha de tamanhos de um ícone ou logo: o desenho com o lado
                          maior em cada tamanho (--sizes 512,64,32,16), no fundo claro e no
                          escuro (--bg: um fundo só, nessa cor), e os de 64 px ou menos também
                          ampliados sem suavizar, para ver os pixels (sem o fundo do canvas)
      --review            png/jpg: a folha de leitura, para ver o desenho de longe: ele, a
                          silhueta (tudo preto), os valores (em cinza) e pequeno (-s: na escala
                          do jogo). -a: uma linha por animação; --variant all: uma por variante
      --vary <nome=a..b>  png/jpg: a folha de opções, o desenho uma vez por valor, com o valor
                          embaixo (a..b, a..b:passo, a,b,c ou variant=all); dois --vary: uma
                          tabela. Para outro sorteio: let seed=0 e rand(i+seed*100), --vary seed=0..5
      --bg <cor>          o fundo, no lugar do bg= do canvas: --bg 5a6070 (para olhar uma peça
                          clara num fundo escuro); none = transparente
  -s, --scale <n>         escala (padrão 1; ex.: 0.5, 2)
  -t, --transparent       fundo transparente (png, gif, svg, sheet, godot)
      --trim [margem]     recorta ao desenho (margem padrão 8)
  -q, --quality <1-100>   qualidade do jpg e do webp (padrão 92; no webp, 100 = sem perdas)
      --sticker           webp: figurinha do WhatsApp (512×512, fundo transparente, até 500 KB)
      --layout <grid|rows>  sprite sheet em grade ou uma linha por animação
      --cols <n>          colunas da grade (0 = automático)
      --padding <n>       espaço entre quadros da sprite sheet (padrão 2)
      --speed <n>         velocidade da pintura no GIF "build" (padrão 1)
      --dither            GIF com pontilhado (menos faixas em brilhos e degradês)
      --guides            inclui as camadas "guide"
      --diff <arquivo>    o desenho contra outra versão (outro .weasel, com as mesmas opções, ou uma
                          imagem): quantos pontos mudaram e a caixa onde estão, nas coordenadas do
                          arquivo; com -o, a imagem da diferença (o que mudou em vermelho). Com
                          --frames, todos os quadros da animação, contra um .weasel ou um .gif;
                          sem -a, contra um .weasel, todas as animações, com um resumo de cada uma.
                          Com uma folha PNG na entrada (folha.png --diff outra.png), as duas folhas
                          quadro a quadro, pela grade do JSON (ou do .tres) ao lado de cada uma
      --godot-check       a cena do Godot conferida no Godot 4 (cena.tscn --godot-check, ou um .weasel
                          com -o cena.tscn): grava o weasel_check.gd ao lado da cena e, com o Godot,
                          roda: a cena carrega? as pistas acham os nós? o Sprite para no quadro
                          pedido, indo e voltando? os adesivos e as folhas inteiras acompanham?
                          Um TileSet também (blocos.tres --godot-check, ou um .weasel com tileset e
                          -o blocos.tres): os blocos, a colisão, os nomes contra os tile e um TileMapLayer
      --foto              com --godot-check: o Godot (com janela) fotografa cada quadro, e o Weasel
                          compara com o das folhas (na cena com esqueleto, com o do desenho: rode
                          a partir do .weasel); no TileSet, cada bloco num TileMapLayer e os
                          terrenos pintados; grava cena_foto.png (ou blocos_foto.png) ao lado
      --godot <caminho>   onde está o Godot 4 (o executável ou a pasta dele; ou a variável
                          WEASEL_GODOT); sem ele, o --godot-check diz como rodar o script no projeto
      --crop <x,y,l,a>    png/jpg: só um pedaço do desenho (o canto, a largura e a altura, nas
                          unidades do desenho). Pinta só ali, então um desenho pesado ampliado sai
                          rápido: --crop 400,120,300,260 -s 4
      --layers <a,b,…>    png/jpg: só as formas dessas camadas (com -t, sem o fundo)
      --split             png/jpg: um arquivo por camada, com o nome dela no fim (x_cor.png,
                          x_nrm.png); com --layers, só essas, e a camada com hidden também sai
      --profile           o tempo de pintura de cada camada, da mais demorada para a mais leve; a
                          imagem só é gravada com -o. Com -f sheet, -f godot ou -o x.tscn: o tempo
                          de cada parte da exportação
      --grid[=passo]      png/jpg: a régua por cima do desenho, uma linha a cada 10 unidades do arquivo
                          (na pixel art, a cada bloco), mais forte a cada 5, com os números em cima e
                          à esquerda, fora do desenho (as coordenadas do --at)
      --joints[=a,b]      as juntas dos ossos: uma bolinha em cada uma e um traço até a do pai; nas
                          três vistas, a junta de cada vista (em azul, a desenhada: side=x,y, back=).
                          Com nomes (--joints maoD,maoE): onde fica cada osso e a distância entre os
                          dois, por quadro e por vista
      --refs              desenha as imagens guia (ref) por baixo, para conferir o traço
      --trajectory[=pontos]  png/jpg: a trajetória dos pés (anim feet=) em todos os quadros da
                          animação, numerada, por cima do personagem clarinho; =pe,mao segue
                          esses pontos
      --move <dx,dy>      move o desenho no papel: grava um .weasel novo com tudo dx pixels para a
                          direita e dy para baixo (os pontos, as posições, os ossos, o root=); o que
                          é relativo (os tamanhos, as key, o que está num def) fica. Uma {conta}
                          ganha a soma no fim. Grava arquivo_movido.weasel (ou o -o .weasel); o
                          canvas não muda
      --simplify <tol>    tira pontos dos shape, stroke e line e grava um .weasel novo (o Simplificar
                          do editor): cada forma se afasta no máximo <tol> pixels da original;
                          cantos vivos ganham !. Grava arquivo_simple.weasel (ou o -o .weasel; com
                          -e ou stdin, na saída padrão). Formas usadas na troca de forma (shape=, mouth)
                          ficam como estão, a não ser com --force
      --compare[=vistas]  png/jpg: as vistas paradas lado a lado, na mesma escala, com uma linha na
                          altura de cada junta da principal (e no alto e no chão) e o quanto cada
                          junta sai dela (três vistas); =down,right escolhe as vistas (a principal
                          entra sempre); com --variant all, uma faixa por variante. Com -a mira
                          (e --frame), as vistas desse quadro da animação, e não as paradas
      --contact           png/jpg: folha de conferência, para achar um quadro: os quadros em grade,
                          numerados, uma linha por animação (todas, ou -a "idle walk"), com os
                          eventos, os pés no chão (feet=) e o escorregão em vermelho; -s muda o
                          tamanho, --cols a quebra das linhas (padrão 12); com --variant all, uma
                          linha por variante em cada animação

Traçado de imagem (a entrada é uma imagem .png, .jpg ou .webp):
  -o desenho.weasel       o arquivo novo (padrão: imagem.weasel, ao lado da imagem; não grava em
                          cima de um que já existe, a não ser com --force)
      --colors <n>        quantas cores procurar na imagem (padrão 48); menos cores, menos formas
      --tol <px>          quanto a curva pode se afastar da borda (padrão 0.5); maior, menos pontos
      --blur <px>         desfoca o desenho todo (layer blur=), como o serrilhado (padrão 0)
      --no-bg             tira o fundo chapado: a cor que ocupa a maior parte da borda da imagem
                          (um fundo dentro da figura, entre o braço e o corpo, fica)
  -s, --scale <n>         reduz (ou aumenta) a imagem antes de traçar
      --out-scale <n>     traça no tamanho da imagem e grava o desenho nessa escala (os pontos, as
                          pontas dos degradês, o canvas e a ref): 0.5 = metade, sem perder detalhe
      --prefix <nome>     o prefixo nos nomes: nome_color1, nome_gradient1, _nome_hole1 (para colar o
                          traçado num desenho que já tem color1)
      --bone <osso>       bone=osso em todas as formas (--bones a,b: bones=a,b); o arquivo leva um
                          bone de mentira para abrir sozinho, que não vai para o personagem

Godot:
  -o personagem.tscn     pacote pronto: folha, normal map, SpriteFrames (.tres), cena (.tscn)
                          com colisão, hitbox/hurtbox por quadro e eventos, e weasel_anim.gd
  -f godot                só a folha e o SpriteFrames (.tres); num arquivo com tileset, o TileSet.
                          Com godot pack=tight no arquivo, a folha (do .tscn, do -f godot e do
                          --overlay) sai apertada: cada quadro recortado, e os iguais num pedaço só
      --normal            gera o normal map também no -f godot (no .tscn já vem)
      --no-normal         .tscn sem normal map
      --maps <a,b,…>      desenho com layer … solid: os mapas exatos do volume, ao lado da imagem, da
                          folha ou da cena: normal (para onde a peça olha; no Godot, entra no lugar da
                          deduzida), height (a altura acima do chão, o ground=) e depth (o quanto a
                          peça vai para trás): x_normal.png, x_height.png, x_depth.png
      --maps-range <n>    quantas unidades do desenho dão branco no height e no depth (padrão: o lado
                          maior do canvas)
      --no-mirror         .tscn sem gerar o lado espelhado (walk_right → walk_left)
      --rig               .tscn com esqueleto de verdade (Bone2D e peças; experimental)
      --no-rig            .tscn por quadros, mesmo com godot rig=bones no arquivo
  -o botao.tres           com godot ui= no arquivo (a interface): a imagem e o StyleBoxTexture
                          de cada estado (a pose parada e as variantes hover, pressed…); com
                          --contact, a folha com cada estado em três tamanhos, esticado

Vídeo de um desenho (precisa do ffmpeg):
  -o furao.mp4 -a walk    a animação em vídeo (.mp4 H.264; .mov, .webm e .mkv também; com -t,
                          .mov e .webm guardam a transparência); --crf, --small e --ffmpeg valem
      --min-length <t>    o vídeo dura no mínimo isso: a animação (ou a sequência) repete
                          inteira (padrão 3s; 0 = uma volta só)

Filme (arquivo com a linha film):
  -o filme.mp4            vídeo H.264 (padrão); .mov = ProRes (bom para editar; com -t,
                          ProRes 4444 com transparência); .webm = VP9; precisa do ffmpeg
      --frames            sequência de imagens (filme_00000.png …), numeradas pelo quadro
      --shot <nome>       só um plano (shot); --shots: um arquivo por plano
      --from <t> --to <t> só um trecho (2s, 48f, 1m30s ou 00:01:12 = min:seg:quadro)
      --time <t>          png/jpg: o quadro nesse tempo (--frame <n> também vale)
      --contact[=N]       png/jpg: folha de conferência, uma linha por plano, um quadro a cada N
                          segundos (padrão: automático, uns 120 quadros), com o tempo embaixo
  -j, --jobs <n>          threads de render de um filme, da folha e do Godot, e do GIF de um desenho
                          com layer … solid (padrão: núcleos − 1, até 8)
      --crf <n>           qualidade do mp4/webm (menor = melhor; padrão 18 no mp4, 30 no webm)
      --small             vídeo menor, para mandar (WhatsApp, e-mail): H.264 mais lento e ajustado
                          para desenho, CRF 23 e som a 128k (webm: CRF 36 e som a 96k)
      --ffmpeg <caminho>  onde está o ffmpeg (ou a variável WEASEL_FFMPEG)
  -o mix.wav              só o som do filme (os audio misturados), para o editor de vídeo
      --edl --fcpxml      junto com o vídeo, a linha do tempo para o editor de vídeo (DaVinci
                          Resolve, Final Cut, Premiere): o vídeo (ou um por plano, com --shots)
                          e cada som numa trilha; o vídeo sai sem o som misturado
  -o filme.fcpxml|.edl    só a linha do tempo, para vídeos já renderizados com o mesmo nome
      --ext <mp4|mov|…>   extensão desses vídeos (padrão mp4)
      --no-audio          vídeo sem o som de referência (por padrão os audio vão misturados)
                          um audio com .ferret: o Weasel chama o Ferret (a pasta Ferret ao lado
                          da do Weasel, ou a variável WEASEL_FERRET) e guarda o WAV em
                          .weasel-cache/ferret/, ao lado do filme
                          um actor com .wombat: o Weasel chama o Wombat (a pasta Wombat ao lado
                          da do Weasel, ou a variável WEASEL_WOMBAT) e guarda o SVG em
                          .weasel-cache/wombat/, ao lado do filme
      --subs <srt|vtt|none>  legendas ao lado do vídeo (padrão srt: filme.srt, filme.en.srt…)
      --burn-subs         legendas desenhadas na imagem (ou film subs=burn)
      --lang <código>     língua das legendas desenhadas (padrão: a do film lang=)

Pacote de peças (weasel build <pasta>):
                          cada .weasel de pasta/src vira pasta/assets/<o mesmo caminho>.png (pose
                          parada, fundo transparente, uma por variante e por expressão), ou o que
                          as linhas export do arquivo pedem; um arquivo que outro inclui (o tema)
                          não sai. Uma peça com godot ui= sai em .tres, e todas juntas viram o
                          tema do Godot, pasta/assets/_tema.tres. No fim, a folha
                          pasta/assets/_folha.png e o relatório
  -o, --out <pasta>       onde gravar (padrão: pasta/assets)
      --art "<estilo>"    o pacote inteiro nesse estilo (a versão em pixel art: --art "pixel
                          size=2" -o pasta/assets/pixel)
      --bg <cor>          o fundo da folha (padrão #3a3f4b)
      --no-sheet          sem a folha
      --godot-check       depois do build, abre o Godot 4 com o tema e as peças com ui= em cada estado:
                          a foto em pasta/assets/_godot.png e o estilo que cada controle achou
      --godot <caminho>   onde está o Godot (o executável ou a pasta dele; ou a variável WEASEL_GODOT)
  -w, --watch             exporta de novo só o que mudou (e quem inclui o que mudou)

Outros:
  -w, --watch             exporta de novo sempre que o arquivo (ou um include) mudar
      --check             só verifica o código e mostra erros; sem erros, avisa também do que não
                          aparece (fora do canvas, escondido atrás de outras formas, menor que o bloco
                          da pixel art, um degradê com a cor de outra peça na pixel art, um quadro
                          de animação sem nada, texto da interface sem contraste); o --info também
      --info              mostra canvas, camadas, componentes, ossos, animações e eventos
      --at <x,y>          as formas que pintam esse ponto, da de cima para a de baixo, com o arquivo e
                          a linha de cada uma (o clique do editor); x1,y1..x2,y2 = as que têm um pedaço
                          do contorno na caixa. Nas coordenadas do arquivo; pode repetir; -a, --frame,
                          --variant e --expr escolhem a pose
      --force             exporta mesmo com erros (ignora as linhas inválidas, como o editor)
      --quiet             não escreve nada além dos erros
  -h, --help              esta ajuda
  -v, --version           versão

Exemplos:
  weasel cavaleiro.weasel                        -> cavaleiro.png
  weasel cavaleiro.weasel -o out/jump.gif -a jump --trim
  weasel cavaleiro.weasel -f sheet -a all -s 0.5 --trim -t   -> PNG + JSON
  weasel coruja.weasel -f godot -a all --trim -t -o godot/coruja.tres
  weasel coruja.weasel -o coruja.svg --variant all
  weasel cavaleiro.weasel -f build -o pintura.gif
  weasel furao.weasel -a "idle_down walk_down*3" -o furao.mp4 --small
  weasel furao.weasel -a idle_down -o figurinha.webp --sticker
  weasel furao.weasel -o godot/furao.tscn -s 0.5
  weasel blocos.weasel -f godot -o godot/blocos.tres --normal
  weasel coruja.weasel -a pia -o coruja.gif --watch
  weasel -e "canvas 200 200; ellipse sol 100,100 60 c=#ffb000" -o sol.png
  weasel filme.weasel -o filme.mp4
  weasel filme.weasel -o render/filme.mov --shots -s 0.5
  weasel filme.weasel --frames -o quadros/q.png --from 10s --to 20s
  weasel filme.weasel -o capa.png --time 4s
  weasel capivara.weasel --contact -o folha.png
  weasel filme.weasel --contact=5 -o folha.png
  weasel filme.weasel -o revisao.mp4 --burn-subs -s 0.5
  weasel filme.weasel -o para_mandar.mp4 --small --burn-subs
  weasel filme.weasel -o render/filme.mov --shots --fcpxml --edl
  weasel vetorizado.weasel --simplify 1.5           -> vetorizado_simple.weasel
  weasel soldado.weasel --move 0,40 -o soldado2.weasel  -> o desenho 40 pixels para baixo
  weasel goblin.weasel --expr all -t               -> goblin.png, goblin_feliz.png…
  weasel icone.weasel --bg 5a6070 -s 4 -o olhar.png
  weasel botao.weasel --at 31,12                   -> as linhas das formas nesse ponto
  weasel botao.weasel --grid -s 4 -o regua.png     -> a imagem com a régua do arquivo
  weasel botao.weasel --diff antes.weasel -o mudou.png  -> o que mudou, em vermelho
  weasel heroi.weasel --diff antes.gif -a walk --frames  -> os quadros do andar que mudaram
  weasel boneco.png --diff boneco_apagada.png           -> duas folhas prontas, por animação e quadro
  weasel godot/boneco.tscn --godot-check --godot C:/Godot -> a cena conferida no Godot
  weasel heroi.weasel --compare -a mira --joints maoD,maoE -> as vistas de um quadro e a distância das mãos
  weasel botao.weasel --art "pixel size=2" -t -o botao_pixel.png
  weasel botao.weasel -o ui/botao.tres             -> botao.png, botao.tres, botao_hover.png…
  weasel build vitoriano                            -> vitoriano/assets/…, _folha.png e _tema.tres
  weasel build vitoriano --art "pixel size=2 dither=bayer" -o vitoriano/assets/pixel
  weasel build vitoriano --godot-check --godot C:/Godot   -> e a foto da interface no Godot
  weasel rascunho.png                               -> rascunho.weasel
  weasel foto.jpg -o arte.weasel --colors 24 -s 0.5
  weasel personagem.png --no-bg                     -> personagem.weasel, sem o fundo branco
  weasel manga.png --no-bg --out-scale 0.5 --prefix manga_e --bone bracoE
`;

const tty = process.stderr.isTTY && !process.env.NO_COLOR;
const paint = (code, s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);

class Fail extends Error { constructor(msg, code) { super(msg); this.code = code; } }
const usage = (msg) => { throw new Fail(msg, 2); };

function parseArgs(argv) {
  const o = {
    input: null, code: null, out: null, format: null, anim: null, frame: 0, frameSet: false, frames: false, variant: null, scale: 1, transparent: false, trim: false, margin: 8, quality: 92,
    layout: 'grid', cols: 0, padding: 2, speed: 1, dither: false, guides: false, joints: false, watch: false, check: false, info: false, force: false, quiet: false,
    simplify: null, move: null, overlay: false, godotCheck: false, foto: false, godot: null, key: null, colors: null, tol: null, blur: null, noBg: null, outScale: null, prefix: null, bone: null, bones: null, time: null, shot: null, shots: false, from: null, to: null, jobs: null, crf: null, small: false, ffmpeg: null, minLength: null, sticker: false,
    normal: null, mirror: true, audio: true, subs: 'srt', burnSubs: false, lang: null, edl: false, fcpxml: false, ext: 'mp4',
    bg: null, art: null, expr: null, sheet: true, sets: null, sizes: null, review: false, vary: [], at: null, grid: null, diff: null, crop: null, layers: null, split: false, maps: null, mapsRange: null, profile: false,
  };
  const num = (name, v, min, max) => {
    const n = Number(v);
    if (v === undefined || v === '' || !Number.isFinite(n)) usage(`${name} precisa de um número`);
    if (n < min || n > max) usage(`${name} deve ficar entre ${min} e ${max}`);
    return n;
  };
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i], inline;
    if (a.startsWith('--') && a.includes('=')) { inline = a.slice(a.indexOf('=') + 1); a = a.slice(0, a.indexOf('=')); }
    const val = () => {
      if (inline !== undefined) return inline;
      if (i + 1 >= argv.length) usage(`falta o valor de ${a}`);
      return argv[++i];
    };
    switch (a) {
      case '-h': case '--help': process.stdout.write(HELP); process.exit(0); break;
      case '-v': case '--version': console.log(VERSION); process.exit(0); break;
      case '-e': case '--eval': o.code = val(); break;
      case '-o': case '--out': o.out = val(); break;
      case '-f': case '--format': o.format = val().toLowerCase(); break;
      case '-a': case '--anim': o.anim = val(); break;
      case '--frame': o.frame = Math.round(num('--frame', val(), 0, 10000000)); o.frameSet = true; break;
      case '--time': o.time = val(); break;
      case '--shot': o.shot = val(); break;
      case '--shots': o.shots = true; break;
      case '--from': o.from = val(); break;
      case '--to': o.to = val(); break;
      case '-j': case '--jobs': o.jobs = Math.round(num('--jobs', val(), 1, 64)); break;
      case '--crf': o.crf = Math.round(num('--crf', val(), 0, 63)); break;
      case '--small': o.small = true; break;
      case '--ffmpeg': o.ffmpeg = val(); break;
      case '--min-length': o.minLength = val(); break;
      case '--sticker': o.sticker = true; break;
      case '--normal': o.normal = true; break;
      case '--no-normal': o.normal = false; break;
      case '--no-mirror': o.mirror = false; break;
      case '--rig': o.rig = true; break;
      case '--no-rig': o.rig = false; break;
      case '--no-audio': o.audio = false; break;
      case '--subs': o.subs = val(); if (!['srt', 'vtt', 'none'].includes(o.subs)) usage('--subs aceita srt, vtt ou none'); break;
      case '--burn-subs': o.burnSubs = true; break;
      case '--lang': o.lang = val(); break;
      case '--edl': o.edl = true; break;
      case '--fcpxml': o.fcpxml = true; break;
      case '--ext': o.ext = val().replace(/^\./, ''); break;
      case '--frames': o.frames = true; break;
      case '--variant': o.variant = val(); break;
      case '--expr': o.expr = val(); break;
      case '--art': o.art = val().trim(); if (!o.art) usage('--art precisa de um estilo: --art "pixel size=2" (ou none)'); break;
      case '--bg':
        // no terminal, # começa um comentário: --bg 5a6070 (sem o #) também vale
        o.bg = val().trim();
        if (/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(o.bg)) o.bg = '#' + o.bg;
        if (o.bg !== 'none' && !/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(o.bg)) usage(`--bg aceita uma cor (5a6070, ou "#5a6070" entre aspas) ou none, não "${o.bg}"`);
        break;
      case '--no-sheet': o.sheet = false; break;
      case '--set': {
        // --set raio=8: o valor de um let, no lugar do que está no arquivo (pode repetir)
        const v = val(), eq = v.indexOf('='), k = v.slice(0, eq), n = Number(v.slice(eq + 1));
        if (eq <= 0 || !/^[A-Za-z_]\w*$/.test(k) || v.slice(eq + 1) === '' || !Number.isFinite(n)) usage(`--set nome=número (ex.: --set raio=8), não "${v}"`);
        (o.sets = o.sets || new Map()).set(k, n);
        break;
      }
      case '--review': o.review = true; break;
      case '--sizes': {
        // --sizes 512,64,32,16: a folha de tamanhos (o lado maior do canvas em cada tamanho)
        const v = val(), list = v.split(',').map((x) => x.trim()).filter(Boolean).map(Number);
        if (!list.length || list.some((n) => !Number.isInteger(n) || n < 1 || n > 2048)) usage(`--sizes aceita tamanhos em pixels, de 1 a 2048, separados por vírgula (ex.: --sizes 512,64,32,16), não "${v}"`);
        if (list.length > 12) usage('--sizes: no máximo 12 tamanhos');
        o.sizes = list;
        break;
      }
      case '--vary': {
        // --vary raio=4..12 (de 1 em 1), raio=4..12:4 (de 4 em 4), raio=4,8,12 ou variant=all: uma folha de opções
        const v = val(), eq = v.indexOf('='), k = v.slice(0, eq), list = v.slice(eq + 1);
        if (eq <= 0 || !/^[A-Za-z_]\w*$/.test(k) || !list) usage(`--vary nome=a..b, nome=a,b,c ou variant=all, não "${v}"`);
        if (o.vary.length >= 2) usage('no máximo dois --vary (a folha vira uma tabela: um nas colunas, o outro nas linhas)');
        let values;
        if (k === 'variant') values = list === 'all' ? ['all'] : list.split(',').filter(Boolean);
        else {
          const r = /^(-?[\d.]+)\.\.(-?[\d.]+)(?::([\d.]+))?$/.exec(list);
          if (r) {
            const a = Number(r[1]), b = Number(r[2]), step = r[3] ? Number(r[3]) : 1;
            if (![a, b, step].every(Number.isFinite) || step <= 0) usage(`--vary ${k}: use a..b ou a..b:passo, com números (ex.: 4..12:4)`);
            if (!r[3] && (!Number.isInteger(a) || !Number.isInteger(b))) usage(`--vary ${k}=${list}: com números quebrados, diga o passo (${list}:0.5)`);
            values = [];
            for (let x = a, d = b >= a ? step : -step; d > 0 ? x <= b + 1e-9 : x >= b - 1e-9; x += d) values.push(Math.round(x * 1e6) / 1e6);
          } else values = list.split(',').map((x) => Number(x));
          if (!values.length || values.some((x) => !Number.isFinite(x))) usage(`--vary ${k}: os valores são números (a..b, a..b:passo ou a,b,c)`);
        }
        o.vary.push({ name: k, values });
        break;
      }
      case '-s': case '--scale': o.scale = num('--scale', val(), 0.05, 16); o.scaleSet = true; break;
      case '-t': case '--transparent': o.transparent = true; break;
      case '--trim':
        o.trim = true;
        if (inline !== undefined) o.margin = Math.round(num('--trim', inline, 0, 1000));
        else if (i + 1 < argv.length && /^\d+$/.test(argv[i + 1])) o.margin = Number(argv[++i]);
        break;
      case '-q': case '--quality': o.quality = Math.round(num('--quality', val(), 1, 100)); break;
      case '--layout': o.layout = val(); if (!['grid', 'rows'].includes(o.layout)) usage('--layout aceita grid ou rows'); break;
      case '--cols': o.cols = Math.round(num('--cols', val(), 0, 1000)); break;
      case '--padding': o.padding = Math.round(num('--padding', val(), 0, 1000)); break;
      case '--speed': o.speed = num('--speed', val(), 0.05, 20); break;
      case '--dither': o.dither = true; break;
      case '--guides': o.guides = true; break;
      case '--reach': o.reach = val().trim(); if (!o.reach) usage('--reach precisa de um osso e um lugar: --reach "maoD=120,300"'); break;
      case '--key': o.key = val().trim(); if (!o.key) usage('--key precisa de uma pose: --key "bracoD.pitch=100 bracoD.yaw=40"'); break;
      case '--joints': {
        // --joints a,b (ou --joints=a,b): além das bolinhas, onde ficam esses ossos e a distância entre os dois
        // (docs/planos/acertar-uma-pose.md, item 2). O que vem depois só é lido como nomes quando parece uma lista de
        // nomes e não é um arquivo
        o.joints = true;
        const nx = argv[i + 1], list = /^[A-Za-z_][\w-]*(,[A-Za-z_][\w-]*)*$/;
        if (inline !== undefined) { if (!list.test(inline)) usage(`--joints=${inline}: use nomes de ossos separados por vírgula (--joints=maoD,maoE)`); o.jointNames = inline.split(','); }
        else if (nx !== undefined && list.test(nx) && !fs.existsSync(nx)) { o.jointNames = nx.split(','); i++; }
        break;
      }
      case '--refs': o.refs = true; break;
      case '--trajectory': o.trajectory = inline !== undefined ? inline.split(',').filter(Boolean) : true; break;
      case '--contact': o.contact = inline || true; break;
      case '--compare': o.compare = inline !== undefined ? inline.split(',').filter(Boolean) : true; break;
      case '--simplify': o.simplify = num('--simplify', val(), 0.01, 1000); break;
      case '--overlay': o.overlay = true; break;
      case '--godot-check': o.godotCheck = true; break;
      case '--foto': o.foto = true; break;
      case '--godot': o.godot = val(); break;
      case '--move': {
        const v = val(), p = v.split(',');
        if (p.length !== 2 || p.some((x) => x.trim() === '' || isNaN(Number(x)))) usage(`--move dx,dy: dois números separados por vírgula, como --move 0,40 (não "${v}")`);
        o.move = p.map((x) => num('--move', x, -100000, 100000));
        break;
      }
      case '--colors': o.colors = Math.round(num('--colors', val(), 2, 256)); break;
      case '--tol': o.tol = num('--tol', val(), 0.05, 20); break;
      case '--blur': o.blur = num('--blur', val(), 0, 50); break;
      case '--no-bg': o.noBg = true; break;
      case '--out-scale': o.outScale = num('--out-scale', val(), 0.01, 16); break;
      case '--prefix': o.prefix = val(); if (!/^[A-Za-z_][\w-]*$/.test(o.prefix)) usage(`--prefix "${o.prefix}": o prefixo vira o começo de um nome (letras sem acento, números, _ e -; não começa com número)`); break;
      case '--bone': o.bone = val(); if (!/^[A-Za-z_][\w-]*$/.test(o.bone)) usage(`--bone "${o.bone}" não é um nome de osso (letras sem acento, números, _ e -)`); break;
      case '--bones': {
        const v = val(), ns = v.split(',').filter(Boolean);
        if (ns.length < 2) usage('--bones precisa de dois ossos ou mais, separados por vírgula (para um osso só, --bone)');
        const bad = ns.find((n) => !/^[A-Za-z_][\w-]*$/.test(n));
        if (bad) usage(`--bones: "${bad}" não é um nome de osso (letras sem acento, números, _ e -)`);
        o.bones = ns;
        break;
      }
      case '-w': case '--watch': o.watch = true; break;
      case '--at': {
        // um ponto (x,y) ou uma caixa (x1,y1..x2,y2), nas coordenadas do arquivo
        const v = val().replace(/\s+/g, ''), n = '(-?\\d+(?:\\.\\d+)?)';
        const mt = new RegExp(`^${n},${n}(?:\\.\\.${n},${n})?$`).exec(v);
        if (!mt) usage(`--at "${v}": use x,y (um ponto) ou x1,y1..x2,y2 (uma caixa), nas coordenadas do arquivo (as do canvas)`);
        (o.at || (o.at = [])).push(mt.slice(1).filter((x) => x !== undefined).map(Number));
        break;
      }
      case '--diff': o.diff = val(); break;
      case '--crop': {
        const v = val().split(',').map(Number);
        if (v.length !== 4 || v.some((n) => !Number.isFinite(n)) || !(v[2] > 0 && v[3] > 0)) usage('use --crop x,y,largura,altura, nas unidades do desenho (ex.: --crop 400,120,300,260)');
        o.crop = { x: v[0], y: v[1], w: v[2], h: v[3] };
        break;
      }
      case '--split': o.split = true; break;
      case '--maps': {
        const list = val().split(',').map((s) => s.trim()).filter(Boolean), have = ['normal', 'height', 'depth'], odd = list.find((n) => !have.includes(n));
        if (!list.length || odd !== undefined) usage(`${odd !== undefined ? `mapa desconhecido "${odd}": ` : ''}use --maps normal,height,depth (um, dois ou os três)`);
        o.maps = { want: have.filter((n) => list.includes(n)), range: null };
        break;
      }
      case '--maps-range': o.mapsRange = Number(val()); if (!(o.mapsRange > 0)) usage('use --maps-range com um número maior que 0: quantas unidades do desenho dão branco'); break;
      case '--layers': o.layers = val().split(',').map((s) => s.trim()).filter(Boolean); if (!o.layers.length) usage('use --layers camada1,camada2'); break;
      case '--profile': o.profile = true; break;
      case '--grid': o.grid = inline !== undefined ? num('--grid', inline, 0.01, 100000) : true; break;
      case '--check': o.check = true; break;
      case '--info': o.info = true; break;
      case '--force': o.force = true; break;
      case '--quiet': o.quiet = true; break;
      default:
        if (a === '-' || !a.startsWith('-')) {
          if (o.input) usage(`só um arquivo de entrada por vez ("${o.input}" e "${a}")`);
          o.input = a;
        } else usage(`opção desconhecida "${a}"`);
    }
  }
  if (o.code !== null && o.input) usage('use um arquivo OU -e, não os dois');
  if (o.code === null && !o.input && !process.stdin.isTTY) o.input = '-';
  if (o.code === null && !o.input) { process.stdout.write(HELP); process.exit(2); }
  if (o.watch && (o.code !== null || o.input === '-')) usage('--watch precisa de um arquivo de entrada');
  return o;
}

let stdinCache = null;
function readSource(o) {
  if (o.code !== null) return { src: o.code.replace(/\\n/g, '\n').replace(/;/g, '\n'), name: '<-e>', base: 'desenho', dir: process.cwd() };
  if (o.input === '-') {
    if (stdinCache === null) stdinCache = fs.readFileSync(0, 'utf8');
    return { src: stdinCache, name: '<stdin>', base: 'desenho', dir: process.cwd() };
  }
  let src;
  try { src = fs.readFileSync(o.input, 'utf8'); } catch (e) { throw new Fail(`não consegui ler "${o.input}" (${e.code || e.message})`, 2); }
  return { src: src.replace(/^﻿/, ''), name: o.input, base: path.basename(o.input).replace(/\.[^.]+$/, '') || 'desenho', dir: path.dirname(path.resolve(o.input)) };
}

// include: caminho relativo ao arquivo que inclui
function makeResolver(source, watched) {
  const dirs = new Map([[path.basename(source.name), source.dir]]);
  const resolve = (name, from) => {
    const p = path.resolve(dirs.get(from) || source.dir, name);
    try {
      const t = fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
      dirs.set(name, path.dirname(p));
      watched.add(p);
      return t;
    } catch (e) {
      return null;
    }
  };
  // sons (audio): relativos ao arquivo que os usa, como os includes
  resolve.media = makeMediaResolver((from) => dirs.get(from) || source.dir, (p) => watched.add(p));
  return resolve;
}

function report(model, src, name) {
  const lines = src.split(/\r?\n/);
  for (const e of model.errors) {
    const kind = e.level === 'error' ? paint('31;1', 'erro') : paint('33;1', 'aviso');
    console.error(`${name}:${e.line + 1}:${e.from + 1}: ${kind}: ${e.msg}`);
    const n = String(e.line + 1);
    console.error(paint('2', `  ${n} | `) + (lines[e.line] || ''));
    console.error(paint('2', `  ${' '.repeat(n.length)} | `) + ' '.repeat(e.from) + paint(e.level === 'error' ? '31' : '33', '^'.repeat(Math.max(1, e.to - e.from))));
  }
}

function info(m, scale) {
  if (m.film) { console.log(V.filmInfo(m)); return; }
  const c = m.canvas;
  const bg = !c.bg ? 'transparente' : typeof c.bg === 'string' ? c.bg : `gradiente ${c.bg.name}`;
  const out = [];
  out.push(`canvas   ${c.w} × ${c.h}, fundo ${bg}${m.finish.style !== 'game' ? `, acabamento ${m.finish.style}` : ''}${m.finish.pixel > 1 ? `, pixel ${m.finish.pixel}` : ''}`);
  if (m.art) out.push(`art      ${W.art.describe(m.art)}`);
  if (m.files.length) out.push(`include  ${m.files.join(', ')}`);
  if (m.vars.size) out.push(`let      ${[...m.vars].map(([k, v]) => `${k}=${Math.round(v * 1000) / 1000}`).join(' ')}`);
  if (m.gradients.size) out.push(`gradientes ${[...m.gradients.values()].map((g) => `${g.name} (${g.type}${g.box ? ', box' : g.fixed ? ', canvas' : ''})`).join(', ')}`);
  if (m.variants.length) out.push(`variantes ${m.variants.join(', ')}`);
  if (m.patterns.size) out.push(`padrões  ${[...m.patterns.values()].map((p) => `${p.name} (${p.type}${p.cross ? ', cross' : ''})`).join(', ')}`);
  if (m.defs.size) out.push(`componentes ${[...m.defs.values()].map((d) => `${d.name} (${d.uses}×)`).join(', ')}`);
  if (m.ambient) out.push(`ambiente ${m.ambient.c} × ${m.ambient.power}`);
  if (m.lights.size) out.push(`luzes    ${[...m.lights.values()].map((l) => `${l.name} (${l.type}, ${l.c} × ${l.power}${l.bone ? `, osso ${l.bone}` : ''}${l.flicker ? ', tremula' : ''})`).join(', ')}`);
  const fin = Object.entries({ bloom: m.finish.bloom, vignette: m.finish.vignette, grain: m.finish.grain, posterize: m.finish.posterize, oldfilm: m.finish.oldfilm, vhs: m.finish.vhs, crt: m.finish.crt, glitch: m.finish.glitch, outline: m.finish.fx && m.finish.fx.outline, dissolve: m.finish.fx && m.finish.fx.dissolve }).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`);
  if (fin.length) out.push(`acabamento ${fin.join(' ')}`);
  out.push(`camadas  ${m.layers.length}`);
  for (const L of m.layers) {
    const fx = L.fx ? Object.keys(L.fx).filter((k) => !['glowc', 'glows', 'tintc', 'outlinec', 'outlineg', 'dissolvec', 'dissolvec2', 'dissolves', 'dissolvedir', 'wavek', 'wavel', 'waves', 'wavev', 'reflects'].includes(k)) : [];
    const flags = [L.guide && 'guide', L.hidden && 'hidden', L.unlit && 'unlit', L.clip && `clip=${L.clip}`, L.cut && `cut=${L.cut}`, L.view ? `view=${L.view}${L.angle ? ` angle=${L.angle}` : ''}` : L.only && `only=${L.only.join(',')}`,
      fx.length && `efeitos: ${fx.join(',')}`, L.trail && 'trail', L.cast && 'cast', L.rim && 'rim'].filter(Boolean).join(' ');
    out.push(`  ${L.name.padEnd(14)} ${String(L.items.filter((it) => !it.el.vclone).length).padStart(3)} item(ns)${flags ? '  ' + flags : ''}`);
  }
  // as cópias do turns (js/views.js) não contam: são as mesmas formas, nas outras vistas
  const own = m.elements.filter((e) => !e.vclone);
  out.push(`formas   ${own.length}${own.some((e) => e.hidden) ? ` (${own.filter((e) => e.hidden).length} ocultas)` : ''}`);
  const em = m.elements.filter((e) => e.type === 'emitter');
  if (em.length) out.push(`partículas ${em.map((e) => `${e.name || '?'} (${e.pshape}${e.rate ? `, ${e.rate}/s` : ''}${e.burst ? `, rajada ${e.burst}` : ''})`).join(', ')}`);
  if (m.bones.size) {
    out.push(`ossos    ${[...m.bones.values()].map((b) => {
      const extra = [b.sway && 'sway', b.bob && 'bob', b.jitter && 'jitter', b.spring && 'spring'].filter(Boolean);
      return (b.parent ? `${b.name}←${b.parent}` : b.name) + (extra.length ? ` (${extra.join(',')})` : '');
    }).join(', ')}`);
  }
  if (m.cloths.size) out.push(`tecidos  ${[...m.cloths.keys()].join(', ')}`);
  if (m.views) out.push(...viewsInfo(m.views));
  if (m.anims.length) {
    out.push(`animações ${m.anims.length}`);
    const turns = new Set();
    for (const a of m.anims) {
      out.push(`  ${a.name.padEnd(14)} ${a.frames} quadros, ${a.fps} fps${a.loop ? '' : ', once'}${a.viewOf ? `, gerada de ${a.viewOf}` : ''}${[...a.ptracks.keys()].some((k) => k[0] !== '#') ? `, anima ${[...a.ptracks.keys()].filter((k) => k[0] !== '#').join(' ')}` : ''}${a.blendOf ? `, ${a.blendOf.turn ? 'virada' : 'transição'} ${a.trans}: de ${a.blendOf.from.name} (depois do quadro ${a.blendOf.start}) para ${a.blendOf.to.name}` : ''}`);
      // a virada: as partes que viram outras (de nome diferente), as que nascem e as que somem (uma vez por linha
      // anim … turn)
      const key = a.blendOf && a.blendOf.turn && `${a.trans}|${a.blendOf.from.name}|${a.blendOf.to.name}`;
      if (key && !turns.has(key)) {
        turns.add(key);
        const p = W.scene.turnPlan(m, a), pn = W.scene.partName, list = (xs) => xs.map(([x, y]) => `${pn(x)}->${pn(y)}`).join(', ');
        const pairs = p.pairs.filter(([x, y]) => pn(x) !== pn(y));
        if (pairs.length) out.push(`  ${''.padEnd(14)} vira: ${list(pairs)}`);
        if (p.born.length) out.push(`  ${''.padEnd(14)} nascem: ${list(p.born)}`);
        if (p.gone.length) out.push(`  ${''.padEnd(14)} somem: ${list(p.gone)}`);
      }
      if (a.events.length) out.push(`  ${''.padEnd(14)} eventos: ${a.events.map((e) => `${e.name}@${e.frame}`).join(', ')}`);
      const g = W.scene.gait(m, a);
      if (g) {
        const t = W.scene.gaitText(g, scale);
        out.push(`  ${''.padEnd(14)} pés: ${t.head}`);
        for (const s of t.slips) out.push(`  ${''.padEnd(14)} aviso: ${s}`);
      }
    }
  } else out.push('animações nenhuma');
  if (m.unity) out.push(`unity    ${m.unity.unit} px/unidade, raiz ${m.unity.root.join(',')}`);
  if (m.exprs.size) out.push(`expressões ${[...m.exprs.keys()].join(', ')}`);
  if (m.mouth) out.push(`boca     ${m.mouth.name} (lip sync: ${Object.entries(m.mouth.map).map(([k, v]) => `${k}=${v.shape}${v.t < 1 ? '@' + v.t : ''}`).join(' ')})`);
  const gu = m.godot && m.godot.ui ? W.lang.GODOT_UI[m.godot.ui] : null;
  if (gu) out.push(`godot    ui=${m.godot.ui}${m.godot.slice ? `, slice ${m.godot.slice.join(',')}` : ', sem slice'}${m.godot.pad ? `, pad ${m.godot.pad.join(',')}` : ''}${m.godot.fontc ? `, fontc ${m.godot.fontc}` : ''}${m.godot.stretch !== 'stretch' ? `, ${m.godot.stretch}` : ''}${m.godot.default ? ', default' : ''}${m.godot.name ? `, tipo ${m.godot.name}` : ''}; estados: ${[gu.states[0], ...gu.states.slice(1).filter((x) => m.variants.includes(x))].join(', ')}`);
  else if (m.godot) out.push(`godot    ${m.godot.body}${m.godot.root ? `, raiz ${m.godot.root.join(',')}` : ''}${m.godot.name ? `, nó ${m.godot.name}` : ''}${m.godot.normal !== 1 ? `, normal ${m.godot.normal}` : ''}${m.godot.rig === 'bones' ? ', esqueleto (Bone2D)' : ''}`);
  if (m.boxes.size) {
    out.push(`caixas   ${m.boxes.size}`);
    for (const b of m.boxes.values()) out.push(`  ${b.name.padEnd(14)} ${b.kind} ${b.shape}${b.bone ? ` osso ${b.bone}` : ''}${b.only ? ` só em ${b.only.join(',')}` : ''}${b.on ? '' : ' (começa desligada)'}`);
  }
  if (m.refs.length) out.push(`imagens guia ${m.refs.map((r) => `${r.name} (${r.file}${r.lock ? ', travada' : ''}${r.hidden ? ', escondida' : ''}${r.only ? `, só em ${r.only.join(',')}` : ''})`).join(', ')}`);
  if (m.points.size) {
    out.push(`pontos   ${m.points.size}`);
    for (const p of m.points.values()) out.push(`  ${p.name.padEnd(14)} ${p.x},${p.y}${p.bone ? ` osso ${p.bone}` : ''}`);
  }
  if (m.tileset) {
    const T = m.tileset;
    out.push(`tileset  blocos de ${T.size.join('×')}, ${T.cols} × ${T.rows} células${T.auto ? ', auto' : ''}`);
    for (const t of T.tiles) out.push(`  ${t.name.padEnd(14)} ${t.col},${t.row}${t.collision ? ` colisão ${t.collision.name}` : t.solid ? ' sólido' : ''}${t.oneway ? ' só por cima' : ''}`);
  }
  console.log(out.join('\n'));
}

// três vistas (layer … view=): a câmera, a profundidade de cada osso e de onde ela veio, as diagonais, a grossura, o pé
// no chão em cada quadro (px acima do chão; negativo é afundando), as animações geradas e onde a ordem troca
function viewsInfo(V) {
  const n = (v) => { const s = String(Math.round(v * 10) / 10); return s === '-0' ? '0' : s; }, pad = ''.padEnd(2);
  const out = [`vistas   ${V.drawn.join(', ')} (principal: ${V.main}), câmera tilt=${V.tilt} (o que vai para a frente desce ${n(V.K)} px por px${V.lateral === 'flat' ? '; lateral=flat: o que anda de lado a lado não desce' : ''})`];
  out.push(`${pad}profundidade ${[...V.depth].map(([b, d]) => `${b} ${n(d.z !== undefined ? d.z : d.lat - V.rootX)} (${d.from})`).join(' · ')}${V.main === 'right' ? '  [de lado a lado, pelo lat=]' : ''}`);
  for (const [v, a] of Object.entries(V.angles)) out.push(`${pad}${v.padEnd(12)} ${n(a.deg)}° ${v.startsWith('down') ? 'da frente' : 'das costas'}, ${a.from === 'medido' ? `medido (${a.n} ossos, erro médio ${n(a.err)} px)` : a.from === 'angle=' ? 'pelo angle=' : 'o padrão (não deu para medir)'}`);
  out.push(`${pad}grossura     ${[...V.thick].map(([b, t]) => `${b} ${n(2 * t[0])}/${n(2 * t[1])}`).join(' · ')}  [de lado a lado / de frente para trás]`);
  if (V.aim) out.push(`${pad}aponta       ${[...V.aim].map(([b, f]) => `${b} (${f})`).join(' · ')}`);
  // a junta desenhada (side=x,y e back=x,y): onde ela está, em relação à que o 3D daria (a da frente, projetada)
  const NAMES = { right: 'de lado', left: 'de lado', up: 'de costas' };
  for (const v of ['right', 'left', 'up']) {
    const js = (V.joints || []).filter((j) => j.view === v && (Math.abs(j.dx) >= 0.05 || Math.abs(j.dy) >= 0.05));
    if (!js.length) continue;
    const say = (j) => [Math.abs(j.dy) >= 0.05 && `${n(Math.abs(j.dy))} ${j.dy < 0 ? 'acima' : 'abaixo'}`, Math.abs(j.dx) >= 0.05 && `${n(Math.abs(j.dx))} à ${j.dx < 0 ? 'esquerda' : 'direita'}`].filter(Boolean).join(' e ');
    out.push(`${pad}junta ${NAMES[v].padEnd(9)} ${js.map((j) => `${j.bone} ${say(j)}`).join(' · ')}  [desenhada, contra a da frente${v === 'up' ? ' espelhada' : ''}]`);
  }
  // sem a junta desenhada: onde ela cairia pelas peças, quando passa de 4 px (uma pista; confira com --compare)
  for (const v of V.drawn) {
    if (v === V.main || !V.compare) continue;
    const off = (r) => Math.round(Math.max(Math.abs(r.dy), Math.abs(r.dx)) * 10) / 10, sg = (d) => `${n(d) !== '0' && d > 0 ? '+' : ''}${n(d)}`;
    const es = V.compare(v).filter((r) => r.est && off(r) > 4).sort((a, b) => off(b) - off(a));
    if (es.length) out.push(`${pad}pelas peças  ${v}: ${es.map((r) => `${r.bone} ${sg(r.dy)}${Math.abs(r.dx) >= 0.5 ? ` (x ${sg(r.dx)})` : ''}`).join(' · ')}  [sem side=x,y${v === 'up' ? ' e back=x,y' : ''}: onde a junta cairia pelas peças, contra a da ${V.main}; confira com --compare]`);
  }
  for (const [a, g] of V.ground) out.push(`${pad}pé no chão   ${a}: ${g.map(n).join(' ')}`);
  // anim … ground: quanto o corpo andou em cada quadro para o pé encostar no chão (− sobe, + desce)
  for (const [a, fx] of V.groundFix || []) out.push(`${pad}ground       ${a}: ${fx.dy.map((d) => (Math.abs(d) < 0.05 ? '0' : `${d > 0 ? '+' : '−'}${n(Math.abs(d))}`)).join(' ')}  [${fx.mode === 'floor' ? 'ground=floor: o corpo subiu (−) onde o pé afundaria' : 'o corpo subiu (−) ou desceu (+) para o pé encostar no chão'}]`);
  for (const g of V.gens) out.push(`${pad}geradas      ${g.base} → ${g.names.length ? g.names.join(', ') : 'nenhuma (todas escritas à mão)'}`);
  // ordem troca: em quantos quadros, e quem passa na frente de quem, com os quadros (0–3, 6)
  const runs = (fs) => {
    const s = [...fs].sort((a, b) => a - b), parts = [];
    for (let i = 0; i < s.length; i++) {
      let j = i;
      while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
      parts.push(j > i ? `${s[i]}–${s[j]}` : `${s[i]}`);
      i = j;
    }
    return parts.join(', ');
  };
  for (const s of V.swaps) out.push(`${pad}ordem troca  ${s.anim}: em ${s.frames} de ${s.total} quadros${s.pairs.length ? ': ' + s.pairs.map((p) => `${p.front} na frente de ${p.back} (${runs(p.frames)})`).join(', ') : ' (peças que não se cobrem)'}`);
  // turns: o desenho que cada quadro mostra (- = o da própria vista)
  for (const t of V.turned || []) out.push(`${pad}vira         ${t.anim}: ${t.bone} ${t.picks.map((p) => p || '-').join(' ')}`);
  return out;
}

function formatFromOut(out) {
  const ext = path.extname(out || '').toLowerCase();
  return { '.png': 'png', '.jpg': 'jpg', '.jpeg': 'jpg', '.gif': 'gif', '.webp': 'webp', '.svg': 'svg', '.txt': 'txt', '.tres': 'godot', '.tscn': 'tscn', '.zip': 'sheet', '.json': 'sheet', '.mp4': 'mp4', '.mov': 'mov', '.webm': 'webm', '.mkv': 'mkv', '.wav': 'wav', '.edl': 'edl', '.fcpxml': 'fcpxml' }[ext] || null;
}

// as extensões do -o que cada formato aceita (a primeira é a sugerida). A folha e o Godot gravam mais de um arquivo
// com o nome do -o; a cena (tscn) usa só o nome
const OUT_EXT = { png: ['.png'], jpg: ['.jpg', '.jpeg'], gif: ['.gif'], webp: ['.webp'], svg: ['.svg'], txt: ['.txt'], sheet: ['.png', '.json', '.zip'], godot: ['.tres', '.png', '.zip'], tscn: ['.tscn', '.tres'], build: ['.gif', '.webp', '.mp4', '.mov', '.webm', '.mkv'], mp4: ['.mp4'], mov: ['.mov'], webm: ['.webm'], mkv: ['.mkv'], wav: ['.wav'], edl: ['.edl'], fcpxml: ['.fcpxml'] };
// o -o precisa de uma extensão conhecida e que combine com o formato: antes, -o x.bmp salvava um PNG com esse nome,
// -f build -o x.png um GIF, e um filme com -o x.tscn centenas de PNGs
function checkOut(out, format, film) {
  const ext = path.extname(out).toLowerCase(), base = path.basename(out, path.extname(out));
  if (!ext) usage(`falta a extensão no -o: ela escolhe o formato (ex.: -o ${base}.png)`);
  if (ext === '.weasel') usage('-o com .weasel é para o --simplify e o --move (o código novo); para a imagem, use -o ' + base + '.png');
  if (!formatFromOut(out)) usage(`extensão desconhecida "${ext}" no -o (use .png, .jpg, .gif, .webp, .svg, .txt, .json, .zip, .tres, .tscn, .mp4, .mov, .webm, .mkv, .wav, .edl ou .fcpxml)`);
  if (film && ['.tscn', '.tres', '.zip', '.json'].includes(ext)) usage(`-o ${base}${ext}: sprite sheet e Godot são para desenhos de jogo; um filme sai em vídeo (mp4, mov, webm), gif ou png`);
  const ok = OUT_EXT[format];
  if (!ok || ok.includes(ext)) return;
  if (format === 'build') usage(`a pintura (-f build) sai em GIF, WebP ou vídeo; use -o ${base}.gif (ou .webp, .mp4…)`);
  usage(`-f ${format} e -o ${base}${ext} não combinam; use -o ${base}${ok[0]}`);
}

// os arquivos de um pacote (imagens com canvas, textos com text): as imagens comprimem juntas, cada uma numa thread
// do libuv (encode, os mesmos bytes do toBuffer)
// --variant a+b (a soma das variantes, na ordem): a primeira parte que o desenho não tem, ou null
const missingVariant = (m, v) => String(v).split('+').find((x) => !x || !m.variants.includes(x)) || null;

const encodeAll = async (files, times) => { const t = performance.now(), r = await Promise.all(files.map((f) => (f.canvas ? f.canvas.encode('png') : Buffer.from(f.text)))); if (times) times.set('comprimir os PNG', (times.get('comprimir os PNG') || 0) + performance.now() - t); return r; };
// saveLog: a lista onde o weasel build anota cada arquivo salvo (null fora do build)
let saveLog = null;
function save(file, buf, what, quiet) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, buf);
  if (saveLog) saveLog.push(file);
  if (!quiet) console.log(`${paint('32', 'salvo')} ${file}  ${paint('2', `${what} · ${kb(buf.length)}`)}`);
}
const kb = (n) => (n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const withSuffix = (file, suffix) => file.replace(/(\.[^./\\]+)?$/, (ext) => suffix + (ext || ''));

// As animações da folha e do Godot (1.159.0): -a "parado andar" leva só essas, na ordem do arquivo. Um nome sem a
// direção vale por todas (andar: andar_down, andar_right…); um nome exato ganha. Com as duas pontas de uma transição na
// lista, as peças dela vão junto. Sem -a, ou com all, todas; sem animações, a pose (null).
function pickAnims(m, text) {
  const all = m.anims.length ? m.anims.map((a) => a.name) : [null], toks = String(text || '').split(/[\s,]+/).filter(Boolean);
  if (!toks.length || toks.includes('all')) return all;
  const got = new Set();
  for (const t of toks) {
    if (t.includes('*')) usage(`-a "${text}": repetir (${t}) vale para gif, webp e vídeo; na folha e no Godot, cada animação entra uma vez`);
    if (m.animMap.has(t)) { got.add(t); continue; }
    const side = m.anims.filter((a) => a.name.startsWith(t + '_') && W.views.dirOf(a.name) === a.name.slice(t.length + 1));
    if (!side.length) pickAnim(m, t, true);
    for (const a of side) got.add(a.name);
  }
  return m.anims.filter((a) => got.has(a.name) || (a.blendOf && a.blendOf.from !== a.blendOf.to && got.has(a.blendOf.from.name) && got.has(a.blendOf.to.name))).map((a) => a.name);
}
// o pedaço do nome do arquivo: todas, andar_down, parado_andar; com mais de três nomes, escolhidas
function animsTag(m, text, names) {
  const toks = [...new Set(String(text || '').split(/[\s,]+/).filter(Boolean))];
  if (!toks.length || toks.includes('all')) return m.anims.length > 1 ? 'todas' : names[0] || 'pose';
  return toks.length > 3 ? 'escolhidas' : toks.join('_');
}
function pickAnim(m, name, required) {
  if (!name) {
    if (!required) return null;
    if (!m.anims.length) usage('o desenho não tem animações (anim/key); para o GIF da pintura use -f build');
    return m.anims[0].name;
  }
  if (!m.animMap.has(name)) usage(`animação "${name}" não existe${m.anims.length ? ` (tem: ${m.anims.map((a) => a.name).join(', ')})` : ''}`);
  return name;
}

// O vídeo de um desenho: os quadros (a animação, a sequência ou a pintura) vão crus para o ffmpeg, num ritmo fixo,
// repetindo até --min-length (padrão 3 s). outName(tag) dá o nome do arquivo.
async function drawingVideo(model, o, format, source, opts, outName) {
  const bin = V.findFfmpeg(o.ffmpeg);
  if (!bin) throw new Fail('não achei o ffmpeg. Instale (https://ffmpeg.org; no Windows: winget install ffmpeg), passe --ffmpeg <caminho> ou exporte um gif ou webp', 2);
  if (o.small && format === 'mov') usage('--small vale para mp4, mkv e webm; o .mov é ProRes, feito para editar');
  const alpha = o.transparent && (format === 'mov' || format === 'webm');
  if (o.transparent && !alpha && !o.quiet) console.error(paint('33', 'aviso') + `: ${format} não guarda transparência; use .mov (ProRes 4444), .webm ou .webp`);
  let minLength = 3;
  if (o.minLength !== null) {
    minLength = V.parseTime(o.minLength, model.anims.length ? model.anims[0].fps : 12);
    if (!Number.isFinite(minLength) || minLength < 0) usage(`--min-length: tempo inválido "${o.minLength}" (ex.: 3s, 5, 1500ms; 0 = uma volta só)`);
  }
  const v = X.videoFrames(model, source, Object.assign({}, opts, { transparent: alpha, minLength }));
  const out = outName(v.tag);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const t0 = Date.now();
  const proc = spawn(bin, V.ffmpegArgs(format, v.width, v.height, v.fps, { transparent: alpha, crf: o.crf, small: o.small, audio: null }, out), { stdio: ['pipe', 'ignore', 'pipe'] });
  let errText = '';
  proc.stderr.on('data', (d) => { errText += d; });
  proc.stdin.on('error', () => {});
  const closed = new Promise((res) => proc.on('close', res));
  for (let k = 0; k < v.count; k++) {
    const d = v.frame(k).getContext('2d').getImageData(0, 0, v.width, v.height).data;
    if (proc.exitCode !== null) break;
    if (!proc.stdin.write(Buffer.from(d.buffer, d.byteOffset, d.byteLength))) {
      await new Promise((res) => {
        const go = () => { proc.stdin.off('drain', go); proc.off('close', go); res(); };
        proc.stdin.once('drain', go);
        proc.once('close', go);
      });
    }
  }
  proc.stdin.end();
  const code = await closed;
  if (code !== 0) throw new Fail(`o ffmpeg falhou (${code}): ${errText.trim() || 'sem mensagem'}`, 3);
  if (!o.quiet) console.log(`${paint('32', 'salvo')} ${out}  ${paint('2', `${v.width}×${v.height}, ${v.count} quadros a ${v.fps} fps, ${v.seconds.toFixed(1)} s${v.cycles > 1 ? ` (${v.cycles} voltas)` : ''} · ${kb(fs.statSync(out).size)} · ${((Date.now() - t0) / 1000).toFixed(1)}s`)}`);
}

// --vary: a folha de opções. O desenho uma vez por valor (com dois --vary, uma tabela: o primeiro nas colunas, o
// segundo nas linhas), cada um com o valor embaixo. O sorteio muda com um let seed que o arquivo usa nas contas.
async function varySheet(o, model, parse, source) {
  if (model.film) usage('--vary vale para desenhos');
  const format = (o.format || formatFromOut(o.out) || 'png').replace('jpeg', 'jpg');
  if (format !== 'png' && format !== 'jpg') usage('--vary sai em png ou jpg (uma folha com as opções)');
  if (o.frames || o.contact || o.trajectory || o.compare) usage('use --vary sozinho (sem --frames, --contact, --trajectory nem --compare)');
  if (o.grid !== null) usage('use --vary sem --grid (a régua vale na imagem de um quadro)');
  if (o.diff !== null) usage('use --vary sem --diff');
  const axes = o.vary.map((v) => (v.name === 'variant' ? { name: 'variant', values: v.values[0] === 'all' ? [null, ...model.variants] : v.values } : v));
  for (const ax of axes) {
    if (ax.name === 'variant') { for (const x of ax.values) if (x && missingVariant(model, x) !== null) usage(`variante "${missingVariant(model, x)}" não existe${model.variants.length ? ` (tem: ${model.variants.join(', ')})` : ''}`); }
    else if (!model.letNames.has(ax.name) && !o.quiet) console.error(paint('33', 'aviso') + `: --vary ${ax.name}: o arquivo não tem let ${ax.name}, então as opções saem iguais`);
  }
  const cols = axes[0].values, rows = axes[1] ? axes[1].values : [undefined];
  if (cols.length * rows.length > 64) usage(`--vary: ${cols.length * rows.length} opções; o máximo é 64`);
  const anim = pickAnim(model, o.anim, false);
  if (!anim && o.frame) usage('--frame precisa de --anim');
  const cells = [];
  for (const rv of rows) {
    for (const cv of cols) {
      const sets = new Map(o.sets || []), label = [];
      let variant = o.variant && o.variant !== 'all' ? o.variant : null;
      for (const [ax, v] of [[axes[0], cv], [axes[1], rv]]) {
        if (!ax) continue;
        if (ax.name === 'variant') { variant = v; label.push(v || 'normal'); } else { sets.set(ax.name, v); label.push(`${ax.name}=${v}`); }
      }
      const m = parse(variant, sets);
      cells.push({ img: X.imageCanvas(m, anim, o.frame, { scale: o.scale, transparent: o.transparent, trim: o.trim, margin: o.margin, format: 'png', expr: o.expr && o.expr !== 'all' ? o.expr : null }), label: label.join(' · ') });
    }
  }
  const PAD = 12, LABEL = 20, cw = Math.max(...cells.map((c) => c.img.width)), ch = Math.max(...cells.map((c) => c.img.height));
  const probe = createCanvas(1, 1).getContext('2d');
  probe.font = '12px sans-serif';
  const colW = Math.max(cw, ...cells.map((c) => Math.ceil(probe.measureText(c.label).width)));
  const W2 = PAD + cols.length * (colW + PAD), H2 = PAD + rows.length * (ch + LABEL + PAD);
  const out = createCanvas(W2, H2), x = out.getContext('2d');
  // o fundo da folha: escuro (o das peças transparentes, ou o --bg) ou claro
  const dark = o.transparent || (o.bg && o.bg !== 'none');
  x.fillStyle = o.bg && o.bg !== 'none' ? o.bg : dark ? '#3a3f4b' : '#e9eaee';
  x.fillRect(0, 0, W2, H2);
  x.font = '12px sans-serif';
  x.fillStyle = dark ? '#dfe3ea' : '#2b2a33';
  cells.forEach((c, i) => {
    const cx = PAD + (i % cols.length) * (colW + PAD), cy = PAD + Math.floor(i / cols.length) * (ch + LABEL + PAD);
    x.drawImage(c.img, cx + Math.round((colW - c.img.width) / 2), cy + ch - c.img.height);
    x.fillText(c.label, cx, cy + ch + 15);
  });
  save(o.out || `${source.base}_opcoes.${format}`, format === 'jpg' ? out.toBuffer('image/jpeg', o.quality) : out.toBuffer('image/png'), `${W2}×${H2}, ${cells.length} opções`, o.quiet);
}

// --sizes: a folha de tamanhos de um ícone ou logo. Uma linha por fundo (o claro e o escuro, ou só o --bg); em
// cada linha, o desenho com o lado maior do canvas em cada tamanho, sem o fundo do canvas, e os de 64 px ou menos
// também ampliados sem suavizar (o mais perto de 128 px, no mínimo 2 vezes), com o tamanho embaixo.
function sizesSheet(o, model, source) {
  if (model.film) usage('--sizes vale para desenhos');
  const format = (o.format || formatFromOut(o.out) || 'png').replace('jpeg', 'jpg');
  if (format !== 'png' && format !== 'jpg') usage('--sizes sai em png ou jpg (uma folha com os tamanhos)');
  if (o.frames || o.contact || o.trajectory || o.compare) usage('use --sizes sozinho (sem --frames, --contact, --trajectory nem --compare)');
  if (o.grid !== null) usage('use --sizes sem --grid (a régua vale na imagem de um quadro)');
  if (o.diff !== null) usage('use --sizes sem --diff');
  if (o.scale !== 1 && !o.quiet) console.error(paint('33', 'aviso') + ': --sizes já escolhe a escala de cada tamanho: o -s não muda nada');
  const anim = pickAnim(model, o.anim, false);
  if (!anim && o.frame) usage('--frame precisa de --anim');
  const side = Math.max(model.canvas.w, model.canvas.h), cells = [];
  for (const size of o.sizes) {
    const img = X.imageCanvas(model, anim, o.frame, { scale: size / side, transparent: true, trim: o.trim, margin: o.margin, format: 'png', expr: o.expr && o.expr !== 'all' ? o.expr : null });
    cells.push({ img, label: `${size} px` });
    if (size <= 64) {
      const k = Math.max(2, Math.round(128 / size)), big = createCanvas(img.width * k, img.height * k), bx = big.getContext('2d');
      bx.imageSmoothingEnabled = false;
      bx.drawImage(img, 0, 0, big.width, big.height);
      cells.push({ img: big, label: `${size} px ×${k}` });
    }
  }
  const bgs = o.bg && o.bg !== 'none' ? [o.bg] : ['#e9eaee', '#3a3f4b'];
  // o texto claro no fundo escuro (pela luz da cor)
  const darkBg = (c) => { const h = c.replace('#', ''), f = h.length <= 4 ? (i) => parseInt(h[i] + h[i], 16) : (i) => parseInt(h.slice(i * 2, i * 2 + 2), 16); return 0.299 * f(0) + 0.587 * f(1) + 0.114 * f(2) < 140; };
  const PAD = 16, LABEL = 20, ch = Math.max(...cells.map((c) => c.img.height));
  const probe = createCanvas(1, 1).getContext('2d');
  probe.font = '12px sans-serif';
  const ws = cells.map((c) => Math.max(c.img.width, Math.ceil(probe.measureText(c.label).width)));
  const W2 = PAD + ws.reduce((a, b) => a + b + PAD, 0), RH = ch + LABEL + PAD, H2 = PAD + bgs.length * RH;
  const out = createCanvas(W2, H2), x = out.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.font = '12px sans-serif';
  bgs.forEach((bg, r) => {
    const y0 = r * RH + (r ? PAD / 2 : 0);
    x.fillStyle = bg;
    x.fillRect(0, y0, W2, RH + (r ? PAD / 2 : PAD));
    x.fillStyle = darkBg(bg) ? '#dfe3ea' : '#2b2a33';
    let cx = PAD;
    cells.forEach((c, i) => {
      const cy = r * RH + PAD;
      x.drawImage(c.img, cx + Math.round((ws[i] - c.img.width) / 2), cy + ch - c.img.height);
      x.fillText(c.label, cx, cy + ch + 15);
      cx += ws[i] + PAD;
    });
  });
  save(o.out || `${source.base}_tamanhos.${format}`, format === 'jpg' ? out.toBuffer('image/jpeg', o.quality) : out.toBuffer('image/png'), `${W2}×${H2}, ${o.sizes.length} tamanhos em ${bgs.length} ${bgs.length > 1 ? 'fundos' : 'fundo'}`, o.quiet);
}

// --review: a folha de leitura. Em cada linha, o desenho, a silhueta (tudo o que aparece, em preto), os valores (em cinza)
// e o desenho pequeno (o lado maior com 64 e com 32 px, ou, com -s, na escala do jogo). Uma linha para a pose (ou o
// --frame), uma por animação do -a (o quadro do meio) e, com --variant all, uma por variante.
function reviewSheet(o, model, source, parse) {
  if (model.film) usage('--review vale para desenhos (num filme, veja um quadro com --time)');
  const format = (o.format || formatFromOut(o.out) || 'png').replace('jpeg', 'jpg');
  if (format !== 'png' && format !== 'jpg') usage('--review sai em png ou jpg (uma folha de leitura)');
  for (const [on, flag] of [[o.contact, '--contact'], [o.trajectory, '--trajectory'], [o.compare, '--compare'], [o.frames, '--frames'], [o.overlay, '--overlay'], [o.sizes, '--sizes'], [o.vary.length, '--vary'], [o.grid !== null, '--grid'], [o.diff !== null, '--diff'], [o.crop, '--crop'], [o.layers, '--layers'], [o.profile, '--profile']]) if (on) usage(`use --review sem ${flag}`);
  if (o.variant === 'all' && !model.variants.length) usage('o desenho não tem variantes (variant)');
  if (!o.anim && o.frame) usage('--frame precisa de --anim');
  const models = o.variant === 'all' ? [{ name: 'normal', model }, ...model.variants.map((v) => ({ name: v, model: parse(v) }))] : [{ name: '', model }];
  const names = o.anim ? pickAnims(model, o.anim) : [null];
  const views = [];
  for (const v of models) for (const n of names) {
    const a = n && v.model.animMap.get(n), f = a ? (o.frameSet ? Math.min(o.frame, a.frames - 1) : Math.floor(a.frames / 2)) : 0;
    views.push({ model: v.model, anim: n, frame: f, title: [n ? `${n}, quadro ${f}` : v.name ? '' : 'a pose parada', v.name].filter(Boolean).join(' · ') });
  }
  if (views.length > 40) usage(`--review: ${views.length} linhas é demais (no máximo 40): escolha as animações (-a "idle walk") ou uma variante`);
  // o mesmo recorte em todas as linhas, para comparar o tamanho; tudo o que passa do canvas fica de fora
  let R = null;
  for (const v of views) {
    const r = X.contentRect(v.model, [v.anim], o.margin === undefined || o.margin === null ? 8 : o.margin);
    R = R ? { x: Math.min(R.x, r.x), y: Math.min(R.y, r.y), x1: Math.max(R.x1, r.x + r.w), y1: Math.max(R.y1, r.y + r.h) } : { x: r.x, y: r.y, x1: r.x + r.w, y1: r.y + r.h };
  }
  const rect = { x: R.x, y: R.y, w: R.x1 - R.x, h: R.y1 - R.y }, side = Math.max(rect.w, rect.h), z = Math.min(6, 300 / side);
  const small = o.scaleSet ? [o.scale] : [64 / side, 32 / side], expr = o.expr && o.expr !== 'all' ? o.expr : null;
  const paintAt = (v, scale, transparent) => X.imageCanvas(v.model, v.anim, v.frame, { scale, rect, transparent, format: 'png', expr });
  const over = (img, f) => { const c = createCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); f(x, c); return c; };
  const rows = views.map((v) => {
    const full = paintAt(v, z, false);
    const black = over(paintAt(v, z, true), (x, c) => {
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#16161a'; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    });
    const grey = over(full, (x, c) => {
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
      x.putImageData(im, 0, 0);
    });
    return { v, cells: [full, black, grey, ...small.map((k) => paintAt(v, k, false))] };
  });
  const heads = ['o desenho', 'a silhueta', 'os valores', ...small.map((k) => `pequeno: ${Math.round(rect.w * k)}×${Math.round(rect.h * k)} px`)];
  const PAD = 16, HEAD = 22, probe = createCanvas(1, 1).getContext('2d');
  probe.font = '12px sans-serif';
  const ws = heads.map((h, i) => Math.max(rows[0].cells[i].width, Math.ceil(probe.measureText(h).width)));
  const hs = Math.max(...rows[0].cells.map((c) => c.height)), title = views.length > 1 || views[0].anim ? 18 : 0, RH = title + hs + PAD;
  const W2 = PAD + ws.reduce((a, b) => a + b + PAD, 0), H2 = PAD + HEAD + rows.length * RH;
  if (W2 > 16384 || H2 > 16384) usage(`a folha ficaria grande demais (${W2}×${H2}): diminua a escala do jogo (-s) ou escolha menos animações`);
  const out = createCanvas(W2, H2), x = out.getContext('2d');
  x.fillStyle = '#e9eaee';
  x.fillRect(0, 0, W2, H2);
  x.font = '12px sans-serif';
  x.fillStyle = '#2b2a33';
  let hx = PAD;
  heads.forEach((h, i) => { x.fillText(h, hx, PAD + 8); hx += ws[i] + PAD; });
  rows.forEach((r, j) => {
    const y = PAD + HEAD + j * RH;
    if (title) { x.fillStyle = '#5c5f6b'; x.fillText(r.v.title, PAD, y + 9); }
    let cx = PAD;
    r.cells.forEach((c, i) => { x.drawImage(c, cx, y + title); cx += ws[i] + PAD; });
  });
  save(o.out || `${source.base}_leitura.${format}`, format === 'jpg' ? out.toBuffer('image/jpeg', o.quality) : out.toBuffer('image/png'), `${W2}×${H2}, folha de leitura: o desenho, a silhueta, os valores e o tamanho pequeno${rows.length > 1 ? `, ${rows.length} linhas` : ''}`);
}

// Os quadros da folha e do Godot em várias threads (-j): o recorte e a pintura (com o normal map) de cada quadro saem
// adiantados, e a exportação os encontra prontos em X.READY (cli/sheet-worker.js). O resultado é o mesmo, byte a byte.
// items: [{ variant, model, normal }]. Devolve null quando não compensa (poucos quadros, ou quadros leves): as threads
// levam perto de meio segundo para abrir.
function sheetPool(o, source, items, names) {
  const list = names.flatMap((n) => { const a = n && items[0].model.animMap.get(n); return a ? Array.from({ length: a.frames }, (_, f) => [n, f]) : [[n, 0]]; });
  const n = o.jobs || Math.max(1, Math.min(8, (os.availableParallelism ? os.availableParallelism() : os.cpus().length) - 1)), m0 = items[0].model;
  if (n < 2 || list.length * items.length < 4 || o.key || m0.film || m0.tileset || o.guides || o.joints) return null;
  // um quadro do meio, pintado duas vezes (a primeira inclui o que o Weasel prepara uma vez só)
  const [an, f] = list[list.length >> 1];
  let ms = 0;
  for (let i = 0; i < 2; i++) { const t = performance.now(), cv = W.scene.renderImage(m0, W.scene.makePose(m0, an, f), { scale: o.scale, transparent: true, screen: false }); cv.getContext('2d').getImageData(0, 0, 1, 1); ms = performance.now() - t; }
  const each = ms * (items.some((it) => it.normal) ? 3 : 1.5);
  if (!o.jobs && each * list.length * items.length < 2500) return null;
  const { Worker } = require('worker_threads'), k = Math.min(n, list.length * items.length);
  const data = { src: source.src, name: path.basename(source.name), dir: source.dir, variants: items.map((it) => it.variant || null), sets: o.sets, artLast: !!o.art, bg: o.bg && o.bg !== 'none' ? o.bg : null };
  const ws = Array.from({ length: k }, () => new Worker(path.join(__dirname, 'sheet-worker.js'), { workerData: data }));
  let broken = false;
  // cada thread pega o próximo pedido quando termina o dela; got(resposta, i) recebe na ordem em que ficam prontos
  const share = (jobs, got) => Promise.all(ws.map((w) => new Promise((done) => {
    let cur = -1;
    const end = () => { w.off('message', on); w.off('error', fail); w.off('exit', fail); done(); };
    const fail = () => { broken = true; end(); };
    const next = () => { if (broken || !jobs.left.length) { end(); return; } cur = jobs.left.shift(); w.postMessage(jobs.all[cur]); };
    const on = (r) => { if (r.error) { broken = true; end(); return; } got(r, cur); next(); };
    w.on('message', on);
    w.on('error', fail);
    w.on('exit', fail);
    next();
  })));
  const queue = (all) => ({ all, left: all.map((_, i) => i) });
  return {
    count: k,
    broken: () => broken,
    // o recorte de todos os itens juntos (com a folga), ou null se alguma thread falhou: aí a exportação faz a conta
    async rects() {
      const jobs = [], each = items.map(() => [Infinity, Infinity, -Infinity, -Infinity]);
      // com muitas variantes, cada uma vai inteira para uma thread: ler o desenho em todas custaria mais que pintar
      const parts = items.length * 2 >= k ? 1 : k;
      items.forEach((it, v) => { for (let i = 0; i < parts; i++) { const part = list.filter((_, j) => j % parts === i); if (part.length) jobs.push({ kind: 'box', v, list: part }); } });
      await share(queue(jobs), (r, i) => { const e = each[jobs[i].v], b = r.box; e[0] = Math.min(e[0], b[0]); e[1] = Math.min(e[1], b[1]); e[2] = Math.max(e[2], b[2]); e[3] = Math.max(e[3], b[3]); });
      return broken ? null : each.map((b, v) => X.boxRect(items[v].model, b, o.margin));
    },
    // os quadros de um item, com o recorte rect0; ficam em X.READY até o drop
    async paint(v, rect0, transparent) {
      const it = items[v], small = W.art.small(it.model), scale = small ? W.art.smallScale(it.model, o.scale) : o.scale, rect = W.art.snapRect(it.model, rect0);
      const ready = new Map(), size = rect.w * rect.h * scale * scale * 4 * (it.normal ? 2 : 1) * list.length;
      if (broken || size > 1.5e9) return; // não cabe na memória: a exportação pinta um de cada vez
      const op = { scale, rect, transparent, normal: !!it.normal, strength: it.model.godot ? it.model.godot.normal : 1 };
      const jobs = list.map((frame) => ({ kind: 'paint', v, frame, o: op }));
      const image = (buf, w, h) => { const im = createCanvas(1, 1).getContext('2d').createImageData(w, h); im.data.set(new Uint8ClampedArray(buf)); return im; };
      await share(queue(jobs), (r, i) => { const [name, f] = list[i]; ready.set(X.readyKey(name, f, scale, rect, transparent), { image: image(r.buf, r.w, r.h), normal: r.normal ? image(r.normal, r.w, r.h) : null }); });
      if (!broken) X.READY.set(it.model, ready);
    },
    drop(v) { X.READY.delete(items[v].model); },
    close() { for (const w of ws) w.terminate(); },
  };
}
// o mesmo para um desenho só: devolve o recorte (o.rect da exportação), ou null
async function warmSheet(o, source, model, variant, names, op) {
  const pool = sheetPool(o, source, [{ variant, model, normal: op.normal }], names);
  if (!pool) return null;
  try {
    const t = performance.now(), rects = op.trim ? await pool.rects() : [{ x: 0, y: 0, w: model.canvas.w, h: model.canvas.h }];
    if (!rects) return null;
    await pool.paint(0, rects[0], op.transparent);
    if (o.times && X.READY.has(model)) o.times.set(`recortar e pintar os quadros (${pool.count} threads)`, performance.now() - t);
    return rects[0];
  } finally { pool.close(); }
}
// --profile com a folha ou o Godot: o tempo de cada parte da exportação, na ordem em que acontecem
function phaseReport(o, total) {
  const secs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s`.replace('.', ',') : `${Math.round(ms)} ms`), rows = [...o.times];
  const sum = rows.reduce((a, r) => a + r[1], 0);
  rows.push(['o resto (os textos e as conferências)', Math.max(0, total - sum)]);
  console.log(`exportação: ${secs(total)}`);
  for (const [name, ms] of rows) console.log(`  ${secs(ms).padStart(7)} ${String(Math.round((ms / total) * 100)).padStart(3)}%  ${name}`);
}

// Exporta um modelo (uma variante). sfx vai no fim do nome dos arquivos.
// Os sólidos (layer … solid) pesam: com muitos quadros, eles são pintados antes, em várias threads (-j), e a exportação
// os encontra prontos. O resultado é o mesmo, byte a byte. Num estilo de arte, a pintura é outra (sem adiantar).
async function warmSolids(model, o, source, variant, format) {
  W.solid.SEED.clear();
  if (['tscn', 'godot', 'sheet'].includes(format)) return; // os quadros inteiros saem em threads (sheetPool)
  if (model.film || model.art || o.frame || !model.layers.some((L) => L.solid && L.items.length)) return;
  // só as animações que vão sair: numa sequência (-a "idle walk*3"), as dela; no gif e no vídeo sem -a, a primeira. Um
  // nome errado é avisado depois, na exportação
  let anims = model.anims;
  if (['sheet', 'godot', 'tscn'].includes(format)) { const n = new Set(pickAnims(model, o.anim)); anims = anims.filter((a) => n.has(a.name)); }
  else if (o.anim && o.anim !== 'all') { const n = new Set(o.anim.split(/[\s,]+/).map((t) => t.replace(/\*.*/, ''))); anims = anims.filter((a) => n.has(a.name)); }
  else if (!o.contact) anims = anims.slice(0, 1);
  const list = [];
  for (const a of anims) for (let f = 0; f < a.frames; f++) list.push([a.name, f]);
  const n = o.jobs || Math.max(1, Math.min(8, (os.availableParallelism ? os.availableParallelism() : os.cpus().length) - 1)), size = model.canvas.w * model.canvas.h * o.scale * o.scale;
  // poucos quadros pequenos: abrir as threads demora mais que pintar. Muitos e enormes não cabem na memória
  if (n < 2 || list.length < 4 || list.length * size < 6e5 || list.length * size > 1.5e8) return;
  const { Worker } = require('worker_threads'), k = Math.min(n, list.length);
  await Promise.all(Array.from({ length: k }, (_, i) => new Promise((done) => {
    const w = new Worker(path.join(__dirname, 'solid-worker.js'), { workerData: { src: source.src, name: path.basename(source.name), dir: source.dir, variant: variant || null, sets: o.sets, scale: o.scale, list: list.filter((_, j) => j % k === i) } });
    w.on('message', (m) => {
      if (m.end) { w.terminate(); return; }
      const cv = createCanvas(m.w, m.h), c = cv.getContext('2d'), im = c.createImageData(m.w, m.h);
      im.data.set(new Uint8ClampedArray(m.buf));
      c.putImageData(im, 0, 0);
      W.solid.SEED.set(m.key, cv);
    });
    w.on('error', () => done()); // sem a thread, a exportação pinta ela mesma
    w.on('exit', () => done());
  })));
}

async function exportModel(model, o, format, base, sfx, source0, variant0) {
  // --split: uma exportação por camada, todas com o mesmo recorte (o --trim é o do desenho inteiro). A camada escrita no
  // --layers sai também com hidden: um mapa de altura fica escondido no desenho e sai aqui
  if (o.split) {
    const list = o.layers ? [...new Set(o.layers)] : model.layers.filter((l) => !l.guide && !l.hidden && l.items.length).map((l) => l.name);
    if (!list.length) usage('--split: o desenho não tem nenhuma camada com formas à mostra');
    const was = new Map(list.map((n) => [n, model.layerMap.get(n).hidden]));
    // o recorte é calculado com todas elas à mostra
    for (const n of list) if (o.layers) model.layerMap.get(n).hidden = false;
    try {
      for (const n of list) await exportModel(model, Object.assign({}, o, { split: false, layers: [n] }), format, base, sfx + '_' + n, source0, variant0);
    } finally { for (const [n, h] of was) model.layerMap.get(n).hidden = h; }
    return;
  }
  const opts = { scale: o.scale, transparent: o.transparent && format !== 'jpg', trim: o.trim, margin: o.margin, quality: o.quality / 100, layout: o.layout, cols: o.cols, padding: o.padding, speed: o.speed, dither: o.dither, guides: o.guides, joints: o.joints, refs: o.refImages || null, format };
  const named = (file) => (sfx ? withSuffix(file, sfx) : file);
  // --contact: a folha de conferência, os quadros numerados, uma linha por animação, com as marcas (eventos, pés no
  // chão e escorregão)
  if (o.contact) {
    if (format !== 'png' && format !== 'jpg') usage('--contact sai em png ou jpg');
    if (o.contact !== true) usage('--contact=N (o intervalo) vale para filmes; num desenho, a folha tem todos os quadros');
    if (o.trajectory) usage('use --contact ou --trajectory, não os dois');
    if (o.frames) usage('use --contact ou --frames, não os dois');
    if (!model.anims.length) usage(`o desenho não tem animações (anim/key): a folha de conferência mostra os quadros delas${model.variants.length ? '. Para ver as variantes lado a lado, use --vary variant=all' : ''}`);
    const all = !o.anim || o.anim === 'all';
    const names = all ? model.anims.map((a) => a.name) : [...new Set(o.anim.split(/[\s,]+/).filter(Boolean))];
    for (const n of names) pickAnim(model, n, true);
    let cv;
    try {
      cv = X.contactCanvas(model, names, { scale: o.scaleSet ? o.scale : null, margin: o.margin, cols: o.cols, guides: o.guides, joints: o.joints, variants: o.variantModels || null });
    } catch (e) {
      if (!e.big) throw e;
      usage(`${e.message}: diminua a escala (-s), as colunas (--cols) ou escolha as animações (-a "idle walk")`);
    }
    const n = names.reduce((k, x) => k + model.animMap.get(x).frames, 0);
    const tag = all && names.length > 1 ? 'todas' : names.join('_');
    const vn = o.variantModels ? `, em ${o.variantModels.length} variantes (${o.variantModels.map((v) => v.name).join(', ')})` : '';
    save(named(o.out || `${base}_${tag}_conferencia.${format}`), format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality) : cv.toBuffer('image/png'), `${cv.width}×${cv.height}, folha de conferência: ${n} quadros${names.length > 1 ? ` de ${names.length} animações` : ` de ${names[0]}`}${vn}`, o.quiet);
    // os escorregões também no terminal, com os quadros
    if (!o.quiet) {
      for (const name of names) {
        for (const [foot, set] of W.scene.slipFrames(model, model.animMap.get(name))) {
          if (set.size) console.log(paint('33', `aviso: ${name}: ${foot} escorrega no${set.size > 1 ? 's quadros' : ' quadro'} ${[...set].sort((a, b) => a - b).join(', ')}`));
        }
      }
    }
    return;
  }

  // --compare: as vistas paradas lado a lado, com as linhas das juntas da principal (três vistas)
  if (o.compare) {
    if (format !== 'png' && format !== 'jpg') usage('--compare sai em png ou jpg');
    if (o.contact || o.trajectory) usage('use --compare sozinho (sem --contact nem --trajectory)');
    const VW = model.views;
    if (!VW || !VW.p3) usage('--compare compara as vistas: o desenho não tem camadas com view=');
    // com -a: as vistas de um quadro (o --frame) dessa animação; -a aim ou -a aim_down dão as vistas de aim
    let fr = null;
    if (o.anim) {
      if (o.variantModels) usage('--compare -a mostra um quadro: use uma variante por vez (--variant nome)');
      const sfx = new RegExp(`_(${Object.keys(W.views.ANG || {}).concat(['down', 'up', 'right', 'left', 'downright', 'downleft', 'upright', 'upleft']).join('|')})$`);
      const baseName = VW.drawn.some((v) => model.animMap.has(`${o.anim}_${v}`)) ? o.anim : o.anim.replace(sfx, '');
      if (!VW.drawn.some((v) => model.animMap.has(`${baseName}_${v}`))) usage(`--compare -a ${o.anim}: não é uma animação das vistas (uma anim que as três vistas geram: ${[...new Set(model.anims.filter((an) => an.view && an.name.endsWith('_' + VW.main)).map((an) => an.name.slice(0, -VW.main.length - 1)))].slice(0, 6).join(', ') || 'nenhuma'})`);
      const n = model.animMap.get(`${baseName}_${VW.main}`) ? model.animMap.get(`${baseName}_${VW.main}`).frames : 1;
      if (o.frame >= n) usage(`--frame ${o.frame} não existe em "${baseName}" (quadros 0 a ${n - 1})`);
      fr = { anim: baseName, f: o.frame };
    }
    const want = o.compare === true ? VW.drawn : o.compare;
    for (const v of want) if (!VW.drawn.includes(v)) usage(`a vista "${v}" não está desenhada (tem: ${VW.drawn.join(', ')})`);
    const views = [VW.main, ...new Set(want.filter((v) => v !== VW.main))].filter((v) => !fr || model.animMap.has(`${fr.anim}_${v}`));
    if (views.length < 2) usage(`--compare precisa de uma vista além da principal (${VW.main}); tem: ${VW.drawn.join(', ')}`);
    const one = (m) => X.compareCanvas(m, views, { scale: o.scaleSet ? o.scale : null, frame: fr, joints: o.joints });
    if (o.jointNames) for (const v of views) jointReport(model, fr ? `${fr.anim}_${v}` : null, fr ? [fr.f] : [0], o.jointNames, fr ? null : VW.restPose(v), fr ? null : `${v} parada`);
    const cv = o.variantModels ? X.stackCanvas(o.variantModels.map((v) => ({ title: `variante: ${v.name}`, canvas: one(v.model) }))) : one(model);
    save(named(o.out || `${base}_comparar.${format}`), format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality) : cv.toBuffer('image/png'), `${cv.width}×${cv.height}, comparar vistas${fr ? ` de ${fr.anim}, quadro ${fr.f}` : ''}: ${views.join(', ')}${o.variantModels ? `, em ${o.variantModels.length} variantes` : ''}`, o.quiet);
    return;
  }

  const animated = format === 'gif' || format === 'webp' || format === 'build' || V.VIDEO.includes(format);
  const many = ['sheet', 'godot', 'tscn'].includes(format);
  if (!animated && !many && X.isSeq(o.anim)) usage('várias animações (-a "idle walk") valem para gif, webp, vídeo, a folha (-f sheet) e o Godot');
  if (!animated && o.sticker) usage('--sticker vale para webp');
  if (!animated && o.minLength !== null) usage('--min-length vale para o vídeo (mp4, mov, webm, mkv)');

  // --trajectory: a trajetória dos pés (ou dos pontos) em todos os quadros, por cima do personagem clarinho
  if (o.trajectory) {
    if (format !== 'png' && format !== 'jpg') usage('--trajectory sai em png ou jpg');
    const anim = pickAnim(model, o.anim, true), a = model.animMap.get(anim);
    const names = o.trajectory === true ? null : o.trajectory;
    const have = model.points.size ? ` (tem: ${[...model.points.keys()].join(', ')})` : '';
    if (names) { for (const n of names) if (!model.points.has(n)) usage(`ponto "${n}" não existe${have}`); }
    else if (!model.points.size) usage('--trajectory segue os pontos (point): o desenho não tem nenhum');
    if (o.frame >= a.frames) usage(`--frame ${o.frame} não existe em "${anim}" (quadros 0 a ${a.frames - 1})`);
    const cv = X.trajectoryCanvas(model, anim, o.frame, opts, names);
    save(named(o.out || `${base}_${anim}_trajetoria.${format}`), format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality) : cv.toBuffer('image/png'), `${cv.width}×${cv.height}, trajetória de ${names ? names.join(', ') : a.feet ? a.feet.join(', ') : 'todos os pontos'}`, o.quiet);
    const g = W.scene.gait(model, a);
    if (g && !o.quiet) {
      const t = W.scene.gaitText(g, o.scale);
      console.log(`${anim}: ${t.head}`);
      for (const l of t.feet) console.log(`  ${l}`);
      for (const s of t.slips) console.log(paint('33', `  aviso: ${s}`));
    }
    return;
  }

  if (format === 'png' || format === 'jpg' || format === 'svg' || format === 'txt') {
    if (format === 'txt' && !(model.art && model.art.style === 'ascii')) usage('o .txt sai do estilo ascii (ponha "art ascii" no arquivo)');
    // o SVG é feito de formas: o estilo (art) é pintado na imagem pronta, então não vai junto
    if (format === 'svg' && model.art && !o.quiet) console.error(paint('33', 'aviso') + `: o SVG sai sem o estilo (art ${model.art.style}), só com as formas; para o estilo, use png`);
    if (format === 'svg' && !o.quiet) { const px = W.scene.pixNote(model); if (px) console.error(paint('33', 'aviso') + `: ${px}`); }
    if (format === 'svg' && W.scene.screenNote(model) && !o.quiet) console.error(paint('33', 'aviso') + `: ${W.scene.screenNote(model)}`);
    const anim = pickAnim(model, o.anim, o.frames);
    const a = anim ? model.animMap.get(anim) : null;
    // --grid: a régua por cima da imagem, no retângulo da imagem (o do --trim, ou o canvas inteiro); o passo padrão é
    // 10, ou o bloco da pixel art
    const gridStep = o.grid === null ? null : o.grid !== true ? o.grid : model.art && model.art.style === 'pixel' ? model.art.size : 10;
    let gridSaid = false;
    // --crop: só um pedaço; --layers: só as formas dessas camadas
    opts.part = o.crop || undefined;
    if (o.layers) { const on = new Set(o.layers.map((n) => model.layerMap.get(n))); opts.filter = (el) => on.has(el.layer); }
    if (o.profile) {
      if (a && o.frame >= a.frames) usage(`--frame ${o.frame} não existe em "${anim}" (quadros 0 a ${a.frames - 1})`);
      profileReport(model, anim, o, opts);
      if (!o.out) return;
    }
    // --maps: os mapas da mesma imagem, com o nome do mapa no fim
    const maps = async (file, f) => {
      if (!o.maps) return;
      const m = X.mapCanvases(model, anim, f, Object.assign({}, opts, { maps: o.maps }));
      for (const k of o.maps.want) save(withSuffix(file, '_' + k), await m[k].encode('png'), `${m[k].width}×${m[k].height}, mapa ${k}`, o.quiet);
    };
    const one = (f) => {
      if (format === 'svg') { const s = X.svgText(model, anim, f, opts); return { buf: Buffer.from(s), what: 'SVG' }; }
      if (format === 'txt') { const t = X.imageCanvas(model, anim, f, opts).artText; const ls = t.split('\n').length - 1; return { buf: Buffer.from(t), what: `${ls} linhas de letras` }; }
      if (gridStep && !opts.rect) opts.rect = o.trim ? X.contentRect(model, [anim || null], o.margin) : { x: 0, y: 0, w: model.canvas.w, h: model.canvas.h };
      let cv = X.imageCanvas(model, anim, f, opts);
      if (gridStep) {
        const q = cv.piece, s = o.scale, R = opts.rect;
        const g = X.gridCanvas(cv, q ? { x: R.x + q.x / s, y: R.y + q.y / s, w: cv.width / s, h: cv.height / s } : R, gridStep);
        cv = g.canvas;
        if (g.step !== gridStep && !gridSaid && !o.quiet) console.error(paint('33', 'aviso') + `: --grid: com uma linha a cada ${gridStep}, as linhas ficariam a menos de 4 pixels uma da outra (escala ${o.scale}); a régua tem uma a cada ${g.step}`);
        gridSaid = true;
      }
      // a compressão roda numa thread do libuv (encode, os mesmos bytes do toBuffer): buf é uma promessa
      const buf = format === 'jpg' ? cv.encode('jpeg', o.quality) : cv.encode('png');
      buf.catch(() => {}); // um erro aparece no await, na vez dele
      return { buf, what: `${cv.width}×${cv.height}` };
    };
    if (o.frames) {
      if (o.jointNames) jointReport(model, anim, [...Array(a.frames).keys()], o.jointNames);
      opts.rect = o.trim ? X.contentRect(model, [anim], o.margin) : undefined;
      const pattern = named(o.out || `${base}_${anim}.${format}`);
      // os próximos quadros são desenhados enquanto os anteriores comprimem (até V.ENCODES por vez), salvos na ordem
      const busy = [];
      const next = async () => { const [file, r, f] = busy.shift(); save(file, await r.buf, r.what, o.quiet); await maps(file, f); };
      for (let f = 0; f < a.frames; f++) {
        busy.push([withSuffix(pattern, '_' + String(f).padStart(3, '0')), one(f), f]);
        if (busy.length >= V.ENCODES) await next();
      }
      while (busy.length) await next();
      return;
    }
    if (a && o.frame >= a.frames) usage(`--frame ${o.frame} não existe em "${anim}" (quadros 0 a ${a.frames - 1})`);
    if (!a && o.frame) usage('--frame precisa de --anim');
    if (o.jointNames) jointReport(model, anim, [o.frame], o.jointNames);
    // --expr all: o desenho e uma imagem por expressão (sufixo _expressao, depois do da variante)
    const exprs = o.expr === 'all' ? [null, ...model.exprs.keys()] : [o.expr || null];
    for (const ex of exprs) {
      opts.expr = ex;
      const r = one(o.frame);
      const file = named(o.out || (anim ? `${base}_${anim}_${o.frame}.${format}` : `${base}.${format}`));
      const to = ex && (o.expr === 'all' || !o.out) ? withSuffix(file, '_' + ex) : file;
      save(to, await r.buf, r.what, o.quiet);
      await maps(to, o.frame);
    }
    return;
  }
  if (o.expr) usage('--expr vale para png, jpg e svg (uma imagem parada)');

  // as animações: GIF, WebP e vídeo, de uma animação, de uma sequência (-a "idle walk*3") ou da pintura (-f build)
  if (format === 'gif' || format === 'webp' || format === 'build' || V.VIDEO.includes(format)) {
    let fmt = format, source;
    if (format === 'build') {
      const ext = formatFromOut(o.out);
      fmt = ext === 'webp' || V.VIDEO.includes(ext) ? ext : 'gif';
      source = X.BUILD;
    } else if (X.isSeq(o.anim)) {
      try { X.parseSeq(model, o.anim); } catch (e) { usage(e.message); }
      source = X.SEQ;
      opts.seq = o.anim;
    } else source = pickAnim(model, o.anim, true);
    if (o.sticker && fmt !== 'webp') usage('--sticker vale para webp');
    if (o.minLength !== null && !V.VIDEO.includes(fmt)) usage('--min-length vale para o vídeo (mp4, mov, webm, mkv)');
    if (fmt === 'gif') {
      const r = await X.gifBytes(model, source, opts);
      save(named(o.out || `${base}_${r.tag}.gif`), Buffer.from(r.bytes), `${r.width}×${r.height}, ${r.frames} quadros`, o.quiet);
    } else if (fmt === 'webp') {
      const r = await X.webpBytes(model, source, Object.assign(opts, { sticker: o.sticker }));
      save(named(o.out || `${base}_${r.tag}${o.sticker ? '_figurinha' : ''}.webp`), Buffer.from(r.bytes), `${r.width}×${r.height}, ${r.frames} quadros${o.sticker ? `, figurinha (qualidade ${Math.round(r.quality * 100)})` : ''}`, o.quiet);
      if (r.big && !o.quiet) console.error(paint('33', 'aviso') + ': a figurinha passou de 500 KB mesmo na qualidade mais baixa; o WhatsApp pode recusar (use uma animação mais curta)');
    } else await drawingVideo(model, o, fmt, source, opts, (tag) => named(o.out || `${base}_${tag}.${fmt}`));
    return;
  }

  // a folha e o Godot são para o jogo: sem os efeitos de tela (oldfilm, vhs, crt, glitch)
  if (W.scene.screenNote(model) && !o.quiet) console.error(paint('33', 'aviso') + `: ${W.scene.screenNote(model)}`);

  // Godot: cena pronta (.tscn) ou TileSet
  if (format === 'tscn' || (format === 'godot' && model.tileset)) {
    const out = named(o.out || `${base}.${format === 'tscn' && !model.tileset ? 'tscn' : 'tres'}`);
    const dir = path.dirname(out), b = path.basename(out).replace(/\.[^.]+$/, '');
    const normal = o.normal === null ? format === 'tscn' : o.normal;
    // esqueleto de verdade: --rig, ou godot rig=bones no arquivo (--no-rig volta para os quadros)
    const rig = format === 'tscn' && !model.tileset && (o.rig === true || (o.rig !== false && model.godot && model.godot.rig === 'bones'));
    if (rig) {
      let pr;
      try {
        pr = W.rig.packageFiles(model, { base: b, scale: o.scale, mirror: o.mirror, normal: o.normal !== false, names: pickAnims(model, o.anim) });
      } catch (e) { usage(e.message); }
      const say = (f) => {
        if (f.canvas) return /_normal\.png$/.test(f.name) ? `${f.canvas.width}×${f.canvas.height}, normal map` : `${f.canvas.width}×${f.canvas.height}, ${pr.images} imagens de peças`;
        if (f.name.endsWith('.tscn')) return `cena do Godot 4 com esqueleto (${pr.bones} osso${pr.bones === 1 ? '' : 's'}, ${pr.rigid} peça${pr.rigid === 1 ? '' : 's'} presas aos ossos${pr.skinned ? `, ${pr.skinned} que dobra${pr.skinned === 1 ? '' : 'm'}` : ''}${pr.framed ? `, ${pr.framed} quadro a quadro` : ''}${pr.boxes ? `, ${pr.boxes} caixa${pr.boxes === 1 ? '' : 's'}` : ''}${pr.points ? `, ${pr.points} ponto${pr.points === 1 ? '' : 's'}` : ''}${pr.mirrored.length ? `, espelhadas: ${pr.mirrored.join(', ')}` : ''})`;
        return 'ajudante do AnimationPlayer';
      };
      const bufs = await encodeAll(pr.files);
      pr.files.forEach((f, i) => save(path.join(dir, f.name), bufs[i], say(f), o.quiet));
      vramReport(pr.files.filter((f) => f.canvas).map((f) => f.canvas), o);
      if (!o.quiet) for (const n of pr.notes) console.log(paint('33', `aviso: ${n}`));
      return;
    }
    let pkg;
    const names = pickAnims(model, o.anim), rect = await warmSheet(o, source0, model, variant0, names, { normal: normal && !(o.maps && o.maps.want.includes('normal')), trim: true, transparent: true });
    try {
      pkg = W.godot.packageFiles(model, { base: b, scale: o.scale, times: o.times, rect, normal, maps: o.maps, mirror: o.mirror, padding: o.padding, layout: o.layout, cols: o.cols, margin: o.margin, names });
    } catch (e) { usage(e.message); }
    X.READY.delete(model);
    const what = (f) => {
      if (f.canvas) return `${f.canvas.width}×${f.canvas.height}${/_normal\.png$/.test(f.name) ? ', normal map' : o.maps && /_(height|depth)\.png$/.test(f.name) ? ', mapa' : pkg.sheet ? `, ${pkg.sheet.frames} quadros de ${pkg.sheet.fw}×${pkg.sheet.fh}` : ''}`;
      if (f.name.endsWith('.tscn')) return `cena do Godot 4 (${pkg.boxes} caixa${pkg.boxes === 1 ? '' : 's'}${pkg.points ? `, ${pkg.points} ponto${pkg.points === 1 ? '' : 's'}` : ''}${pkg.mirrored.length ? `, espelhadas: ${pkg.mirrored.join(', ')}` : ''})`;
      if (f.name.endsWith('.gd')) return 'ajudante do AnimationPlayer';
      return pkg.kind === 'tileset' ? `TileSet do Godot 4 (${pkg.tiles} blocos)` : 'SpriteFrames do Godot 4';
    };
    const bufs = await encodeAll(pkg.files, o.times);
    pkg.files.forEach((f, i) => save(path.join(dir, f.name), bufs[i], what(f), o.quiet));
    vramReport(pkg.files.filter((f) => f.canvas).map((f) => f.canvas), o);
    return;
  }

  // sprite sheet (PNG + JSON) ou Godot (PNG + .tres)
  const names = pickAnims(model, o.anim), tag = animsTag(model, o.anim, names);
  const out = named(o.out || `${base}_${tag}.png`);
  const zip = path.extname(out).toLowerCase() === '.zip';
  const pngFile = out.replace(/\.(zip|json|png|tres)$/i, '') + '.png';
  opts.imageName = path.basename(pngFile);
  opts.times = o.times;
  opts.rect = await warmSheet(o, source0, model, variant0, names, { normal: !!o.normal && !(o.maps && o.maps.want.includes('normal')), trim: o.trim, transparent: opts.transparent });
  const r = X.sheetCanvas(model, names, opts);
  // normal map junto (--normal): mesma arrumação da folha; no Godot, o .tres usa os dois. Ele lê a folha, então as
  // duas imagens comprimem depois, juntas
  const M = o.maps ? X.timed(o.times, 'os mapas dos sólidos', () => W.normal.mapSheets(model, r, Object.assign({ strength: model.godot ? model.godot.normal : 1 }, o.maps))) : {};
  const side = Object.keys(M).filter((k) => k !== 'normal');
  let nm = M.normal || o.normal ? M.normal || X.timed(o.times, 'o normal map', () => W.normal.sheet(model, r, { strength: model.godot ? model.godot.normal : 1 })) : null;
  X.READY.delete(model);
  // godot pack=tight: o .tres com a folha apertada (o JSON da folha continua em grade)
  const T = format === 'godot' && model.godot && model.godot.pack === 'tight' ? X.timed(o.times, 'apertar a folha (pack=tight)', () => W.godot.tightPack(r, [r.canvas, ...(nm ? [nm] : []), ...side.map((k) => M[k])])) : null;
  const sheetImg = T ? T.canvases[0] : r.canvas;
  if (T && nm) nm = T.canvases[1];
  const more = [];
  for (const [i, k] of side.entries()) more.push({ name: opts.imageName.replace(/\.png$/i, `_${k}.png`), data: await (T ? T.canvases[(nm ? 2 : 1) + i] : M[k]).encode('png'), what: `mapa ${k}` });
  const what = `${sheetImg.width}×${sheetImg.height}, ${r.frames} quadros de ${r.fw}×${r.fh}${T ? `, recortados em ${T.pieces.length} pedaço${T.pieces.length === 1 ? '' : 's'} (pack=tight)` : ''}`;
  const t0 = performance.now(), [png, nmBuf] = await Promise.all([sheetImg.encode('png'), nm && nm.encode('png')]);
  if (o.times) o.times.set('comprimir os PNG', performance.now() - t0);
  const normal = nm ? { name: opts.imageName.replace(/\.png$/i, '_normal.png'), data: nmBuf } : null;
  const extra = format === 'godot'
    ? { name: opts.imageName.replace(/\.png$/i, '.tres'), data: Buffer.from(W.godot.spriteFramesText(model, r, opts.imageName, normal ? normal.name : undefined, T)), what: 'SpriteFrames do Godot 4' }
    : { name: opts.imageName.replace(/\.png$/i, '.json'), data: Buffer.from(r.json), what: 'JSON (TexturePacker/Phaser)' };
  if (zip) {
    const parts = [{ name: opts.imageName, data: new Uint8Array(png) }, { name: extra.name, data: new Uint8Array(extra.data) }];
    if (normal) parts.push({ name: normal.name, data: new Uint8Array(normal.data) });
    for (const m of more) parts.push({ name: m.name, data: new Uint8Array(m.data) });
    const blob = W.zip(parts);
    save(out, Buffer.from(await blob.arrayBuffer()), what, o.quiet);
  } else {
    save(pngFile, png, what, o.quiet);
    if (normal) save(path.join(path.dirname(pngFile), normal.name), normal.data, 'normal map', o.quiet);
    for (const m of more) save(path.join(path.dirname(pngFile), m.name), m.data, m.what, o.quiet);
    save(path.join(path.dirname(pngFile), extra.name), extra.data, extra.what, o.quiet);
  }
  vramReport([sheetImg, ...(nm ? [nm] : []), ...side.map((k, i) => (T ? T.canvases[(nm ? 2 : 1) + i] : M[k]))], o);
}

// A memória de vídeo das texturas que o jogo carrega (docs/planos/chefe-grande.md, item 2): cada imagem vira uma
// textura do tamanho dela, com 4 bytes por ponto sem compressão (a VRAM Compressed do Godot fica em uns 25%). Os
// adesivos e as folhas inteiras contam inteiros: a cena carrega todos, mesmo os desligados. E o aviso de uma textura
// com mais de 4096 pontos de lado, que muitos celulares não abrem. list: os canvas (ou { width, height }).
function vramReport(list, o) {
  if (o.quiet || !list.length) return;
  const MB = (b) => (b >= 10 * 1048576 ? String(Math.round(b / 1048576)) : String(Math.round((b / 1048576) * 10) / 10).replace('.', ','));
  const sizes = list.map((c) => [c.width, c.height]), total = sizes.reduce((t, [w, h]) => t + w * h * 4, 0);
  const big = sizes.reduce((a, b) => (b[0] * b[1] > a[0] * a[1] ? b : a));
  const same = sizes.every(([w, h]) => w === big[0] && h === big[1]);
  console.log(`na memória de vídeo: ${sizes.length} textura${sizes.length === 1 ? '' : 's'}${same ? ` de ${big[0]}×${big[1]}` : `, a maior de ${big[0]}×${big[1]}`}, ${MB(total)} MB sem compressão (uns ${MB(total / 4)} MB com a VRAM Compressed do Godot)`);
  const side = Math.max(...sizes.map(([w, h]) => Math.max(w, h)));
  if (side > 4096) {
    const k = Math.floor((4096 / side) * 100) / 100;
    console.error(paint('33', 'aviso') + `: uma textura passa de 4096 pontos de lado (${big[0]}×${big[1]}); muitos celulares não abrem (alguns param em 2048). Diminua a escala (-s ${k} deixa o lado maior em ${Math.floor(side * k)}), recorte os quadros (pack=tight na linha godot) ou separe as animações em mais de uma folha (-a)`);
  }
}

// godot ui=: a imagem e o StyleBoxTexture (.tres) de cada estado, no Godot 4 (js/godot.js uiFiles). Com --contact, a
// folha de conferência: cada estado em três tamanhos, esticado como no Godot. uiLog (o build): o que saiu, para o tema.
let uiLog = null;
async function uiExport(model, o, format, source, parse) {
  if (format === 'tscn') usage('com godot ui=, o Godot recebe o estilo da interface: use -o nome.tres (ou -f godot)');
  if (o.variant && o.variant !== 'all') usage('com godot ui=, todos os estados saem juntos (as variantes hover, pressed…): tire o --variant');
  const U = W.lang.GODOT_UI[model.godot.ui];
  const states = [{ state: U.states[0], model }];
  for (const st of U.states.slice(1)) if (model.variants.includes(st)) states.push({ state: st, model: parse(st) });
  if (o.contact) {
    if (format !== 'png' && format !== 'jpg') usage('--contact sai em png ou jpg');
    if (o.contact !== true) usage('--contact=N (o intervalo) vale para filmes; na interface, a folha mostra cada estado em três tamanhos');
    const cv = X.uiContactCanvas(states, { scale: o.scale });
    save(o.out || `${source.base}_conferencia.${format}`, format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality) : cv.toBuffer('image/png'), `${cv.width}×${cv.height}, folha de conferência: ${states.length} estado${states.length === 1 ? '' : 's'} em três tamanhos`, o.quiet);
    return;
  }
  const out = o.out || `${source.base}.tres`;
  if (!/\.tres$/i.test(out)) usage(`com godot ui=, o -f godot sai em .tres (um StyleBoxTexture por estado, cada um com a sua imagem): use -o ${path.basename(out).replace(/\.[^.]+$/, '')}.tres`);
  const dir = path.dirname(out), b = path.basename(out).replace(/\.[^.]+$/, '');
  const r = W.godot.uiFiles(states, { base: b, scale: o.scale, type: source.base });
  const bufs = await encodeAll(r.files);
  const sl = model.godot.slice ? `, slice ${r.meta.slice.map((v) => Math.round(v * r.meta.scale * 1000) / 1000).join(',')}` : '';
  r.files.forEach((f, i) => save(path.join(dir, f.name), bufs[i], f.canvas ? `${f.canvas.width}×${f.canvas.height}, ${f.state}` : `StyleBoxTexture do Godot 4 (${f.state}${sl})`, o.quiet));
  if (uiLog) uiLog.push({ meta: r.meta, dir: path.resolve(dir) });
}

// Uma rodada completa: lê, confere e exporta. Devolve o código de saída e os arquivos lidos.
async function run(o) {
  if (o.foto && !o.godotCheck) usage('--foto vale junto com o --godot-check: weasel cena.tscn --godot-check --foto');
  if (o.godotCheck || o.godot || (o.input && /\.tscn$/i.test(o.input))) return sceneCheck(o);
  if (o.input && TRACE_EXT.includes(path.extname(o.input).toLowerCase()) && o.diff !== null) return sheetDiff(o);
  if (o.input && TRACE_EXT.includes(path.extname(o.input).toLowerCase())) return traceImage(o);
  for (const [k, flag] of [['colors', '--colors'], ['tol', '--tol'], ['blur', '--blur'], ['noBg', '--no-bg'], ['outScale', '--out-scale'], ['prefix', '--prefix'], ['bone', '--bone'], ['bones', '--bones']]) if (o[k] !== null) usage(`${flag} vale para o traçado de uma imagem (a entrada .png, .jpg ou .webp)`);
  const watched = new Set();
  const source = readSource(o);
  if (o.input && o.input !== '-') watched.add(path.resolve(o.input));
  // --art: uma linha art no fim do arquivo (a de baixo vale)
  if (o.art) source.src += `${/\n$/.test(source.src) || !source.src ? '' : '\n'}art ${o.art}\n`;
  // --bg: o fundo no lugar do bg= do canvas (none = transparente)
  if (o.bg && o.transparent) usage('use --bg (um fundo) ou -t (sem fundo), não os dois');
  if (o.bg === 'none') o.transparent = true;
  const resolve = makeResolver(source, watched);
  // imagens guia (ref): relativas ao arquivo; só desenhadas com --refs
  const image = (file) => fs.existsSync(path.resolve(source.dir, file));
  const parse = (variant, sets) => {
    const m = W.lang.parse(source.src, { file: path.basename(source.name), resolve, media: resolve.media, image, imageHint: 'o caminho é relativo ao arquivo .weasel', variant: variant || null, artLast: !!o.art, set: sets || o.sets, extraKey: o.key ? { anim: o.anim, text: `key ${o.frame} ${o.key}` } : null });
    if (o.bg && o.bg !== 'none') m.canvas.bg = o.bg;
    return m;
  };
  // --key: uma pose por cima do quadro pedido, sem mexer no arquivo (precisa do -a: a key é daquela animação)
  if (o.reach && (!o.anim || X.isSeq(o.anim) || o.anim === 'all')) usage('--reach acha os giros de uma key: diga a animação com -a (e o quadro com --frame)');
  if (o.key) {
    if (!o.anim || X.isSeq(o.anim) || o.anim === 'all') usage('--key soma uma key a uma animação: diga qual com -a (e o quadro com --frame)');
    if (/^\d/.test(o.key)) usage(`--key "${o.key}": escreva só a pose (osso=dx,dy,rot ou osso.pitch=n); o quadro vem do --frame`);
  }
  const tStart = performance.now();
  let model = parse(o.variant && o.variant !== 'all' ? o.variant : null);
  const tRead = performance.now() - tStart;
  // --reach maoD=120,300: os giros do avô e do pai para a junta do osso chegar ao lugar (a conta do ik e do Alt+arrasto
  // do editor); a key vira um --key (somada ao que já houver), e o desenho sai com ela (docs/planos/pose-com-ik.md)
  if (o.reach) {
    const text = reachKey(model, o);
    o.key = o.key ? `${o.key} ${text}` : text;
    model = parse(o.variant && o.variant !== 'all' ? o.variant : null);
  }
  if (o.key && !model.extraKeyAnim) {
    // as animações escritas: as das vistas pelo nome da base (golpe, e não golpe_down e golpe_right)
    const vs = Object.keys(W.views.ANG).sort((p, q) => q.length - p.length);
    const names = [...new Set(model.anims.map((an) => { const v = an.view && vs.find((x) => an.name.endsWith('_' + x)); return v ? an.name.slice(0, -v.length - 1) : an.name; }))];
    usage(`--key: a animação "${o.anim}" não existe${names.length ? ` (tem: ${names.slice(0, 8).join(', ')}${names.length > 8 ? ', …' : ''})` : ''}`);
  }
  if (o.key && !o.quiet) console.error(paint('2', `--key: key ${o.frame} ${o.key}, na animação ${model.extraKeyAnim}${model.extraKeyAnim !== o.anim ? ` (a base de ${o.anim})` : ''}`));
  if (o.art && model.film) usage('--art vale para desenhos; num filme, ponha a linha art no filme, no plano ou no ator');
  if (o.expr && model.film) usage('--expr vale para desenhos; num filme, use at ator.expr=');
  if (o.expr && o.expr !== 'all' && !model.exprs.has(o.expr)) usage(`expressão "${o.expr}" não existe${model.exprs.size ? ` (tem: ${[...model.exprs.keys()].join(', ')})` : ''}`);
  if (o.expr === 'all' && !model.exprs.size) usage('o desenho não tem expressões (expr)');
  if (o.expr === 'all' && o.frames) usage('use --expr all ou --frames, não os dois');
  if (o.sets && !o.quiet) for (const k of o.sets.keys()) if (!model.letNames.has(k)) console.error(paint('33', 'aviso') + `: --set ${k}: o arquivo não tem let ${k} (o valor não muda nada)`);
  if (o.refs) {
    const imgs = new Map();
    for (const r of model.refs) {
      const p = path.resolve(source.dir, r.file);
      if (!imgs.has(r.file) && fs.existsSync(p)) { try { imgs.set(r.file, await loadImage(fs.readFileSync(p))); } catch (e) { console.error(`weasel: não consegui ler a imagem "${r.file}"`); } }
    }
    o.refImages = (file) => imgs.get(file) || null;
  }
  // --check e --info: também os avisos do que não aparece (formas fora do canvas, escondidas, menores que o bloco da
  // pixel art, e o texto da interface sem contraste)
  if ((o.check || o.info) && !model.errors.some((e) => e.level === 'error')) model.errors.push(...lookWarnings(model, source.src, parse));
  const nErr = model.errors.filter((e) => e.level === 'error').length;
  report(model, source.src, source.name);
  if (o.move !== null) return moveFile(o, source, nErr, model, (text) => W.lang.parse(text, { file: path.basename(source.name), resolve, media: resolve.media, image }), watched);
  if (o.simplify !== null) return simplifyFile(o, source, nErr, (text) => W.lang.parse(text, { file: path.basename(source.name), resolve, media: resolve.media, image }), watched);

  if (o.info) info(model, o.scale);
  if (o.at) atReport(model, o);
  if (o.check) {
    if (!o.quiet) console.log(nErr ? `${nErr} erro(s).` : model.errors.length ? 'sem erros (só avisos).' : 'sem erros.');
    return { code: nErr ? 1 : 0, watched };
  }
  if ((o.info || o.at) && !o.out && !o.format) return { code: nErr ? 1 : 0, watched };
  if (nErr && !o.force) {
    console.error(`weasel: ${nErr} erro(s); nada foi exportado (use --force para exportar ignorando as linhas com erro).`);
    return { code: 1, watched };
  }
  if (o.variant && o.variant !== 'all' && missingVariant(model, o.variant) !== null) usage(`variante "${missingVariant(model, o.variant)}" não existe${model.variants.length ? ` (tem: ${model.variants.join(', ')})` : ''}`);
  if (o.sizes && o.vary.length) usage('use --sizes ou --vary, um de cada vez');
  if ((o.sizes || o.vary.length) && (o.crop || o.layers || o.split || o.profile)) usage(`use ${o.crop ? '--crop' : o.split ? '--split' : o.layers ? '--layers' : '--profile'} sem ${o.sizes ? '--sizes' : '--vary'}`);
  if (o.review) { reviewSheet(o, model, source, parse); return { code: 0, watched }; }
  if (o.sizes) { sizesSheet(o, model, source); return { code: 0, watched }; }
  if (o.vary.length) { await varySheet(o, model, parse, source); return { code: 0, watched }; }

  let format = o.format || formatFromOut(o.out) || (model.film ? (o.frameSet || o.time !== null || o.contact ? 'png' : 'mp4') : 'png');
  if (format === 'jpeg') format = 'jpg';
  if (o.out) checkOut(o.out, format, model.film);
  if (![...['png', 'jpg', 'gif', 'webp', 'svg', 'txt', 'sheet', 'godot', 'tscn', 'build', 'wav', 'edl', 'fcpxml'], ...V.VIDEO].includes(format)) usage(`formato desconhecido "${format}" (use png, jpg, gif, webp, svg, txt, sheet, godot, tscn, build, mp4, mov, webm ou mkv)`);
  if (o.joints && model.film) usage('--joints vale para desenhos (num filme, confira o ator no arquivo dele)');
  if (o.joints && ![...['png', 'jpg', 'webp', 'gif'], ...V.VIDEO].includes(format)) usage('--joints sai em png, jpg, webp, gif ou vídeo');
  if (o.grid !== null) {
    if (model.film) usage('--grid vale para desenhos (num filme, confira o ator no arquivo dele)');
    if (format !== 'png' && format !== 'jpg') usage('--grid sai em png ou jpg');
    if (o.contact || o.compare || o.trajectory) usage('use --grid na imagem de um quadro (sem --contact, --compare nem --trajectory)');
  }
  if (o.crop || o.layers || o.split || o.profile) {
    const flag = o.crop ? '--crop' : o.split ? '--split' : o.layers ? '--layers' : '--profile';
    if (model.film) usage(`${flag} vale para desenhos (num filme, confira o ator no arquivo dele)`);
    const phases = o.profile && ['tscn', 'godot', 'sheet'].includes(format);
    if (format !== 'png' && format !== 'jpg' && !phases) usage(`${flag} sai em png ou jpg${o.profile ? ', e na folha e no Godot (o tempo de cada parte da exportação)' : ''}`);
    if (o.contact || o.compare || o.trajectory || (o.overlay && !phases) || o.diff !== null) usage(`use ${flag} na imagem de um quadro (sem --contact, --compare, --trajectory, --overlay nem --diff)`);
    if (o.crop && o.trim) usage('use --crop ou --trim, um dos dois');
    if (o.split && o.profile) usage('use --split ou --profile, um dos dois');
    const { crop: q } = o, c = model.canvas;
    if (q && (q.x >= c.w || q.y >= c.h || q.x + q.w <= 0 || q.y + q.h <= 0)) usage(`o --crop fica fora do desenho, que vai de 0,0 a ${c.w},${c.h}`);
    for (const n of o.layers || []) if (!model.layerMap.has(n)) usage(`--layers: não há camada com o nome "${n}" (tem: ${[...model.layerMap.keys()].slice(0, 20).join(', ')}${model.layerMap.size > 20 ? '…' : ''})`);
  }
  if (o.mapsRange && !o.maps) usage('--maps-range vale junto com --maps height ou depth');
  if (o.maps) {
    if (model.film) usage('--maps vale para desenhos (num filme, exporte o ator no arquivo dele)');
    if (!['png', 'sheet', 'godot', 'tscn'].includes(format)) usage('--maps sai com o png, a sprite sheet e o Godot');
    if (!model.layers.some((l) => l.solid && l.items.length)) usage('--maps precisa de uma camada com volume (layer nome solid): sem ela, use --normal, que deduz o relevo do desenho');
    if (model.tileset || o.rig === true || (o.rig !== false && format === 'tscn' && model.godot && model.godot.rig === 'bones') || (model.godot && model.godot.ui && format !== 'png' && format !== 'sheet')) usage('--maps não vale para tileset, esqueleto (--rig) nem peça de interface');
    for (const [on, flag] of [[o.split, '--split'], [o.layers, '--layers'], [o.overlay, '--overlay'], [o.contact, '--contact'], [o.compare, '--compare'], [o.trajectory, '--trajectory'], [o.grid !== null, '--grid'], [o.sizes, '--sizes'], [o.vary.length, '--vary'], [o.review, '--review'], [o.diff !== null, '--diff']]) if (on) usage(`use --maps sem ${flag}`);
    o.maps.range = o.mapsRange || W.normal.mapRange(model);
    const n = o.maps.want.filter((k) => k !== 'normal');
    if (n.length && !o.quiet) console.log(`mapas: em ${n.join(' e ')}, branco = ${o.maps.range} unidades do desenho (--maps-range muda)`);
  }
  if (o.profile && ['tscn', 'godot', 'sheet'].includes(format)) o.times = new Map([['ler o arquivo', tRead]]);
  if (o.diff !== null) {
    await diffReport(model, o, format, source);
    return { code: 0, watched };
  }
  if (model.film) {
    if (format === 'webp') usage('webp sai de desenhos; para o filme use gif ou mp4');
    if (o.sticker) usage('--sticker vale para o webp de um desenho');
    if (o.minLength !== null) usage('--min-length vale para o vídeo de um desenho; no filme, use --from e --to');
    if (o.variant) usage('--variant vale para desenhos; num filme, escolha a variante no actor (variant=)');
    if (o.small && format === 'mov') usage('--small vale para mp4, mkv e webm; o .mov é ProRes, feito para editar');
    await V.exportFilm(model, o, format, source, { save, usage, Fail, paint, withSuffix, kb });
    return { code: 0, watched };
  }
  if (['wav', 'edl', 'fcpxml'].includes(format)) usage(`${format} é para filmes (arquivo com a linha film); para animação de jogo use gif ou sheet`);
  for (const [k, flag] of [['shot', '--shot'], ['from', '--from'], ['to', '--to'], ['time', '--time']]) if (o[k] !== null) usage(`${flag} só vale para filmes`);

  // godot ui=: o estilo de cada estado (a pose parada e as variantes hover, pressed…), ou a folha de conferência
  if (model.godot && model.godot.ui && (format === 'godot' || format === 'tscn' || o.contact)) {
    await uiExport(model, o, format, source, parse);
    return { code: 0, watched };
  }
  if (o.overlay) {
    await overlayExport(o, format, source, parse);
    if (o.times) phaseReport(o, performance.now() - tStart);
    return { code: 0, watched };
  }
  if (o.variant === 'all') {
    if (!model.variants.length) usage('o desenho não tem variantes (variant)');
    // --contact e --compare: todas as variantes numa folha só, uma embaixo da outra (normal é o desenho sem variante)
    if (o.contact || o.compare) {
      await exportModel(model, Object.assign({}, o, { variantModels: [{ name: 'normal', model }, ...model.variants.map((v) => ({ name: v, model: parse(v) }))] }), format, source.base, '');
      return { code: 0, watched };
    }
    await warmSolids(model, o, source, null, format);
    await exportModel(model, o, format, source.base, '', source, null);
    for (const v of model.variants) { const mv = parse(v); await warmSolids(mv, o, source, v, format); await exportModel(mv, o, format, source.base, '_' + v, source, v); }
  } else {
    if (!['png', 'jpg', 'svg', 'txt'].includes(format) || o.frames || o.contact) await warmSolids(model, o, source, o.variant, format);
    await exportModel(model, o, format, source.base, '', source, o.variant);
  }
  if (o.times) phaseReport(o, performance.now() - tStart);
  return { code: 0, watched };
}


// --profile: o tempo de cada camada na pintura de um quadro, da mais demorada para a mais leve
function profileReport(model, anim, o, opts) {
  const times = new Map(), t0 = performance.now();
  X.imageCanvas(model, anim, o.frame, Object.assign({}, opts, { profile: times })).getContext('2d').getImageData(0, 0, 1, 1);
  const total = performance.now() - t0, sum = [...times.values()].reduce((a, b) => a + b, 0);
  const secs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s`.replace('.', ',') : `${Math.round(ms)} ms`);
  const list = [...times].sort((a, b) => b[1] - a[1]), top = list.slice(0, 15), rest = list.slice(15);
  const forms = (l) => { const n = new Set(l.items.map((it) => it.el)).size; return `${n} forma${n === 1 ? '' : 's'}`; };
  const why = (l) => {
    const f = l.fx || {}, w = [];
    if (l.clip) w.push('clip=');
    if (l.cut) w.push('cut=');
    for (const k of ['blur', 'glow', 'shadow', 'tint']) if (f[k]) w.push(`${k}=`);
    if (l.blend !== 'source-over') w.push('blend=');
    if (l.opacity < 1) w.push('opacity=');
    const v = l.items.filter((it) => it.el.taper && (it.el.taper[0] > 0 || it.el.taper[1] > 0)).length;
    if (v) w.push(`${v} com taper=`);
    return w.length ? ` (${w.join(', ')})` : '';
  };
  console.log(`pintura: ${secs(total)}, em ${times.size} camada${times.size === 1 ? '' : 's'} (escala ${o.scale}${o.crop ? ', só o pedaço do --crop' : ''})`);
  const wide = Math.max(4, ...top.map(([l]) => l.name.length));
  for (const [l, ms] of top) console.log(`  ${secs(ms).padStart(7)} ${String(Math.round((ms / total) * 100)).padStart(3)}%  ${l.name.padEnd(wide)}  ${forms(l)}${why(l)}`);
  if (rest.length) { const ms = rest.reduce((a, r) => a + r[1], 0); console.log(`  ${secs(ms).padStart(7)} ${String(Math.round((ms / total) * 100)).padStart(3)}%  as outras ${rest.length}`); }
  console.log(`  ${secs(Math.max(0, total - sum)).padStart(7)} ${String(Math.round((Math.max(0, total - sum) / total) * 100)).padStart(3)}%  o fundo e o acabamento`);
}

// --diff: o desenho (com as opções do comando) contra outra versão: outro .weasel, desenhado com as mesmas opções, ou
// uma imagem que já existe. Diz quantos pontos mudaram e a caixa onde estão, nas coordenadas do arquivo; com -o, grava a
// imagem da diferença (os pontos que mudaram em vermelho; com --grid, com a régua). Sem diferença, não grava nada.
// Com --frames, compara todos os quadros da animação, contra outro .weasel ou contra um .gif (diffFrames).
async function diffReport(model, o, format, source) {
  if (model.film) usage('--diff vale para desenhos (num filme, grave um quadro com --time e -o quadro.png, e compare as imagens)');
  if (o.variant === 'all' || o.expr === 'all') usage('--diff compara uma imagem de cada vez: --variant nome e --expr nome');
  if (o.contact || o.compare || o.trajectory) usage('use --diff sozinho (sem --contact, --compare nem --trajectory)');
  if (o.out && format !== 'png' && format !== 'jpg') usage('--diff grava a diferença em png ou jpg');
  if (o.variant && missingVariant(model, o.variant) !== null) usage(`variante "${missingVariant(model, o.variant)}" não existe${model.variants.length ? ` (tem: ${model.variants.join(', ')})` : ''}`);
  const other = o.diff, ext = path.extname(other).toLowerCase();
  if (!fs.existsSync(other)) usage(`--diff: não achei "${other}"`);
  // --frames sem -a, contra um .weasel: todas as animações (um .gif guarda uma só: vale a do -a, ou a primeira)
  if (o.frames && !o.anim && ext === '.weasel') return diffAll(model, o, format, source, other);
  if (o.frames) return diffFrames(model, o, format, source, other, ext);
  const anim = pickAnim(model, o.anim, false);
  if (!anim && o.frameSet) usage('--frame precisa de --anim');
  if (anim && o.frame >= model.animMap.get(anim).frames) usage(`--frame ${o.frame} não existe em "${anim}" (quadros 0 a ${model.animMap.get(anim).frames - 1})`);
  const rect = o.trim ? X.contentRect(model, [anim || null], o.margin) : { x: 0, y: 0, w: model.canvas.w, h: model.canvas.h };
  const opts = { scale: o.scale, transparent: o.transparent && format !== 'jpg', rect, guides: o.guides, joints: o.joints, refs: o.refImages || null, format: 'png', expr: o.expr || null };
  const mine = X.imageCanvas(model, anim, o.frame, opts);
  let theirs;
  if (ext === '.weasel') {
    const m2 = diffOther(other, o, anim);
    theirs = X.imageCanvas(m2, anim, Math.min(o.frame, anim ? m2.animMap.get(anim).frames - 1 : 0), opts);
  } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
    let img;
    try { img = await loadImage(fs.readFileSync(other)); } catch (e) { throw new Fail(`--diff: não consegui ler a imagem "${other}"`, 2); }
    theirs = createCanvas(img.width, img.height);
    theirs.getContext('2d').drawImage(img, 0, 0);
  } else if (ext === '.gif') usage(`--diff "${other}": um GIF tem quadros; compare a animação inteira com -a nome --frames`);
  else usage(`--diff "${other}": compare com um .weasel ou com uma imagem (.png, .jpg, .webp)`);
  const when = [anim ? `${anim}, quadro ${o.frame}` : 'a pose parada'];
  if (o.variant) when.push(`variante ${o.variant}`);
  if (o.expr) when.push(`expressão ${o.expr}`);
  const head = `${source.name} contra ${other} (${when.join(', ')})`;
  if (mine.width !== theirs.width || mine.height !== theirs.height) {
    console.log(`${head}: o tamanho mudou, ${theirs.width}×${theirs.height} → ${mine.width}×${mine.height} (o canvas, o -s ou o --trim são outros?)`);
    return;
  }
  const w = mine.width, h = mine.height;
  const D = X.diffImages(theirs.getContext('2d').getImageData(0, 0, w, h).data, mine.getContext('2d').getImageData(0, 0, w, h).data, w, h, 0);
  if (!D.changed) {
    console.log(`${head}: nada mudou (os ${w}×${h} pontos são iguais)${o.out ? '; a imagem não foi gravada' : ''}`);
    return;
  }
  console.log(`${head}: ${diffSay(D, w, h, rect, 'long')}`);
  if (o.out) diffSave(D, o.out, o, format, rect, model);
}
// o outro .weasel do --diff, lido com as mesmas opções (o include a partir da pasta dele)
function diffOther(other, o, anim) {
  let src = fs.readFileSync(other, 'utf8').replace(/^﻿/, '');
  if (o.art) src += `${/\n$/.test(src) || !src ? '' : '\n'}art ${o.art}\n`;
  const src2 = { src, name: other, base: path.basename(other).replace(/\.[^.]+$/, ''), dir: path.dirname(path.resolve(other)) };
  const res2 = makeResolver(src2, new Set());
  const m2 = W.lang.parse(src, { file: path.basename(other), resolve: res2, media: res2.media, image: (file) => fs.existsSync(path.resolve(src2.dir, file)), variant: o.variant || null, artLast: !!o.art, set: o.sets });
  if (o.bg && o.bg !== 'none') m2.canvas.bg = o.bg;
  const bad = m2.errors.filter((e) => e.level === 'error').length;
  if (bad && !o.quiet) console.error(paint('33', 'aviso') + `: ${other} tem ${bad} erro(s); as linhas com erro ficam de fora, como no --force`);
  if (m2.film) usage(`--diff: "${other}" é um filme; compare com outro desenho`);
  if (anim && !m2.animMap.has(anim)) usage(`--diff: a animação "${anim}" não existe em "${other}"`);
  if (o.variant && missingVariant(m2, o.variant) !== null) usage(`--diff: a variante "${missingVariant(m2, o.variant)}" não existe em "${other}"`);
  if (o.expr && !m2.exprs.has(o.expr)) usage(`--diff: a expressão "${o.expr}" não existe em "${other}"`);
  return m2;
}
// quantos pontos mudaram e onde: a caixa nas coordenadas do arquivo (rect: o pedaço do arquivo que a imagem mostra)
function diffSay(D, w, h, rect, style) {
  const k = w / rect.w, fx = (v) => String(Math.round((rect.x + v / k) * 10) / 10), fy = (v) => String(Math.round((rect.y + v / k) * 10) / 10);
  const part = D.changed / (w * h), pct = (part * 100).toFixed(part < 0.001 ? 3 : 1).replace('.', ',');
  const b = D.box, box = `${fx(b.x0)},${fy(b.y0)} a ${fx(b.x1 + 1)},${fy(b.y1 + 1)}`;
  return style === 'long'
    ? `${D.changed} ponto(s) mudaram (${pct}% da imagem), todos na caixa ${box} do arquivo; maior diferença de cor: ${D.worst} (de 255)`
    : `${D.changed} ponto(s) (${pct}%), na caixa ${box}; maior diferença ${D.worst}`;
}
// a imagem da diferença (com --grid, com a régua)
function diffSave(D, file, o, format, rect, model) {
  let cv = D.canvas;
  if (o.grid !== null) cv = X.gridCanvas(cv, rect, o.grid !== true ? o.grid : model.art && model.art.style === 'pixel' ? model.art.size : 10).canvas;
  save(file, format === 'jpg' ? cv.toBuffer('image/jpeg', o.quality / 100) : cv.toBuffer('image/png'), `${cv.width}×${cv.height}`, o.quiet);
}
// --diff … --frames: todos os quadros da animação (-a, ou a primeira). Contra outro .weasel, quadro a quadro; contra um
// .gif, o desenho é gravado como o -o x.gif gravaria (com as 256 cores do GIF), e os quadros são comparados pelo tempo
// (cada quadro de agora contra o que o GIF de antes mostrava naquele momento), com uma folga de 8 por cor, porque a
// paleta do GIF muda um pouco quando outros quadros mudam. Com -o, uma imagem por quadro que mudou.
async function diffFrames(model, o, format, source, other, ext) {
  if (o.frameSet) usage('use --frame (um quadro) ou --frames (todos), não os dois');
  const anim = pickAnim(model, o.anim, true), N = model.animMap.get(anim).frames;
  const rect = o.trim ? X.contentRect(model, [anim], o.margin) : { x: 0, y: 0, w: model.canvas.w, h: model.canvas.h };
  const when = [anim];
  if (o.variant) when.push(`variante ${o.variant}`);
  if (o.expr) when.push(`expressão ${o.expr}`);
  const head = `${source.name} contra ${other} (${when.join(', ')})`, pairs = [], notes = [];
  let w, h;
  if (ext === '.weasel') {
    const m2 = diffOther(other, o, anim), N2 = m2.animMap.get(anim).frames;
    if (N2 !== N) notes.push(`${anim} tem ${N} quadros agora e ${N2} em ${other}: comparei os ${Math.min(N, N2)} primeiros`);
    const opts = { scale: o.scale, transparent: o.transparent && format !== 'jpg', rect, guides: o.guides, joints: o.joints, refs: o.refImages || null, format: 'png', expr: o.expr || null };
    for (let f = 0; f < Math.min(N, N2); f++) {
      const a = X.imageCanvas(model, anim, f, opts), b = X.imageCanvas(m2, anim, f, opts);
      if (a.width !== b.width || a.height !== b.height) { console.log(`${head}: o tamanho mudou, ${b.width}×${b.height} → ${a.width}×${a.height} (o canvas, o -s ou o --trim são outros?)`); return; }
      w = a.width; h = a.height;
      pairs.push({ f, mine: a.getContext('2d').getImageData(0, 0, w, h).data, theirs: b.getContext('2d').getImageData(0, 0, w, h).data });
    }
  } else if (ext === '.gif') {
    if (o.expr) usage('--diff com um .gif: o GIF sai sem expressão; tire o --expr');
    let theirs;
    try { theirs = decodeGif(fs.readFileSync(other)); } catch (e) { throw new Fail(`--diff: não consegui ler o GIF "${other}" (${e.message})`, 2); }
    const r = await X.gifBytes(model, anim, { scale: o.scale, transparent: o.transparent, trim: o.trim, margin: o.margin, dither: o.dither, speed: o.speed, guides: o.guides, joints: o.joints, refs: o.refImages || null });
    const mine = decodeGif(Buffer.from(r.bytes));
    if (mine.width !== theirs.width || mine.height !== theirs.height) { console.log(`${head}: o tamanho mudou, ${theirs.width}×${theirs.height} → ${mine.width}×${mine.height} (o canvas, o -s ou o --trim são outros?)`); return; }
    w = mine.width; h = mine.height;
    const span = (g) => g.frames.reduce((s, x) => s + Math.max(1, x.delay), 0);
    if (span(mine) !== span(theirs)) notes.push(`o GIF de agora dura ${(span(mine) / 100).toFixed(2).replace('.', ',')} s e o de ${other}, ${(span(theirs) / 100).toFixed(2).replace('.', ',')} s: comparei cada quadro com o que o GIF mostrava no mesmo momento`);
    let t = 0;
    mine.frames.forEach((fr, f) => {
      // o quadro do outro GIF na tela no meio deste quadro
      const mid = t + Math.max(1, fr.delay) / 2;
      let acc = 0, j = 0;
      while (j < theirs.frames.length - 1 && acc + Math.max(1, theirs.frames[j].delay) <= mid) { acc += Math.max(1, theirs.frames[j].delay); j++; }
      pairs.push({ f, mine: fr.data, theirs: theirs.frames[j].data });
      t += Math.max(1, fr.delay);
    });
  } else usage(`--diff "${other}" com --frames: compare com um .weasel ou com um .gif (uma imagem tem um quadro só: use --frame)`);
  for (const n of notes) if (!o.quiet) console.error(paint('33', 'aviso') + `: ${n}`);
  // no GIF, as 256 cores mudam um pouco quando outros quadros mudam (a paleta é uma só): até 8 por cor não conta
  const tol = ext === '.gif' ? 8 : 0, changed = [];
  for (const p of pairs) {
    const D = X.diffImages(p.theirs, p.mine, w, h, tol);
    if (D.changed) changed.push({ f: p.f, D });
  }
  if (!changed.length) { console.log(`${head}: nada mudou nos ${pairs.length} quadros${o.out ? '; nenhuma imagem foi gravada' : ''}`); return; }
  console.log(`${head}: ${changed.length} de ${pairs.length} quadros mudaram${tol ? ` (no GIF, uma diferença de até ${tol} em cada cor não conta: é da paleta de 256 cores)` : ''}`);
  for (const c of changed) console.log(`  quadro ${c.f}: ${diffSay(c.D, w, h, rect, 'short')}`);
  if (o.out) for (const c of changed) diffSave(c.D, withSuffix(o.out, '_' + String(c.f).padStart(3, '0')), o, format, rect, model);
}

// --diff outro.weasel --frames, sem -a: todas as animações (também as geradas das três vistas e as peças das
// transições), quadro a quadro, contra as de mesmo nome no outro arquivo. Diz quantas mudaram e, de cada uma, os
// quadros e a caixa de tudo o que mudou nela; as animações que só existem num dos dois arquivos viram aviso. Com -o,
// uma imagem por quadro que mudou (mudou_walk_003.png).
function diffAll(model, o, format, source, other) {
  if (o.frameSet) usage('use --frame (um quadro) ou --frames (todos), não os dois');
  if (!model.anims.length) usage('o desenho não tem animações (anim/key): sem --frames, o --diff compara a pose parada');
  const m2 = diffOther(other, o, null), names = model.anims.map((a) => a.name);
  const rect = o.trim ? X.contentRect(model, names, o.margin) : { x: 0, y: 0, w: model.canvas.w, h: model.canvas.h };
  const when = [];
  if (o.variant) when.push(`variante ${o.variant}`);
  if (o.expr) when.push(`expressão ${o.expr}`);
  const head = `${source.name} contra ${other}${when.length ? ` (${when.join(', ')})` : ''}`, notes = [], rows = [];
  const opts = { scale: o.scale, transparent: o.transparent && format !== 'jpg', rect, guides: o.guides, joints: o.joints, refs: o.refImages || null, format: 'png', expr: o.expr || null };
  let compared = 0, frames = 0, w, h;
  for (const anim of names) {
    if (!m2.animMap.has(anim)) { notes.push(`${anim} é nova: não existe em ${other}`); continue; }
    const N = model.animMap.get(anim).frames, N2 = m2.animMap.get(anim).frames;
    if (N2 !== N) notes.push(`${anim} tem ${N} quadros agora e ${N2} em ${other}: comparei os ${Math.min(N, N2)} primeiros`);
    compared++;
    const changed = [];
    for (let f = 0; f < Math.min(N, N2); f++) {
      const a = X.imageCanvas(model, anim, f, opts), b = X.imageCanvas(m2, anim, f, opts);
      if (a.width !== b.width || a.height !== b.height) { console.log(`${head}: o tamanho mudou, ${b.width}×${b.height} → ${a.width}×${a.height} (o canvas, o -s ou o --trim são outros?)`); return; }
      w = a.width; h = a.height;
      frames++;
      const D = X.diffImages(b.getContext('2d').getImageData(0, 0, w, h).data, a.getContext('2d').getImageData(0, 0, w, h).data, w, h, 0);
      if (D.changed) changed.push({ f, D });
    }
    if (changed.length) rows.push({ anim, n: Math.min(N, N2), changed });
  }
  for (const a of m2.anims) if (!model.animMap.has(a.name)) notes.push(`${a.name} sumiu: existe em ${other} e não existe agora`);
  for (const n of notes) if (!o.quiet) console.error(paint('33', 'aviso') + `: ${n}`);
  if (!rows.length) { console.log(`${head}: nada mudou ${compared === 1 ? 'na animação' : `nas ${compared} animações`} (${frames} quadros)${o.out ? '; nenhuma imagem foi gravada' : ''}`); return; }
  console.log(`${head}: ${rows.length} de ${compared} ${compared === 1 ? 'animação' : 'animações'} ${rows.length === 1 ? 'mudou' : 'mudaram'}`);
  const k = w / rect.w, fx = (v) => String(Math.round((rect.x + v / k) * 10) / 10), fy = (v) => String(Math.round((rect.y + v / k) * 10) / 10);
  for (const r of rows) {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    let worst = 0;
    for (const { D } of r.changed) { b.x0 = Math.min(b.x0, D.box.x0); b.y0 = Math.min(b.y0, D.box.y0); b.x1 = Math.max(b.x1, D.box.x1); b.y1 = Math.max(b.y1, D.box.y1); worst = Math.max(worst, D.worst); }
    console.log(`  ${r.anim}: ${r.changed.length} de ${r.n} quadros (${frameRuns(r.changed.map((c) => c.f))}), na caixa ${fx(b.x0)},${fy(b.y0)} a ${fx(b.x1 + 1)},${fy(b.y1 + 1)}; maior diferença ${worst}`);
    if (o.out) for (const c of r.changed) diffSave(c.D, withSuffix(o.out, `_${r.anim}_${String(c.f).padStart(3, '0')}`), o, format, rect, model);
  }
}
// cena.tscn --godot-check (ou um .weasel com -o cena.tscn --godot-check, que exporta antes): grava o weasel_check.gd ao
// lado da cena e, com o Godot (--godot, ou a variável WEASEL_GODOT), roda a conferência e mostra o que ela diz: a cena
// carrega? as pistas acham os nós? o Sprite para no quadro pedido? os adesivos e as folhas inteiras acompanham? Sem o
// Godot, diz como rodar o script no projeto do jogo.
async function sceneCheck(o) {
  if (!o.godotCheck) usage(o.godot ? '--godot diz onde está o Godot para o --godot-check: use os dois juntos' : `${o.input} é uma cena do Godot: para conferir, use --godot-check (e --godot <caminho do Godot>)`);
  if (o.watch) usage('use --godot-check sem --watch (a conferência abre o Godot a cada vez)');
  let scene = o.input, code = 0, watched = new Set(), names = null, drawing = null;
  if (!scene || scene === '-' || o.code !== null) usage('--godot-check confere uma cena: weasel cena.tscn --godot-check, ou weasel boneco.weasel -o cena.tscn --godot-check');
  // o TileSet (.tres) também se confere (docs/planos/tileset-no-godot.md, item 1)
  if (!/\.(tscn|tres)$/i.test(scene)) {
    // primeiro a exportação de sempre, depois a conferência da cena (ou do TileSet) que ela gravou
    if (!o.out || !/\.(tscn|tres)$/i.test(o.out)) usage('--godot-check confere a cena do Godot ou o TileSet: exporte com -o cena.tscn (num arquivo com tileset, -o blocos.tres), ou confira um pronto: weasel cena.tscn --godot-check');
    if (/\.tres$/i.test(o.out)) {
      // os nomes dos tile, para o Godot conferir os do TileSet
      const source = readSource(o), resolve = makeResolver(source, new Set());
      const m = W.lang.parse(source.src, { file: path.basename(source.name), resolve, media: resolve.media, image: () => true });
      if (!m.tileset) usage('--godot-check com -o x.tres confere um TileSet: o arquivo precisa de um tileset (a cena de um personagem sai com -o x.tscn)');
      names = m.tileset.tiles.map((t) => t.name);
    }
    if (o.variant === 'all') usage('--godot-check confere uma cena por vez: tire o --variant all');
    // a foto da cena com esqueleto compara com o desenho: o modelo e a escala da exportação
    if (o.foto && /\.tscn$/i.test(o.out)) {
      const source = readSource(o), resolve = makeResolver(source, new Set());
      const m = W.lang.parse(source.src, { file: path.basename(source.name), resolve, media: resolve.media, image: () => true, variant: o.variant || null, set: o.sets });
      drawing = { model: m, k: W.art ? W.art.smallScale(m, o.scale || 1) : o.scale || 1 };
    }
    const r = await run(Object.assign({}, o, { godotCheck: false, godot: null, foto: false }));
    if (r.code) return r;
    code = r.code;
    watched = r.watched;
    scene = o.out;
  } else {
    if (/\.tres$/i.test(scene) && fs.existsSync(scene) && !/type="TileSet"/.test(fs.readFileSync(scene, 'utf8'))) usage(`--godot-check confere uma cena (.tscn) ou um TileSet (.tres): "${scene}" não é um TileSet`);
    for (const k of ['out', 'format', 'variant', 'anim', 'expr', 'art']) if (o[k]) usage(`uma cena pronta (.tscn, ou o TileSet .tres) só se confere: tire o ${k === 'out' ? '-o' : k === 'format' ? '-f' : k === 'anim' ? '-a' : '--' + k}`);
  }
  const tiles = /\.tres$/i.test(scene), what = tiles ? 'o TileSet' : 'a cena', of = tiles ? 'do TileSet' : 'da cena';
  if (!fs.existsSync(scene)) usage(`não achei ${what} "${scene}"`);
  const g = GC.findGodot(o.godot);
  if (g && g.error) usage(`--godot-check: ${g.error}; diga onde está o Godot 4 com --godot <caminho do executável> (ou da pasta dele)`);
  const w = GC.writeSceneScript(scene, names);
  const shownF = (f) => path.relative(process.cwd(), f).split(path.sep).join('/');
  if (!g) {
    console.log(`gravei ${shownF(w.dest)}, a conferência ${of} no Godot. Para rodar, ${w.how ? `no projeto do jogo:\n  ${w.how}` : `ponha a pasta ${of} num projeto do Godot e rode lá:\n  godot --headless --path <projeto> -s res://<pasta>/weasel_check.gd`}\nOu diga onde está o Godot 4 (--godot <caminho>, ou a variável WEASEL_GODOT), e o Weasel roda e mostra o resultado.${o.foto ? '\nA foto (--foto) precisa do Godot: sem ele, não há foto.' : ''}`);
    return { code, watched };
  }
  const r = GC.runSceneCheck(g.exe, scene, names);
  const head = `${shownF(scene)} no Godot${r.version ? ` ${r.version}` : ''} (${r.where || 'sem projeto'})`;
  console.log(`${head}:`);
  for (const l of r.lines) console.log(l.kind === 'ok' ? `  ok: ${l.text}` : l.kind === 'aviso' ? paint('33', `  aviso: ${l.text}`) : paint('31', `  erro: ${l.text}`));
  for (const e of r.errs.slice(0, 8)) console.log(paint('33', `  o Godot disse: ${e}`));
  if (r.errs.length > 8) console.log(paint('33', `  e mais ${r.errs.length - 8} mensagens do Godot`));
  const nAv = r.lines.filter((l) => l.kind === 'aviso').length;
  console.log(r.ok ? `${what} está cert${tiles ? 'o' : 'a'}${nAv ? `, com ${nAv} aviso${nAv === 1 ? '' : 's'}` : ''}` : paint('31', `${what} tem ${r.lines.filter((l) => l.kind === 'erro').length || 'algum'} erro${r.lines.filter((l) => l.kind === 'erro').length === 1 ? '' : 's'}${r.end === null || r.end === undefined ? ' (a conferência não terminou)' : ''}`));
  let fotoOk = true;
  if (o.foto) fotoOk = await scenePhoto(g, scene, tiles, shownF, drawing);
  return { code: r.ok && fotoOk ? code : 1, watched };
}

// --foto (com --godot-check): o Godot fotografa cada quadro da cena (com janela), e o Weasel compara com o quadro
// montado a partir das folhas (docs/planos/foto-no-godot.md, etapa 1). Grava cena_foto.png ao lado da cena. Devolve se
// os quadros batem
async function scenePhoto(g, scene, tiles, shownF, drawing) {
  if (tiles) return tilesetPhoto(g, scene, shownF);
  // a cena com esqueleto (sem o Sprite das folhas): a foto compara com o desenho do .weasel
  const rig = /\[node name="[^"]*" type="(Skeleton2D|Bone2D)"/.test(fs.readFileSync(scene, 'utf8'));
  if (rig && !drawing) { console.log(paint('33', 'a foto da cena com esqueleto compara cada quadro com o desenho: rode a partir do .weasel, como weasel boneco.weasel -o cena.tscn --godot-check --foto')); return true; }
  if (rig) return rigPhoto(g, scene, shownF, drawing);
  const p = await GC.runScenePhoto(g.exe, scene);
  if (p.semSprite) { console.log('a foto: a cena não tem o Sprite das folhas nem um esqueleto (Bone2D): não há o que fotografar'); return true; }
  if (p.erro) { console.log(paint('31', `a foto: ${p.erro}`)); for (const e of p.errs || []) console.log(paint('33', `  o Godot disse: ${e}`)); return false; }
  console.log(`a foto no Godot${p.version ? ` ${p.version}` : ''} (com janela, num projeto temporário): ${p.fotos} quadro${p.fotos === 1 ? '' : 's'}, comparados com os das folhas`);
  // o quadro em meio ponto: com o nó numa posição inteira, o Godot desenha cada ponto entre dois da tela (borrado com o
  // filtro linear, meio ponto para um lado com o de pixel). Vem da exportação, quando o recorte começa num ponto ímpar
  const porMeio = p.diferentes.filter((d) => d.meio), erros = p.diferentes.filter((d) => !d.meio);
  if (p.meio.length) console.log(paint('33', `  aviso: o Sprite fica em meio ponto (o quadro começa em ${p.meio[0]} na foto): com o nó numa posição inteira, o Godot desenha cada ponto entre dois da tela. Com o filtro linear, o quadro sai borrado; com o de pixel, ele pula uma coluna e repete outra${porMeio.length ? ` (${porMeio.length} dos ${p.fotos} quadros saíram assim, diferentes das folhas)` : ''}. Vem da exportação: o recorte começou num ponto ímpar do papel, com -s 0.5`));
  const ruins = new Map();
  for (const d of erros) { const k = d.v ? `${d.anim} (${d.v})` : d.anim; ruins.set(k, (ruins.get(k) || 0) + 1); }
  for (const [k, n] of ruins) console.log(paint('31', `  ${k}: ${n} de ${p.porAnim.get(k).n} quadro${p.porAnim.get(k).n === 1 ? '' : 's'} diferente${n === 1 ? '' : 's'}`));
  for (const d of erros.slice(0, 8)) console.log(paint('31', `  ${d.anim} ${d.f}${d.v ? ` (${d.v})` : ''}: ${d.semQuadro ? 'a folha não tem o quadro que o Godot mostrou' : `${d.n} ponto${d.n === 1 ? '' : 's'} diferente${d.n === 1 ? '' : 's'}, até ${d.worst} de 255, na caixa ${d.box[0]},${d.box[1]} a ${d.box[2]},${d.box[3]} do quadro`}`));
  if (erros.length > 8) console.log(paint('31', `  e mais ${erros.length - 8} quadros diferentes`));
  const dest = path.join(path.dirname(path.resolve(scene)), path.basename(scene).replace(/\.tscn$/i, '') + '_foto.png');
  fs.writeFileSync(dest, p.folha.toBuffer('image/png'));
  const iguais = p.fotos - p.diferentes.length;
  console.log(p.ok ? `${porMeio.length ? `${iguais} dos ${p.fotos} quadros batem com as folhas, e os outros ${porMeio.length} só diferem pelo meio ponto` : `os ${p.fotos} quadros batem com as folhas`} (cada ponto, até ${GC.TOL} de 255); a folha da foto: ${shownF(dest)}` : paint('31', `${erros.length} quadro${erros.length === 1 ? '' : 's'} diferente${erros.length === 1 ? '' : 's'} das folhas; veja ${shownF(dest)} (a foto, o quadro do Weasel e a diferença)`));
  return p.ok;
}

// a foto do TileSet (docs/planos/foto-no-godot.md, etapa 3): cada bloco numa célula de um TileMapLayer, comparado com
// o quadrado dele na folha, e os terrenos pintados com o pincel de terreno, para ver as bordas encaixando
async function tilesetPhoto(g, tres, shownF) {
  const p = await GC.runTilesetPhoto(g.exe, tres);
  if (p.erro) { console.log(paint('31', `a foto: ${p.erro}`)); for (const e of p.errs || []) console.log(paint('33', `  o Godot disse: ${e}`)); return false; }
  console.log(`a foto no Godot${p.version ? ` ${p.version}` : ''} (com janela, num projeto temporário): ${p.blocos} bloco${p.blocos === 1 ? '' : 's'} num TileMapLayer, comparados com os quadrados da folha${p.pinturas.length ? `; ${p.pinturas.length === 1 ? 'o terreno' : `os ${p.pinturas.length} terrenos`} pintado${p.pinturas.length === 1 ? '' : 's'} com o pincel de terreno` : ''}`);
  for (const d of p.diferentes.slice(0, 8)) console.log(paint('31', `  ${d.nome}: ${d.semFolha ? 'não achei a folha do bloco' : `${d.n} ponto${d.n === 1 ? '' : 's'} diferente${d.n === 1 ? '' : 's'}, até ${d.worst} de 255`}`));
  if (p.diferentes.length > 8) console.log(paint('31', `  e mais ${p.diferentes.length - 8} blocos diferentes`));
  for (const t of p.pinturas) if (t.vazias) console.log(paint('33', `  aviso: terreno ${t.terreno}: ${t.vazias} célula${t.vazias === 1 ? '' : 's'} da pintura ficaram sem bloco (o --godot-check diz quais combinações faltam)`));
  const dest = path.join(path.dirname(path.resolve(tres)), path.basename(tres).replace(/\.tres$/i, '') + '_foto.png');
  fs.writeFileSync(dest, p.folha.toBuffer('image/png'));
  console.log(p.ok ? `os ${p.blocos} blocos batem com a folha (cada ponto, até ${GC.TOL} de 255); a folha da foto, com os nomes${p.pinturas.length ? ' e a pintura dos terrenos' : ''}: ${shownF(dest)}` : paint('31', `${p.diferentes.length} bloco${p.diferentes.length === 1 ? '' : 's'} diferente${p.diferentes.length === 1 ? '' : 's'} da folha; veja ${shownF(dest)} (o quadro vermelho marca os diferentes)`));
  return p.ok;
}

// a foto da cena com esqueleto (docs/planos/foto-no-godot.md, etapa 2): cada quadro no Godot contra o quadro que o
// Weasel desenha do .weasel, com a tolerância das peças giradas (GC.RIG_TOL, GC.RIG_LIMITE)
async function rigPhoto(g, scene, shownF, drawing) {
  const p = await GC.runRigPhoto(g.exe, scene, drawing.model, drawing.k);
  if (p.erro) { console.log(paint('31', `a foto: ${p.erro}`)); for (const e of p.errs || []) console.log(paint('33', `  o Godot disse: ${e}`)); return false; }
  console.log(`a foto no Godot${p.version ? ` ${p.version}` : ''} (com janela, num projeto temporário): ${p.fotos} quadro${p.fotos === 1 ? '' : 's'} da cena com esqueleto, comparados com os do desenho`);
  for (const a of p.faltam) console.log(paint('31', `  a animação ${a} não está no AnimationPlayer da cena`));
  const ruins = new Map();
  for (const d of p.diferentes) ruins.set(d.anim, (ruins.get(d.anim) || 0) + 1);
  for (const [k, n] of ruins) console.log(paint('31', `  ${k}: ${n} de ${p.porAnim.get(k).n} quadro${p.porAnim.get(k).n === 1 ? '' : 's'} diferente${n === 1 ? '' : 's'}`));
  for (const d of p.diferentes.slice(0, 8)) console.log(paint('31', `  ${d.anim} ${d.f}: ${d.n} pontos diferentes, na caixa ${d.box[0]},${d.box[1]} a ${d.box[2]},${d.box[3]} do desenho`));
  if (p.diferentes.length > 8) console.log(paint('31', `  e mais ${p.diferentes.length - 8} quadros diferentes`));
  const pior = Math.max(0, ...[...p.porAnim.values()].map((r) => r.pior));
  const dest = path.join(path.dirname(path.resolve(scene)), path.basename(scene).replace(/\.tscn$/i, '') + '_foto.png');
  fs.writeFileSync(dest, p.folha.toBuffer('image/png'));
  console.log(p.ok ? `os ${p.fotos} quadros batem com o desenho (as peças giram no Godot: um ponto pode andar 1 para os lados; no pior quadro, ${pior} ponto${pior === 1 ? '' : 's'} fora, e o limite é ${GC.RIG_LIMITE}); a folha da foto: ${shownF(dest)}` : paint('31', `${p.diferentes.length} quadro${p.diferentes.length === 1 ? '' : 's'} diferente${p.diferentes.length === 1 ? '' : 's'} do desenho; veja ${shownF(dest)} (a foto, o quadro do Weasel e a diferença)`));
  return p.ok;
}

// --reach "maoD=120,300 maoE=80,300": para cada osso, gira o avô e o pai (com S.ik2) para a junta dele chegar ao
// lugar, nas coordenadas do arquivo; o meio dobra para o lado de antes. Devolve o texto da key (avo=dx,dy,giro
// pai=dx,dy,giro …) e diz no terminal a linha pronta e, longe demais, o quanto faltou
function reachKey(model, o) {
  const S = W.scene, M = W.geom.M, an = model.animMap.get(model.extraKeyAnim || o.anim) || model.animMap.get(o.anim);
  if (model.views) usage('--reach faz a conta em 2D, e este desenho tem três vistas (views): gire os ossos com --key e confira as mãos com --joints');
  if (!an) usage(`--reach: a animação "${o.anim}" não existe${model.anims.length ? ` (tem: ${model.anims.slice(0, 8).map((x) => x.name).join(', ')})` : ''}`);
  const f1 = (n) => String(Number(n.toFixed(1))), f3 = (n) => String(Number(n.toFixed(3)));
  const vals = new Map(S.boneLocal(model, an, o.frame)), touched = [], notes = [];
  for (const item of o.reach.split(/\s+/).filter(Boolean)) {
    const mm = /^([A-Za-z_][\w-]*)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(item);
    if (!mm) usage(`--reach "${item}": escreva osso=x,y (o lugar, nas coordenadas do arquivo), como --reach "maoD=120,300"`);
    const C = model.bones.get(mm[1]);
    if (!C) usage(`--reach: o osso "${mm[1]}" não existe (tem: ${[...model.bones.keys()].slice(0, 12).join(', ')}${model.bones.size > 12 ? ', …' : ''})`);
    const B = C.parent ? model.bones.get(C.parent) : null, A = B && B.parent ? model.bones.get(B.parent) : null;
    if (!A) usage(`--reach: ${C.name} precisa de pai e avô (a mão, o cotovelo e o ombro): os dois de cima giram para ele chegar ao lugar`);
    const ik = model.iks.find((k) => [A, B, C].some((x) => k.bones.includes(x.name)));
    if (ik) usage(`--reach: ${C.name} está no ik ${ik.name}, que já gira esses ossos (${ik.target ? `mova o alvo, ${ik.target}` : 'o pé fica no chão'})`);
    const mats = S.matsFrom(model, S.ikVals(model, vals)), at = (b) => M.apply(mats.get(b.name), b.pivot[0], b.pivot[1]);
    const H = at(A), K = at(B), T = at(C), G = [Number(mm[2]), Number(mm[3])];
    const side = (K[0] - H[0]) * (T[1] - H[1]) - (K[1] - H[1]) * (T[0] - H[0]);
    const r = S.ik2(H, K, T, G, side < 0 ? -1 : 1);
    if (!r) usage(`--reach: ${C.name}: um dos ossos não tem tamanho (o pivô dele está no do pai), ou o lugar é o próprio ${A.name}`);
    const sign = (n) => { const q = n ? mats.get(n) : null; return q && M.det(q) < 0 ? -1 : 1; };
    for (const [b, d] of [[A, r.da], [B, r.db]]) {
      const v = (vals.get(b.name) || [0, 0, 0, 1, 1]).slice();
      v[2] += (d * 180) / Math.PI * sign(b.parent);
      vals.set(b.name, v);
      if (!touched.includes(b.name)) touched.push(b.name);
    }
    const L = Math.hypot(K[0] - H[0], K[1] - H[1]) + Math.hypot(T[0] - K[0], T[1] - K[1]), d = Math.hypot(G[0] - H[0], G[1] - H[1]);
    if (d > L + 0.05) notes.push(`${C.name} não alcança ${G.join(',')}: o braço tem ${f1(L)} e o lugar fica a ${f1(d)} de ${A.name}; ficou esticado, a ${f1(d - L)} do lugar`);
  }
  const text = touched.map((n) => { const v = vals.get(n); return `${n}=${[f1(v[0]), f1(v[1]), f1(v[2])].concat(v[3] !== 1 || v[4] !== 1 ? [f3(v[3]), f3(v[4])] : []).join(',')}`; }).join(' ');
  console.error(`--reach: key ${o.frame} ${text}`);
  for (const n of notes) console.error(paint('33', 'aviso') + `: --reach: ${n}`);
  return text;
}

// --joints a,b: onde fica cada osso numa pose, e a distância entre os dois primeiros (docs/planos/acertar-uma-pose.md,
// item 2). O lugar de um osso é o meio das peças dele que aparecem na pose (a mão inteira, e não o pulso); sem peça à
// mostra, a junta dele, e a linha diz "(junta)". Nas coordenadas do arquivo. Uma linha por quadro.
function jointReport(model, anim, frames, names, restPose, restLabel) {
  for (const n of names) if (!model.bones.has(n)) usage(`--joints: o osso "${n}" não existe (tem: ${[...model.bones.keys()].slice(0, 12).join(', ')}${model.bones.size > 12 ? ', …' : ''})`);
  const S = W.scene, n1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const width = Math.max(...frames.map((f) => (restLabel || (anim ? `${anim} quadro ${f}` : 'a pose parada')).length));
  // a conta (o lugar de cada osso, a distância e os braços cruzados) é a do X.jointInfo, a mesma da faixa do editor
  const rest = names.length >= 2 ? X.jointPlaces(model, S.makePose(model, null, 0), names) : null;
  const restSide = rest ? Math.sign(rest[1].p[0] - rest[0].p[0]) : 0;
  for (const f of frames) {
    const pose = restPose || S.makePose(model, anim, f);
    const J = X.jointInfo(model, pose, names, restSide), at = J.at;
    let line = `${(restLabel || (anim ? `${anim} quadro ${f}` : 'a pose parada')).padEnd(width)}:  ${at.map((x) => `${x.n}${x.joint ? ' (junta)' : ''} ${Math.round(x.p[0])},${Math.round(x.p[1])}`).join('  ')}`;
    if (at.length >= 2) {
      const [A, B] = at, dy = J.dy;
      line += `  distância ${n1(J.d)}; ${Math.abs(dy) < 0.5 ? `${B.n} na mesma altura` : `${B.n} ${n1(Math.abs(dy))} ${dy > 0 ? 'abaixo' : 'acima'} de ${A.n}`}`;
      if (J.cross === 'lado') line += `; ${A.n} passou para o outro lado de ${B.n}: os braços se cruzam?`;
      else if (J.cross === 'coluna') line += `; ${A.n} e ${B.n} uma em cima da outra, na mesma coluna: os braços se cruzam?`;
    }
    console.log(line);
  }
}

// folha.png --diff outra.png: duas folhas prontas (as de agora e as de antes, a base e a de uma variante, uma
// exportada por fora), quadro a quadro. A grade vem do JSON ao lado de cada folha (o da TexturePacker/Phaser que o
// -f sheet grava) ou, sem ele, do .tres do Godot; a folha sem nenhum dos dois usa a da outra (o --overlay -f sheet grava
// um JSON só, o da base). Cada quadro é recortado
// de cada folha pelo nome dele, então duas folhas montadas de jeitos diferentes também se comparam. Responde por
// animação, como o --diff de dois .weasel; a caixa fica nas coordenadas do quadro. Sem JSON, compara a imagem inteira.
async function sheetDiff(o) {
  const a = o.input, b = o.diff;
  for (const [k, flag] of [['variant', '--variant'], ['expr', '--expr'], ['anim', '-a'], ['art', '--art']]) if (o[k]) usage(`${flag} vale para um .weasel; duas folhas PNG já estão prontas`);
  if (o.frameSet || o.frames) usage('o --diff de duas folhas compara todos os quadros: tire o --frame e o --frames');
  if (!fs.existsSync(a)) usage(`não achei "${a}"`);
  if (!fs.existsSync(b)) usage(`--diff: não achei "${b}"`);
  if (!TRACE_EXT.includes(path.extname(b).toLowerCase())) usage(`--diff "${b}": uma folha (${a}) se compara com outra folha (.png, .jpg, .webp)`);
  if (o.out && !/\.(png|jpg|jpeg)$/i.test(o.out)) usage('--diff grava a diferença em png ou jpg');
  const read = async (file) => {
    let img;
    try { img = await loadImage(fs.readFileSync(file)); } catch (e) { throw new Fail(`--diff: não consegui ler a imagem "${file}"`, 2); }
    const c = createCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    return { w: img.width, h: img.height, data: c.getContext('2d').getImageData(0, 0, img.width, img.height).data };
  };
  // a grade do .tres do Godot (o SpriteFrames que o -o x.tscn, o --overlay e o -f godot gravam): o region de cada
  // AtlasTexture e, na lista animations, o nome de cada animação e os quadros dela, em ordem. Os quadros ganham os
  // nomes do JSON (golpe_down_00), para uma folha com JSON se comparar com uma com .tres
  // (docs/planos/avisos-do-adesivo.md, item 4)
  const tresGrid = (t) => {
    const text = fs.readFileSync(t, 'utf8');
    const regions = new Map();
    for (const m of text.matchAll(/\[sub_resource type="AtlasTexture" id="([^"]+)"\]([^[]*)/g)) {
      const r = /region = Rect2\(([^)]+)\)/.exec(m[2]);
      if (!r) continue;
      const [x, y, w, h] = r[1].split(',').map((v) => Math.round(Number(v)));
      // a folha apertada (godot pack=tight): o margin diz onde o pedaço fica no quadro e quanto falta; o quadro é
      // montado do tamanho de sempre, com o pedaço no lugar dele
      const mg = /margin = Rect2\(([^)]+)\)/.exec(m[2]);
      if (mg) { const [ox, oy, mw, mh] = mg[1].split(',').map((v) => Math.round(Number(v))); regions.set(m[1], { x: 0, y: 0, w: w + mw, h: h + mh, src: { x, y, w, h }, ox, oy }); }
      else regions.set(m[1], { x, y, w, h });
    }
    const res = text.slice(text.indexOf('[resource]'));
    const frames = [];
    for (const m of res.matchAll(/"frames": \[([\s\S]*?)\],\s*"loop": \w+,\s*"name": &?"([^"]+)"/g)) {
      [...m[1].matchAll(/SubResource\("([^"]+)"\)/g)].forEach((s, i) => {
        const r = regions.get(s[1]);
        if (r) frames.push({ name: `${m[2]}_${String(i).padStart(2, '0')}`, anim: m[2], f: i, r });
      });
    }
    if (!frames.length) throw new Fail(`--diff: "${t}" não tem os quadros de uma folha (os AtlasTexture e a lista animations do SpriteFrames)`, 2);
    return { file: t, frames };
  };
  const grid = (file) => {
    const j = file.replace(/\.[^.]+$/, '.json'), t = file.replace(/\.[^.]+$/, '.tres');
    if (!fs.existsSync(j)) return fs.existsSync(t) ? tresGrid(t) : null;
    let g;
    try { g = JSON.parse(fs.readFileSync(j, 'utf8')); } catch (e) { throw new Fail(`--diff: "${j}" não é um JSON que dê para ler (${e.message})`, 2); }
    if (!g || !g.frames || typeof g.frames !== 'object') throw new Fail(`--diff: "${j}" não tem a lista "frames" de uma folha (o JSON do -f sheet)`, 2);
    // a lista de quadros (objeto ou array), cada um com a animação e o número dele
    const list = Array.isArray(g.frames) ? g.frames.map((x) => [x.filename, x]) : Object.entries(g.frames);
    const tags = (g.meta && g.meta.frameTags) || [];
    const frames = list.map(([name, x], i) => {
      const t = tags.find((t) => i >= t.from && i <= t.to);
      const m = /^(.*?)_?(\d+)$/.exec(String(name).replace(/\.png$/i, ''));
      return { name: String(name), anim: t ? t.name : m ? m[1] : 'pose', f: t ? i - t.from : m ? +m[2] : 0, r: x.frame };
    });
    return { file: j, frames };
  };
  const A = await read(a), B = await read(b), gA = grid(a), gB = grid(b);
  const tol = 0, notes = [];
  if (!gA && !gB) {
    const head = `${a} contra ${b} (sem JSON ao lado: a imagem inteira)`;
    if (A.w !== B.w || A.h !== B.h) { console.log(`${head}: o tamanho é outro, ${B.w}×${B.h} → ${A.w}×${A.h}`); return { code: 0, watched: new Set() }; }
    const D = X.diffImages(B.data, A.data, A.w, A.h, tol);
    if (!D.changed) console.log(`${head}: nada mudou (os ${A.w}×${A.h} pontos são iguais)`);
    else {
      console.log(`${head}: ${diffSay(D, A.w, A.h, { x: 0, y: 0, w: A.w }, 'long').replace(' do arquivo', ' da imagem')}`);
      if (o.out) save(o.out, /\.jpe?g$/i.test(o.out) ? D.canvas.toBuffer('image/jpeg', o.quality / 100) : D.canvas.toBuffer('image/png'), `${A.w}×${A.h}`, o.quiet);
    }
    return { code: 0, watched: new Set() };
  }
  const ga = gA || gB, gb = gB || gA;
  const same = gA && gB ? `cada uma com a grade dela: ${path.basename(gA.file)} e ${path.basename(gB.file)}` : `a grade de ${path.basename((gA || gB).file)}, para as duas`;
  const head = `${a} contra ${b} (${same})`;
  if (!(gA && gB) && (A.w !== B.w || A.h !== B.h)) usage(`${head}: o tamanho é outro, ${B.w}×${B.h} → ${A.w}×${A.h}, e só uma folha tem a grade (o .json ou o .tres); ponha a grade da outra ao lado dela`);
  const byName = new Map(gb.frames.map((x) => [x.name, x]));
  const rows = new Map(), anims = [];
  let frames = 0;
  const inside = (r, img) => { const s = r && (r.src || r); return !!s && s.x >= 0 && s.y >= 0 && s.x + s.w <= img.w && s.y + s.h <= img.h; };
  const crop = (img, r) => {
    const out = new Uint8ClampedArray(r.w * r.h * 4), s = r.src || r, ox = r.src ? r.ox : 0, oy = r.src ? r.oy : 0;
    for (let y = 0; y < s.h; y++) out.set(img.data.subarray(((s.y + y) * img.w + s.x) * 4, ((s.y + y) * img.w + s.x + s.w) * 4), ((oy + y) * r.w + ox) * 4);
    return out;
  };
  for (const fa of ga.frames) {
    if (!anims.includes(fa.anim)) anims.push(fa.anim);
    const fb = byName.get(fa.name);
    if (!fb) { notes.push(`o quadro ${fa.name} (${fa.anim}) só existe em ${a}`); continue; }
    if (!inside(fa.r, A) || !inside(fb.r, B)) throw new Fail(`--diff: o quadro ${fa.name} passa da borda da folha (o JSON é de outra folha?)`, 2);
    if (fa.r.w !== fb.r.w || fa.r.h !== fb.r.h) { notes.push(`o quadro ${fa.name} tem ${fb.r.w}×${fb.r.h} em ${b} e ${fa.r.w}×${fa.r.h} em ${a}: ficou de fora`); continue; }
    frames++;
    const D = X.diffImages(crop(B, fb.r), crop(A, fa.r), fa.r.w, fa.r.h, tol);
    if (!rows.has(fa.anim)) rows.set(fa.anim, { n: 0, changed: [] });
    const row = rows.get(fa.anim);
    row.n++;
    if (D.changed) row.changed.push({ f: fa.f, D, name: fa.name });
  }
  const inA = new Set(ga.frames.map((x) => x.name));
  const only = gb.frames.filter((x) => !inA.has(x.name));
  if (only.length) notes.push(`${only.length === 1 ? `o quadro ${only[0].name} só existe` : `${only.length} quadros só existem`} em ${b}`);
  for (const n of notes.slice(0, 8)) if (!o.quiet) console.error(paint('33', 'aviso') + `: ${n}`);
  if (notes.length > 8 && !o.quiet) console.error(paint('33', 'aviso') + `: e mais ${notes.length - 8} quadros que não se comparam`);
  if (!frames) usage(`${head}: nenhum quadro se compara (outro tamanho ou outro nome em todos): as folhas são de exportações diferentes (o recorte, a escala ou as animações); exporte as duas do mesmo jeito`);
  const changed = [...rows].filter(([, r]) => r.changed.length);
  const nA = rows.size;
  if (!changed.length) { console.log(`${head}: nada mudou ${nA === 1 ? 'na animação' : `nas ${nA} animações`} (${frames} quadros)`); return { code: 0, watched: new Set() }; }
  let total = 0;
  for (const [, r] of changed) for (const c of r.changed) total += c.D.changed;
  console.log(`${head}: ${changed.length} de ${nA} ${nA === 1 ? 'animação' : 'animações'} ${changed.length === 1 ? 'mudou' : 'mudaram'}, ${total} pontos ao todo; a caixa fica no quadro (0,0 é o canto de cima, à esquerda)`);
  for (const [anim, r] of changed) {
    const bx = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    let worst = 0, pts = 0;
    for (const { D } of r.changed) { bx.x0 = Math.min(bx.x0, D.box.x0); bx.y0 = Math.min(bx.y0, D.box.y0); bx.x1 = Math.max(bx.x1, D.box.x1); bx.y1 = Math.max(bx.y1, D.box.y1); worst = Math.max(worst, D.worst); pts += D.changed; }
    console.log(`  ${anim}: ${r.changed.length} de ${r.n} quadros (${frameRuns(r.changed.map((c) => c.f))}), ${pts} pontos, na caixa ${bx.x0},${bx.y0} a ${bx.x1 + 1},${bx.y1 + 1}; maior diferença ${worst}`);
    if (o.out) for (const c of r.changed) save(withSuffix(o.out, `_${anim}_${String(c.f).padStart(3, '0')}`), /\.jpe?g$/i.test(o.out) ? c.D.canvas.toBuffer('image/jpeg', o.quality / 100) : c.D.canvas.toBuffer('image/png'), `${c.D.canvas.width}×${c.D.canvas.height}`, o.quiet);
  }
  return { code: 0, watched: new Set() };
}

// os quadros em trechos: 0, 2, 5–7
const frameRuns = (fs) => {
  const out = [];
  for (let i = 0; i < fs.length;) {
    let j = i;
    while (j + 1 < fs.length && fs[j + 1] === fs[j] + 1) j++;
    out.push(j > i ? `${fs[i]}–${fs[j]}` : String(fs[i]));
    i = j + 1;
  }
  return (fs.length > 1 ? 'quadros ' : 'quadro ') + out.join(', ');
};

// --at: as formas que pintam um ponto (ou que tocam uma caixa), da de cima para a de baixo, com o arquivo e a linha de
// cada uma. A conta é a do clique do editor (W.scene.shapesAt e shapesIn), na pose pedida (-a e --frame, --expr; a
// variante já está no modelo), com meia unidade de folga em volta da borda.
function atReport(model, o) {
  const S = W.scene;
  if (model.film) usage('--at vale para desenhos; num filme, confira o ator no arquivo dele');
  if (o.variant === 'all') usage('--at olha uma variante de cada vez: --variant nome');
  if (o.variant && missingVariant(model, o.variant) !== null) usage(`variante "${missingVariant(model, o.variant)}" não existe${model.variants.length ? ` (tem: ${model.variants.join(', ')})` : ''}`);
  if (o.expr === 'all') usage('--at olha uma expressão de cada vez: --expr nome');
  const anim = pickAnim(model, o.anim, false);
  if (!anim && o.frameSet) usage('--frame precisa de --anim');
  if (anim && o.frame >= model.animMap.get(anim).frames) usage(`--frame ${o.frame} não existe em "${anim}" (quadros 0 a ${model.animMap.get(anim).frames - 1})`);
  let pose = S.makePose(model, anim, o.frame);
  if (o.expr) pose = S.exprPose(model, pose, { from: o.expr, to: o.expr, u: 1 });
  const when = [anim ? `${anim}, quadro ${o.frame}` : 'a pose parada'];
  if (o.variant) when.push(`variante ${o.variant}`);
  if (o.expr) when.push(`expressão ${o.expr}`);
  const src = model.srcLines, main = model.srcMain, layers = model.layers.length > 1;
  const lineName = (i) => { const r = src[i]; return !r ? '?' : r.file === main ? `linha ${r.line + 1}` : `linha ${r.line + 1} de ${r.file}`; };
  const copy = (i) => { const r = src[i]; return r && r.vars && r.vars.size ? [...r.vars].map(([k, v]) => `${k}=${v}`).join(' ') : ''; };
  const describe = (h) => {
    const el = h.el, notes = [];
    if (h.part === 'ink') notes.push('o contorno do inkon=');
    else if (h.edge) notes.push('na borda');
    if (el.use !== undefined) notes.push(`pelo use da ${lineName(el.use)}`);
    const c = copy(el.use !== undefined ? el.use : el.line);
    if (c) notes.push(`no repeat, ${c}`);
    return `  ${lineName(el.line)}: ${el.type}${el.name ? ' ' + el.name : ''}${layers ? `, na camada ${h.layer.name}` : ''}${notes.length ? ` (${notes.join('; ')})` : ''}`;
  };
  const W0 = model.canvas.w, H0 = model.canvas.h, fmt = (v) => String(Math.round(v * 100) / 100);
  for (const p of o.at) {
    let hits, head, out = false;
    if (p.length === 2) {
      const [x, y] = p;
      out = x < 0 || y < 0 || x > W0 || y > H0;
      hits = S.shapesAt(model, pose, x, y, { guides: o.guides, slack: 1 });
      head = `no ponto ${fmt(x)},${fmt(y)}`;
    } else {
      const r = { x0: Math.min(p[0], p[2]), y0: Math.min(p[1], p[3]), x1: Math.max(p[0], p[2]), y1: Math.max(p[1], p[3]) };
      out = r.x1 < 0 || r.y1 < 0 || r.x0 > W0 || r.y0 > H0;
      const inside = (x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
      hits = S.shapesIn(model, pose, inside, (ax, ay, bx, by) => S.segInRect(ax, ay, bx, by, r), { guides: o.guides }).reverse();
      head = `na caixa ${fmt(r.x0)},${fmt(r.y0)} a ${fmt(r.x1)},${fmt(r.y1)} (as formas com um pedaço do contorno nela)`;
    }
    console.log(`${head}, ${when.join(', ')}${hits.length ? ', de cima para baixo' : ''}:`);
    if (out) console.log(`  (fora do canvas, que vai de 0,0 a ${W0},${H0}: o que está aqui não aparece na imagem)`);
    if (!hits.length) console.log(out ? '  nenhuma forma' : p.length === 2 ? '  nenhuma forma: só o fundo do canvas' : '  nenhuma forma (uma forma maior que a caixa, sem borda nela, não conta)');
    for (const h of hits) console.log(describe(h));
  }
}

// --simplify: o Simplificar do editor em todas as linhas shape, stroke e line do arquivo (não nos include), e um
// .weasel novo. As formas usadas na troca de forma (x.shape=, shape=x, mouth) ficam como estão (sem --force), porque
// com outro número de pontos a troca deixa de ir ponto a ponto.
function simplifyFile(o, source, nErr, parseText, watched) {
  if (nErr && !o.force) {
    console.error(`weasel: ${nErr} erro(s); nada foi simplificado (corrija antes, ou use --force).`);
    return { code: 1, watched };
  }
  const out = o.out || (o.input && o.input !== '-' ? path.join(path.dirname(o.input), source.base + '_simple.weasel') : null);
  if (out && !/\.weasel$/i.test(out)) usage('--simplify grava código: use -o arquivo.weasel');
  if (out && o.input && o.input !== '-' && path.resolve(out) === path.resolve(o.input) && !o.force) usage('--simplify não grava em cima do arquivo de entrada: use outro nome no -o (ou --force)');
  const lines = source.src.split('\n'), log = (s) => { if (!o.quiet) console.error(s); };
  let n = 0, before = 0, after = 0;
  lines.forEach((t, i) => {
    const cr = t.endsWith('\r'), text = cr ? t.slice(0, -1) : t;
    const w = W.lang.splitLine(text).words;
    if (!w[0] || !['shape', 'stroke', 'line'].includes(w[0].text)) return;
    const what = `linha ${i + 1} ${w[0].text}${w[1] && !w[1].text.includes('=') ? ' ' + w[1].text : ''}`;
    const r = W.simplify.line(text, o.simplify);
    if (r.why) { if (!r.minor) log(paint('33', `${what}: ${r.why}`)); return; }
    if (r.after >= r.before) return;
    const name = w[1] ? w[1].text : '', uses = name ? W.simplify.uses(source.src, name) : [];
    if (uses.length && !o.force) { log(paint('33', `${what}: ficou como está, porque a troca de forma usa ela (linha ${uses.map((u) => u + 1).join(', ')}); --force simplifica mesmo assim`)); return; }
    lines[i] = r.text + (cr ? '\r' : '');
    n++;
    before += r.before;
    after += r.after;
    log(`${what}: ${r.before} → ${r.after} pontos${r.corners.length ? ` (${r.corners.length} canto${r.corners.length > 1 ? 's' : ''} com !)` : ''}`);
  });
  const text = lines.join('\n');
  // confere: o código novo não pode ter erros que o de antes não tinha
  const e2 = parseText(text).errors.filter((e) => e.level === 'error').length;
  if (e2 > nErr) throw new Fail('o código simplificado ficou com erros; nada foi gravado (isto é um defeito do Weasel: avise)', 3);
  log(n ? `${n} forma${n > 1 ? 's' : ''}: ${before} → ${after} pontos (tolerância ${o.simplify} px)` : `nada para tirar com a tolerância ${o.simplify} px`);
  if (out) save(out, Buffer.from(text, 'utf8'), 'código simplificado', o.quiet);
  else process.stdout.write(text);
  return { code: 0, watched };
}

// --overlay: a folha (ou a cena do Godot por quadros) do desenho sem variante e, para cada variante (todas, ou a do
// --variant), um adesivo: a folha só com os pontos que ela muda, na mesma grade (X.overlayCanvas). O recorte junta o
// de todas, para tudo caber na mesma grade. Na cena (.tscn), cada adesivo é um AnimatedSprite2D escondido
// (Adesivo_nome), com as mesmas pistas do Sprite; no jogo, variante("nome", true) liga.
// O resto de um adesivo (docs/planos/avisos-do-adesivo.md). B, O e V em RGBA, w×h: a base, o adesivo como fica no
// PNG (lido de volta do canvas) e a variante. Em cada ponto, a diferença entre o adesivo pintado por cima da base e a
// variante (a maior entre as três cores e a transparência). pts: os pontos com mais de 2; worst: a maior; extra: a
// transparência a mais (onde a variante apaga). seen: os grupos de pontos vizinhos (os 8 lados) que passam de 24 e em
// que o que passa de 24, somado, chega a um ponto inteiro (255): esses se veem. Medido no soldado do ZombieEscapeRoom e
// no boneco do teste: o que não se vê fica abaixo de 0,4 ponto; o que se vê, acima de 12.
const REST_LIMIT = 24;
function restOf(B, O, V, w, h) {
  const E = new Float32Array(w * h);
  let pts = 0, worst = 0, extra = 0;
  for (let p = 0, i = 0; p < w * h; p++, i += 4) {
    if (!O[i + 3] && B[i] === V[i] && B[i + 1] === V[i + 1] && B[i + 2] === V[i + 2] && B[i + 3] === V[i + 3]) continue;
    const a = O[i + 3] / 255, b = B[i + 3] / 255, ra = a + b * (1 - a);
    let e = Math.abs(ra * 255 - V[i + 3]);
    if (V[i + 3]) for (let k = 0; k < 3; k++) { const c = ra ? (O[i + k] * a + B[i + k] * b * (1 - a)) / ra : 0; e = Math.max(e, Math.abs(c - V[i + k])); }
    E[p] = e;
    if (e > 2) pts++;
    if (e > worst) worst = e;
    if (ra * 255 - V[i + 3] > extra) extra = ra * 255 - V[i + 3];
  }
  const seen = [], done = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    if (E[p] <= REST_LIMIT || done[p]) continue;
    const st = [p], g = { mass: 0, worst: 0, x0: Infinity, y0: Infinity, x1: -1, y1: -1 };
    done[p] = 1;
    while (st.length) {
      const q = st.pop(), x = q % w, y = (q - x) / w;
      g.mass += E[q] - REST_LIMIT;
      g.worst = Math.max(g.worst, E[q]);
      if (x < g.x0) g.x0 = x;
      if (x > g.x1) g.x1 = x;
      if (y < g.y0) g.y0 = y;
      if (y > g.y1) g.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, r = ny * w + nx;
        if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h && E[r] > REST_LIMIT && !done[r]) { done[r] = 1; st.push(r); }
      }
    }
    if (g.mass >= 255) seen.push(g);
  }
  return { pts, worst: Math.round(worst), extra: Math.round(extra), seen };
}
// o mesmo, com três folhas (canvas) do mesmo tamanho
function restOfSheets(base, over, vari) {
  const w = base.width, h = base.height, px = (cv) => cv.getContext('2d').getImageData(0, 0, w, h).data;
  return restOf(px(base), px(over), px(vari), w, h);
}
// onde ficam as manchas que se veem: as animações e os quadros, e a caixa da maior (nas coordenadas do quadro)
function restWhere(R, sheet) {
  const cellOf = (x, y) => sheet.cells.find((c) => x >= c.x && x < c.x + sheet.fw && y >= c.y && y < c.y + sheet.fh);
  const by = new Map();
  for (const g of R.seen) {
    const c = cellOf(g.x0, g.y0), k = c ? c.name || 'pose' : '?';
    if (!by.has(k)) by.set(k, new Set());
    if (c) by.get(k).add(c.f);
  }
  const parts = [...by].map(([k, fs]) => `${k} (${frameRuns([...fs].sort((p, q) => p - q))})`);
  const big = R.seen.reduce((p, q) => (q.mass > p.mass ? q : p)), c = cellOf(big.x0, big.y0);
  const box = c ? `; a maior em ${c.name || 'pose'}, quadro ${c.f}, na caixa ${big.x0 - c.x},${big.y0 - c.y} a ${big.x1 + 1 - c.x},${big.y1 + 1 - c.y} do quadro` : '';
  return `em ${parts.slice(0, 4).join(', ')}${parts.length > 4 ? ` e mais ${parts.length - 4} animações` : ''}${box}`;
}

async function overlayExport(o, format, source, parse) {
  if (!['tscn', 'godot', 'sheet', 'png'].includes(format)) usage('--overlay sai na folha (-f sheet, ou -o x.png) e no Godot (-o x.tscn, ou -f godot)');
  const base = parse(null);
  if (!base.variants.length) usage('--overlay precisa de variantes (variant): o adesivo é o que cada uma muda');
  if (o.variant && o.variant !== 'all' && missingVariant(base, o.variant) !== null) usage(`variante "${missingVariant(base, o.variant)}" não existe (tem: ${base.variants.join(', ')})`);
  if (format === 'tscn' && (o.rig === true || (o.rig !== false && base.godot && base.godot.rig === 'bones'))) usage('--overlay vale na cena por quadros; com esqueleto (rig=bones), use --no-rig');
  if (base.tileset) usage('--overlay não vale num tileset');
  if (format === 'png' && o.frames) usage('use --overlay ou --frames, não os dois');
  const names = pickAnims(base, o.anim);
  // a variante com a palavra sheet (variant apagada sheet …) sai como folha inteira, não como adesivo: no Godot, o
  // variante() troca a folha do Sprite. Numa soma (a+b), basta uma das partes ter a palavra
  const vs = (o.variant && o.variant !== 'all' ? [o.variant] : base.variants).map((v) => ({ name: v, model: parse(v), sheet: v.split('+').some((n) => base.variantSheets.has(n)) }));
  // o recorte de todas juntas (a base e as variantes), para a grade ser a mesma
  const trim = format === 'tscn' ? true : o.trim;
  let rect = null;
  const items = [{ variant: null, model: base, normal: format === 'tscn' && o.normal !== false }, ...vs.map((v) => ({ variant: v.name, model: v.model, normal: format === 'tscn' && v.sheet && o.normal !== false }))];
  const pool = sheetPool(o, source, items, names), clear = format === 'tscn' || o.transparent;
  const tick = async (name, p) => { const t = performance.now(), r = await p; if (o.times) o.times.set(name, (o.times.get(name) || 0) + performance.now() - t); return r; };
  const paintAll = async (v) => { if (pool) await tick('pintar os quadros' + (pool.broken() ? '' : ` (${pool.count} threads)`), pool.paint(v, rect || { x: 0, y: 0, w: base.canvas.w, h: base.canvas.h }, clear)); };
  try {
  if (trim) {
    const boxes = pool ? await tick('achar o recorte', pool.rects()) : null;
    for (const [i, m] of items.map((it) => it.model).entries()) {
      const r = boxes ? boxes[i] : X.timed(o.times, 'achar o recorte', () => X.contentRect(m, names, o.margin));
      if (!rect) { rect = r; continue; }
      const x1 = Math.max(rect.x + rect.w, r.x + r.w), y1 = Math.max(rect.y + rect.h, r.y + r.h);
      rect = { x: Math.min(rect.x, r.x), y: Math.min(rect.y, r.y) };
      rect.w = x1 - rect.x;
      rect.h = y1 - rect.y;
    }
  }
  // a linha de cada adesivo e a conferência: o adesivo, como fica no PNG, pintado por cima da base, dá a variante? O
  // resto se vê? (restOf: os grupos de pontos vizinhos que passam de 24 de 255; um grupo se vê quando o que passa de 24
  // soma um ponto inteiro; o resto são pontos de borda, do antialias, que não se veem). Só o que se vê vira aviso, com
  // as animações e os quadros (docs/planos/avisos-do-adesivo.md)
  const say = (r, v, ov, R) => {
    const head = `${r.canvas.width}×${r.canvas.height}, `;
    if (v.sheet) return `${head}folha inteira da variante ${v.name} (sheet): ${ov.changed} pontos mudam da base`;
    const tail = !R.pts ? 'por cima da base, dá a variante'
      : !R.seen.length ? `por cima da base, ${R.pts} pontos de borda, até ${R.worst}: não se vê`
        : `por cima da base, ${R.pts} pontos ficam diferentes da variante, ${R.seen.length} mancha${R.seen.length === 1 ? '' : 's'} que se ve${R.seen.length === 1 ? '' : 'em'}`;
    return `${head}adesivo da variante ${v.name}: ${ov.changed} pontos mudam; ${tail}`;
  };
  const check = (v, R, sheet) => {
    if (v.sheet || !R.seen.length || o.quiet) return;
    const word = v.name.includes('+') ? `a palavra sheet na linha de uma das variantes (${v.name.split('+').join(', ')})` : `a palavra sheet na linha dela (variant ${v.name} sheet …)`;
    console.error(paint('33', 'aviso') + `: o adesivo da variante ${v.name} não dá a variante por cima da base: ${R.seen.length} mancha${R.seen.length === 1 ? '' : 's'} que se ve${R.seen.length === 1 ? '' : 'em'}, ${restWhere(R, sheet)} (até ${R.worst} de 255${R.extra > 2 ? `; até ${R.extra} de transparência a mais, onde a variante apaga alguma coisa da base, e o adesivo só pinta por cima` : ''}). Para ela, use a folha inteira: ponha ${word}, e o --overlay grava a folha dela no lugar do adesivo`);
  };
  // os adesivos que se cruzam (mudam os mesmos pontos): ligados juntos, o jogo pinta um por cima do outro (ou por cima
  // da folha inteira, sheet), e cada um foi feito contra a base sozinha. Nos quadros em que eles se cruzam, a soma como
  // o jogo mostra é comparada com a soma desenhada (a+b, de baixo para cima); só o que se vê vira aviso
  const made = [];
  // transparent: o fundo da folha (no -f sheet e no -f godot sem --transparent, a folha sai com o fundo do canvas, e a
  // soma desenhada também tem de sair com ele; a cena .tscn é sempre transparente)
  const combos = (list, sheet, baseCanvas, transparent = true) => {
    if (list.length < 2 || o.quiet) return;
    const w = sheet.canvas.width, h = sheet.canvas.height, fw = sheet.fw, fh = sheet.fh;
    const px = (cv) => cv.getContext('2d').getImageData(0, 0, w, h).data;
    const B = px(baseCanvas);
    for (const x of list) { x.O = px(x.over); x.F = x.sheet ? px(x.full) : null; }
    const seenRows = [], quiet = [], G0 = base.variantGroups;
    let same = 0;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.sheet && b.sheet) continue; // duas folhas inteiras: o Sprite mostra uma de cada vez
      // o mesmo grupo (variant … one-of=grupo): o jogo liga uma de cada vez
      if (G0.has(a.name) && G0.get(a.name) === G0.get(b.name)) { same++; continue; }
      const cells = sheet.cells.filter((c) => {
        for (let y = c.y; y < c.y + fh; y++) for (let x = c.x; x < c.x + fw; x++) { const p = (y * w + x) * 4 + 3; if (a.O[p] && b.O[p]) return true; }
        return false;
      });
      if (!cells.length) continue;
      // de baixo para cima: a folha inteira (ou a base) e os adesivos na ordem dos nós
      const low = a.sheet ? a : b.sheet ? b : null, ups = [a, b].filter((x) => !x.sheet);
      const sumName = [...(low ? [low] : []), ...ups].map((x) => x.name).join('+');
      let model;
      try { model = parse(sumName); } catch (e) { continue; }
      const G = new Uint8ClampedArray(fw * fh * 4), T = new Uint8ClampedArray(fw * fh * 4), C = new Uint8ClampedArray(fw * fh * 4);
      const acc = { pts: 0, worst: 0, extra: 0, seen: [] };
      for (const c of cells) {
        // a soma como o jogo mostra, só neste quadro
        for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
          const p = ((c.y + y) * w + c.x + x) * 4, q = (y * fw + x) * 4, S0 = low ? low.F : B;
          let ra = S0[p + 3] / 255, r = S0[p] * ra, g = S0[p + 1] * ra, bl = S0[p + 2] * ra;
          for (const u of ups) { const oa = u.O[p + 3] / 255; r = u.O[p] * oa + r * (1 - oa); g = u.O[p + 1] * oa + g * (1 - oa); bl = u.O[p + 2] * oa + bl * (1 - oa); ra = oa + ra * (1 - oa); }
          G[q] = ra ? r / ra : 0; G[q + 1] = ra ? g / ra : 0; G[q + 2] = ra ? bl / ra : 0; G[q + 3] = ra * 255;
        }
        const cv = W.scene.renderImage(model, W.scene.makePose(model, c.name, c.f), { scale: sheet.scale, rect: sheet.rect, transparent, screen: false });
        T.set(cv.getContext('2d').getImageData(0, 0, fw, fh).data);
        C.fill(0); // sem base: G já é a soma
        const R = restOf(C, G, T, fw, fh, true);
        acc.pts += R.pts; acc.worst = Math.max(acc.worst, R.worst); acc.extra = Math.max(acc.extra, R.extra);
        for (const s of R.seen) acc.seen.push(Object.assign(s, { x0: s.x0 + c.x, y0: s.y0 + c.y, x1: s.x1 + c.x, y1: s.y1 + c.y }));
      }
      const label = `${ups.map((x) => x.name).join(' e ')} por cima ${low ? `da folha ${low.name}` : 'da base'}`;
      if (acc.seen.length) seenRows.push(`  ${label}: ${acc.pts} pontos diferentes da soma (${sumName}), ${acc.seen.length} mancha${acc.seen.length === 1 ? '' : 's'} que se ve${acc.seen.length === 1 ? '' : 'em'}, ${restWhere(acc, sheet)}, até ${acc.worst} de 255`);
      else quiet.push(`${label}: ${acc.pts ? `${acc.pts} pontos de borda, até ${acc.worst}` : 'igual à soma'}`);
    }
    if (seenRows.length) {
      console.error(paint('33', 'aviso') + ': estes adesivos, ligados juntos no jogo, não dão a soma das variantes (cada um foi feito contra a base sozinha):');
      for (const l of seenRows) console.error(l);
      console.error('  para uma combinação que o jogo liga junto, faça o adesivo dela (--overlay --variant a+b) ou ponha sheet na variante de baixo');
    }
    if (quiet.length) console.log(`${quiet.length === 1 ? `o${seenRows.length ? ' outro' : ''} par` : `os ${quiet.length}${seenRows.length ? ' outros' : ''} pares`} de adesivos que se cruzam ${quiet.length === 1 ? 'dá' : 'dão'} a soma das variantes, ligados juntos (o que muda não se vê): ${quiet.slice(0, 3).join('; ')}${quiet.length > 3 ? `; e mais ${quiet.length - 3}` : ''}`);
    if (same) console.log(`${same} par${same === 1 ? '' : 'es'} de variantes do mesmo grupo (one-of=) ficou de fora da conferência: o jogo liga uma de cada vez`.replace('pares de variantes do mesmo grupo (one-of=) ficou', 'pares de variantes do mesmo grupo (one-of=) ficaram'));
  };
  if (format === 'tscn') {
    const out = o.out || `${source.base}.tscn`, dir = path.dirname(out), b = path.basename(out).replace(/\.[^.]+$/, '');
    const normal = o.normal === null ? true : o.normal;
    const common = { scale: o.scale, mirror: o.mirror, padding: o.padding, layout: o.layout, cols: o.cols, margin: o.margin, names, rect, times: o.times };
    const sceneSay = () => {
      const ad = vs.filter((v) => !v.sheet), fo = vs.filter((v) => v.sheet), parts = [];
      if (ad.length) parts.push(`${ad.length} adesivo${ad.length === 1 ? '' : 's'} (${ad.map((v) => `Adesivo_${v.name}`).join(', ')})`);
      if (fo.length) parts.push(`${fo.length === 1 ? 'a folha' : 'as folhas'} de ${fo.map((v) => v.name).join(', ')}, que o variante() troca no Sprite`);
      return `cena do Godot 4, com ${parts.join(' e ')}`;
    };
    let pkg;
    await paintAll(0);
    try {
      pkg = W.godot.packageFiles(base, Object.assign({ base: b, normal, overlays: vs.map((v) => ({ name: v.name, framesPath: `${b}_${v.name}.tres`, sheet: v.sheet })) }, common));
    } catch (e) { usage(e.message); }
    if (pool) pool.drop(0);
    const bufs = await encodeAll(pkg.files, o.times);
    const textures = pkg.files.filter((f) => f.canvas).map((f) => f.canvas);
    // pack=tight: cada folha (a base, os adesivos e as folhas inteiras) sai apertada, com os pedaços de cada quadro
    const T0 = pkg.tight, packSay = (T) => (T ? `, recortados em ${T.pieces.length} pedaço${T.pieces.length === 1 ? '' : 's'} (pack=tight)` : '');
    pkg.files.forEach((f, i) => save(path.join(dir, f.name), bufs[i], f.canvas ? `${f.canvas.width}×${f.canvas.height}${/_normal\.png$/.test(f.name) ? ', normal map' : `, ${pkg.sheet.frames} quadros de ${pkg.sheet.fw}×${pkg.sheet.fh}${packSay(T0)}`}` : f.name.endsWith('.tscn') ? sceneSay() : f.name.endsWith('.gd') ? 'ajudante do AnimationPlayer' : 'SpriteFrames do Godot 4', o.quiet));
    for (const [i, v] of vs.entries()) {
      await paintAll(i + 1);
      // a grade de sempre, para as contas (o adesivo, o resto e as combinações); a folha apertada sai depois
      const pv = W.godot.packageFiles(v.model, Object.assign({ base: `${b}_${v.name}`, normal: v.sheet && normal, scene: false, pack: 'grid' }, common));
      if (pool) pool.drop(i + 1);
      const r = pv.sheet, ov = X.timed(o.times, 'separar os adesivos', () => X.overlayCanvas(pkg.sheet.canvas, r.canvas));
      const R = v.sheet ? null : X.timed(o.times, 'conferir os adesivos', () => restOfSheets(pkg.sheet.canvas, ov.canvas, r.canvas));
      const nf = pv.files.find((f) => /_normal\.png$/.test(f.name));
      const own = v.sheet ? r.canvas : ov.canvas;
      const T = T0 ? X.timed(o.times, 'apertar a folha (pack=tight)', () => W.godot.tightPack(r, nf ? [own, nf.canvas] : [own])) : null;
      const png = T ? T.canvases[0] : own;
      save(path.join(dir, `${b}_${v.name}.png`), await png.encode('png'), say(r, v, ov, R).replace(/^\d+×\d+, /, `${png.width}×${png.height}${packSay(T)}, `), o.quiet);
      textures.push(png);
      if (R) check(v, R, pkg.sheet);
      made.push({ name: v.name, sheet: v.sheet, over: ov.canvas, full: r.canvas });
      const text = T ? W.godot.spriteFramesText(v.model, r, `${b}_${v.name}.png`, nf ? nf.name : null, T) : pv.files.find((f) => f.name.endsWith('.tres')).text;
      save(path.join(dir, `${b}_${v.name}.tres`), Buffer.from(text), `SpriteFrames ${v.sheet ? 'da folha' : 'do adesivo'} ${v.name}`, o.quiet);
      // a folha inteira leva o normal map dela, como a da base (o adesivo não tem: a luz vem do Sprite)
      if (nf) { const nc = T ? T.canvases[1] : nf.canvas; save(path.join(dir, nf.name), await nc.encode('png'), `${nc.width}×${nc.height}, normal map da folha ${v.name}`, o.quiet); textures.push(nc); }
    }
    X.timed(o.times, 'conferir os adesivos', () => combos(made, pkg.sheet, pkg.sheet.canvas));
    vramReport(textures, o);
    return;
  }
  // a folha (PNG + JSON) ou o Godot (PNG + .tres): a da base e um adesivo por variante, com o mesmo JSON (a grade)
  const tag = animsTag(base, o.anim, names);
  const pngFile = (o.out || `${source.base}_${tag}.png`).replace(/\.(zip|json|png|tres)$/i, '') + '.png';
  if (/\.zip$/i.test(o.out || '')) usage('--overlay grava os arquivos soltos: use -o x.png');
  const opts = { scale: o.scale, transparent: o.transparent, trim, margin: o.margin, layout: o.layout, cols: o.cols, padding: o.padding, rect, imageName: path.basename(pngFile) };
  opts.times = o.times;
  await paintAll(0);
  const r = X.sheetCanvas(base, names, opts);
  if (pool) pool.drop(0);
  // godot pack=tight (no -f godot): cada folha sai apertada, com o .tres dela
  const tight = format === 'godot' && base.godot && base.godot.pack === 'tight';
  const packSay = (T) => (T ? `, recortados em ${T.pieces.length} pedaço${T.pieces.length === 1 ? '' : 's'} (pack=tight)` : '');
  const T0 = tight ? W.godot.tightPack(r, [r.canvas]) : null, img0 = T0 ? T0.canvases[0] : r.canvas, textures = [img0];
  save(pngFile, await img0.encode('png'), `${img0.width}×${img0.height}, ${r.frames} quadros de ${r.fw}×${r.fh}${packSay(T0)} (sem variante)`, o.quiet);
  const side = format === 'godot'
    ? { name: opts.imageName.replace(/\.png$/i, '.tres'), data: Buffer.from(W.godot.spriteFramesText(base, r, opts.imageName, undefined, T0)), what: 'SpriteFrames do Godot 4' }
    : { name: opts.imageName.replace(/\.png$/i, '.json'), data: Buffer.from(r.json), what: 'JSON (TexturePacker/Phaser), o mesmo para os adesivos' };
  save(path.join(path.dirname(pngFile), side.name), side.data, side.what, o.quiet);
  for (const [i, v] of vs.entries()) {
    await paintAll(i + 1);
    const name = opts.imageName.replace(/\.png$/i, `_${v.name}.png`);
    const rv = X.sheetCanvas(v.model, names, Object.assign({}, opts, { imageName: name }));
    if (pool) pool.drop(i + 1);
    const ov = X.overlayCanvas(r.canvas, rv.canvas);
    const R = v.sheet ? null : restOfSheets(r.canvas, ov.canvas, rv.canvas);
    const own = v.sheet ? rv.canvas : ov.canvas, T = tight ? W.godot.tightPack(rv, [own]) : null, img = T ? T.canvases[0] : own;
    save(path.join(path.dirname(pngFile), name), await img.encode('png'), say(rv, v, ov, R).replace(/^\d+×\d+, /, `${img.width}×${img.height}${packSay(T)}, `), o.quiet);
    textures.push(img);
    if (R) check(v, R, r);
    made.push({ name: v.name, sheet: v.sheet, over: ov.canvas, full: rv.canvas });
    if (format === 'godot') save(path.join(path.dirname(pngFile), name.replace(/\.png$/i, '.tres')), Buffer.from(W.godot.spriteFramesText(v.model, rv, name, undefined, T)), `SpriteFrames ${v.sheet ? 'da folha' : 'do adesivo'} ${v.name}`, o.quiet);
  }
  X.timed(o.times, 'conferir os adesivos', () => combos(made, r, r.canvas, opts.transparent));
  vramReport(textures, o);
  } finally { if (pool) pool.close(); }
}

// --move dx,dy: o desenho inteiro dx pixels para a direita e dy para baixo, num .weasel novo (js/move.js). O canvas não
// muda. Confere que o código novo não ganhou erros, e avisa do que não anda: o include que desenha (as formas dele
// ficam no lugar) e o que fica preso ao papel (a textura dos pattern e dos estilos de art, a grade da pixel art).
function moveFile(o, source, nErr, model, parseText, watched) {
  if (o.simplify !== null) usage('use --move ou --simplify, não os dois');
  if (model.film) usage('--move vale para desenhos; num filme, mude a posição dos atores (actor … x,y)');
  if (model.tileset) usage('--move não vale num tileset: cada bloco já tem o lugar dele na grade');
  if (nErr && !o.force) {
    console.error(`weasel: ${nErr} erro(s); nada foi movido (corrija antes, ou use --force).`);
    return { code: 1, watched };
  }
  const [dx, dy] = o.move;
  const out = o.out || (o.input && o.input !== '-' ? path.join(path.dirname(o.input), source.base + '_movido.weasel') : null);
  if (out && !/\.weasel$/i.test(out)) usage('--move grava código: use -o arquivo.weasel');
  if (out && o.input && o.input !== '-' && path.resolve(out) === path.resolve(o.input) && !o.force) usage('--move não grava em cima do arquivo de entrada: use outro nome no -o (ou --force)');
  const log = (t) => { if (!o.quiet) console.error(t); };
  const r = W.move.text(source.src, dx, dy, model.canvas);
  for (const w of r.warns) log(paint('33', `aviso: linha ${w.line + 1}: ${w.msg}`));
  // o include que desenha alguma coisa fora de um def: o que vem dele não anda
  const main = model.srcMain, L = model.srcLines || [];
  for (const inc of r.includes) {
    const from = (x) => { const q = L[x.line]; return q && q.file !== main && q.file.replace(/\\/g, '/').endsWith(inc.file.replace(/^\.\//, '')); };
    const draws = model.elements.some((el) => el.use === undefined && !el.vclone && from(el)) || [...model.bones.values()].some(from);
    if (draws) log(paint('33', `aviso: linha ${inc.line + 1}: o include "${inc.file}" desenha, e o que vem dele fica no lugar; mova lá também (weasel ${inc.file} --move ${dx},${dy})`));
  }
  if (model.art && model.art.style === 'pixel' && model.art.size > 1 && (dx % model.art.size || dy % model.art.size)) log(paint('33', `aviso: a pixel art tem blocos de ${model.art.size} pixels, presos ao papel: com um --move que não é de ${model.art.size} em ${model.art.size}, os blocos caem em outro lugar e o desenho muda um pouco`));
  else if (model.art && model.art.style !== 'pixel') log(paint('33', `aviso: a textura do art ${model.art.style} fica presa ao papel: o desenho anda, e a textura muda um pouco por cima dele`));
  if (model.patterns.size) log(paint('33', 'aviso: a textura dos pattern fica presa ao papel: as formas andam, e a textura dentro delas muda de lugar'));
  const text = r.text;
  const e2 = parseText(text).errors.filter((e) => e.level === 'error').length;
  if (e2 > nErr) throw new Fail('o código movido ficou com erros; nada foi gravado (isto é um defeito do Weasel: avise)', 3);
  log(`${r.lines} linha${r.lines === 1 ? '' : 's'} mudaram: o desenho andou ${dx},${dy}; o canvas continua ${model.canvas.w}×${model.canvas.h} (para aumentar o papel, mude a linha canvas)`);
  if (out) save(out, Buffer.from(text, 'utf8'), 'código movido', o.quiet);
  else process.stdout.write(text);
  return { code: 0, watched };
}

// Traçado de imagem (docs/planos/tracado-de-imagem.md): a entrada é uma imagem, e sai um .weasel com o desenho
// (js/trace.js). O arquivo leva a imagem como ref escondida, para comparar no editor.
const TRACE_EXT = ['.png', '.jpg', '.jpeg', '.webp'];
async function traceImage(o) {
  const src = o.input, watched = new Set([path.resolve(src)]);
  const base = path.basename(src, path.extname(src));
  const out = o.out || path.join(path.dirname(src), base + '.weasel');
  if (!/\.weasel$/i.test(out)) usage(`o traçado de uma imagem grava código: use -o ${path.basename(out, path.extname(out))}.weasel`);
  // não grava em cima de um arquivo que já existe (pode ser um desenho feito à mão); no --watch, o seu mesmo pode
  if (fs.existsSync(out) && !o.force && o.tracedOut !== path.resolve(out)) usage(`${out} já existe: use outro nome no -o (ou --force para gravar por cima)`);
  if (o.bone && o.bones) usage('use --bone (um osso) OU --bones (vários), não os dois');
  if (!fs.existsSync(src)) throw new Fail(`não achei a imagem "${src}"`, 1);
  let img;
  try { img = await loadImage(fs.readFileSync(src)); } catch (e) { throw new Fail(`não consegui ler a imagem "${src}"`, 1); }
  const w = Math.max(1, Math.round(img.width * o.scale)), h = Math.max(1, Math.round(img.height * o.scale));
  const log = (s) => { if (!o.quiet) console.error(s); };
  if (w * h > 4e6) log(paint('33', `imagem grande (${w}×${h}, ${(w * h / 1e6).toFixed(1)} Mpx): o traçado pode levar minutos e o arquivo passar de 1 MB; -s 0.5 reduz a imagem antes de traçar`));
  const cv = createCanvas(w, h);
  const cx = cv.getContext('2d');
  // em 1:1 a imagem entra sem reamostrar (com tamanho e suavização, o canvas filtra os pixels mesmo sem mudar a escala)
  if (w === img.width && h === img.height) cx.drawImage(img, 0, 0);
  else { cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, w, h); }
  const opts = {};
  if (o.colors !== null) opts.colors = o.colors;
  if (o.tol !== null) opts.tol = o.tol;
  if (o.noBg) opts.noBg = true;
  let res;
  try { res = W.trace.trace(cx.getImageData(0, 0, w, h), opts); } catch (e) { throw new Fail(e.message, 1); }
  const used = [o.colors !== null && `--colors ${o.colors}`, o.tol !== null && `--tol ${o.tol}`, o.blur && `--blur ${o.blur}`, o.noBg && '--no-bg', o.scale !== 1 && `-s ${o.scale}`,
    o.outScale !== null && `--out-scale ${o.outScale}`, o.prefix && `--prefix ${o.prefix}`, o.bone && `--bone ${o.bone}`, o.bones && `--bones ${o.bones.join(',')}`].filter(Boolean);
  const rel = path.relative(path.dirname(path.resolve(out)), path.resolve(src)).split(path.sep).join('/');
  const st = res.stats, pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // --out-scale: traça no tamanho da imagem e grava os pontos (e o canvas, a ref e o blur) na escala pedida; --prefix:
  // os nomes da palette, dos degradês e dos buracos com o prefixo; --bone/--bones: o osso em todas as formas
  const k = o.outScale || 1, p = o.prefix, n2 = (v) => +(v * k).toFixed(2);
  const how = {
    map: k !== 1 ? (x, y) => [x * k, y * k] : null,
    color: p ? (j) => `${p}_color${j + 1}` : undefined,
    gradient: p ? (n) => `${p}_gradient${n}` : undefined,
    hole: p ? (n) => `_${p}_hole${n}` : undefined,
    attrs: o.bone ? ` bone=${o.bone}` : o.bones ? ` bones=${o.bones.join(',')}` : '',
  };
  const W2 = Math.max(1, Math.round(w * k)), H2 = Math.max(1, Math.round(h * k)), sc = +(o.scale * k).toFixed(4);
  // o osso só existe no personagem: aqui vão ossos de mentira, para o arquivo abrir sozinho (um bone= de um osso que
  // não existe é erro)
  const fake = o.bone ? [o.bone] : o.bones || [];
  const before = fake.length ? [
    `# ${fake.length === 1 ? 'osso de mentira' : 'ossos de mentira'}, só para este arquivo abrir sozinho: no personagem, copie as formas e não ${fake.length === 1 ? 'este bone' : 'estes bone'}`,
    ...fake.map((b, i) => `bone ${b}${i ? ` parent=${fake[i - 1]}` : ''} pivot=${n2(w / 2)},${n2(h * (i + 1) / (fake.length + 1))}`),
  ] : [];
  const text = W.trace.file(res, {
    header: [
      `${path.basename(src)}: traçado de imagem do Weasel ${VERSION}.`,
      k === 1
        ? `${pl(st.regions, 'região', 'regiões')}, da maior para a menor; 1 unidade = 1 px da imagem (${w}×${h}${o.scale === 1 ? '' : `, com -s ${o.scale}`}).`
        : `${pl(st.regions, 'região', 'regiões')}, da maior para a menor; 1 px da imagem (${w}×${h}${o.scale === 1 ? '' : `, com -s ${o.scale}`}) = ${String(k).replace('.', ',')} unidade, com --out-scale ${o.outScale}.`,
      `opções: ${used.length ? used.join(' ') : 'as padrão'}`,
      ...(res.bg ? [`sem fundo: ${res.bg}`] : []),
      'a imagem original está na linha ref: tire o hidden para comparar.',
    ],
    ref: `ref original "${rel}"${sc !== 1 ? ` scale=${sc}` : ''} hidden`,
    blur: o.blur ? n2(o.blur) : 0,
    size: [W2, H2],
    how: k !== 1 || p || how.attrs ? how : null,
    before,
  });
  log(`${pl(st.regions, 'região', 'regiões')} (${pl(st.gradients, 'degradê', 'degradês')}, ${pl(st.translucent, 'semitransparente', 'semitransparentes')}), ${pl(st.shapes, 'forma', 'formas')}, ${pl(st.points, 'ponto', 'pontos')}, ${pl(st.colors, 'cor', 'cores')}${res.bg ? `, fundo ${res.bg} tirado` : ''} · ${(st.ms / 1000).toFixed(1).replace('.', ',')} s`);
  if (o.noBg && !res.bg) log(paint('33', '--no-bg: não achei um fundo chapado (uma cor só, opaca, em pelo menos metade da borda da imagem): o traçado ficou com tudo'));
  save(out, Buffer.from(text, 'utf8'), 'traçado de imagem', o.quiet);
  o.tracedOut = path.resolve(out);
  return { code: 0, watched };
}

// ---------- weasel build: um pacote de peças (docs/planos/pacote-de-assets.md, item 5) ----------
// Cada .weasel de pasta/src vira pasta/assets/<o mesmo caminho>.png (ou o que as linhas export pedem), pela mesma
// exportação de sempre (run), uma peça depois da outra. Um arquivo que outro inclui (o tema) e um filme só saem com
// export. No fim, a folha (_folha.png) com tudo o que saiu e o relatório.
const SHEET_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
function buildArgs(argv) {
  const b = { dir: null, out: null, art: null, bg: '#3a3f4b', sheet: true, watch: false, quiet: false, godotCheck: false, godot: null };
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i], inline;
    if (a.startsWith('--') && a.includes('=')) { inline = a.slice(a.indexOf('=') + 1); a = a.slice(0, a.indexOf('=')); }
    const val = () => { if (inline !== undefined) return inline; if (i + 1 >= argv.length) usage(`falta o valor de ${a}`); return argv[++i]; };
    switch (a) {
      case '-o': case '--out': b.out = val(); break;
      case '--art': b.art = val().trim(); if (!b.art) usage('--art precisa de um estilo: --art "pixel size=2"'); break;
      case '--bg': {
        let c = val().trim();
        if (/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)) c = '#' + c;
        if (!/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)) usage(`--bg aceita uma cor (3a3f4b, ou "#3a3f4b" entre aspas), não "${c}"`);
        b.bg = c;
        break;
      }
      case '--no-sheet': b.sheet = false; break;
      case '--godot-check': b.godotCheck = true; break;
      case '--godot': b.godot = val(); break;
      case '-w': case '--watch': b.watch = true; break;
      case '--quiet': b.quiet = true; break;
      case '-h': case '--help': process.stdout.write(HELP); process.exit(0); break;
      default:
        if (a.startsWith('-')) usage(`opção desconhecida no build: "${a}" (o build aceita -o, --art, --bg, --no-sheet, --godot-check, --godot, --watch e --quiet; as outras vão nas linhas export de cada peça)`);
        if (b.dir) usage(`uma pasta por vez ("${b.dir}" e "${a}")`);
        b.dir = a;
    }
  }
  if (!b.dir) usage('use: weasel build <pasta> (a pasta com src/)');
  return b;
}
// os .weasel de uma pasta, em ordem, com as subpastas
function weaselFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((x, y) => x.name.localeCompare(y.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile() && /\.weasel$/i.test(e.name)) out.push(p);
    }
  };
  walk(dir);
  return out;
}
// os arquivos que cada arquivo inclui (pelo texto das linhas include, relativos a ele)
function includesOf(file) {
  let src = '';
  try { src = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
  const out = [];
  for (const m of src.matchAll(/^[ \t]*include[ \t]+"([^"]+)"/gm)) out.push(path.resolve(path.dirname(file), m[1]));
  return out;
}
// O plano do build: o que sai de cada peça (os argumentos da linha de comando de cada exportação)
function buildPlan(b, src, out) {
  const files = weaselFiles(src), inc = new Map(files.map((f) => [f, includesOf(f)]));
  const included = new Set([...inc.values()].flat());
  const pieces = [];
  for (const f of files) {
    const rel = path.relative(src, f), relOut = rel.replace(/\.weasel$/i, ''), pieceDir = path.join(out, path.dirname(rel));
    const source = { src: fs.readFileSync(f, 'utf8').replace(/^﻿/, ''), name: f, base: path.basename(relOut), dir: path.dirname(f) };
    const resolve = makeResolver(source, new Set());
    const m = W.lang.parse(source.src, { file: path.basename(f), resolve, media: resolve.media, image: () => true, variant: null });
    const piece = { file: f, rel, jobs: [], skip: null };
    pieces.push(piece);
    const art = b.art ? ['--art', b.art] : [];
    if (m.exports.length) {
      for (const e of m.exports) {
        const fmt = (e.format || formatFromOut(e.file) || 'png').replace('jpeg', 'jpg');
        const a = [f, '-o', path.join(pieceDir, e.file)];
        if (e.scale !== 1) a.push('-s', String(e.scale));
        if (e.format) a.push('-f', e.format);
        if (e.anim) a.push('-a', e.anim);
        if (e.frame !== null) a.push('--frame', String(e.frame));
        if (e.variant) a.push('--variant', e.variant);
        if (e.expr) a.push('--expr', e.expr);
        if (e.trim) a.push('--trim');
        if (e.frames) a.push('--frames');
        if (e.layers) a.push('--layers', e.layers);
        if (e.split) a.push('--split');
        if (e.maps) a.push('--maps', e.maps);
        if (e.range !== null) a.push('--maps-range', String(e.range));
        if (e.art) a.push('--art', e.art); else a.push(...art);
        if (e.bg) a.push('--bg', e.bg);
        else if (['png', 'webp', 'gif', 'svg', 'sheet', 'godot', 'tscn'].includes(fmt)) a.push('-t');
        piece.jobs.push(a);
      }
    } else if (m.film) piece.skip = 'filme: só sai com uma linha export';
    else if (included.has(f)) piece.skip = 'outro arquivo inclui este (uma biblioteca, como o tema): só sai com uma linha export';
    else if (m.godot && m.godot.ui) {
      // a peça de interface (godot ui=): a imagem e o StyleBoxTexture de cada estado, e ela entra no tema
      piece.jobs.push([f, '-o', path.join(out, relOut + '.tres'), ...art]);
    } else {
      const a = [f, '-o', path.join(out, relOut + '.png'), '-t', ...art];
      if (m.variants.length) a.push('--variant', 'all');
      if (m.exprs.size) a.push('--expr', 'all');
      piece.jobs.push(a);
    }
  }
  return { pieces, inc };
}
// a folha do pacote: as imagens que saíram, por pasta, cada uma com o nome; peças grandes diminuem até caber
async function packSheet(images, out, file, bg) {
  const MAXW = 1400, MAXC = 360, PAD = 16, LABEL = 18, HEAD = 26;
  const items = [];
  for (const f of images) {
    if (!SHEET_EXT.includes(path.extname(f).toLowerCase()) || path.resolve(f) === path.resolve(file)) continue;
    try { items.push({ f, img: await loadImage(fs.readFileSync(f)) }); } catch (e) { /* uma imagem que não abre fica de fora */ }
  }
  if (!items.length) return null;
  const groups = new Map();
  for (const it of items) {
    const g = path.dirname(path.relative(out, it.f)).split(path.sep).join('/');
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(it);
  }
  // o tamanho de cada peça na folha: o dela, ou menor, até caber em MAXC × MAXC
  for (const it of items) { const k = Math.min(1, MAXC / Math.max(it.img.width, it.img.height)); it.w = Math.max(1, Math.round(it.img.width * k)); it.h = Math.max(1, Math.round(it.img.height * k)); it.k = k; }
  const probe = createCanvas(1, 1).getContext('2d');
  probe.font = '12px sans-serif';
  const place = [];
  let y = PAD, wmax = 0;
  for (const [g, list] of [...groups].sort((a, c) => a[0].localeCompare(c[0]))) {
    place.push({ head: g === '.' ? '(raiz)' : g, x: PAD, y: y + 16 });
    y += HEAD;
    let x = PAD, rowH = 0;
    for (const it of list) {
      const label = path.basename(it.f).replace(/\.[^.]+$/, '') + (it.k < 1 ? ` (${Math.round(it.k * 100)}%)` : '');
      const cw = Math.max(it.w, Math.ceil(probe.measureText(label).width));
      if (x > PAD && x + cw > MAXW) { x = PAD; y += rowH + LABEL + PAD; rowH = 0; }
      place.push({ it, label, x, y, cw });
      x += cw + PAD;
      rowH = Math.max(rowH, it.h);
      wmax = Math.max(wmax, x);
    }
    y += rowH + LABEL + PAD;
  }
  const cv = createCanvas(Math.max(200, wmax + PAD), y + PAD), x = cv.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, cv.width, cv.height);
  x.textBaseline = 'alphabetic';
  for (const p of place) {
    if (p.head) { x.font = 'bold 14px sans-serif'; x.fillStyle = '#ffffff'; x.fillText(p.head, p.x, p.y); continue; }
    x.drawImage(p.it.img, p.x, p.y, p.it.w, p.it.h);
    x.font = '12px sans-serif';
    x.fillStyle = '#dfe3ea';
    x.fillText(p.label, p.x, p.y + p.it.h + 14);
  }
  save(file, cv.toBuffer('image/png'), `${cv.width}×${cv.height}, folha com ${items.length} imagens`, true);
  return { w: cv.width, h: cv.height, n: items.length };
}
// o tema do Godot (_tema.tres): os estilos das peças de interface, com os caminhos a partir da pasta do tema
function writeTheme(list, file) {
  if (!list.length) return null;
  const pieces = list.map((p) => ({ meta: p.meta, file: p.file, dir: path.relative(path.dirname(file), p.dir).split(path.sep).join('/') }));
  const t = W.godot.themeText(pieces);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, t.text);
  return t;
}
// O --godot-check: roda a conferência (cli/godot-check.js) e escreve o resultado. Devolve true (tudo certo), false.
function godotCheckReport(exe, list, out, themeFile, fromRoot) {
  if (!list.length) { console.log(paint('33', 'aviso: --godot-check: o pacote não tem peças com godot ui=; não há interface para conferir')); return null; }
  const r = GC.runCheck({ exe, pieces: list, out, themeFile });
  if (!r.ok && !r.res) {
    console.log(`${paint('31;1', '✗')} Godot  ${paint('31', r.lines.join('; '))}`);
    return false;
  }
  console.log(`${paint(r.ok ? '32' : '33', r.ok ? '✓' : '!')} Godot ${r.version}  ${paint('2', `→ ${fromRoot(r.shot)}: a foto da interface`)}`);
  for (const l of r.lines) console.log(paint('33', `aviso: Godot: ${l}`));
  for (const x of r.res) {
    if (!x.wrong.length) console.log(paint('2', `  ${x.name} (${x.type}): ${x.ok === 1 ? "o estado achou" : `os ${x.ok} estados acharam`} o estilo certo no tema`));
    else for (const w of x.wrong) console.log(paint('33', `  aviso: ${x.name} (${x.type}), ${w.state}: o Godot achou ${w.got.replace('res://ui/', '')}, e o tema devia dar ${w.want.replace('res://ui/', '')}`));
  }
  for (const e of r.errs) console.log(paint('33', `  aviso: o Godot disse: ${e}`));
  return r.ok;
}
async function buildMain(argv) {
  const b = buildArgs(argv);
  const root = path.resolve(b.dir), src = path.join(root, 'src');
  if (!fs.existsSync(src) || !fs.statSync(src).isDirectory()) usage(`não achei ${path.join(b.dir, 'src')}: o pacote é uma pasta com src/ (as peças, .weasel) e o build grava em assets/`);
  const out = b.out ? path.resolve(b.out) : path.join(root, 'assets');
  if (!path.relative(src, out).startsWith('..')) usage('a pasta de saída (-o) não pode ficar dentro de src/');
  // --godot-check: o Godot precisa existir antes de o build começar
  let godotExe = null;
  if (b.godot && !b.godotCheck) usage('--godot diz onde está o Godot para o --godot-check: use os dois juntos');
  if (b.godotCheck) {
    if (b.watch) usage('use --godot-check sem --watch (a conferência abre o Godot a cada vez)');
    const g = GC.findGodot(b.godot);
    if (!g) usage('--godot-check precisa do Godot 4: diga onde ele está com --godot <caminho do executável> (ou da pasta dele), ou com a variável WEASEL_GODOT');
    if (g.error) usage(`--godot-check: ${g.error}; diga onde está o Godot 4 com --godot <caminho do executável> (ou da pasta dele)`);
    godotExe = g.exe;
  }
  const sheetFile = path.join(out, '_folha.png'), shown = (f) => path.relative(process.cwd(), f).split(path.sep).join('/');
  // no relatório, os caminhos a partir da pasta do pacote
  const fromRoot = (f) => path.relative(root, f).split(path.sep).join('/');
  const made = new Map(), uis = new Map(), themeFile = path.join(out, '_tema.tres');
  let checked = null; // a conferência no Godot: true (tudo certo), false (algo errado) ou null (não rodou)
  // uma rodada: as peças da lista (todas, ou as que mudaram); devolve quantas falharam
  const round = async (only) => {
    const t0 = Date.now();
    const { pieces, inc } = buildPlan(b, src, out);
    let nOk = 0, nFail = 0, nFiles = 0;
    const skipped = [];
    for (const p of pieces) {
      if (only && !only.has(p.file)) continue;
      if (p.skip) { skipped.push(p); made.delete(p.file); uis.delete(p.file); continue; }
      const files = [], ui = [];
      let failed = null;
      saveLog = files;
      uiLog = ui;
      for (const a of p.jobs) {
        try {
          const o = parseArgs([...a, '--quiet']);
          o.input = shown(o.input);
          const r = await run(o);
          if (r.code) failed = failed || 'erro no código (acima)';
        } catch (e) {
          failed = failed || (e instanceof Fail ? e.message : `erro do Weasel: ${e.message}`);
        }
      }
      saveLog = null;
      uiLog = null;
      made.set(p.file, files);
      // no tema, a primeira saída .tres da peça
      if (ui.length) uis.set(p.file, { meta: ui[0].meta, dir: ui[0].dir, file: p.rel.split(path.sep).join('/') }); else uis.delete(p.file);
      nFiles += files.length;
      const name = p.rel.split(path.sep).join('/');
      if (failed) { nFail++; console.log(`${paint('31;1', '✗')} ${name}  ${paint('31', failed)}`); continue; }
      nOk++;
      if (!b.quiet) console.log(`${paint('32', '✓')} ${name}  ${paint('2', '→ ' + (files.length === 1 ? fromRoot(files[0]) : `${files.length} arquivos: ${files.map((f) => path.basename(f)).join(', ')}`))}`);
    }
    if (!b.quiet) for (const p of skipped) console.log(paint('2', `· ${p.rel.split(path.sep).join('/')}  sem saída: ${p.skip}`));
    let sheet = null;
    if (b.sheet) sheet = await packSheet([...made.values()].flat(), out, sheetFile, b.bg);
    // o tema do Godot: as peças de interface, na ordem dos arquivos
    const theme = writeTheme([...uis.entries()].filter(([f]) => pieces.some((p) => p.file === f)).sort((x, y) => x[1].file.localeCompare(y[1].file)).map(([, v]) => v), themeFile);
    if (theme) {
      const variations = theme.variations.map((v) => v.name), byFile = [];
      for (const t of theme.types) { const last = byFile[byFile.length - 1]; if (last && last.file === t.file) last.types.push(t.type); else byFile.push({ file: t.file, types: [t.type] }); }
      if (!b.quiet) console.log(`${paint('32', '✓')} tema  ${paint('2', `→ ${fromRoot(themeFile)}: ${byFile.map((t) => `${t.types.join(' e ')} (${t.file})`).join(', ')}${variations.length ? `; variações: ${variations.join(', ')}` : ''}`)}`);
      for (const n of theme.notes) console.log(paint('33', `aviso: tema: ${n}`));
    }
    if (godotExe) checked = godotCheckReport(godotExe, theme ? [...uis.entries()].filter(([f]) => pieces.some((p) => p.file === f)).sort((x, y) => x[1].file.localeCompare(y[1].file)).map(([, v]) => v) : [], out, themeFile, fromRoot);
    const n = nOk + nFail;
    console.log(`${n} peça${n === 1 ? '' : 's'}, ${nFiles} arquivo${nFiles === 1 ? '' : 's'}${nFail ? paint('31;1', `, ${nFail} com erro`) : ''}${skipped.length ? `, ${skipped.length} sem saída` : ''}${sheet ? ` · folha ${fromRoot(sheetFile)} (${sheet.n} imagens)` : ''} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    return { nFail, inc };
  };
  const first = await round(null);
  if (!b.watch) process.exit(first.nFail || checked === false ? 1 : 0);
  // --watch: refaz a peça que mudou e quem a inclui (de perto ou de longe)
  let inc = first.inc, timer = null, busy = false;
  const pending = new Set();
  const stamp = () => new Date().toLocaleTimeString('pt-BR');
  const affected = (changed) => {
    const out2 = new Set(changed);
    let grew = true;
    while (grew) { grew = false; for (const [f, list] of inc) if (!out2.has(f) && list.some((x) => out2.has(x))) { out2.add(f); grew = true; } }
    return out2;
  };
  const go = async () => {
    if (busy) return;
    busy = true;
    const changed = new Set(pending);
    pending.clear();
    console.log(paint('2', `[${stamp()}] mudou: ${[...changed].map((f) => path.relative(src, f).split(path.sep).join('/')).join(', ')}`));
    try { inc = (await round(affected(changed))).inc; } catch (e) { console.error(`weasel: ${e.message}`); }
    busy = false;
    if (pending.size) go();
    else console.log(paint('2', `[${stamp()}] esperando mudanças em ${path.join(b.dir, 'src')} (Ctrl+C para sair)`));
  };
  const onChange = (name) => {
    if (!name || !/\.weasel$/i.test(name)) return;
    pending.add(path.resolve(src, name));
    clearTimeout(timer);
    timer = setTimeout(go, 150);
  };
  try { fs.watch(src, { recursive: true }, (ev, name) => onChange(name)); } catch (e) {
    // sem recursive (Linux com Node antigo): uma vigia por pasta
    const dirs = [src];
    for (const f of weaselFiles(src)) if (!dirs.includes(path.dirname(f))) dirs.push(path.dirname(f));
    for (const d of dirs) fs.watch(d, (ev, name) => onChange(name && path.relative(src, path.join(d, name))));
  }
  console.log(paint('2', `[${stamp()}] esperando mudanças em ${path.join(b.dir, 'src')} (Ctrl+C para sair)`));
}

async function main() {
  if (process.argv[2] === 'build') { try { await buildMain(process.argv.slice(3)); } catch (e) { fail(e); } return; }
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { return fail(e); }
  if (!o.watch) {
    try { process.exit((await run(o)).code); } catch (e) { return fail(e); }
  }
  // --watch: exporta de novo quando o arquivo ou um include muda
  let watchers = [], timer = null, busy = false;
  const stamp = () => new Date().toLocaleTimeString('pt-BR');
  const once = async () => {
    busy = true;
    let watched = new Set([path.resolve(o.input)]);
    try { watched = (await run(o)).watched; } catch (e) { console.error(`weasel: ${e.message}`); }
    busy = false;
    for (const w of watchers) w.close();
    watchers = [...watched].map((f) => {
      try { return fs.watch(f, () => { clearTimeout(timer); timer = setTimeout(() => { if (!busy) { console.log(paint('2', `[${stamp()}] ${path.basename(f)} mudou`)); once(); } }, 150); }); } catch (e) { return { close() {} }; }
    });
    console.log(paint('2', `[${stamp()}] esperando mudanças em ${[...watched].map((f) => path.basename(f)).join(', ')} (Ctrl+C para sair)`));
  };
  await once();
}

function fail(e) {
  if (e instanceof Fail) {
    console.error(`weasel: ${e.message}`);
    if (e.code === 2) console.error('Use "weasel --help" para ver as opções.');
    process.exit(e.code);
  }
  console.error(`weasel: ${e.message}`);
  process.exit(3);
}

main();
