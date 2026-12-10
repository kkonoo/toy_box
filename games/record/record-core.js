'use strict';
// 기록 재기 계산 (화면 없음): record.js 가 쓰고 tests/record.test.js 가 Node에서 확인
// 팀마다 기록(시간은 ms, 숫자는 그대로. 아직 없으면 null)을 재고, 순위대로 점수를 줌

// 순위 점수: n팀이면 1등 n점, 2등 n-1점… 같은 기록은 같은 순위. 기록이 없는 팀은 0점. low = 작은 기록이 이김(시간)
function recordPoints(recs, low) {
  const better = (a, b) => (low ? a < b : a > b);
  return recs.map(v => (v == null ? 0 : recs.length - recs.filter(x => x != null && better(x, v)).length));
}
// 12.34초 · 1분 05.20초
function formatTime(ms) {
  const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), s = ((cs % 6000) / 100).toFixed(2);
  return m ? `${m}분 ${s.padStart(5, '0')}초` : `${s}초`;
}
// 팀 수가 바뀌어도 기록 칸 수를 맞춤
const fitRecs = (recs, n) => Array.from({ length: n }, (_, i) => (recs[i] == null ? null : recs[i]));
