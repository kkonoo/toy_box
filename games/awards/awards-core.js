'use strict';
// 시상 계산 (화면 없음): awards.js 가 쓰고 tests/awards.test.js 가 Node에서 확인. 팀·점수는 teams-core.js 의 것을 그대로 읽음
// 상 = { name: 상 이름, prize: 상품, winner: 받은 사람(비어 있으면 아직) }

// 처음에 넣어 두는 상 (파티 흐름 순서). 고치고 지우고 더할 수 있음
const DEFAULT_AWARDS = [
  ['🕵️ 명탐정상', '커피 기프티콘', '선물 주인 맞히기에서 내 산타를 맞힌 사람'],
  ['🏆 우승 팀상', '팀원 모두 수면양말·핸드크림', '팀 게임 점수판 1등 팀'],
  ['🤥 라이어상', '즉석복권', '끝까지 안 들킨 라이어'],
  ['👀 눈치왕상', '커피 기프티콘', '누가 썼을까에서 가장 많이 맞힌 사람'],
  ['😂 인기상', '과자 큰 상자', '누가 썼을까에서 가장 웃긴 답을 쓴 사람'],
  ['🍀 행운상', '치킨 기프티콘', '마지막에 뽑기로 한 명'],
].map(([name, prize, hint]) => ({ name, prize, hint, winner: '' })); // hint = 누가 받는 상인지 (상품 칸이 비었을 때 보임)

// 점수판 1등 팀을 받는 사람 칸에 적을 글: '🔴 빨강팀 (가영 · 마루)'. 같은 점수면 모두, 아직 점수가 없으면 ''
function topTeamText(o) {
  const totals = teamTotals(o), top = Math.max(...totals);
  if (!top) return '';
  return totals.map((t, i) => (t === top ? `${TEAMS[i].join(' ')}${(o.members[i] || []).length ? ` (${o.members[i].join(' · ')})` : ''}` : '')).filter(Boolean).join(', ');
}
// 뽑기: 이름들 중에서 아직 어떤 상에도 안 적힌 사람을 먼저. 모두 받았으면 전체에서. 이름이 없으면 ''
function luckyPick(names, awards) {
  const taken = awards.map(a => a.winner).join('\n'), fresh = names.filter(n => !taken.includes(n)), from = fresh.length ? fresh : names;
  return from.length ? from[randInt(from.length)] : '';
}
