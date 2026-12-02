// Sound only: tiny WebAudio synth blips, no audio files. The context is
// created on the first user gesture (a key or a click), so browsers never
// block it; every call before that is a silent no-op.

export function createAudio() {
  let context = null;

  /** Create (or resume) the context; call from a user gesture. */
  function unlock() {
    try {
      if (!context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        context = new AudioContext();
      }
      if (context.state === 'suspended') context.resume();
    } catch {
      context = null;
    }
  }

  function tone(frequency, duration, type, gain, when = 0) {
    if (!context) return;
    try {
      const start = context.currentTime + when;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function noise(duration, gain, when = 0) {
    if (!context) return;
    try {
      const start = context.currentTime + when;
      const length = Math.max(1, Math.floor(context.sampleRate * duration));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
      const source = context.createBufferSource();
      const envelope = context.createGain();
      source.buffer = buffer;
      envelope.gain.setValueAtTime(gain, start);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(envelope);
      envelope.connect(context.destination);
      source.start(start);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  /** Play the blip for a named game event. */
  function play(name) {
    if (!context) return;
    if (name === 'correct') {
      tone(660, 0.12, 'sine', 0.18);
      tone(990, 0.16, 'sine', 0.16, 0.07);
    } else if (name === 'wild') {
      tone(523, 0.1, 'triangle', 0.18);
      tone(784, 0.1, 'triangle', 0.18, 0.06);
      tone(1047, 0.18, 'triangle', 0.18, 0.12);
    } else if (name === 'wrong') {
      tone(180, 0.22, 'sawtooth', 0.12);
      tone(140, 0.25, 'sawtooth', 0.1, 0.05);
    } else if (name === 'bomb') {
      noise(0.35, 0.25);
      tone(90, 0.4, 'sine', 0.22);
    } else if (name === 'complete') {
      tone(523, 0.12, 'triangle', 0.18);
      tone(659, 0.12, 'triangle', 0.18, 0.09);
      tone(784, 0.12, 'triangle', 0.18, 0.18);
      tone(1047, 0.24, 'triangle', 0.2, 0.27);
    } else if (name === 'over') {
      tone(392, 0.2, 'triangle', 0.16);
      tone(311, 0.2, 'triangle', 0.16, 0.16);
      tone(233, 0.4, 'triangle', 0.16, 0.32);
    } else if (name === 'click') {
      tone(880, 0.06, 'sine', 0.12);
    }
  }

  return { unlock, play };
}
