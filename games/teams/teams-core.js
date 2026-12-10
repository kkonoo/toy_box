'use strict';
// 팀·점수판 계산 (화면 없음): teams.js 와 팀 게임들(초성 퀴즈·몸으로 말해요 쪽 페이지)이 같이 쓰고 tests/teams.test.js 가 Node에서 확인
// 이 기기의 'toybox:teams' 하나를 모두 같이 봄:
// { names: 적은 이름 글, count: 팀 수, members: [[이름]] (안 나눴으면 []), games: [오늘 할 게임 id, 하는 순서대로], scores: { 게임 id: [팀마다 점수] }, rank: 순위 점수로 더할지 }
const TEAMS = [['🔴', '빨강팀'], ['🟢', '초록팀'], ['🔵', '파랑팀'], ['🟡', '노랑팀'], ['🟣', '보라팀'], ['🟠', '주황팀'], ['🟤', '갈색팀'], ['⚫', '검정팀']];
const MIN_TEAMS = 2, MAX_TEAMS = TEAMS.length; // 30명쯤 모여도 한 팀이 4~8명이 되게 8팀까지
// 앱에 있는 팀 게임, 하기 좋은 순서대로(몸 풀기 → 앉아서 퀴즈 → 몸 쓰기 → 시끄러운 것 → 우리 이야기 퀴즈, 마지막은 예비): [id, 이름, 주소(games/teams/ 기준)]. 직접 추가한 놀이는 id가 'x:이름' (점수는 손으로)
const TEAM_GAMES = [
  ['telepathy', '💞 텔레파시', '../chosung/?mode=telepathy'],
  ['chosung', '🎵 초성 퀴즈', '../chosung/'],
  ['charades', '🙆 몸으로 말해요', '../charades/'],
  ['draw', '🎨 그림 퀴즈', '../charades/?mode=draw'],
  ['chorus', '📣 이구동성', '../charades/?mode=chorus'],
  ['shout', '🎧 고요 속의 외침', '../charades/?mode=shout'],
  ['lab', '🔬 연구실 퀴즈', '../chosung/?mode=lab'],
  ['quiz', '⭕ OX·넌센스 퀴즈', '../chosung/?mode=quiz'],
];
const TEAM_DEFAULTS = { names: '', count: 2, members: [], games: ['chosung', 'charades'], scores: {}, rank: true };
const isCustom = id => id.startsWith('x:');
const gameLabel = id => (isCustom(id) ? id.slice(2) : (TEAM_GAMES.find(g => g[0] === id) || [])[1] || id);
const gameHref = id => (TEAM_GAMES.find(g => g[0] === id) || [])[2] || '';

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
// 게임 페이지가 점수를 낼 때: 점수를 더하고, 오늘 할 게임에 없던 게임이면 끝에 넣음 → prefs.set()에 그대로 넘길 조각
const recordScore = (o, game, i, d) => ({ scores: addScore(o.scores, game, i, d), games: o.games.includes(game) ? o.games : [...o.games, game] });
const scoreOf = (scores, game, i) => (scores[game] || [])[i] || 0;
// 한 게임의 순위 점수: n팀이면 1등 n점, 2등 n-1점… 같은 점수는 같은 순위. 0점인 팀은 순위 점수도 0점 (팀이 많을 때 하나도 못 맞힌 팀들이 공동 순위로 점수를 받지 않게)
function rankPoints(row, n) {
  const raw = Array.from({ length: n }, (_, i) => (row || [])[i] || 0);
  return raw.map(v => (v ? n - raw.filter(x => x > v).length : 0));
}
// 점수판에 보일 한 게임의 팀마다 점수 (rank면 순위 점수)
const gamePoints = (o, game) => (o.rank ? rankPoints(o.scores[game], o.count) : Array.from({ length: o.count }, (_, i) => scoreOf(o.scores, game, i)));
// 팀마다 오늘 할 게임 점수의 합
const teamTotals = o => o.games.reduce((sum, g) => gamePoints(o, g).map((p, i) => sum[i] + p), Array(o.count).fill(0));
