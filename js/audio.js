let ac, master, music, on = true, cur = null, want = ''; const songs = {};
export function wake() {
  if (!ac) { try { ac = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination); music = ac.createGain(); music.gain.value = .4; music.connect(master); }
  if (ac.state === 'suspended') ac.resume(); if (want) play(want);
}
export function setOn(v) { on = v; if (master) master.gain.value = v ? 1 : 0; }
export const sleep = () => ac?.state === 'running' && ac.suspend();
export async function play(name) {
  want = name; if (!ac || cur?.name === name) return;
  try { songs[name] ||= fetch(`assets/${name}.ogg`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)); const buf = await songs[name]; if (want !== name || cur?.name === name) return; stop(); want = name;
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(music); s.start(); cur = { name, s }; } catch { delete songs[name]; }
}
export function stop() { want = ''; if (cur) { cur.s.stop(); cur = null; } }
export function beep(f, t = .08, type = 'triangle', v = .06, to = f, wait = 0) {
  if (!ac || !on) return; const o = ac.createOscillator(), a = ac.createGain(), n = ac.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t);
  a.gain.setValueAtTime(v, n); a.gain.exponentialRampToValueAtTime(.0005, n + t); o.connect(a).connect(master); o.start(n); o.stop(n + t);
}
export const tune = (notes, gap = .09) => notes.forEach((f, i) => beep(f, .16, 'triangle', .09, f, i * gap));
