export type MechanicalSoundType = 'press' | 'toggle' | 'skip' | 'latch';

let clickCtx: AudioContext | null = null;

function getClickContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!clickCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    clickCtx = new AudioCtx();
  }
  if (clickCtx.state === 'suspended') {
    clickCtx.resume().catch(() => {});
  }
  return clickCtx;
}

export function playMechanicalSound(type: MechanicalSoundType, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getClickContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  try {
    if (type === 'latch') {
      // Two-stage cassette door latch thud + micro click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.065);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);

      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = 'square';
      snapOsc.frequency.setValueAtTime(1400, now + 0.055);
      snapOsc.frequency.exponentialRampToValueAtTime(420, now + 0.075);
      snapGain.gain.setValueAtTime(0.04, now + 0.055);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      snapOsc.connect(snapGain);
      snapGain.connect(ctx.destination);
      snapOsc.start(now + 0.055);
      snapOsc.stop(now + 0.085);
      return;
    }

    // Short filtered noise burst + tactile switch impulse
    const duration = type === 'press' ? 0.024 : 0.018;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      type === 'press' ? 2100 : type === 'skip' ? 2700 : 3200,
      now
    );
    filter.Q.setValueAtTime(2.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(type === 'press' ? 0.16 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Subtle body thump for main transport key
    if (type === 'press') {
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(195, now);
      thump.frequency.exponentialRampToValueAtTime(68, now + 0.028);
      thumpGain.gain.setValueAtTime(0.09, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      thump.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.035);
    }
  } catch {
    // Ignore audio context restrictions before user interaction
  }
}
