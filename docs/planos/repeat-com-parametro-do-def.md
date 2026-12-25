# Parâmetro do `def` nos limites e no `if=` do `repeat`

**Situação:** ✅ feito, na versão 1.179.0 (veja [Como ficou](#como-ficou)). Proposta de 23/12/2026, vinda do projeto LegendOfSakura (a cerejeira em pixel art, `teste_cerejeira/cerejeira.weasel`, Weasel 1.178.1).

## O que aconteceu

A copa da árvore é feita de nuvens de flores. As nuvens são iguais, só muda quantas flores cada uma tem (40, 24 ou 12). O natural seria um componente só, com a quantidade como parâmetro:

```
def nuvem n=24 rx=100 ry=60
  repeat i 0..n-1
    use flor …
  end
end
use nuvem 640,85 n=40
```

Hoje isso dá erro, nos limites e também no `if=`:

```
t.weasel:3:12: erro: variável desconhecida "n": dentro de def, os limites do repeat usam números ou variáveis do let
t2.weasel:3:17: erro: if=: variável desconhecida "n" (dentro de def, o if= usa a variável do repeat e as do let…)
```

O erro é claro, e o guia já documenta o limite. O contorno foi escrever três componentes quase iguais (`nuvemG`, `nuvemM`, `nuvemP`), com os números trocados. O texto dos três saiu de um script em Python: mudar o jeito da nuvem à mão pede a mesma mudança três vezes.

## O que mudaria no Weasel

1. Os limites do `repeat` dentro de um `def` aceitam os parâmetros do `def`, com o valor de cada `use`.
2. O `if=` do `repeat` também.

**No jogo (Godot):** nada muda.

## Recomendações

- Fazer os dois juntos: quem precisa de um costuma precisar do outro.
- Manter os limites de hoje (1000 voltas, 20000 linhas), contados com o valor de cada `use`.
- Se expandir o `repeat` a cada `use` for caro, um meio-termo resolve quase tudo: só o `if=` aceitar o parâmetro (`repeat i 0..39 if={i<n}`).

## O que falta decidir

1. Um parâmetro animado ou trocado por `variant` pode mudar a quantidade de cópias, ou vale só o valor escrito no `use`?
2. Um valor quebrado (`n=4.5`) é arredondado, como nos limites de hoje?

## Como ficou

O "pode fazer" veio em 25/12/2026. Saiu na 1.179.0, com os limites e o `if=` juntos.

- **Como funciona:** só o `repeat` que cita um parâmetro do `def` é montado de novo a cada `use`. Os outros continuam como eram, e o tempo de leitura não mudou (a cerejeira, com 33 mil formas, lê em 0,5 s, antes e depois).
- **O que faltava decidir:**
  1. Vale o valor escrito no `use`. Ele não muda com a `key`.
  2. O valor quebrado é arredondado, como nos limites de sempre.
- **Um `repeat` dentro do outro** também funciona, com o de dentro contando pelo de fora.
- **O limite** de 1000 voltas continua. O de 20000 linhas vale para cada `use`.
- **O que muda no que já existe:** só um caso raro. Se um parâmetro e um `let` têm o mesmo nome, o limite usava o `let`, e agora usa o parâmetro, como nas contas das outras linhas.
