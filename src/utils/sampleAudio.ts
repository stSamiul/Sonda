import type { Track } from '../types/audio';

/**
 * Generates a real playable 16-bit stereo PCM WAV audio File in browser memory
 * so users can test Sonda's reels, spectrum visualizer, and 5-band EQ immediately.
 */
export function createDemoTapeTrack(): Track {
  const sampleRate = 22050;
  const durationSec = 16;
  const numSamples = sampleRate * durationSec;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // Standard RIFF/WAVE header
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // Warm ambient chord progression (Fm9 -> DbMaj7 -> AbMaj7 -> Eb6)
  const chords = [
    [174.61, 207.65, 261.63, 392.0],
    [138.59, 174.61, 207.65, 261.63],
    [207.65, 261.63, 311.13, 392.0],
    [155.56, 196.0, 233.08, 311.13],
  ];

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const chordIdx = Math.floor((t / durationSec) * chords.length) % chords.length;
    const chordPos = (t % (durationSec / chords.length)) / (durationSec / chords.length);
    const chord = chords[chordIdx];

    // Gentle swell envelope + subtle bass pulse for spectrum visualizer richness
    const env = Math.sin(Math.PI * chordPos) * 0.75 + 0.25;
    const fadeEdge =
      t < 0.25 ? t / 0.25 : t > durationSec - 0.25 ? (durationSec - t) / 0.25 : 1;

    let left = 0;
    let right = 0;

    // Warm bass sub-harmonic (60-120 Hz range for EQ testing)
    const bassFreq = chord[0] * 0.5;
    const bassPulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.5 * t);
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.28 * bassPulse;

    left += bass;
    right += bass;

    // Pad voices with gentle stereo detune
    for (let v = 0; v < chord.length; v++) {
      const f = chord[v];
      const shimmer = Math.sin(2 * Math.PI * (f * 2) * t) * 0.04;
      left += Math.sin(2 * Math.PI * (f - 0.35) * t) * 0.14 + shimmer;
      right += Math.sin(2 * Math.PI * (f + 0.35) * t) * 0.14 + shimmer;
    }

    const lSample = Math.max(-1, Math.min(1, left * env * fadeEdge * 0.65));
    const rSample = Math.max(-1, Math.min(1, right * env * fadeEdge * 0.65));

    view.setInt16(offset, Math.round(lSample * 32767), true);
    view.setInt16(offset + 2, Math.round(rSample * 32767), true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const file = new File([blob], 'Sonda Demo Tape - Warm Horizon.wav', {
    type: 'audio/wav',
    lastModified: Date.now(),
  });

  return {
    id: `sonda-demo-tape-${file.size}`,
    fileName: file.name,
    title: 'Warm Horizon (Demo Tape)',
    artist: 'Sonda Audio Check',
    album: 'Built-In Test Loop',
    duration: durationSec,
    relativePath: file.name,
    sizeBytes: file.size,
    file,
  };
}
