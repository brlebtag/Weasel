# 16. Jogo: fases e recursos avançados

[← Jogo: o personagem no Godot](15-jogo-personagem.md) · [Índice](README.md) · [Próximo: Jogo: três vistas →](17-jogo-tres-vistas.md)

Este capítulo continua o [capítulo 15](15-jogo-personagem.md). Ele mostra os blocos para montar as fases (`tileset`), a interface (botões e painéis que esticam, com `ui=`), as transições entre animações, a virada de lado para a frente, o esqueleto de verdade no Godot e a sprite sheet para outros motores de jogo, como a Unity. Cada parte vale sozinha: leia a que o seu jogo precisa. As três vistas, com uma animação só para a frente, o lado e as costas, estão no [capítulo 17](17-jogo-tres-vistas.md).

## Tileset: blocos para montar fases

```
tileset [size=lado | size=largura,altura] [auto] [iso]
tile nome coluna,linha [solid] [oneway] [collision=forma]
```

Com `tileset`, o `canvas` vira uma **folha de blocos**, uma grade de quadrados do mesmo tamanho. Cada `tile` diz qual célula da grade vira bloco e como ela colide. No Godot, o editor de fases pinta o mapa com esses blocos.

<!-- gerar: img/09_tileset.png -s 3 -->
```weasel
canvas 96 32 bg=none
palette ink=#2a1d16 line=2 grama=#6cbf4a terra=#9a6b43 madeira=#c58a4c

tileset size=32

rect terraA 0,6 32,26 c=terra
shape gramaA c=grama ink=line smooth=0.6 : 0,0! 32,0! 32,10! 27,13 22,9 16,13 11,9 5,13 0,10!
rect tabua 32,0 32,10 r=2 c=madeira ink=line
shape rampa c=terra ink=line : 64,32! 96,0! 96,32!

tile chao 0,0 solid
tile plataforma 1,0 oneway
tile rampa 2,0 collision=rampa
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=RY9BbsMgEEX3PsW3vEUVYIfWkVjkKGNCYlQMFpBW7ekrTNpu0MyHr_cwFD4oY1YYJZa7DjHYbidvS7Fw4V0PksRVKHgXrJa4J9pID8ost4lQbEqkh5nUMo3Y6Gpd3c3pjSbTdcV5m21Bdt9Wj7LrkjWllS7grDKZVDD6iLq80m4b4QKjj-FwqGzkLcayav6icAZnvK_tdgreQ74yMUJKNkOoOgrBZpzqxOuDJ5uWBx3F1kPSEkY_zf9gT5VE206_ev8mZ6iJjbLHrKrArOrSfguzUqx2yNG7a8t2T4VuMW0EwThisJ_01a4aoeqY6L3LLgZ9ZD8&nome=guia-16-jogo-avancado-1)

![Três blocos lado a lado: chão com grama, uma tábua e uma rampa](img/09_tileset.png)

Repare:

- `tileset size=32`: blocos de 32×32. O `canvas` de 96×32 tem três colunas e uma linha.
- `tile chao 0,0 solid`: a célula da coluna 0, linha 0 vira o bloco `chao`, que colide no quadrado inteiro. Coluna e linha começam em 0.
- `tile plataforma 1,0 oneway`: colide só por cima. O personagem pula por baixo e para em cima.
- `tile rampa 2,0 collision=rampa`: colide no formato da forma `rampa`, um triângulo.
- Um `tile` sem nenhuma dessas palavras não colide: ele só dá o nome ao bloco.

**Experimente:** troque `tile plataforma 1,0 oneway` por `tile plataforma 1,0 solid`. A tábua vira um bloco sólido: o personagem bate a cabeça nela ao pular.

Exporte com `-f godot` (ou um nome terminado em `.tres`):

```bash
node cli/weasel.js blocos.weasel -f godot -o godot/blocos.tres
```

Saem dois arquivos, que precisam ficar na mesma pasta: a imagem (`blocos.png`) e o **TileSet** do Godot (`blocos.tres`), a lista de blocos que o editor de fases do Godot usa. `--normal` acrescenta o normal map. Dentro do `.tres`, cada célula tem a colisão e o nome:

```
0:0/0/physics_layer_0/polygon_0/points = PackedVector2Array(-16, -16, 16, -16, 16, 16, -16, 16)
0:0/0/custom_data_0 = "chao"
1:0/0/physics_layer_0/polygon_0/points = PackedVector2Array(-16, -16, 16, -16, 16, 16, -16, 16)
1:0/0/physics_layer_0/polygon_0/one_way = true
1:0/0/custom_data_0 = "plataforma"
2:0/0/physics_layer_0/polygon_0/points = PackedVector2Array(-16, 16, 16, -16, 16, 16)
2:0/0/custom_data_0 = "rampa"
```

- `0:0` é a coluna 0, linha 0. Os pontos são contados a partir do **meio** do bloco: `-16,-16` é o canto de cima à esquerda de um bloco de 32.
- O nome vai como dado do bloco. No Godot, `tile_data.get_custom_data("nome")` diz se o bloco é `espinhos`, `moeda`… e o jogo decide o que fazer.

Para ver se o TileSet funciona no Godot de verdade, exporte com `--godot-check` (o mesmo da [cena do personagem](#conferir-a-cena-no-godot---godot-check)):

```bash
node cli/weasel.js blocos.weasel -o godot/blocos.tres --godot-check --godot C:/Godot
```

```
godot/blocos.tres no Godot 4.7.2 (num projeto temporário, com uma cópia da pasta do TileSet):
  ok: carrega: 3 blocos de 32x32, numa folha de 96x32; 3 com colisão
  ok: os 3 nomes batem com os tile do .weasel
  ok: num TileMapLayer, cada um dos 3 blocos devolve o nome dele
o TileSet está certo
```

O Godot abre o `.tres` e confere três coisas (e os terrenos, quando há: veja [abaixo](#bordas-e-cantos-sozinhos-os-terrenos-terrain)):
- **O que ele tem:** o tamanho dos blocos e da folha, e quantos blocos colidem.
- **Os nomes:** cada bloco tem um nome, sem repetir, e os nomes são os dos `tile` do arquivo.
- **No editor de fases:** num `TileMapLayer`, como no jogo, cada bloco é posto numa célula e devolve o nome dele.

Um TileSet pronto também se confere: `node cli/weasel.js godot/blocos.tres --godot-check`. Aí não há o `.weasel` para comparar os nomes. No projeto do jogo, o `weasel_check.gd` confere as cenas e os TileSets da pasta.

### Bordas e cantos sozinhos: os terrenos (`terrain=`)

O topo de uma parede, um lago, um gramado: cada um precisa de bordas e cantos. São 9 blocos em volta (os 4 cantos, as 4 bordas e o meio) e mais 4 cantos de dentro, para quando a área faz uma curva. Montar a fase escolhendo cada um à mão é fácil de errar.

O Godot tem um jeito de fazer isso sozinho: o **terreno**. Cada bloco diz de que terreno ele é e para que lados o terreno continua. No editor de fases, o pincel de terreno escolhe o bloco certo para cada célula.

No `tile`, `terrain=` dá o nome do terreno, e `match=` diz os vizinhos em que ele continua: `n` (em cima), `ne`, `e` (à direita), `se`, `s`, `sw`, `w`, `nw`, ou `all` para os 8. Uma laje cortada em 3×3, e os 4 cantos de dentro, com o recorte no canto do nome:

<!-- gerar: img/16_terreno.png -s 4 --guides -->
```weasel
canvas 80 48 bg=none
palette ink=#1c1c22 line=2 laje=#5a5a66 vao=#2a2a30

tileset size=16

layer blocos
rect laje3 0,0 48,48 c=laje ink=line
rect cc_no_b 48,0 16,16 c=laje
rect cc_no_v 48,0 6,6 c=vao ink=line
rect cc_ne_b 64,0 16,16 c=laje
rect cc_ne_v 74,0 6,6 c=vao ink=line
rect cc_so_b 48,16 16,16 c=laje
rect cc_so_v 48,26 6,6 c=vao ink=line
rect cc_se_b 64,16 16,16 c=laje
rect cc_se_v 74,26 6,6 c=vao ink=line

# onde a laje é cortada em blocos (só nas Guias)
layer corte guide
line c1 c=#ff5a5a w=0.5 : 16,0 16,48
line c2 c=#ff5a5a w=0.5 : 32,0 32,48
line c3 c=#ff5a5a w=0.5 : 0,16 48,16
line c4 c=#ff5a5a w=0.5 : 0,32 48,32
line c5 c=#ff5a5a w=0.5 : 64,0 64,32

tile laje_no 0,0 solid terrain=laje match=e,se,s
tile laje_n 1,0 solid terrain=laje match=w,sw,s,se,e
tile laje_ne 2,0 solid terrain=laje match=w,sw,s
tile laje_o 0,1 solid terrain=laje match=n,ne,e,se,s
tile laje 1,1 solid terrain=laje match=all
tile laje_l 2,1 solid terrain=laje match=n,nw,w,sw,s
tile laje_so 0,2 solid terrain=laje match=n,ne,e
tile laje_s 1,2 solid terrain=laje match=w,nw,n,ne,e
tile laje_se 2,2 solid terrain=laje match=w,nw,n
tile cc_no 3,0 solid terrain=laje match=n,ne,e,se,s,sw,w
tile cc_ne 4,0 solid terrain=laje match=n,e,se,s,sw,w,nw
tile cc_so 3,1 solid terrain=laje match=n,ne,e,se,s,w,nw
tile cc_se 4,1 solid terrain=laje match=n,ne,e,s,sw,w,nw
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jZNBTsMwEEX3OcVI2YBkodhJTYXkNceIpu4AAWOjOCSCG7HmCFwMjWsggjRlk4X935_vb8eiHzHCtoJmC7tb44On4gkdDQNB5x9MKa20SoHrPBkFDu_JlBvcoNYwYjClQoV1VRRD5yjSALF7JSN1UTh8oR52LtgQi57skOAaKsHDRLMFa3gljWH7g8ja1od2x5IKpBZSZ918ezxsa8GbI4YFD2p3oJujHtSOcNmse8ScQ-plk5iDKL3qkpMcdclRll2KEoLfE2BqDz7ewIZ-wD0CPeZy4Sx-vIPHCNfPHcbz3DzrCG6fuz0VbAVWgjXlzQ3fHkymutjAFUdKFTXbLFILolqJij_fonpBVPHZUltZ1CyKasWiWmXRZkGUrk03LErPKh299SE9nRhct4eB-h47f3hAjzjYO0MikohzAOSafhJxEpEhmkME6jQ1AziVPK73wpP4HQ3kGoLOzfwdqBP-k_gTKnIqdSrVHAC5pp94yl-IuzpJHYD030K9Vu2sKj7P9AMSNOvgjBL-B4w88X-X8wvkif8AvyZ-Ag&nome=guia-16-jogo-avancado-2)

![Treze blocos de uma laje cinza: à esquerda, a laje inteira, com o contorno só na borda de fora e linhas vermelhas finas mostrando o corte em 3 por 3; à direita, quatro blocos inteiros, cada um com um recorte escuro num canto](img/16_terreno.png)

- **Os 9 de fora:** o canto de cima à esquerda (`laje_no`) continua para a direita, para baixo e na diagonal entre os dois: `match=e,se,s`. O meio continua para todos os lados: `match=all`.
- **Os 4 de dentro:** cada um continua para todos os lados menos um canto, o do recorte. O `cc_no` tem o recorte em cima à esquerda, então o `nw` fica de fora.
- **Um canto precisa dos dois lados dele:** `ne` sem `n` e `e` dá aviso, porque o Godot nunca escolheria esse bloco.

No Godot, escolha o terreno `laje` no painel do TileMap e pinte com o pincel de terreno. Pintando um anel de 8 por 6, com o meio vazio, o Godot pôs cada bloco no lugar dele:

```
laje_no  laje_n   laje_n   laje_n   laje_n   laje_n   laje_n   laje_ne
laje_o   cc_se    laje_s   laje_s   laje_s   laje_s   cc_so    laje_l
laje_o   laje_l   .        .        .        .        laje_o   laje_l
laje_o   laje_l   .        .        .        .        laje_o   laje_l
laje_o   cc_ne    laje_n   laje_n   laje_n   laje_n   cc_no    laje_l
laje_so  laje_s   laje_s   laje_s   laje_s   laje_s   laje_s   laje_se
```

O `--godot-check` do TileSet confere os terrenos no Godot. Ele pinta duas formas com o pincel de terreno: um retângulo cheio e um anel de grossura 2, que pedem as 4 bordas, os 4 cantos de fora e os 4 de dentro. Em cada célula, ele compara os vizinhos que ela tem com os do bloco que o Godot pôs. Sem o canto de dentro `laje_cc_se`, por exemplo:

```
  ok: terreno laje: 12 blocos, 12 das 47 combinações de vizinhos
  aviso: terreno laje: falta o canto de dentro com o recorte embaixo à direita (os vizinhos n,ne,e,s,sw,w,nw); pintando o anel, o Godot pôs laje, que tem n,ne,e,se,s,sw,w,nw
o TileSet está certo, com 1 aviso
```

- **47 combinações** é quantas existem com os lados e os cantos juntos. Os 13 blocos cobrem as formas de grossura 2 ou mais; um corredor de 1 bloco pede outros (não é aviso: o `--godot-check` só pinta as duas formas).
- **Um bloco que falta é aviso, não erro:** o TileSet continua valendo, mas a fase pintada vai ter um bloco errado naquele lugar.

**Numa linha só: `terrain`.** Os vizinhos dos 13 blocos são sempre os mesmos. Com os blocos nessa arrumação (os 9 em volta em 3×3 e, à direita, os 4 cantos de dentro em 2×2), a linha `terrain` faz as 13 linhas `tile` de uma vez:

```
terrain laje 0,0 solid
```

- `0,0` é a célula do canto de cima à esquerda da arrumação.
- Uma célula que já tem um `tile` ganha só o terreno, e o `tile` fica com o nome e a colisão dele. As celas de um jogo, com os 13 blocos já nomeados, só precisam de `terrain topo 0,1`.
- Uma célula sem `tile` vira um bloco novo: `laje_no`, `laje_n`, `laje_ne`, `laje_o`, `laje`, `laje_l`, `laje_so`, `laje_s`, `laje_se` e os cantos de dentro `laje_cc_no`, `laje_cc_ne`, `laje_cc_so`, `laje_cc_se`.

A ficha completa, com a tabela da arrumação, está na [referência](20-referencia.md#terrain).

**A passagem de um chão para outro: `terrain=` na layer.** Desenhar a grama acabando na terra, em 13 blocos, dá trabalho: cada borda e cada canto à mão. Com `terrain=` na `layer`, você desenha a grama uma vez, por cima da terra, e o Weasel recorta a grama em cada bloco do terreno: do lado em que ela acaba, a beira entra no bloco, ondulada.

<!-- gerar: img/16_passagem.png -s 2 -->
```weasel
canvas 160 96 bg=none
palette terra=#8a6a48
pattern relvado speck c=#7dbf4e bg=#5f9e3a scale=6 amount=0.5

tileset size=32
terrain grama 0,0

layer chao
rect terra 0,0 160,96 c=terra

layer relva terrain=grama,0.25,0.08
rect g 0,0 160,96 c=relvado
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=VY5LDoMwDET3OYUlthFK-aSwyGFMMBQ1JChxkdrTVwS66NbjefMs-h0T3LSCXsMwGx88iQ0dMRMwxYim6FBj04kNmSl6iOR2HAOkjewTrCnu4zA1dLSLduqpRkgWHRkNuIaXZ6PKVgheHCViSMuHTF2JDF88zBFXBCWVEA7fFME-MIhIls_9IzoEZa_Bmnz6fWYTuEAmg6Qqq1aqUnUnYv6vX-5f&nome=guia-16-jogo-avancado-3)

![a grama recortada nos 13 blocos: as bordas e os cantos ondulados, e os 4 cantos de dentro à direita](img/16_passagem.png)

- `0.25` é a borda: quanto a beira entra no bloco (de 0 a 0.5 do bloco). `0.08` é a onda: quanto ela sobe e desce.
- A onda se repete a cada bloco. Por isso, no mapa, dois blocos lado a lado sempre encaixam, em qualquer combinação.
- **Cuidado:** o desenho de dentro (o `pattern`) não se repete a cada bloco. No mapa, a emenda entre dois blocos pode aparecer. Com cor lisa, ou com detalhes pequenos e espalhados, ela quase some.
- A foto no Godot (`--godot-check --foto`) pinta o terreno com o pincel de terreno, para ver as bordas encaixando.

### Enfeites e colisão sob medida: `auto`

Numa fase, muita coisa é só enfeite (flores, pedrinhas, nuvens) e não precisa de `tile`. Com `auto`, toda célula desenhada que não tem `tile` vira um bloco **sem colisão**. E a forma do `collision=` pode ficar numa camada `guide`: ela dá o formato da colisão sem aparecer no bloco.

<!-- gerar: img/09_auto.png -s 3 --guides -->
```weasel
canvas 96 32 bg=none
palette ink=#2a1d16 line=2 pedra=#8a8a96 flor=#ff7aa8 folha=#5ca84a

tileset size=32 auto

layer blocos
rect pedraGrande 0,0 32,32 c=pedra ink=line
rect caule 46,16 4,16 c=folha
ellipse petala 48,14 7 c=flor ink=line
ellipse pedrinha 80,26 12,6 c=pedra ink=line

# a colisão do último bloco: meio bloco, só a metade de baixo
layer colisoes guide
rect meio 64,16 32,16 c=#ff5a5a40 ink=1 inkc=#ff5a5a

tile pedra 0,0 solid
tile pedrinha 2,0 collision=meio
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=ZVA7bsMwDN11igd41WDLjuIW0NxzMBKdCGWswFKKttfpEbp1zcUKy0EzdCGER-r9PM1vlPFk0Rscjm5OM6sLCZfCiPOrawx1obOQOLMzuHBYyDUjjfRkMUlaXDNNe6IRU5ITuWbnaRxIqRKFMxfk-MmuN6BrSUoJffCCgySfslrYl43xZaE5MFrdoje6N_Cu4tXCKr3deroKY7C6sxjW4V1VVSwSL5lx4UJCGEbdDdiva0nLg-RxFpY4nwhjq41FZ7T9r6gaEHySmG9fCSHh9iMlntPm_hlnjve3Rr59g3DmQoERGAeK7-ketlIkzjheY7gHqX9tjdCbLUgzTTva0dBWB906_8Ctza2qWlJOEsMDrFmMblctiTmm2a0Kvw&nome=guia-16-jogo-avancado-4)

![Três blocos: uma pedra quadrada, uma flor cor-de-rosa e uma pedrinha achatada; sobre a metade de baixo do terceiro bloco, um retângulo vermelho transparente](img/09_auto.png)

Repare:

- A flor (coluna 1) **não tem `tile`**. Com `auto`, ela vira um bloco mesmo assim, sem colisão, com o nome `bloco_1_0` (coluna 1, linha 0). Uma célula vazia não vira bloco.
- `tile pedrinha 2,0 collision=meio` usa o `rect meio` como colisão: a pedrinha colide só na metade de baixo do bloco, de y=0 (o meio) até y=16 (a borda).
- O `meio` está numa camada `guide`, então **não aparece** no bloco do jogo. Na imagem, as camadas `guide` aparecem para você ver onde ele fica.

### Blocos retangulares: `size=largura,altura`

Com dois números, `size=` faz blocos que não são quadrados. Meio bloco de altura é bom para pontes, prateleiras e degraus:

<!-- gerar: img/09_tabuas.png -s 3 -->
```weasel
canvas 64 32 bg=none
palette ink=#2a1d16 line=2 madeira=#c58a4c escura=#8a5a30

tileset size=32,16

rect tabuaA 0,3 32,10 r=2 c=madeira ink=line
rect tabuaB 32,3 32,10 r=2 c=madeira ink=line
rect vigaA 0,17 32,14 c=escura ink=line
rect vigaB 32,17 32,14 c=escura ink=line

tile ponteE 0,0 oneway
tile ponteD 1,0 oneway
tile vigaE 0,1 solid
tile vigaD 1,1 solid
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=jY9BCsIwEEX3OcWHbrtI0lq7yULRg0zTQYI1lSat6OklUVBExOU8Hm9mLPmFApoalUZ3MH70LM40cIwM54-m0KR61WBwno3GiXp2E5nCrlqqLTjYOY0traiSQkQ3cOCI4G5sKl2qRoiJbUSkbqYNZFkhYYnJaFjz7OVVacWbvE3iP_biDrms1lmuYc3jrC9ejv4Q8wM4jz7yHrKUGD1f6PqGd1AfOHWTrBDGwfUvmNQnvAM&nome=guia-16-jogo-avancado-5)

![Quatro blocos baixos: duas tábuas claras em cima e duas vigas escuras embaixo](img/09_tabuas.png)

- `size=32,16`: 32 de largura e 16 de altura. O `canvas` de 64×32 tem duas colunas e **duas linhas**. A linha 1 (`0,1` e `1,1`) é a de baixo: as vigas.
- No `.tres`, o tamanho e a colisão seguem o retângulo: `texture_region_size = Vector2i(32, 16)`, e os pontos vão de `-16,-8` a `16,8`.

### Tileset isométrico

Com `iso`, cada célula tem um **losango** na parte de baixo, com a metade da altura da largura; a parte de cima sobra para a altura das caixas e das paredes. Cada bloco vai numa camada `iso=` ([capítulo 14](14-profundidade.md#mapa-isométrico-iso)), com o canto 0,0 na ponta de cima do losango da célula:

<!-- gerar: img/16_tileset_iso.png -s 3 -->
```weasel
canvas 128 64 bg=none
palette ink=#1c1f2b line=2 grama=#8bc34a caixa=#d7a86e

tileset size=64,64 iso

layer grama iso=32,32
rect g 0,0 32,32 c=grama ink=line
layer caixa iso=96,32
rect c 0,0 32,32 c=caixa ink=line thick=32

tile grama 0,0
tile caixa 1,0 solid
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=VY7NCsIwEAbveYqFXnPIH7Ee9mG26VpDYypNEPXpxSYIHvdjhtlA-UEFtBnBO5gWzFtmcafEtTLEvOKgg76YCVLMjAaWnW6EwzgF6wgCxSfhMJ9o9CxEjYkLVyjxzeid9A5i2YRI9OK9qd8BrZHWiJ1DhQWUVHAMELAjecVvrntH5PDO_ueFP68j3YN6jWFFa9pHPaykameDtVRQthTnDw&nome=guia-16-jogo-avancado-6)

![Dois blocos isométricos: um losango de grama e uma caixa de madeira que ocupa a célula até em cima](img/16_tileset_iso.png)

- Na célula de 64×64, o losango é de 64×32. Um quadrado de 32×32 no código vira esse losango, e `thick=32` faz uma caixa que enche a célula até em cima.
- O `.tres` sai no formato isométrico do Godot (*Isometric*, *Diamond Down*), e a colisão de `solid` é o losango. No Godot, use o TileSet num `TileMapLayer` e pinte o mapa normalmente.
- Para um chão sem caixas, `size=64,32` basta. Uma célula mais baixa que a metade da largura dá aviso.

| Linha | Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|---|
| `tileset` | `size=` | o tamanho do bloco | um número (quadrado) ou dois (largura e altura), inteiros, de 2 para cima | 32 |
| `tileset` | `auto` | célula desenhada sem `tile` vira bloco sem colisão | palavra | desligado |
| `tileset` | `iso` | blocos em losango | palavra | desligado |
| `tile` | `coluna,linha` | a célula | inteiros a partir de 0, dentro da grade | (obrigatório) |
| `tile` | `solid` | colide no bloco inteiro | palavra | sem colisão |
| `tile` | `oneway` | colide só por cima; sozinho, no bloco inteiro | palavra | desligado |
| `tile` | `collision=` | colide no formato de uma forma | o nome de uma forma fechada | sem colisão |

As fichas completas estão na referência: [`tileset`](20-referencia.md#tileset) e [`tile`](20-referencia.md#tile).

**Cuidado:**
- Um arquivo tem um `tileset` só (o segundo é erro), e o `canvas` precisa caber pelo menos um bloco.
- Cada célula vira um bloco só, e dois blocos não podem ter o mesmo nome. Uma célula fora da grade é erro.
- `oneway` com `collision=` faz um bloco que colide só por cima no formato da forma: uma rampa ou um meio bloco em que dá para pular por baixo. `solid` com `collision=` dá aviso, e vale o `collision=`.
- Com `-s`, o bloco tem de dar um número inteiro de pixels: `size=32` com `-s 0.3` é erro.

## A interface do jogo: botões e painéis que esticam

```
godot ui=button|panel|progress|separator [slice=margens] [pad=margens] [fontc=cor] [stretch=stretch|tile|fit] [name=Nome] [default]
```

A interface de um jogo precisa de mais do que uma imagem. Um painel tem de **esticar** sem deformar os cantos, porque o inventário e a janela de diálogo têm tamanhos diferentes. E um botão tem **estados**: parado, com o mouse por cima, apertado, desligado. Com `godot ui=`, o desenho vira o **estilo** de um controle do Godot, um `StyleBoxTexture`: a imagem e as margens que não esticam.

<!-- gerar: img/16_interface.png --contact -->
```weasel
canvas 96 40 bg=none
palette ouro=#c9a75a fundo=#5a3a22 brilho=#7a5232 texto=#f0e6d0
variant hover ouro=#ffd27a brilho=#9a6a40 texto=#ffffff
variant pressed fundo=#3a2414 brilho=#4a2e1a texto=#d8c8a8
variant disabled ouro=#777777 fundo=#444444 brilho=#555555 texto=#999999

godot ui=button slice=12 pad=14,8 fontc=texto

rect corpo 2,2 92,36 r=10 corner=notch c=fundo inkc=ouro ink=3
rect luz 8,5 80,6 r=3 c=brilho
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=PY5LjoQwDET3nMISWxYhCb-FD2MS040GxSgENJrTj0g3eSvL0qsqR-GiA6YerIL5hUECVzttnBKDnFGwdhMNHcFyBi9Yd2RIa5jjur0F64E6bTQk_k2C9aK496q6KK4UErzl4vhNWRavByreRD1ZVbxM8fbIx8H-qTSkbWuLaklzS4_qRzfSWFS_HjRv7L-tQ-YJspkS1GWeoClTVS_xkuBccT5TkgDHtjrGVsNOHlvbjLBISA6zVlWRXQIncRfQjYZJN6aHiK26n4EjBknuDQ7zBljDj8N7232h-ejb-Qdj08Gomts14PCz8R8&nome=guia-16-jogo-avancado-7)

![A folha de conferência do botão: os quatro estados, cada um em três tamanhos, com as linhas do corte tracejadas](img/16_interface.png)

A imagem é a **folha de conferência** (`--contact`): cada estado em três tamanhos, esticado como o Godot estica. Repare:

- `ui=button`: o desenho é um botão. A pose parada é o estado normal, e cada `variant` com o nome de um estado (`hover`, `pressed`, `disabled`) vira aquele estado.
- `slice=12`: as margens que **não esticam**, 12 pixels de cada lado. O desenho é cortado em nove pedaços pelas linhas tracejadas: os quatro cantos ficam do mesmo tamanho, as bordas esticam num sentido só e o meio estica nos dois. É o que os programas de jogo chamam de *9-slice*.
- `pad=14,8`: o espaço entre a borda e o texto, 14 pixels dos lados e 8 em cima e embaixo. Sem `pad=`, o espaço é o do `slice=`.
- `fontc=texto`: a cor do texto do botão, um nome da `palette`. Como as variantes trocam o `texto`, cada estado tem a sua cor: branco com o mouse por cima, cinza desligado.
- A faixa de brilho (`luz`) fica toda dentro da margem de cima: ela estica só para o lado. Se ela passasse da linha tracejada, a parte de baixo dela esticaria junto com o meio, e o botão alto ganharia uma faixa grossa.

**Experimente:** troque `slice=12` por `slice=4`. Os cantos mordidos (`corner=notch`) passam a cair no pedaço que estica, e no botão grande eles ficam esticados e tortos.

As margens aceitam 1 número (todos os lados), 2 (os lados, e em cima e embaixo) ou 4 (esquerda, cima, direita, baixo), como em `slice=16,10,16,14`.

### Exportar

Com `-o` terminado em `.tres` (ou `-f godot`), sai uma imagem e um `StyleBoxTexture` para **cada estado**, de uma vez:

```bash
node cli/weasel.js botao.weasel -o ui/botao.tres
```

```
salvo ui/botao.png  96×40, normal
salvo ui/botao.tres  StyleBoxTexture do Godot 4 (normal, slice 12,12,12,12)
salvo ui/botao_hover.png  96×40, hover
salvo ui/botao_hover.tres  StyleBoxTexture do Godot 4 (hover, slice 12,12,12,12)
…
```

O fundo do `canvas` não entra na imagem: a peça sai transparente em volta. Dentro do `.tres` estão a imagem e as margens:

```
[resource]
content_margin_left = 14.0
content_margin_top = 8.0
content_margin_right = 14.0
content_margin_bottom = 8.0
texture = ExtResource("1_tex")
texture_margin_left = 12.0
texture_margin_top = 12.0
texture_margin_right = 12.0
texture_margin_bottom = 12.0
```

Para usar um estilo num botão só: no Godot, escolha o botão e, no Inspetor, arraste o `botao.tres` para **Theme Overrides › Styles › Normal** (e o `botao_hover.tres` para **Hover**…). Para a interface inteira, use o tema do pacote, logo abaixo.

### Os tipos de controle

| `ui=` | No Godot | A pose parada | As variantes |
|---|---|---|---|
| `button` | `Button` | `normal` | `hover` (o mouse por cima), `pressed` (apertado), `disabled` (desligado), `focus` (escolhido pelo teclado ou pelo controle), `hover_pressed` (um botão de ligar e desligar, ligado e com o mouse por cima) |
| `panel` | `PanelContainer` e `Panel` | `panel` | — |
| `progress` | `ProgressBar` (a barra de vida, de carregar) | `background` (o fundo) | `fill` (a parte cheia) |
| `separator` | `HSeparator` (deitada) ou `VSeparator` (em pé, quando o `canvas` é mais alto que largo) | `separator` | — |

O estado que não tem variante usa outro: `hover`, `pressed` e `disabled` usam a pose parada; `hover_pressed` usa o `pressed`; a parte cheia da barra sem `fill` sai igual ao fundo (o Weasel avisa). Uma variante que não é um estado do tipo fica de fora do Godot, com aviso.

Um ícone não precisa de `ui=`: a imagem dele já serve no `TextureRect` e no ícone do botão.

### O foco: `focus`

O `focus` é diferente dos outros estados: o Godot o desenha **por cima** do estado de baixo, quando o botão é escolhido pelo teclado ou pelo controle do videogame. Por isso, a variante `focus` deve desenhar só um anel em volta, com o resto transparente. A cor `#00000000` (os dois últimos dígitos são a transparência) apaga o que a variante não quer:

<!-- conferir -->
```weasel
canvas 96 40 bg=none
palette ouro=#c9a75a fundo=#5a3a22 anel=#00000000
variant focus ouro=#00000000 fundo=#00000000 anel=#ffffff
godot ui=button slice=12
rect corpo 2,2 92,36 r=10 c=fundo inkc=ouro ink=3
rect volta 1,1 94,38 r=11 c=none inkc=anel ink=2
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=Pc89DoMwDAXgnVM8iZWBhJ-WwYcxJiBUFKOQcP4qUOrJlvX5ycL-5ANDj7bGuJBX74qdNxejg6agVMrAr44xJz8plR03bC3Yu43K-lfFyWFlHzGrpOPnnuUj__Nt56uKRSeNSCuNKUb1OLZVHBlbBCcRomFX2MpisFXTI5CpIXRdxOo_Qjkrd9Tc4tQtMkxlMLRV887CQK6_bpDTL2C_&nome=guia-16-jogo-avancado-8)

Sem a variante `focus`, o botão escolhido não ganha nada por cima: o quadro azul do Godot não aparece em cima do desenho.

### O tema do pacote: `_tema.tres`

O [`weasel build`](22-linha-de-comando.md#um-pacote-de-peças-weasel-build) exporta cada peça com `ui=` em `.tres`, sem precisar de linha `export`, e junta todas num **tema** do Godot, o `assets/_tema.tres`:

```
✓ tema  → assets/_tema.tres: Button (botoes/talisma.weasel), PanelContainer e Panel (paineis/inventario.weasel); variações: Talisma, Perigo, Inventario, Janela
```

No Godot, escolha o controle de cima da interface (o `Control` que tem todos os outros dentro) e, no Inspetor, carregue o `_tema.tres` em **Theme**. Todos os botões de dentro ficam com o estilo do botão do tema, todos os painéis com o do painel, sem configurar um por um.

- **Uma peça por tipo é a do tema:** a que tem a palavra `default` na linha `godot`, ou a primeira (pela ordem das pastas e dos arquivos). Com duas peças do mesmo tipo e nenhuma com `default`, o build avisa qual ficou.
- **Todas viram variações:** uma *variação* é um estilo com nome, que um controle escolhe. O nome vem do arquivo (`perigo.weasel` vira `Perigo`) ou do `name=`. No Godot, escolha o botão e escreva o nome em **Theme Type Variation** (`Perigo`): ele fica com o estilo daquela peça.
- As peças continuam num arquivo cada, como no resto do pacote. O tema guarda o caminho de cada `.tres`: deixe a pasta `assets/` inteira dentro do projeto do Godot.

### Conferir se estica: `--contact` e as Guias

```bash
node cli/weasel.js botao.weasel --contact -o conferencia.png
```

A folha de conferência mostra cada estado em três tamanhos (o do desenho, o dobro da largura, o dobro dos dois), com as linhas do `slice=` tracejadas e, com `fontc=`, a palavra `Texto` na cor de cada estado. Uma divisória aparece com uma, duas e três vezes o comprimento. É a imagem para ver se o ornamento quebra antes de abrir o Godot.

No editor, com **Exibir › Guias**, as linhas do `slice=` aparecem tracejadas em cima do desenho.

### Conferir no Godot de verdade: `--godot-check`

A folha do `--contact` imita o Godot. Para ver no Godot de verdade, sem montar um projeto à mão, peça a conferência no build:

```bash
node cli/weasel.js build vitoriano --godot-check --godot C:/Godot
```

```
✓ Godot 4.7.2  → assets/_godot.png: a foto da interface
  Talisma (Button): os 6 estados acharam o estilo certo no tema
  Vida (ProgressBar): os 2 estados acharam o estilo certo no tema
```

- Depois do build, o Weasel monta um projeto do Godot numa pasta temporária, com o `_tema.tres` e as imagens, e abre o Godot. Cada peça com `ui=` aparece numa linha: o botão parado, com o mouse por cima, apertado, desligado, com foco e num tamanho maior; o painel em dois tamanhos; a barra em 30%, 60% e 100%; a divisória.
- **A foto** fica em `assets/_godot.png`. A janela do Godot aparece por um ou dois segundos e fecha sozinha.
- **O relatório** diz, peça por peça, se cada estado achou no tema o estilo que o Weasel gravou. Um estado errado aparece como aviso (`o Godot achou …, e o tema devia dar …`), e o código de saída é 1.
- `--godot` diz onde está o Godot 4: o executável, ou a pasta dele (no Windows, o Weasel usa o `_console.exe`, que escreve no terminal). Sem `--godot`, vale a variável `WEASEL_GODOT`. Sem nenhum dos dois, o build nem começa, e a mensagem diz o que fazer.
- O `--godot-check` não vale com `--watch`, e fica fora do `npm test`: nem toda máquina tem o Godot.

### Repetir em vez de esticar: `stretch=`

Esticar deforma um desenho com detalhes no meio, como uma fileira de pontinhos ou um padrão. `stretch=tile` **repete** as bordas e o meio, como azulejos. `stretch=fit` também repete, mas ajusta o tamanho de cada pedaço para caber um número inteiro deles (sem um pedaço cortado no fim).

<!-- conferir -->
```weasel
canvas 120 120 bg=none
palette fundo=#5a3a22 ouro=#c9a75a brilho=#7a5232
godot ui=panel slice=24 stretch=tile name=Janela
rect moldura 4,4 112,112 r=8 corner=chamfer c=fundo inkc=ouro ink=4
repeat i 0..3
ellipse ponto{i} {30+i*20},60 3 c=brilho
end
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=Jc4xbsMwEETRnqcYQJ0jGBQpxUmxF8gt1tTaIkJxCYpKY_juhpxigF9M8QLnP94wOPve9U5Zs5jCSVoT3PY8K3UTe3YOulelLnzzZWJca0yLUnfhyXln7jprwx6pcJaELcUg5EZsrUoLC7WYBJlXoZ_jwKZKaFg1zXtljP2IYXD9MDhU-kLQmqVSWHi9SUWgNwQx_wY6FEfRaKoU4YYIez57IynFsgmK5qaP-MTD2494cvbZf1p4BPo3G8nzCw&nome=guia-16-jogo-avancado-9)

### Na pixel art

Com `art pixel … small`, a imagem sai com 1 pixel por bloco, e as margens também são divididas pelo tamanho do bloco: `slice=12` com `art pixel size=4 small` vira 3 pixels na imagem. Por isso, as margens devem ser múltiplos do tamanho do bloco; senão, o corte passa no meio de um bloco, e o Weasel avisa.

No Godot, a pixel art pede o filtro sem borrão: **Projeto › Configurações do Projeto › Rendering › Textures › Default Texture Filter = Nearest**.

**Cuidado:**
- Com `ui=`, o `-f godot` sai sempre em `.tres` e com todos os estados: o `--variant` não vale, e `-o botao.tscn` é erro.
- O botão do Godot fica do tamanho do texto mais o `pad=`, e não do tamanho do desenho. Para um botão do tamanho do desenho, ponha esse tamanho em **Custom Minimum Size**.
- `body=`, `root=`, `rig=` e `normal=` são da cena de um personagem: com `ui=`, dão aviso. Num arquivo com `tileset`, o `ui=` não vale (sai o TileSet).
- O `--check` (e o `--info`) confere o texto: em cada estado, compara a cor do `fontc=` com a cor do meio do desenho, e avisa quando o contraste fica abaixo de 3 para 1 (`o texto (fontc=, #555555) quase não se lê no estado normal…`). Abaixo disso, o texto quase não se lê.

## Sair de uma animação sem corte: `from=` e `to=`

```
anim nome from=animação to=animação [frames=n] [fps=n] [every=n]
```

Trocar de animação no jogo é um corte seco: num quadro a bolinha está inclinada no meio da corrida; no seguinte, está parada. Uma **transição** gera os quadros do meio:

<!-- gerar: img/09_transicao.png -f sheet -a all --layout rows -->
```weasel
canvas 64 64 bg=none
palette ink=#2a2433 line=3 pelo=#f0b060

godot root=32,58 name=Bolinha

bone corpo pivot=32,58
bone orelha pivot=32,18 parent=corpo

layer corpo
shape orelhas c=pelo ink=2 bone=orelha : 22,22 26,8 32,18 38,8 42,22
ellipse bola 32,36 20,22 c=pelo ink=line bone=corpo
ellipse olhoE 25,31 3,4 c=ink bone=corpo
ellipse olhoD 39,31 3,4 c=ink bone=corpo

anim run frames=6 fps=12
key 0 corpo=0,0,-12 orelha=0,0,10
key 3 corpo=0,-8,12 orelha=0,0,-10
key 6 corpo=0,0,-12 orelha=0,0,10

anim idle frames=8 fps=6
key 0 corpo=0,0,0
key 4 corpo=0,1,0,1.03,0.97
key 8 corpo=0,0,0

anim stop from=run to=idle
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fY_BbsMgDIbvPIWlXmlFIM1oJV-m7UFIShpUghHJKvXtJ0LTrZo6iQv258-_OxOuZoKmzq89Y6BgWTTezrMFFy64kUbWSoF3waKCaD3hphetaARjZzrRDIloRiX5XkMwo8V38i4MhrGWgoWOUiSI7rpCpUzJ-sH81CsN0SQbZlwGGPPmZlOZZtNg4joyQYc5xZJOQpbhXXYEKbmUIBuuoTiV5hrqXGXWexcnCy15k7uqASky_suXryzKsnidIT_QJ8g9VxUoXkOHLlxegR-gDi9BZoIbIX0F6JMZ7YQN9HHCSrKLvYEoB6Pggm8reT95-VZiIdSD2Gr-TGzvSPOvpARwJ2_XBHpJ0PwJUGz1o1JlwU4oLnaHt6Wnn-hinmaK0CcaMR85E-ZV3w&nome=guia-16-jogo-avancado-10)

![Uma folha com cinco linhas: a bolinha correndo (inclinada para um lado e para o outro), parada (respirando) e três linhas de quatro quadros em que ela sai da corrida e vai ficando reta](img/09_transicao.png)

Repare:

- `anim stop` não vira uma animação. No lugar dela, o Weasel gera as **peças** `stop_0`, `stop_2` e `stop_4`.
- Cada peça começa num quadro do `run` (o número no nome) e termina no primeiro quadro do `idle`. Ela tem 4 quadros (mude com `frames=`), no fps do `run` (mude com `fps=`).
- O `run` é um loop: o jogo pode parar em qualquer quadro. Por isso há uma peça a cada 2 quadros (mude com `every=`). Um `every=` maior gera menos peças, com uma transição menos exata.
- Uma animação `once` (um ataque) sempre acaba no mesmo quadro, então gera uma peça só, a do último quadro. Com `every=` escrito, ela gera também peças ao longo do caminho, para quando o golpe é interrompido.
- Nas peças, ossos e cores mudam aos poucos, e um giro vai pelo caminho mais curto. O que liga e desliga (o `show`, as caixas, o `only=`) troca no meio da peça.
- As peças tocam uma vez e aparecem em toda lista de animações: a folha, o `.tres`, a cena do Godot, o GIF e o player do editor.

**Experimente:** acrescente `every=3` na linha `anim stop`. Saem só duas peças, `stop_0` e `stop_3`.

Com direções, `from=walk to=idle` acha sozinho `walk_right` → `idle_right`, `walk_down` → `idle_down`…, e as peças levam a direção no fim (`stop_0_right`). O nome exato também serve: `from=walk_right to=idle_right`.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `from=`, `to=` | de que animação a peça sai e em qual chega | nomes de `anim`, com ou sem a direção | (obrigatórios) |
| `frames=` | quantos quadros cada peça tem | de 1 a 600 | 4 |
| `fps=` | quantos quadros por segundo | de 1 a 60 | o fps do `from=` |
| `every=` | uma peça a cada quantos quadros do `from=` | de 1 a 600 | 2; numa `once`, só a do último quadro |

**Cuidado:**
- Cada peça custa `frames=` quadros na folha: um `run` de 12 quadros com `every=2` dá 6 peças de 4 quadros, 24 quadros a mais.
- Uma transição não junta com `mix=`, e o `from=` e o `to=` não podem ser peças de outra transição. `loop` numa transição dá aviso: as peças tocam uma vez.

### No jogo: `trocar()`

No Godot, troque de animação com `trocar()` em vez de `tocar()`, e o ajudante escolhe a peça sozinho:

```gdscript
func _physics_process(_delta: float) -> void:
	velocity = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down") * 120.0
	move_and_slide()
	if velocity:
		anim.trocar("run", velocity)
	else:
		anim.trocar("idle", velocity)
```

- **A ida:** quando o personagem para no meio do `run`, o `trocar("idle")` toca a peça do quadro em que o `run` está, arredondando para baixo até uma peça que existe (no quadro 3, a `stop_2`). No fim dela, toca o `idle`.
- **A volta:** quando ele volta a correr, o `trocar("run")` toca a mesma peça **de trás para a frente**, e o `run` continua do quadro em que ela termina. Se o `idle` estava longe do quadro 0, a volta pode dar um pulinho.
- **Sem peças para o par:** entre dois loops, a nova animação continua no mesmo ponto da passada, como no `tocar(acao, dir, true)` ([capítulo 15](15-jogo-personagem.md#no-jogo-a-velocidade-dos-pés)). Na cena por quadros, a troca é seca. Com esqueleto (`rig=bones`), as duas se misturam em 0,2 s; o terceiro parâmetro muda o tempo (`trocar("idle", velocity, 0.4)`; com 0, corta seco).
- Pode chamar o `trocar()` a cada quadro, como o `tocar()`: ele só começa uma troca quando a animação muda. Enquanto a peça toca, não chame `tocar()`: ele corta a peça.

## Virar de lado para a frente: `turn`

```
anim nome from=animação to=animação turn [pairs=parte->parte,…] [born=parte->parte,…]
```

Num jogo visto de cima, cada vista é outro desenho, em camadas com `only=`. Uma transição comum não ajuda aqui: ela mistura as poses, mas as partes de uma vista não existem na outra, e a troca acontece de uma vez no meio da peça. Com `turn`, a peça é uma **virada**: as partes da vista de lado se transformam nas da vista de frente.

<!-- gerar: img/09_virada.png --contact -a idle_right,vira_0_right,idle_down -->
```weasel
canvas 120 120 bg=none
palette ink=#2b2a33 pelo=#e0a050 claro=#f6e2c0 sombra=#00000033

godot root=60,110
bone corpo pivot=60,100
bone cabeca pivot=60,66 parent=corpo

layer chao
ellipse sombra 60,106 26,5 c=sombra

layer lado only=idle_right
ellipse caudaL 34,86 12,6 c=pelo ink=3 bone=corpo
ellipse corpoL 58,84 22,18 c=pelo ink=3 bone=corpo
ellipse cabecaL 66,52 16,15 c=pelo ink=3 bone=cabeca
ellipse focinhoL 81,57 7,5 c=claro ink=2 bone=cabeca
ellipse olhoL 72,47 3,3 c=ink bone=cabeca

layer frente only=idle_down
ellipse corpo 60,84 22,18 c=pelo ink=3 bone=corpo
ellipse barriga 60,88 12,10 c=claro bone=corpo
ellipse cabeca 60,52 16,15 c=pelo ink=3 bone=cabeca
ellipse focinho 60,58 7,5 c=claro ink=2 bone=cabeca
ellipse olhoE 54,47 3,3 c=ink bone=cabeca
ellipse olhoD 66,47 3,3 c=ink bone=cabeca

anim idle_right frames=8 fps=8
key 0 corpo=0,0,0 cabeca=0,0,0
key 4 corpo=0,2,0 cabeca=0,0,4
key 8 corpo=0,0,0 cabeca=0,0,0

anim idle_down frames=8 fps=8
key 0 corpo=0,0,0
key 4 corpo=0,2,0
key 8 corpo=0,0,0

anim vira from=idle_right to=idle_down frames=4 every=4 turn pairs=olhoL->olhoE born=olhoD->cabecaL
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=lZPBbusgEEX3_oqRsqUSYJuwoat2l394GmOcoBDGwm6e8vdPENdNlEZ9teSFZ-ZyuQdsMZ5xAiF5ebu9iRRdNWJw8-zAx6PZyE5iXcPoApmN48hbDjZgIrMZlJOWw0SnLqHZ8PLUdVXtqacZEtFsFGdC8Kqj6MBSGglGf17q_LOOnbP41VAKRkwuzqYoqirgxSWwB6TKheDHyS2mUJZRIBVrwZpr8XM-YE9AMVyM74P7k_z-MK96ix897qBumFYgJFNgTc5YQteQ97W4r4r8tYNWM92AlEzonyUl2A6UYq0EoZhov9OUqVU0kPXxQDvQgrVb2JZkhXgRyW9FFLJiK1mzhZrVYI2Px7vJBcqQubobLD39jfcZM9T_jthhSn5fDkLrDFLwdbtPieTpXwMpIv0LHu_QNs953E6-5RN6Tg6jP8HXHYIh4clNRsMwTkZXR3cBfkVnOOOMLymvH6XdrG15325KWz9X35jnk_rR-9Hu0WFZ9OwTwpDodPN_wEzmwawBd3bpYhqYP1KEEX2aTLlxL69X0B2lWCpvL6_Lpf8H&nome=guia-16-jogo-avancado-11)

![Folha de conferência com três linhas: o bicho de lado respirando, a peça vira_0_right em quatro quadros (o focinho vai para o meio da cabeça, a cauda some, a barriga e o segundo olho aparecem) e o bicho de frente respirando](img/09_virada.png)

Repare:

- **Cada parte acha o seu par** na outra vista, pelo nome (`corpoL` vira `corpo`), pelo osso e pelo lugar. O contorno de uma se transforma no da outra, e as cores se misturam.
- **`pairs=` casa à mão** quando o Weasel escolhe errado. Sozinho, ele casaria o olho de lado com o olho direito, que está mais perto. `pairs=olhoL->olhoE` diz que o olho de lado vira o esquerdo. Vários pares vão separados por vírgula.
- **Uma parte que só existe numa vista nasce ou some.** Ela cresce de dentro de uma parte da outra vista (a barriga nasce do corpo) ou encolhe para dentro dela (a cauda some no corpo).
- **`born=` diz de onde ela nasce** (ou para onde some): em `born=olhoD->cabecaL`, `olhoD` só existe na vista de frente, e nasce da `cabecaL`. A parte que nasce aparece atrás da outra; se couber dentro dela (o olho na cabeça), aparece na frente.
- Na primeira metade da peça, a ordem de pintura é a da vista de lado; na segunda, a da vista de frente. O que aparece nas duas vistas (a sombra) fica como está.
- O resto é como numa transição: `frames=`, `every=`, `fps=`, as peças `vira_0_right`…, o lado espelhado e o `trocar()`. Sem `turn`, o `pairs=` e o `born=` dão aviso.

**Experimente:** apague o `pairs=olhoL->olhoE`. Na virada, o olho de lado corre para o olho direito, e o esquerdo nasce da cabeça.

### Conferir o que casou: `--info`

O `--info` mostra o que o Weasel decidiu:

```
  vira_0_right   4 quadros, 8 fps, once, virada vira: de idle_right (depois do quadro 0) para idle_down
                 vira: olhoL->olhoE, corpoL->corpo, cabecaL->cabeca, focinhoL->focinho
                 nascem: barriga->corpoL, olhoD->cabecaL
                 somem: caudaL->corpo
```

- `vira:` lista os pares. As partes de mesmo nome nas duas vistas também casam, mas não entram na lista.
- `nascem:` e `somem:` dizem de onde cada parte nasce e para onde some.
- As linhas usam a escrita do `pairs=` e do `born=`: para corrigir, copie o par para a linha `anim` e troque a parte.

### A virada no Godot

As peças da virada são quadros como os outros, e o `trocar()` toca a virada de lado para a frente, e de trás para a frente na volta. Com esqueleto (`rig=bones`), os ossos do Godot não sabem trocar uma forma por outra: a virada sai quadro a quadro, numa imagem só, e a exportação avisa. No filme, um ator inteiro também pode virar outro, com as mesmas regras ([capítulo 19](19-filme-atuacao.md#um-ator-vira-outro-morph)).

## Três vistas, uma animação

Num jogo visto de cima, com as **vistas** (`layer … view=`), os desenhos de frente, de lado e de costas usam **um esqueleto só**, cada animação é escrita **uma vez**, e o Weasel gera uma para cada vista: `osso.z=` anda para a frente, `osso.pitch=` e `osso.yaw=` giram em 3D, e a ordem das peças troca sozinha. Elas ganharam um capítulo só delas, com cinco personagens, a conta que o Weasel faz, o editor e os limites: [Jogo: três vistas](17-jogo-tres-vistas.md).

## Esqueleto de verdade: `rig=bones` (experimental)

A cena por quadros guarda **imagens prontas**: o Godot troca de uma para a outra no `fps` de cada animação. Com esqueleto, o Godot recebe os **ossos** e as **peças** do desenho, e calcula o movimento sozinho:

```
godot body=character root=100,190 name=Lagarto rig=bones
```

Sem mudar o arquivo, `--rig` na linha de comando exporta com esqueleto, e `--no-rig` exporta por quadros mesmo com `rig=bones`.

![No Godot, o mesmo personagem andando e golpeando: à esquerda por quadros, aos saltos; à direita com esqueleto, liso](../godot_esqueleto.gif)

| | Por quadros (`rig=frames`, o padrão) | Com esqueleto (`rig=bones`) |
|---|---|---|
| Movimento | pula de quadro em quadro | liso, também em câmera lenta |
| Tamanho | uma imagem por quadro | uma imagem por peça: um personagem grande cai de 1,6 MB para 52 KB |
| No Godot | o tocador troca os quadros | dá para misturar animações e girar ossos pelo código |
| Bom para | pixel art, inimigos pequenos, personagens que mudam muito de forma | o herói, chefes, personagens grandes e macios |

Com o atirador do [capítulo 15](15-jogo-personagem.md#pontos-de-encaixe-point), as duas exportações ficam assim:

```bash
node cli/weasel.js atirador.weasel -o godot/atirador.tscn
node cli/weasel.js atirador.weasel --rig -o godot/atirador.tscn
```

```
salvo godot/atirador.png  490×290, 12 quadros de 120×94 · 25 KB
…
salvo godot/atirador.png  87×94, 3 imagens de peças · 4 KB
…
salvo godot/atirador.tscn  cena do Godot 4 com esqueleto (2 ossos, 3 peças presas aos ossos, 2 pontos, espelhadas: shoot_left) · 12 KB
```

Por quadros, a folha tem os 12 quadros da animação. Com `--rig`, ela tem só **3 peças** (o tronco, o cano e o clarão), e a cena fica assim:

```
Atirador (CharacterBody2D)
├── Visual (Node2D)               ← vira de lado nas animações espelhadas
│   ├── Esqueleto (Skeleton2D)
│   │   └── corpo (Bone2D)        ← um Bone2D para cada bone, um dentro do outro, como o parent=
│   │       └── braco (Bone2D)
│   └── Pecas (Node2D)
│       ├── tronco_0 (Sprite2D)   ← as formas de um mesmo osso viram uma imagem só, que anda com o osso
│       ├── cano_1 (Sprite2D)
│       └── clarao_2 (Sprite2D)
├── saida · pe (Marker2D)         ← os pontos, como na cena por quadros
└── AnimationPlayer
```

- O que **dobra** (uma perna com IK, um tecido, uma forma com `bones=`) vira uma malha que entorta com os ossos.
- O que **muda de forma** (um morph, o `draw`, uma cor animada) troca de imagem, presa ao osso. Partículas, rastro e sombra no chão viram imagens que trocam a cada quadro, fora dos ossos.
- O `ik` é calculado no Weasel: no Godot, o pé não procura o chão sozinho durante o jogo.
- O normal map sai junto, uma imagem por peça. O `above=` e o `below=` também funcionam.
- Um osso que nenhuma animação mexe fica livre para o código do jogo: `$Visual/Esqueleto/corpo/cabeca.rotation = …` faz a cabeça olhar para o mouse.
- Caixas, pontos, eventos, `tocar()` e as animações espelhadas funcionam como na cena por quadros.

**Cuidado:** os giros em 3D do [capítulo 14](14-profundidade.md) (`yaw=`, `pitch=`, `z=` e `iso`) não cabem nos ossos do Godot. Com eles, `rig=bones` dá aviso: exporte por quadros. Nas [três vistas](17-jogo-tres-vistas.md), sim: o giro em 3D vira o giro, a escala e o `skew` de cada `Bone2D`, a ordem que troca vira o `z_index` das peças, e o `turns` mostra e esconde as peças de cada vista. O brilho das camadas (`glow=`) sai desenhado nas peças.

Nas três vistas, o giro em 3D pode **achatar** uma peça: um braço que aponta para quem olha fica fino. A peça é uma imagem pronta, e o Godot a achata com o contorno junto. O quadro do Weasel, ao contrário, desenha a forma de novo, com o contorno inteiro. Quando uma peça achata a menos de um terço da grossura, a exportação avisa, com os ossos e as animações:

```
aviso: as peças dos ossos lanca (até 10%) e bracoD (até 12%) achatam a menos de um terço da grossura em 2 animações (attack_down, attack_up): no esqueleto, a imagem pronta achata e o contorno afina junto, …
```

Confira esses quadros no Godot. Se a peça fina incomodar, use a cena por quadros (`--no-rig`).

## Para outros motores: sprite sheet e `unity`

Uma **sprite sheet** é uma imagem só com todos os quadros, mais um arquivo de texto que diz onde está cada um. Quase todo motor de jogo lê. Esta é a gosma do capítulo 15, agora com o golpe e as caixas de dano:

<!-- gerar: img/09_folha.png -f sheet -a all -->
```weasel
canvas 128 128 bg=none light=-0.6,-0.8
palette ink=#1f2a1c line=4 gosma=#7bd36b

godot body=character root=64,120 name=Gosma

bone corpo pivot=64,120

layer corpo
shape gosma c=gosma ink=line weight=0.3 bone=corpo : 64,52 100,84 106,118! 22,118! 28,84
ellipse olhoE 54,88 5,8 c=ink bone=corpo
ellipse olhoD 76,88 5,8 c=ink bone=corpo

box pes body rect 34,104 60,16
box dano hurt rect 26,56 76,64
box golpe_right hit rect 98,66 28,44 only=attack_right off

anim idle_right frames=8 fps=8
key 0 corpo=0,0,0,1,1
key 4 corpo=0,0,0,1.06,0.94
key 8 corpo=0,0,0,1,1

anim attack_right frames=6 fps=12 once
key 0 corpo=0,0,0,1,1
key 2 corpo=10,0,0,1.25,0.85 golpe_right.show=1
key 4 corpo=0,0,0,1,1 golpe_right.show=0
event 2 golpe
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fZDdbtwgEIXveYqpckssYDEhkbhrlceoMB7baFnGwnTTffvIP6mySlshhDTnzPlmCD5f_QJS2e12o8uUEVIcp-oeRWP4o2gsm33CWhFiPrsHOSgvA6SY0WkYabl49_DU9SfTMTZSTxU66m8uTL74ULFAIarOaC6VgOwv6F7XJsa6lRWozARzvP7xMJb8DcuusGXyM-4YCG5_1zlWPrzhNqloTrCGuT3sBYzmrQIpBLcapDBcSvsNlDpey61mmFKcFwRKE_2AVnNroeUWgov5_Cnuzvgdnsw_jayj3zDjsu0PBUOFk-ZSaDCCS7PJvc8E069Sd10Z3po10-hNHinN-LOsW8EUD9Oz5casU2sNlNPN-Vp9OB82GgbGfI4XiH366B2Kv-DiLAzz4iw74w3E_qFO8PVILreqvq82wnDRPOtNs186ds4d_iCZjSQVUA74H546qvIDqFouGtt-3rxZJnpzf52Py69GwfCKuYLapXc&nome=guia-16-jogo-avancado-12)

![Os 14 quadros das duas animações da gosma numa imagem só](img/09_folha.png)

```bash
node cli/weasel.js gosma.weasel -f sheet -a all --trim -t -o sprites/gosma.png
```

A folha sai em PNG, mais um JSON no formato do TexturePacker e do Phaser: a posição de cada quadro, a duração, as animações (`frameTags`), os eventos, as caixas ligadas e os pontos de encaixe em cada quadro. Veja o [JSON da gosma](img/09_folha.json). O quadro do golpe, com `--trim`:

```json
"attack_right_02": {
  "frame": { "x": 246, "y": 178, "w": 120, "h": 86 },
  …
  "duration": 83,
  "events": ["golpe"],
  "boxes": [
    { "name": "pes", "kind": "body", "shape": "rect", "x": 56, "y": 70, "w": 60, "h": 16 },
    { "name": "dano", "kind": "hurt", "shape": "rect", "x": 56, "y": 46, "w": 76, "h": 64 },
    { "name": "golpe_right", "kind": "hit", "shape": "rect", "x": 104, "y": 46, "w": 28, "h": 44 }
  ]
}
```

- `frame` é onde o quadro está dentro do PNG. `duration` é quanto ele dura, em milissegundos (a 12 quadros por segundo, 83 ms).
- `events` traz o `event 2 golpe`, e `boxes` as caixas ligadas nesse quadro: a `golpe_right` só aparece nos quadros 2 e 3.
- Cada caixa vem pelo **centro** (`x`,`y`, em pixels do quadro) e pelo tamanho (`w`,`h`, ou `r` no círculo). Uma caixa presa a um osso girado traz também o `rot`, o giro em graus.
- Os pontos vão em `points`, com `x`,`y` e o `rot` do osso, só quando ele está girado: `{ "name": "saida", "x": 115.069, "y": 49.134, "rot": -30 }`.
- Nas animações com `feet=`, `meta.frameTags` traz o `groundSpeed`: a velocidade dos pés, em pixels por segundo, na escala da folha.

| Opção da linha de comando | O que faz | Se não escrever |
|---|---|---|
| `-f sheet` (ou `-o x.json`, `-o x.zip`) | a folha e o JSON; com `.zip`, os dois num arquivo só | — |
| `-a idle_right`, `-a "idle walk"` ou `-a all` | as animações da folha; `walk` vale por todas as direções | todas |
| `--trim [folga]` | recorta o espaço vazio em volta, igual em todos os quadros, deixando uma folga (de 0 a 1000 pixels) | sem recorte; com `--trim`, folga de 8 |
| `-t` | fundo transparente | o `bg=` do `canvas` |
| `-s 0.5` | escala | 1 |
| `--layout rows` | uma linha por animação (`grid` é a grade) | `grid` |
| `--cols n` | colunas da grade | automático |
| `--padding n` | o espaço entre os quadros, de 0 a 1000 pixels | 2 |
| `--variant all` | uma folha para cada variante de cor | a cor normal |
| `--overlay` | a folha sem variante e um adesivo por variante, só com o que ela muda ([abaixo](#equipamento-e-outras-versões-no-jogo-o-adesivo---overlay)) | uma folha inteira por variante |

`-f godot` num personagem (sem o `.tscn`) salva só a folha e o `.tres` das animações, sem a cena; `--normal` acrescenta o normal map. A lista completa está na [linha de comando](22-linha-de-comando.md).

**Pixel art:** com `art pixel` ([capítulo 13](13-estilos.md#pixel-art-art-pixel)), a cena do Godot já vem sem suavizar a imagem (`texture_filter` em *nearest*). Com `small`, a folha e a cena saem com 1 pixel por quadrado do pixel art.

### Para a Unity: `unity`

```
unity [unit=n] [root=x,y] [collider=largura,altura[,dx[,dy]]]
```

`unity` acrescenta ao JSON três dados para a Unity: o tamanho da unidade, o pivô e um colisor.

<!-- conferir -->
```weasel
canvas 48 48 bg=none
palette ink=#5a3a10 line=3

unity unit=48 root=24,48 collider=0.75,0.75,0,0.5

ellipse moeda 24,24 18 c=#ffd34d ink=line
rect brilho 20,14 6,20 r=3 c=#fff2b0
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=JY1BCsMgEEX3nmIgWwlGJ62bOYzRSSudajCm0NuXNPB4q8f_MZRP2AH9yfKgUgurLQj3zpDLi4Y5uDAZkFyYnFJHyf0Lpwk9tFo7WdToIVaRnLiRGe-zvqTNOCvFInnbGd6VUwCL2iJMHiIN65ocpv_Pua8axw5Ly_KsYI2eEG7aGmjkrnq1i_kB&nome=guia-16-jogo-avancado-13)

Com `-f sheet -o sprites/moeda.png`, o fim do `moeda.json` fica assim:

```json
"unity": {
  "pixelsPerUnit": 48,
  "pivotBottomLeft": { "x": 0.5, "y": 0 },
  "collider": [0.75, 0.75, 0, 0.5]
}
```

Repare:

- `unit=48`: 48 pixels valem **uma unidade** da Unity. A moeda inteira tem 1 unidade.
- `root=24,48` é o meio da base. No JSON, ele vira `pivotBottomLeft`, contado como na Unity: de 0 a 1, a partir do canto de **baixo** à esquerda (0,5 é o meio, 0 é embaixo).
- `collider=0.75,0.75,0,0.5` é medido **em unidades**, a partir do `root=`: 0,75 × 0,75 de tamanho (36 × 36 pixels), com o centro 0 para o lado e 0,5 **para cima** (24 pixels acima da base, o meio da moeda).
- Sem nenhuma caixa `body`, a cena do Godot também usa esse colisor como corpo. E o `root=` vira a origem da cena do Godot, quando o `godot` não tem `root=`, e do ator num filme.

| Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|
| `unit=` | quantos pixels valem uma unidade | de 1 a 100000 | 100 |
| `root=` | o pivô | dois números | o meio da base do `canvas` |
| `collider=` | o colisor: largura e altura, e o centro para o lado e para cima | de 2 a 4 números, em unidades (os que faltam valem 0) | sem colisor |

## Equipamento e outras versões no jogo: o adesivo (`--overlay`)

Um personagem com várias versões (com e sem a espada, com a armadura, à noite) sai, com `--variant all`, numa folha inteira por versão: o personagem desenhado de novo em cada uma. Com `--overlay`, a versão sem variante sai inteira, e cada variante sai como um **adesivo**: uma folha na mesma grade, só com os pontos que ela muda, e o resto transparente. No jogo, o adesivo vai por cima da folha base, no mesmo quadro.

<!-- conferir -->
```weasel
canvas 120 110 bg=#eef0e6
palette ink=#2a1d16 line=2.5 pele=#e8b48c roupa=#4a7ab0 roupaS=#35597f metal=#b9c1cc
godot root=60,100
bone corpo pivot=60,100
bone braco parent=corpo pivot=74,50

rect tronco 44,30 32,66 r=8 c=roupa ink=line bone=corpo
shape troncoS c=roupaS clip=tronco bone=corpo : 62,24 90,24 90,100 54,100
# o escudo fica entre o tronco e o braço: só aparece na variante armado
ellipse escudo 76,62 12,16 c=metal ink=line hidden bone=braco
rect mao 70,46 9,36 r=4 c=pele ink=line bone=braco

anim golpe frames=6 fps=8 once
key 0 braco=0,0,0
key 2 braco=0,0,-50
key 4 braco=0,0,-20

variant armado show=escudo
variant noite roupa=#2a3550 roupaS=#1c2540 pele=#a08070
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=XVJbjuMgEPznFCX5l10BwTgZiVPkBG3cyVjjAMJMVnuiPcAeYS628iObaH4QFN2lquoOFO80QxsFrRX6q2-YL4qdyDRxrYwxfvjGkB60wzRG9uZni8wT-4aPvT0GlPSZyTeWOurV9jr75tC2p-6CG1eafNOfgg5BXNOQKkpK1TsltVKiT5ERUskJebx_w_tCISFT4Vj9a1FnZauEKBwqakkxJFgrDwoHI51D8UcEvypZ9S-6sTBuJGJ-p8x74_lReUaYxux3umc13uCMNBYntZ9aKbR2ldkggefwOSRcxkDgWAsjPUQt177Q15_0hvnrL2jxEhiRcKcyUqwMKjcakuBpGvPMD7bOSWegjdQOwa8pPq28j8PAcdO4ZrQlcaOETknrcJKHJQWL4JdRfQthaxEUxxuuacqMS6Ebz97hkmd_RIqBxQf_htpG4JVUUq2IeUF-tBtmXzGjhNi97dYwv6dffvP1_yumsfJjdQwd2va5OjqY1qp9yUgdVaf-AQ&nome=guia-16-jogo-avancado-14)

```bash
node cli/weasel.js boneco.weasel --overlay -o godot/boneco.tscn
```

```
salvo godot\boneco.png  236×178, 6 quadros de 76×86 · 8 KB
salvo godot\boneco.tscn  cena do Godot 4, com 2 adesivos (Adesivo_armado, Adesivo_noite) · 5 KB
salvo godot\boneco_armado.png  236×178, adesivo da variante armado: 2494 pontos mudam; por cima da base, dá a variante · 7 KB
salvo godot\boneco_noite.png  236×178, adesivo da variante noite: 12315 pontos mudam; por cima da base, dá a variante · 5 KB
```

No Godot, a cena traz o `Sprite` e um `AnimatedSprite2D` escondido para cada variante (`Adesivo_armado`, `Adesivo_noite`), que toca junto com ele. Para ligar uma variante, use o ajudante:

```gdscript
$AnimationPlayer.variante("armado", true)   # o escudo aparece
$AnimationPlayer.variante("armado", false)  # some
```

- **Quem fica na frente de quem já vem certo.** O escudo fica entre o tronco e o braço, e o braço que gira passa na frente dele. O adesivo é recortado do desenho pronto, quadro a quadro: não importa a ordem das peças. Por isso não dá para fazer com uma folha "atrás do corpo" e outra "na frente": quase toda peça que o personagem segura ou veste fica entre duas peças dele.
- **A troca de cor também vira adesivo** (a variante `noite`), sem shader: um shader que troca uma cor pela outra deixa uma franja na borda, onde o Weasel mistura as cores.
- **A conta da borda:** onde a base e a variante são meio transparentes (o contorno sobre o fundo vazio), o adesivo leva a transparência que, por cima da base, dá exatamente a variante. Conferido no Godot 4.7.2: o herói de `exemplos/heroi3d.weasel` com a espada e o escudo, em 132 quadros, difere do Weasel em 9 pontos, todos de borda.
- **O tamanho:** cada adesivo é uma fração da folha inteira. No herói, a folha tem 469 KB e o adesivo da espada e do escudo, 163 KB.
- **Na folha** (`-f sheet`, ou `-o boneco.png`), saem `boneco.png`, `boneco.json` (o mesmo para os adesivos) e `boneco_armado.png`, `boneco_noite.png`. Com `-f godot`, cada um ganha o `.tres` dele.
- O recorte é o de todas as versões juntas, para tudo caber na mesma grade. `--variant nome` faz só o adesivo daquela variante.

**Cuidado:**
- **Dois adesivos que se cruzam** (a máscara e o elmo, os dois na cabeça) podem não dar a soma: cada um foi feito contra a base sozinha. Nos quadros em que eles se cruzam, o `--overlay` pinta um por cima do outro, como o jogo faz, e compara com as duas variantes juntas, desenhadas (`elmo+mascara`). Só o que se vê vira aviso, com as animações e os quadros:

  ```
  aviso: estes adesivos, ligados juntos no jogo, não dão a soma das variantes (cada um foi feito contra a base sozinha):
    armado e noite por cima da base: 416 pontos diferentes da soma (armado+noite), 2 manchas que se veem, em golpe_down (quadros 0–1); …
  ```

  Os pares em que nada se vê ficam numa linha de informação. Para uma combinação que o jogo liga junto, faça o adesivo dela: `--overlay --variant elmo+mascara` sai com o nó `Adesivo_elmo+mascara`, que o jogo liga no lugar dos dois (`variante("elmo+mascara", true)`).
- **As variantes que o jogo liga uma de cada vez** (os estágios de um personagem) ganham um grupo: `variant estagio1 one-of=estagio show=…`. Os pares do mesmo grupo ficam de fora dessa conferência: ela não avisa deles e não gasta tempo desenhando a soma. No soldado do ZombieEscapeRoom, com 7 estágios, saem 21 pares da conta, e a exportação cai de 272 s para 108 s. Se a `palette` tiver uma cor chamada `one-of`, o `one-of=` troca essa cor, como antes, e um aviso diz.
- Para **ver** duas variantes juntas, sem exportar: `--variant elmo+mascara` vale no PNG, no `--compare`, no `--contact` e no `--diff`.
- **O adesivo só pinta por cima: ele não apaga.** Uma variante que esconde alguma coisa que passa do corpo (a lanterna apagada, sem o brilho em volta da lente) não sai certa como adesivo: o brilho da base continua lá. O `--overlay` confere cada adesivo: ele pinta o adesivo, como fica no PNG, por cima da base, e compara com a variante. A linha do adesivo diz `por cima da base, dá a variante`; ou `18 pontos de borda, até 62: não se vê`, quando sobram só pontos soltos na borda (o antialias de uma peça nova por cima de uma borda meio transparente); ou quantas manchas se veem. Uma mancha é um grupo de pontos vizinhos que passam de 24 (de 255) e em que o que passa de 24, somado, chega a um ponto inteiro. Só quando uma mancha se vê sai um aviso, com onde e o que fazer:

  ```
  aviso: o adesivo da variante apagada não dá a variante por cima da base: 6 manchas que se veem, em golpe_down (quadros 0–5); a maior em golpe_down, quadro 0, na caixa 52,8 a 80,40 do quadro (até 200 de 255; até 144 de transparência a mais, onde a variante apaga alguma coisa da base, e o adesivo só pinta por cima). Para ela, use a folha inteira: ponha a palavra sheet na linha dela (variant apagada sheet …), e o --overlay grava a folha dela no lugar do adesivo
  ```

- **A variante que apaga sai como folha inteira**, com a palavra `sheet` na linha dela:

  ```
  variant apagada sheet hide=brilho
  ```

  O `--overlay` grava a folha inteira dela (`boneco_apagada.png`, com o normal map dela) no lugar do adesivo, na mesma grade. Na cena, ela não ganha nó: fica guardada no `AnimationPlayer`, e o mesmo ajudante troca a folha do `Sprite`, no mesmo quadro, com a animação tocando. Os adesivos das outras variantes continuam por cima dela.

  ```gdscript
  $AnimationPlayer.variante("apagada", true)   # o Sprite passa para a folha da lanterna apagada
  $AnimationPlayer.variante("apagada", false)  # volta para a folha da base
  ```

  Conferido no Godot 4.7.2: com a folha trocada, os 12 quadros do boneco de teste batem com o Weasel (diferença de no máximo 2 em 255). Numa soma (`--variant apagada+armado`), basta uma das partes ter a palavra `sheet` para a soma sair como folha inteira.
- O adesivo não tem normal map: a luz 2D do Godot usa o da base (ou o da folha inteira que estiver no `Sprite`).
- `--overlay` vale na cena por quadros. Com `rig=bones`, é erro: use `--no-rig`.

## Conferir a cena no Godot (`--godot-check`)

A cena que o Weasel exporta pode ser conferida no Godot de verdade, sem abrir a janela dele:

```bash
node cli/weasel.js godot/boneco.tscn --godot-check --godot C:/Godot
```

```
godot/boneco.tscn no Godot 4.7.2 (no projeto C:/jogo):
  ok: carrega, com 3 animações
  ok: as 48 pistas acham o nó e a propriedade
  ok: o Sprite: 18 quadros, todos na folha, e o mostrar_quadro() para em cada um, indo e voltando
  ok: 2 adesivos (Adesivo_armado, Adesivo_noite): a mesma grade do Sprite, e acompanham o Sprite nos 18 quadros
  ok: 1 folha inteira (apagada): a mesma grade, e o variante() troca no mesmo quadro
  ok: 4 texturas, a maior de 1754x1454, 39 MB na memória de vídeo sem compressão
a cena está certa
```

O que ele confere:

- **A cena carrega** e tem o `AnimationPlayer` com o ajudante (`weasel_anim.gd`).
- **Cada pista de cada animação** acha o nó e a propriedade dela. Na cena com esqueleto (`rig=bones`), cada `RemoteTransform2D` também acha a peça.
- **O Sprite** (na cena por quadros): as animações e os quadros que as pistas pedem existem na folha, e o `mostrar_quadro()` para no quadro certo, indo para a frente e voltando.
- **Os adesivos** (`--overlay`): a mesma grade do `Sprite` (as animações, quantos quadros e o tamanho deles), e, em todos os quadros, a mesma animação, o mesmo quadro, o mesmo lado espelhado (`flip_h`) e o mesmo `offset` do `Sprite`. O `variante("nome", true)` mostra o adesivo, e o `false` esconde.
- **As folhas inteiras** (`variant … sheet`): a mesma grade, e o `variante()` troca a folha no mesmo quadro e volta para a da base.
- **As texturas:** quantas a cena carrega (a folha, os adesivos, as folhas inteiras e os normal maps), a maior e a memória de vídeo sem compressão. Uma textura com mais de 4096 pontos de lado sai como `aviso` (em amarelo, e a saída continua 0): muitos celulares não abrem, e alguns param em 2048. Exporte com um `-s` menor, ou com a [folha apertada](#a-folha-apertada-packtight).

A própria exportação já diz isso, numa linha depois dos arquivos:

```
na memória de vídeo: 4 texturas, a maior de 1754×1454, 39 MB sem compressão (uns 9,7 MB com a VRAM Compressed do Godot)
```

Os adesivos e as folhas inteiras contam inteiros: a cena carrega todos, mesmo os desligados. Acima de 4096 de lado, sai o aviso, com o `-s` que cabe. A [folha apertada](#a-folha-apertada-packtight) encolhe a folha e, mais ainda, os adesivos.

Cada erro sai numa linha, com a animação e o quadro, e a saída é 1:

```
  erro: golpe_down, quadro 4 (voltando): o mostrar_quadro() deixou o Sprite em golpe_down 5, e a pista diz golpe_down 4
  erro: Adesivo_armado: o quadro de golpe_down mede (80.0, 90.0), e no Sprite (88.0, 90.0)
```

- **O script fica com a cena.** O `--godot-check` grava o `weasel_check.gd` ao lado da cena. Ele roda também sem o Weasel, no projeto do jogo: `godot --headless --path <projeto> -s res://<pasta>/weasel_check.gd` confere todas as cenas e os TileSets do Weasel daquela pasta (ou só os que vierem depois de `--`).
- **O TileSet** se confere do mesmo jeito: `-o blocos.tres --godot-check` ([acima, no tileset](#tileset-blocos-para-montar-fases)).
- **Sem o Godot** (sem `--godot` e sem a variável `WEASEL_GODOT`), o Weasel só grava o script e diz o comando para rodar no projeto.
- **Onde ele roda:** no projeto do Godot em que a cena está (a pasta com o `project.godot`, subindo a partir da cena). Fora de um projeto, num projeto temporário, com uma cópia da pasta da cena, que é apagado no fim.
- **Exportar e conferir de uma vez:** `node cli/weasel.js boneco.weasel --overlay -o godot/boneco.tscn --godot-check`. Com um `.weasel`, o `-o` com a cena é obrigatório.
- O `--godot-check` não vale com `--watch`, e fica fora do `npm test`: nem toda máquina tem o Godot. O do `weasel build` ([acima](#conferir-no-godot-de-verdade---godot-check)) confere a interface; este, a cena do personagem.

### A foto: o que o Godot desenha de verdade (`--foto`)

O `--godot-check` confere a cena por dentro: os nós, as pistas, os quadros. Ele não vê a imagem. Com `--foto`, o Godot abre uma janela e fotografa cada quadro de cada animação, também os espelhados; com cada variante ligada, o primeiro quadro e o do meio. O Weasel monta o mesmo quadro a partir das folhas e compara, ponto a ponto:

```bash
node cli/weasel.js godot/boneco.tscn --godot-check --foto --godot C:/Godot
```

```
a foto no Godot 4.7.2 (com janela, num projeto temporário): 36 quadros, comparados com os das folhas
os 36 quadros batem com as folhas (cada ponto, até 8 de 255); a folha da foto: godot/boneco_foto.png
```

- **O que ela pega:** o que o Godot desenha diferente do que está nas folhas. Por exemplo, um adesivo fora do lugar (o adesivo é posto no quadro do `Sprite`), um quadro espelhado errado, ou o recorte da folha apertada (`pack=tight`) no lugar errado.
- **A folha da foto** (`boneco_foto.png`, ao lado da cena): sem diferença, o primeiro quadro de cada animação, como o Godot desenhou. Com diferença, cada quadro diferente em três imagens: a foto, o quadro das folhas e a diferença em vermelho.
- **A tolerância:** até 8 de 255 em cada ponto, e até 32 nas bordas meio transparentes, onde a mistura do Godot arredonda diferente.
- **O quadro em meio ponto:** quando o `offset` do `Sprite` termina em ,5, o Godot desenha cada ponto entre dois da tela. Com o filtro linear, o quadro sai borrado; com o de pixel, o Godot pula uma coluna e repete outra. Desde a versão 1.131.0, a exportação deixa o `offset` sempre inteiro (o desenho anda no máximo meio ponto, e as imagens não mudam). Numa cena exportada antes, o `--godot-check` avisa, mesmo sem a foto, e a foto não conta como erro os quadros que diferem só por isso: exporte a cena de novo.

**Na cena com esqueleto** (`rig=bones`), não há folhas para comparar: a foto compara cada quadro com o que o Weasel desenha do `.weasel`. Por isso, ela roda a partir do desenho, que é exportado antes:

```bash
node cli/weasel.js boneco.weasel -o godot/boneco.tscn --godot-check --foto --godot C:/Godot
```

```
a foto no Godot 4.7.2 (com janela, num projeto temporário): 100 quadros da cena com esqueleto, comparados com os do desenho
os 100 quadros batem com o desenho (as peças giram no Godot: um ponto pode andar 1 para os lados; no pior quadro, 4 pontos fora, e o limite é 50); a folha da foto: godot/boneco_foto.png
```

- **A tolerância é outra:** no esqueleto, as peças são imagens prontas que giram e esticam no Godot, e a borda muda um pouco. Um ponto vale quando bate com algum dos 9 em volta dele na foto (até 60 de 255), e um quadro só conta como diferente com mais de 50 pontos fora.
- **O que ela pega:** a peça que achata nas três vistas (a imagem pronta afina, e o contorno junto; veja [Esqueleto de verdade](#esqueleto-de-verdade-rigbones-experimental)), uma pista no osso errado, a espelhada virada do lado errado. No Carcereiro do jogo de exemplo, ela achou o pé de cabra achatado nas animações de costas, o mesmo que o aviso da exportação dizia.
- **A folha da foto** mostra cada quadro recortado em volta do personagem: a foto, o quadro do Weasel e, em vermelho, só os pontos que ficaram fora.
- **Numa cena pronta** (`boneco.tscn --godot-check --foto`), a foto do esqueleto não roda: ela precisa do desenho.

**No TileSet** (`blocos.tres --godot-check --foto`, ou `-o blocos.tres` a partir do desenho), o Godot põe cada bloco numa célula de um `TileMapLayer`, com o nome embaixo, e pinta cada terreno com o pincel de terreno: um retângulo e um anel.

```
a foto no Godot 4.7.2 (com janela, num projeto temporário): 13 blocos num TileMapLayer, comparados com os quadrados da folha; o terreno pintado com o pincel de terreno
os 13 blocos batem com a folha (cada ponto, até 8 de 255); a folha da foto, com os nomes e a pintura dos terrenos: godot/blocos_foto.png
```

- **A comparação** é de cada bloco com o quadrado dele na folha. Ela pega o que o Godot desenha diferente da folha: uma cor (`modulate`) no bloco, o filtro, o lugar do desenho no iso (`texture_origin`). Um erro no próprio desenho não aparece aqui, porque ele está na folha também: para isso, olhe a folha da foto.
- **A pintura dos terrenos** mostra as bordas e os cantos encaixando, como no mapa. O `--godot-check` já confere, sem foto, se cada célula ganhou o bloco certo; a foto é para ver.
- No iso, os blocos ficam lado a lado na foto, e a pintura vira um losango.
- **Precisa de uma janela:** a foto não roda sem tela (`--headless`), e fica fora do `npm test`.

## A folha apertada (`pack=tight`)

Na folha de sempre, cada quadro ocupa uma casa da grade, do tamanho do maior quadro. Num personagem grande, quase toda a casa é transparente: o braço erguido do golpe deixa espaço vazio em todos os outros quadros. E o adesivo é pior: ele é uma folha do mesmo tamanho, quase toda vazia. No Godot, o vazio pesa igual ao desenho na memória de vídeo.

Com `pack=tight` na linha `godot`, cada quadro guarda só a caixa em volta do desenho, e os pedaços vão para uma folha apertada. Os quadros iguais (o personagem parado repete muitos) dividem o mesmo pedaço:

```
godot body=character root=180,352 name=Cobaia pack=tight
```

A Cobaia do jogo de exemplo, exportada com `-s 0.5 --overlay`:

```
sem pack=tight:  na memória de vídeo: 2 texturas de 2056×2264, 36 MB sem compressão
com pack=tight:  salvo cobaia.png  1332×1322, 162 quadros de 156×172, recortados em 142 pedaços (pack=tight)
                 salvo cobaia_alerta.png  274×270, recortados em 95 pedaços (pack=tight), adesivo da variante alerta: …
                 na memória de vídeo: 2 texturas, a maior de 1332×1322, 7 MB sem compressão
```

No Godot, nada muda para o jogo. Cada pedaço é um `AtlasTexture` com o `margin`: o espaço em volta, que devolve o quadro ao tamanho de sempre. O `Sprite`, os adesivos, o `mostrar_quadro()` e o `variante()` funcionam igual, também com o lado espelhado e com o filtro linear.

- **Onde vale:** no `.tscn` por quadros, no `--overlay` (a base, cada adesivo e cada folha inteira, cada um com a sua folha apertada) e no `-f godot`. O JSON do `-f sheet` continua em grade.
- **Conferir:** o `--diff` de duas folhas lê o `margin` do `.tres`, então a folha apertada se compara com a de antes: `node cli/weasel.js godot/cobaia.png --diff antes/cobaia.png` deve dizer "nada mudou". O `--godot-check` diz "com os quadros recortados (pack=tight)" na linha das texturas.
- **Sem a palavra, nada muda:** a grade continua sendo o padrão.

## Opções dos recursos avançados

| Linha | Opção | O que faz | Valores | Se não escrever |
|---|---|---|---|---|
| `tileset` | `size=`, `auto`, `iso` | o tamanho do bloco, os enfeites automáticos, os losangos | 1 ou 2 inteiros de 2 para cima; palavras | 32; desligados |
| `tile` | `solid`, `oneway`, `collision=` | como o bloco colide | palavras; o nome de uma forma fechada | sem colisão |
| `anim` | `from=`, `to=` | uma transição | nomes de `anim` | — |
| `anim` | `frames=`, `fps=`, `every=` | os quadros, o fps e o espaço entre as peças | 1 a 600; 1 a 60; 1 a 600 | 4; o do `from=`; 2 |
| `anim` | `turn`, `pairs=`, `born=` | a virada e o casamento das partes | palavra; pares `parte->parte` | casamento automático |
| `godot` | `rig=` | por quadros ou com esqueleto | `frames` ou `bones` | `frames` |
| `godot` | `pack=` | os quadros numa grade ou recortados numa folha apertada | `grid` ou `tight` | `grid` |
| `godot` | `ui=` | a peça vira o estilo de um controle da interface | `button`, `panel`, `progress` ou `separator` | uma cena de personagem |
| `godot` | `slice=`, `pad=` | as margens que não esticam e o espaço até o texto | 1, 2 ou 4 números | nenhuma (estica tudo); as do `slice=` |
| `godot` | `fontc=`, `stretch=`, `default` | a cor do texto, esticar ou repetir, a peça do tema | uma cor; `stretch`, `tile` ou `fit`; palavra | a cor do Godot; `stretch`; a primeira peça |
| `unity` | `unit=`, `root=`, `collider=` | os dados da Unity | 1 a 100000; dois números; 2 a 4 números | 100; o meio da base; nenhum |

As fichas completas estão na referência: [`tileset`](20-referencia.md#tileset), [`tile`](20-referencia.md#tile), [`anim`](20-referencia.md#anim), [`godot`](20-referencia.md#godot) e [`unity`](20-referencia.md#unity). As opções das três vistas estão no [capítulo 17](17-jogo-tres-vistas.md#opções-das-três-vistas).

**No editor:** com **Exibir › Guias**, o tileset mostra a grade, o nome de cada bloco e a colisão, e uma peça com `ui=` mostra as linhas do `slice=` ([capítulo 23](23-editor.md#jogo)).

## Juntando tudo

Um conjunto de blocos para uma fase de plataforma, e uma fase de teste montada com eles. Os blocos ficam num arquivo de componentes, o `pecas.weasel`, e dois arquivos usam esse arquivo com `include` ([capítulo 6](06-componentes.md)): o tileset, que vai para o Godot, e a fase de teste, para ver os blocos juntos antes de abrir o Godot.

<!-- arquivo: pecas.weasel -->
<!-- conferir -->
```weasel
palette ink=#2a1d16 line=2 grama=#6cbf4a terra=#9a6b43 pedra=#8a8a96 madeira=#c58a4c ouro=#ffd34d flor=#ff7aa8 folha=#4f9a3c

def chao
  rect solo 0,6 32,26 c=terra
  ellipse pedrinha 22,24 4,3 c=#7d5634
  shape topo c=grama ink=line smooth=0.6 : 0,0! 32,0! 32,10! 27,13 22,9 16,13 11,9 5,13 0,10!
end

def terra
  rect solo 0,0 32,32 c=terra
  ellipse pedrinha1 9,10 4,3 c=#7d5634
  ellipse pedrinha2 23,24 5,3 c=#7d5634
end

def rampa
  shape solo c=terra : 0,32! 32,0! 32,32!
  stroke topo w=5 c=grama : 0,30 32,-2
end

def tabua
  rect prancha 0,2 32,10 r=2 c=madeira ink=line
end

def meio
  rect laje 0,16 32,16 r=3 c=pedra ink=line
end

def espinhos
  shape pontas c=#d8dce6 ink=line : 0,32! 4,18! 8,32! 12,18! 16,32! 20,18! 24,32! 28,18! 32,32!
end

def flor
  rect caule 15,18 3,14 c=folha
  ellipse petala 16,16 6 c=flor ink=line
  ellipse miolo 16,16 2 c=ouro
end

def moeda
  ellipse disco 16,16 9 c=ouro ink=line
  rect brilho 13,10 3,10 r=1 c=#fff2b0
end
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=fVPbrpwwDHznK7ziNa1yIwtHyseYJBR6AkGBVX-_cthlOW3VF5SRxvbM2KwYw74HmJZPW0sUXhiI0xKshB8ZZ7S1cf2gEfaQM9q6Q9NrBWvwhFpssTMwow8TYde0qB2kR062HgavtIchpkzgjtjCkOKIttZDh8pVlQ8DuBFTBZCD22FLMQFnBpRk0oCzZWoFEGKc1i2UudMyIkjJpAbNFDhb331jlK4AthHXAHtaEzhb9BdjZAi2OaV9tPy7gQ_gjN9oyPEV_AbyzoSith0IQ08hWAcNvTgRqrD4Q_BL01UxpzZK_kexgI4J_pfiP2kSpCJnzRfeOTvjvOJptAx_jiymlLy4UvJGzD2nz2cmv2xz5lLoRfY3efGG_eP0tmZc3IjAmTxSgmzJ4nPdZ7Tv8jlM5y4j_gwUXVmmMJAtOSqH84_KsK3TMqbt9LamZceNMvCtd8G8F_kyqplob9CWt5AFCFOQ5AVJfaC2oGci50S6y5dWh48YQDRMtKCY0OBsudQvC9oxYrkNA3SaVP828ibOE23l4FFa9DNcEkrBX9v6aXMvdvdkX7sWeX2e4phAKNqBOhYhKJphGGTPqftv&nome=pecas)

O tileset põe um componente em cada célula:

<!-- gerar: img/16_blocos.png -s 3 --guides -->
```weasel
canvas 128 64 bg=none
include "pecas.weasel"

tileset size=32 auto

layer blocos
use chao 0,0
use terra 32,0
use rampa 64,0
use tabua 96,0
use meio 0,32
use espinhos 32,32
use flor 64,32
use moeda 96,32

layer colisoes guide
shape colRampa c=#ff5a5a40 ink=1 inkc=#ff5a5a : 64,32! 96,0! 96,32!
rect colMeio 0,48 32,16 c=#ff5a5a40 ink=1 inkc=#ff5a5a

tile chao 0,0 solid
tile terra 1,0 solid
tile rampa 2,0 collision=colRampa
tile tabua 3,0 oneway
tile meio 0,1 oneway collision=colMeio
tile espinhos 1,1
tile moeda 3,1
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=hZDNboMwEITvfopNekUVBoKSSjxCL32DjVmCVceLWGiUPn3lH5By6sXSjD3j0WfQ_6CArs7QNnC9dZ49KeuNW3uC40QG5f1BKOSOSi3WkdACYn-pqyvAdWGlHD5phqtjw6JWITAjMpRFGcVC84xQV1nOeJ8Q2ma7xeuKcGmzvJMNybqKimSyfmQJ6WwNjueQzvLO1Md4XW07DDsrTAK31fakZMSJgvkVPzbd2zCc8IRNCdZ_dzqcuwkfqfsQFx1S8UHNZJZQ8ZnWNecwSLf_lCVcOwwQdrZPXmKiX81EpirK8JWzYtl32-4ci7DqogT29MBncjMznc3XdJicnu0wdaFzMMKrC_0H&nome=guia-16-jogo-avancado-16&junto=fVPLjpwwEPyVnuHqrPwAD6zkP5lLj20CWWMjw2gPUf591Z4HwybKBbnkcndVdfP7OHuLy9unx8WH4_txxuDX1cMYP0wlUTihIYzRGwk_M05oKm0vfY2w-pzRVB3qS61g9o5Qiy12GiZ0fiRsmxZrC-mak6n63qnaQR9SJnBCbKFPYUBT1X2Hyp7jOTrfgx0wnSNA9naFJYUEnGlQkkkN1pTGdO1DGOfFl95jHBCkZLKGmimwpjq5RquaeMuAs4c1zQmsKSaKO3IFy5TSOhj-puEdOOMHanP7Cn4AeWJCUd0OhKajEKyDhk6cCOfoo3vIfgp71c2plJL_0y2gY4L_rfs7T4JUZLDZE18UZJxm3CwXCffGxZ6SL_6UPBTqmtPHPZ5P0zwjKvyi_ofc28TLdbM5Z4x2QOBM3kKDbMjtfQWeSe9KTH7cBhzwl6c0y4SFhmzIXlmof7_2yzzGIS2b0TnFFRcKxbXOer3N9-G6ZqI9QFvOQhYgdEGSFyTrG2oLesTz0pXW9qnZ4jV4EA0TLSgmarCmbPJ-bCsGLHujgRaXKrw42pjTSIO6ESk7-l32eSXvdrXduNjHi-7-Yle6qLzkMQwJhKKxqNtsBKXU97288NLi-OcL)

![Oito blocos numa grade de quatro por dois: chão com grama, terra, rampa e tábua em cima; meio bloco de pedra, espinhos, uma flor e uma moeda embaixo. A rampa e o meio bloco têm a colisão marcada em vermelho](img/16_blocos.png)

E a fase de teste usa os mesmos componentes, com `repeat` ([capítulo 5](05-contas.md)):

<!-- gerar: img/16_fase.png -->
```weasel
canvas 480 256 bg=#bfe3f5
include "pecas.weasel"

layer nuvens
ellipse nuvem1 90,44 34,14 c=#ffffff
ellipse nuvem2 360,30 44,16 c=#ffffff

layer fase
repeat i 0..5
  use chao {i*32},224
end
use espinhos 192,224
use espinhos 224,224
use chao 256,224
use rampa 288,192
use terra 288,224
repeat i 10..14
  use chao {i*32},192
  use terra {i*32},224
end
repeat i 3..5
  use tabua {i*32},128
  use moeda {i*32},96
end
use meio 384,160
use moeda 384,128
use flor 32,192
use flor 128,192
use flor 448,160
```

[✎ Abrir na página](https://brlebtag.github.io/Weasel/#codigo=bZDRboQgEEXf-YrJ7ltDDAxo8GE_BnXskiAa0G2apv_eiBu2NuVtzty5uZfehodNoI0ArBvo3m_XbiQ11syF3m8DwWWh3qbqg2wif2HM20-KELYHhcTIe7ckyuMkoRVca1CaSw397TrmdxYhqEZwJUBrLptfqqfxaBOxSAvZFRyIqqoZwJYI-rud4cu9KfzmiJpRGNjOKS0u3OcEssW8OEFEXWB2wLopINppsYDGcNliJivFeJBdU2JIUVVS_xNkvzvocfknXzFQrx6r7bYilGieeJppKLhtSr2J3AzK7J8l2EuYCZpMRj9HUFhK5FmiOQOtze7xAw&nome=guia-16-jogo-avancado-17&junto=fVPLjpwwEPyVnuHqrPwAD6zkP5lLj20CWWMjw2gPUf591Z4HwybKBbnkcndVdfP7OHuLy9unx8WH4_txxuDX1cMYP0wlUTihIYzRGwk_M05oKm0vfY2w-pzRVB3qS61g9o5Qiy12GiZ0fiRsmxZrC-mak6n63qnaQR9SJnBCbKFPYUBT1X2Hyp7jOTrfgx0wnSNA9naFJYUEnGlQkkkN1pTGdO1DGOfFl95jHBCkZLKGmimwpjq5RquaeMuAs4c1zQmsKSaKO3IFy5TSOhj-puEdOOMHanP7Cn4AeWJCUd0OhKajEKyDhk6cCOfoo3vIfgp71c2plJL_0y2gY4L_rfs7T4JUZLDZE18UZJxm3CwXCffGxZ6SL_6UPBTqmtPHPZ5P0zwjKvyi_ofc28TLdbM5Z4x2QOBM3kKDbMjtfQWeSe9KTH7cBhzwl6c0y4SFhmzIXlmof7_2yzzGIS2b0TnFFRcKxbXOer3N9-G6ZqI9QFvOQhYgdEGSFyTrG2oLesTz0pXW9qnZ4jV4EA0TLSgmarCmbPJ-bCsGLHujgRaXKrw42pjTSIO6ESk7-l32eSXvdrXduNjHi-7-Yle6qLzkMQwJhKKxqNtsBKXU97288NLi-OcL)

![Uma fase de plataforma: chão de grama, um buraco com espinhos, uma rampa que sobe para um chão mais alto, uma plataforma de tábuas com três moedas, um meio bloco de pedra com uma moeda em cima e flores](img/16_fase.png)

- **Os blocos sólidos:** `chao` e `terra` colidem no bloco inteiro.
- **A rampa:** colide no triângulo `colRampa`, desenhado numa camada `guide`.
- **As plataformas:** a `tabua` é `oneway`. O `meio` é `oneway` com `collision=`: colide só por cima, e só na metade de baixo.
- **Os blocos sem colisão:** `espinhos` e `moeda` só têm o nome. No Godot, o jogo lê o nome do bloco em que o personagem encosta e decide: espinho machuca, moeda soma ponto. A flor vira o bloco `bloco_2_1`, com o `auto`.
- **A fase de teste** não vai para o jogo: no Godot, você pinta a fase com o TileSet. Ela serve para ver se os blocos combinam, e muda sozinha quando você muda um componente do `pecas.weasel`.

**Experimente:** no `pecas.weasel`, troque a cor `grama=#6cbf4a` por `grama=#c9a227`. A grama vira palha no tileset e na fase de teste ao mesmo tempo.

### Os personagens na fase de teste: um filme de um quadro

Para ver o personagem na escala da fase, não precisa de imagem no meio. Um [filme](18-filme.md) põe a fase e os personagens juntos, cada um como um `actor`, e o `--frame 0` tira um quadro só:

```weasel
film fps=24 dur=1s
canvas 480 256 bg=#bfe3f5
actor fase "fase.weasel" 0,0
actor heroi "heroi.weasel" 120,224 anim=idle
```

```bash
node cli/weasel.js amostra.weasel -o amostra.png --frame 0
```

- **O lugar:** cada ator vai para o `x,y` dele. O ponto que vai para lá é o `origin=` do ator, ou o `root=` do `unity` do arquivo dele; sem os dois, o canto de cima à esquerda.
- **A animação e o quadro:** `anim=` escolhe a animação; com as vistas, use o nome com a direção (`anim=idle_down`).
- **No escuro:** um `ambient` e uma `light` no filme iluminam a fase e os personagens ao mesmo tempo, cada um no lugar dele. O personagem sob a lanterna fica claro, e o que está longe dela fica escuro. Um ator com `unlit` fica fora da luz.
- **Os caminhos** são relativos ao arquivo do filme: ele pode apontar para os arquivos do jogo (`"../personagens/heroi.weasel"`) sem copiar nada.
- **Cuidado:** uma `light` escrita dentro da fase ilumina só a fase. Para iluminar os personagens também, ponha a luz no filme.

## Resumo

- `tileset` faz do `canvas` uma folha de blocos; cada `tile` dá o nome e a colisão (`solid`, `oneway`, `collision=`). `auto` faz os enfeites, e `iso` faz blocos em losango.
- `godot ui=` faz de um desenho o estilo de um botão, painel, barra ou divisória do Godot: as variantes viram os estados, `slice=` diz o que não estica, e o `weasel build` junta tudo no tema `_tema.tres`.
- `from=` e `to=` geram as peças de transição entre animações, e `trocar()` as toca no Godot. Com `turn`, a peça é uma virada entre duas vistas.
- Com as vistas (`layer … view=`), os desenhos de frente, de lado e de costas usam um esqueleto só: cada animação é escrita uma vez, `osso.z=` anda para a frente, e o Weasel gera uma animação por vista, com a ordem que troca sozinha ([capítulo 17](17-jogo-tres-vistas.md)).
- `rig=bones` exporta os ossos e as peças, para um movimento liso e uma folha menor.
- `-f sheet` faz a sprite sheet com o JSON de quadros, eventos, caixas e pontos, para qualquer motor; `unity` acrescenta os dados da Unity.

[← Jogo: o personagem no Godot](15-jogo-personagem.md) · [Índice](README.md) · [Próximo: Jogo: três vistas →](17-jogo-tres-vistas.md)
