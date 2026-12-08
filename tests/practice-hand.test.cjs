const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(path, imports = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(readFileSync(`${__dirname}/../src/${path}`, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  });
  vm.runInNewContext(outputText, { exports, require: name => {
    if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected import: ${name}`);
    return imports[name];
  } });
  return exports;
}
const engine = load('utils/truco.ts');
const tip = load('utils/beginnerTip.ts', { './truco': engine });
const { startPractice, playPracticeCard } = load('components/PracticeHand.tsx', {
  react: {}, 'react/jsx-runtime': {}, 'lucide-react': {}, './Card/Card': {},
  '../utils/beginnerTip': tip, '../utils/truco': engine,
});

test('Practice starts with three unique Spanish cards on either side and a playable hint', () => {
  const state = startPractice();
  assert.equal(state.play.turn, 1);
  assert.equal(state.play.cards.length, 0);
  assert.equal(state.hand.length, 3);
  assert.equal(state.opponent.length, 3);
  assert.equal(new Set([...state.hand, ...state.opponent].map(card => card.id)).size, 6);
  assert.equal(playPracticeCard(state, state.opponent[0].id), state);
  const help = tip.getBeginnerTip(state.hand, { maxPlayers: 2, dealerPosition: 0, play: state.play }, 1);
  assert.ok(state.hand.some(card => card.id === help.cardId));
  assert.match(help.message, /intermedia/);
});

test('Practice applies real trick outcomes, rewards choices and cannot replay a card', () => {
  const won = ['5-copa','3-oro','1-espada'].reduce(playPracticeCard, startPractice());
  const lost = ['1-espada','5-copa','3-oro'].reduce(playPracticeCard, startPractice());
  assert.equal(won.play.winner, 1);
  assert.equal(lost.play.winner, 0);
  assert.equal(won.play.turn, null);
  assert.equal(lost.play.turn, null);
  const initial = startPractice();
  const first = playPracticeCard(initial, initial.hand[0].id);
  assert.equal(playPracticeCard(first, initial.hand[0].id), first);
  assert.equal(initial.hand.length, 3);
  assert.equal(initial.play.cards.length, 0);
});

test('Each replay deal ends legally for every order of the player cards', () => {
  const next = startPractice(1);
  assert.notEqual(next.hand[0].id, startPractice().hand[0].id);
  let foundParda = false;
  for (let deal = 0; deal < 3; deal++) {
    const start = startPractice(deal);
    for (const a of start.hand) for (const b of start.hand) for (const c of start.hand) {
      if (new Set([a.id,b.id,c.id]).size !== 3) continue;
      const completed = [a,b,c].reduce((s, card) => playPracticeCard(s, card.id), start);
      foundParda ||= completed.play.results.some(result => result.winner === null);
      assert.ok([0,1].includes(completed.play.winner));
      assert.equal(completed.play.turn, null);
      assert.equal(new Set(completed.play.cards.map(card => card.card.id)).size, completed.play.cards.length);
      assert.ok([4,6].includes(completed.play.cards.length));
      assert.equal(playPracticeCard(completed, completed.hand[0]?.id ?? a.id), completed);
    }
  }
  assert.ok(foundParda);
});

test('Following the first practice deal’s suggestions demonstrates a win', () => {
  let state = startPractice();
  for (let turn = 0; turn < 3 && state.play.winner === null; turn++) {
    const help = tip.getBeginnerTip(state.hand, { maxPlayers: 2, dealerPosition: 0, play: state.play }, 1);
    assert.ok(help);
    state = playPracticeCard(state, help.cardId);
  }
  assert.equal(state.play.winner, 1);
});
