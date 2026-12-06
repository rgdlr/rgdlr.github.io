const assert = require('assert');
const Engine = require('./engine.js');

console.log('Verificando motor de 26 Cartas Ocultas...');
assert.strictEqual(Engine.TOTAL_CARDS, 26);
assert.strictEqual(Engine.ALL_COMBOS.length, 14950, 'Deben existir 14,950 combinaciones C(26,4)');

const difficulties = ['facil', 'normal', 'dificil'];
const suitSignatures = new Set();
const colorSignatures = new Set();

const start = Date.now();
let totalClues = 0;

for (const diff of difficulties) {
  for (let i = 0; i < 40; i++) {
    const game = Engine.createGame(diff);

    // Verificar 26 cartas numeradas 1..26 y todas las letras A..Z
    assert.strictEqual(game.deck.length, 26);
    const seenLetters = new Set();
    for (let k = 0; k < 26; k++) {
      assert.strictEqual(game.deck[k].num, k + 1);
      seenLetters.add(game.deck[k].letter);
    }
    assert.strictEqual(seenLetters.size, 26, 'Deben aparecer las 26 letras A..Z');

    // Verificar 4 figuras y 4 colores presentes (>= 2 cada uno)
    const sc = Object.values(game.boardStats.suitCounts);
    const cc = Object.values(game.boardStats.colorCounts);
    assert.strictEqual(sc.reduce((a, b) => a + b, 0), 26);
    assert.strictEqual(cc.reduce((a, b) => a + b, 0), 26);
    assert(sc.every((v) => v >= 2), 'Cada figura debe aparecer al menos 2 veces');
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
console.log(`Distribuciones distintas de figuras observadas: ${suitSignatures.size}`);
console.log(`Distribuciones distintas de colores observadas: ${colorSignatures.size}`);

// Verificar determinismo por semilla (partidas compartidas entre 2 personas)
const g1 = Engine.createGame('normal', 'DUELO1');
const g2 = Engine.createGame('normal', 'DUELO1');
assert.deepStrictEqual(g1.deck, g2.deck, 'Misma semilla debe generar el mismo mazo');
assert.deepStrictEqual(g1.secretIndices, g2.secretIndices, 'Misma semilla debe generar las mismas 4 cartas secretas');
assert.deepStrictEqual(
  g1.clues.map((c) => c.text),
  g2.clues.map((c) => c.text),
  'Misma semilla debe generar exactamente las mismas pistas'
);
console.log('OK: Determinismo por semilla verificado.');
