import * as C from './core.js'; import { bindInput } from './input.js'; import * as A from './audio.js'; import * as S from './store.js';
export const VERSION = '1.1.1';
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d', { alpha: false, desynchronized: true });
const img = {}; const NAMES = ['cat_cream', 'cat_brow', 'cat_calico', 'pets', 'bg', 'crate', 'tall', 'urchin', 'net', 'fish', 'pink', 'coin', 'milk', 'tuna', 'chilli', 'bell', 'ground', 'bg1', 'bg2', 'bg3', 'gull', 'bat', 'spring', 'z0_plat', 'z0_d1', 'z0_d2', 'z0_d3', 'z0_d4', 'z0_d5',
  ...[1, 2, 3].flatMap(z => ['ground', 'plat', 'crate', 'tall', 'urchin', 'net', 'd1', ...(z < 3 ? ['d2'] : [])].map(n => `z${z}_${n}`))];
const one = (n, left = 4) => new Promise((ok, no) => { const i = new Image(); i.onload = () => createImageBitmap(i).then(b => { img[n] = b; ok(); }, () => { img[n] = i; ok(); }); i.onerror = () => left ? setTimeout(() => one(n, left - 1).then(ok, no), 400) : no(new Error(n)); i.src = `img/${n}.webp${left < 4 ? `?r=${left}` : ''}`; });
const load = Promise.all(NAMES.map(n => one(n)));
const H = 720, GY = 590, PX = 270; let W = 1280, K = 1;
function fit() { const h = Math.min(innerHeight * Math.min(devicePixelRatio || 1, 2), 900); K = h / H; W = Math.max(960, H * innerWidth / innerHeight); cv.width = Math.round(W * K); cv.height = Math.round(h); }
addEventListener('resize', fit); fit();
let g = C.newGame(7), mode = 'title', acc = 0, prev = 0, parts = [], shake = 0, pops = [], endAt = 0, anim = 0;
const store = S.browserStore(); let me = S.blank(), pending = [], saveBad = false, asking = '', waiting = null, lat = [], touchAt = 0, frames = 0, fpsAt = 0, fps = 0;
const beep = A.beep, perf = new URLSearchParams(location.search).has('check');
let line = Promise.resolve(), stale = false;
const save = f => line = line.then(async () => { // 한 줄로 세워 차례대로. 못 쓴 판은 기억했다가 다음에 다시
  try { let mine; me = await store.change(s => { mine = [...pending]; return f(mine.reduce(S.addRun, s)); }); pending = pending.filter(r => !mine.includes(r)); saveBad = false; return true; } catch { saveBad = true; return false; }
});
let run = 0, runAt = 0;
function events() {
  for (const e of g.ev) {
    if (e === 'jump') beep(420, .13, 'triangle', .07, 760); else if (e === 'jump2') beep(600, .16, 'triangle', .07, 1100);
    else if (e === 'fish' || e === 'pink') { run = g.t - runAt < .35 ? Math.min(run + 1, 14) : 0; runAt = g.t; beep(660 * 2 ** (run / 12), .06, 'sine', .05); puff(PX + 20, g.body.y + 60, '#FFE08A', 3); }
    else if (e === 'coin') beep(1180, .1, 'square', .03, 1560);
    else if (e === 'hurt') { shake = .3; beep(200, .25, 'sawtooth', .07, 70); navigator.vibrate?.(60); }
    else if (e === 'smash') { shake = .2; beep(130, .2, 'square', .06, 50); puff(PX + 90, 60, '#C98B4B', 14); }
    else if (e === 'milk') { say('우유! 체력 회복'); beep(520, .25, 'sine', .08, 1040); } else if (e === 'tuna') { say('거대 고양이!'); beep(180, .5, 'sawtooth', .06, 720); }
    else if (e === 'chilli') { say('매워! 질주!'); beep(300, .5, 'square', .05, 1400); } else if (e === 'bell') { say(`방울 ${g.bells || 5}/5`); beep(1500, .3, 'sine', .06, 1900); }
    else if (e === 'bonus') { say('생선 잔치!'); A.play('feast'); } else if (e === 'zone') { say(C.ZONES[g.zone]); beep(660, .3, 'triangle', .05, 990); } else if (e === 'spring') beep(260, .28, 'triangle', .08, 1040); else if (e === 'fall') { shake = .25; say('첨벙!'); beep(500, .4, 'sine', .08, 90); navigator.vibrate?.(60); }
    else if (e === 'bonusEnd') A.play('sea'); else if (e === 'guard') { say('쾅! 준비'); beep(520, .2, 'triangle', .06, 780); } else if (e === 'over') { endAt = performance.now(); A.stop(); beep(400, .7, 'triangle', .08, 90); }
  }
  g.ev.length = 0;
}
const say = t => pops = [{ t, a: 1.3 }];
function puff(x, y, c, n) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: Math.random() * 300 - 200, vy: Math.random() * 300, a: .5, c }); }
const hs = $('#hs'), hj = $('#hj'), input = bindInput($('#pad'), { jump() { C.jump(g); }, slide(on) { C.slide(g, on); hs.classList.toggle('on', on); }, hold(on) { C.hold(g, on); hj.classList.toggle('on', on); }, any(e) { A.wake(); if (g.over && mode === 'run' && endAt && performance.now() - endAt > 350) finish(); if (perf) touchAt = e.timeStamp; } });
const show = m => { mode = m; document.body.dataset.mode = m; };
let runId = '';
function start() {
  A.wake(); A.play('sea');
  if (matchMedia('(pointer:coarse)').matches && !matchMedia('(display-mode:fullscreen)').matches) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  g = C.newGame(Date.now(), me.cat, me.pet); runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`; parts = []; pops = []; acc = 0; endAt = 0; input.reset(); g.ev.length = 0; show('run');
}
function home() { show('title'); if (saveBad) save(s => s).then(ok => { if (ok && mode === 'title') home(); }); // 못 읽었거나 못 쓴 것이 있으면 첫 화면에서 다시 해 본다
  $('#coins').textContent = me.coins.toLocaleString(); $('#best').textContent = me.best.toLocaleString(); $('#sound').textContent = me.sound ? '소리 켜짐' : '소리 꺼짐'; $('#warn').hidden = !saveBad; g = C.newGame(7, me.cat, me.pet); if (stale && !pending.length) location.reload(); if (waiting) { waiting.postMessage('skip'); waiting = null; } }
function pause() { if (mode !== 'run' || g.over) return; input.reset(); A.sleep(); show('pause'); }
$('#go').onclick = start; $('#again').onclick = start; $('#resume').onclick = () => { A.wake(); prev = performance.now(); show('run'); }; $('#stop').onclick = pause;
$('#quit').onclick = () => { A.wake(); A.stop(); g.over = true; finish(); };
$('#sound').onclick = async () => { const v = !me.sound; await save(s => ({ ...s, sound: v })); A.setOn(me.sound); if (mode === 'title') { $('#sound').textContent = me.sound ? '소리 켜짐' : '소리 꺼짐'; $('#warn').hidden = !saveBad; } };
for (const b of document.querySelectorAll('.toFriends')) b.onclick = () => { asking = ''; friends(); show('friends'); };
$('#ok').onclick = home; $('#toHome').onclick = home;
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); A.sleep(); } }); addEventListener('blur', () => input.reset());
async function finish() {
  show('end'); const old = me.best, r = { id: runId, coins: g.coins, score: g.score, sec: Math.floor(g.t) }; pending.push(r);
  $('#score').textContent = r.score.toLocaleString(); $('#sub').textContent = '저장하는 중';
  const ok = await save(s => s), nb = r.score > old && r.score > 0; if (runId !== r.id || mode !== 'end') return;
  $('#sub').textContent = `${nb ? '새 기록!' : `최고 ${me.best.toLocaleString()}`} · 동전 +${r.coins} · ${r.sec}초${ok ? '' : ' · 저장하지 못했어요. 앱을 끄지 말고 한 판 더 달리면 다시 저장해요'}`;
  if (nb) A.tune([523, 659, 784, 1047]);
}
function friends(msg = '') {
  $('#fcoins').textContent = me.coins.toLocaleString(); $('#fmsg').textContent = msg || '눌러서 고르세요';
  const card = (kind, id, d, i) => { const own = me[kind + 's'].includes(id), sel = me[kind] === id, ask = asking === kind + id, b = document.createElement('button'); b.className = `pick${sel ? ' sel' : ''}${own ? '' : ' lock'}${ask ? ' ask' : ''}`; b.dataset.id = id;
    const c = document.createElement('canvas'); c.width = c.height = 160; const im = img[kind === 'cat' ? 'cat_' + id : 'pets'], n = kind === 'cat' ? 320 : 240; if (im) c.getContext('2d').drawImage(im, kind === 'cat' ? 0 : i * n, 0, n, n, 0, 0, 160, 160);
    const t = document.createElement('span'); for (const [tag, x] of [['b', d.name], ['small', d.desc], ['em', sel ? '함께 달리는 중' : own ? '고르기' : ask ? `한 번 더 누르면 동전 ${d.price}개를 써요` : `동전 ${d.price}개`]]) { const e = document.createElement(tag); e.textContent = x; t.append(e); }
    b.append(c, t); b.onclick = () => tap(kind, id, d, own, sel); return b; };
  $('#cats').replaceChildren(...Object.entries(C.CATS).map(([k, d], i) => card('cat', k, d, i))); $('#pets').replaceChildren(...Object.entries(C.PETS).map(([k, d], i) => card('pet', k, d, i)));
}
async function tap(kind, id, d, own, sel) {
  A.wake();
  if (!own && me.coins < d.price) { asking = ''; beep(220, .12); return friends(`동전 ${d.price - me.coins}개를 더 모으면 데려올 수 있어요`); }
  if (!own && asking !== kind + id) { asking = kind + id; return friends(`${d.name}, 데려올까요?`); }
  asking = ''; let did = false; const ok = await save(s => { const n = S.choose(s, kind, sel && kind === 'pet' ? '' : id); did = n !== s; return n; });
  if (mode !== 'friends') return; if (ok && !did) return friends('동전이 모자라요. 다시 확인해 주세요');
  if (ok) own ? beep(700, .06) : A.tune([784, 988, 1319]); friends(!ok ? '저장하지 못했어요. 폰 저장 공간을 확인해 주세요' : own ? '' : `${d.name}, 반가워요!`);
}
function pic(n, x, y, h, rot = 0) { const i = img[n]; if (!i) return; const w = h * i.width / i.height; if (!rot) return cx.drawImage(i, x - w / 2, y - h / 2, w, h); cx.save(); cx.translate(x, y); cx.rotate(rot); cx.drawImage(i, -w / 2, -h / 2, w, h); cx.restore(); }
function cat() {
  const b = g.body; let r = 0, c, rot = 0; const v = C.speedAt(g.t) * (g.dash > 0 ? 1.5 : 1);
  if (g.over) { r = 1; c = 7; } else if (g.safe > .95 && g.dash <= 0 && g.bonus <= 0 && shakeHurt()) { r = 1; c = 6; }
  else if (b.jumps === 2 && b.vy > 200) { r = 1; c = 2; rot = (1089 - b.vy) / 889 * Math.PI * 2; }
  else if (b.jumps) { r = 1; c = b.jumps === 2 && b.vy > -250 ? 3 : b.vy > 0 ? 0 : 1; }
  else if (b.sliding) { r = 1; c = 4 + (Math.floor(anim * 6) % 2); } else c = Math.floor(anim * v / 34) % 8;
  if (g.safe > 0 && g.dash <= 0 && Math.floor(g.t * 16) % 2) cx.globalAlpha = .45;
  const s = 190 * (g.giant > 0 ? 1.9 * Math.min(1, .55 + Math.max(0, C.P.giantT + (g.pt.giant || 0) - g.giant) * 2) : 1), y = GY - (g.over ? Math.max(0, b.y) : b.y);
  cx.save(); cx.translate(PX - s * .02, y - s * .42); cx.rotate(rot); cx.drawImage(img['cat_' + g.cat] || img.cat_cream, c * 320, r * 320, 320, 320, -s / 2, -s * .487, s, s); cx.restore(); cx.globalAlpha = 1;
  if (g.lift) { cx.fillStyle = 'rgba(190,235,255,.35)'; cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 5; cx.beginPath(); cx.arc(PX, y - s * .4, s * .56, 0, 7); cx.fill(); cx.stroke(); }
}
function pet() { if (!g.pet || !img.pets) return; const i = Object.keys(C.PETS).indexOf(g.pet), y = GY - 175 - (g.over ? 0 : g.body.y * .6) + Math.sin(anim * 4) * 8; cx.drawImage(img.pets, i * 240, (Math.floor(anim * 7) % 2) * 240, 240, 240, PX - 185, y - 60, 124, 124); }
let seen = 0, from = 0, fade = 0;
function back(z) { const b = img[z ? 'bg' + z : 'bg'], w = b.width; for (let x = -(g.x * .22 % w); x < W; x += w - 1) cx.drawImage(b, x, -20, w, H); }
const DEEP = ['#1B5F80', '#3E2A2A', '#40284E', '#081028'], WAVE = ['#2FA3C7', '#3B93A8', '#7D5CA8', '#23418C'], ROPE = ['#8A5A33', '#8A5A33', '#8A5A33', '#2B3550'];
function plank(z, x0, x1, y) { // 발판: 양 끝은 그대로, 가운데만 이어 붙인다
  const im = img[`z${z}_plat`], h = z === 1 ? 62 : z === 3 ? 50 : 40, k = h / im.height, e = im.width * .2, ew = e * k, mid = im.width - 2 * e, mw = mid * k; const a = x0 - 12, b = x1 + 12, n = Math.max(1, Math.round((b - a - 2 * ew) / mw)), w = (b - a - 2 * ew) / n;
  for (let i = 0; i < n; i++) cx.drawImage(im, e, 0, mid, im.height, a + ew + i * w - .5, y - 4, w + 1, h);
  cx.drawImage(im, 0, 0, e, im.height, a, y - 4, ew, h); cx.drawImage(im, im.width - e, 0, e, im.height, b - ew, y - 4, ew, h);
}
function hang(im, z, x, bottom) { // 위에서 늘어진 것: 그림은 아래에, 위는 줄이나 고리를 이어 그린다
  const w = z === 2 ? 118 : z === 3 ? 74 : z ? 82 : 104, h = z ? w * im.height / im.width : bottom + 30, top = bottom - h; 
  if (z === 2) { cx.strokeStyle = '#6E4B2E'; cx.lineWidth = 6; cx.beginPath(); for (const q of [-.42, .42]) { cx.moveTo(x + w * q, -20); cx.lineTo(x + w * q, top + 8); } cx.stroke(); }
  else if (z) { const sy = im.height * .12, sh = im.height * .36, dh = h * .36; for (let y = top + h * .12; y > -20; y -= dh) cx.drawImage(im, 0, sy, im.width, sh, x - w / 2, y - dh, w, dh + 1); }
  cx.drawImage(im, x - w / 2, top, w, h);
}
function land(sx) {
  const s = 124, x0 = g.x - PX - 60, x1 = x0 + W + 200;
  for (let i = Math.floor(g.x * .6 / 520) - 1; i * 520 < g.x * .6 + W + 200; i++) { // 뒤쪽 장식(천천히 지나감)
    const x = i * 520 + (i * 7919 % 220) - g.x * .6, z = C.zoneAt(g, g.x + (x - PX)), n = [5, 2, 2, 1][z], im = img[`z${z}_d${1 + (i * 31 % n + n) % n}`]; if (!im || x < -200 || x > W + 200) continue; const k = 150 / Math.max(im.height, im.width * .9); cx.drawImage(im, x, GY - 26 - im.height * k, im.width * k, im.height * k); }
  const seg = []; let a = x0; for (const p of [...g.pits].sort((p, q) => p.x0 - q.x0)) { if (p.x1 < x0 || p.x0 > x1) continue; seg.push([a, p.x0]); a = p.x1; const z = C.zoneAt(g, p.x0), l = sx(p.x0), w = p.x1 - p.x0;
    cx.save(); cx.beginPath(); cx.rect(l - 2, GY - 40, w + 4, H); cx.clip(); const d = cx.createLinearGradient(0, GY - 40, 0, GY + 34); d.addColorStop(0, DEEP[z] + '00'); d.addColorStop(1, DEEP[z]); cx.fillStyle = d; cx.fillRect(l - 2, GY - 40, w + 4, H); // 땅이 뚝 끊긴 깊은 곳
    for (const [y, c] of [[52, 'rgba(255,255,255,.75)'], [62, WAVE[z]], [92, 'rgba(0,0,0,.18)']]) { cx.fillStyle = c; cx.beginPath(); cx.moveTo(l - 4, H); for (let q = -4; q <= w + 16; q += 12) cx.lineTo(l + q, GY + y + Math.sin((p.x0 + q) * .06 + anim * (y > 80 ? 2 : 3.4)) * 7); cx.lineTo(l + w + 4, H); cx.fill(); }
    cx.fillStyle = 'rgba(20,12,20,.4)'; cx.fillRect(l, GY - 4, 18, H); cx.fillRect(l + w - 18, GY - 4, 18, H); cx.restore(); }
  seg.push([a, x1]);
  for (const [a, b] of seg) for (let i = Math.floor(a / s); i * s < b; i++) { const l = Math.max(a, i * s), e = Math.min(b, i * s + s); if (e <= l) continue; const z = C.zoneAt(g, i * s + s / 2), im = img[z ? `z${z}_ground` : 'ground'], q = im.width / s; cx.drawImage(im, (l - i * s) * q, 0, (e - l) * q, im.height, sx(l), GY - 12, e - l + 1, s + 26); }
  cx.fillStyle = '#3A2A22'; for (const p of g.pits) { cx.fillRect(sx(p.x0) - 3, GY - 6, 6, H - GY); cx.fillRect(sx(p.x1) - 3, GY - 6, 6, H - GY); if (p.cover) plank(C.zoneAt(g, p.x0), sx(p.x0), sx(p.x1), GY); }
  for (const u of g.ups) { const z = C.zoneAt(g, u.x0), l = sx(u.x0), e = sx(u.x1), y = GY - u.y; if (l > W + 60 || e < -60) continue; cx.strokeStyle = ROPE[z]; cx.lineWidth = 7; cx.beginPath(); for (const q of [l + 16, e - 16]) { cx.moveTo(q, y); cx.lineTo(q, z === 1 ? GY - 4 : -20); } cx.globalAlpha = .75; cx.stroke(); cx.globalAlpha = 1; plank(z, l, e, y); }
  for (const p of g.sps) { const h = p.hit ? 96 : 78; cx.drawImage(img.spring, sx(p.x) - 26, GY - h + 4, 52, h); }
}
const shakeHurt = () => g.safe > C.P.safe - .4 && g.safe <= C.P.safe;
function draw(dt) {
  cx.setTransform(K, 0, 0, K, 0, 0); if (shake > 0) { shake -= dt; cx.translate(Math.random() * 10 - 5, Math.random() * 8 - 4); }
  cx.fillStyle = '#BFE6F2'; cx.fillRect(-20, -20, W + 40, H + 40);
  if (g.zone !== seen) { from = g.t > 1 ? seen : g.zone; seen = g.zone; fade = g.t > 1 ? 1.2 : 0; } fade = Math.max(0, fade - dt);
  back(seen); if (fade > 0) { cx.globalAlpha = fade / 1.2; back(from); cx.globalAlpha = 1; }
  if (g.bonus > 0) { cx.fillStyle = 'rgba(255,196,70,.35)'; cx.fillRect(-20, -20, W + 40, H + 40); }
  const lead = acc * C.speedAt(g.t) * (g.dash > 0 ? C.P.dash : 1), sx = x => PX + x - g.x - lead; land(sx);
  for (const o of g.obs) { const d = C.OB[o.k], x = sx(o.x); if (x > W + 200 || x < -200) continue;
    if (o.fly) { const t = g.t - o.fly; pic(o.k, x + t * 700, GY - 60 - t * 500 + t * t * 900, 100, t * 12); continue; }
    const z = C.zoneAt(g, o.x), im = img[o.k === 'bird' || o.k === 'low' ? (z === 3 ? 'bat' : 'gull') : z ? `z${z}_${o.k}` : o.k], base = GY - (o.y || 0); if (!im) continue;
    if (o.k === 'net') hang(im, z, x, GY - d.y);
    else if (d.v) { const px = sx(o.x + d.v * (o.x - g.x)), f = Math.sin(anim * 16), h = d.h * 1.2; cx.drawImage(im, px - h * .62, base - d.y - d.h * 1.1 - f * 4, h * 1.24, h * (1 + f * .1)); }
    else cx.drawImage(im, x - d.w / 2 - 5, base - d.h - 6, d.w + 10, d.h + 10); }
  for (const f of g.foods) { const x = sx(f.x); if (x > W + 60) continue; const big = 'milk tuna chilli bell'.includes(f.k); pic(f.k, x, GY - f.y + Math.sin(g.t * 5 + f.x * .02) * 3, big ? 74 : f.k === 'coin' ? 40 : 34); }
 
  for (const p of parts) { p.a -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 900 * dt; cx.globalAlpha = Math.max(0, p.a * 2); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, GY - p.y, 6, 0, 7); cx.fill(); } cx.globalAlpha = 1; parts = parts.filter(p => p.a > 0);
  if (mode !== 'title') pet(); cat();
  if (mode === 'title' || mode === 'friends') return;
  cx.fillStyle = '#3A2A22'; round(28, 24, W * .52, 34, 17); cx.fillStyle = g.hp < 25 ? '#E2483D' : '#FF8A5B'; const w = (W * .52 - 8) * g.hp / g.max; if (w > 26) round(32, 28, w, 26, 13);
  cx.font = '800 38px Pretendard,"Malgun Gothic",sans-serif'; cx.textAlign = 'right'; label(g.score.toLocaleString(), W - 32, 56);
  cx.font = '700 26px Pretendard,"Malgun Gothic",sans-serif'; label(`${g.coins}`, W - 32, 96); pic('coin', W - 32 - cx.measureText(`${g.coins}`).width - 24, 87, 32);
  for (let i = 0; i < 5; i++) { cx.globalAlpha = i < g.bells || g.bonus > 0 ? 1 : .28; pic('bell', 52 + i * 42, 88, 38); } cx.globalAlpha = 1;
  if (g.me.guard) { cx.globalAlpha = g.guard ? .45 : 1; cx.textAlign = 'left'; cx.font = '800 26px Pretendard,"Malgun Gothic",sans-serif'; label(g.guard ? `쾅! ${Math.ceil(g.guard)}초` : '쾅! 준비', 272, 98); cx.globalAlpha = 1; }
  cx.textAlign = 'center'; for (const p of pops) { p.a -= dt; if (p.a > 0) { cx.globalAlpha = Math.min(1, p.a * 3); cx.font = '800 54px Pretendard,"Malgun Gothic",sans-serif'; label(p.t, W / 2, 210); cx.globalAlpha = 1; } }
}
function label(t, x, y) { cx.lineWidth = 8; cx.lineJoin = 'round'; cx.strokeStyle = '#3A2A22'; cx.strokeText(t, x, y); cx.fillStyle = '#FFF8EA'; cx.fillText(t, x, y); }
function round(x, y, w, h, r) { cx.beginPath(); cx.roundRect(x, y, w, h, r); cx.fill(); }
function frame(now) {
  const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
  if (mode !== 'pause') anim += dt;
  if (mode === 'run') { acc += dt; while (acc >= C.DT) { C.step(g); acc -= C.DT; } events(); if (g.over && mode === 'run' && now - endAt > 1100) finish(); }
  if (mode === 'title' || mode === 'friends') g.x += 300 * dt, g.obs = [], g.foods = [], g.pits = [], g.ups = [], g.sps = [];
  draw(dt);
  if (perf) { frames++; if (now - fpsAt > 1000) { fps = frames; frames = 0; fpsAt = now; } if (touchAt) { lat.push(performance.now() - touchAt); touchAt = 0; lat = lat.slice(-20); } $('#perf').textContent = `화면 초당 ${fps}번 · 누르고 그리기까지 평균 ${lat.length ? Math.round(lat.reduce((a, b) => a + b) / lat.length) : 0}밀리초 (${lat.length}번)`; }
  requestAnimationFrame(frame);
}
const got = Promise.race([store.read(), new Promise((_, no) => setTimeout(no, 3000))]).then(v => { me = v; A.setOn(me.sound); }, () => { saveBad = true; });
load.then(() => got).then(() => { home(); requestAnimationFrame(frame); }, () => { document.body.dataset.mode = 'fail'; });
window.__t = { get g() { return g; }, C, get mode() { return mode; }, get me() { return me; }, S, VERSION };
$('#ver').textContent = VERSION;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) {
  const had = !!navigator.serviceWorker.controller; let again = false;
  navigator.serviceWorker.register('sw.js').then(r => {
    navigator.serviceWorker.ready.then(() => { $('#ver').textContent = `인터넷 없이도 돼요 · ${VERSION}`; });
    const see = w => { if (!w || !navigator.serviceWorker.controller) return; if (mode === 'title') w.postMessage('skip'); else waiting = w; };
    see(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => w.state === 'installed' && see(w)); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || again) return; if (mode === 'title' && !pending.length) { again = true; location.reload(); } else stale = true; });
}
