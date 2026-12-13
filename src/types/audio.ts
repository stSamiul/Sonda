export type RepeatMode = 'off' | 'all' | 'one';

export type EQPresetName = 'Flat' | 'Bass Boost' | 'Vocal' | 'Electronic' | 'Rock' | 'Custom';

export interface Track {
  id: string;
  fileName: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl?: string;
  relativePath: string;
  sizeBytes: number;
  file: File;
}

export interface EQBandDefinition {
  frequency: number;
  label: string;
  type: BiquadFilterType;
  q: number;
}

export const EQ_BANDS: EQBandDefinition[] = [
  { frequency: 60, label: '60 Hz', type: 'lowshelf', q: 0.7 },
  { frequency: 230, label: '230 Hz', type: 'peaking', q: 1.0 },
  { frequency: 910, label: '910 Hz', type: 'peaking', q: 1.0 },
  { frequency: 3600, label: '3.6 kHz', type: 'peaking', q: 1.0 },
  { frequency: 14000, label: '14 kHz', type: 'highshelf', q: 0.7 },
];

export const EQ_PRESETS: Record<Exclude<EQPresetName, 'Custom'>, number[]> = {
  Flat: [0, 0, 0, 0, 0],
  'Bass Boost': [6.5, 4.0, 0.5, -0.5, 1.0],
  Vocal: [-2.0, 1.0, 4.5, 3.5, 1.0],
  Electronic: [5.0, 2.5, -1.0, 3.0, 4.5],
  Rock: [4.5, 1.5, -1.5, 2.5, 4.0],
};

export interface UserPreferences {
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  eqEnabled: boolean;
  eqGains: number[];
  eqPreset: EQPresetName;
  clicksEnabled: boolean;
  theme: 'dark' | 'light';
}
