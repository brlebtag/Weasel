#!/usr/bin/env bash
# exportar.sh: exporta o pacote (o laço da skill, mais a pasta pixel/ e as folhas)
# rode da raiz do repositório: bash docs/planos/pacote-de-assets/vitoriano/exportar.sh
P=docs/planos/pacote-de-assets/vitoriano

# as peças em vetor: src/<grupo>/<peca>.weasel -> assets/<grupo>/<peca>.png (o laço da skill)
find "$P/src" -name '*.weasel' ! -name 'tema.weasel' | while read -r f; do
  out="$P/assets/${f#"$P"/src/}"; out="${out%.weasel}.png"; mkdir -p "$(dirname "$out")"
  v=; grep -q '^variant ' "$f" && v="--variant all"
  node cli/weasel.js "$f" -t $v -o "$out" --quiet || echo "FALHOU: $f"
done

# a pixel art: pixel/<grupo>/<peca>.weasel -> assets/pixel/<grupo>/<peca>.png
# o variant está na peça incluída, não no arquivo da pasta pixel/: o grep olha a peça
find "$P/pixel" -name '*.weasel' 2>/dev/null | while read -r f; do
  rel="${f#"$P"/pixel/}"; out="$P/assets/pixel/${rel%.weasel}.png"; mkdir -p "$(dirname "$out")"
  v=; grep -q '^variant ' "$P/src/$rel" && v="--variant all"
  node cli/weasel.js "$f" -t $v -o "$out" --quiet || echo "FALHOU: $f"
done

# as folhas de conferir
for folha in "$P"/assets/folha*.weasel; do
  [ -f "$folha" ] && { node cli/weasel.js "$folha" --refs -o "${folha%.weasel}.png" --quiet || echo "FALHOU: $folha"; }
done
