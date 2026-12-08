'use strict';
// 시크릿 산타 (주최자 화면): 이름을 적고 매칭하면, 사람마다 자기 결과만 담긴 개인 링크를 만들어 나눠 줌
// 매칭 결과는 이 화면 어디에도 그리지 않음 — 이름 옆에는 링크 복사·공유·QR 단추만
// 링크 # 뒤에 결과가 들어 있어서(santa-core.js encodeCard) 서버 없이 각자 자기 폰에서 me.html로 확인
// 이 기기에는 이름과 마지막 추첨(링크들)을 기억해 두어, 링크를 잃어버린 사람에게 다시 보낼 수 있음
// 위시리스트 id(santa-core.js wishId)도 이름마다 기억해서, 다시 섞거나 이름을 고쳐도 같은 이름이면 써 둔 위시리스트가 그대로 이어짐
const prefs = store('santa', { names: '', draw: null, wishIds: {}, guess: null, notice: '', noticeSent: null }); // draw = { code, people: [{ name, group, card }] }, wishIds = { 이름: 위시 id }, guess = 선물 주인 맞히기 진행
// notice = 참가자 공지(쓰는 중인 글), noticeSent = { code, text } 그 추첨 번호로 마지막에 올린 글 (santa-db.js noteDb)
const done = new Set(); // 이번에 링크를 복사·공유·QR로 보여 준 사람 (표시만, 기억 안 함)

// 주소 #guess = 이 기기의 추첨으로 선물 주인 맞히기 (크리스마스 모음에서 바로)
// #guess:… = 매칭한 기기에서 받은 맞히기 링크 (큰 화면 컴퓨터 등 다른 기기에서 하기)
function render() {
  const o = prefs.get(), hash = location.hash.slice(1);
  if (hash.startsWith('guess:')) {
    const shared = decodeGuess(hash.slice(6));
    if (shared) return $('app').replaceChildren(guessPanel(shared.code, shared.cards, true));
    toast('맞히기 링크가 잘못됐어요. 매칭한 기기에서 다시 받아 주세요', 3500);
  }
  if (hash === 'guess' && o.draw) return $('app').replaceChildren(guessPanel(o.draw.code, cardsOf(o.draw), false));
  $('app').replaceChildren(...(hash === 'guess' ? [noDrawNote()] : []), o.draw ? linksPanel(o.draw) : namesPanel(o.names));
}
const cardsOf = draw => draw.people.map(p => decodeCard(p.card));
function noDrawNote() {
  const panel = h('section', 'panel santa-panel');
  panel.append(h('h2', '', '🕵️ 이 기기엔 매칭한 기록이 없어요'),
    h('p', 'hint', '선물 주인 맞히기는 누가 누구 산타인지 알아야 해요. 매칭한 기기에서 ‘🕵️ 선물 주인 맞히기 › 🖥️ 다른 기기에서 하기’로 링크나 QR을 받아 이 기기에서 열어요. 여기서 새로 매칭하려면 아래에 이름을 적어요.'));
  return panel;
}

// ---------- 1. 이름 적기 ----------
function namesPanel(text) {
  const panel = h('section', 'panel santa-panel'), ta = h('textarea'), info = h('p', 'santa-info'), go = button('매칭하기', () => makeDraw(parseRoster(ta.value)), 'btn primary big');
  ta.rows = 10;
  ta.placeholder = '한 줄에 한 명씩 (쉼표로 나눠도 돼요)\n연구실별로 링크를 묶어 보내려면 # 줄을 넣어요\n# 김교수님 연구실\n민지\n서준';
  ta.value = text;
  const check = () => {
    const roster = parseRoster(ta.value), names = roster.map(p => p.name), dup = dupNames(names), labs = groupsOf(roster).filter(g => g.group).length;
    info.textContent = dup.length ? `겹치는 이름이 있어요: ${dup.join(', ')} — 성이나 별명을 붙여 구분해 주세요`
      : names.length < 3 ? `${names.length}명 · 3명 이상이어야 해요` : `${names.length}명${labs ? ` · 연구실 ${labs}곳` : ''}`;
    info.classList.toggle('warn', dup.length > 0);
    go.disabled = names.length < 3 || dup.length > 0;
  };
  ta.addEventListener('input', () => { prefs.set({ names: ta.value }); check(); });
  check();
  panel.append(h('h2', '', '참가자 이름'), ta, info, go,
    h('p', 'hint', '자기 자신은 안 뽑혀요. 매칭 결과는 이 화면에 나오지 않고, 사람마다 자기 결과만 보이는 링크를 나눠 줘요.'),
    h('p', 'hint', '여러 연구실이 같이 하면 ‘# 연구실 이름’ 줄 아래에 그 방 사람들을 적어요. 매칭은 연구실과 상관없이 전체를 섞고, 링크는 연구실별로 묶어 복사하거나 엑셀로 받아요.'));
  return panel;
}
// roster = [{ name, group }] (parseRoster). 연구실(group)은 이 기기의 추첨에만 기억하고 링크엔 안 넣음
function makeDraw(roster) {
  const names = roster.map(p => p.name), to = matchSanta(names.length), code = drawCode(), old = prefs.get().wishIds;
  const ids = Object.fromEntries(names.map(name => [name, old[name] || wishId()]));
  if (location.hash) history.replaceState(null, '', location.pathname); // #guess에서 매칭했으면 링크 화면으로
  prefs.set({ wishIds: ids, draw: { code, people: roster.map(({ name, group }, i) => {
    const r = names[to[i]];
    return { name, group, card: encodeCard({ d: code, g: name, r, w: ids[name], rw: ids[r] }) };
  }) } });
  done.clear();
  render();
  // 공지를 써 둔 적이 있으면 새 추첨 번호로도 올림 (다시 섞어도 공지가 그대로 보이게)
  const text = prefs.get().notice.trim();
  if (text && firebaseConfig) noteDb.set(code, text).then(() => { prefs.set({ noticeSent: { code, text } }); render(); }, () => toast('공지를 새 추첨에 못 올렸어요. 링크 화면에서 다시 올려 주세요', 3500));
}

// ---------- 2. 링크 나눠 주기 ----------
const linkOf = p => `${new URL('me.html', location.href).href}#${p.card}`;
function linksPanel(draw) {
  const panel = h('section', 'panel santa-panel'), groups = groupsOf(draw.people), grouped = groups.some(g => g.group);
  const row = p => {
    const li = h('li', done.has(p.name) ? 'done' : ''), btns = h('span', 'santa-btns');
    const mark = () => { done.add(p.name); li.classList.add('done'); };
    btns.append(button('링크 복사', () => copyLink(p).then(ok => ok && mark()), 'btn small'));
    if (navigator.share) btns.append(button('공유', () => shareLink(p).then(ok => ok && mark()), 'btn small'));
    btns.append(button('QR', () => { showQR(linkOf(p), `${p.name}님`, '본인 폰 카메라로 찍으면 자기 결과가 열려요.'); mark(); }, 'btn small'));
    li.append(h('span', 'santa-name', p.name), btns);
    return li;
  };
  // 연구실이 있으면 연구실마다 묶어서 (📋 이 연구실 복사 → 교수님께 그 방 학생들 링크를 한 번에)
  const lists = !grouped ? [h('ul', 'santa-list')] : groups.map(g => {
    const box = h('section', 'santa-group'), head = h('div', 'santa-group-head');
    head.append(h('b', '', groupLabel(g.group)), h('span', '', `${g.people.length}명`),
      button('📋 이 연구실 복사', () => copyText(linksText(draw.code, g.people, linkOf, groupLabel(g.group)), `${groupLabel(g.group)} ${g.people.length}명 링크를 복사했어요`, g.people), 'btn small'));
    box.append(head, h('ul', 'santa-list'));
    return box;
  });
  if (!grouped) lists[0].append(...draw.people.map(row));
  else lists.forEach((box, i) => box.lastChild.append(...groups[i].people.map(row)));
  const all = h('div', 'play-btns');
  all.append(button('📋 전체 복사', () => copyText(linksText(draw.code, draw.people, linkOf), `${draw.people.length}명 이름과 링크를 모두 복사했어요`, draw.people), 'btn'),
    button('📊 엑셀로 받기', () => {
      downloadXlsx(`시크릿산타_추첨${draw.code}.xlsx`, '시크릿 산타', linksRows(draw.people, linkOf), grouped ? [18, 12, 90] : [12, 90]); // js/xlsx.js
      for (const p of draw.people) done.add(p.name);
      toast('엑셀 파일을 내려받았어요');
      render();
    }, 'btn'));
  const again = button('다시 섞기', () => {
    if (confirm('다시 섞으면 이미 보낸 링크는 예전 결과를 그대로 보여 줘요. 모두에게 새 링크를 다시 보내야 해요. 써 둔 위시리스트는 그대로 남아요. 다시 섞을까요?')) makeDraw(draw.people.map(p => ({ name: p.name, group: p.group || '' })));
  }, 'btn');
  const edit = button('이름 고치기', () => {
    if (confirm('이름을 고치면 지금 링크들은 버리고 다시 매칭해요. 고칠까요?')) { prefs.set({ draw: null }); render(); }
  }, 'btn');
  const btns = h('div', 'play-btns');
  btns.append(button('🕵️ 선물 주인 맞히기', () => { location.hash = 'guess'; }, 'btn primary'), again, edit);
  panel.append(h('h2', '', `🎄 추첨 #${draw.code} · ${draw.people.length}명`),
    h('p', 'hint', '링크를 각자에게 따로 보내거나, 그 자리에서 QR을 띄워 본인 폰 카메라로 찍게 해요. 받은 사람 화면에도 같은 추첨 번호가 보여요. 주최자도 참가자라면 자기 링크만 열어 보세요.'),
    h('p', 'hint', '🎁 링크를 연 사람은 위시리스트(갖고 싶은 것·참고 링크)를 써 둘 수 있어요. 안 써도 되고, 쓰면 그 사람을 뽑은 산타 화면에 바로 보여요.'),
    ...(firebaseConfig ? [noticePanel(draw)] : []),
    all, h('p', 'hint', `📋 복사·📊 엑셀에는 이름과 링크가 같이 들어가요(단톡방·메일에 그대로 붙여 넣기). 전체 것엔 모든 사람의 링크가 있으니${grouped ? ' 교수님께는 그 연구실 것만 보내요.' : ' 한 사람에게는 자기 링크만 보내요.'}`),
    ...lists, btns);
  return panel;
}
// 참가자 공지: 받은 사람 화면(me.html) 맨 위에 보임. 추첨 번호로 올려서 이미 나눠 준 링크에도 보이고, 고치면 바로 바뀜
const NOTICE_EXAMPLE = '🎁 선물은 2만 원 이하로 준비해요\n🙊 누가 준 건지 모르게 포장해 주세요 (이름 쓰지 않기, 티 나는 포장 X)\n📦 파티 날 선물은 한 곳에 모아 둬요';
function noticePanel(draw) {
  const box = h('section', 'santa-notice'), ta = h('textarea'), status = h('p', 'hint'), btns = h('div', 'play-btns');
  ta.rows = 4;
  ta.maxLength = 500;
  ta.placeholder = '예: 선물은 2만 원 이하로 준비해요\n누가 준 건지 모르게 포장해 주세요';
  ta.value = prefs.get().notice;
  const save = button('📢 공지 올리기', async () => {
    const text = ta.value.trim();
    save.disabled = true;
    try {
      await noteDb.set(draw.code, text);
      prefs.set({ noticeSent: { code: draw.code, text } });
      toast(text ? '공지를 올렸어요' : '공지를 지웠어요');
    } catch (e) {
      toast(e?.code === 'permission-denied' ? '이 추첨의 공지는 다른 기기에서 올렸어요. 그 기기에서 고치거나, 다시 섞어서 새 번호로 올려요' : '못 올렸어요. 인터넷 연결을 확인해 주세요', 4000);
    }
    paint();
  }, 'btn primary');
  const paint = () => {
    const o = prefs.get(), sent = o.noticeSent?.code === draw.code ? o.noticeSent.text : null, now = o.notice.trim();
    status.textContent = sent === null ? (now ? '아직 안 올렸어요.' : '링크를 연 사람 화면 맨 위에 보여요. 안 써도 돼요.')
      : sent === now ? (sent ? '✓ 올렸어요. 링크를 연 사람 화면 맨 위에 보이고, 고쳐서 다시 올리면 바로 바뀌어요.' : '공지를 지웠어요.') : '고친 내용이 아직 안 올라갔어요.';
    save.disabled = sent === null ? !now : sent === now;
  };
  ta.addEventListener('input', () => { prefs.set({ notice: ta.value }); paint(); });
  btns.append(save, button('예시 넣기', () => {
    if (ta.value.trim() && !confirm('지금 쓴 공지를 예시로 바꿀까요?')) return;
    ta.value = NOTICE_EXAMPLE;
    prefs.set({ notice: ta.value });
    paint();
  }, 'btn'));
  paint();
  box.append(h('h3', '', '📢 참가자 공지'), ta, btns, status);
  return box;
}
// 여러 줄 글 복사. 복사가 안 되는 브라우저(카톡 안 브라우저 등)면 창에 글을 띄워 직접 복사하게. people = 보낸 것으로 ✓ 표시할 사람들
async function copyText(text, message, people) {
  for (const p of people) done.add(p.name);
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    const ta = h('textarea', 'copy-box');
    ta.readOnly = true;
    ta.value = text;
    $('qrTitle').textContent = '📋 복사해 주세요';
    $('qrHint').textContent = '이 브라우저는 바로 복사가 안 돼요. 글을 길게 눌러 모두 선택해서 복사해요.';
    $('qrExtra').replaceChildren();
    $('qrBox').replaceChildren(ta);
    $('qr').showModal();
    ta.select();
  }
  render();
}
async function copyLink(p) {
  const url = linkOf(p);
  try {
    await navigator.clipboard.writeText(url);
    toast(`${p.name}님 링크를 복사했어요`);
    return true;
  } catch {
    prompt(`${p.name}님 링크를 복사해 주세요`, url); // 복사가 안 되는 브라우저
    return true;
  }
}
async function shareLink(p) {
  try {
    await navigator.share({ title: '🎅 시크릿 산타', text: `${p.name}님의 시크릿 산타 결과예요. 혼자 열어 보세요!`, url: linkOf(p) });
    return true;
  } catch { return false; } // 취소
}
// QR: 주최자 화면에 띄우고 본인이 카메라로 찍음 (QR은 사람 눈으로 못 읽으니 주최자도 결과를 모름). extra = 창 아래 단추들
function showQR(url, title, hint, ...extra) {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount(), m = 4, s = svg('svg', { class: 'qr', viewBox: `0 0 ${n + m * 2} ${n + m * 2}`, 'shape-rendering': 'crispEdges' });
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m},${r + m}h1v1h-1z`;
  s.append(svg('rect', { width: n + m * 2, height: n + m * 2, fill: '#fff' }), svg('path', { d, fill: '#000' }));
  $('qrTitle').textContent = title;
  $('qrHint').textContent = hint;
  $('qrExtra').replaceChildren(...extra);
  $('qrBox').replaceChildren(s);
  $('qr').showModal();
}
$('qrClose').addEventListener('click', () => $('qr').close());

// ---------- 3. 선물 주인 맞히기 (파티에서) ----------
// 선물을 한데 모아 두고, 정한 순서대로 한 사람씩 '내 선물을 준 산타'를 찍음. 맞히면 산타 공개, 틀리면 다음 사람. 모두 맞힐 때까지 돎
// 정답은 이 기기에 남은 추첨(링크들)이나 맞히기 링크(#guess:…)에서 꺼냄 (santa-core.js santaOfDraw·decodeGuess)
// 진행은 하는 기기에 기억해서 새로 고쳐도 이어짐 (맞히기 링크로 연 기기는 그 기기에)
// guess = { code: 추첨 번호, order: 순서, at: 지금 차례 자리, tries: { 이름: [찍은 이름…] }, done: [맞힌 차례대로 이름], ended: 중간에 끝냄 }
let pick = null, last = null; // 지금 고른 이름 · 방금 결과 { name, pick, ok } (화면에만)
function guessState(code, names) {
  let g = prefs.get().guess;
  if (!g || g.code !== code) { // 처음이거나 다시 섞었음
    g = { code, order: cryptoShuffle(names), at: 0, tries: {}, done: [], ended: false };
    prefs.set({ guess: g });
    pick = last = null;
  }
  return g;
}
// cards = [{ g: 준 사람, r: 받는 사람 }], shared = 맞히기 링크로 연 기기
function guessPanel(code, cards, shared) {
  const g = guessState(code, cards.map(c => c.g)), santaOf = santaOfDraw(cards);
  const ok = name => hasGuessed(name, g.tries, santaOf), over = g.ended || g.order.every(ok), now = g.order[g.at];
  const panel = h('section', 'panel santa-panel'), order = h('ol', 'guess-order'), turn = h('div', 'guess-turn');
  g.order.forEach((name, i) => {
    const n = (g.tries[name] || []).length, li = h('li', ok(name) ? 'ok' : !over && i === g.at && !last ? 'now' : '');
    li.append(h('b', '', name), h('small', '', ok(name) ? `✓ ${n}번` : n ? `${n}번` : ''));
    order.append(li);
  });
  if (last) { // 방금 결과
    turn.classList.add(last.ok ? 'right' : 'wrong');
    turn.append(h('p', 'guess-big', last.ok ? '⭕ 맞았어요!' : '❌ 아니에요'),
      h('p', 'guess-sub', last.ok ? `${last.name}님의 산타는 🎅 ${last.pick}님` : `${last.name}님의 산타는 ${last.pick}님이 아니에요`),
      button(over ? '🏁 결과 보기' : `다음: ${now}님 차례 →`, () => { last = null; render(); }, 'btn primary big'));
  } else if (!over) { // 지금 차례: 이름을 고르고 정답 확인
    const names = h('div', 'guess-names'), tried = g.tries[now] || [], can = new Set(guessChoices(now, g.order, g.tries, santaOf));
    const go = button('🔔 정답 확인', () => judge(g, now, santaOf), 'btn primary big');
    if (!can.has(pick)) pick = null;
    for (const x of g.order) {
      if (x === now) continue;
      const b = button(x, () => { pick = x; render(); }, `guess-name${pick === x ? ' on' : ''}${tried.includes(x) ? ' tried' : !can.has(x) ? ' known' : ''}`);
      b.disabled = !can.has(x);
      b.title = tried.includes(x) ? '이미 찍은 사람' : !can.has(x) ? '다른 사람의 산타로 밝혀진 사람' : '';
      names.append(b);
    }
    go.disabled = !pick;
    turn.append(h('p', 'guess-big', `🎁 ${now}님 차례`),
      h('p', 'guess-sub', `${now}님 선물을 준 산타는 누구일까요?${tried.length ? ` (${tried.length + 1}번째)` : ''}`), names, go);
  } else { // 끝
    const left = g.order.filter(x => !ok(x)), end = g.done[g.done.length - 1], once = g.order.filter(x => ok(x) && g.tries[x].length === 1);
    turn.append(h('p', 'guess-big', left.length ? '🏁 끝!' : '🏁 모두 맞혔어요!'),
      h('p', 'guess-sub', left.length ? `🐢 끝까지 못 맞힌 사람: ${left.join(', ')}` : `🐢 끝까지 남은 사람: ${end} (${g.tries[end].length}번 만에)`));
    if (once.length) turn.append(h('p', 'guess-sub', `🎯 한 번에 맞힌 사람: ${once.join(', ')}`));
  }
  const table = h('table', 'guess-table'), head = h('tr');
  head.append(h('th', '', '이름'), h('th', '', '찍은 횟수'), h('th', '', '산타'));
  table.append(head);
  for (const r of guessTable(g.order, g.tries, santaOf)) {
    const tr = h('tr', r.ok ? 'ok' : '');
    tr.append(h('td', '', r.name), h('td', '', r.ok ? `${r.n}번 만에 ⭕` : `${r.n}번${over ? ' · 못 맞힘' : ''}`),
      h('td', '', r.ok || over ? `🎅 ${santaOf[r.name]}` : '?'));
    table.append(tr);
  }
  const btns = h('div', 'play-btns');
  if (!shared) btns.append(button('‹ 링크 화면', () => { location.hash = ''; }, 'btn'), button('🖥️ 다른 기기에서 하기', () => showGuessLink(code, cards), 'btn'));
  if (!over) btns.append(button('그만하고 모두 공개', () => {
    if (confirm('아직 못 맞힌 사람의 산타까지 모두 공개할까요?')) { prefs.set({ guess: { ...g, ended: true } }); last = null; render(); }
  }, 'btn'));
  btns.append(button('처음부터 다시', () => {
    if (confirm('기록을 지우고 순서를 새로 섞어 처음부터 할까요?')) { prefs.set({ guess: null }); render(); }
  }, 'btn'));
  panel.append(h('h2', '', `🕵️ 선물 주인 맞히기 · 추첨 #${code}`),
    h('p', 'hint', '선물을 한데 모아 두고, 차례가 된 사람이 ‘내 선물을 준 산타’를 찍어요. 맞히면 산타가 공개되고, 틀리면 다음 사람으로 넘어가요. 모두 맞힐 때까지 돌아요.'));
  if (shared) panel.append(h('p', 'hint', '📲 매칭한 기기에서 받은 맞히기 링크로 하고 있어요. 진행은 이 기기에 남아요.'));
  panel.append(order, turn, table, btns);
  return panel;
}
// 다른 기기(큰 화면 컴퓨터 등)에서 하기: 맞히기 링크를 복사·공유하거나 QR로. 정답이 다 들어 있어서 참가자에게 보이면 안 됨
function showGuessLink(code, cards) {
  const url = `${location.origin}${location.pathname}#guess:${encodeGuess(code, cards)}`, extra = [];
  extra.push(button('🔗 링크 복사', async () => {
    try { await navigator.clipboard.writeText(url); toast('맞히기 링크를 복사했어요'); } catch { prompt('맞히기 링크를 복사해 주세요', url); } // 복사가 안 되는 브라우저
  }, 'btn'));
  if (navigator.share) extra.push(button('공유', () => navigator.share({ title: '🕵️ 선물 주인 맞히기', url }).catch(() => {}), 'btn'));
  showQR(url, '🖥️ 다른 기기에서 하기', '진행할 기기(큰 화면 컴퓨터·태블릿)에서 이 링크를 열어요. 카메라가 있으면 QR을 찍고, 없으면 링크를 그 기기로 보내요(카톡 나에게 보내기 등). 링크에 누가 누구 산타인지 다 들어 있어서 참가자에게는 보여 주지 마세요.', ...extra);
}
function judge(g, name, santaOf) {
  const tries = { ...g.tries, [name]: [...(g.tries[name] || []), pick] }, ok = santaOf[name] === pick, at = nextGuesser(g.order, g.at, tries, santaOf);
  prefs.set({ guess: { ...g, tries, at: at < 0 ? g.at : at, done: ok ? [...g.done, name] : g.done } });
  last = { name, pick, ok };
  pick = null;
  if (ok) fanfare(); else buzz(60);
  render();
}

addEventListener('hashchange', render);
render();
