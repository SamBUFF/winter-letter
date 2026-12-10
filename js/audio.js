// Pure Web Audio API Winter Music Box + Warm Pad Synthesizer
// Supports optional custom user audio file override.

const MELODY_NOTES = [
  // Gentle winter waltz / holiday music-box motif (MIDI note, duration in beats)
  [64, 1.0], [67, 0.5], [72, 1.5],
  [71, 1.0], [69, 0.5], [67, 1.5],
  [65, 1.0], [69, 0.5], [72, 1.0], [71, 0.5],
  [67, 3.0],

  [64, 1.0], [67, 0.5], [76, 1.5],
  [74, 1.0], [72, 0.5], [71, 1.5],
  [69, 1.0], [71, 0.5], [72, 1.0], [74, 0.5],
  [72, 3.0],

  [76, 1.0], [74, 0.5], [72, 1.5],
  [71, 1.0], [69, 0.5], [67, 1.5],
  [69, 1.0], [72, 0.5], [71, 1.0], [67, 0.5],
  [64, 3.0]
];

const PAD_CHORDS = [
  [48, 55, 60, 64], // Cmaj7
  [45, 52, 57, 60], // Am7
  [41, 48, 53, 57], // Fmaj7
  [43, 50, 55, 59]  // G6
];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class WinterAudioController {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.isPlaying = false;
    this.timerId = null;
    this.stepIndex = 0;
    this.chordIndex = 0;
    this.customAudio = null;
    this.customUrl = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      // Soft algorithmic echo for warm spatial depth
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.36;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.28;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2100;

      this.delayNode.connect(echoFilter);
      echoFilter.connect(feedback);
      feedback.connect(this.delayNode);
      echoFilter.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playMusicBoxNote(freq, durSec) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.16, now);
    osc2Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.17, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(1.2, durSec * 1.45));

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);

    gain.connect(this.masterGain);
    gain.connect(this.delayNode);

    osc1.start(now);
    osc2.start(now);
    const stopAt = now + Math.max(1.4, durSec * 1.6);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  playWarmPad(chordMidis) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 820;

    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.075, now + 1.1);
    padGain.gain.linearRampToValueAtTime(0.05, now + 3.0);
    padGain.gain.exponentialRampToValueAtTime(0.0005, now + 4.4);

    filter.connect(padGain);
    padGain.connect(this.masterGain);

    chordMidis.forEach((midi) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 4.5);
    });
  }

  scheduleNext() {
    if (!this.isPlaying || this.customAudio) return;
    const [midi, beats] = MELODY_NOTES[this.stepIndex % MELODY_NOTES.length];
    const beatMs = 460;
    const durMs = beats * beatMs;

    this.playMusicBoxNote(midiToFreq(midi), durMs / 1000);
    if (this.stepIndex % 4 === 0) {
      this.playWarmPad(PAD_CHORDS[this.chordIndex % PAD_CHORDS.length]);
      this.chordIndex += 1;
    }

    this.stepIndex += 1;
    this.timerId = window.setTimeout(() => this.scheduleNext(), durMs);
  }

  async start() {
    if (this.isPlaying) return true;
    this.isPlaying = true;

    if (this.customAudio) {
      try {
        await this.customAudio.play();
        return true;
      } catch (_) {
        this.isPlaying = false;
        return false;
      }
    }

    this.ensureContext();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.75, now + 0.5);
    this.scheduleNext();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    }
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  setCustomAudioFile(file) {
    this.clearCustomAudio();
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0.72;
    this.customUrl = url;
    this.customAudio = audio;
    if (this.isPlaying) {
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
      audio.play().catch(() => {});
    }
  }

  clearCustomAudio() {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    if (this.customUrl) {
      URL.revokeObjectURL(this.customUrl);
      this.customUrl = null;
    }
    if (this.isPlaying) {
      this.ensureContext();
      this.scheduleNext();
    }
  }

  playSleighBells() {
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Ensure audible master level even if triggered on direct sleigh tap
    if (this.masterGain.gain.value < 0.1) {
      this.masterGain.gain.setValueAtTime(0.45, now);
    }

    const bellFreqs = [2637, 3136, 3520, 4186, 3136, 3951];
    bellFreqs.forEach((freq, idx) => {
      const startAt = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 1.5, startAt);

      const otGain = this.ctx.createGain();
      otGain.gain.setValueAtTime(0.18, startAt);

      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(0.09, startAt + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, startAt + 0.42);

      osc.connect(g);
      overtone.connect(otGain);
      otGain.connect(g);
      g.connect(this.masterGain);
      g.connect(this.delayNode);

      osc.start(startAt);
      overtone.start(startAt);
      osc.stop(startAt + 0.46);
      overtone.stop(startAt + 0.46);
    });
  }
}
