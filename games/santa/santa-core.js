'use strict';
// 시크릿 산타 계산 (화면 없음): santa.js(주최자) · me.js(개인 화면)가 쓰고, tests/santa.test.js 가 Node에서 확인

// 이름 목록: 쉼표·줄바꿈으로 나누고 앞뒤 공백 뺌. '#'으로 시작하는 줄은 연구실(묶음) 제목 → 그 아래 이름들의 group
// (여러 연구실이 같이 할 때 교수님마다 그 방 학생들 링크를 묶어 보내려고. 매칭은 묶음과 상관없이 전체를 섞음)
function parseRoster(text) {
  const out = [];
  let group = '';
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (t.startsWith('#')) { group = t.slice(1).trim(); continue; }
    for (const name of t.split(',').map(s => s.trim()).filter(Boolean)) out.push({ name, group });
  }
  return out;
}
const parseNames = v => parseRoster(v).map(p => p.name);
// 묶음별로 (처음 나온 순서): [{ group, people }]
function groupsOf(people) {
  const map = new Map();
  for (const p of people) { const g = p.group || ''; if (!map.has(g)) map.set(g, []); map.get(g).push(p); }
  return [...map].map(([group, list]) => ({ group, people: list }));
}
const groupLabel = g => g || '연구실 없음';
// 링크 나눠 줄 글: 머리 + 이름과 링크 (묶음이 여럿이면 [연구실]마다). linkOf(p) = 그 사람 개인 링크
function linksText(code, people, linkOf, title = '') {
  const groups = groupsOf(people), many = groups.length > 1 || groups[0]?.group;
  const lines = [`🎅 시크릿 산타 (추첨 #${code})${title ? ` · ${title}` : ''}`, '각자 자기 이름의 링크만 열어 보세요. 다른 사람 링크를 열면 그 사람 결과가 보여요.'];
  for (const g of groups) {
    if (many && !title) lines.push('', `[${groupLabel(g.group)}]`);
    for (const p of g.people) lines.push('', p.name, linkOf(p));
  }
  return lines.join('\n');
}
// 엑셀 줄: 머리(굵게) + 사람마다 [연구실,] 이름, 링크. 묶음이 없으면 연구실 열은 뺌
function linksRows(people, linkOf) {
  const grouped = people.some(p => p.group);
  return [{ s: 1, cells: grouped ? ['연구실', '이름', '링크'] : ['이름', '링크'] },
    ...people.map(p => ({ s: 0, cells: grouped ? [groupLabel(p.group), p.name, linkOf(p)] : [p.name, linkOf(p)] }))];
}
// 겹치는 이름 (띄어쓰기·대소문자만 달라도 같은 이름으로 봄) → 링크를 받는 사람이 헷갈리지 않게 매칭 전에 알려 줌
function dupNames(names) {
  const seen = new Set(), dup = new Set();
  for (const x of names) { const k = x.toLowerCase().replace(/\s+/g, ''); if (seen.has(k)) dup.add(x); seen.add(k); }
  return [...dup];
}

// 매칭: to[i] = i번이 선물할 사람 번호. 자기 자신은 안 뽑힘
// 섞어서 자기 자리에 남은 사람이 있으면 다시 섞기 (자기 자리가 없는 섞기는 모두 같은 확률, 평균 2.7번이면 끝남)
// 둘이 서로 뽑는 쌍(A→B, B→A)도 나올 수 있음
function matchSanta(n) {
  for (;;) {
    const to = cryptoShuffle([...Array(n).keys()]);
    if (to.every((t, i) => t !== i)) return to;
  }
}
// 추첨 번호: 다시 섞었을 때 예전 링크인지 알아보는 4글자 (헷갈리는 0·O·1·I는 뺌)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const drawCode = () => Array.from({ length: 4 }, () => CODE_CHARS[randInt(CODE_CHARS.length)]).join('');

// 위시리스트 id: 사람마다 하나. 주최자가 매칭할 때 만들어 링크에만 넣음 (본인 링크 w = 쓰기, 나를 뽑은 산타 링크 rw = 읽기)
// 이 id를 알아야 위시리스트를 읽고 쓸 수 있어서 길게 16글자. firestore.rules도 이 꼴만 받음
const WISH_ID = /^[A-HJ-NP-Z2-9]{16}$/;
const wishId = () => Array.from({ length: 16 }, () => CODE_CHARS[randInt(CODE_CHARS.length)]).join('');
const MAX_WISHES = 10, MAX_WISH_NAME = 60, MAX_WISH_LINK = 1000; // firestore.rules와 같은 수
// 위시 참고 링크: 쇼핑 앱 '공유 › 복사'처럼 글과 주소가 섞여 있으면 주소만 꺼내고, 'naver.me/abc'처럼 앞이 없으면 https:// 붙임
// 빈칸이면 '', 주소로 못 읽으면 null
function wishLink(text) {
  const s = text.trim();
  if (!s) return '';
  const found = s.match(/https?:\/\/\S+/i);
  const raw = found ? found[0] : /^[^\s/]+\.[^\s]+$/.test(s) ? `https://${s}` : null;
  try {
    const u = new URL(raw);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && u.href.length <= MAX_WISH_LINK ? u.href : null;
  } catch {
    return null;
  }
}

// 개인 링크의 # 뒤: { d: 추첨 번호, g: 선물하는 사람, r: 받는 사람, w: 내 위시리스트 id, rw: 받는 사람 위시리스트 id } → 글자를 섞어 base64url
// w·rw는 위시리스트가 생기기 전에 만든 링크엔 없음
// 암호화는 아니고 링크를 봐도 이름이 바로 읽히지 않게만 함. # 뒤는 서버로 안 가서 GitHub Pages 기록에도 안 남음
const MASK = 'toybox-santa';
// 값 → 글자를 섞은 base64url, 거꾸로 (개인 링크·맞히기 링크가 같이 씀). 못 풀면 null
function pack(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value)).map((b, i) => b ^ MASK.charCodeAt(i % MASK.length));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpack(code) {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c, i) => c.charCodeAt(0) ^ MASK.charCodeAt(i % MASK.length))));
  } catch {
    return null;
  }
}
const encodeCard = card => pack(card);
// 잘못된 링크면 null
function decodeCard(code) {
  const card = unpack(code), wishOk = v => v === undefined || (typeof v === 'string' && WISH_ID.test(v));
  return card && typeof card.g === 'string' && typeof card.r === 'string' && typeof card.d === 'string' && wishOk(card.w) && wishOk(card.rw) ? card : null;
}

// 맞히기 링크의 #guess: 뒤: { d: 추첨 번호, n: [이름…], t: [n[i]이 선물할 사람의 번호…] } → pack
// 매칭한 기기가 아닌 곳(큰 화면 컴퓨터 등)에서 선물 주인 맞히기를 하려고 씀. 누가 누구 산타인지 다 들어 있어서 참가자에겐 보이면 안 됨
function encodeGuess(code, cards) {
  const n = cards.map(c => c.g);
  return pack({ d: code, n, t: cards.map(c => n.indexOf(c.r)) });
}
// → { code, cards: [{ g: 준 사람, r: 받는 사람 }] }. 모두 한 번씩 주고받고 자기 자신은 안 뽑힌 매칭이 아니면 null
function decodeGuess(s) {
  const x = unpack(s);
  if (!x || typeof x.d !== 'string' || !Array.isArray(x.n) || !Array.isArray(x.t) || x.n.length < 3 || x.t.length !== x.n.length) return null;
  if (!x.n.every(v => typeof v === 'string' && v) || new Set(x.n).size !== x.n.length) return null;
  if (!x.t.every((v, i) => Number.isInteger(v) && v >= 0 && v < x.n.length && v !== i) || new Set(x.t).size !== x.t.length) return null;
  return { code: x.d, cards: x.n.map((g, i) => ({ g, r: x.n[x.t[i]] })) };
}

// ---------- 선물 주인 맞히기 (파티에서, 매칭한 기기나 맞히기 링크를 연 기기) ----------
// order = 맞히는 순서(이름들), tries = { 이름: [찍은 이름…] }, santaOf = { 받는 사람: 준 사람 }
// 맞힌 사람 = 찍은 이름 가운데 자기 산타가 있음
const santaOfDraw = cards => Object.fromEntries(cards.map(c => [c.r, c.g]));
const hasGuessed = (name, tries, santaOf) => (tries[name] || []).includes(santaOf[name]);
// 다음 차례: at 다음 사람부터 한 바퀴 돌며 아직 못 맞힌 사람의 자리. 모두 맞혔으면 -1
function nextGuesser(order, at, tries, santaOf) {
  for (let k = 1; k <= order.length; k++) {
    const i = (at + k) % order.length;
    if (!hasGuessed(order[i], tries, santaOf)) return i;
  }
  return -1;
}
// 찍을 수 있는 이름: 나 말고, 내가 이미 찍은 이름 말고, 다른 사람의 산타로 이미 밝혀진 사람 말고 (선물은 한 사람이 하나씩)
function guessChoices(name, order, tries, santaOf) {
  const known = new Set(order.filter(x => x !== name && hasGuessed(x, tries, santaOf)).map(x => santaOf[x]));
  return order.filter(x => x !== name && !(tries[name] || []).includes(x) && !known.has(x));
}
// 기록 표: 맞힌 사람은 적게 찍은 순, 못 맞힌 사람은 그 아래 많이 찍은 순. 같으면 맞히는 순서대로
function guessTable(order, tries, santaOf) {
  return order.map((name, i) => ({ name, i, n: (tries[name] || []).length, ok: hasGuessed(name, tries, santaOf) }))
    .sort((a, b) => (b.ok - a.ok) || (a.ok ? a.n - b.n : b.n - a.n) || a.i - b.i)
    .map(({ name, n, ok }) => ({ name, n, ok }));
}
