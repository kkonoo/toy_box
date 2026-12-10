// 초성 퀴즈 확인: node --test (저장소 맨 위에서)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./load.js')('js/random.js', 'games/chosung/chosung-core.js');

test('초성: 한글만 첫소리로, 띄어쓰기·숫자는 그대로', () => {
  assert.equal(P.chosung('루돌프 사슴코'), 'ㄹㄷㅍ ㅅㅅㅋ');
  assert.equal(P.chosung('34번가의 기적'), '34ㅂㄱㅇ ㄱㅈ');
  assert.equal(P.chosung('까치 빵 쌀 짜장 떡'), 'ㄲㅊ ㅃ ㅆ ㅉㅈ ㄸ');
  assert.equal(P.chosung('가힣'), 'ㄱㅎ');
});

test('힌트: 앞에서부터 한글 k글자만 풀기', () => {
  assert.equal(P.hintText('루돌프 사슴코', 0), 'ㄹㄷㅍ ㅅㅅㅋ');
  assert.equal(P.hintText('루돌프 사슴코', 2), '루돌ㅍ ㅅㅅㅋ');
  assert.equal(P.hintText('루돌프 사슴코', 4), '루돌프 사ㅅㅋ');
  assert.equal(P.hintText('루돌프 사슴코', 9), '루돌프 사슴코');
  assert.equal(P.hintText('34번가의 기적', 1), '34번ㄱㅇ ㄱㅈ');
  assert.equal(P.syllables('34번가의 기적'), 5);
});

test('문제: 갈래마다 15개 넘게, 겹치지 않고, 한글 2글자 이상', () => {
  const all = [];
  for (const [key, label, list] of P.QUIZ) {
    assert.ok(list.length >= 15, `${label} ${list.length}개`);
    for (const a of list) { assert.ok(P.syllables(a) >= 2, a); all.push(a); }
  }
  assert.equal(new Set(all).size, all.length, all.filter((a, i) => all.indexOf(a) !== i).join(','));
});

test('문제 고르기: 고른 갈래만, 낸 건 빼고, 다 내면 다시', () => {
  const food = P.quizOf(['food']);
  assert.ok(food.every(q => q.key === 'food'));
  const d = P.quizDeck(['food'], []);
  assert.equal(d.length, food.length);
  const used = d.slice(0, 5).map(q => q.answer);
  assert.ok(P.quizDeck(['food'], used).every(q => !used.includes(q.answer)));
  assert.equal(P.quizDeck(['food'], food.map(q => q.answer)).length, food.length);
});

test('다른 퀴즈: OX는 O·X만, 넌센스는 정답이 있고, 텔레파시는 둘 중 하나 꼴, 문제는 겹치지 않음', () => {
  const ox = P.quizOf(['ox']), non = P.quizOf(['nonsense']), tele = P.quizOf(['tele']);
  assert.ok(ox.length >= 20 && ox.every(q => q.q && ['O', 'X'].includes(q.answer)));
  assert.ok(non.length >= 20 && non.every(q => q.q.endsWith('?') && q.answer));
  assert.ok(tele.length >= 20 && tele.every(q => q.q.split(' vs ').length === 2 && !q.answer));
  const ids = [...ox, ...non, ...tele].map(P.quizId);
  assert.equal(new Set(ids).size, ids.length, ids.filter((a, i) => ids.indexOf(a) !== i).join(','));
  const used = non.slice(0, 5).map(P.quizId);
  assert.ok(P.quizDeck(['nonsense'], used).every(q => !used.includes(q.q)));
});

test('퀴즈 종류: 갈래가 실제로 있음', () => {
  const keys = P.ALL_CATS.map(c => c[0]);
  for (const m of Object.values(P.QMODES)) assert.ok(m.cats.every(k => keys.includes(k)), m.name);
});

test('직접 적은 문제: 한 줄에 문제 | 정답, 빈 줄은 빼고 정답은 없어도 됨', () => {
  assert.deepEqual(P.parseQuiz('가장 늦게 퇴근하는 사람은? | 김박사\n\n  올해의 한마디는?  \n | 답만'), [
    { key: 'lab', q: '가장 늦게 퇴근하는 사람은?', answer: '김박사', note: '' },
    { key: 'lab', q: '올해의 한마디는?', answer: '', note: '' },
  ]);
});
