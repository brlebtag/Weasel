# A trilha do Ferret no filme: o `audio` aceitando um `.ferret`

**Situação:** as propostas 1 e 3 feitas em 09/12/2026, na versão 1.146.0. A 2 (cortar no compasso) fica para depois. Veja "Como ficou" no fim.

**Origem:** a etapa 8 do [plano do estúdio do Ferret](../../../Ferret/docs/planos/estudio.md) ("o guia e a ponte"). O Ferret é a linguagem de música por código, irmã do Weasel. Ele grava um WAV com o volume medido, e a mesma música dá sempre o mesmo som, byte a byte.

## Como é hoje

O filme já toca a música do Ferret, em dois passos:

```text
node ../Ferret/cli/ferret.js trilha.ferret -o som/trilha.wav
```

```weasel
audio trilha "som/trilha.wav" vol=0.8
```

Funciona, mas tem três tropeços:

1. **Esquecer de gravar de novo.** Você muda a música, roda o filme, e o vídeo sai com o WAV velho.
2. **Os planos não sabem dos compassos.** Para cortar na virada da seção `b`, é preciso fazer a conta de cabeça (o compasso 7, a 84 batidas por minuto, é 17,14 s).
3. **Dois arquivos para a mesma coisa.** O `.wav` vai junto no git, ou alguém precisa lembrar de gerar.

## As propostas

### 1. O `audio` aceita um `.ferret`

```weasel
audio trilha "musica/floresta.ferret" vol=0.8
```

- O Weasel chama o Ferret, que grava o WAV numa pasta de cache: `.weasel-cache/ferret/<md5>.wav`. O md5 é o do texto do `.ferret` somado à versão do Ferret.
- Na segunda vez, o WAV já está lá, e nada é calculado. O mesmo texto dá o mesmo som, então o cache nunca fica velho: uma música mudada tem outro md5.
- Com o `--watch`, mudar o `.ferret` faz o filme ser calculado de novo, como acontece com um ator.
- O `loop` do `audio` usa o `_loop.wav` que o Ferret grava ao lado. Ele emenda em si mesmo, e a primeira volta toca o arquivo inteiro, com a introdução.

**Onde está o Ferret:** a variável `WEASEL_FERRET` (a pasta do Ferret, ou o `cli/ferret.js`). Sem ela, o Weasel procura uma pasta `Ferret` ao lado da sua. Sem o Ferret, o erro diz onde instalar e qual variável usar, como já acontece com o ffmpeg.

**O que o Ferret devolve:** o Weasel roda `ferret musica.ferret -o <cache>.wav --json -q`. Desde a 0.8.0 do Ferret, o JSON diz onde fica cada coisa:

- `wav.path`, `wav.songSec` (a música) e `wav.tailSec` (a cauda da sala);
- `wav.tempo`, `wav.meter`, `wav.barSec` (quanto dura um compasso);
- `wav.sections`: o nome, o primeiro compasso e o segundo em que cada seção começa;
- `loop.path`, quando o arrange tem `loop=`.

Um erro na música sai como o Ferret escreve (`floresta.ferret:12:5 erro: …`), e o filme não é feito.

### 2. Cortar no compasso

Com a música no `audio`, o tempo do filme pode ser contado em compassos dela:

```weasel
audio trilha "musica/floresta.ferret"
shot floresta dur=trilha:b          # até o começo da seção b
shot clareira dur=trilha:4bars      # quatro compassos
at trilha:9 heroi.anim=salto        # no compasso 9 da trilha
```

- `trilha:b` é o segundo em que a seção `b` começa (o primeiro `b` do arrange).
- `trilha:9` é o compasso 9, e `trilha:4bars` são quatro compassos.

**Recomendo começar sem esta parte:** a proposta 1 já resolve os dois primeiros tropeços, e esta muda a gramática do tempo do Weasel. Para cortar no compasso enquanto ela não vem, o `--json` do Ferret dá os segundos de cada seção.

### 3. Na página do Weasel

A página toca o `audio` pelo servidor (`cli/web.js`). Com um `.ferret`, o servidor faria o mesmo que a linha de comando: chama o Ferret, guarda o WAV no cache e serve o WAV. Aberta do disco (sem servidor), a página diz que a trilha do Ferret precisa do servidor.

**Uma alternativa:** a página do Weasel carregar os arquivos de `js/` do Ferret e calcular ali mesmo, como a página do Ferret faz. Não recomendo: são dois projetos com versões diferentes, e o servidor já resolve.

## O que fica igual

- O `audio` com `.wav`, `.mp3` e `.ogg` não muda.
- O lip sync e as legendas não mudam: uma trilha de música não tem boca.
- O vídeo continua misturando os sons pelo ffmpeg.

## O que falta decidir

1. **Fazer a proposta 1?** É a ponte em si. Recomendo que sim.
2. **O nome da variável:** `WEASEL_FERRET`, como a `WEASEL_FFMPEG` e a `WEASEL_GODOT`?
3. **A pasta do cache:** `.weasel-cache/ferret/` ao lado do filme, ignorada pelo git, ou a pasta temporária do sistema? Recomendo ao lado do filme: o cache sobrevive a uma reinicialização, e dá para apagar.
4. **A proposta 2 (cortar no compasso):** agora, depois, ou não?
5. **A proposta 3 (na página):** junto com a 1, ou depois?

Este plano ainda não está na lista do [README desta pasta](README.md): pelo combinado, o Ferret não muda nada no Weasel além deste arquivo. Se você quiser, a linha entra na lista quando o trabalho começar.

## Como ficou (09/12/2026)

Você escolheu as propostas 1 e 3; a 2 (cortar no compasso) ficou para depois. As decisões de nome e de pasta seguiram as recomendações: a variável `WEASEL_FERRET` e o cache ao lado do filme.

### 1. O `audio` aceita um `.ferret` (`cli/trilha.js`)

- **O cache:** `.weasel-cache/ferret/<md5>.wav` (e o `_loop.wav` e um `.json` com o que o Ferret disse), ao lado do arquivo que tem o `audio`. O md5 é o do texto da música mais a versão do Ferret (o Ferret não tem `include`, então o texto basta). A pasta ganha um `.gitignore` com `*` na primeira vez: ela não vai para o git do filme.
- **Medido com o `floresta.ferret`:** 2,6 s na primeira vez, 0,23 s nas outras.
- **Os erros:** um erro na música é erro no filme, com a linha do `.ferret` (`ruim.ferret:3:1: não conheço "xx"…`); um `.ferret` só com efeitos e o Ferret que falta também são erros. O `loop` sem `loop=` no `arrange` dá aviso.
- **Com o `--watch`**, o `.ferret` entra na lista dos arquivos vigiados.

### O loop: o que mudou em relação ao plano

O plano dizia "a primeira volta toca o arquivo inteiro, e depois o `_loop.wav`". Foi assim, com três achados no caminho:

- **Onde trocar:** no fim da música (não da cauda), que é onde o `_loop.wav` continua. O `songSec` do `--json` vem arredondado em duas casas (28,57 em vez de 28,5714), e a troca saía 69 pontos antes, com um estalo. A troca agora é o começo do loop (o compasso do `loop=` vezes o `barSec`) mais o tamanho do `_loop.wav`.
- **O ffmpeg põe cada som no milissegundo** (48 pontos). Para as duas peças da trilha, a posição vai em pontos (`adelay=…S`); os outros sons ficam como sempre.
- **A música e o loop não batem ponto a ponto:** o Ferret calcula os dois à parte, e no meio deles a correlação é quase zero. Então, na troca, 20 ms em que a música some e o loop entra. Medido no `mix.wav` de 60 s: antes da troca, igual à música; depois dos 20 ms, igual ao loop, nas duas voltas; o maior salto na troca (0,052) é menor que os do próprio loop no começo dele (0,075).

A conta mora em `W.film.audioClips`, que divide o som em duas peças. Assim o vídeo, o `-o som.wav`, o player do editor e a linha do tempo (a forma de onda do loop depois da troca) usam a mesma coisa. Na linha do tempo do editor de vídeo (`--edl`, `--fcpxml`), as duas peças entram como dois sons, sem os 20 ms de troca.

### 3. Na página do Weasel

- **O servidor** (`cli/web.js`, só com `--dir`) responde em `/__dir/ferret?p=…`: chama o Ferret (o mesmo `cli/trilha.js`, com o cache na pasta aberta) e manda o WAV; com `&loop=1`, o `_loop.wav`. O cabeçalho `X-Ferret-Loop-Start` diz onde o loop começa.
- **O editor** pede a trilha quando o filme tem um `audio` com `.ferret`, e a toca no player, com a mesma troca de 20 ms. Quando o `.ferret` muda na pasta, ele pede de novo. Um erro na música aparece como aviso na linha do `audio`.
- **Aberto direto** (sem o servidor), o aviso diz como abrir: `npm run web -- --dir pasta`.
- Conferido no navegador do Claude: as duas respostas 200, o erro ao quebrar o `.ferret` e o som de volta ao consertar.

### Os testes

O `_trilha` usa um Ferret de mentira (`test/ferret-falso`, pela `WEASEL_FERRET`), para não depender do Ferret de verdade nem do ffmpeg: o cache e o `.gitignore`, a segunda vez sem chamar o Ferret, a música que muda, as peças do loop (de 0 a 6 s, de 3 a 6 s, de 1 a 1,5 s) e as quatro mensagens.

### Guia

Capítulo 19 ("A música do Ferret"), a referência do `audio`, o capítulo 22 (o som), o 23 (a pasta), o 25 ("não achei o Ferret"), a ajuda da linha de comando, a F1, o README e as duas skills.
