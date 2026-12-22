# Weasel

Linguagem de desenho por código: um editor web (HTML, CSS e JavaScript puro, sem dependências nem compilação) e uma linha de comando (Node 18+, com `@napi-rs/canvas`). Os dois usam os mesmos arquivos de `js/`, então a imagem sai igual. Serve a dois usos, sem um atrapalhar o outro: **jogo** (Godot, sprite sheet) e **filme** (vídeo para o YouTube). O [README](README.md) descreve tudo, e a seção "Estrutura do projeto" diz o que cada arquivo faz.

Para **desenhar** num `.weasel` (peças, ícones, interface, pacotes de assets), use a skill `weasel` (`.claude/skills/weasel/SKILL.md`). Este arquivo trata de **mudar o próprio Weasel**.

## Como o trabalho anda

- **Toda ideia nova vira um plano** em [`docs/planos/`](docs/planos/README.md): o que muda no Weasel, o que muda no jogo, as recomendações e o que falta decidir. O plano ganha uma linha em "Ainda abertos" no README da pasta.
- **Nada começa sem o "pode fazer" do usuário.** A proposta é explicada de novo antes, e cada etapa de um plano espera o seu próprio "pode fazer".
- **Primeiro um protótipo, com medidas**, quando a ideia é incerta (fora do repositório ou em `.claude/`, que o git ignora, menos as skills). O resultado volta para o plano; `npm run corpus -- --each medida.js` mede uma conta em todos os desenhos do repositório.
- **Cada etapa é uma versão:** `package.json`, `package-lock.json` e os `?v=` do `index.html` mudam juntos: `npm run versao 1.x.y` troca os três, e o `npm test` confere que eles batem. O commit é `Weasel 1.x.y: o que mudou`, com o detalhe no corpo; um plano novo é `Planos: nome do plano`. No fim do plano, a seção "Como ficou" conta o que foi feito e o que mudou em relação ao planejado.
- **O guia acompanha cada mudança:** o capítulo que ensina, a referência (`docs/guia/20-referencia.md`), a ajuda da linha de comando, a ajuda F1 do editor e o README.
- **O Claude sugere o que o ajudaria.** Sempre que, no trabalho, ele achar algo que deixaria o Weasel mais próximo de um harness para ele (uma ferramenta que teve de improvisar por fora, um limite que contornou, uma conferência feita no olho que um comando faria), ele sugere ao usuário, dizendo o que aconteceu e onde. A sugestão vira um plano, e nada é feito sem o "pode fazer". Foi assim que nasceram os planos [Conferir o desenho](docs/planos/conferir-o-desenho.md) e [Ferramentas de trabalho](docs/planos/ferramentas-de-trabalho.md).

## Regras do código

- **O código `.weasel` é a fonte da verdade.** Tudo o que o editor faz vira linhas no código, e um Ctrl+Z desfaz o gesto inteiro.
- **Tudo é determinístico:** o mesmo arquivo dá a mesma imagem, byte a byte (`rand(x)`, partículas e texturas com sorteio fixo).
- **Para o que existe, nada muda.** Uma função nova só age com a palavra nova; os desenhos e as exportações de hoje ficam iguais.
- **O editor web não ganha dependências** e precisa abrir direto do `index.html` e do GitHub Pages.
- **Mensagens de erro e avisos** em português simples, com arquivo, linha e coluna, e dizendo o que fazer.

## Testes

- `npm test`: renderiza os exemplos e os casos de `test/casos/` e compara com `test/ref/` (pixels, sprite sheet, Godot, SVG, `--info`), e confere o guia (exemplos, links, a referência completa, os atalhos). Rode antes de todo commit.
- Um exemplo do guia não pode dar aviso, nem os do `--check`; o que mostra um aviso de propósito leva `<!-- aviso: um pedaço do aviso -->` antes do bloco.
- Uma mudança de propósito numa saída: `npm run test:update` regrava as referências; diga no commit o que mudou e por quê.
- Mexeu no editor (`js/app.js`, `js/ui-*.js`, `index.html`) ou na pintura da tela: rode também `npm run editor` (o editor num navegador sem janela). Uma função nova do editor ganha um caso em `tools/editor-casos.js`.
- Mudou a pintura: `npm run corpus -- --antes HEAD` diz quais desenhos do repositório mudaram, e quanto.
- Um conserto que pode mudar o desenho de quem já exportou (a ordem das peças, uma conta das vistas) passa também pelo `npm run corpus`, e o commit diz "pode mudar …", mesmo quando nenhuma imagem dos testes muda: os desenhos dos projetos são maiores que os casos.
- Uma função nova ganha um caso em `test/casos/`. `node test/regress.js nome` roda só os casos com esse nome.
- `npm run docs` gera de novo as imagens do guia.

## Escrita

Português do Brasil, simples, para quem está começando: frases curtas, a palavra comum em vez do termo técnico, um exemplo e a imagem que ele gera. É assim no guia, no README, nos planos, nas mensagens do Weasel e nos commits.
