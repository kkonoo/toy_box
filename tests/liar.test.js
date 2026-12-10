// 라이어 게임 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./load.js')('js/random.js', 'games/liar/liar-core.js');

test('낱말: 주제마다 15개 넘게, 한 주제 안에서 겹치지 않음', () => {
  for (const [key, label, words] of P.TOPICS) {
    assert.ok(words.length >= 15, `${label} ${words.length}개`);
    assert.equal(new Set(words).size, words.length, key);
  }
});

test('새 판: 고른 주제의 낱말, 라이어는 한 명만 낱말을 못 봄', () => {
  for (let k = 0; k < 200; k++) {
    const g = P.newLiar(['food', 'lab'], 6, false), cards = Array.from({ length: 6 }, (_, i) => P.cardOf(g, i));
    assert.ok(['food', 'lab'].includes(g.key));
    assert.ok(P.TOPICS.find(t => t[0] === g.key)[2].includes(g.word));
    assert.ok(g.liar >= 0 && g.liar < 6 && g.first >= 0 && g.first < 6);
    assert.equal(cards.filter(c => c.liar).length, 1);
    assert.ok(cards[g.liar].liar && !cards[g.liar].word);
    assert.ok(cards.every((c, i) => i === g.liar || c.word === g.word));
  }
});

test('바보 방식: 라이어는 같은 주제의 다른 낱말을 받고, 라이어라고 나오지 않음', () => {
  for (let k = 0; k < 200; k++) {
    const g = P.newLiar(['animal'], 5, true), c = P.cardOf(g, g.liar);
    assert.equal(c.liar, false);
    assert.notEqual(c.word, g.word);
    assert.ok(P.TOPICS.find(t => t[0] === 'animal')[2].includes(c.word));
  }
});
