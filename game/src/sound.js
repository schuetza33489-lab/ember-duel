// Synthesised sound for Ember Duel: short WebAudio blips, no audio files.
// The context is created on the first user gesture, as browsers require.
export function createSound() {
  const sound = {
    muted: false,
    context: null,
  };

  function ensureContext() {
    if (!sound.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      sound.context = new AudioContext();
    }
    if (sound.context.state === 'suspended') void sound.context.resume();
    return sound.context;
  }

  function tone(frequency, duration, type, gain, when = 0) {
    if (sound.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  return {
    get muted() {
      return sound.muted;
    },
    toggleMute() {
      sound.muted = !sound.muted;
      return sound.muted;
    },
    unlock() {
      ensureContext();
    },
    click() {
      tone(660, 0.06, 'triangle', 0.12);
    },
    select() {
      tone(520, 0.07, 'sine', 0.12);
      tone(780, 0.08, 'sine', 0.1, 0.05);
    },
    playCard() {
      tone(392, 0.12, 'triangle', 0.16);
      tone(523, 0.14, 'triangle', 0.14, 0.07);
    },
    attack() {
      tone(180, 0.14, 'sawtooth', 0.16);
      tone(90, 0.2, 'square', 0.12, 0.05);
    },
    hurt() {
      tone(140, 0.25, 'sawtooth', 0.14);
    },
    heal() {
      tone(523, 0.16, 'sine', 0.12);
      tone(784, 0.2, 'sine', 0.1, 0.09);
    },
    draw() {
      tone(880, 0.05, 'sine', 0.08);
    },
    turn() {
      tone(440, 0.09, 'triangle', 0.1);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, index) => tone(freq, 0.28, 'triangle', 0.16, index * 0.13));
    },
    lose() {
      [392, 330, 262, 196].forEach((freq, index) => tone(freq, 0.3, 'sawtooth', 0.1, index * 0.15));
    },
  };
}
