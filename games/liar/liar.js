'use strict';
// 라이어 게임 (폰 한 대 돌리기): 차례로 폰을 받아 혼자 낱말을 확인 → 한 명만 "라이어" → 돌아가며 한마디씩 설명하고 라이어를 지목
// 이번 판(낱말·라이어)은 이 탭에만 있고 저장하지 않음 (몰래 볼 수 없게). 인원·주제·방식만 이 기기에 기억 (계산은 liar-core.js)
const prefs = store('liar', { n: 6, topics: TOPICS.map(t => t[0]), fool: false });
let game = null, turn = 0, open = false, phase = 'setup'; // phase: setup → pass(돌려 보기) → talk(이야기) → reveal(공개)

function render() {
  const o = prefs.get(), app = $('app');
  document.body.dataset.phase = phase;
  if (phase === 'setup') {
    const topics = h('div', 'pills cats'), kind = h('div', 'seg'), count = h('p', 'row');
    for (const [k, label] of TOPICS) {
      const on = o.topics.includes(k);
      topics.append(button(label, () => {
        const next = on ? o.topics.filter(x => x !== k) : [...o.topics, k];
        if (next.length) { prefs.set({ topics: next }); render(); }
      }, on ? 'on' : ''));
    }
    kind.append(button('라이어는 낱말을 몰라요', () => { prefs.set({ fool: false }); render(); }, o.fool ? '' : 'on'),
      button('라이어도 다른 낱말', () => { prefs.set({ fool: true }); render(); }, o.fool ? 'on' : ''));
    count.append('인원 ', stepper(o.n, MIN_PLAYERS, MAX_PLAYERS, n => { prefs.set({ n }); render(); }));
    app.replaceChildren(h('div', 'face', '🤥'), h('p', 'lead', '모두 같은 낱말을 보는데\n한 명만 다른 걸 봐요. 누가 라이어일까요?'), count, topics, kind,
      button('시작', start, 'btn primary big'),
      h('p', 'hint', o.fool ? '라이어도 같은 주제의 다른 낱말을 받아서, 자기가 라이어인 줄 몰라요. 설명하다 보면 누군가 이상해요.'
        : '라이어는 주제만 알아요. 들키지 않게 아는 척 설명하고, 걸려도 낱말을 맞히면 라이어가 이겨요.'),
      h('p', 'hint', '한 판에 5~10명이 좋아요. 사람이 많으면 팀이나 테이블마다 폰 한 대씩 따로 해요.'));
  } else if (phase === 'pass') {
    const card = cardOf(game, turn), last = turn === game.n - 1;
    if (!open) {
      app.replaceChildren(h('p', 'who', `${turn + 1}번째 사람`), h('p', 'lead', '폰을 받았으면 혼자만 보이게 들고 눌러요.'),
        button('👀 내 낱말 보기', () => { open = true; render(); }, 'btn primary big'), h('p', 'hint', `${turn + 1} / ${game.n}`));
    } else {
      const next = button(last ? '다 봤어요 → 이야기 시작' : '가리고 다음 사람에게', () => { open = false; if (last) phase = 'talk'; else turn++; render(); }, 'btn primary big');
      next.disabled = true; // 보자마자 넘겨 버리지 않게 잠깐
      setTimeout(() => { next.disabled = false; }, 700);
      app.replaceChildren(h('p', 'topic', `주제: ${topicLabel(game.key)}`), h('p', card.liar ? 'word liar' : 'word', card.liar ? '당신은 라이어!' : card.word),
        h('p', 'lead', card.liar ? '낱말은 몰라요. 주제만 보고 아는 척해요.' : '이 낱말을 들키지 않게 설명해요.'), next);
    }
  } else if (phase === 'talk') {
    app.replaceChildren(h('p', 'topic', `주제: ${topicLabel(game.key)}`), h('p', 'who', `${game.first + 1}번째 사람부터`),
      h('p', 'lead', '돌아가며 낱말을 한마디씩 설명해요.\n한두 바퀴 돈 뒤 하나 둘 셋에 라이어를 가리켜요.'),
      button('🤥 라이어 공개', () => { if (confirm('라이어를 지목했나요? 공개할게요.')) { phase = 'reveal'; render(); } }, 'btn primary big'),
      h('p', 'hint', '너무 자세히 말하면 라이어가 눈치채고, 너무 두루뭉술하면 라이어로 몰려요.'));
  } else {
    const btns = h('div', 'play-btns');
    btns.append(button('같은 설정으로 한 판 더', start, 'btn primary big'), button('인원·주제 바꾸기', () => { phase = 'setup'; render(); }, 'btn'));
    app.replaceChildren(h('p', 'topic', '라이어는'), h('p', 'word liar', `${game.liar + 1}번째 사람`),
      h('p', 'lead', `낱말은 “${game.word}”${game.fake ? `\n라이어가 본 낱말은 “${game.fake}”` : ''}`),
      h('p', 'hint', game.fake ? '라이어를 맞혔으면 나머지 사람들 승, 못 맞혔으면 라이어 승.' : '라이어를 못 맞혔으면 라이어 승. 맞혔어도 라이어가 낱말을 맞히면 라이어 승이에요.'), btns);
  }
}
function start() {
  const o = prefs.get();
  game = newLiar(o.topics, o.n, o.fool);
  turn = 0;
  open = false;
  phase = 'pass';
  render();
}

render();
