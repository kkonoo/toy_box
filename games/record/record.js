'use strict';
// 기록 재기 (큰 화면·폰 둘 다): 종이컵 쓰러뜨리기·탑 쌓기·제기차기 같은 몸 쓰는 놀이의 팀 기록을 재고 순위대로 점수
// 시간은 팀마다 스톱워치(따로 또는 모두 같이 시작), 숫자(개수·거리)는 적어 넣음. 순위 점수는 점수판(toybox:teams)의 '놀이 이름' 줄에 바로 들어감
// 놀이 이름·기록은 이 기기에 기억 (toybox:record). 재는 중인 스톱워치는 이 탭에만 (계산은 record-core.js)
const prefs = store('record', { name: '', kind: 'time', low: true, recs: [], phase: 'setup', sound: true });
const team = store('teams', TEAM_DEFAULTS);
const running = {}; // 재는 중인 팀: { 팀 번호: 시작한 때 }
let ticker = null;
const recsNow = () => fitRecs(prefs.get().recs, team.get().count);
const gameId = () => `x:${prefs.get().name}`;

function render() {
  $('app').replaceChildren(prefs.get().phase === 'play' ? playPanel(prefs.get()) : setupPanel(prefs.get()));
}
// 기록이 바뀔 때마다 순위 점수를 점수판의 이 놀이 줄에 그대로 적음 (더하는 게 아니라 바꿔 적음)
function save(recs) {
  const o = prefs.get(), t = team.get(), id = gameId();
  prefs.set({ recs });
  team.set({ scores: { ...t.scores, [id]: recordPoints(recs, o.low) }, games: t.games.includes(id) ? t.games : [...t.games, id] });
  render();
}

// ---------- 준비 ----------
function setupPanel(o) {
  const panel = h('section', 'panel rec-panel'), name = h('input', 'text-input'), kind = h('div', 'seg'), low = h('div', 'seg'), eg = h('div', 'pills');
  name.value = o.name; name.placeholder = '놀이 이름 (예: 종이컵 쓰러뜨리기)'; name.maxLength = 20;
  name.addEventListener('input', () => prefs.set({ name: name.value.trim() }));
  for (const [label, k, l] of [['🥤 종이컵 쓰러뜨리기', 'time', true], ['🗼 종이컵 탑 쌓기', 'time', true], ['🪶 제기차기', 'num', false], ['🧢 병뚜껑 날리기', 'num', false]]) {
    eg.append(button(label, () => { prefs.set({ name: label.slice(label.indexOf(' ') + 1), kind: k, low: l }); render(); }));
  }
  kind.append(button('⏱️ 시간 (스톱워치)', () => { prefs.set({ kind: 'time', low: true }); render(); }, o.kind === 'time' ? 'on' : ''),
    button('🔢 숫자 (개수·거리)', () => { prefs.set({ kind: 'num', low: false }); render(); }, o.kind === 'num' ? 'on' : ''));
  low.append(button(o.kind === 'time' ? '빠른 팀이 이겨요' : '작은 쪽이 이겨요', () => { prefs.set({ low: true }); render(); }, o.low ? 'on' : ''),
    button(o.kind === 'time' ? '오래 버틴 팀이 이겨요' : '큰 쪽이 이겨요', () => { prefs.set({ low: false }); render(); }, o.low ? '' : 'on'));
  panel.append(h('h2', '', '무슨 놀이인가요'), name, eg, h('h2', '', '무엇을 재나요'), kind, low,
    button('시작', () => {
      if (!prefs.get().name) return toast('놀이 이름을 먼저 적어 주세요');
      prefs.set({ phase: 'play', recs: [] });
      render();
    }, 'btn primary big'),
    h('p', 'hint', `팀마다 기록을 재면 1등 ${team.get().count}점, 다음 순위는 1점씩 적게 점수판에 들어가요. 팀 수는 팀 만들기에서 바꿔요.`));
  return panel;
}

// ---------- 재기 ----------
function playPanel(o) {
  const panel = h('section', 'panel rec-panel'), recs = recsNow(), pts = recordPoints(recs, o.low), board = h('div', 'rec-board'), top = h('div', 'rec-top'), btns = h('div', 'play-btns');
  top.append(h('b', '', o.name), h('span', '', o.kind === 'time' ? (o.low ? '빠른 팀이 이겨요' : '오래 버틴 팀이 이겨요') : (o.low ? '작은 쪽이 이겨요' : '큰 쪽이 이겨요')));
  recs.forEach((v, i) => {
    const box = h('div', `rec-team${v != null && pts[i] === recs.length ? ' win' : ''}`), members = team.get().members[i];
    box.append(h('span', 'rec-team-name', TEAMS[i].join(' ')));
    if (o.kind === 'time') {
      const on = i in running, row = h('div', 'rec-team-btns'), again = button('다시', () => { delete running[i]; save(recsNow().map((x, k) => (k === i ? null : x))); }, 'btn small');
      again.disabled = v == null && !on;
      row.append(button(on ? '■ 멈춤' : '▶ 시작', () => toggle(i), on ? 'btn primary' : 'btn'), again);
      box.append(h('b', 'rec-time', formatTime(on ? Date.now() - running[i] : v || 0)), row);
      box.dataset.team = i;
    } else {
      const input = h('input', 'text-input rec-num');
      input.type = 'number'; input.step = 'any'; input.inputMode = 'decimal'; input.placeholder = '기록';
      input.value = v == null ? '' : v;
      input.addEventListener('change', () => save(recsNow().map((x, k) => (k !== i ? x : input.value === '' || isNaN(+input.value) ? null : +input.value))));
      box.append(input);
    }
    box.append(h('span', 'rec-rank', v == null ? '아직' : `${recs.length - pts[i] + 1}등 → ${pts[i]}점`));
    if (members) box.append(h('small', 'rec-members', members.join(' · ')));
    board.append(box);
  });
  if (o.kind === 'time') btns.append(button('🚦 모두 같이 시작', () => { const now = Date.now(); recsNow().forEach((_, i) => { running[i] = now; }); beep(990, 160); tick(); save(recsNow().map(() => null)); }, 'btn primary'));
  const link = h('a', 'btn', '📊 점수판 보기');
  link.href = '../teams/';
  btns.append(button('다른 놀이 하기', () => { for (const k in running) delete running[k]; prefs.set({ phase: 'setup', name: '', recs: [] }); render(); }, 'btn'), link);
  panel.append(top, board, btns);
  if (o.kind === 'time') panel.append(h('p', 'hint rec-keys', `⌨️ 1~${recs.length} 그 팀 시작·멈춤`));
  return panel;
}
function toggle(i) {
  if (i in running) {
    const ms = Date.now() - running[i];
    delete running[i];
    beep(880, 120); buzz(40);
    save(recsNow().map((x, k) => (k === i ? ms : x)));
  } else {
    running[i] = Date.now();
    beep(660, 80);
    tick();
    save(recsNow().map((x, k) => (k === i ? null : x)));
  }
}
// 재는 중인 팀의 시간만 다시 그림 (단추는 그대로 두어야 누를 수 있음)
function tick() {
  if (ticker) return;
  ticker = setInterval(() => {
    const now = Date.now(), keys = Object.keys(running);
    if (!keys.length) { clearInterval(ticker); ticker = null; return; }
    for (const i of keys) { const el = document.querySelector(`.rec-team[data-team="${i}"] .rec-time`); if (el) el.textContent = formatTime(now - running[i]); }
  }, 50);
}

addEventListener('keydown', e => {
  const o = prefs.get();
  if (o.phase !== 'play' || o.kind !== 'time' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea')) return;
  if (/^[1-4]$/.test(e.key) && +e.key <= team.get().count) toggle(+e.key - 1);
});
addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // 팀을 바꾸고 뒤로 돌아오면 새 팀으로
$('headEnd').append(soundButton(prefs));
render();
