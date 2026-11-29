// Uma medida de exemplo para o npm run corpus -- --each (o caso _corpus de test/regress.js): quantas formas e quantas
// camadas cada desenho tem, e a soma.
module.exports = (d) => ({ lines: [`${d.model.elements.length} formas, ${d.model.layers.length} camadas`], sum: { formas: d.model.elements.length, camadas: d.model.layers.length } });
