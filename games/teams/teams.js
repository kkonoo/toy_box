'use strict';
// 팀 만들기 · 점수판 (큰 화면·폰 둘 다): 이름을 적으면 섞어서 2~4팀으로 나누고, 초성 퀴즈·몸으로 말해요 점수를 팀마다 모아 보여 줌
// 팀·점수는 이 기기에 기억 (toybox:teams, 계산은 teams-core.js). 두 게임도 같은 곳을 읽고 씀
const prefs = store('teams', TEAM_DEFAULTS);

function render() {
  $('app').replaceChildren(teamPanel(prefs.get()), scorePanel(prefs.get()));
}
function split() {
  const o = prefs.get(), names = parseNames(o.names);
  prefs.set({ members: names.length ? splitTeams(names, o.count) : [] });
  render();
}

// ---------- 팀 ----------
function teamPanel(o) {
  const panel = h('section', 'panel teams-panel'), seg = h('div', 'seg'), ta = h('textarea'), btns = h('div', 'play-btns');
  for (const n of [2, 3, 4]) seg.append(button(`${n}팀`, () => { prefs.set({ count: n }); split(); }, o.count === n ? 'on' : ''));
  ta.rows = 4;
  ta.placeholder = '이름을 한 줄에 하나씩 (쉼표로 나눠도 돼요)';
  ta.value = o.names;
  ta.addEventListener('input', () => prefs.set({ names: ta.value }));
  btns.append(button(o.members.length ? '🎲 다시 섞기' : '🎲 팀 나누기', () => {
    if (!parseNames(prefs.get().names).length) return toast('이름을 먼저 적어 주세요');
    split();
  }, 'btn primary'));
  panel.append(h('h2', '', '팀 만들기'), seg, ta, btns);
  if (o.members.length) {
    const list = h('div', 'teams-list');
    o.members.forEach((m, i) => {
      const t = h('div', 'teams-team');
      t.append(h('b', '', TEAMS[i].join(' ')), h('span', '', m.join(' · ') || '(아직 없음)'));
      list.append(t);
    });
    panel.append(list);
  } else panel.append(h('p', 'hint', '이름 없이 팀 수만 골라도 점수판은 쓸 수 있어요.'));
  return panel;
}

// ---------- 점수판 ----------
function scorePanel(o) {
  const panel = h('section', 'panel teams-panel'), table = h('table', 'teams-table'), head = h('tr'), totals = teamTotals(o.scores, o.count), top = Math.max(...totals);
  head.append(h('th', '', '팀'), ...TEAM_GAMES.map(([, label]) => h('th', '', label)), h('th', '', '합계'));
  table.append(head);
  totals.forEach((total, i) => {
    const tr = h('tr', top && total === top ? 'win' : '');
    tr.append(h('th', '', `${top && total === top ? '🏆 ' : ''}${TEAMS[i].join(' ')}`));
    for (const [g] of TEAM_GAMES) {
      const td = h('td'), v = scoreOf(o.scores, g, i);
      if (g === 'bonus') td.append(stepper(v, 0, 999, n => { prefs.set({ scores: addScore(prefs.get().scores, g, i, n - v) }); render(); }));
      else td.textContent = v;
      tr.append(td);
    }
    tr.append(h('td', 'total', total));
    table.append(tr);
  });
  const go = h('div', 'play-btns'), reset = button('점수 처음부터', () => {
    if (confirm('모은 점수를 모두 지울까요? 팀은 그대로예요.')) { prefs.set({ scores: {} }); render(); }
  }, 'btn');
  reset.disabled = !top;
  const link = (href, label) => { const a = h('a', 'btn primary', label); a.href = href; return a; };
  go.append(link('../chosung/', '🎵 초성 퀴즈 하기'), link('../charades/', '🙆 몸으로 말해요 하기'), reset);
  panel.append(h('h2', '', '점수판'), table, go,
    h('p', 'hint', '초성 퀴즈는 맞힌 문제마다, 몸으로 말해요는 판이 끝날 때 맞힌 개수가 그 팀 점수로 들어와요. 다른 놀이 점수는 ➕ 보너스로 더해요.'));
  return panel;
}

addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // 게임에서 뒤로 돌아오면 새 점수로
render();
