// The R1155's live sound: band-limited static that thins as a signal comes
// up, and a stand-in for each signal (a murmuring voice, distant music, or
// keyed Morse) that rises with signal strength. Built only while the
// receiver is switched on, and torn down when it goes off.
import { noiseBuffer } from '@taledrop/audio';
import type { SignalDef } from '../story.ts';

type Kind = SignalDef['kind'];

const MORSE: Record<string, string> = { S: '...', K: '-.-', O: '---', N: '-.', E: '.', T: '-' };

export class ReceiverSound {
  private ctx: AudioContext;
  private out: GainNode;
  private noise: AudioBufferSourceNode;
  private noiseGain: GainNode;
  private crackle: GainNode;
  private sigGain: GainNode;
  private nodes: AudioNode[] = [];
  private cleanups: (() => void)[] = [];
  private kind: Kind | null = null;
  private voice = '';

  constructor(ctx: AudioContext, dest: AudioNode) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);

    this.noise = ctx.createBufferSource();
    this.noise.buffer = noiseBuffer(ctx);
    this.noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1700;
    bp.Q.value = 0.6;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 280;
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0.18;
    // A slow wobble on the static, like the ionosphere breathing.
    const wob = ctx.createOscillator();
    wob.frequency.value = 0.23;
    const wobAmt = ctx.createGain();
    wobAmt.gain.value = 0.05;
    wob.connect(wobAmt).connect(this.noiseGain.gain);
    wob.start();
    this.crackle = ctx.createGain();
    this.crackle.gain.value = 1;
    this.noise.connect(bp).connect(hp).connect(this.noiseGain).connect(this.crackle).connect(this.out);
    this.noise.start();

    this.sigGain = ctx.createGain();
    this.sigGain.gain.value = 0;
    this.sigGain.connect(this.out);
    this.nodes.push(bp, hp, wob, wobAmt);
  }

  setPower(on: boolean) {
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(on ? 0.55 : 0, t, on ? 0.25 : 0.08);
  }

  /** strength 0..1 of the best signal at the needle; null kind = nothing near. */
  update(kind: Kind | null, voice: string, s: number) {
    const t = this.ctx.currentTime;
    this.noiseGain.gain.setTargetAtTime(0.03 + 0.17 * (1 - s) ** 1.5, t, 0.05);
    if (kind !== this.kind || voice !== this.voice) this.swap(kind, voice);
    this.sigGain.gain.setTargetAtTime(kind ? 0.32 * s ** 1.3 : 0, t, 0.06);
  }

  private stopVoice() {
    for (const c of this.cleanups) c();
    this.cleanups = [];
    for (const n of this.voiceNodes) {
      try {
        (n as OscillatorNode).stop?.();
      } catch {
        /* already stopped */
      }
      n.disconnect();
    }
    this.voiceNodes = [];
  }
  private voiceNodes: AudioNode[] = [];

  private swap(kind: Kind | null, voice: string) {
    this.stopVoice();
    this.kind = kind;
    this.voice = voice;
    if (!kind) return;
    if (kind === 'voice') this.speech(voice);
    else if (kind === 'music') this.music(voice);
    else this.morse(voice);
  }

  /** A murmur with the rhythm of speech: a buzzy source through moving formants, gated in syllables. */
  private speech(voice: string) {
    const ctx = this.ctx;
    const pitch: Record<string, number> = { cosmo: 98, announcer: 118, coast: 125, trawler: 135, stroud: 92, alfie: 128 };
    const src = ctx.createOscillator();
    src.type = 'sawtooth';
    src.frequency.value = pitch[voice] ?? 115;
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 7;
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g2.gain.value = 0.6;
    const gate = ctx.createGain();
    gate.gain.value = 0;
    const tel = ctx.createBiquadFilter(); // telephone-ish band for ship-to-shore voices
    tel.type = 'bandpass';
    tel.frequency.value = voice === 'cosmo' || voice === 'announcer' ? 900 : 1400;
    tel.Q.value = voice === 'cosmo' || voice === 'announcer' ? 0.5 : 1.4;
    src.connect(f1).connect(g1).connect(gate);
    src.connect(f2).connect(g2).connect(gate);
    gate.connect(tel).connect(this.sigGain);
    src.start();
    this.voiceNodes.push(src, f1, f2, g1, g2, gate, tel);
    const vowels = [
      [700, 1220],
      [300, 2300],
      [500, 1800],
      [400, 900],
      [650, 1100],
    ];
    const base = src.frequency.value;
    const step = () => {
      const t = ctx.currentTime;
      const syll = 0.11 + Math.random() * 0.16;
      const pause = Math.random() < 0.18 ? 0.25 + Math.random() * 0.3 : 0.02;
      const [a, b] = vowels[Math.floor(Math.random() * vowels.length)];
      f1.frequency.setTargetAtTime(a, t, 0.03);
      f2.frequency.setTargetAtTime(b, t, 0.03);
      src.frequency.setTargetAtTime(base * (0.9 + Math.random() * 0.25), t, 0.05);
      gate.gain.setTargetAtTime(0.9, t, 0.015);
      gate.gain.setTargetAtTime(0, t + syll, 0.03);
      timer = setTimeout(step, (syll + pause) * 1000);
    };
    let timer: ReturnType<typeof setTimeout> = setTimeout(step, 10);
    this.cleanups.push(() => clearTimeout(timer));
  }

  /** Distant music: a chord that changes every bar with a tremolo, plus a little tune. */
  private music(voice: string) {
    const ctx = this.ctx;
    const progressions: Record<string, number[][]> = {
      ident: [
        [62, 66, 69],
        [67, 71, 74],
        [62, 66, 69],
        [69, 73, 76],
      ],
      pop: [
        [60, 64, 67],
        [57, 60, 64],
        [65, 69, 72],
        [67, 71, 74],
      ],
      caravel: [
        [58, 62, 65],
        [64, 68, 71],
        [58, 62, 65],
        [63, 67, 70],
      ],
    };
    const prog = progressions[voice] ?? progressions.pop;
    const oscs = [0, 1, 2].map(() => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.start();
      return o;
    });
    const mix = ctx.createGain();
    mix.gain.value = 0.3;
    const trem = ctx.createOscillator();
    trem.frequency.value = voice === 'pop' ? 6 : 4.2;
    const tremAmt = ctx.createGain();
    tremAmt.gain.value = 0.12;
    trem.connect(tremAmt).connect(mix.gain);
    trem.start();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    for (const o of oscs) o.connect(mix);
    mix.connect(lp).connect(this.sigGain);
    const melody = ctx.createOscillator();
    melody.type = 'square';
    const mg = ctx.createGain();
    mg.gain.value = 0;
    melody.connect(mg).connect(lp);
    melody.start();
    this.voiceNodes.push(...oscs, mix, trem, tremAmt, lp, melody, mg);
    const tune = voice === 'ident' ? [74, 78, 81, 83, 81] : voice === 'caravel' ? [70, 76, 70, 76] : [72, 74, 76, 79, 76, 74];
    let bar = 0;
    let note = 0;
    const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
    const tick = () => {
      const t = ctx.currentTime;
      if (note % 4 === 0) {
        const chord = prog[bar++ % prog.length];
        oscs.forEach((o, i) => o.frequency.setTargetAtTime(hz(chord[i] - 12), t, 0.02));
      }
      const m = tune[note % tune.length];
      melody.frequency.setValueAtTime(hz(m), t);
      mg.gain.setValueAtTime(0.0001, t);
      mg.gain.linearRampToValueAtTime(0.07, t + 0.01);
      mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      note++;
    };
    tick();
    const id = setInterval(tick, voice === 'pop' ? 300 : 420);
    this.cleanups.push(() => clearInterval(id));
  }

  /** Keyed Morse: a lightvessel beacon sends its letters over and over. */
  private morse(letters: string) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = 820;
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(this.sigGain);
    o.start();
    this.voiceNodes.push(o, g);
    const unit = 0.09;
    const send = () => {
      let t = ctx.currentTime + 0.05;
      for (const ch of letters) {
        for (const sym of MORSE[ch] ?? '') {
          const len = sym === '.' ? unit : unit * 3;
          g.gain.setValueAtTime(0.6, t);
          g.gain.setValueAtTime(0, t + len);
          t += len + unit;
        }
        t += unit * 2;
      }
    };
    send();
    const cycle = (letters.length * 12 + 10) * unit * 1000;
    const id = setInterval(send, cycle);
    this.cleanups.push(() => clearInterval(id));
  }

  dispose() {
    this.stopVoice();
    try {
      this.noise.stop();
    } catch {
      /* not started */
    }
    for (const n of this.nodes) n.disconnect();
    this.noise.disconnect();
    this.out.disconnect();
  }
}
