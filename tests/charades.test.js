// 몸으로 말해요 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./load.js')('js/random.js', 'games/charades/charades-core.js');

test('낱말: 갈래마다 20개 넘게, 겹치는 낱말 없음', () => {
  for (const [key, label, words] of P.CATS) {
    assert.ok(words.length >= 20, `${label} ${words.length}개`);
    assert.equal(new Set(words).size, words.length, `${key} 안에서 겹침`);
  }
  for (const m of Object.values(P.MODES)) { // 한 놀이 방식에서 같이 고를 수 있는 갈래끼리
    const all = P.wordsOf(m.cats);
    assert.equal(new Set(all).size, all.length, `${m.name} 갈래끼리 겹침`);
  }
});

test('섞기: 고른 갈래에서만, 나온 낱말은 빼고, 다 나오면 다시 처음부터', () => {
  const xmas = new Set(P.wordsOf(['xmas']));
  const d = P.charadesDeck(['xmas'], new Set());
  assert.equal(d.length, xmas.size);
  assert.ok(d.every(w => xmas.has(w)));
  const used = new Set(d.slice(0, 10));
  const d2 = P.charadesDeck(['xmas'], used);
  assert.equal(d2.length, xmas.size - 10);
  assert.ok(d2.every(w => !used.has(w)));
  assert.equal(P.charadesDeck(['xmas'], new Set(xmas)).length, xmas.size);
  assert.equal(P.charadesDeck(['xmas', 'lab'], new Set()).length, xmas.size + P.wordsOf(['lab']).length);
});

test('놀이 방식: 갈래가 실제로 있고, 처음 켜 둘 갈래는 고를 수 있는 것 중에서', () => {
  for (const m of Object.values(P.MODES)) {
    assert.ok(m.cats.every(k => P.CAT_KEYS.includes(k)), m.name);
    assert.ok(m.on.length && m.on.every(k => m.cats.includes(k)), m.name);
  }
  assert.equal(new Set(Object.values(P.MODES).map(m => m.score)).size, 4);
});

test('이구동성: 세 글자·네 글자 낱말은 글자 수가 맞음', () => {
  for (const w of P.wordsOf(['say3'])) assert.equal(w.length, 3, w);
  for (const w of P.wordsOf(['say4'])) assert.equal(w.length, 4, w);
});
