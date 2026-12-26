// 달리기 규칙. 화면 없이 시험할 수 있게 계산만 담는다. 길이 단위는 px, y는 땅 0에서 위로.
export const DT = 1 / 120;
export const P = {
  g: 3954, v1: 1226, v2: 1089, buffer: 0.12,
  half: 28, stand: 118, slide: 54,
  hp: 100, drain: 1.6, hunger: .012, hit: 15, safe: 1.4, milk: 25,
  v0: 460, vmax: 720, ramp: 120, dash: 1.7, dashT: 3.5, giantT: 5, bonusT: 12, bells: 5, glideV: 230,
  spring: 1560, coy: .1, fallHit: 20, zoneT: 40,
};
// 고양이마다 점프는 같다(안내 줄이 누구에게나 맞게). 능력만 다르다.
export const CATS = {
  cream: { name: '크림', desc: '무엇이든 고르게 잘해요', price: 0, hp: 100 },
  brow: { name: '눈썹', desc: '체력이 많고, 20초마다 장애물 하나를 그냥 부숴요', price: 300, hp: 130, guard: 20 },
  calico: { name: '삼색', desc: '2단 점프 뒤 누르고 있으면 둥실, 공중 과자 점수 1.5배', price: 600, hp: 100, glide: true, air: 1.5 },
};
export const PETS = {
  gull: { name: '자석 갈매기', desc: '동전을 끌어당겨요', price: 200, magnet: 230 },
  milky: { name: '우유 새', desc: '우유가 체력을 더 채워 줘요', price: 200, milk: 10 },
  puffer: { name: '빵빵 복어', desc: '거대 고양이가 2초 더 가요', price: 400, giant: 2 },
};
export const newBody = () => ({ coy: 0, hold: false, glide: false, y: 0, vy: 0, jumps: 0, held: false, sliding: false, want: 0 });
export function press(b) { // 누른 순간 바로 뛴다. 못 뛰면 잠깐 기억한다.
  if (b.jumps === 0 || b.coy > 0) { b.vy = P.v1; b.jumps = 1; b.coy = 0; b.sliding = false; return 1; }
  if (b.jumps === 1) { b.vy = P.v2; b.jumps = 2; return 2; }
  b.want = P.buffer; return 0;
}
// 발밑: 지금 높이보다 낮은 면 가운데 가장 높은 것. 구덩이 위면 없음. m은 가장자리 봐주는 폭
export function floorAt(pits, plats, x, y, m = 0) {
  let f = y > -40 && !pits.some(p => !p.cover && x > p.x0 + m && x < p.x1 - m) ? 0 : -Infinity;
  for (const p of plats) if (x >= p.x0 - m && x <= p.x1 + m && p.y <= y + .5 && p.y > f) f = p.y;
  return f;
}
export function stepBody(b, dt = DT, floor = () => 0) { // jumps 0이면 땅(발판) 위, 1·2면 공중
  let did = 0; b.coy = Math.max(0, b.coy - dt);
  if (b.jumps) {
    const f = floor(b.y);
    b.y += b.vy * dt - P.g * dt * dt / 2; b.vy -= P.g * dt;
    if (b.glide && b.hold && b.jumps === 2 && b.vy < -P.glideV) b.vy = -P.glideV;
    if (b.vy <= 0 && b.y <= f) { b.y = f; b.vy = 0; b.jumps = 0; if (b.want > 0) { b.want = 0; did = press(b); } }
  } else if (floor(b.y) < b.y - .5) { b.jumps = 1; b.vy = 0; b.coy = P.coy; } // 가장자리에서 걸어 나감: 잠깐은 첫 점프로
  b.want = Math.max(0, b.want - dt);
  b.sliding = b.jumps === 0 && b.held;
  return did;
}
export function launch(b) { b.vy = P.spring; b.jumps = 1; b.coy = 0; b.want = 0; b.sliding = false; }
// 길 조각: 시간(초)으로 적는다. J 점프, S 슬라이드 [시작,끝], o 장애물 [종류, 가운데 시간]
export const OB = { crate: { w: 78, h: 74 }, tall: { w: 84, h: 200 }, urchin: { w: 70, h: 58 }, net: { w: 64, y: 92 },
  bird: { w: 66, y: 92, h: 70, v: .6 }, low: { w: 62, y: 30, h: 66, v: .6 } }; // 날아오는 것: 플레이어가 닿는 순간 제자리에 온다
export const ZONES = ['바닷가', '시장 골목', '노을 지붕', '밤 등대'];
// pit 구덩이 [시작,끝], up 발판 [시작,끝,높이], sp 튀는 통, alt 갈림길의 윗길, o 세 번째 값은 놓인 높이
export const PIECES = [
  { lv: 0, len: 1.1, J: [], S: [], o: [] },
  { lv: 0, len: 1.3, J: [.3], S: [], o: [['crate', .61]] },
  { lv: 0, len: 1.5, J: [], S: [[.35, 1.05]], o: [['net', .7]] },
  { lv: 0, len: 1.3, J: [.3], S: [], o: [['urchin', .61]] },
  { lv: 1, len: 1.8, J: [.3, .55], S: [], o: [['tall', .82]] },
  { lv: 1, len: 2.1, J: [.25, 1.05], S: [], o: [['crate', .56], ['urchin', 1.36]] },
  { lv: 1, len: 2.3, J: [.25], S: [[1.05, 1.75]], o: [['urchin', .56], ['net', 1.4]] },
  { lv: 1, len: 2.3, J: [1.3], S: [[.3, .95]], o: [['net', .62], ['crate', 1.61]] },
  { lv: 2, len: 2.1, J: [.25, .5], S: [], o: [['urchin', .62], ['urchin', .77], ['urchin', .92]] },
  { lv: 2, len: 2.6, J: [.25, .5], S: [[1.35, 1.95]], o: [['tall', .77], ['net', 1.65]] },
  { lv: 2, len: 2.7, J: [.2, .95, 1.7], S: [], o: [['crate', .51], ['urchin', 1.26], ['crate', 2.01]] },
  { lv: 2, len: 2.7, J: [1.05, 1.3], S: [[.2, .8]], o: [['net', .5], ['tall', 1.57]] },
  { lv: 0, len: 1.7, J: [.3], S: [], o: [['crate', .56], ['crate', .68]] },
  { lv: 0, len: 2.0, J: [], S: [[.3, 1.5]], o: [['net', .6], ['net', 1.2]] },
  { lv: 0, len: 2.4, J: [.25, 1.4], S: [], o: [['crate', .56], ['crate', 1.71]] },
  { lv: 1, len: 2.4, J: [.25, .5], S: [], o: [['urchin', .6], ['crate', .8]] },
  { lv: 1, len: 2.5, J: [.2, 1.3, 1.55], S: [], o: [['urchin', .51], ['tall', 1.82]] },
  { lv: 1, len: 2.6, J: [], S: [[.25, .85], [1.35, 1.95]], o: [['net', .55], ['net', 1.65]] },
  { lv: 1, len: 2.7, J: [.25, 1.8], S: [[.95, 1.5]], o: [['crate', .56], ['net', 1.22], ['urchin', 2.11]] },
  { lv: 2, len: 2.6, J: [.2, .45, 1.45], S: [], o: [['tall', .72], ['crate', 1.76]] },
  { lv: 2, len: 2.9, J: [.2, .45, 1.55, 1.8], S: [], o: [['urchin', .55], ['urchin', .85], ['tall', 2.07]] },
  { lv: 2, len: 2.8, J: [.95, 2.05], S: [[.2, .7], [1.62, 2.0]], o: [['net', .45], ['urchin', 1.26], ['net', 1.8]] },
  { lv: 2, len: 3.0, J: [.2, .88, 1.56, 2.24], S: [], o: [['urchin', .51], ['urchin', 1.19], ['urchin', 1.87], ['crate', 2.55]] },
  { lv: 2, len: 3.0, J: [.2, 1.5, 1.75], S: [[.86, 1.4]], o: [['crate', .51], ['net', 1.12], ['urchin', 1.86], ['urchin', 2.06]] },
  // 바닷가
  { z: 0, lv: 0, len: 2.2, J: [.3], S: [], o: [['urchin', 1.15]], up: [[.6, 1.5, 120]] },
  { z: 0, lv: 0, len: 1.6, J: [.35], S: [], o: [], pit: [[.5, .8]] },
  { z: 0, lv: 0, len: 2.5, J: [1.5], S: [], o: [['tall', .8], ['crate', 1.81]], sp: [.4] },
  { z: 0, lv: 0, len: 3.3, J: [.95, 1.85], S: [], o: [['urchin', 1.26], ['crate', 2.16]], up: [[.75, 2.6, 240]], alt: { J: [.2, .45], S: [] } },
  // 시장 골목: 차양 계단, 튀는 통
  { z: 1, lv: 1, len: 2.9, J: [.3, 1.15], S: [], o: [['crate', 1.0], ['crate', 1.8]], up: [[.6, 1.3, 120], [1.45, 2.2, 240]] },
  { z: 1, lv: 0, len: 2.6, J: [], S: [], o: [['urchin', 1.2], ['urchin', 1.5]], up: [[.85, 1.9, 240]], sp: [.4] },
  { z: 1, lv: 1, len: 2.5, J: [], S: [], o: [['tall', .8], ['tall', 1.75]], sp: [.4, 1.35] },
  { z: 1, lv: 1, len: 2.9, J: [], S: [], o: [['crate', 1.4, 120]], up: [[.5, 2.2, 120]], alt: { J: [.2, 1.1], S: [] } },
  { z: 1, lv: 2, len: 2.3, J: [.35, 1.1], S: [], o: [], pit: [[.5, 1.5]], up: [[.65, 1.2, 120]] },
  { z: 1, lv: 1, len: 2.5, J: [], S: [[.2, .8]], o: [['net', .5], ['crate', 1.6]], sp: [1.2] },
  // 노을 지붕: 구덩이
  { z: 2, lv: 0, len: 1.6, J: [.33], S: [], o: [], pit: [[.48, .82]] },
  { z: 2, lv: 1, len: 2.3, J: [.28, 1.23], S: [], o: [], pit: [[.43, .77], [1.38, 1.72]] },
  { z: 2, lv: 1, len: 1.8, J: [.26, .53], S: [], o: [], pit: [[.42, 1.02]] },
  { z: 2, lv: 2, len: 3.0, J: [.3, 1.05, 1.8], S: [], o: [], pit: [[.45, 2.25]], up: [[.62, 1.2, 120], [1.38, 1.95, 120]] },
  { z: 2, lv: 1, len: 2.4, J: [.25], S: [[1.15, 1.8]], o: [['net', 1.45]], pit: [[.4, .72]] },
  { z: 2, lv: 2, len: 3.4, J: [.75, 1.85], S: [], o: [], pit: [[.9, 1.22], [2.0, 2.32]], up: [[.75, 2.6, 240]], alt: { J: [.2, .45], S: [] } },
  // 밤 등대: 날아오는 것, 높은 다리
  { z: 3, lv: 0, len: 1.5, J: [], S: [[.35, 1.0]], o: [['bird', .7]] },
  { z: 3, lv: 1, len: 2.4, J: [.4], S: [[1.35, 1.95]], o: [['low', .71], ['bird', 1.65]] },
  { z: 3, lv: 1, len: 2.3, J: [.25, 1.2], S: [], o: [['low', 1.51]], pit: [[.4, .73]] },
  { z: 3, lv: 2, len: 3.4, J: [.9], S: [[1.7, 2.35]], o: [['urchin', 1.21], ['bird', 2.03], ['low', 1.81, 240]], up: [[.75, 2.6, 240]], alt: { J: [.2, .45, 1.5], S: [] } },
  { z: 3, lv: 2, len: 2.5, J: [], S: [[1.5, 2.1]], o: [['bird', 1.8]], pit: [[.5, 1.08]], sp: [.4] },
  { z: 3, lv: 2, len: 3.2, J: [.35, 1.1, 1.9], S: [], o: [], pit: [[.5, 2.4]], up: [[.65, 1.25, 120], [1.42, 2.05, 240]] },
];
export function pathOf(p, way = 0) { // 조각을 규칙대로 실제로 달려 본 몸의 높이. way 1은 갈림길 윗길
  const b = newBody(), out = [], k = way ? p.alt : p, sp = [...(p.sp || [])]; let j = 0, t = 0;
  const pits = (p.pit || []).map(([x0, x1]) => ({ x0, x1 })), ups = (p.up || []).map(([x0, x1, y]) => ({ x0, x1, y }));
  for (let i = 0; i * DT < p.len; i++) {
    t = i * DT;
    while (j < k.J.length && t >= k.J[j]) { press(b); j++; }
    b.held = k.S.some(([a, z]) => t >= a && t < z);
    if (sp.length && t >= sp[0]) { sp.shift(); if (b.y <= 44) launch(b); }
    stepBody(b, DT, y => floorAt(pits, ups, t, y)); out.push({ t, y: b.y, s: b.sliding });
  }
  return out;
}
const PATHS = PIECES.map(p => pathOf(p)), ALTS = PIECES.map(p => p.alt && pathOf(p, 1));
export const speedAt = t => P.v0 + (P.vmax - P.v0) * Math.min(1, t / P.ramp);

// 오래 달릴수록 배가 빨리 고파진다: 45초부터 늘어나 언젠가는 반드시 끝난다
export const drainAt = t => P.drain + Math.max(0, t - 45) * P.hunger;
// 앞쪽 x에 닿을 때의 시각: 그 사이 빨라지는 속도까지 더해 본다
export function arrive(g, x) { let t = g.t, d = x - g.x; while (d > 0) { d -= speedAt(t) * .05; t += .05; } return t; }

export const zoneAt = (g, x) => { let k = 0; for (const z of g.zones) if (z.x <= x) k = z.k; return k; };
export function newGame(seed = 1, cat = 'cream', pet = '') {
  const me = CATS[cat] || CATS.cream, pt = PETS[pet] || {}, body = newBody(); body.glide = !!me.glide;
  const g = { cat: CATS[cat] ? cat : 'cream', pet: PETS[pet] ? pet : '', me, pt, max: me.hp, guard: me.guard || 0, t: 0, x: 0, body, hp: me.hp, score: 0, coins: 0, bells: 0, safe: 0, giant: 0, dash: 0, bonus: 0,
    over: false, obs: [], foods: [], made: 700, last: 0, nMilk: 9, nItem: 14, nBell: 6, seed: seed >>> 0, ev: [], plan: [], pits: [], ups: [], sps: [], zones: [{ x: -1e9, k: 0 }], lift: 0, zone: 0, way: 0 };
  fill(g); return g;
}
function rnd(g) { g.seed = (g.seed + 0x6D2B79F5) >>> 0; let t = g.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function fill(g) {
  while (g.made < g.x + 2600) {
    const at = arrive(g, g.made), v = speedAt(at), lv = at < 18 ? 0 : at < 50 ? 1 : 2;
    const z = Math.floor(at / P.zoneT) % 4; if (g.zones.at(-1).k !== z) g.zones.push({ x: g.made, k: z }); // 동네는 조각을 시작하는 곳에서 바뀐다
    const own = at >= g.t + g.bonus && rnd(g) < .62; // 잔치 길은 평평하게
    const pool = PIECES.map((p, i) => i).filter(i => PIECES[i].lv <= lv && i !== g.last && (own ? PIECES[i].z === z : PIECES[i].z === undefined));
    const i = pool[Math.floor(rnd(g) * pool.length)];
    g.last = i; addPiece(g, i, g.made, v, at, g.way && PIECES[i].alt ? 1 : 0); g.made += PIECES[i].len * v;
  }
}
export function addPiece(g, i, x0, v, at = g.t, way = 0) {
  const p = PIECES[i], path = PATHS[i], key = way ? p.alt : p, bonus = at < g.t + g.bonus; // 잔치가 끝난 뒤 닿을 조각에는 장애물을 놓는다
  key.J.forEach(t => g.plan.push({ x: x0 + t * v, k: 'J' }));
  key.S.forEach(([a, z]) => g.plan.push({ x: x0 + a * v, k: 'S' }, { x: x0 + z * v, k: 'E' }));
  if (!bonus) {
    for (const [k, t, y = 0] of p.o) g.obs.push({ k, x: x0 + t * v, y, hit: false });
    for (const [a, z] of p.pit || []) g.pits.push({ x0: x0 + a * v, x1: x0 + z * v, cover: false });
    for (const [a, z, y] of p.up || []) g.ups.push({ x0: x0 + a * v, x1: x0 + z * v, y });
    for (const t of p.sp || []) g.sps.push({ x: x0 + t * v, hit: false });
  }
  const gap = bonus ? 34 : 62, n = Math.floor(p.len * v / gap); let slot = '';
  if (!bonus) {
    if (at > g.nMilk) { slot = 'milk'; g.nMilk = at + 13; }
    else if (at > g.nItem) { slot = rnd(g) < .5 ? 'tuna' : 'chilli'; g.nItem = at + 20; }
    else if (at > g.nBell) { slot = 'bell'; g.nBell = at + 7; }
  }
  const mid = Math.floor(n * .5);
  for (let q = 0; q < n; q++) {
    const x = x0 + q * gap, s = path[Math.min(path.length - 1, Math.round(q * gap / v / DT))];
    const y = s.s ? 28 : s.y + 58;
    let k = q === mid && slot ? slot : q % 9 === 4 ? 'coin' : q % 9 === 0 ? 'pink' : 'fish';
    g.foods.push({ k, x, y, got: false });
    if (p.alt && !bonus) { const u = ALTS[i][Math.min(path.length - 1, Math.round(q * gap / v / DT))], uy = u.s ? 28 : u.y + 58; if (Math.abs(uy - y) > 60) g.foods.push({ k: q % 2 ? 'coin' : 'pink', x, y: uy, got: false }); } // 윗길은 동전이 많다
  }
}
const PTS = { fish: 10, pink: 30, coin: 20, milk: 50, tuna: 100, chilli: 100, bell: 100 };
export function jump(g) { if (!g.over && !g.lift) { const n = press(g.body); if (n) g.ev.push(n === 1 ? 'jump' : 'jump2'); } }
export function hold(g, on) { g.body.hold = on; }
export function slide(g, on) { if (on && !g.body.held) g.ev.push('slide'); g.body.held = on; }
export function step(g) {
  if (g.over) return;
  const b = g.body, v = speedAt(g.t) * (g.dash > 0 ? P.dash : 1);
  g.t += DT; g.x += v * DT;
  const firm = g.dash > 0 || g.bonus > 0 || g.giant > 0;
  if (firm && b.y > -40) for (const p of g.pits) if (p.x1 > g.x - 60 && p.x0 < g.x + v * 1.3) p.cover = true; // 능력 중에는 앞 구덩이에 다리가 놓인다. 놓인 다리는 능력이 끝나도 남는다
  if (firm && b.y <= -40 && !g.lift) { const p = g.pits.find(p => g.x < p.x1 + 30 && g.x > p.x0 - 30); g.lift = (p ? p.x1 : g.x) + 40; } // 떨어지는 중에 능력을 얻으면 다치지 않고 올라온다
  if (g.lift) { b.y = 300; b.vy = 0; b.jumps = 1; b.sliding = false; if (g.x > g.lift) { g.lift = 0; b.coy = .2; g.safe = Math.max(g.safe, 1.6); } }
  else {
    if (g.dash <= 0 && g.bonus <= 0) for (const s of g.sps) if (!s.hit && g.x >= s.x && g.x < s.x + 40) { s.hit = true; if (b.y <= 44 && b.y > -40) { launch(b); g.ev.push('spring'); } }
    if (stepBody(b, DT, y => floorAt(g.pits, g.ups, g.x, y, 14))) g.ev.push('jump');
    if (b.y < -260) { const p = g.pits.find(p => g.x < p.x1 + 30 && g.x > p.x0 - 30); g.hp -= P.fallHit; g.lift = (p ? p.x1 : g.x) + 40; g.safe = 1.6; g.ev.push('fall'); }
  }
  const z = zoneAt(g, g.x); if (z !== g.zone) { g.zone = z; g.ev.push('zone'); }
  if (g.dash > 0 && g.dash <= DT) { // 질주가 끝나는 곳 앞은 비운다
    const to = g.x + speedAt(g.t) * 1.2; for (const o of g.obs) if (!o.hit && o.x > g.x - 40 && o.x < to) { o.hit = true; o.fly = g.t; }
  }
  for (const k of ['safe', 'giant', 'dash']) g[k] = Math.max(0, g[k] - DT);
  if (g.me.guard && g.guard > 0) { g.guard = Math.max(0, g.guard - DT); if (!g.guard) g.ev.push('guard'); }
  if (g.bonus > 0) { g.bonus -= DT; if (g.bonus <= 0) { g.bonus = 0; g.safe = Math.max(g.safe, 1.5); g.ev.push('bonusEnd'); } }
  else g.hp -= drainAt(g.t) * DT;
  const big = g.giant > 0, half = big ? 60 : P.half, h = (b.sliding ? P.slide : P.stand) * (big ? 1.9 : 1);
  for (const o of g.obs) {
    if (o.hit || o.x - g.x > 200) continue;
    const d = OB[o.k]; if (Math.abs(o.x - g.x) * (1 + (d.v || 0)) > half + d.w / 2 - 8) continue;
    const lo = o.y || 0; if (d.h && b.y >= lo + (d.y || 0) + d.h - 8 || b.y + h <= lo + (d.y || 0)) continue;
    if (big || g.dash > 0) { o.hit = true; o.fly = g.t; g.score += 50; g.ev.push('smash'); }
    else if (g.safe <= 0 && g.me.guard && g.guard <= 0) { o.hit = true; o.fly = g.t; g.guard = g.me.guard; g.safe = .3; g.ev.push('smash'); }
    else if (g.safe <= 0) { o.hit = true; g.hp -= P.hit; g.safe = P.safe; g.ev.push('hurt'); }
  }
  for (const f of g.foods) {
    if (g.pt.magnet && f.k === 'coin' && f.x > g.x - 60 && f.x - g.x < g.pt.magnet) { const s = 9 * DT; f.x += (g.x - f.x) * s; f.y += (b.y + 50 - f.y) * s; }
    if (f.got || Math.abs(f.x - g.x) > half + 34) continue;
    if (f.y > b.y - 34 && f.y < b.y + h + 34) {
      f.got = true; g.score += Math.round(PTS[f.k] * (g.me.air && b.jumps && (f.k === 'fish' || f.k === 'pink') ? g.me.air : 1)); g.ev.push(f.k);
      if (f.k === 'coin') g.coins++;
      if (f.k === 'milk') g.hp = Math.min(g.max, g.hp + P.milk + (g.pt.milk || 0));
      if (f.k === 'tuna') g.giant = P.giantT + (g.pt.giant || 0);
      if (f.k === 'chilli') { g.dash = P.dashT; g.safe = P.dashT + .8; }
      if (f.k === 'bell' && ++g.bells >= P.bells) startBonus(g);
    }
  }
  g.obs = g.obs.filter(o => o.x > g.x - 500); g.foods = g.foods.filter(f => !f.got && f.x > g.x - 500); g.plan = g.plan.filter(p => p.x > g.x - 60);
  g.pits = g.pits.filter(p => p.x1 > g.x - 500); g.ups = g.ups.filter(p => p.x1 > g.x - 500); g.sps = g.sps.filter(p => p.x > g.x - 500); while (g.zones.length > 1 && g.zones[1].x < g.x - 500) g.zones.shift();
  if (g.hp <= 0) { g.hp = 0; g.over = true; g.ev.push('over'); }
  fill(g);
}
function startBonus(g) {
  g.bells = 0; g.bonus = P.bonusT; g.ev.push('bonus');
  g.obs = []; g.foods = g.foods.filter(f => f.x < g.x + 120); g.plan = []; g.sps = [];
  g.pits = g.pits.filter(p => p.x0 < g.x + 200); g.ups = g.ups.filter(p => p.x0 < g.x + 200); g.zones = g.zones.filter(z => z.x < g.x + 200); // 밟고 있는 땅은 남기고 앞은 새로 깐다
  g.made = Math.max(g.x + 200, ...g.pits.map(p => p.x1 + 60), ...g.ups.map(p => p.x1 + 60));
}
