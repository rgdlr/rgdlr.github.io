const assert = require('assert');
const Engine = require('./engine.js');

console.log('Verificando motor de 24 Cartas Ocultas...');
assert.strictEqual(Engine.ALL_COMBOS.length, 10626, 'Deben existir 10,626 combinaciones C(24,4)');

const difficulties = ['facil', 'normal', 'dificil'];
const suitSignatures = new Set();
const colorSignatures = new Set();

const start = Date.now();
let totalClues = 0;

for (const diff of difficulties) {
  for (let i = 0; i < 40; i++) {
    const game = Engine.createGame(diff);

    // Verificar 24 cartas numeradas 1..24
    assert.strictEqual(game.deck.length, 24);
    for (let k = 0; k < 24; k++) {
      assert.strictEqual(game.deck[k].num, k + 1);
    }

    // Verificar 4 palos y 4 colores presentes (>= 2 cada uno)
    const sc = Object.values(game.boardStats.suitCounts);
    const cc = Object.values(game.boardStats.colorCounts);
    assert.strictEqual(sc.reduce((a, b) => a + b, 0), 24);
    assert.strictEqual(cc.reduce((a, b) => a + b, 0), 24);
    assert(sc.every((v) => v >= 2), 'Cada palo debe aparecer al menos 2 veces');
    assert(cc.every((v) => v >= 2), 'Cada color debe aparecer al menos 2 veces');

    suitSignatures.add(sc.join('-'));
    colorSignatures.add(cc.join('-'));

    // Verificar solución única igual a secretIndices
    const matching = Engine.getMatchingCombos(game.clues);
    assert.strictEqual(
      matching.length,
      1,
      `Se esperaba 1 solución única en ${diff}, se encontraron ${matching.length}`
    );
    assert.deepStrictEqual(
      matching[0],
      game.secretIndices,
      'La única solución debe coincidir con las 4 cartas secretas'
    );

    totalClues += game.clues.length;
  }
}

const elapsed = Date.now() - start;
console.log(`OK: 120 partidas verificadas en ${elapsed} ms (${(elapsed / 120).toFixed(1)} ms/partida).`);
console.log(`Promedio de pistas por partida: ${(totalClues / 120).toFixed(2)}`);
console.log(`Distribuciones distintas de palos observadas: ${suitSignatures.size}`);
console.log(`Distribuciones distintas de colores observadas: ${colorSignatures.size}`);
