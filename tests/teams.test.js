// 팀·점수판 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('./load.js')('js/random.js', 'games/teams/teams-core.js');

test('팀 나누기: 모두 한 번씩, 인원은 많아야 1명 차이', () => {
  const names = P.parseNames('가, 나\n다\n\n라,마 ,바,사');
  assert.equal(names.length, 7);
  assert.equal(P.MAX_TEAMS, 8);
  assert.equal(new Set(P.TEAMS.flat()).size, 16); // 팀 색·이름이 겹치지 않음
  const many = Array.from({ length: 31 }, (_, i) => `사람${i}`);
  assert.deepEqual(P.splitTeams(many, 8).map(t => t.length).sort(), [3, 4, 4, 4, 4, 4, 4, 4]);
  for (const n of [2, 3, 4, 7]) {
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

test('게임에서 점수 내기: 오늘 할 게임에 없으면 끝에 넣음', () => {
  const o = { ...P.TEAM_DEFAULTS, games: ['chosung'] };
  assert.deepEqual(P.recordScore(o, 'draw', 1, 3), { scores: { draw: [0, 3] }, games: ['chosung', 'draw'] });
  assert.deepEqual(P.recordScore(o, 'chosung', 0, 1).games, ['chosung']);
});

test('합계: 고른 게임만, 그대로 더하기', () => {
  const o = { count: 2, rank: false, games: ['chosung', 'charades', 'x:종이컵'], scores: { chosung: [2, 3], charades: [5, 1, 4], 'x:종이컵': [0, 1], draw: [9, 9] } };
  assert.deepEqual(P.teamTotals(o), [7, 5]);
  assert.deepEqual(P.teamTotals({ ...o, count: 4 }), [7, 5, 4, 0]);
  assert.deepEqual(P.teamTotals({ ...o, games: [] }), [0, 0]);
});

test('순위 점수: 1등 n점부터, 같은 점수는 같은 순위, 0점인 팀과 안 한 게임은 0점', () => {
  assert.deepEqual(P.rankPoints([8, 2, 5], 3), [3, 1, 2]);
  assert.deepEqual(P.rankPoints([4, 4, 1], 3), [3, 3, 1]);
  assert.deepEqual(P.rankPoints([0, 3], 2), [0, 2]);
  assert.deepEqual(P.rankPoints([1, 0, 0, 0, 2, 1], 6), [5, 0, 0, 0, 6, 5]);
  assert.deepEqual(P.rankPoints(undefined, 3), [0, 0, 0]);
  const o = { count: 2, rank: true, games: ['chosung', 'charades', 'lab'], scores: { chosung: [2, 3], charades: [9, 1] } };
  assert.deepEqual(P.gamePoints(o, 'charades'), [2, 1]);
  assert.deepEqual(P.teamTotals(o), [3, 3]); // 몸으로 말해요를 크게 이겨도 1승 1패
});

test('게임 목록: 이름·주소가 있고, 주소의 페이지가 실제로 있음. 직접 추가한 놀이는 이름 그대로', () => {
  for (const [id, label, href] of P.TEAM_GAMES) {
    assert.equal(P.gameLabel(id), label);
    assert.ok(fs.existsSync(path.join(__dirname, '../games/teams', href.split('?')[0], 'index.html')), href);
  }
  assert.equal(P.gameLabel('x:종이컵 쌓기'), '종이컵 쌓기');
  assert.equal(P.gameHref('x:종이컵 쌓기'), '');
});
