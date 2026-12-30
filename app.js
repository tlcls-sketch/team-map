import { World } from './world.js';
const $ = s => document.querySelector(s), panel = $('#panel'), body = $('#body'), cover = $('#cover');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KIND = { rice: '한식·밥', stew: '국물·찌개', noodle: '국수·면', bbq: '고기구이', chicken: '치킨·닭', bunsik: '분식', burger: '버거', pizza: '피자·양식', sushi: '회·일식', china: '중식', salad: '샐러드', cafe: '카페', bakery: '빵·디저트', fall: '폭포', beach: '바닷가', view: '전망', museum: '전시', park: '공원·정원', walk: '걷는 길', bridge: '다리', cable: '케이블카·레일바이크', lake: '호수', valley: '계곡·동굴', old: '옛 건물·유적', temple: '절' };
const PIC = { valley: 'fall', temple: 'old' }, pic = (k, s = 64) => `<img src="img/${PIC[k] || k}.webp" alt="" width="${s}" height="${s}" loading="lazy">`;
const svg = (d, w = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const I = { x: svg('M6 6l12 12M18 6L6 18', 3), h: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.500C5 15.600 2.500 12.200 2.500 8.700A4.900 4.900 0 0 1 12 6.700a4.900 4.900 0 0 1 9.500 2c0 3.500-2.500 6.900-9.500 11.800z"/></svg>', r: svg('M20 11a8 8 0 1 0-2.300 6.300M20 5v6h-6', 2.6), on: svg('M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11'), off: svg('M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16.500 9.500l5 5M21.500 9.500l-5 5'), plus: svg('M12 5v14M5 12h14', 2.8), minus: svg('M5 12h14', 2.8), aim: svg('M12 3v3M12 18v3M3 12h3M18 12h3M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z'), pin: svg('M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', 2.2), go: svg('M9 5l7 7-7 7', 2.8), me: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.600 3.400L3.300 10.500c-.8.300-.7 1.400.1 1.600l6.700 1.800 1.800 6.700c.2.800 1.300.9 1.600.1z"/></svg>' };

// ---------- state ----------
const S = { mode: 'pick', base: null, asking: false, draft: null, tight: false, full: false };
const P = { step: 'set', what: 'food', walk: 10, chain: 0, n: 7, four: [], out: [], who: 0, votes: [], pass: false, auto: 0, res: null, hand: [], demo: false, meh: false, sure: false };
const NOWM = (d => d.getHours() * 60 + d.getMinutes())(new Date()), GO = NOWM >= 480 && NOWM <= 1080 ? Math.ceil(NOWM / 10) * 10 + 10 : 14 * 60;
const F = { what: 'all', max: 20, src: 'all', sel: null, more: 0 };
const T = { by: 't', start: GO, end: Math.min(1320, GO + 210), kind: 'all', sel: null, more: 0 };
const isMe = b => /^\*me/.test(b?.key || '');
let saved = [], recent = [], ballot = { no: [], yes: null };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, read = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
saved = read('team-map-v2'); recent = read('team-map-from').filter(r => !isMe(r));
const keep = () => store('team-map-v2', saved) || toast('이 브라우저에는 저장할 수 없어요');
// the start and an unfinished round survive a reload on this phone; the round is dropped as soon as it is decided
const NOW = 'team-map-now'; let hush = true; const snap = () => { if (hush) return; try { sessionStorage.setItem(NOW, JSON.stringify({ base: S.base, P: { step: P.step === 'mine' ? 'set' : P.step, what: P.what, walk: P.walk, chain: P.chain, n: P.n, four: P.four, who: P.who, ballot, alt: P.alt, votes: P.votes, pass: P.pass, own: P.own, wide: P.wide, res: P.res, demo: P.demo, hand: P.hand, meh: P.meh }, T: { by: T.by, start: T.start, end: T.end, kind: T.kind, sel: T.sel }, F: { what: F.what, max: F.max, src: F.src, sel: F.sel } })); if (!isMe(S.base)) localStorage.setItem('team-map-last', JSON.stringify({ at: Date.now(), base: S.base, n: P.n })); } catch { } };
const load = () => { try { const a = JSON.parse(sessionStorage.getItem(NOW) || 'null'); if (a?.base) return a; const b = JSON.parse(localStorage.getItem('team-map-last') || 'null'); if (b?.base && Date.now() - b.at < 18 * 36e5) return { base: b.base, P: { n: b.n } }; } catch { } return null; };
const idOf = p => `${p.n}@${p.lo.toFixed(4)},${p.la.toFixed(4)}`, hit = p => saved.find(s => s.id === idOf(p));

// ---------- sound (Kenney, CC0) ----------
let sound = true, sea; const AU = {};
const play = (n, v = .5) => { if (!sound) return; try { const a = AU[n] ??= new Audio(`snd/${n}.mp3`); a.currentTime = 0; a.volume = v; a.play().catch(() => { }); } catch { } };
const waves = () => { const want = sound && S.mode === 'trip' && !!S.base; if (want && !sea) { sea = new Audio('snd/sea.mp3'); sea.loop = true; sea.volume = .12; } if (sea) want ? sea.play().catch(() => { }) : sea.pause(); };
const drawSound = () => { $('#sound').innerHTML = sound ? I.on : I.off; $('#sound').setAttribute('aria-pressed', sound); };
$('#sound').onclick = () => { sound = !sound; drawSound(); waves(); play('tick'); }; drawSound(); document.querySelectorAll('#zoom button').forEach((b, i) => b.innerHTML = [I.me, I.plus, I.minus, I.aim][i]);
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); };
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('복사했어요. 단톡방에 붙여 넣으세요'); play('yes', .4); } catch { const o = $('#copybox'); if (o) o.remove(); const b = document.createElement('textarea'); b.id = 'copybox'; b.readOnly = true; b.value = t; b.rows = Math.min(6, t.split('\n').length + 1); b.setAttribute('aria-label', '복사할 글'); const g = body.querySelector('[data-act=share],[data-act=ask]'); g ? g.after(b) : body.prepend(b); b.focus(); b.select(); toast('글을 길게 눌러 복사하세요'); } };

// ---------- time and light ----------
const hm = m => { const h = Math.floor(m / 60), q = Math.round(m % 60); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${q ? ` ${q}분` : ''}`; };
function sunset(lat, lon) { // NOAA approximation, Korean time
  const d = new Date(), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1 + .25), R = Math.PI / 180;
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * R) / (Math.cos(lat * R) * Math.cos(de)) - Math.tan(lat * R) * Math.tan(de)) / R; return Math.round(720 - 4 * (lon - ha) - eq + 540);
}
const dusk = () => sunset(S.base.la, S.base.lo);

// ---------- map and data ----------
let map, got = 0, STARTS = []; const bar = (n, m) => { got = Math.min(1, got + n); $('#bar').style.width = got * 100 + '%'; if (m) $('#loadmsg').textContent = m; };
const D = {}; // results around the present start: e = food within walking distance, w / t = sights on foot / by taxi
let turn = 0; async function need(k) {
  if (k === 'f') k = 't'; if (D[k]) return D[k]; const me = turn, b = S.base, out = { '역·터미널': 230, '경기장': 170, '명소': 150, '학교': 150 }[b.t] || 90; const r = k === 'e' ? await map.crew.run('walk', { lo: b.lo, la: b.la, max: 15, out }) : await map.crew.run('drive', { lo: b.lo, la: b.la, by: k, max: k === 'r' ? 10 : 60, out }); if (me !== turn) return null; return D[k] = r;
}
const norm = s => s.replace(/[\s·()]/g, '').toLowerCase(), RANK = { '경기장': 0, '역·터미널': 1, '동네': 2, '학교': 3, '명소': 2.5, '숙소': 4 };
const ALSO = { 울릉도: '울릉읍', 거제도: '거제시', 백령도: '백령면', 제주도: '제주시', 강화도: '강화읍', 남해도: '남해읍', 진도: '진도읍', 완도: '완도읍', 흑산도: '흑산면', 우도: '우도면', 추자도: '추자면', 경포대: '경포호', 잠실종합운동장: '종합운동장역', 올림픽주경기장: '종합운동장역', 서귀포월드컵경기장: '제주월드컵경기장', 예천스타디움: '예천공설운동장', 상암월드컵경기장: '서울월드컵경기장', 상암경기장: '서울월드컵경기장', 문학경기장: '인천문학경기장' }, FULL = { '강남': '강남역', '홍대': '홍대입구역' };
const jamo = s => { const o = []; for (const c of s) { const k = c.charCodeAt(0) - 44032; k >= 0 && k < 11172 ? o.push(k / 588 | 0, 100 + (k % 588 / 28 | 0), 200 + k % 28) : o.push(c); } return o; }, gapOf = (a, b, lim) => { let p = b.map((_, i) => i + 1); p.unshift(0); for (let i = 0; i < a.length; i++) { const r = [i + 1]; let m = i + 1; for (let j = 0; j < b.length; j++) { const v = Math.min(r[j] + 1, p[j + 1] + 1, p[j] + (a[i] === b[j] ? 0 : 1)); r.push(v); if (v < m) m = v; } if (m > lim) return 99; p = r; } return p[b.length]; };
let near2 = false; function search(q) {
  q = q.trim(); near2 = false; const w = q.split(/\s+/).map(norm).filter(Boolean); if (!w.length) return []; const all = norm(q), al = norm(ALSO[all] || FULL[all] || ''), one = new Set(), uniq = L => L.filter(({ s }) => { const k = s.n + '|' + s.w + '|' + s.t; return !one.has(k) && one.add(k); }).slice(0, 12).map(o => o.s);
  const L = STARTS.map(s => { const a = s.z; if (al && a === al) return { s, r: -12 }; if (!w.every(t => a.includes(t) || s.zs.includes(t) || s.zw.includes(t)) || !w.some(t => a.includes(t) || s.zs.includes(t)) && w.length < 2 && !s.zw.includes(w[0])) return null; return { s, r: (a === all + '시' || a === all + '군' ? -8.6 : a === all ? -7.6 : s.zs === all ? -7.6 : a.startsWith(all) || s.zs.startsWith(all) ? -5 : a.includes(all) ? -2 : a.includes(w[w.length - 1]) ? 0 : 6) + RANK[s.t] * .8 + a.length * .06 }; }).filter(Boolean).sort((a, b) => a.r - b.r); if (L.length || all.length < 3) return uniq(L);
  // "여수 종합운동장": the ground there may go by another name, so show the grounds of that town
  const gm = all.match(/^(.{2,}?)[시군]?(시민|종합|공설|공공|육상)*(운동장|경기장|스타디움)$/); if (gm) { const G = STARTS.filter(s => s.t === '경기장' && (s.zw.includes(gm[1]) || s.z.includes(gm[1]))); if (G.length) { near2 = true; return uniq(G.map(s => ({ s, r: /종합|공설|시민|스타디움|주경기장|월드컵|육상/.test(s.n) ? 0 : 1 })).sort((a, b) => a.r - b.r)); } const H = STARTS.filter(s => (s.t === '동네' || s.t === '역·터미널') && s.z.startsWith(gm[1])).sort((a, b) => RANK[b.t] - RANK[a.t] || a.z.length - b.z.length).slice(0, 5); if (H.length) { near2 = true; return uniq(H.map(s => ({ s }))); } }
  const j = jamo(all), lim = all.length > 4 ? 3 : 2; near2 = true; return uniq(STARTS.filter(s => Math.abs(s.z.length - all.length) < 2).map(s => ({ s, r: gapOf(j, jamo(s.z), lim) + RANK[s.t] * .1 })).filter(o => o.r <= lim + .5).sort((a, b) => a.r - b.r)).slice(0, 5);
}
const nearest = (lo, la) => { let b = null, bd = 1e9; for (const s of STARTS) { const d = Math.hypot((s.lo - lo) * 89, (s.la - la) * 111) + (s.t === '동네' ? .15 : s.t === '숙소' ? .25 : s.t === '명소' ? .2 : 0); if (d < bd) { bd = d; b = s; } } return { s: b, d: bd }; };
const townNear = b => { let r = null, bd = 60; for (const s of STARTS) { if (!s.f || s.t === '경기장' || s.t === '숙소' || s.t === '명소' || s.key === b.key) continue; const d = Math.hypot((s.lo - b.lo) * 89, (s.la - b.la) * 111); if (d > 1 && d < bd) { bd = d; r = s; } } return r && { s: r, d: bd }; };
const mapUrl = p => 'https://map.kakao.com/link/map/' + encodeURIComponent(p.n) + `,${p.la.toFixed(6)},${p.lo.toFixed(6)}`, toUrl = p => 'https://map.kakao.com/link/to/' + encodeURIComponent(p.n) + `,${p.la.toFixed(6)},${p.lo.toFixed(6)}`, nav = p => 'https://map.naver.com/p/search/' + encodeURIComponent((p.w ? p.w.split(' ').pop() + ' ' : S.base ? S.base.w.split(' ').pop() + ' ' : '') + p.n);
const links = p => `<div class="links"><a class="lite main" href="${toUrl(p)}" target="_blank" rel="noopener">길찾기</a><a class="lite" href="${mapUrl(p)}" target="_blank" rel="noopener">카카오맵</a><a class="lite" href="${nav(p)}" target="_blank" rel="noopener">네이버 지도</a></div>`;
// what the shop runs itself (i: Instagram, b: blog) and the government's list of long-standing shops (h)
const gem = p => { const o = p._g ??= Object.fromEntries((p.g || '').split(' ').filter(Boolean).map(t => t.includes(':') ? [t[0], t.slice(2)] : [t, 1])); return o; }, isGem = p => { const g = gem(p); return !!(g.i || g.b || g.h); };
const tags = p => { const g = gem(p); return `${g.h ? '<i class="tag old">백년가게</i>' : ''}${g.i ? '<i class="tag ig">인스타</i>' : ''}${g.b ? '<i class="tag bl">블로그</i>' : ''}`; };
const blogUrl = q => 'https://search.naver.com/search.naver?ssc=tab.blog.all&query=' + encodeURIComponent(q), tagUrl = q => 'https://www.instagram.com/explore/tags/' + encodeURIComponent(q.replace(/[^0-9A-Za-z가-힣_]/g, '')) + '/';
const gu = p => (p.w || S.base?.w || '').split(' ').pop(), dong = () => { const n = S.base.n.replace(/ 근처$/, '').replace(/\(.*?\)/g, ''); return isMe(S.base) ? S.base.spot || gu(S.base) : n; };
const social = p => { const g = gem(p); return `<div class="soc">${g.i ? `<a class="lite ig" href="https://www.instagram.com/${encodeURIComponent(g.i)}/" target="_blank" rel="noopener">가게 인스타그램 보기</a>` : `<a class="lite" href="${tagUrl(p.n)}" target="_blank" rel="noopener">인스타에서 찾기</a>`}${g.b ? `<a class="lite bl" href="https://blog.naver.com/${encodeURIComponent(g.b)}" target="_blank" rel="noopener">가게 블로그 보기</a>` : ''}<a class="lite" href="${blogUrl(gu(p) + ' ' + p.n)}" target="_blank" rel="noopener">블로그 후기 읽기</a></div>`; };
const seg = (key, val, opts) => `<div class="seg">${opts.map(([v, t]) => `<button type="button" data-seg="${key}" data-v="${v}" aria-pressed="${v == val}">${t}</button>`).join('')}</div>`;
const from = () => `<button class="from" type="button" data-act="ask0" aria-label="출발하는 곳 바꾸기. 지금은 ${esc(S.base.n)}">${I.pin}<span><b>${esc(S.base.n)}</b><small>${esc(S.base.w)}</small></span><em>바꾸기</em></button>`;
const src = `<details><summary>자료와 한계</summary><p>가게와 명소는 공개 자료라 문을 닫았거나 위치가 다를 수 있어요. 가기 전에 지도 앱에서 확인하세요. 이동 시간은 실제 도로 길이로 계산한 어림값이고 신호와 막힘은 들어 있지 않아요. 저장한 곳은 이 폰에만 남아요.</p><p>‘인스타’와 ‘블로그’ 표시는 가게가 직접 운영하는 계정이 공개 자료에 올라 있다는 뜻이에요. 후기 수나 인기 순위가 아니니 후기 버튼으로 확인하세요. ‘백년가게’는 오래 이어 온 가게로 정부가 지정한 곳이에요. 프랜차이즈는 상표와 같은 이름의 지점 수로 걸러서 일부는 남아 있을 수 있어요.</p><p>건물의 자리와 모양은 실제 윤곽이에요. 높이는 자료가 있는 건물만 실제 값이고 나머지는 주변 건물로 어림했어요. 벽과 지붕의 무늬, 나무의 자리는 실제 사진이 아니에요.</p><p>지도: Overture Maps Foundation, © OpenStreetMap contributors. 위성사진: ESA WorldCover Sentinel-2 2021(Copernicus 자료를 가공). 땅 높이: Terrain Tiles(Mapzen, AWS). 백년가게: 소상공인시장진흥공단(공공데이터포털). 효과음: Kenney(CC0). 건물 무늬와 음식 모형: Blender로 직접 제작.</p><p>버전 12.30-4</p></details>`;
const tel = t => { const d = String(t || '').replace(/\D/g, ''); return d.length < 8 ? t : d.startsWith('02') ? d.replace(/^(02)(\d{3,4})(\d{4})$/, '$1-$2-$3') : d.length === 8 ? d.replace(/(\d{4})(\d{4})/, '$1-$2') : d.replace(/^(\d{3,4}?)(\d{3,4})(\d{4})$/, '$1-$2-$3'); }, adr = a => /[A-Za-z]{4}/.test(a || '') ? '' : String(a || '').replace(/[,\s]*(KR|대한민국)$/, '').replace(/^\d{5}\s+/, '').trim();
const mins = m => Math.max(1, Math.round(m));

// ================= 출발하는 곳 =================
const MEET = ['목포종합경기장', '김천종합운동장', '정선공설운동장', '익산종합운동장', '보은공설운동장', '고성종합운동장', '대구스타디움', '인천문학경기장', '충주종합운동장', '강창학종합경기장', '제천종합운동장', '진남종합운동장'];
const ask = () => {
  const row = s => `<button class="from" type="button" data-act="base" data-n="${esc(s.key)}">${I.pin}<span><b>${esc(s.n)}</b><small>${esc([s.w, s.t].filter(Boolean).join(', '))}</small></span>${I.go}</button>`; const d = S.draft;
  return `<h1>어디서 출발해요?</h1>${d ? '' : `<button class="from mine" type="button" data-act="here">${I.me}<span><b>내 위치에서 출발하기</b><small>지금 있는 곳을 찾아요</small></span>${I.go}</button>`}${d ? `<div class="big"><b>${esc(d.n)}</b><p class="sub">${esc(d.w)}</p></div><button class="go" type="button" data-act="base" data-n="${esc(d.key)}" style="margin:0 0 14px">여기서 출발하기</button>` : ''}
  <input type="search" id="from" placeholder="동네, 역, 경기장, 숙소, 명소 이름" autocomplete="off" aria-label="출발하는 곳 찾기"><div id="hits"></div>
  <div id="more"><p class="sub" style="margin:10px 2px 0">지도를 눌러서 고를 수도 있어요.</p>${recent.length ? `<h2>최근에 쓴 곳</h2>${recent.slice(0, 4).map(row).join('')}` : ''}<h2>전국 경기장에서 시작하기</h2><div class="wrap">${MEET.map(n => STARTS.find(s => s.n === n && s.t === '경기장')).filter(Boolean).map(s => `<button class="chip" type="button" data-act="base" data-n="${esc(s.key)}">${esc(s.n.replace(/(종합|공설)(운동장|경기장)$/, ' $1$2'))}</button>`).join('')}</div></div>${S.base ? '<div class="row mid"><button class="txt" type="button" data-act="cancel">그대로 두기</button></div>' : src}`;
};
const hitsHtml = q => { const h = search(q); return (near2 && h.length ? '<p class="sub" style="padding:8px 4px 2px">혹시 이곳인가요?</p>' : '') + h.map(s => `<button class="from" type="button" data-act="base" data-n="${esc(s.key)}">${I.pin}<span><b>${esc(s.n)}</b><small>${esc(s.w)}, ${esc(s.t)}</small></span>${I.go}</button>`).join('') || (q.trim() ? '<p class="sub" style="padding:10px 4px">찾는 이름이 없어요. 가까운 역이나 동네 이름으로 찾거나 지도를 눌러 보세요.</p>' : ''); };
async function setBase(s) {
  S.base = { n: s.n, lo: s.lo, la: s.la, w: s.w, t: s.t, key: s.key, spot: s.spot }; S.asking = false; seekFor = ''; if (S.locating) { S.locating = false; S.tight = false; bar2(); } S.draft = null; turn++; for (const k in D) delete D[k]; if (!isMe(s)) { recent = [S.base, ...recent.filter(r => r.key !== s.key)].slice(0, 6); store('team-map-from', recent); } W.key = null; F.sel = null; F.more = 0; if (F.wide) { F.max = 20; F.wide = false; } P.step = 'set'; P.four = []; P.out = []; P.votes = []; P.res = null; P.pass = false; P.walk = 10; P.own = P.wide = false; P.hand = []; P.demo = P.meh = P.sure = false; T.sel = null; T.more = 0; map.clearRoute(); map.setReach(null); map.setPins([basePin()]); play('place2', .6); draw(); waves();
  const land = map.fly({ lo: s.lo, la: s.la, d: S.mode === 'pick' ? 1500 : S.mode === 'find' ? 6000 : 16000, az: -.3, pol: S.mode === 'pick' ? .85 : .7 }, 2.4); await enter(land);
}
const basePin = () => ({ id: '@', lo: S.base.lo, la: S.base.la, z: 9, cls: 'base', html: `<b>${esc(S.base.n)}</b>` });
const pin = (p, big, no) => ({ id: idOf(p), lo: p.lo, la: p.la, z: big ? 5 : 1, cls: big ? 'big' : '', html: `${no ? `<em class="num">${no}</em>` : ''}${pic(p.k, 36)}<b>${esc(p.n)}</b>` });
async function enter(after) { // fetch what the present tab needs, then show it
  const k = kk(), me = turn; if (!D[k]) { draw(); try { await need(k); } catch (e) { console.error(e); if (me === turn) { body.innerHTML = `<h1>자료를 불러오지 못했어요</h1><p class="sub">연결을 확인한 뒤 다시 눌러 주세요.</p><button class="go" type="button" data-act="retry">다시 불러오기</button>`; pad(); } return; } } if (me !== turn || k !== kk() || S.asking) return;
  // out of town there may be nothing to walk to: widen by itself, once per start
  if (S.mode === 'pick' && !P.own && !P.four.length && !far() && pool().length < 4) { P.walk = P.walk === 10 && eats().filter(p => isCafe(p) === (P.what === 'cafe')).length >= 4 ? 15 : 99; P.wide = true; if (far()) return enter(after); }
  if (S.mode === 'find' && !F.own && F.src === 'all') for (const n of [10, 20, 40]) if (n > F.max && finds().length < 6) { const was = F.max; F.max = n; F.wide = true; if (!was) return enter(after); }
  if (S.mode === 'pick' && !P.four.length) deal(); draw(); await after; if (me !== turn || S.asking) return; S.mode === 'pick' ? (P.step === 'res' ? reveal(false) : pickMap()) : S.mode === 'find' ? findMap() : tripMap();
}
const kk = () => S.mode === 'pick' ? pk() : S.mode === 'find' ? F.max ? 't' : 'e' : T.by;

// ================= 한 곳 정하기 =================
const far = () => P.walk === 99, pk = () => far() ? 'r' : 'e';
const isCafe = p => p.k === 'cafe' || p.k === 'bakery', eats = () => D[pk()]?.places || [];
const pool = () => { const a = eats().filter(p => isCafe(p) === (P.what === 'cafe') && p.m <= P.walk), o = a.filter(p => !p.c); return P.chain || o.length < 2 ? a : o; }, byId = id => eats().find(p => idOf(p) === id), four = () => P.four.map(byId).filter(Boolean);
const brand = p => p.n.replace(/\([^)]*\)/g, '').split(/\s+/).map(norm).filter(Boolean), alike = (p, q) => { const a = brand(p), b = brand(q), x = a.join(''), y = b.join(''); if (x.slice(0, 3) === y.slice(0, 3) && x.length > 2 || x.length > 2 && y.includes(x) || y.length > 2 && x.includes(y)) return true; return a.some(t => b.some(u => t.length > 1 && u.length > 1 && !/(점|역|동|시장)$/.test(t) && (t === u || t.length > 2 && u.endsWith(t) || u.length > 2 && t.endsWith(u)))); };
function deal(slot) {
  const all = pool(), now = slot == null ? null : P.four[slot], have = slot == null ? [] : P.four.filter((_, i) => i !== slot), full = p => hit(p)?.seat === 'n', used = new Set([...have, ...P.out, now]); let rest = all.filter(p => !used.has(idOf(p))); if (rest.length < (slot == null ? 4 : 1)) { P.out = []; rest = all.filter(p => !have.includes(idOf(p)) && idOf(p) !== now); }
  const got = have.map(byId).filter(Boolean), kinds = new Set(got.map(p => p.k)), take = () => {
    const ok = rest.filter(p => !full(p)), base = ok.length ? ok : rest, far1 = base.filter(p => !got.some(q => alike(p, q))), c = far1.length ? far1 : base, tm = c.filter(p => hit(p)?.again), gm = P.chain ? [] : c.filter(isGem), a = gm.length && Math.random() < .8 ? gm : c, fresh = a.filter(p => !kinds.has(p.k)), src = tm.length ? tm : P.what === 'food' && fresh.length ? fresh : a; if (!src.length) return null; const p = src[Math.floor(Math.random() * src.length)]; rest = rest.filter(q => q !== p); got.push(p); kinds.add(p.k); return idOf(p);
  };
  if (slot == null) P.four = [take(), take(), take(), take()].filter(Boolean); else { const n = take(); if (n) { P.out.push(now); P.four[slot] = n; P.hand = P.hand.filter(h => h !== now); } else toast('이 거리 안에는 더 없어요. 걷는 시간을 늘려 보세요'); }
}
function pickMap(fit = true) { const f = four(); map.light(5); map.setReach(D[pk()], far() ? 10 : P.walk); map.setPins([basePin(), ...f.map((p, i) => pin(p, true, i + 1))]); if (fit) map.frame([S.base, ...f], { az: -.3, pol: .82, min: 420, max: far() ? 9000 : 3600 }); }
function decide() { const c = four().map((p, i) => ({ id: idOf(p), no: P.votes.filter(v => v.no.includes(i)).length, yes: P.votes.filter(v => v.yes === i).length, m: p.m })).sort((a, b) => a.no - b.no || b.yes - a.yes || a.m - b.m); P.meh = c[0].no > 0; P.alt = false; P.res = [c[0].id, c[1]?.id]; P.votes = []; P.step = 'res'; P.pass = false; draw(); reveal(); }
let rv = 0; async function reveal(show = true) {
  const me = ++rv, p = byId(P.res[0]), ok = () => me === rv && P.step === 'res' && S.mode === 'pick' && !S.asking; if (!p) return; map.setPins([basePin(), pin(p, true)]); map.setReach(null); const path = wayTo(p, pk()).then(w => w?.path || []);
  if (show) { play('hop', .4); await map.fly({ lo: p.lo, la: p.la, d: 260, az: map.v.az + .9, pol: 1.0 }, 1.9); if (!ok()) return; play('win', .6); burst(); await new Promise(r => setTimeout(r, map.still ? 0 : 1500)); if (!ok()) return; }
  const r = await path; if (!ok()) return; map.setRoute(r, '#ff4a2b'); map.frame([org(), p, ...r.map(([lo, la]) => ({ lo, la }))], { az: -.25, pol: .8, min: 330, max: far() ? 9000 : 3600, sec: 1.8 });
}
function burst() { if (map.still) return; const b = document.createElement('div'); b.className = 'burst'; b.style.left = (map.w + map.pad.l) / 2 + 'px'; b.style.top = (map.h - map.pad.b) / 2 + 'px'; b.innerHTML = Array.from({ length: 26 }, (_, i) => `<i style="--a:${i * 13.8 + Math.random() * 9}deg;--r:${90 + Math.random() * 110}px;--c:${['#e8402a', '#fff', '#ffc53a', '#12796d'][i % 4]};--s:${6 + Math.random() * 8}px"></i>`).join(''); document.body.append(b); setTimeout(() => b.remove(), 1300); }
const by = p => `${far() ? '택시' : '걸어서'} ${mins(p.m)}분`, info = p => `${KIND[p.k]}, ${by(p)}`;
const viewPick = {
  wait: () => `<h1>오늘 어디서 먹을까요?</h1>${from()}<div class="skel"></div><div class="skel"></div><div class="skel"></div><p class="sub">걸어갈 수 있는 가게를 실제 길로 재는 중이에요.</p>`,
  set() {
    const f = four(), n = pool().length, tn = n < 4 && far() ? townNear(S.base) : null;
    return `<h1>오늘 어디서 먹을까요?</h1>${from()}<div class="stack">${seg('what', P.what, [['food', '밥'], ['cafe', '카페']])}${seg('walk', P.walk, [[5, '걸어서 5분'], [10, '10분'], [15, '15분'], [99, '택시 10분']])}${seg('chain', P.chain, [[0, '숨은 가게 먼저'], [1, '프랜차이즈도']])}</div>
    ${P.wide ? `<p class="sub" style="margin:10px 2px 0">걸어갈 만한 곳이 적어서 ${far() ? '택시로 10분 안까지' : '15분까지'} 넓혔어요.</p>` : ''}<h2>${n ? `${far() ? '택시로 10' : `걸어서 ${P.walk}`}분 안 ${n}곳 가운데 ${f.length}곳` : `${far() ? '택시로 10' : `걸어서 ${P.walk}`}분 안`}</h2>${tn ? `<button class="from town" type="button" data-act="base" data-n="${esc(tn.s.key)}">${I.pin}<span><b>${esc(tn.s.n)}에서 찾기</b><small>가게가 많은 가까운 동네, 직선으로 ${Math.round(tn.d)}km</small></span>${I.go}</button>` : ''}${f.map((p, i) => `<div class="card">${pic(p.k)}<em class="num">${i + 1}</em><div><b>${esc(p.n)}</b><span>${P.hand.includes(idOf(p)) ? '<i class="tag">직접 넣음</i>' : ''}${hit(p)?.again ? '<i class="tag">저장</i>' : ''}${hit(p)?.seat === 'n' ? '<i class="tag warn">지난번 못 앉음</i>' : ''}${tags(p)}${info(p)}</span></div><button class="ic" type="button" data-act="swap" data-i="${i}" aria-label="${esc(p.n)} 대신 다른 곳">${I.r}</button></div>`).join('') || `<p class="sub">자료에 있는 ${P.what === 'food' ? '밥집' : '카페'}이 없어요. ${far() ? '' : '택시로 바꾸거나 '}출발하는 곳을 가까운 읍내나 역으로 바꿔 보세요.</p>`}
    ${n ? `<input type="search" id="find" placeholder="가고 싶은 가게 이름으로 넣기" autocomplete="off" aria-label="가게 이름으로 후보 넣기"><div id="found"></div>` : ''}
    <div class="row mid"><button class="txt" type="button" data-act="mine">내가 저장한 곳 보기</button>${f.length > 1 ? '<button class="txt" type="button" data-act="demo">혼자 연습해 보기</button>' : ''}</div>${src}${f.length > 1 ? `<div class="dock"><div class="cnt" role="group" aria-label="같이 먹는 사람 ${P.n}명"><button type="button" data-act="less" aria-label="한 명 빼기">${I.minus}</button><b>${P.n}명</b><button type="button" data-act="add" aria-label="한 명 더하기">${I.plus}</button></div><button class="go" type="button" data-act="start">몰래 고르기 시작</button></div>` : ''}`;
  },
  vote: () => `<div class="who" aria-hidden="true">${Array.from({ length: P.n }, (_, i) => `<i class="${i <= P.who ? 'on' : ''}"></i>`).join('')}</div><h1>${P.demo ? '연습: 싫은 곳은요?' : `${P.who + 1}번째 사람, 싫은 곳은요?`}</h1><p class="sub" style="margin:-8px 0 10px">싫은 곳은 2곳까지, 가고 싶은 곳은 1곳. 누가 골랐는지는 안 보여요.</p>
    ${four().map((p, i) => { const n = ballot.no.includes(i), y = ballot.yes === i; return `<div class="card v ${n ? 'n' : y ? 'y' : ''}">${pic(p.k, 48)}<em class="num">${i + 1}</em><div><b>${esc(p.n)}</b><span>${info(p)}</span></div><div class="votes"><button class="vote no" type="button" data-act="no" data-i="${i}" aria-pressed="${n}" aria-label="${esc(p.n)} 싫어요">${I.x}싫어요</button><button class="vote yes" type="button" data-act="yes" data-i="${i}" aria-pressed="${y}" aria-label="${esc(p.n)} 가고 싶어요">${I.h}좋아요</button></div></div>`; }).join('')}
    <div class="dock"><button class="go" type="button" data-act="done">${ballot.no.length || ballot.yes != null ? '다 골랐어요' : '다 괜찮아요'}</button></div><div class="row mid"><button class="txt" type="button" data-act="quit">${P.sure ? '한 번 더 누르면 고른 것을 지우고 돌아가요' : '처음으로'}</button></div>`,
  res() {
    const [a, b] = P.res.map(byId), s = hit(a);
    return `<div class="hero">${pic(a.k, 112)}<div><h1>${esc(a.n)}</h1><p class="sub">${info(a)}</p></div></div>${P.demo ? '<p class="sub">연습이라 나머지 사람은 아무렇게나 고른 결과예요.</p>' : ''}${P.alt ? '<p class="sub">처음 정한 곳에 못 갈 때를 위한 두 번째 곳이에요.</p>' : P.meh ? '<p class="sub">모두가 괜찮은 곳은 없었어요. 싫다는 사람이 가장 적은 곳이에요.</p>' : ''}${a.p || a.a ? `<p style="margin-top:6px">${[a.p && `전화 <a href="tel:${esc(a.p)}" class="tel">${esc(tel(a.p))}</a>`, esc(adr(a.a))].filter(Boolean).join('<br>')}</p>` : ''}${social(a)}${wayHtml(a)}${links(a)}<button class="go" type="button" data-act="share">단톡방에 보낼 글 복사</button>
    ${b ? `<h2>${P.alt ? '처음 정한 곳' : '문 닫았으면 여기로'}</h2><button class="card" type="button" data-act="backup">${pic(b.k)}<div><b>${esc(b.n)}</b><span>${info(b)}</span></div></button>` : ''}<h2>다녀온 뒤 한 번만</h2><div class="row two"><button class="lite" type="button" data-act="again" aria-pressed="${!!s?.again}">${s?.again ? '내 지도에 저장됨' : '또 갈래요'}</button>${seg('seat', s?.seat ?? '', [['y', '다 앉음'], ['n', '못 앉음']])}</div><div class="row mid"><button class="txt" type="button" data-act="reset">후보 새로 뽑기</button></div>`;
  },
  mine() { const row = s => `<div class="card two">${pic(s.k)}<div><b>${esc(s.n)}</b><span>${[esc(s.w), s.seat === 'y' && '다 같이 앉음', s.seat === 'n' && '다 같이 못 앉음'].filter(Boolean).join(', ')}</span></div><a class="ic" href="${mapUrl(s)}" target="_blank" rel="noopener" aria-label="${esc(s.n)} 지도에서 보기">${I.pin}</a><button class="ic" type="button" data-act="drop" data-n="${esc(s.id)}" aria-label="${esc(s.n)} 지우기">${I.x}</button></div>`, t = saved.filter(s => s.again), u = saved.filter(s => !s.again && !s.meh && s.seat === 'n'); return `<h1>내가 저장한 곳</h1>${t.map(row).join('') || '<p class="sub">아직 없어요. 한 곳을 정한 뒤 ‘또 갈래요’를 누르면 여기에 쌓이고, 근처에서 다시 정할 때 후보로 먼저 나와요.</p>'}${u.length ? `<h2>다 같이 못 앉은 곳</h2><p class="sub">후보를 뽑을 때 맨 뒤로 보내요.</p>${u.map(row).join('')}` : ''}<button class="go" type="button" data-act="back">돌아가기</button>`; }
};

// ================= 반나절 지도 =================
const FILT = [['all', '전체'], ['sea', '바다'], ['cafe', '물가 카페'], ['view', '전망'], ['green', '걷기·자연'], ['museum', '전시'], ['old', '옛 동네']], IN = { sea: ['beach', 'bridge'], view: ['view', 'cable'], museum: ['museum'], green: ['park', 'walk', 'fall', 'lake', 'valley'], cafe: ['cafe'], old: ['old', 'temple'] };
const WT = { beach: .30, fall: .34, view: .30, bridge: .28, walk: .26, cable: .24, lake: .16, valley: .16, cafe: .14, museum: .1, old: .06, park: .04, temple: 0 }, LATE = new Set(['bridge', 'fall', 'valley', 'walk', 'lake', 'park', 'old', 'temple']);
const stay = p => T.end - T.start - 2 * p.m - 30, leave = p => Math.floor((T.end - 30 - p.m) / 10) * 10, easy = p => stay(p) >= 90, shut = p => { const at = T.start + p.m; return (['museum', 'cable', 'temple'].includes(p.k) || p.k === 'old' && !/마을|거리|골목/.test(p.n) || /식물원|수목원|정원|동물원|랜드|월드|농원|온실|동굴/.test(p.n)) && (at > 990 || at < 510) || p.k === 'cafe' && (at > 1200 || at < 540); }, night = p => LATE.has(p.k) && T.start + p.m > dusk() - 15, sights = () => (D[T.by]?.places || []).filter(p => !gem(p).x), want = p => T.kind === 'all' || IN[T.kind].includes(p.k);
const score = p => { const s = hit(p); return (s?.again ? 5 : 0) - (s?.meh || s?.known ? 9 : 0) + Math.min(1, stay(p) / 170) * .5 + WT[p.k] + (p.d ? .05 : 0) + (p.known ? .02 : 0) - (p.foot > 12 ? .25 : 0) - (shut(p) ? .6 : 0) - (night(p) ? .7 : p.k !== 'cafe' && T.start + p.m > dusk() ? .25 : 0); };
const reach = () => sights().filter(p => want(p) && stay(p) >= 40).map(p => [score(p), p]).sort((a, b) => b[0] - a[0]).map(a => a[1]);
const first = L => { const r = [], k = new Set(); for (const p of L) if (r.length < 3 && !k.has(p.k) && r.every(q => Math.hypot((q.lo - p.lo) * 89, (q.la - p.la) * 111) > 1)) { r.push(p); k.add(p.k); } for (const p of L) if (r.length < 3 && !r.includes(p)) r.push(p); return r; };
const span = p => { const m = Math.floor(stay(p) / 10) * 10, h = Math.floor(m / 60); return `${h ? h + '시간' : ''}${h && m % 60 ? ' ' : ''}${m % 60 ? m % 60 + '분' : ''}`; }, limit = () => Math.max(.1, Math.min((T.end - T.start - 70) / 2, 60)), way = p => `${T.by === 't' ? '택시' : '걸어서'} ${Math.ceil(p.m)}분`;
async function tripMap(fit = true) {
  const L = reach(), f = first(L), s = T.sel && L.find(p => idOf(p) === T.sel); map.light((dusk() - T.end) / 60); map.setReach(s ? null : D[T.by], limit()); map.setPins([basePin(), ...(s ? [pin(s, true)] : [...f.map(p => pin(p, true)), ...L.filter(p => !f.includes(p)).slice(0, 44).map(p => pin(p))])]);
  if (s) { const id = T.sel, by = T.by, r = (await wayTo(s, by))?.path || []; if (T.sel !== id || T.by !== by || S.mode !== 'trip' || S.asking) return; map.setRoute(r, '#ff4a2b'); if (fit) { await map.frame([org(), s, ...r.filter((_, i) => i % 6 === 0).map(([lo, la]) => ({ lo, la }))], { az: .2, pol: .78, min: 500, sec: 1.6 }); if (T.sel !== id || S.mode !== 'trip' || S.asking || map.still) return; await new Promise(r => setTimeout(r, 1900)); if (T.sel === id && S.mode === 'trip' && !map.fl && !map.moving && !S.asking && !T.wide) map.fly({ lo: s.lo, la: s.la, d: 900, az: .8, pol: 1.05 }, 2.2); } }
  else { map.clearRoute(); if (fit) map.frame([S.base, ...(L.length ? f : [])], { az: 0, pol: .72, min: 5000, max: 9e4 }); }
}
const span2 = () => { const f = v => (v - 480) / 840 * 100, one = (id, v, lab) => `<input type="range" id="${id}" min="480" max="1320" step="10" value="${v}" aria-label="${lab}" aria-valuetext="${hm(v)}">`; return `<div class="time"><span><small>나가는 시각</small><b id="t0-v">${hm(T.start)}</b></span><span><small>돌아올 시각</small><b id="t1-v">${hm(T.end)}</b></span></div><div class="dual" style="--a:${f(T.start)}%;--b:${f(T.end)}%">${one('t0', T.start, '나가는 시각')}${one('t1', T.end, '돌아올 시각')}</div>`; };
const listTrip = () => {
  const L = reach(), f = first(L), rest = L.filter(p => !f.includes(p)), n = sights().filter(want).length, c = p => `<button class="card" type="button" data-act="see" data-n="${esc(idOf(p))}">${pic(p.k)}<div style="grid-column:2/-1"><b>${esc(p.n)}</b><span><i class="tag ${easy(p) ? '' : 'warn'}">${easy(p) ? '넉넉함' : '빠듯함'}</i>${shut(p) ? '<i class="tag warn">닫았을 수 있음</i>' : night(p) ? '<i class="tag warn">어두움</i>' : ''}${hit(p)?.again ? '팀 저장, ' : ''}${KIND[p.k]}, ${way(p)}</span><span>${span(p)} 머물 수 있어요</span></div></button>`;
  return `<h2>${n ? `${n}곳 가운데 ${L.length}곳을 다녀올 수 있어요` : sights().length || T.by === 't' ? '이 종류는 근처에 없어요' : '걸어갈 만한 곳이 없어요'}</h2>${!sights().length && T.by === 'w' ? '<p class="sub">걸어서 다녀올 만한 곳이 자료에 없어요. 택시로 바꿔 보세요.</p><button class="lite wide" type="button" data-seg="by" data-v="t">택시로 찾기</button>' : f.map(c).join('') || (n ? `<p class="sub">이 시간 안에 40분 이상 머물 수 있는 곳이 없어요. ${T.by === 't' ? '돌아올 시각을 늦춰 보세요.' : '돌아올 시각을 늦추거나 택시로 바꿔 보세요.'}</p>` : '<p class="sub">다른 종류를 눌러 보세요.</p>')}${rest.slice(0, T.more).map(c).join('')}${rest.length > T.more ? `<button class="lite wide" type="button" data-act="more">더 보기 ${rest.length - T.more}곳</button>` : ''}`;
};
const viewTrip = {
  wait: () => `<h1>몇 시까지 돌아가면 돼요?</h1>${from()}<div class="skel"></div><div class="skel"></div><p class="sub">갈 수 있는 거리를 실제 길로 재는 중이에요.</p>`,
  list: () => `<h1>몇 시까지 돌아가면 돼요?</h1>${from()}${span2()}<p class="sub" id="ss"></p><div style="margin-top:8px">${seg('by', T.by, [['w', '걷기'], ['t', '택시']])}</div><div class="chips">${FILT.map(([v, t]) => `<button type="button" data-seg="kind" data-v="${v}" aria-pressed="${T.kind === v}">${t}</button>`).join('')}</div>${D[T.by]?.isle ? '<p class="sub isle">배를 타지 않고 도로로 갈 수 있는 곳만 보여요. 섬 밖으로 나가려면 배 시간을 따로 확인하세요.</p>' : ''}<div id="list">${listTrip()}</div>${src}`,
  one(p) {
    const ss = dusk(), s = hit(p), lv = leave(p);
    return `<div class="hero">${pic(p.k, 112)}<div><h1>${esc(p.n)}</h1><p class="sub">${esc(p.w)}<br>${KIND[p.k]}, ${way(p)}</p></div></div><p>${p.d ? esc(p.d) + '. ' : ''}${p.known ? '많이 알려진 곳이에요.' : ''}${p.foot > 3 ? ` 택시에서 내려 ${p.foot}분쯤 걸어요.` : ''}</p>
    <div class="big"><b>늦어도 ${hm(lv)}에는 나오세요</b><p class="sub">${hm(T.end)}까지 돌아오는 데 여유 30분을 뺀 시각이에요. ${lv >= ss ? `해는 ${hm(ss)}에 져서 나올 때는 어두워요.` : `해는 ${hm(ss)}에 져요.`}</p></div>
    ${T.by === 't' ? '<p class="sub">돌아오는 택시가 잡히는지, 문을 여는 날인지 가기 전에 확인하세요. 5명부터는 택시가 2대 필요해요.</p>' : ''}${p.p ? `<p style="margin-top:6px">전화 <a href="tel:${esc(p.p)}" class="tel">${esc(tel(p.p))}</a></p>` : ''}<div class="row two" style="margin-top:10px"><button class="lite" type="button" data-act="wide">가는 길 전체 보기</button><button class="lite" type="button" data-act="close">가까이 보기</button></div>${wayHtml(p)}${links(p)}<button class="go" type="button" data-act="ask">같이 갈 사람 찾는 글 복사</button>
    <h2>다녀온 뒤 한 번만</h2><div class="links"><button class="lite" type="button" data-act="good" aria-pressed="${!!s?.again}">${s?.again ? '저장됨' : '좋았어요'}</button><button class="lite" type="button" data-act="meh" aria-pressed="${!!s?.meh}">${s?.meh ? '뒤로 보냄' : '별로예요'}</button><button class="lite" type="button" data-act="known" aria-pressed="${!!s?.known}">${s?.known ? '뒤로 보냄' : '이미 유명'}</button></div><div class="row mid"><button class="txt" type="button" data-act="list">다른 곳 보기</button></div>`;
  }
};
const ssText = () => { const e = $('#ss'); if (e) { const s = dusk(); const past = new Date(), late = T.start < past.getHours() * 60 + past.getMinutes() - 20; e.textContent = `${late ? '이미 지난 시각이라 내일 일정으로 볼게요. ' : ''}${late ? '' : '오늘 '}해는 ${hm(s)}에 져요. ${T.end > s ? '돌아올 때는 어두워요.' : '밝을 때 돌아와요.'}`; } };

// ================= 가는 길 =================
// from where the person is now if that is known, otherwise from the chosen start
let ME = null; const W = { key: null, by: 'e', from: null, r: {}, all: false };
const gap = (a, b) => Math.hypot((a.lo - b.lo) * 88800, (a.la - b.la) * 111000), away = () => !!ME && !!S.base && gap(ME, S.base) > 90, org = () => away() ? { n: '내 위치', lo: ME.lo, la: ME.la } : S.base;
const open1 = () => !S.base || S.asking ? null : S.mode === 'pick' ? P.step === 'res' && D[pk()] ? byId(P.res[0]) : null : S.mode === 'find' ? F.sel && fsel() : D[T.by] && T.sel ? sel() : null;
const own = () => S.mode === 'pick' ? pk() : S.mode === 'find' ? kk() : T.by, group = k => k === 'e' || k === 'w' ? 'e' : 't';
const spot = p => { const o = org(); return `${idOf(p)}|${o.lo.toFixed(5)},${o.la.toFixed(5)}`; };
// k: which of the finished searches the place came from. Its own time is kept so that the list and this page agree
function wayTo(p, k = own()) {
  const key = spot(p); if (W.key !== key) { W.key = key; W.by = group(k); W.r = {}; W.all = false; W.p = {}; } const g = group(k); return W.p[g] ??= (async () => {
    const o = org(); let r; if (!away() && k === own()) { const path = await map.crew.run('route', { lo: p.lo, la: p.la, nd: p.nd, kind: k }); r = path.length > 1 ? { m: p.m, path, ...await map.crew.run('steps', { path, la: p.la }, 1) } : null; } else r = await map.crew.run('way', { lo: o.lo, la: o.la, lo2: p.lo, la2: p.la, by: g }, 1);
    if (W.key === key) { W.r[g] = r; const e = $('#way'); if (e && open1() && spot(open1()) === key) { e.innerHTML = wayIn(p); pad(); } } return r;
  })().catch(e => { console.error(e); if (W.key === key) W.r[g] = null; return null; });
}
function loadWay(p) { const k = own(), g = group(k), key = spot(p); if (W.key === key && W.p?.e && W.p?.t) return; wayTo(p, k); wayTo(p, g === 'e' ? 't' : 'e'); }
const km = d => d < 950 ? `${Math.max(10, Math.round(d / 10) * 10)}m` : `${(d / 1000).toFixed(1)}km`, clock = m => { const d = new Date(Date.now() + m * 6e4); return hm(d.getHours() * 60 + d.getMinutes()); }, long = m => m < 60 ? `${mins(m)}분` : `${Math.floor(mins(m) / 60)}시간${mins(m) % 60 ? ` ${mins(m) % 60}분` : ''}`;
function wayIn(p) {
  if (W.key !== spot(p)) return '<p class="sub">가장 빠른 길을 재는 중이에요.</p>'; const { e, t } = W.r, best = e && t ? e.m <= t.m ? 'e' : 't' : null, r = W.r[W.by], o = org(), b = (k, n) => { const q = W.r[k]; return `<button type="button" data-seg="way" data-v="${k}" aria-pressed="${W.by === k}" ${q ? '' : 'disabled'}><b>${n} ${q ? long(q.m) : q === null ? '없음' : '…'}</b><small>${q ? km(q.len) : q === null ? (k === 'e' ? '걷기엔 멀어요' : '찻길이 없어요') : '재는 중'}${best === k ? ' <i>더 빠름</i>' : ''}</small></button>`; };
  let list = ''; if (r) { const S1 = r.steps, cut = W.all ? S1.length : 4; let at = 0; const li = S1.map(s => { const d = s.d - at; at = s.d; return `<li><i class="${s.t > 0 ? 'rt' : 'lt'}" aria-hidden="true"></i><span><b>${s.n ? `${esc(s.n)} 근처에서 ` : ''}${s.t > 0 ? '오른쪽' : '왼쪽'}</b><small>${km(d)} 간 뒤</small></span></li>`; }); const end = `<li class="end"><i aria-hidden="true"></i><span><b>${esc(p.n)} 도착</b><small>${km(r.len - at)} 더 가면</small></span></li>`;
    list = W.by === 'e' ? `<ol class="steps">${li.slice(0, cut).join('')}${S1.length > cut ? '' : end}</ol>${S1.length > cut ? `<button class="lite wide" type="button" data-act="steps">나머지 ${S1.length - cut}번 꺾는 곳까지 보기</button>` : ''}` : ''; }
  return `<div class="ways">${b('e', '걷기')}${b('t', '택시')}</div>${r ? `<p class="sub">${esc(o.n)}에서 지금 나가면 ${clock(r.m)}쯤 도착해요.${W.by === 't' ? ' 잡는 데 3분을 더했고 막힘은 빠져 있어요.' : ''}</p>` : ''}${list}`;
}
const wayHtml = p => `<h2 class="hl">가는 길 ${away() || ME && !ME.hand || isMe(S.base) ? '' : `<button class="txt" type="button" data-act="here">내 위치에서 재기</button>`}</h2><div id="way">${wayIn(p)}</div>`;
async function pickWay(k) { const p = open1(); if (!p) return; W.by = k; $('#way').innerHTML = wayIn(p); const r = await wayTo(p, k === group(own()) ? own() : k); if (!r || W.by !== k || open1() !== p) return; map.setPins([basePin(), pin(p, true)]); showWay(p, r); }
function showWay(p, r) { map.setReach(null); map.setRoute(r.path, '#ff4a2b'); return map.frame([org(), p, ...r.path.filter((_, i) => i % 4 === 0).map(([lo, la]) => ({ lo, la }))], { az: map.v.az, pol: .75, min: 330, max: W.by === 'e' ? 3400 : 60000 }); }

// ================= 내 위치 =================
let watch = null; const bar2 = m => { $('#loc').hidden = !m; if (m) $('#toast').classList.remove('on'); if (m) $('#loc p').textContent = m; };
// looks for the phone's own place: a quick rough answer and an exact one are asked for together, and a late answer still counts
let seekFor = '', rough = 0, missT = 0; const framed = window !== window.top;
function seek(how) {
  if (how) seekFor = how; if (!navigator.geolocation) return miss(0); if (watch != null) navigator.geolocation.clearWatch(watch); clearTimeout(missT);
  const ok = g => { const m = { lo: g.coords.longitude, la: g.coords.latitude, acc: g.coords.accuracy }; if (ME && !ME.hand && m.acc > 400 && m.acc > ME.acc * 3) return; moved(m); if (!seekFor) return; if (m.acc > 300) { if (!rough) rough = setTimeout(begin, 4000); return; } begin(); };
  const bad = e => { if (e.code !== 1) return; if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; miss(1); };
  watch = navigator.geolocation.watchPosition(ok, bad, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 }); if (seekFor) { navigator.geolocation.getCurrentPosition(ok, bad, { enableHighAccuracy: false, maximumAge: 300000, timeout: 20000 }); missT = setTimeout(() => miss(3), 22000); }
}
function begin() { // the first good answer after asking
  clearTimeout(rough); clearTimeout(missT); rough = 0; const w = seekFor; seekFor = ''; if (!w || !ME) return; if (S.locating) { S.locating = false; S.tight = false; bar2(); pad(); } $('#toast').classList.remove('on'); if (w === 'tap') return useMe();
  if (open1() || S.mode === 'pick' && P.step !== 'set' || S.base && !away()) return; const b = meBase(), o = S.base; if (!b) return; setBase(b); if (o && !isMe(o)) toast(`내 위치에서 시작해요. ${o.n}은(는) ‘바꾸기’에 남겨 뒀어요`);
}
const locHelp = c => { const u = navigator.userAgent, ios = /iPhone|iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1, end = ' 지금은 지도에서 내 자리를 눌러도 돼요.';
  if (framed) return '여기서는 폰이 위치를 알려 주지 않아요.' + end; if (/KAKAOTALK|Instagram|NAVER|FBAN|Line\//i.test(u)) return `이 앱 안에서는 위치가 막혀 있어요. ${ios ? 'Safari' : 'Chrome'}에서 열어 주세요.` + end; if (c === 3) return '위치 신호가 아직 안 잡혀요. 창가나 밖에서 더 잘 잡혀요. 계속 찾고 있을게요.' + end;
  return (ios ? '위치가 꺼져 있어요. 아이폰 설정 → 개인정보 보호 및 보안 → 위치 서비스를 켜고, 그 안의 Safari 웹사이트를 ‘앱을 사용하는 동안’으로 바꾼 뒤 ‘다시 찾기’를 눌러 주세요.' : /Android/.test(u) ? '위치가 꺼져 있어요. 폰의 위치를 켜고, 주소창 왼쪽 아이콘 → 권한 → 위치를 허용한 뒤 ‘다시 찾기’를 눌러 주세요.' : '위치가 꺼져 있어요. 주소창 옆 아이콘에서 위치를 허용한 뒤 ‘다시 찾기’를 눌러 주세요.') + end; };
function miss(c) { clearTimeout(missT); const w = seekFor; if (!w) return; if (c !== 3) seekFor = ''; if (w === 'auto') { if (!framed && c === 1) toast('위치가 꺼져 있어요. 파란 화살표를 누르면 켜는 법이 나와요'); return; } S.locating = true; S.tight = true; pad(); bar2(locHelp(c)); if (S.base && !open1()) map.fly({ lo: S.base.lo, la: S.base.la, d: 1800, pol: .7 }, 1.2); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && ME && !ME.hand) seek(); });
let lastWay = null; function moved(m) { ME = m; map.setMe(m); const p = open1(); if (!p || !away()) return; if (lastWay && gap(lastWay, m) < 45) return; lastWay = m; W.key = null; const e = $('#way'); if (e) { const by = W.by; loadWay(p); W.by = by; e.innerHTML = wayIn(p); wayTo(p, by === group(own()) ? own() : by).then(r => { if (r && open1() === p) map.setRoute(r.path, '#ff4a2b', .1); }); } }
const meBase = () => { const { s, d } = nearest(ME.lo, ME.la); return s && d < 12 ? { n: '내 위치', lo: +ME.lo.toFixed(5), la: +ME.la.toFixed(5), w: s.w, spot: s.n, t: '', key: `*me${ME.lo.toFixed(4)},${ME.la.toFixed(4)}` } : null; };
function useMe() { // a page about one place keeps its place and measures again from here; anywhere else the start moves here
  const p = open1(); if (p) { lastWay = ME; W.key = null; draw(false); wayTo(p).then(r => { if (r && open1() === p) { map.setPins([basePin(), pin(p, true)]); showWay(p, r); } else if (!r && open1() === p) toast('여기서 그곳까지 이어진 길을 찾지 못했어요'); }); return; }
  if (S.base && !S.asking && !away()) return map.fly({ lo: ME.lo, la: ME.la, d: Math.min(map.v.d, 900), pol: .85 }, 1.4); const b = meBase(); if (!b) return toast('지금 있는 곳은 이 지도에 없어요'); if (S.mode === 'pick' && P.step === 'vote') return toast('투표가 끝난 뒤에 바꿀 수 있어요'); setBase(b);
}
function tapMe(lo, la, d) { if (d > 30000) { map.fly({ lo, la, d: d > 200000 ? 40000 : 5000, pol: .6 }, 1.6); return bar2('조금 더 가까이 왔어요. 지금 있는 자리를 눌러 주세요.'); } seekFor = ''; S.locating = false; S.tight = false; pad(); bar2(); play('tap', .6); ME = { lo, la, hand: true }; map.setMe(ME); useMe(); }

// ================= 숨은 맛집 =================
const FS = [['all', '전부'], ['i', '인스타 하는 집'], ['b', '블로그 하는 집'], ['h', '백년가게']], fsel = () => (D[kk()]?.places || []).find(p => idOf(p) === F.sel), fby = p => `${F.max ? '택시' : '걸어서'} ${mins(p.m)}분`;
const finds = () => (D[kk()]?.places || []).filter(p => isGem(p) && !p.c && KIND[p.k] && (isCafe(p) || !WT[p.k]) && (F.what === 'all' || isCafe(p) === (F.what === 'cafe')) && (F.src === 'all' || gem(p)[F.src]) && (!F.max || p.m <= F.max)).map(p => { const g = gem(p); return [p.m - (g.h ? 5 : 0) - (g.i && (g.h || g.b) ? 3 : 0) - (hit(p)?.again ? 9 : 0) + (hit(p)?.meh ? 30 : 0), p]; }).sort((a, b) => a[0] - b[0]).map(a => a[1]);
async function findMap(fit = true) {
  const L = finds(), s = F.sel && fsel(); map.light(5); map.setReach(null); if (s) { map.setPins([basePin(), pin(s, true)]); const id = F.sel, r = await wayTo(s); if (F.sel !== id || S.mode !== 'find' || S.asking) return; if (r && fit) showWay(s, r); else if (fit) map.fly({ lo: s.lo, la: s.la, d: 700, pol: .9 }, 1.5); return; }
  map.clearRoute(); map.setPins([basePin(), ...L.slice(0, 5).map(p => pin(p, true)), ...L.slice(5, 60).map(p => pin(p))]); if (fit) map.frame([S.base, ...L.slice(0, 8)], { az: -.2, pol: .75, min: 700, max: 6e4 });
}
const viewFind = {
  wait: () => `<h1>숨은 맛집 찾기</h1>${from()}<div class="skel"></div><div class="skel"></div><p class="sub">프랜차이즈를 빼고 고르는 중이에요.</p>`,
  list() {
    const L = finds(), a = dong(), n = 12 + F.more, c = p => `<button class="card" type="button" data-act="pick1" data-n="${esc(idOf(p))}">${pic(p.k)}<div style="grid-column:2/-1"><b>${esc(p.n)}</b><span>${hit(p)?.again ? '<i class="tag">저장</i>' : ''}${tags(p)}${KIND[p.k]}, ${fby(p)}</span></div></button>`;
    return `<h1>숨은 맛집 찾기</h1>${from()}<div class="stack">${seg('what', F.what, [['all', '전부'], ['food', '밥'], ['cafe', '카페·빵']])}${seg('max', F.max, [[0, '걸어서 15분'], [10, '택시 10분'], [20, '20분'], [40, '40분']])}</div><div class="chips">${FS.map(([v, t]) => `<button type="button" data-seg="src" data-v="${v}" aria-pressed="${F.src === v}">${t}</button>`).join('')}</div>
    <div class="links two"><a class="lite ig" href="${tagUrl(a.replace(/역$/, '') + '맛집')}" target="_blank" rel="noopener">인스타 #${esc(a.replace(/역$/, ''))}맛집</a><a class="lite bl" href="${blogUrl(a + ' 숨은 맛집')}" target="_blank" rel="noopener">블로그 숨은 맛집 글</a></div>
    ${F.wide ? `<p class="sub" style="margin:10px 2px 0">가까이에 적어서 택시 ${F.max}분까지 넓혔어요.</p>` : ''}<h2>${L.length ? `프랜차이즈를 뺀 ${L.length}곳` : '이 조건에 맞는 곳이 없어요'}</h2>${L.slice(0, n).map(c).join('') || `<p class="sub">${F.max === 40 && F.src === 'all' && F.what === 'all' ? '지도를 가까운 마을로 옮긴 뒤 ‘여기서 찾기’를 눌러 보세요.' : '시간을 늘리거나 ‘전부’를 눌러 보세요.'} 위의 인스타와 블로그 버튼으로도 찾을 수 있어요.</p>`}${L.length > n ? `<button class="lite wide" type="button" data-act="more1">더 보기 ${L.length - n}곳</button>` : ''}${src}`;
  },
  one(p) { const s = hit(p), g = gem(p), why = [g.h && '정부가 지정한 백년가게예요.', g.i && '가게가 직접 인스타그램을 해요.', g.b && '가게가 직접 블로그를 해요.'].filter(Boolean).join(' '); return `<div class="hero">${pic(p.k, 112)}<div><h1>${esc(p.n)}</h1><p class="sub">${tags(p)}${KIND[p.k]}, ${fby(p)}</p></div></div><p class="sub">${why}</p>${p.p ? `<p style="margin-top:6px">전화 <a href="tel:${esc(p.p)}" class="tel">${esc(tel(p.p))}</a></p>` : ''}${social(p)}${wayHtml(p)}${links(p)}<button class="go" type="button" data-act="tell">같이 갈 사람 찾는 글 복사</button><div class="row two" style="margin-top:12px"><button class="lite" type="button" data-act="fav" aria-pressed="${!!s?.again}">${s?.again ? '내 지도에 저장됨' : '내 지도에 저장'}</button><button class="lite" type="button" data-act="nah" aria-pressed="${!!s?.meh}">${s?.meh ? '뒤로 보냄' : '별로예요'}</button></div><div class="row mid"><button class="txt" type="button" data-act="list1">다른 곳 보기</button></div>`; }
};
const actFind = {
  async here() {
    if (S.locating) { seekFor = ''; S.locating = false; return bar2(); } if (ME && !ME.hand) return useMe(); play('tick'); toast('내 위치를 찾는 중이에요'); seek('tap');
  }, area() { fromView(); }, again() { S.locating = false; bar2(); toast('내 위치를 찾는 중이에요'); seek('tap'); }, nome() { seekFor = ''; S.locating = false; S.tight = false; pad(); bar2(); }, steps() { W.all = true; $('#way').innerHTML = wayIn(open1()); pad(); },
  pick1(_, id) { S.tight = false; F.y = panel.scrollTop; F.sel = id; play('place', .6); draw(); findMap(); }, list1() { F.sel = null; W.key = null; play('tick'); draw(); panel.scrollTop = F.y || 0; findMap(); }, more1() { F.more += 20; draw(false); },
  tell() { const p = fsel(); copy(`${p.n} 같이 갈 사람?\n${S.base.n === '내 위치' ? '' : S.base.n + '에서 '}${fby(p)}\n${gem(p).i ? `인스타 https://www.instagram.com/${gem(p).i}/\n` : ''}${mapUrl(p)}`); }, fav() { mark(fsel(), s => { s.again = !s.again; s.meh = false; }); }, nah() { mark(fsel(), s => { s.meh = !s.meh; s.again = false; }); }
};

// ---------- the card of a place touched on the map ----------
let K = null; // { id, way }: the list steps aside for it on a phone and comes back when it is closed
const place = id => S.mode === 'pick' ? byId(id) : S.mode === 'find' ? (D[kk()]?.places || []).find(p => idOf(p) === id) : sights().find(p => idOf(p) === id);
function peek(id) {
  const p = place(id); if (!p) return; if (K?.way) wayOff(); K = { id, way: null }; map.setFocus(id); card(); play('place', .6); map.fly({ lo: p.lo, la: p.la }, .8);
}
function card() {
  const e = $('#peek'), p = K && place(K.id); if (!p) return unpeek(false); const g = gem(p), s = hit(p), trip = S.mode === 'trip', q = K.way;
  const line = trip ? `${KIND[p.k]}, ${way(p)}` : S.mode === 'find' ? `${KIND[p.k]}, ${fby(p)}` : info(p), note = trip ? [p.d && esc(p.d) + '.', stay(p) >= 40 ? `${span(p)} 머물 수 있어요.` : '', shut(p) ? '닫았을 수 있어요.' : night(p) ? '그때는 어두워요.' : ''].filter(Boolean).join(' ') : g.h ? '정부가 지정한 백년가게예요.' : g.i ? '가게가 직접 인스타그램을 해요.' : g.b ? '가게가 직접 블로그를 해요.' : '';
  e.innerHTML = `<div class="top">${pic(p.k, 72)}<div><b>${esc(p.n)}</b><span>${tags(p)}${line}</span></div><button class="ic" type="button" data-act="unpeek" aria-label="정보 닫기">${I.x}</button></div>${note || p.a ? `<p>${[note, p.a && esc(adr(p.a))].filter(Boolean).join('<br>')}</p>` : ''}${q ? `<p class="got">${q === 'no' ? '이어진 길을 찾지 못했어요.' : q === 'wait' ? '가장 빠른 길을 재는 중이에요.' : `${esc(org().n)}에서 ${far() ? '택시' : '걸어서'} ${long(q.m)}, ${km(q.len)}`}</p>` : ''}
  <div class="row1"><button class="lite main" type="button" data-act="${S.mode === 'pick' ? 'peekway' : 'peekmore'}">${S.mode === 'pick' ? '가는 길 보기' : '가는 길·자세히'}</button>${p.p ? `<a class="lite" href="tel:${esc(p.p)}">전화</a>` : ''}<button class="lite" type="button" data-act="peekfav" aria-pressed="${!!s?.again}">${s?.again ? '저장됨' : '저장'}</button></div>
  <div class="row1"><a class="lite ig" href="${g.i ? `https://www.instagram.com/${encodeURIComponent(g.i)}/` : tagUrl(p.n)}" target="_blank" rel="noopener">인스타</a><a class="lite bl" href="${blogUrl(gu(p) + ' ' + p.n)}" target="_blank" rel="noopener">블로그 후기</a><a class="lite" href="${mapUrl(p)}" target="_blank" rel="noopener">카카오맵</a></div>`;
  e.hidden = false; pad();
}
function wayOff() { map.clearRoute(); W.key = null; if (S.mode === 'pick' && D[pk()]) map.setReach(D[pk()], far() ? 10 : P.walk); }
function unpeek(say = true) { if (!K) return; const w = K.way; K = null; $('#peek').hidden = true; map.setFocus(null); if (say) play('tick'); pad(); if (w && say) { wayOff(); if (S.mode === 'pick' && D[pk()]) pickMap(); } }
const actPeek = {
  unpeek() { unpeek(); }, peekfav() { mark(place(K.id), s => { s.again = !s.again; s.meh = false; }); },
  peekmore() { const id = K.id; unpeek(false); S.mode === 'find' ? act.pick1(0, id) : act.see(0, id); },
  async peekway() { const k = K, p = place(k.id); if (k.way) return; play('tick'); k.way = 'wait'; card(); const r = await wayTo(p); if (K !== k) return; k.way = r || 'no'; card(); if (r) showWay(p, r); }
};
{ // pulled down it closes; a pull that starts on a button must not press it
  const e = $('#peek'); let y = null, x = 0, drag = false; e.addEventListener('touchstart', q => { y = q.touches[0].clientY; x = q.touches[0].clientX; drag = false; }, { passive: true });
  e.addEventListener('touchmove', q => { if (y == null) return; const t = q.touches[0], d = t.clientY - y; if (Math.hypot(d, t.clientX - x) > 10) drag = true; e.style.transform = drag && d > 0 ? `translateY(${d}px)` : ''; if (drag && q.cancelable) q.preventDefault(); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) e.addEventListener(n, q => { const d = q.changedTouches[0].clientY - (y ?? 0); y = null; e.style.transform = ''; if (drag) { if (q.cancelable) q.preventDefault(); setTimeout(() => { drag = false; }, 400); if (n === 'touchend' && d > 60) unpeek(); } });
  e.addEventListener('click', q => { if (drag && q.detail) { q.preventDefault(); q.stopPropagation(); } }, true);
}
addEventListener('keydown', e => { if (e.key === 'Escape') unpeek(); });

// ---------- drawing ----------
function draw(top = true) {
  if (top) { S.full = false; unpeek(false); }
  document.body.dataset.mode = S.mode; document.body.classList.toggle('atme', isMe(S.base) && !away()); for (const m of ['pick', 'find', 'trip']) S.mode === m ? $('#tab-' + m).setAttribute('aria-current', 'page') : $('#tab-' + m).removeAttribute('aria-current');
  const f = document.activeElement?.closest?.('#body button'), key = f && ['act', 'seg', 'i', 'v', 'n'].map(k => f.dataset[k] != null ? `[data-${k}="${CSS.escape(f.dataset[k])}"]` : '').join(''), y = panel.scrollTop;
  if (!S.base || S.asking) body.innerHTML = ask(); else if (S.mode === 'pick') body.innerHTML = D[pk()] || P.step === 'mine' ? viewPick[P.step]() : viewPick.wait(); else if (S.mode === 'find') { const p = F.sel && fsel(); body.innerHTML = !D[kk()] ? viewFind.wait() : p ? viewFind.one(p) : viewFind.list(); } else { const p = T.sel && reach().find(q => idOf(q) === T.sel); if (!p) T.sel = null; body.innerHTML = !D[T.by] ? viewTrip.wait() : p ? viewTrip.one(p) : viewTrip.list(); ssText(); }
  panel.scrollTop = top ? 0 : y; if (key && !top) body.querySelector('button' + key)?.focus({ preventScroll: true });
  cover.hidden = !(S.mode === 'pick' && P.pass && !S.asking); if (!cover.hidden) cover.innerHTML = `${P.who >= P.n ? '<b>모두 골랐어요</b><p>같이 화면을 보고 눌러 주세요.</p>' : `<b>${P.who + 1}번째 사람에게<br>폰을 넘겨주세요</b><p>앞사람이 무엇을 골랐는지는 보이지 않아요.</p>`}<button class="go" type="button" data-act="got">${P.who >= P.n ? '결과 보기' : '받았어요'}</button>${P.who ? '<button class="txt back" type="button" data-act="undo">방금 사람이 처음부터 다시 고르기</button>' : ''}`; document.body.dataset.step = !S.base || S.asking ? 'ask' : S.mode === 'pick' ? P.step : 'trip'; pad(); if (K) card(); snap(); const op = open1(); if (op) loadWay(op);
}
const wideScreen = () => innerWidth >= 700;
const LOW = 136, roof = () => innerHeight - 74, midH = () => Math.min(panel.scrollHeight, innerHeight * ({ vote: .8, set: innerHeight <= 700 ? .68 : .6, trip: innerHeight <= 700 ? .68 : .6 }[document.body.dataset.step] || .56));
function pad() { const w = wideScreen(), g = $('#grip'); panel.classList.toggle('tight', S.tight && !w); panel.classList.toggle('full', S.full && !S.tight && !w); if (S.tight && !w) panel.scrollTop = 0; g.setAttribute('aria-expanded', !S.tight); g.setAttribute('aria-label', S.tight ? '목록 펼치기' : '지도 넓게 보기'); const up = !!K && !w; panel.classList.toggle('away', up); panel.inert = up; const h = w ? 0 : up ? $('#peek').offsetHeight + 12 : S.tight ? LOW : midH(); document.documentElement.style.setProperty('--ph', h + 'px'); map.setPad(w ? { l: panel.offsetWidth + 24, t: 0 } : { b: h, t: 78, r: 58 }); }
// the sheet follows the finger: pulled down it leaves only its title, pulled up it fills the screen
{ let d = null, tm; const st = panel.style, clear = () => { clearTimeout(tm); st.height = st.maxHeight = st.transition = st.overflow = ''; };
  const begin = (y, x, t, grip) => { d = { y, x, y0: y, h0: panel.offsetHeight, t: performance.now(), v: 0, on: false, no: !grip && !!t.closest('input,textarea'), grip }; };
  const move = (y, x, e) => { if (!d || d.no) return; if (!d.on) { const dy = y - d.y0, dx = x - d.x; if (Math.hypot(dx, dy) < 6) return; const top = panel.scrollTop <= 0, can = d.grip || Math.abs(dy) > Math.abs(dx) && (dy > 0 ? top && !S.tight : S.tight || !S.full && top && panel.scrollHeight > panel.clientHeight + 4); if (!can || e.cancelable === false) { d.no = true; return; } clear(); d.on = true; d.y0 = y; d.h0 = panel.offsetHeight; d.top = Math.max(LOW, Math.min(roof(), Math.max(panel.scrollHeight, S.tight ? innerHeight * .5 : 0))); st.transition = 'none'; st.maxHeight = 'none'; st.overflow = 'hidden'; }
    e.preventDefault(); const n = performance.now(); d.v = d.v * .5 + (y - d.y) / Math.max(1, n - d.t) * .5; d.t = n; d.y = y; st.height = Math.max(LOW - 40, Math.min(d.top, d.h0 + d.y0 - y)) + 'px'; };
  const end = () => { const q = d; d = null; if (!q?.on) return false; const h = panel.offsetHeight, v = performance.now() - q.t > 90 ? 0 : q.v; st.height = 'auto'; const all = Math.min(roof(), panel.scrollHeight), mid = Math.min(midH(), all), L = [LOW, mid, ...(all > mid + 30 ? [all] : [])]; let k = 0; L.forEach((a, i) => { if (Math.abs(a - h) < Math.abs(L[k] - h)) k = i; }); if (Math.abs(v) > .35) { const up = L.findIndex(a => a > h), dn = L.findLastIndex(a => a < h); k = v < 0 ? up < 0 ? L.length - 1 : up : dn < 0 ? 0 : dn; }
    S.tight = k === 0; S.full = k === 2; st.height = h + 'px'; panel.offsetHeight; st.transition = map.still ? 'none' : 'height .24s cubic-bezier(.2,.8,.3,1)'; st.height = L[k] + 'px'; pad(); tm = setTimeout(clear, 260); return true; };
  panel.addEventListener('touchstart', e => { if (wideScreen() || e.touches.length > 1) { d = null; return; } const t = e.touches[0]; begin(t.clientY, t.clientX, e.target, !!e.target.closest('#grip')); }, { passive: true });
  panel.addEventListener('touchmove', e => { const t = e.touches[0]; move(t.clientY, t.clientX, e); }, { passive: false }); for (const n of ['touchend', 'touchcancel']) panel.addEventListener(n, end);
  // the same with a mouse in a narrow window
  let skip = 0; $('#grip').addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || wideScreen()) return; begin(e.clientY, e.clientX, e.target, true); const m = q => move(q.clientY, q.clientX, q), u = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); if (end()) skip = performance.now(); }; addEventListener('pointermove', m); addEventListener('pointerup', u); });
  panel.addEventListener('click', e => { if (performance.now() - skip < 300) { e.stopPropagation(); return; } if (S.tight && !wideScreen() && !e.target.closest('button,a,input')) { S.tight = false; pad(); } }); }
const korea = sec => innerWidth < 700 ? map.fly({ lo: 127.85, la: 36.4, d: 1.2e6, az: 0, pol: .4 }, sec ?? 1.6) : map.frame([{ lo: 126.2, la: 33.2 }, { lo: 129.5, la: 38.5 }], { az: 0, pol: .42, sec });
function country() { map.light(5); map.setReach(null); map.clearRoute(); map.setPins(S.draft ? [{ id: '@', lo: S.draft.lo, la: S.draft.la, z: 9, cls: 'base', html: `<b>${esc(S.draft.n)}</b>` }] : []); }
async function route() {
  const m = { '#trip': 'trip', '#find': 'find' }[location.hash] || 'pick', ch = m !== S.mode; S.mode = m; if (ch) { S.asking = false; W.key = null; rv++; map.clearRoute(); } draw(); waves(); if (!S.base || S.asking) { country(); if (!S.draft) korea(0); return; } await enter();
}
addEventListener('hashchange', route); addEventListener('resize', () => map && pad());
function mark(p, fn) { const id = idOf(p); let s = hit(p); if (!s) saved.push(s = { id, n: p.n, k: p.k, lo: p.lo, la: p.la, w: p.w || S.base.w }); fn(s); if (!s.again && !s.meh && !s.seat && !s.known) saved = saved.filter(q => q !== s); keep(); play('yes', .4); draw(false); }
const sel = () => sights().find(p => idOf(p) === T.sel);
const act = {
  ...actPeek, ...actFind,
  zin: () => { map.zoomBy(.55); play('tick', .3); }, zout: () => { map.zoomBy(1.8); play('tick', .3); }, home() { if (S.mode === 'find' && S.base && !S.asking) return D[kk()] && findMap(); if (!S.base || S.asking) return korea(); T.wide = true; S.mode === 'pick' ? P.step === 'res' ? reveal(false) : D[pk()] && pickMap() : D[T.by] && (T.sel ? act.wide() : tripMap()); },
  grip() { if (S.full) S.full = false; else S.tight = !S.tight; pad(); },
  ask0() { S.asking = true; S.draft = null; S.tight = false; play('tick'); draw(); country(); map.fly({ d: Math.max(map.v.d, 40000), pol: .55 }, 1.2); if (wideScreen()) $('#from')?.focus(); }, cancel() { S.asking = false; W.key = null; draw(); enter(); },
  base(_, k) { const s = S.draft?.key === k ? S.draft : STARTS.find(s => s.key === k) || recent.find(s => s.key === k); if (!s) return; if (P.step === 'vote' && P.votes.length && s.key !== S.base?.key && S.warn !== k) { S.warn = k; play('tick'); return toast('고르는 중인 투표가 지워져요. 한 번 더 누르면 바꿔요'); } S.warn = null; setBase(s); }, retry() { enter(); },
  swap(i) { deal(i); play('place', .6); draw(false); pickMap(false); }, less() { P.n = Math.max(2, P.n - 1); play('tick'); draw(false); }, add() { P.n = Math.min(20, P.n + 1); play('tick'); draw(false); },
  demo() { act.start(); P.demo = true; snap(); toast('내 것만 고르면 나머지는 자동으로 채워요'); }, quit() { if (!P.sure && (P.votes.length || ballot.no.length || ballot.yes != null)) { P.sure = true; play('tick'); return draw(false); } P.votes = []; P.who = 0; ballot = { no: [], yes: null }; P.sure = P.demo = P.pass = false; P.step = 'set'; play('tick'); draw(); pickMap(); }, undo() { P.votes.pop(); P.who = Math.max(0, P.who - 1); P.pass = false; ballot = { no: [], yes: null }; play('tick'); draw(); },
  start() { P.demo = P.meh = P.sure = false; P.step = 'vote'; P.who = 0; P.votes = []; P.auto = 0; ballot = { no: [], yes: null }; S.tight = false; play('place2', .7); draw(); pickMap(); },
  no(i) { if (ballot.no.includes(i)) ballot.no = ballot.no.filter(x => x !== i); else if (ballot.no.length >= 2) return toast('싫은 곳은 2곳까지예요'); else { ballot.no.push(i); if (ballot.yes === i) ballot.yes = null; } P.sure = false; play('tap', .4); draw(false); },
  yes(i) { ballot.yes = ballot.yes === i ? null : i; ballot.no = ballot.no.filter(x => x !== i); P.sure = false; play('tap', .4); draw(false); },
  done() { P.sure = false; if (P.demo) return act.auto(); P.votes.push(ballot); ballot = { no: [], yes: null }; P.who++; P.pass = true; play('tap', .6); draw(); $('#cover .go').focus(); }, got() { if (P.who >= P.n) return decide(); P.pass = false; play('tick'); draw(); },
  auto() { P.votes.push(ballot); ballot = { no: [], yes: null }; const f = four().length; P.auto = P.n - P.votes.length; while (P.votes.length < P.n) { const s = [...Array(f).keys()].sort(() => Math.random() - .5); P.votes.push({ no: s.slice(0, Math.floor(Math.random() * 3)), yes: Math.random() < .7 ? s[f - 1] : null }); } decide(); },
  reset() { rv++; P.demo = P.meh = P.sure = false; P.hand = []; P.step = 'set'; P.res = null; P.votes = []; P.pass = false; P.out.push(...P.four); deal(); play('tick'); map.clearRoute(); draw(); pickMap(); }, mine() { P.step = 'mine'; draw(); }, back() { P.step = 'set'; draw(); }, drop(_, id) { saved = saved.filter(s => s.id !== id); keep(); play('no', .5); draw(); },
  backup() { P.alt = !P.alt; P.res = [P.res[1], P.res[0]]; draw(); reveal(); }, share() { const p = byId(P.res[0]); copy(`오늘은 ${p.n}!\n${S.base.n}에서 ${by(p)}\n${mapUrl(p)}`); }, again() { mark(byId(P.res[0]), s => { s.again = !s.again; }); },
  more() { T.more += 20; draw(false); }, see(_, id) { S.tight = false; T.y = panel.scrollTop; T.sel = id; T.wide = false; play('place', .6); draw(); tripMap(); }, list() { T.sel = null; play('tick'); map.clearRoute(); draw(); panel.scrollTop = T.y || 0; tripMap(); },
  wide() { const p = sel(); T.wide = true; map.frame([S.base, p], { az: .2, pol: .72, min: 500 }); }, close() { const p = open1(); T.wide = true; map.fly({ lo: p.lo, la: p.la, d: 620, pol: 1.05, az: map.v.az + .6 }, 1.6); },
  ask() { const p = sel(); copy(`${p.n} 같이 갈 사람?\n${hm(T.start)}에 ${S.base.n}에서 ${way(p)}\n${hm(leave(p))}에는 나와서 ${hm(T.end)}까지 돌아와요\n${mapUrl(p)}`); },
  good() { mark(sel(), s => { s.again = !s.again; s.meh = s.known = false; }); }, meh() { mark(sel(), s => { s.meh = !s.meh; s.again = s.known = false; }); }, known() { mark(sel(), s => { s.known = !s.known; if (s.known) { s.meh = s.again = false; toast('다음부터 뒤쪽에 보여 줄게요'); } }); },
  put(_, id) { if (!P.four.includes(id)) { if (P.four.length >= 4) P.four.pop(); P.four.unshift(id); P.hand.push(id); } play('place', .6); draw(); pickMap(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.act; if (a) return act[a]?.(+b.dataset.i, b.dataset.n); const k = b.dataset.seg, v = b.dataset.v; if (!k) return; play('tick'); if (k === 'way') return pickWay(v); if (k === 'seat') return mark(byId(P.res[0]), s => { s.seat = s.seat === v ? null : v; });
  if (S.mode === 'pick') { P[k] = k === 'walk' || k === 'chain' ? +v : v; P.out = []; P.own = true; P.wide = false; P.four = []; if (D[pk()]) { deal(); draw(false); pickMap(); } else enter(); } else if (S.mode === 'find') { F[k] = k === 'max' ? +v : v; F.more = 0; F.own = true; F.wide = false; if (D[kk()]) { draw(false); findMap(); } else enter(); } else { T[k] = v; T.more = 0; if (k === 'by') { map.clearRoute(); map.setReach(null); enter(); } else { draw(false); tripMap(false); } }
});
let rq; body.addEventListener('input', e => {
  const t = e.target; if (t.id === 'from') { $('#hits').innerHTML = hitsHtml(t.value); $('#more').hidden = !!t.value.trim(); return; }
  if (t.id === 'find') { const q = norm(t.value), f = q ? eats().filter(p => norm(p.n).includes(q)).slice(0, 5) : []; $('#found').innerHTML = f.map(p => `<button class="card" type="button" data-act="put" data-n="${esc(idOf(p))}">${pic(p.k)}<div><b>${esc(p.n)}</b><span>${info(p)}</span></div></button>`).join('') || (q ? `<p class="sub" style="padding:8px 4px">${far() ? '택시로 10분' : '걸어서 15분'} 안에 그 이름이 없어요.</p>` : ''); return; }
  if (t.id !== 't0' && t.id !== 't1') return; const v = +t.value; if (t.id === 't0') { T.start = Math.min(v, 1290); T.end = Math.max(T.end, T.start + 30); } else { T.end = Math.max(v, 510); T.start = Math.min(T.start, T.end - 30); } for (const [i, w] of [['t0', T.start], ['t1', T.end]]) { const e = $('#' + i); e.value = w; $('#' + i + '-v').textContent = hm(w); e.setAttribute('aria-valuetext', hm(w)); e.parentNode.style.setProperty(i === 't0' ? '--a' : '--b', (w - 480) / 8.4 + '%'); } ssText(); cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { map.light((dusk() - T.end) / 60); map.setLimit(limit()); });
});
body.addEventListener('change', e => { if (e.target.id === 't0' || e.target.id === 't1') { T.more = 0; $('#list').innerHTML = listTrip(); tripMap(false); snap(); } });
body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'from') $('#hits button')?.click(); });

body.addEventListener('focusin', e => { if (e.target.type === 'search' && !wideScreen()) { document.body.classList.add('typing'); setTimeout(() => { panel.scrollTop += e.target.getBoundingClientRect().top - panel.getBoundingClientRect().top - 20; }, 320); } });
body.addEventListener('focusout', () => setTimeout(() => { if (document.activeElement?.type !== 'search') document.body.classList.remove('typing'); }, 220));

// ---------- the place now in view ----------
let lookAt = '', view = null; // name of the place in the middle of the map, and a button that searches from there
function look() {
  const v = map.v, c = map.center(), q = `${Math.round(v.x / 60)},${Math.round(v.z / 60)},${v.d < 30000}`;
  if (q !== lookAt) { lookAt = q; view = null; let t = ''; if (v.d < 60000) { let b = null, m = 3000, a = null, am = 7000; for (const s of STARTS) if (s.t === '동네') { const d = gap(s, c); if (d < m) { m = d; b = s; } } if (!b) for (const s of map.names || []) if (s.l === 3) { const d = gap(s, c); if (d < am) { am = d; a = s; } } if (b) { t = `${b.w} ${b.n}`; view = { n: b.n, w: b.w }; } else { const q = nearest(c.lo, c.la); if (q.s && q.d < 12) { t = a ? `${q.s.w} ${a.n}` : q.s.w; view = { n: a?.n || q.s.w.split(' ').pop(), w: q.s.w }; } } } if (v.d >= 30000) t = ''; const e = $('#spot'); e.hidden = !t; if (t) e.textContent = t; }
  const on = !!view && !K && map.hand && !map.fl && !S.locating && !(S.full && !wideScreen()) && !(S.mode === 'pick' && P.step !== 'set') && (S.mode === 'pick' || S.asking || !S.base || !open1()) && (!S.base || S.asking || gap(S.base, c) > Math.max(250, v.d * .13)), b = $('#area');
  if (b.hidden === on) { b.hidden = !on; } if (on && b.dataset.n !== view.n) { b.dataset.n = view.n; b.querySelector('span').textContent = view.n; }
}
function fromView() { const c = map.center(), d = map.v.d; if (!view) return; F.max = d < 2200 ? 0 : d < 9000 ? 10 : d < 22000 ? 20 : 40; F.own = F.wide = false; F.src = 'all'; T.kind = 'all'; S.tight = false; setBase({ n: `${view.n} 근처`, lo: +c.lo.toFixed(5), la: +c.la.toFixed(5), w: view.w, t: '', key: `*${c.lo.toFixed(4)},${c.la.toFixed(4)}` }); }

// ---------- start ----------
async function start(old) {
  if (old?.pick) { Object.assign(P, old.pick, { votes: [], pass: false, step: 'set', four: [], out: [] }); Object.assign(T, old.trip); S.base = old.base || null; } const o = load(); if (o) { S.base = o.base; const { ballot: bl, ...op } = o.P || {}; Object.assign(P, op); if (bl?.no) ballot = bl; Object.assign(T, o.T); Object.assign(F, o.F); if (!o.T && location.hash === '') P.step = 'set'; } hush = false;
  try { map = new World($('#map'), $('#labels')); } catch (e) { console.error(e); $('#loadmsg').textContent = '이 브라우저에서는 3D 지도를 열 수 없어요. 크롬이나 사파리에서 열어 주세요.'; return; }
  map.onLost = () => { $('#load').classList.remove('off'); $('#loadmsg').textContent = '화면 메모리가 모자라 지도가 멈췄어요. 새로고침해 주세요.'; };
  map.onOver = (x, y) => { const b = $('#area'); if (b.hidden) return null; const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? () => { play('tick'); fromView(); } : null; }; // the button lies on the map: a drag that starts on it moves the map
  map.onPin = id => { // one touch shows what the place is; a second one opens it fully
    if (S.asking || !S.base) return; if (open1()) { if (S.tight && !wideScreen()) { S.tight = false; play('tick'); return pad(); } return act.close(); }
    if (K?.id === id) return S.mode === 'pick' ? map.fly({ lo: place(id).lo, la: place(id).la, d: 300, pol: 1.0 }, 1.3) : act.peekmore(); peek(id);
  };
  map.onTap = (lo, la, d) => { if (S.locating) return tapMe(lo, la, d); if (S.base && !S.asking) return unpeek(); const { s, d: km } = nearest(lo, la); if (!s || km > 12) return toast('이곳에는 고를 수 있는 동네가 없어요'); play('tap', .6); if (d > 60000) { map.fly({ lo, la, d: 22000, pol: .6 }, 1.8); return toast('가까이 왔어요. 출발할 자리를 눌러 주세요'); } S.draft = km < .12 ? { ...s } : { n: `${s.n} 근처`, lo: +lo.toFixed(5), la: +la.toFixed(5), w: s.w, t: '', key: `*${lo.toFixed(4)},${la.toFixed(4)}` }; draw(); country(); map.fly({ lo: S.draft.lo, la: S.draft.la, d: Math.min(d, 3000), pol: .75 }, 1.4); };
  window.MAP = map; map.light(5); try { const s = fetch('k/starts.json').then(r => { if (!r.ok) throw Error('starts'); return r.json(); }); await map.load('k/', () => bar(.22)); STARTS = (await s).map(([n, t, lo, la, w, f]) => ({ n, t, lo, la, w, f, z: norm(n), zs: norm(n).replace(/^([가-힣]{2,3})[시군](?=.{2})/, '$1'), zw: norm(w), key: `${n}@${lo},${la}` })); bar(1); } catch (e) { console.error(e); $('#loadmsg').textContent = '지도를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  S.mode = ''; await Promise.resolve(); route(); seek('auto'); $('#load').classList.add('off');
  fetch('k/names.json').then(r => r.json()).then(L => { map.setNames(L, $('#names')); setInterval(look, 300); }).catch(() => { });
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ pick: { what: P.what, walk: P.walk, n: P.n }, trip: { by: T.by, start: T.start, end: T.end, kind: T.kind }, base: S.base }));
hot?.ready ? hot.ready(start) : start(hot?.data);
for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dragstart']) document.addEventListener(n, e => { if (!e.target.closest?.('input,textarea,a')) e.preventDefault(); }, { passive: false });
