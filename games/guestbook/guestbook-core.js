'use strict';
// 방명록 계산 (화면 없음): guestbook.js 가 쓰고 tests/guestbook.test.js 가 Node에서 확인

const ATTEND = [[true, '✅', '왔어요'], [false, '🙅', '못 왔어요']]; // [came, 아이콘, 글]
const MAX_TITLE = 60, MAX_PLACE = 80, MAX_NAME = 20, MAX_MSG = 200, MAX_WISH = 200; // firestore.rules와 같은 수

// 'YYYY-MM-DD' → '토', '12월 20일 (토)'
const WEEKDAYS = '일월화수목금토';
const weekday = date => { const [y, m, d] = date.split('-').map(Number); return WEEKDAYS[new Date(y, m - 1, d).getDay()]; };
function dateLabel(date) {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일 (${weekday(date)})`;
}
const attendCount = list => ({ came: list.filter(e => e.came).length, missed: list.filter(e => !e.came).length });
// 단톡방에 같이 붙일 글 (링크는 따로)
const shareText = g => `${g.title}\n📅 ${dateLabel(g.date)}${g.place ? `\n📍 ${g.place}` : ''}\n방명록을 남겨 주세요. 못 오신 분도 남길 수 있어요.`;

// ---------- 엑셀로 받기 ----------
// 줄 = { s: 모양, cells: [글…] }. 모양 0 보통 · 1 굵게 · 2 줄바꿈(위 맞춤)
// 위에 행사 정보, 한 줄 띄고 표. 왔어요 먼저, 같은 쪽은 남긴 순서 (화면과 같은 순서)
const pad2 = n => String(n).padStart(2, '0');
const stamp = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const EXPORT_WIDTHS = [14, 11, 42, 42, 17];
function exportRows(g, entries) {
  const n = attendCount(entries), list = [...entries].sort((a, b) => (b.came - a.came) || (a.at - b.at));
  return [
    { s: 1, cells: [g.title] },
    { s: 0, cells: ['날짜', `${g.date} (${weekday(g.date)})`] },
    ...(g.place ? [{ s: 0, cells: ['장소', g.place] }] : []),
    { s: 0, cells: ['참석', `왔어요 ${n.came}명 · 못 왔어요 ${n.missed}명`] },
    { s: 0, cells: [] },
    { s: 1, cells: ['이름', '참석', '남길 말', '다음에 바라는 점', '남긴 시각'] },
    ...list.map(e => ({ s: 2, cells: [e.name, e.came ? '왔어요' : '못 왔어요', e.msg, e.wish, e.at ? stamp(e.at) : ''] })),
  ];
}
// 파일 이름: 방명록_행사 이름_날짜.xlsx (파일 이름에 못 쓰는 글자는 _)
const exportName = g => `방명록_${g.title}_${g.date}.xlsx`.replace(/[\\/:*?"<>|\r\n]/g, '_');

