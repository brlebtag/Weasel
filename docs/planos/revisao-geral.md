# Revisão geral: mais rápido, mais seguro e mais fácil de conferir

**Situação:** ✅ feito, da 1.160.0 à 1.174.0 (aprovado em 22/12/2026). Veio do pedido "analise o Weasel procurando por melhoras": performance, qualidade do trabalho, interface, funcionalidades novas e harness (as ferramentas que ajudam o Claude a trabalhar). Medido na 1.156.0.

## Em resumo

O desenho em si já é rápido: dos desenhos parados em `exemplos/` e `test/casos/`, só dois passam de 60 ms (o mais lento, `noite`, 134 ms). O que ainda custa está em volta dele:

1. **Exportar o personagem do jogo para o Godot** leva 34 s, e com os adesivos, 162 s. A pintura é só uma parte pequena disso.
2. **O editor pode perder o trabalho sem avisar.**
3. **Cada tecla num desenho pesado** espera o painel Camadas ser refeito.
4. **A tela do editor não tem teste nenhum**, e na 1.155.0 um defeito só foi pego à mão, antes do commit.

## 1. Performance

### 1.1 O pacote do Godot

Medido no soldado do ZombieEscapeRoom (14 animações nas três vistas, 351 quadros, 8 variantes), numa cópia:

| Comando | Hoje | Com a troca abaixo |
|---|---|---|
| `-o soldado.tscn` | 33,7 s | 20,6 s |
| `-o soldado.tscn --overlay` | 162 s | 126 s |

**A causa:** com `pack=tight`, o Weasel recorta os quadros da folha grande. Cada recorte copia a folha inteira antes (uns 40 ms), e são centenas.

**A troca:** copiar só os pontos do quadro (`tightPack`, em `js/godot.js`). É uma linha. Os 26 arquivos dos dois comandos saíram **iguais, byte a byte**.

**O que sobra**, dos 20,6 s:

| Parte | Tempo | O que fazer |
|---|---|---|
| o normal map | 10,6 s | dividir os quadros em threads, como o filme já faz. **Falta medir** |
| montar a folha | 5,2 s | 1,8 s é só copiar os quadros prontos para a folha |
| achar o recorte | 1,7 s | ler os pontos de fora para dentro, em vez de todos |

No `--overlay`, o recorte sobe para 15 a 25 s, porque é refeito em cada variante, e a conferência dos pares de adesivos pesa mais uns 16 s.

### 1.2 A tecla no desenho pesado

No soldado realista (1,4 MB, 13.776 formas), cada tecla trava a página por cerca de 1 s neste teste. Dos 177 mil elementos da página, **174 mil são do painel Camadas**, refeito inteiro.

O protótipo deixou as camadas fechadas num desenho com mais de 2000 formas:

| | Hoje | Camadas fechadas |
|---|---|---|
| uma tecla | 0,9 a 1,1 s | 0,33 a 0,48 s |
| elementos na página | 177 mil | 12 mil |

**No Weasel:** criar só as linhas do painel que aparecem na tela. As camadas continuam abertas, e o ganho deve ser parecido. O que sobra é a leitura do código (0,11 a 0,17 s), que pode esperar uma pausa na digitação.

### 1.3 A memória do desfazer

O desfazer guarda até 400 cópias do arquivo inteiro. Num arquivo de 1,4 MB, são até 560 MB. **No Weasel:** um limite também em tamanho (por exemplo, 100 MB). Contei pelo código; não medi a memória.

## 2. Qualidade do trabalho

### 2.1 O editor perde o trabalho sem avisar

Sem uma pasta aberta, os arquivos ficam no `localStorage` do navegador. Quando ele recusa gravar, o editor segue calado (`js/app.js`, linha 9: "segue sem salvar"). **Reproduzi** fazendo o navegador recusar: o texto digitado não foi guardado, e nada apareceu na tela. Ao fechar a aba, ele some.

Os navegadores costumam limitar esse espaço a uns 5 a 10 MB. No navegador do app do Claude, passou de 12 MB sem recusar, então o ponto exato depende do navegador.

**No Weasel:**
- um aviso fixo quando não gravar: "este navegador está cheio, e o arquivo não foi salvo: use Ctrl+S para baixar";
- a pergunta do navegador ao fechar a aba nesse estado;
- guardar os arquivos no IndexedDB, que aguenta muito mais e já guarda os sons.

### 2.2 As versões de um arquivo

O desfazer some quando a página fecha, e **Excluir** apaga de vez. Com o IndexedDB, o editor pode guardar as últimas versões de cada arquivo (uma a cada tantos minutos de trabalho) e mostrar em **Arquivo › Versões anteriores**, com a imagem de cada uma.

### 2.3 Os avisos do `--check` no editor

A linha de comando avisa da forma fora do canvas, da escondida atrás de outra, do quadro sem nada e do texto sem contraste. O editor só mostra os erros do código. O plano [Conferir o desenho](conferir-o-desenho.md) deixou isso "para depois". **No Weasel:** a mesma conta, no worker, depois de uma pausa, na lista que já existe na barra de baixo.

## 3. Interface

- **Procurar e trocar no código.** Não existe. No código, o Ctrl+F pode ser o do navegador, mas não há como trocar um nome ou uma cor em vários lugares. Uma barra no alto do código, com "trocar todos" num Ctrl+Z só.
- **Procurar um comando (Ctrl+K).** São nove menus e mais de cem itens. Uma caixa em que se digita "alinhar" e aparece o comando, com a tecla dele. A folha de atalhos já tem a busca e a lista; falta executar.
- **O menu Ajuda cortado.** Com a janela em 1024 pixels de largura, "Ajuda" vira "A". Acontece entre 861 e uns 1060. Conserto pequeno: menos espaço entre os itens nessa faixa.
- **Salvar no mesmo arquivo.** Hoje o Ctrl+S baixa uma cópia nova a cada vez. No Chrome e no Edge, dá para gravar no arquivo que foi aberto. Nos outros, continua baixando.

## 4. Funcionalidades novas

### 4.1 A folha de leitura: `--review`

Quem desenha confere três coisas de longe: a **silhueta** (a forma toda preta), os **valores** (em cinza, para ver se o claro e o escuro separam as peças) e o **tamanho do jogo**. Hoje a silhueta sai com `--art silhouette` e os tamanhos com `--sizes`, um comando de cada vez; o cinza não existe.

`node cli/weasel.js heroi.weasel --review -o ler.png` daria uma folha com quatro quadros: normal, silhueta, cinza e pequeno. Com `-a`, uma linha por animação, no quadro do meio. É a sugestão que mais ajudaria a **qualidade dos desenhos** que o Claude faz: ele vê o problema antes de você.

### 4.2 Copiar o link do desenho

O guia já abre exemplos por um link com o código dentro. Falta o caminho contrário: **Arquivo › Copiar o link deste desenho**, para mandar a alguém. Vale para desenhos pequenos; num grande, o Weasel diz que não cabe.

### 4.3 Desenhar com simetria

Desenhar um lado e ver o outro na hora, com um eixo na tela. O `mirror=` já existe no código; a ferramenta escreveria a forma e o espelho dela.

## 5. Harness

### 5.1 Os testes em paralelo

O `npm test` roda um caso de cada vez. Só a parte das imagens leva 241 s. O Claude usa um script fora do repositório que divide em seis partes, e a bateria inteira leva de 29 a 53 s, com as mesmas conferências. **No Weasel:** isso dentro do `npm test`, com `-j 1` para o jeito de hoje.

### 5.2 O editor testado num navegador

Na 1.155.0, um defeito passou por todos os testes: o nome `.part` já é do navegador, e o desenho saía vazio com zoom. Foi pego antes do commit, só porque o editor foi aberto à mão.

O plano [Ferramentas de trabalho](ferramentas-de-trabalho.md) deixou esse teste de fora porque pediria uma dependência. **Não pede:** o Edge já vem no Windows, e o Node 22 ou mais novo conversa com ele sozinho. O protótipo tem umas 40 linhas. Em 14 s, ele abriu o `index.html` direto do disco, carregou o soldado realista, conferiu a tela e não achou erros.

**No Weasel:** `npm run editor`, à parte do `npm test`: abrir cada exemplo, digitar, dar zoom, desfazer, exportar, e comparar a tela com a imagem da linha de comando. Sem Edge nem Chrome, ele diz que pulou.

### 5.3 Comparar com a versão anterior

Para provar que uma mudança não mexe nos desenhos, o Claude escreveu, mais de uma vez, um script que compara os 592 desenhos do repositório ponto a ponto. **No Weasel:** `npm run corpus -- --antes HEAD`, que diz quais mudaram, em quantos pontos e quanto.

### 5.4 O tempo da exportação inteira

O `--profile` mede só a pintura. No soldado, ele não mostraria o problema do item 1.1. **No Weasel:** com `-o x.tscn`, uma linha por fase: ler, recortar, montar a folha, normal map, apertar e gravar.

### 5.5 Conferir a cada envio

O repositório não tem conferência automática no GitHub. Um arquivo que roda o `npm test` a cada envio avisaria de uma quebra. **Risco:** o texto usa as fontes do computador, e o do GitHub tem outras; algumas imagens podem sair diferentes. Precisa de um teste antes.

## No jogo

Nada muda no Godot. As folhas e as cenas saem iguais; só ficam prontas antes.

## Ordem sugerida

| Etapa | O quê | Por quê |
|---|---|---|
| 1 | O aviso de que não salvou (2.1, só o aviso e a pergunta ao fechar) | é pequeno, e hoje se perde trabalho |
| 2 | O pacote do Godot: a troca de uma linha e o recorte (1.1) | pequeno, já provado, e você usa sempre |
| 3 | `npm test` em paralelo e `npm run editor` (5.1 e 5.2) | deixa todas as etapas seguintes mais seguras |
| 4 | O painel Camadas só com o que aparece, e o limite do desfazer (1.2 e 1.3) | o desenho pesado fica usável no código |
| 5 | `--review` (4.1) | melhora os desenhos |
| 6 | O normal map em threads e o `--profile` da exportação (1.1 e 5.4) | o resto dos 20 s; medir antes |
| 7 | IndexedDB, versões anteriores e os avisos no editor (2.1 a 2.3) | maior; depende do teste da etapa 3 |
| 8 | Procurar e trocar, Ctrl+K, menu Ajuda e salvar no mesmo arquivo (3) | conforto |

Ficam por último, só se você quiser: o link do desenho (4.2), a simetria (4.3), a comparação do corpus (5.3) e a conferência no GitHub (5.5).

## O que olhei e não sugiro

- **Abrir a linha de comando mais rápido:** cada comando leva uns 0,4 s, quase tudo do Node e da biblioteca de desenho.
- **Pular os quadros repetidos:** no soldado, 327 dos 351 são diferentes. Não vale.
- **Dividir o `js/app.js`** (7254 linhas): não muda nada para quem usa, e mexe em tudo.
- **Bocas e mudanças na linguagem:** têm planos próprios.

## Falta decidir

1. Quais etapas fazer, e se a ordem serve.
2. O nome `--review`, e se a folha tem mais algum quadro.
3. Quantas versões anteriores guardar de cada arquivo (sugestão: 20).

## Como ficou

O "pode fazer" veio em 22/12/2026, para todas as etapas, também as que tinham ficado "por último". Os testes foram feitos primeiro, para as outras etapas já usarem.

### 1.160.0: os testes (5.1, 5.2 e 5.3)

- **`npm test` em paralelo:** até 8 casos ao mesmo tempo, os mais demorados primeiro. A conferência do guia roda junto. De mais de 4 minutos para perto de 1, com as mesmas conferências. `-j 1` roda um de cada vez.
- **`npm run editor`:** o editor num navegador sem janela, em 33 s. Além dos exemplos, tem casos de digitar, desfazer, guardar, exportar, zoom com acabamento e trocar de vista. Estragando de propósito o pedaço do código que falhou na 1.155.0, o teste acusa.
- **`npm run corpus -- --antes HEAD`:** compara os 677 desenhos em meio minuto e faz uma folha com os que mais mudaram.

### 1.165.0: o pacote do Godot (etapa 2)

- **A folha apertada (`pack=tight`):** copia só os pontos do quadro, e não a folha inteira a cada recorte.
- **O recorte:** cada quadro é lido de fora para dentro, só no que ainda pode aumentar o retângulo.
- No soldado, `-o soldado.tscn` foi de 35 para 23 s, com os arquivos iguais, byte a byte.

### 1.166.0: o aviso de que não salvou (etapa 1)

- Quando o navegador não guarda os arquivos, uma faixa vermelha fica no alto, com um botão que baixa todos. Ela some quando ele volta a guardar. Fechar a página nesse estado faz a pergunta do navegador.

### 1.167.0: o painel Camadas e o desfazer (etapa 4)

- **O painel** cria só as linhas que aparecem e um pouco além. No soldado realista, a página foi de 177 mil para 16 mil elementos, e a tecla, de cerca de 1 s para 0,5 s.
- **O desfazer** guarda até 400 passos ou 100 MB, o que vier antes.
- **Ficou de fora:** esperar a pausa na digitação para ler o código. O desenho ficaria atrás do texto por um instante, e um gesto nessa hora mexeria na linha errada. Do meio segundo que sobra, a leitura é 0,1 a 0,2 s; o resto é o navegador arrumando o texto e a pintura.

### 1.168.0: a folha de leitura, `--review` (etapa 5)

- O desenho, a silhueta, os valores em cinza e pequeno (64 e 32 pixels, ou a escala do `-s`). Uma linha por animação com `-a`, e uma por variante com `--variant all`.
- A silhueta não usa o `art silhouette`: ela é tudo o que aparece no desenho, em preto, sem o fundo do `canvas`.

### 1.169.0: a folha e o Godot em threads, e o `--profile` da exportação (etapa 6)

- **As threads** pintam os quadros inteiros, com o recorte e o normal map, e não só o normal map: medindo, a pintura também pesava. No soldado, `-o soldado.tscn` foi de 23 para 12 s (eram 35 antes da etapa 2). Com `--overlay`, de 126 para 91 s: o que sobra é separar e conferir os adesivos, que continua numa thread só. Os arquivos saem iguais, byte a byte.
- Elas só abrem quando o desenho demora mais que uns 2 segundos, ou com o `-j` escrito. `-j 1` pinta um quadro de cada vez.
- **`--profile`** com `-f sheet`, `-f godot` ou `-o x.tscn` diz o tempo de cada parte.

### 1.170.0: os arquivos grandes e as versões anteriores (etapa 7, primeira parte)

- **Quando não cabe no `localStorage`,** o editor passa os arquivos para o IndexedDB, que aguenta muito mais. O aviso vermelho só aparece se os dois recusarem. Quem tem poucos arquivos não muda de lugar.
- **Arquivo › Versões anteriores…:** as 20 últimas de cada arquivo, com a imagem. Também vale para uma pasta aberta com `--dir`, e traz de volta um arquivo excluído.
- Fechar a página logo depois de digitar também grava: antes, o último meio segundo podia se perder.

### 1.171.0: os avisos do `--check` no editor (etapa 7, segunda parte)

- A mesma conta da linha de comando, um segundo depois da última mudança, na lista de baixo e sublinhada no código. Ela roda no worker. Com o `index.html` aberto direto do disco, onde o navegador não deixa abrir o worker, roda na página, e para se passar de um quarto de segundo.

### 1.172.0: as buscas e o salvar (etapa 8)

- **Buscar e trocar no código** (Ctrl+F com o cursor no código), com Trocar todos num Ctrl+Z só e a opção de palavra inteira. No desenho, o Ctrl+F continua Colar na frente.
- **Buscar um comando** (Ctrl+K): lê os próprios menus, então um item novo já aparece. Também acha as ferramentas.
- **Ctrl+S no mesmo arquivo,** no Chrome e no Edge. O arquivo de cada desenho fica lembrado entre as visitas (o navegador pede a permissão de novo). Se outro programa mudou o arquivo, o editor pergunta antes.
- **O menu Ajuda** aparece inteiro de 861 pixels para cima.

### 1.173.0: copiar o link e a simetria (4.2 e 4.3)

- **Arquivo › Copiar o link deste desenho:** o mesmo formato dos links do guia, com os arquivos de `include` junto. O limite é de 16 mil letras (uns 50 mil de código); acima disso, muitos programas de mensagem cortam o endereço, e o editor avisa.
- **Exibir › Simetria:** o eixo na tela, com um punho para mudá-lo de lugar, e a prévia do outro lado durante o arraste. No código, cada forma ganha a linha do `mirror=`. Texto e símbolos ficam de fora.

### 1.174.0: os testes no GitHub (5.5)

- **A cada envio, o GitHub roda o `npm test`** num Windows (`.github/workflows/testes.yml`), em uns 2 minutos. No primeiro teste, as imagens saíram iguais às deste computador, com as letras também. Se algo falhar, as diferenças ficam para baixar na página do teste.
- O `npm run editor` ficou de fora: ele depende do navegador instalado, e continua rodando aqui.
