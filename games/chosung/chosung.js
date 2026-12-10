'use strict';
// 초성 퀴즈 (큰 화면): 캐럴·영화·겨울 간식·크리스마스 낱말의 초성을 띄우고, 먼저 외친 팀에 점수
// 주소 ?mode= 로 OX·넌센스 퀴즈 · 텔레파시 · 연구실 퀴즈(직접 적은 문제)도 같은 화면으로 함 (chosung-core.js QMODES)
// 💡 힌트는 앞 글자부터 하나씩 풀어 줌. 점수·지금 문제·낸 문제는 이 기기에 기억 (새로 고쳐도 이어짐)
// 팀은 팀 만들기(../teams/)와 같이 씀: 거기서 나눈 팀이 있으면 그 팀으로 하고, 점수는 점수판에도 더해짐 (teams-core.js)
const team = store('teams', TEAM_DEFAULTS);
const modeKey = new URLSearchParams(location.search).get('mode'), mode = QMODES[modeKey] || QMODES.chosung; // ?mode=quiz · telepathy · lab (없으면 초성 퀴즈)
const isCho = mode === QMODES.chosung;
const prefs = store(isCho ? 'chosung' : `quiz-${modeKey}`, { cats: mode.cats, text: '', scores: [], used: [], cur: null, hint: 0, shown: false, n: 0, phase: 'setup', sound: false });
const catLabel = key => (ALL_CATS.find(q => q[0] === key) || [, `${mode.emoji} ${mode.name}`])[1];
const pool = () => (mode.custom ? parseQuiz(prefs.get().text) : quizOf(prefs.get().cats)); // 낼 수 있는 문제 모두

function render() {
  const o = prefs.get();
  $('app').replaceChildren(o.phase === 'play' && o.cur ? playPanel(o) : o.phase === 'end' ? endPanel(o) : setupPanel(o));
}

// ---------- 준비 ----------
function setupPanel(o) {
  const panel = h('section', 'panel quiz-panel'), cats = h('div', 'pills quiz-cats'), t = team.get(), edit = h('a', 'btn small', t.members.length ? '팀 바꾸기' : '이름으로 팀 나누기');
  let teams = h('div', 'seg');
  edit.href = '../teams/';
  for (const [k, label, list] of ALL_CATS.filter(c => mode.cats.includes(c[0]))) {
    const on = o.cats.includes(k);
    cats.append(button(`${label} ${list.length}`, () => {
      const next = on ? o.cats.filter(x => x !== k) : [...o.cats, k];
      if (next.length) { prefs.set({ cats: next }); render(); }
    }, on ? 'on' : ''));
  }
  if (t.members.length) {
    teams = h('div', 'quiz-board');
    t.members.forEach((m, i) => {
      const box = h('div', 'quiz-team');
      box.append(h('span', 'quiz-team-name', TEAMS[i].join(' ')), h('small', 'quiz-team-members', m.join(' · ')));
      teams.append(box);
    });
  } else for (const n of [2, 3, 4]) teams.append(button(`${n}팀`, () => { team.set({ count: n }); render(); }, t.count === n ? 'on' : ''));
  const row = h('div', 'quiz-teams-row');
  row.append(teams, edit);
  if (mode.custom) {
    const ta = h('textarea'), count = h('p', 'hint');
    const paint = () => { count.textContent = `${pool().length}문제 · 한 줄에 하나씩 '문제 | 정답'으로 적어요. 이 기기에만 남아요.`; };
    ta.rows = 8;
    ta.placeholder = '올해 연구실에서 가장 많이 시켜 먹은 메뉴는? | 마라탕\n교수님이 회의 때 가장 자주 하는 말은? | 그래서 결론이 뭐야';
    ta.value = o.text;
    ta.addEventListener('input', () => { prefs.set({ text: ta.value, used: [] }); paint(); });
    paint();
    panel.append(h('h2', '', '문제 적기'), ta, count);
  } else if (mode.cats.length > 1) panel.append(h('h2', '', '문제 갈래'), cats);
  panel.append(h('h2', '', '팀'), row,
    button('시작', () => {
      if (!pool().length) return toast('문제를 먼저 적어 주세요');
      prefs.set({ phase: 'play', scores: Array(team.get().count).fill(0), n: 0 });
      next();
    }, 'btn primary big'),
    h('p', 'hint', mode.help));
  return panel;
}

// ---------- 하기 ----------
function playPanel(o) {
  const panel = h('section', 'panel quiz-panel'), { answer, key, note } = o.cur, max = syllables(answer) - 1;
  const top = h('div', 'quiz-top');
  top.append(h('span', '', `${o.n}번 문제 · ${catLabel(key)}`), h('span', '', isCho ? `${syllables(answer)}글자${o.hint ? ` · 힌트 ${o.hint}` : ''}` : ''));
  // 초성 퀴즈는 초성 자리에 정답이 나오고, 다른 퀴즈는 문제 아래에 정답이 나옴
  const q = isCho ? h('p', `quiz-q${o.shown ? ' shown' : ''}`, o.shown ? answer : hintText(answer, o.hint)) : h('div', 'quiz-q text');
  if (!isCho) {
    q.append(h('p', '', o.cur.q));
    if (o.shown && answer) q.append(h('p', 'quiz-a', answer), note ? h('p', 'quiz-note', note) : '');
  }
  const btns = h('div', 'play-btns quiz-btns'), hintBtn = button('💡 힌트', hint, 'btn'), showBtn = button('👀 정답 보기', show, 'btn');
  hintBtn.disabled = o.shown || o.hint >= max;
  showBtn.disabled = o.shown;
  if (isCho) btns.append(hintBtn);
  if (answer) btns.append(showBtn);
  btns.append(button('다음 문제 →', next, 'btn primary'));
  const board = h('div', 'quiz-board');
  o.scores.forEach((s, i) => {
    const t = h('div', 'quiz-team'), members = team.get().members[i], row = h('div', 'quiz-team-btns'), minus = button('−1', () => score(i, -1), 'btn small');
    minus.disabled = !s;
    row.append(minus, button('＋1', () => score(i, 1), 'btn primary'));
    t.append(h('span', 'quiz-team-name', TEAMS[i].join(' ')), h('b', 'quiz-score', s), row);
    if (members) t.append(h('small', 'quiz-team-members', members.join(' · ')));
    board.append(t);
  });
  const end = h('div', 'play-btns');
  end.append(button('🏁 끝내기', () => { prefs.set({ phase: 'end' }); fanfare(); render(); }, 'btn'));
  panel.append(top, q, btns, board, end, h('p', 'hint quiz-keys', `⌨️ ${isCho ? 'H 힌트 · ' : ''}${mode.noAnswer ? '' : 'Enter 정답 · '}→ 다음 · 1~${o.scores.length} 팀 ＋1`));
  return panel;
}
function next() {
  const o = prefs.get(), all = pool(), q = deckOf(all, o.used)[0];
  const used = all.every(x => o.used.includes(quizId(x))) ? [quizId(q)] : [...o.used, quizId(q)]; // 다 냈으면 처음부터
  prefs.set({ cur: q, used, hint: 0, shown: false, n: o.n + 1 });
  render();
}
function hint() {
  const o = prefs.get();
  if (!isCho || o.shown || o.hint >= syllables(o.cur.answer) - 1) return;
  prefs.set({ hint: o.hint + 1 });
  beep(520, 60);
  render();
}
function show() {
  if (prefs.get().shown) return;
  prefs.set({ shown: true });
  render();
}
function score(i, d) {
  const o = prefs.get(), scores = o.scores.map((s, k) => (k === i ? Math.max(0, s + d) : s));
  team.set(recordScore(team.get(), mode.score, i, scores[i] - o.scores[i])); // 점수판에도 같이
  prefs.set({ scores, shown: d > 0 ? true : o.shown }); // 맞힌 팀에 점수를 주면 정답도 보여 줌
  if (d > 0) { beep(880, 90); setTimeout(() => beep(1320, 140), 90); }
  render();
}

// ---------- 끝 ----------
function endPanel(o) {
  const panel = h('section', 'panel quiz-panel'), top = Math.max(...o.scores), wins = o.scores.map((s, i) => (s === top ? i : -1)).filter(i => i >= 0);
  const list = h('ol', 'quiz-final');
  o.scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).forEach(([s, i]) => {
    const li = h('li', s === top ? 'win' : '');
    li.append(h('span', '', TEAMS[i].join(' ')), h('b', '', `${s}점`));
    list.append(li);
  });
  const btns = h('div', 'play-btns'), board = h('a', 'btn', '📊 점수판 보기');
  board.href = '../teams/';
  btns.append(button('같은 팀으로 다시', () => { prefs.set({ phase: 'play', scores: o.scores.map(() => 0), n: 0 }); next(); }, 'btn primary'),
    button('갈래·팀 바꾸기', () => { prefs.set({ phase: 'setup' }); render(); }, 'btn'), board);
  panel.append(h('p', 'quiz-q shown', wins.length > 1 ? '🤝 비겼어요!' : `🏆 ${TEAMS[wins[0]][1]} 우승!`), h('p', 'quiz-top', `${o.n}문제`), list, btns);
  return panel;
}

// 큰 화면에서 진행하는 사람용 단축키
addEventListener('keydown', e => {
  const o = prefs.get();
  if (o.phase !== 'play' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea')) return;
  if (e.key === 'h' || e.key === 'H' || e.key === 'ㅗ') hint();
  else if (e.key === 'Enter') { e.preventDefault(); show(); }
  else if (e.key === 'ArrowRight') next();
  else if (/^[1-4]$/.test(e.key) && +e.key <= o.scores.length) score(+e.key - 1, 1);
});

addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // 팀을 바꾸고 뒤로 돌아오면 새 팀으로
document.title = `${mode.name} · 장난감 상자`;
document.querySelector('.game-head h1').textContent = `${mode.emoji} ${mode.name}`;
$('headEnd').append(soundButton(prefs));
render();
