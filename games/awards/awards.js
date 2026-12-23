'use strict';
// 시상 (큰 화면·폰 둘 다): 상 이름·상품을 적어 두고, 파티 중에 받은 사람을 채워 감. 📣 발표를 누르면 큰 화면에 크게
// 🏆 1등 팀은 점수판(toybox:teams)에서, 🎲 뽑기는 팀 만들기에 적은 이름에서 아직 안 받은 사람 중에. 상 목록은 이 기기에 기억 (toybox:awards)
const prefs = store('awards', { list: DEFAULT_AWARDS, sound: true });
const team = store('teams', TEAM_DEFAULTS);
const patch = (i, part) => prefs.set({ list: prefs.get().list.map((a, k) => (k === i ? { ...a, ...part } : a)) });

function render() {
  const o = prefs.get(), panel = h('section', 'panel awards-panel'), list = h('div', 'awards-list'), done = o.list.filter(a => a.winner.trim()).length;
  o.list.forEach((a, i) => list.append(row(a, i)));
  const btns = h('div', 'play-btns'), reset = button('받은 사람 모두 지우기', () => {
    if (confirm('받은 사람 칸을 모두 비울까요? 상 이름과 상품은 그대로예요.')) { prefs.set({ list: o.list.map(a => ({ ...a, winner: '' })) }); render(); }
  }, 'btn');
  reset.disabled = !done;
  btns.append(button('＋ 상 추가', () => { prefs.set({ list: [...o.list, { name: '', prize: '', hint: '', winner: '' }] }); render(); $('app').querySelector('.award:last-child input').focus(); }, 'btn primary'), reset);
  panel.append(h('p', 'awards-count', `${o.list.length}개 중 ${done}개 시상`), list, btns,
    h('p', 'hint', '받은 사람은 직접 적거나, 🏆로 점수판 1등 팀을, 🎲로 팀 만들기에 적은 이름 중 아직 안 받은 사람을 넣어요. 📣 발표는 화면 가득 크게 보여 줘요.'));
  $('app').replaceChildren(panel);
  document.querySelectorAll('.award-winner').forEach(fit);
}
function row(a, i) {
  const box = h('div', `award${a.winner.trim() ? ' done' : ''}`), name = h('input', 'text-input award-name'), prize = h('input', 'text-input'), winner = h('textarea', 'award-winner'), btns = h('div', 'award-btns'), line = h('div', 'award-line');
  name.value = a.name; name.placeholder = '상 이름'; name.maxLength = 30;
  prize.value = a.prize; prize.placeholder = '상품'; prize.maxLength = 60;
  winner.value = a.winner; winner.placeholder = a.hint ? `받은 사람 (${a.hint})` : '받은 사람'; winner.title = a.hint || ''; winner.maxLength = 200; winner.rows = 1;
  name.addEventListener('input', () => patch(i, { name: name.value }));
  prize.addEventListener('input', () => patch(i, { prize: prize.value }));
  winner.addEventListener('input', () => { patch(i, { winner: winner.value }); fit(winner); });
  winner.addEventListener('change', render); // 다 적으면 시상 수·표시를 새로
  btns.append(button('🏆 1등 팀', () => {
    const text = topTeamText(team.get());
    if (!text) return toast('점수판에 아직 점수가 없어요');
    patch(i, { winner: text }); render();
  }, 'btn small'), button('🎲 뽑기', () => {
    const pick = luckyPick(parseNames(team.get().names), prefs.get().list);
    if (!pick) return toast('팀 만들기에 이름을 먼저 적어 주세요');
    patch(i, { winner: pick }); render();
  }, 'btn small'), button('📣 발표', () => announce(prefs.get().list[i]), 'btn small primary'));
  const del = button('✕', () => {
    if ((a.name || a.winner) && !confirm(`${a.name || '이 상'}을 지울까요?`)) return;
    prefs.set({ list: prefs.get().list.filter((_, k) => k !== i) }); render();
  }, 'icon-btn small');
  line.append(winner, btns);
  box.append(name, prize, del, line); // 윗줄: 상 이름 · 상품 · ✕, 아랫줄: 받은 사람(길면 여러 줄) · 단추
  return box;
}
// 받은 사람 칸은 글이 길면(팀원 이름) 잘리지 않게 줄을 늘림
function fit(ta) { ta.style.height = 'auto'; ta.style.height = `${ta.scrollHeight + 2}px`; }
// 화면 가득: 상 이름 → 잠깐 뜸 들이고 받은 사람
function announce(a) {
  if (!a.winner.trim()) return toast('받은 사람을 먼저 적어 주세요');
  const d = h('dialog', 'award-show'), who = h('p', 'award-show-winner', '🥁');
  d.append(h('p', 'award-show-name', a.name || '상'), who, h('p', 'award-show-prize', a.prize), button('닫기', () => d.close(), 'btn'));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  for (let k = 0; k < 6; k++) setTimeout(() => beep(300, 60), k * 150); // 두구두구
  setTimeout(() => { if (d.open) { who.textContent = a.winner; who.classList.add('on'); fanfare(); } }, reduceMotion() ? 0 : 1200);
}

addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // 점수판을 고치고 뒤로 돌아오면 새 점수로
$('headEnd').append(soundButton(prefs));
render();
