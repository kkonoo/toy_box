// 기록 재기 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./load.js')('games/record/record-core.js');

test('순위 점수: 시간은 작은 쪽이 1등, 개수는 큰 쪽이 1등, 같은 기록은 같은 순위, 기록 없으면 0점', () => {
  assert.deepEqual(P.recordPoints([12300, 9800, 15000], true), [2, 3, 1]);
  assert.deepEqual(P.recordPoints([7, 12, 9], false), [1, 3, 2]);
  assert.deepEqual(P.recordPoints([9800, 9800, 15000], true), [3, 3, 1]);
  assert.deepEqual(P.recordPoints([null, 9800, null, 12000], true), [0, 4, 0, 3]);
  assert.deepEqual(P.recordPoints([0, 5], false), [1, 2]); // 0개도 기록
  assert.deepEqual(P.recordPoints([null, null], true), [0, 0]);
});

test('시간 적기: 소수 둘째 자리까지(버림), 1분이 넘으면 분도', () => {
  assert.equal(P.formatTime(0), '0.00초');
  assert.equal(P.formatTime(12349), '12.34초');
  assert.equal(P.formatTime(59999), '59.99초');
  assert.equal(P.formatTime(65200), '1분 05.20초');
});

test('팀 수 맞추기: 늘면 빈 칸, 줄면 잘라 냄', () => {
  assert.deepEqual(P.fitRecs([5, null], 3), [5, null, null]);
  assert.deepEqual(P.fitRecs([5, 0, 7], 2), [5, 0]);
  assert.deepEqual(P.fitRecs([], 2), [null, null]);
});
