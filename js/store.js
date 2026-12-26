// 폰 안 저장. 바꾸는 일은 모두 change() 한 길로: 한 거래 안에서 최신 값 읽기 → 적용 → 쓰기.
// 간단 저장소(localStorage)는 잠가도 다른 창의 새 값을 늦게 봐서 동전이 사라졌다(25번 중 16번). 그래서 IndexedDB를 쓴다
import { CATS, PETS } from './core.js';
export const KEY = 'catrun.v1';
const int = (v, max = 9999999) => Number.isSafeInteger(v) && v >= 0 ? Math.min(v, max) : 0;
export const blank = () => ({ ver: 1, coins: 0, best: 0, cats: ['cream'], pets: [], cat: 'cream', pet: '', sound: true, runs: [], count: 0 });
export function clean(o) {
  const d = blank(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
  const own = (a, T) => Array.isArray(a) ? [...new Set(a)].filter(k => typeof k === 'string' && Object.hasOwn(T, k)) : [];
  d.coins = int(o.coins); d.best = int(o.best); d.count = int(o.count); d.sound = o.sound !== false;
  d.cats = [...new Set(['cream', ...own(o.cats, CATS)])]; d.pets = own(o.pets, PETS);
  d.cat = d.cats.includes(o.cat) ? o.cat : 'cream'; d.pet = d.pets.includes(o.pet) ? o.pet : '';
  d.runs = Array.isArray(o.runs) ? o.runs.filter(r => typeof r === 'string').slice(-30) : []; return d;
}
export function addRun(s, run) { // 같은 판은 한 번만
  if (s.runs.includes(run.id)) return s;
  return { ...s, coins: int(s.coins + int(run.coins)), best: Math.max(s.best, int(run.score)), count: s.count + 1, runs: [...s.runs, run.id].slice(-30) };
}
export function choose(s, kind, id) { // 있으면 고르고, 없으면 동전으로 데려온다
  const T = kind === 'cat' ? CATS : PETS, list = kind === 'cat' ? 'cats' : 'pets';
  if (kind === 'pet' && id === '') return { ...s, pet: '' };
  if (!Object.hasOwn(T, id)) return s;
  if (s[list].includes(id)) return { ...s, [kind]: id };
  if (s.coins < T[id].price) return s;
  return { ...s, coins: s.coins - T[id].price, [list]: [...s[list], id], [kind]: id };
}
export function makeStore(tx, old = () => null) { // tx(f): 한 거래로 f(지금 값) → 돌려준 값을 쓴다. 돌려준 게 없으면 읽기만
  const first = () => { try { return JSON.parse(old()); } catch { return null; } };
  return {
    async read() { let v; await tx(o => { v = o; }); return clean(v ?? first()); },
    async change(f) { let n; await tx(o => n = clean(f(clean(o ?? first())))); return n; }, // 못 쓰면 오류를 던진다
  };
}
const WAIT = 4000; // 저장소가 응답하지 않으면 거래를 확실히 취소하고 실패로 알린다(취소가 안 되면 이미 쓰는 중이라 끝을 기다린다)
const open = () => new Promise((ok, no) => {
  let late = false; const w = setTimeout(() => { late = true; no(new Error('저장소가 열리지 않음')); }, WAIT), q = indexedDB.open('catrun', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('save'); q.onerror = () => { clearTimeout(w); no(q.error); };
  q.onsuccess = () => { clearTimeout(w); if (late) q.result.close(); else ok(q.result); };
});
const tx = async f => { const d = await open(); let w; try { await new Promise((ok, no) => {
  const t = d.transaction('save', 'readwrite'), o = t.objectStore('save'), q = o.get(KEY); w = setTimeout(() => { try { t.abort(); } catch {} }, WAIT);
  t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('저장 실패'));
  q.onsuccess = () => { try { const n = f(q.result); if (n) o.put(n, KEY); } catch (e) { no(e); t.abort(); } };
}); } finally { clearTimeout(w); d.close(); } };
export const browserStore = () => makeStore(tx, () => localStorage.getItem(KEY));
