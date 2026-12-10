// 팀·점수판 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./load.js')('js/random.js', 'games/teams/teams-core.js');

test('팀 나누기: 모두 한 번씩, 인원은 많아야 1명 차이', () => {
  const names = P.parseNames('가, 나\n다\n\n라,마 ,바,사');
  assert.equal(names.length, 7);
  for (const n of [2, 3, 4]) {
    const teams = P.splitTeams(names, n);
    assert.equal(teams.length, n);
    assert.deepEqual(teams.flat().sort(), [...names].sort());
    const sizes = teams.map(t => t.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${n}팀 ${sizes}`);
  }
});

test('점수: 게임마다 팀 점수를 더하고, 0 아래로는 안 내려가고, 원래 것은 그대로', () => {
  const a = {}, b = P.addScore(a, 'chosung', 1, 1), c = P.addScore(b, 'chosung', 1, 2), d = P.addScore(c, 'charades', 0, 5);
  assert.deepEqual(a, {});
  assert.deepEqual(b, { chosung: [0, 1] });
  assert.deepEqual(d, { chosung: [0, 3], charades: [5] });
  assert.deepEqual(P.addScore(d, 'chosung', 0, -1).chosung, [0, 3]);
  assert.equal(P.scoreOf(d, 'charades', 1), 0);
});

test('합계: 팀마다 모든 게임 점수의 합 (팀 수가 늘어도 빈 칸은 0)', () => {
  const s = { chosung: [2, 3], charades: [5, 1, 4], bonus: [0, 1] };
  assert.deepEqual(P.teamTotals(s, 2), [7, 5]);
  assert.deepEqual(P.teamTotals(s, 4), [7, 5, 4, 0]);
  assert.deepEqual(P.teamTotals({}, 3), [0, 0, 0]);
});
