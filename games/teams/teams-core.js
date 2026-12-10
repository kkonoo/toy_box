'use strict';
// 팀·점수판 계산 (화면 없음): teams.js · 초성 퀴즈 · 몸으로 말해요가 같이 쓰고 tests/teams.test.js 가 Node에서 확인
// 이 기기의 'toybox:teams' 하나를 세 페이지가 같이 봄: { names: 적은 이름 글, count: 팀 수, members: [[이름]] (안 나눴으면 []), scores: { 게임: [팀마다 점수] } }
const TEAMS = [['🔴', '빨강팀'], ['🟢', '초록팀'], ['🔵', '파랑팀'], ['🟡', '노랑팀']];
const TEAM_GAMES = [['chosung', '🎵 초성 퀴즈'], ['charades', '🙆 몸으로 말해요'], ['bonus', '➕ 보너스']];
const TEAM_DEFAULTS = { names: '', count: 2, members: [], scores: {} };

const parseNames = v => v.split(/[\n,]/).map(s => s.trim()).filter(Boolean);
// 섞어서 한 명씩 돌아가며 나눔 → 팀 인원은 많아야 1명 차이
function splitTeams(names, n) {
  const teams = Array.from({ length: n }, () => []);
  cryptoShuffle(names).forEach((name, i) => teams[i % n].push(name));
  return teams;
}
// i번 팀의 게임 점수에 d를 더한 새 scores (0 아래로는 안 내려감)
function addScore(scores, game, i, d) {
  const row = [...(scores[game] || [])];
  while (row.length <= i) row.push(0);
  row[i] = Math.max(0, row[i] + d);
  return { ...scores, [game]: row };
}
const scoreOf = (scores, game, i) => (scores[game] || [])[i] || 0;
// 팀마다 모든 게임 점수의 합
const teamTotals = (scores, n) => Array.from({ length: n }, (_, i) => TEAM_GAMES.reduce((sum, [g]) => sum + scoreOf(scores, g, i), 0));
