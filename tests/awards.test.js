// 시상 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./load.js')('js/random.js', 'games/teams/teams-core.js', 'games/awards/awards-core.js');

test('1등 팀: 팀 이름과 팀원, 같은 점수면 모두, 점수가 없으면 빈 글', () => {
  const o = { count: 3, rank: false, games: ['chosung'], members: [['가', '나'], ['다'], ['라']], scores: { chosung: [2, 5, 1] } };
  assert.equal(P.topTeamText(o), '🟢 초록팀 (다)');
  assert.equal(P.topTeamText({ ...o, scores: { chosung: [5, 5, 1] } }), '🔴 빨강팀 (가 · 나), 🟢 초록팀 (다)');
  assert.equal(P.topTeamText({ ...o, members: [] }), '🟢 초록팀');
  assert.equal(P.topTeamText({ ...o, scores: {} }), '');
});

test('뽑기: 아직 상을 안 받은 사람 중에서, 모두 받았으면 전체에서', () => {
  const names = ['가영', '나리', '다온'], awards = [{ winner: '🔴 빨강팀 (가영 · 나리)' }, { winner: '' }];
  for (let k = 0; k < 50; k++) assert.equal(P.luckyPick(names, awards), '다온');
  assert.ok(names.includes(P.luckyPick(names, [{ winner: '가영, 나리, 다온' }])));
  assert.equal(P.luckyPick([], awards), '');
});

test('처음 상: 이름이 겹치지 않고 받는 사람은 비어 있음', () => {
  assert.equal(new Set(P.DEFAULT_AWARDS.map(a => a.name)).size, P.DEFAULT_AWARDS.length);
  assert.ok(P.DEFAULT_AWARDS.every(a => a.name && a.prize && a.hint && !a.winner));
});
