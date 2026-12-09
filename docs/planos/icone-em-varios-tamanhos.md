# Ícone em vários tamanhos: conferir um logo ou um ícone numa imagem só

**Situação:** feito em 09/12/2026, na versão 1.145.0. Veja "Como ficou" no fim.

## O que aconteceu

No Ferret, o Claude desenhou o logo do projeto no Weasel (`Ferret/docs/logo.weasel`, irmão do `docs/logo.weasel` daqui). O logo vai virar o ícone da aba (16 e 32 px) e a imagem do README (140 px). Por isso, ele precisava ser conferido pequeno, em fundo claro e em fundo escuro.

O Weasel não faz essa folha. O Claude fez assim:
- renderizou duas vezes (`-t -s 0.125` e `-t -s 0.0625`);
- escreveu um script à parte, com o `@napi-rs/canvas` do Weasel, para juntar as imagens num fundo claro e num escuro, e mais a de 32 px ampliada sem suavizar, para ver os pixels.

Isso é uma conferência improvisada por fora. A skill já pede "olhe a peça no tamanho do jogo e ampliada", mas não há um comando que faça isso de uma vez.

De passagem, apareceu mais uma coisa: **o logo do próprio Weasel dá aviso no `--check`.**

```text
docs/logo.weasel:12:… aviso: cap= não vale junto com taper=: o traço afinado sai sempre com as pontas redondas
```

## O que muda no Weasel

1. **Uma folha de tamanhos:** `node cli/weasel.js logo.weasel --sizes 512,64,32,16 -o tamanhos.png`.
   - Cada tamanho aparece no fundo claro e no escuro (`--bg` escolhe outros).
   - Os menores aparecem também ampliados sem suavizar, para ver os pixels.
   - O nome do tamanho vai embaixo, como no `--vary`.
   - Ou, se combinar melhor com o que existe: `--vary s=…` para a escala, com os fundos como segunda dimensão (`--vary bg=claro,escuro`).
2. **O aviso do logo:** tirar o `cap=round` da linha 12 do `docs/logo.weasel`. A imagem não muda, porque o `taper=` já arredonda as pontas. Vale conferir com `--diff`.

## O que muda no jogo

Nada. É só uma conferência.

## Recomendações

- A folha de tamanhos, com os dois fundos por padrão. É o que se faz com todo ícone, logo e item de inventário; hoje, ou se renderiza várias vezes e se abre imagem por imagem, ou não se confere.
- Mencionar a folha na skill, no item "olhe a peça no tamanho do jogo".
- O aviso do logo: tirar o `cap=round` (uma linha).

## O que falta decidir

- Uma opção nova (`--sizes`) ou um jeito de `--vary` (a escala e o fundo como dimensões).
- Os fundos padrão: o claro e o escuro do editor, ou um cinza médio também.

## Como ficou (09/12/2026)

Você escolheu uma opção nova, `--sizes`, com os dois fundos do editor.

- **`--sizes 140,64,32,16`:** cada número é o lado maior do `canvas`, em pixels. Uma linha no fundo claro e outra no escuro (os mesmos do `--vary`); com `--bg`, uma linha só, nessa cor. O tamanho vai embaixo de cada desenho.
- **Os de 64 px ou menos aparecem também ampliados**, sem suavizar, o mais perto de 128 px (no mínimo 2 vezes): `32 px ×4`, `16 px ×8`.
- **O fundo do `canvas` não aparece:** cada tamanho fica sobre o fundo da linha, como um ícone na aba. Isso não estava no plano; sem isso, um ícone com fundo esconderia os fundos da folha.
- **Com `-a` e `--frame`**, mostra um quadro de uma animação. O `-s` não muda nada (aviso). Junto com `--vary`, `--contact`, `--frames`, `--grid` ou `--diff`, erro.
- **O logo:** o `cap=round` saiu da linha 12 do `docs/logo.weasel`, e o `--check` não avisa mais. O `--diff` confirmou que a imagem é a mesma, e o SVG saiu igual, byte a byte.
- **Guia:** capítulo 22, "Um ícone em vários tamanhos", com o ícone de uma poção (img/22_tamanhos.png). O exemplo não usa o logo porque os exemplos do guia só incluem arquivos de `exemplos/`. Também a ajuda da linha de comando, o README e as duas skills.
- **Teste:** o `_opcoes` ganhou a folha de tamanhos e as duas mensagens de erro.
