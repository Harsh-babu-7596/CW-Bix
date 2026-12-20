/**
 * The website's background music: our own slow, quiet piece, played live by the browser (no audio file to download).
 * Four soft chords, a breath of wind, and a bell note now and then. start() must follow a click or key press:
 * browsers block sound before that.
 */
const CHORD_SECONDS = 9;
/** Notes as semitones from A (110 Hz). */
const chords = [[5, 12, 16, 19, 21], [2, 9, 14, 17, 21], [-2, 10, 14, 17, 21], [0, 7, 12, 14, 19]];
const bells = [24, 26, 29, 31, 33, 36];
const hz = (note: number) => 110 * 2 ** (note / 12);

interface Player { ctx: AudioContext; master: GainNode; room: AudioNode; timer: number; next: number; chord: number }
let player: Player | null = null;

/** Two seconds of fading noise, used as the echo of a large room and (looped) as wind. */
function noise(ctx: AudioContext, seconds: number, fade: number) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** fade;
  }
  return buffer;
}

function tone(p: Player, note: number, at: number, length: number, volume: number, type: OscillatorType, attack: number, detune = 0) {
  const osc = p.ctx.createOscillator(), gain = p.ctx.createGain();
  osc.type = type; osc.frequency.value = hz(note); osc.detune.value = detune;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.setTargetAtTime(0, at + attack, (length - attack) / 4);
  osc.connect(gain).connect(p.room);
  osc.start(at); osc.stop(at + length);
}

/** Queues chords a little ahead of time, so that a busy page never makes the music stumble. */
function schedule(p: Player) {
  while (p.next < p.ctx.currentTime + 4) {
    const at = p.next, notes = chords[p.chord % chords.length];
    for (const [i, n] of notes.entries()) {
      tone(p, n, at + i * 0.35, CHORD_SECONDS + 6, 0.05, 'triangle', 3.5, -5);
      tone(p, n, at + i * 0.35, CHORD_SECONDS + 6, 0.05, 'sine', 3.5, 6);
    }
    tone(p, notes[0] - 12, at, CHORD_SECONDS + 4, 0.11, 'sine', 2.5);
    for (let i = 0; i < 2; i++) tone(p, bells[Math.floor(Math.random() * bells.length)], at + 1 + Math.random() * 7, 5, 0.022, 'sine', 0.02);
    p.next += CHORD_SECONDS; p.chord++;
  }
}

export function startAmbient() {
  if (player) return;
  const ctx = new AudioContext();
  const master = ctx.createGain(), soft = ctx.createBiquadFilter(), echo = ctx.createConvolver(), wet = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.95, ctx.currentTime + 2.5);
  soft.type = 'lowpass'; soft.frequency.value = 1500;
  echo.buffer = noise(ctx, 4, 2.5); wet.gain.value = 0.55;
  soft.connect(master); soft.connect(echo).connect(wet).connect(master); master.connect(ctx.destination);

  // Wind: looped noise through a filter that slowly opens and closes
  const wind = ctx.createBufferSource(), band = ctx.createBiquadFilter(), level = ctx.createGain(), sway = ctx.createOscillator(), depth = ctx.createGain();
  wind.buffer = noise(ctx, 6, 0); wind.loop = true;
  band.type = 'bandpass'; band.frequency.value = 420; band.Q.value = 0.7; level.gain.value = 0.018;
  sway.frequency.value = 0.07; depth.gain.value = 180;
  sway.connect(depth).connect(band.frequency); wind.connect(band).connect(level).connect(master);
  wind.start(); sway.start();

  const p: Player = { ctx, master, room: soft, timer: 0, next: ctx.currentTime + 0.1, chord: 0 };
  player = p;
  void ctx.resume();
  schedule(p);
  p.timer = window.setInterval(() => schedule(p), 1000);
}

export function stopAmbient() {
  if (!player) return;
  const { ctx, master, timer } = player;
  player = null;
  clearInterval(timer);
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
  setTimeout(() => void ctx.close(), 1500);
}

/** Silent while the visitor is in another tab. */
export function pauseAmbient(hidden: boolean) {
  if (player) void (hidden ? player.ctx.suspend() : player.ctx.resume());
}

/** A small bell for touching the landscape. Only heard while the music is on. */
export function chime() {
  if (player) tone(player, bells[Math.floor(Math.random() * bells.length)], player.ctx.currentTime, 3, 0.06, 'sine', 0.01);
}
