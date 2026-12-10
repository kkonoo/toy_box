'use strict';
// 팀 만들기 · 점수판 (큰 화면·폰 둘 다): 이름을 적으면 섞어서 2~8팀으로 나누고, 오늘 할 게임을 골라 그 게임들로 점수판을 만듦
// 앱 게임 점수는 게임에서 바로 들어오고, 직접 추가한 놀이는 여기서 손으로. 팀·점수는 이 기기에 기억 (toybox:teams, 계산은 teams-core.js)
const prefs = store('teams', TEAM_DEFAULTS);

function render() {
  const o = prefs.get();
  $('app').replaceChildren(teamPanel(o), gamesPanel(o), scorePanel(o));
}
function split() {
  const o = prefs.get(), names = parseNames(o.names);
  prefs.set({ members: names.length ? splitTeams(names, o.count) : [] });
  render();
}

// ---------- 팀 ----------
function teamPanel(o) {
  const panel = h('section', 'panel teams-panel'), seg = h('p', 'teams-count'), ta = h('textarea'), btns = h('div', 'play-btns'), people = parseNames(o.names).length;
  seg.append('팀 수 ', stepper(o.count, MIN_TEAMS, MAX_TEAMS, n => { prefs.set({ count: n }); split(); }), people ? ` ${people}명 · 한 팀에 ${Math.floor(people / o.count)}${people % o.count ? `~${Math.ceil(people / o.count)}` : ''}명` : '');
  ta.rows = 4;
  ta.placeholder = '이름을 한 줄에 하나씩 (쉼표로 나눠도 돼요)';
  ta.value = o.names;
  ta.addEventListener('input', () => prefs.set({ names: ta.value }));
  ta.addEventListener('change', render); // 다 적으면 인원 수를 새로
  btns.append(button(o.members.length ? '🎲 다시 섞기' : '🎲 팀 나누기', () => {
    if (!parseNames(prefs.get().names).length) return toast('이름을 먼저 적어 주세요');
    split();
  }, 'btn primary'));
  panel.append(h('h2', '', '팀 만들기'), seg, ta, btns);
  if (o.members.length) {
    const list = h('div', 'teams-list');
    o.members.forEach((m, i) => {
      const t = h('div', 'teams-team');
      t.append(h('b', '', `${TEAMS[i].join(' ')} ${m.length}명`), h('span', '', m.join(' · ') || '(아직 없음)'));
      list.append(t);
    });
    panel.append(list);
  } else panel.append(h('p', 'hint', '이름 없이 팀 수만 골라도 점수판은 쓸 수 있어요.'));
  return panel;
}

// ---------- 오늘 할 게임 ----------
function toggleGame(id) {
  const o = prefs.get(), on = o.games.includes(id);
  if (on && (o.scores[id] || []).some(Boolean) && !confirm(`${gameLabel(id)}을(를) 점수판에서 뺄까요? 이 게임 점수도 지워져요.`)) return;
  const scores = { ...o.scores };
  if (on) delete scores[id];
  prefs.set({ games: on ? o.games.filter(g => g !== id) : [...o.games, id], scores });
  render();
}
function gamesPanel(o) {
  const panel = h('section', 'panel teams-panel'), pills = h('div', 'pills teams-games'), add = h('form', 'teams-add'), input = h('input', 'text-input'), mode = h('div', 'seg');
  for (const [id, label] of TEAM_GAMES) pills.append(button(label, () => toggleGame(id), o.games.includes(id) ? 'on' : ''));
  for (const id of o.games.filter(isCustom)) pills.append(button(`${gameLabel(id)} ✕`, () => toggleGame(id), 'on'));
  input.placeholder = '다른 놀이 직접 추가 (예: 종이컵 쓰러뜨리기)';
  input.maxLength = 20;
  const go = h('button', 'btn', '추가');
  add.append(input, go);
  add.addEventListener('submit', e => {
    e.preventDefault();
    const id = `x:${input.value.trim()}`;
    if (id === 'x:') return;
    if (prefs.get().games.includes(id)) return toast('이미 있는 놀이예요');
    toggleGame(id);
  });
  mode.append(button('게임마다 순위 점수', () => { prefs.set({ rank: true }); render(); }, o.rank ? 'on' : ''),
    button('점수 그대로 더하기', () => { prefs.set({ rank: false }); render(); }, o.rank ? '' : 'on'));
  panel.append(h('h2', '', '오늘 할 게임'), pills, add, mode,
    h('p', 'hint', o.rank ? `게임마다 1등 ${o.count}점, 다음 순위는 1점씩 적게 줘요(같은 점수는 같은 순위, 0점은 0점). 점수가 크게 나는 게임 하나로 승부가 갈리지 않아요.`
      : '게임에서 낸 점수를 그대로 더해요. 한 판에 여러 개를 맞히는 게임이 더 크게 들어가요.'));
  return panel;
}

// ---------- 점수판: 줄 = 게임(누른 순서대로), 칸 = 팀 ----------
function scorePanel(o) {
  const panel = h('section', 'panel teams-panel'), table = h('table', `teams-table${o.count > 4 ? ' many' : ''}`), scroll = h('div', 'teams-scroll'), head = h('tr'), totals = teamTotals(o), top = Math.max(...totals), sum = h('tr', 'sum');
  head.append(h('th', '', '게임'), ...totals.map((t, i) => h('th', '', `${top && t === top ? '🏆 ' : ''}${TEAMS[i].join(' ')}`)));
  table.append(head);
  for (const g of o.games) {
    const tr = h('tr'), name = h('th'), pts = gamePoints(o, g);
    if (isCustom(g)) name.textContent = gameLabel(g);
    else { const a = h('a', '', `${gameLabel(g)} ▶`); a.href = gameHref(g); name.append(a); }
    tr.append(name);
    pts.forEach((p, i) => {
      const td = h('td'), v = scoreOf(o.scores, g, i);
      if (isCustom(g)) td.append(stepper(v, 0, 999, n => { prefs.set({ scores: addScore(prefs.get().scores, g, i, n - v) }); render(); }));
      else td.append(h('span', '', v));
      if (o.rank) td.append(h('small', '', ` → ${p}점`));
      tr.append(td);
    });
    table.append(tr);
  }
  sum.append(h('th', '', '합계'), ...totals.map(t => h('td', top && t === top ? 'win' : '', t)));
  table.append(sum);
  scroll.append(table);
  const btns = h('div', 'play-btns'), reset = button('점수 처음부터', () => {
    if (confirm('모은 점수를 모두 지울까요? 팀과 고른 게임은 그대로예요.')) { prefs.set({ scores: {} }); render(); }
  }, 'btn');
  reset.disabled = !Object.values(o.scores).flat().some(Boolean);
  btns.append(reset);
  panel.append(h('h2', '', '점수판'), o.games.length ? scroll : h('p', 'hint', '위에서 오늘 할 게임을 골라 주세요.'), btns,
    h('p', 'hint', '게임 이름을 누르면 그 게임으로 가요. 게임에서 낸 점수는 여기로 바로 들어오고, 직접 추가한 놀이는 − ＋로 적어요. 몸 쓰는 놀이는 파티 모음의 ⏱️ 기록 재기로 재면 순위 점수가 들어와요.'));
  return panel;
}

addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // 게임에서 뒤로 돌아오면 새 점수로
render();
