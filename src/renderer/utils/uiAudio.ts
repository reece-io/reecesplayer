import type {
  BuiltInMusicTrackId,
  MusicLibrarySettings,
  MusicTrackItem,
  NavTab,
} from '@shared/types';
import { DEFAULT_MUSIC_LIBRARY_SETTINGS } from '@shared/defaults';

export type AmbientMood = 'home' | 'vault' | 'media' | 'stream' | 'settings';

export interface BuiltInTrackMeta {
  id: BuiltInMusicTrackId;
  title: string;
  subtitle: string;
  instruments: string;
  bpm: number;
}

export const BUILT_IN_MUSIC_TRACKS: BuiltInTrackMeta[] = [
  {
    id: 'morning-horizon',
    title: 'Morning Horizon',
    subtitle: 'Uplifting, peaceful console theme with warm Rhodes piano & sparkling harp',
    instruments: 'Rhodes Piano · Acoustic Harp · Soft Strings · Bell Melody',
    bpm: 76,
  },
  {
    id: 'starlight-lounge',
    title: 'Starlight Lounge',
    subtitle: 'Cozy, cheerful living-room groove with electric piano & thumb-piano kalimba',
    instruments: 'Electric Piano · Kalimba · Warm Marimba Bass · Silk Pad',
    bpm: 82,
  },
  {
    id: 'sunny-courtyard',
    title: 'Sunny Courtyard',
    subtitle: 'Bright, tranquil daytime melody with fingerpicked guitar & gentle strings',
    instruments: 'Acoustic Guitar · Legato Strings · Soft Marimba · Warm Cello',
    bpm: 72,
  },
  {
    id: 'blockworld-dawn',
    title: 'Blockworld Dawn',
    subtitle: 'Minecraft-inspired sparse warm felt piano & nostalgic cello swells',
    instruments: 'Felt Piano · Warm Cello Pad · Soft Room Echo · Distant Chime',
    bpm: 66,
  },
  {
    id: 'quiet-meadow',
    title: 'Quiet Meadow',
    subtitle: 'Gentle acoustic felt piano arpeggios & sunlit glass bell harmonics',
    instruments: 'Felt Piano · Gentle Arpeggios · Sunlit Bells · Silk Strings',
    bpm: 70,
  },
  {
    id: 'pixel-hearth',
    title: 'Pixel Hearth',
    subtitle: 'Minecraft-style slow solo felt piano with rubato warmth & deep cello sustain',
    instruments: 'Solo Felt Piano · Bowed Cello · Living-Room Reverb · Warm Sub',
    bpm: 62,
  },
  {
    id: 'cloudy-overworld',
    title: 'Cloudy Overworld',
    subtitle: 'Uplifting major-7th felt piano chords, distant marimba & airy sky strings',
    instruments: 'Felt Piano · Wooden Marimba Echoes · Legato Strings · Space Reverb',
    bpm: 68,
  },
  {
    id: 'lantern-valley',
    title: 'Lantern Valley',
    subtitle: 'Peaceful twilight piano & acoustic harp duet with warm low strings',
    instruments: 'Felt Piano · Acoustic Harp · Low Cello · Twilight Bells',
    bpm: 64,
  },
  {
    id: 'nebula-drift',
    title: 'Nebula Drift',
    subtitle: 'Lush musical poly-synth melody over warm analog console chords',
    instruments: 'Analog Poly-Synth · Melodic Lead · Deep Bass · Stereo Echo',
    bpm: 78,
  },
  {
    id: 'velvet-horizon',
    title: 'Velvet Horizon',
    subtitle: 'Dreamy Rhodes chords paired with a melodic glass-synth lead & warm bass',
    instruments: 'Dreamy Rhodes · Glass Synth Lead · Harp Pluck · Warm Bass',
    bpm: 80,
  },
  {
    id: 'pure-432-sanctuary',
    title: '432Hz Pure Sanctuary',
    subtitle: 'Calm evolving pure 432Hz harmonic pads & crystalline shimmers',
    instruments: 'Pure 432Hz Harmonic Pads · Sub Foundation · Glass Shimmer',
    bpm: 0,
  },
];

export const CYCLABLE_BUILT_IN_TRACKS: Array<
  Exclude<BuiltInMusicTrackId, 'pure-432-sanctuary'>
> = [
  'morning-horizon',
  'starlight-lounge',
  'sunny-courtyard',
  'blockworld-dawn',
  'quiet-meadow',
  'pixel-hearth',
  'cloudy-overworld',
  'lantern-valley',
  'nebula-drift',
  'velvet-horizon',
];

/**
 * Pure A4 = 432Hz equal-temperament frequency converter.
 * Every single pitch in all built-in songs and Foley cues is derived strictly from this function.
 */
const A4_REFERENCE_HZ = 432;

export function midiTo432Hz(midi: number): number {
  return A4_REFERENCE_HZ * Math.pow(2, (midi - 69) / 12);
}

interface MoodConfig {
  filterHz: number;
  chordsMidi: number[][];
  shimmerMidiPool: number[];
}

const MOOD_PRESETS: Record<AmbientMood, MoodConfig> = {
  home: {
    filterHz: 540,
    chordsMidi: [
      [48, 55, 62, 64],
      [53, 57, 64, 67],
      [45, 55, 59, 64],
      [50, 55, 62, 67],
    ],
    shimmerMidiPool: [74, 76, 79, 83, 86],
  },
  vault: {
    filterHz: 460,
    chordsMidi: [
      [50, 57, 60, 64],
      [46, 53, 60, 64],
      [43, 53, 57, 62],
      [45, 52, 59, 62],
    ],
    shimmerMidiPool: [72, 74, 76, 81, 84],
  },
  media: {
    filterHz: 380,
    chordsMidi: [
      [47, 52, 59, 62],
      [48, 55, 59, 64],
      [45, 52, 57, 62],
      [47, 54, 59, 64],
    ],
    shimmerMidiPool: [71, 74, 76, 79],
  },
  stream: {
    filterHz: 330,
    chordsMidi: [
      [45, 52, 59, 64],
      [48, 55, 59, 64],
    ],
    shimmerMidiPool: [72, 76, 79],
  },
  settings: {
    filterHz: 495,
    chordsMidi: [
      [50, 55, 59, 66],
      [50, 57, 62, 66],
      [47, 55, 59, 64],
      [48, 55, 62, 67],
    ],
    shimmerMidiPool: [74, 78, 79, 83, 86],
  },
};

interface SongBar {
  bass: number;
  chord: number[];
  arp: Array<number | null>; // 8 eighth-note steps per bar
  melody: Array<number | null>; // 8 eighth-note steps per bar
}

interface MultiInstrumentSongDef {
  bpm: number;
  leadInstrument: 'bell' | 'kalimba' | 'strings' | 'felt-piano' | 'poly-synth' | 'glass-lead';
  pluckInstrument: 'harp' | 'marimba' | 'guitar' | 'felt-piano' | 'poly-arp';
  chordInstrument: 'rhodes' | 'guitar' | 'felt-piano' | 'poly-synth';
  sparsePad?: boolean;
  useCelloBass?: boolean;
  rubatoMs?: number;
  bars: SongBar[];
}

// 8-bar calm, happy, peaceful looping multi-instrument compositions (all tuned via midiTo432Hz)
const MULTI_INSTRUMENT_SONGS: Record<
  Exclude<BuiltInMusicTrackId, 'pure-432-sanctuary'>,
  MultiInstrumentSongDef
> = {
  // Morning Horizon: Warm C Major / Lydian uplift (Cmaj9 -> Am9 -> Fmaj9 -> G6/9, with joyful B-section turnaround)
  'morning-horizon': {
    bpm: 76,
    leadInstrument: 'bell',
    pluckInstrument: 'harp',
    chordInstrument: 'rhodes',
    bars: [
      {
        bass: 48,
        chord: [60, 64, 67, 71, 74],
        arp: [60, 67, 71, 74, 76, 74, 71, 67],
        melody: [76, null, 79, null, 83, null, 79, 76],
      },
      {
        bass: 45,
        chord: [57, 64, 67, 71, 72],
        arp: [57, 64, 67, 72, 76, 72, 67, 64],
        melody: [74, null, 72, null, 76, null, null, null],
      },
      {
        bass: 41,
        chord: [57, 60, 64, 67, 72],
        arp: [53, 60, 64, 69, 72, 69, 64, 60],
        melody: [72, null, 74, 76, 79, null, 76, null],
      },
      {
        bass: 43,
        chord: [59, 62, 67, 69, 74],
        arp: [55, 62, 67, 71, 74, 71, 67, 62],
        melody: [74, null, 76, null, 74, null, 71, null],
      },
      {
        bass: 48,
        chord: [60, 64, 67, 71, 76],
        arp: [60, 67, 72, 76, 79, 76, 72, 67],
        melody: [79, null, 83, null, 84, null, 83, 79],
      },
      {
        bass: 52,
        chord: [59, 64, 67, 71, 74],
        arp: [59, 64, 67, 74, 76, 74, 67, 64],
        melody: [76, null, 74, null, 71, null, 74, null],
      },
      {
        bass: 41,
        chord: [57, 60, 64, 69, 72],
        arp: [53, 60, 65, 69, 72, 76, 72, 69],
        melody: [76, null, 79, null, 76, 74, 72, null],
      },
      {
        bass: 43,
        chord: [59, 62, 67, 71, 74],
        arp: [55, 62, 67, 71, 74, 79, 74, 71],
        melody: [74, null, 71, null, 72, null, null, null],
      },
    ],
  },

  // Starlight Lounge: Cheerful cozy F Major lounge (Fmaj9 -> Dm9 -> Bbmaj9 -> C9sus4)
  'starlight-lounge': {
    bpm: 82,
    leadInstrument: 'kalimba',
    pluckInstrument: 'marimba',
    chordInstrument: 'rhodes',
    bars: [
      {
        bass: 41,
        chord: [57, 60, 64, 67, 69],
        arp: [53, null, 60, 64, null, 69, 67, null],
        melody: [72, null, 74, 77, null, 76, 72, null],
      },
      {
        bass: 50,
        chord: [57, 60, 64, 69, 72],
        arp: [50, null, 57, 60, null, 64, 69, null],
        melody: [74, null, 72, 69, null, 72, null, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 69, 72],
        arp: [58, null, 62, 65, null, 69, 72, null],
        melody: [77, null, 76, 74, null, 72, 74, null],
      },
      {
        bass: 48,
        chord: [58, 62, 65, 67, 72],
        arp: [55, null, 60, 65, null, 67, 70, null],
        melody: [76, null, 74, null, 72, null, 69, null],
      },
      {
        bass: 41,
        chord: [57, 60, 64, 69, 72],
        arp: [53, null, 60, 65, null, 69, 72, null],
        melody: [81, null, 79, 77, null, 76, 74, null],
      },
      {
        bass: 45,
        chord: [57, 60, 64, 67, 72],
        arp: [57, null, 60, 64, null, 67, 72, null],
        melody: [72, null, 74, 76, null, 79, null, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 69, 74],
        arp: [58, null, 62, 65, null, 69, 74, null],
        melody: [77, null, 74, 72, null, 69, 72, null],
      },
      {
        bass: 48,
        chord: [60, 64, 67, 70, 74],
        arp: [55, null, 60, 64, null, 67, 72, null],
        melody: [74, null, 76, null, 72, null, null, null],
      },
    ],
  },

  // Sunny Courtyard: Peaceful bright G Major acoustic + soaring strings (Gmaj9 -> Em9 -> Cmaj9 -> D6/9)
  'sunny-courtyard': {
    bpm: 72,
    leadInstrument: 'strings',
    pluckInstrument: 'guitar',
    chordInstrument: 'guitar',
    bars: [
      {
        bass: 43,
        chord: [55, 59, 62, 66, 69],
        arp: [55, 62, 66, 71, 69, 66, 62, 59],
        melody: [74, null, null, 76, 78, null, 74, null],
      },
      {
        bass: 40,
        chord: [55, 59, 62, 66, 67],
        arp: [52, 59, 64, 67, 71, 67, 64, 59],
        melody: [71, null, null, 74, 76, null, null, null],
      },
      {
        bass: 48,
        chord: [55, 60, 64, 67, 71],
        arp: [48, 55, 60, 64, 67, 71, 67, 64],
        melody: [76, null, 74, 71, 74, null, 71, null],
      },
      {
        bass: 50,
        chord: [57, 62, 66, 69, 71],
        arp: [50, 57, 62, 66, 69, 66, 62, 57],
        melody: [69, null, null, 71, 74, null, null, null],
      },
      {
        bass: 43,
        chord: [55, 59, 62, 66, 71],
        arp: [55, 62, 67, 71, 74, 71, 67, 62],
        melody: [79, null, null, 78, 76, null, 74, null],
      },
      {
        bass: 47,
        chord: [54, 59, 62, 66, 69],
        arp: [54, 59, 62, 66, 71, 66, 62, 59],
        melody: [74, null, 71, null, 74, null, null, null],
      },
      {
        bass: 48,
        chord: [55, 60, 64, 67, 71],
        arp: [48, 55, 60, 64, 67, 71, 74, 71],
        melody: [76, null, 79, null, 78, null, 74, null],
      },
      {
        bass: 50,
        chord: [57, 62, 66, 69, 74],
        arp: [50, 57, 62, 66, 69, 74, 69, 66],
        melody: [74, null, 71, null, 71, null, null, null],
      },
    ],
  },

  // Blockworld Dawn: Minecraft-inspired sparse warm felt piano & gentle cello/pad swells (C Major / A minor nostalgia)
  'blockworld-dawn': {
    bpm: 66,
    leadInstrument: 'felt-piano',
    pluckInstrument: 'felt-piano',
    chordInstrument: 'felt-piano',
    sparsePad: true,
    bars: [
      {
        bass: 48,
        chord: [60, 67, 72],
        arp: [null, null, 64, null, null, 67, null, null],
        melody: [76, null, null, null, 74, null, 72, null],
      },
      {
        bass: 41,
        chord: [57, 65, 69],
        arp: [null, null, 60, null, null, 64, null, null],
        melody: [72, null, null, 69, null, null, null, null],
      },
      {
        bass: 45,
        chord: [57, 64, 72],
        arp: [null, 60, null, null, 67, null, null, null],
        melody: [76, null, null, 79, null, null, 76, null],
      },
      {
        bass: 43,
        chord: [55, 62, 71],
        arp: [null, null, 62, null, null, 67, null, null],
        melody: [74, null, null, null, 71, null, null, null],
      },
      {
        bass: 48,
        chord: [60, 67, 74],
        arp: [null, null, 64, null, 67, null, null, null],
        melody: [79, null, null, 76, null, null, 74, null],
      },
      {
        bass: 41,
        chord: [53, 60, 69],
        arp: [null, 60, null, null, 64, null, null, null],
        melody: [72, null, null, null, 74, null, 72, null],
      },
      {
        bass: 50,
        chord: [57, 62, 69],
        arp: [null, null, 65, null, null, 64, null, null],
        melody: [69, null, null, 72, null, null, null, null],
      },
      {
        bass: 43,
        chord: [55, 62, 67],
        arp: [null, null, 59, null, 62, null, null, null],
        melody: [71, null, null, null, 72, null, null, null],
      },
    ],
  },

  // Quiet Meadow: Minecraft-inspired gentle acoustic felt piano arpeggios & distant bell harmonics (F Major / D minor)
  'quiet-meadow': {
    bpm: 70,
    leadInstrument: 'bell',
    pluckInstrument: 'felt-piano',
    chordInstrument: 'felt-piano',
    sparsePad: true,
    bars: [
      {
        bass: 41,
        chord: [53, 60, 65, 69],
        arp: [53, null, 60, 64, 65, null, 69, null],
        melody: [77, null, null, null, 76, null, 72, null],
      },
      {
        bass: 48,
        chord: [55, 60, 64, 67],
        arp: [48, null, 55, 60, 64, null, 67, null],
        melody: [74, null, null, 72, null, null, null, null],
      },
      {
        bass: 50,
        chord: [57, 62, 65, 69],
        arp: [50, null, 57, 60, 62, null, 65, null],
        melody: [72, null, null, 74, 77, null, null, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 69],
        arp: [46, null, 53, 58, 62, null, 65, null],
        melody: [76, null, null, null, 74, null, 72, null],
      },
      {
        bass: 41,
        chord: [53, 60, 65, 72],
        arp: [53, null, 60, 65, 69, null, 72, null],
        melody: [81, null, null, 79, 77, null, null, null],
      },
      {
        bass: 45,
        chord: [57, 60, 64, 69],
        arp: [45, null, 52, 57, 60, null, 64, null],
        melody: [76, null, null, 72, null, null, null, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 69],
        arp: [46, null, 53, 58, 62, null, 69, null],
        melody: [74, null, null, 72, 69, null, null, null],
      },
      {
        bass: 48,
        chord: [55, 60, 64, 67],
        arp: [48, null, 55, 60, 64, null, 67, null],
        melody: [72, null, null, null, null, null, null, null],
      },
    ],
  },

  // Pixel Hearth: Slow, nostalgic solo felt piano with rubato phrasing & warm cello sustain (A Major / F#m, 432Hz)
  'pixel-hearth': {
    bpm: 62,
    leadInstrument: 'felt-piano',
    pluckInstrument: 'felt-piano',
    chordInstrument: 'felt-piano',
    sparsePad: true,
    useCelloBass: true,
    rubatoMs: 14,
    bars: [
      {
        bass: 45,
        chord: [57, 64, 69, 73],
        arp: [null, null, 61, null, null, 64, null, null],
        melody: [76, null, null, 73, null, null, 71, null],
      },
      {
        bass: 50,
        chord: [57, 62, 66, 73],
        arp: [null, null, 62, null, null, 66, null, null],
        melody: [69, null, null, null, 73, null, null, null],
      },
      {
        bass: 42,
        chord: [54, 61, 64, 69],
        arp: [null, 61, null, null, 64, null, null, null],
        melody: [73, null, null, 76, null, null, 73, null],
      },
      {
        bass: 40,
        chord: [56, 59, 64, 69],
        arp: [null, null, 59, null, null, 64, null, null],
        melody: [71, null, null, null, 68, null, null, null],
      },
      {
        bass: 45,
        chord: [57, 64, 68, 73],
        arp: [null, null, 64, null, null, 69, null, null],
        melody: [81, null, null, 76, null, null, 73, null],
      },
      {
        bass: 49,
        chord: [56, 61, 64, 68],
        arp: [null, 61, null, null, 64, null, null, null],
        melody: [71, null, null, null, 73, null, 71, null],
      },
      {
        bass: 50,
        chord: [57, 62, 66, 73],
        arp: [null, null, 66, null, null, 69, null, null],
        melody: [69, null, null, 71, 73, null, null, null],
      },
      {
        bass: 40,
        chord: [56, 59, 64, 69],
        arp: [null, null, 59, null, 64, null, null, null],
        melody: [71, null, null, null, 69, null, null, null],
      },
    ],
  },

  // Cloudy Overworld: Airy, uplifting major-7th felt piano chords, distant marimba echoes & sky strings (Eb Major)
  'cloudy-overworld': {
    bpm: 68,
    leadInstrument: 'strings',
    pluckInstrument: 'marimba',
    chordInstrument: 'felt-piano',
    sparsePad: true,
    rubatoMs: 8,
    bars: [
      {
        bass: 51,
        chord: [63, 67, 70, 74],
        arp: [63, null, 70, null, 74, null, 79, null],
        melody: [79, null, null, 82, null, null, 79, null],
      },
      {
        bass: 48,
        chord: [60, 63, 67, 70, 74],
        arp: [60, null, 67, null, 70, null, 74, null],
        melody: [75, null, null, 74, null, null, null, null],
      },
      {
        bass: 44,
        chord: [56, 60, 63, 67],
        arp: [56, null, 63, null, 67, null, 72, null],
        melody: [74, null, null, 75, 79, null, 75, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 67, 70],
        arp: [58, null, 65, null, 67, null, 70, null],
        melody: [74, null, null, null, 70, null, null, null],
      },
      {
        bass: 51,
        chord: [63, 67, 70, 74, 79],
        arp: [63, null, 70, null, 75, null, 79, null],
        melody: [84, null, null, 82, null, null, 79, null],
      },
      {
        bass: 43,
        chord: [58, 62, 67, 70],
        arp: [55, null, 62, null, 67, null, 74, null],
        melody: [79, null, null, 75, null, null, 74, null],
      },
      {
        bass: 44,
        chord: [56, 60, 63, 67, 72],
        arp: [56, null, 63, null, 68, null, 72, null],
        melody: [75, null, null, 79, null, null, 75, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 70],
        arp: [58, null, 65, null, 70, null, 74, null],
        melody: [74, null, null, null, 75, null, null, null],
      },
    ],
  },

  // Lantern Valley: Peaceful twilight felt piano & acoustic harp duet with gentle low cello & bell overtones (D Major)
  'lantern-valley': {
    bpm: 64,
    leadInstrument: 'bell',
    pluckInstrument: 'harp',
    chordInstrument: 'felt-piano',
    sparsePad: true,
    useCelloBass: true,
    rubatoMs: 10,
    bars: [
      {
        bass: 50,
        chord: [62, 66, 69, 73],
        arp: [62, 69, 73, null, 74, 73, 69, null],
        melody: [78, null, null, null, 81, null, 78, null],
      },
      {
        bass: 47,
        chord: [59, 62, 66, 69],
        arp: [59, 66, 69, null, 73, 69, 66, null],
        melody: [76, null, null, 74, null, null, null, null],
      },
      {
        bass: 43,
        chord: [55, 59, 62, 66],
        arp: [55, 62, 66, null, 71, 66, 62, null],
        melody: [74, null, null, 76, 78, null, null, null],
      },
      {
        bass: 45,
        chord: [57, 61, 64, 69],
        arp: [57, 64, 69, null, 73, 69, 64, null],
        melody: [76, null, null, null, 73, null, null, null],
      },
      {
        bass: 50,
        chord: [62, 66, 69, 74],
        arp: [62, 69, 74, null, 78, 74, 69, null],
        melody: [81, null, null, 78, null, null, 74, null],
      },
      {
        bass: 54,
        chord: [61, 66, 69, 73],
        arp: [61, 66, 69, null, 73, 69, 66, null],
        melody: [78, null, null, 76, null, null, null, null],
      },
      {
        bass: 43,
        chord: [59, 62, 66, 69],
        arp: [55, 62, 66, null, 71, 69, 66, null],
        melody: [74, null, null, 76, 74, null, 73, null],
      },
      {
        bass: 45,
        chord: [57, 62, 64, 69],
        arp: [57, 64, 69, null, 73, 69, 64, null],
        melody: [74, null, null, null, null, null, null, null],
      },
    ],
  },

  // Nebula Drift: Lush musical poly-synth melody + warm analog chord progression (D Major / B minor cosmic glow)
  'nebula-drift': {
    bpm: 78,
    leadInstrument: 'poly-synth',
    pluckInstrument: 'poly-arp',
    chordInstrument: 'poly-synth',
    bars: [
      {
        bass: 50,
        chord: [62, 66, 69, 73, 76],
        arp: [62, 69, 73, 76, 73, 69, 66, 62],
        melody: [78, null, 81, null, 85, null, 81, null],
      },
      {
        bass: 47,
        chord: [59, 62, 66, 69, 73],
        arp: [59, 66, 69, 73, 69, 66, 62, 59],
        melody: [76, null, 74, null, 78, null, null, null],
      },
      {
        bass: 43,
        chord: [55, 59, 62, 66, 69],
        arp: [55, 62, 66, 71, 69, 66, 62, 59],
        melody: [74, null, 76, 78, 81, null, 78, null],
      },
      {
        bass: 45,
        chord: [57, 61, 64, 69, 71],
        arp: [57, 64, 69, 73, 71, 69, 64, 61],
        melody: [76, null, null, 74, 73, null, null, null],
      },
      {
        bass: 50,
        chord: [62, 66, 69, 73, 78],
        arp: [62, 69, 74, 78, 81, 78, 74, 69],
        melody: [81, null, 85, null, 86, null, 85, 81],
      },
      {
        bass: 54,
        chord: [61, 66, 69, 73, 76],
        arp: [61, 66, 69, 73, 76, 73, 69, 66],
        melody: [78, null, 76, null, 73, null, 76, null],
      },
      {
        bass: 43,
        chord: [59, 62, 66, 69, 74],
        arp: [55, 62, 66, 71, 74, 71, 66, 62],
        melody: [78, null, 81, null, 78, 76, 74, null],
      },
      {
        bass: 45,
        chord: [57, 62, 64, 69, 73],
        arp: [57, 64, 69, 73, 76, 73, 69, 64],
        melody: [76, null, 73, null, 74, null, null, null],
      },
    ],
  },

  // Velvet Horizon: Dreamy Rhodes + melodic glass synth lead + warm bass (Eb Major / C minor smooth console groove)
  'velvet-horizon': {
    bpm: 80,
    leadInstrument: 'glass-lead',
    pluckInstrument: 'harp',
    chordInstrument: 'rhodes',
    bars: [
      {
        bass: 51,
        chord: [63, 67, 70, 74, 77],
        arp: [63, null, 70, 74, null, 77, 74, null],
        melody: [79, null, 82, 84, null, 82, 79, null],
      },
      {
        bass: 48,
        chord: [60, 63, 67, 70, 74],
        arp: [60, null, 67, 70, null, 74, 70, null],
        melody: [77, null, 75, null, 79, null, null, null],
      },
      {
        bass: 44,
        chord: [56, 60, 63, 67, 70],
        arp: [56, null, 63, 67, null, 72, 70, null],
        melody: [75, null, 77, 79, null, 82, 79, null],
      },
      {
        bass: 46,
        chord: [58, 62, 65, 70, 72],
        arp: [58, null, 65, 70, null, 74, 70, null],
        melody: [77, null, 75, null, 74, null, 70, null],
      },
      {
        bass: 51,
        chord: [63, 67, 70, 74, 79],
        arp: [63, null, 70, 75, null, 79, 75, null],
        melody: [84, null, 82, 79, null, 77, 75, null],
      },
      {
        bass: 43,
        chord: [58, 62, 65, 70, 74],
        arp: [55, null, 62, 67, null, 70, 74, null],
        melody: [79, null, 77, null, 74, null, 77, null],
      },
      {
        bass: 44,
        chord: [56, 60, 63, 67, 72],
        arp: [56, null, 63, 67, null, 72, 75, null],
        melody: [79, null, 82, null, 79, 77, 75, null],
      },
      {
        bass: 46,
        chord: [58, 63, 65, 70, 74],
        arp: [58, null, 65, 68, null, 70, 74, null],
        melody: [77, null, 74, null, 75, null, null, null],
      },
    ],
  },
};

interface PadVoice {
  oscFundamental: OscillatorNode;
  oscOctave: OscillatorNode;
  octaveGain: GainNode;
  gain: GainNode;
  panner: StereoPannerNode | null;
}

interface ActiveDeckHandle {
  kind: 'song' | 'sanctuary';
  trackId: BuiltInMusicTrackId;
  gainNode: GainNode;
  cleanup: () => void;
}

class UiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private reverbBuffer: AudioBuffer | null = null;

  // Shared lush living-room reverb + stereo delay bus
  private musicBusGain: GainNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private delayLeft: DelayNode | null = null;
  private musicFxNodes: AudioNode[] = [];

  // Dual-deck overlapping crossfade state
  private activeDeck: ActiveDeckHandle | null = null;
  private retiringDecks = new Set<ActiveDeckHandle>();

  // Multi-instrument song sequencer state
  private songRunning = false;
  private songStepTimer: number | null = null;
  private songBarIdx = 0;
  private songStepIdx = 0;

  // Pure 432Hz sanctuary synth graph
  private padFilter: BiquadFilterNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private padVoices: PadVoice[] = [];
  private sanctuaryRunning = false;
  private chordTimer: number | null = null;
  private shimmerTimer: number | null = null;
  private chordIndex = 0;
  private mood: AmbientMood = 'home';

  // Open-Source / Custom Music Library (<audio> via local-media://)
  private customAudioEl: HTMLAudioElement | null = null;
  private customFadeRaf: number | null = null;
  private customLastFadeTs = 0;
  private customCurrentGain = 0;
  private customLoadedTrackId: string | null = null;
  private musicLibrary: MusicLibrarySettings = { ...DEFAULT_MUSIC_LIBRARY_SETTINGS };
  private lastConfiguredMusicSignature: string | null = null;
  private activeBuiltInTrackId: BuiltInMusicTrackId = DEFAULT_MUSIC_LIBRARY_SETTINGS.builtInTrack;
  private customTrackListeners = new Set<(trackId: string | null) => void>();
  private builtInTrackListeners = new Set<(trackId: BuiltInMusicTrackId) => void>();
  private cycleTimer: number | null = null;

  private uiSoundsEnabled = true;
  private ambientEnabled = false;
  private classicUiMode = false;
  private volume = 0.45;
  private musicFadeDurationSec = 3.5;
  private duckReasons = new Set<string>();
  private unlockListenersBound = false;
  private lastFoleyAt: Record<string, number> = {};
  private activeFoleyVoices = 0;

  private canTriggerFoley(channel: string, minCooldownMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastFoleyAt[channel] ?? 0;
    if (now - prev < minCooldownMs) {
      return false;
    }
    this.lastFoleyAt[channel] = now;
    return true;
  }

  private reserveFoleyScale(basePeak: number, holdMs: number): number {
    const scale = 1 / Math.sqrt(1 + this.activeFoleyVoices * 0.65);
    this.activeFoleyVoices += 1;
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        this.activeFoleyVoices = Math.max(0, this.activeFoleyVoices - 1);
      }, holdMs);
    }
    return basePeak * scale;
  }

  private readonly SONG_TARGET_GAIN = 0.25;
  private readonly SANCTUARY_TARGET_GAIN = 0.135;
  private readonly DUCK_OUT_TIME_CONSTANT = 0.24; // Smooth ~0.7s fade-out when media/game starts
  private readonly CYCLE_INTERVAL_MS = 150_000; // Auto-crossfade every ~2.5 minutes when cycling is ON

  private getFadeInTimeConstant(): number {
    return Math.max(0.28, this.musicFadeDurationSec / 2.8);
  }

  private getCrossfadeOutSec(): number {
    return Math.max(0.7, this.musicFadeDurationSec * 0.58);
  }

  private getCrossfadeInSec(): number {
    return Math.max(1.0, this.musicFadeDurationSec);
  }

  private isDucked(): boolean {
    return this.duckReasons.size > 0;
  }

  private bindAutoUnlock(): void {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;
    const handleUnlock = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
  }

  /** Safely resumes Web Audio / custom music on any pointer, keyboard, or gamepad interaction. */
  unlock(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    if (this.ambientEnabled) {
      this.syncMusicPlayback();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindAutoUnlock();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.volume), this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private getWarmReverbImpulse(ctx: AudioContext): AudioBuffer {
    if (this.reverbBuffer && this.reverbBuffer.sampleRate === ctx.sampleRate) {
      return this.reverbBuffer;
    }
    // 2.6-second warm living-room acoustic impulse response with soft high-frequency rolloff
    const seconds = 2.6;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const tNorm = i / length;
        const env = Math.pow(1 - tNorm, 2.75) * (0.45 + 0.55 * Math.min(1, i / (ctx.sampleRate * 0.045)));
        const white = Math.random() * 2 - 1;
        // One-pole lowpass so tails stay warm & never metallic
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env * 0.52;
      }
    }
    this.reverbBuffer = buffer;
    return buffer;
  }

  private ensureMusicBus(): {
    ctx: AudioContext;
    bus: GainNode;
    reverbSend: GainNode;
    delayLeft: DelayNode;
  } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    if (this.musicBusGain && this.reverbSendGain && this.delayLeft) {
      return {
        ctx,
        bus: this.musicBusGain,
        reverbSend: this.reverbSendGain,
        delayLeft: this.delayLeft,
      };
    }

    const now = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.connect(this.masterGain);

    // 1. Shared lush warm living-room Convolver Reverb bus
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.34;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.getWarmReverbImpulse(ctx);
    const reverbWarmFilter = ctx.createBiquadFilter();
    reverbWarmFilter.type = 'lowpass';
    reverbWarmFilter.frequency.value = 1850;
    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.32;

    reverbSend.connect(convolver);
    convolver.connect(reverbWarmFilter);
    reverbWarmFilter.connect(reverbWet);
    reverbWet.connect(bus);

    // 2. Shared warm stereo echo taps for expansive spatial width
    const delayLeft = ctx.createDelay(1.2);
    const delayRight = ctx.createDelay(1.2);
    delayLeft.delayTime.value = 0.36;
    delayRight.delayTime.value = 0.54;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1320;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.24;
    fbR.gain.value = 0.22;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.16;

    const panL = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    const panR = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panL) panL.pan.value = -0.42;
    if (panR) panR.pan.value = 0.42;

    delayLeft.connect(delayFilter);
    delayFilter.connect(delayRight);
    delayLeft.connect(fbL);
    fbL.connect(delayRight);
    delayRight.connect(fbR);
    fbR.connect(delayLeft);

    if (panL && panR) {
      delayLeft.connect(panL);
      delayRight.connect(panR);
      panL.connect(wetGain);
      panR.connect(wetGain);
    } else {
      delayLeft.connect(wetGain);
      delayRight.connect(wetGain);
    }
    wetGain.connect(bus);

    this.musicBusGain = bus;
    this.reverbSendGain = reverbSend;
    this.delayLeft = delayLeft;
    this.musicFxNodes = [
      bus,
      reverbSend,
      convolver,
      reverbWarmFilter,
      reverbWet,
      delayLeft,
      delayRight,
      delayFilter,
      fbL,
      fbR,
      wetGain,
      ...(panL ? [panL] : []),
      ...(panR ? [panR] : []),
    ];
    return { ctx, bus, reverbSend, delayLeft };
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.7;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  subscribeCustomTrackChange(listener: (trackId: string | null) => void): () => void {
    this.customTrackListeners.add(listener);
    return () => {
      this.customTrackListeners.delete(listener);
    };
  }

  subscribeBuiltInTrackChange(listener: (trackId: BuiltInMusicTrackId) => void): () => void {
    this.builtInTrackListeners.add(listener);
    return () => {
      this.builtInTrackListeners.delete(listener);
    };
  }

  private notifyCustomTrackChange(trackId: string | null): void {
    this.customTrackListeners.forEach((fn) => fn(trackId));
  }

  private notifyBuiltInTrackChange(trackId: BuiltInMusicTrackId): void {
    this.activeBuiltInTrackId = trackId;
    this.builtInTrackListeners.forEach((fn) => fn(trackId));
  }

  getActiveBuiltInTrackId(): BuiltInMusicTrackId {
    return this.activeBuiltInTrackId;
  }

  private clearCycleTimers(): void {
    if (this.cycleTimer !== null) {
      window.clearTimeout(this.cycleTimer);
      this.cycleTimer = null;
    }
  }

  private scheduleMusicCycle(): void {
    this.clearCycleTimers();
    if (!this.ambientEnabled || this.classicUiMode || !this.musicLibrary.cycleMenuMusic) return;
    if (typeof window === 'undefined') return;

    this.cycleTimer = window.setTimeout(() => {
      this.cycleTimer = null;
      if (!this.ambientEnabled || this.classicUiMode || !this.musicLibrary.cycleMenuMusic) return;
      if (this.isDucked()) {
        // Keep waiting gracefully while media/games/streams have audio ducked
        this.scheduleMusicCycle();
        return;
      }
      this.advanceCycleTrack();
    }, this.CYCLE_INTERVAL_MS);
  }

  /**
   * True overlapping crossfade to the next song across all 10 built-in musical tracks
   * (excluding the continuous 432Hz drone) plus any added local/open-source tracks.
   */
  advanceCycleTrack():
    | { mode: 'built-in'; trackId: BuiltInMusicTrackId }
    | { mode: 'custom-library'; trackId: string }
    | null {
    if (!this.ambientEnabled || this.classicUiMode) return null;

    type CycleEntry =
      | { mode: 'built-in'; trackId: Exclude<BuiltInMusicTrackId, 'pure-432-sanctuary'> }
      | { mode: 'custom-library'; track: MusicTrackItem };

    const playlist: CycleEntry[] = [
      ...CYCLABLE_BUILT_IN_TRACKS.map((trackId) => ({ mode: 'built-in' as const, trackId })),
      ...this.musicLibrary.tracks.map((track) => ({ mode: 'custom-library' as const, track })),
    ];
    if (playlist.length === 0) return null;

    let currentIdx = -1;
    if (this.musicLibrary.sourceMode === 'custom-library') {
      const curId = this.customLoadedTrackId ?? this.musicLibrary.activeCustomTrackId;
      currentIdx = playlist.findIndex(
        (item) => item.mode === 'custom-library' && item.track.id === curId
      );
    } else {
      currentIdx = playlist.findIndex(
        (item) => item.mode === 'built-in' && item.trackId === this.activeBuiltInTrackId
      );
    }

    const nextIdx = (currentIdx + 1) % playlist.length;
    const nextEntry = playlist[nextIdx];
    if (!nextEntry) return null;

    this.clearCycleTimers();

    // True overlapping crossfade: outgoing track fades smoothly (~1.65s) through shared reverb
    // while the incoming track swells right underneath (~2.4s). Zero dead-air gaps!
    if (nextEntry.mode === 'built-in') {
      this.musicLibrary = {
        ...this.musicLibrary,
        sourceMode: 'built-in',
        builtInTrack: nextEntry.trackId,
      };
      this.stopCustomAudio(false);
      this.retireActiveDeck(this.getCrossfadeOutSec());
      this.notifyBuiltInTrackChange(nextEntry.trackId);
      this.notifyCustomTrackChange(null);
      this.startMultiInstrumentSong(nextEntry.trackId);
    } else {
      this.musicLibrary = {
        ...this.musicLibrary,
        sourceMode: 'custom-library',
        activeCustomTrackId: nextEntry.track.id,
      };
      this.retireActiveDeck(this.getCrossfadeOutSec());
      this.playCustomTrack(nextEntry.track);
    }
    this.scheduleMusicCycle();

    return nextEntry.mode === 'built-in'
      ? { mode: 'built-in', trackId: nextEntry.trackId }
      : { mode: 'custom-library', trackId: nextEntry.track.id };
  }

  configure(opts: {
    uiSoundsEnabled: boolean;
    ambientAudioEnabled: boolean;
    audioVolume: number;
    musicFadeDurationSec?: number;
    classicUiMode: boolean;
    musicLibrary?: MusicLibrarySettings;
  }): void {
    const prevLib = this.musicLibrary;
    const prevClassic = this.classicUiMode;
    const prevAmbient = this.ambientEnabled;
    const prevVolume = this.volume;

    this.classicUiMode = Boolean(opts.classicUiMode);
    this.uiSoundsEnabled = this.classicUiMode ? false : Boolean(opts.uiSoundsEnabled);
    this.ambientEnabled = this.classicUiMode ? false : Boolean(opts.ambientAudioEnabled);
    this.volume = Math.max(
      0,
      Math.min(1, Number.isFinite(opts.audioVolume) ? opts.audioVolume : 0.45)
    );
    if (typeof opts.musicFadeDurationSec === 'number' && Number.isFinite(opts.musicFadeDurationSec)) {
      this.musicFadeDurationSec = Math.max(1.0, Math.min(6.0, opts.musicFadeDurationSec));
    }

    let incomingMusicChanged = false;
    if (opts.musicLibrary) {
      const incomingTracks = Array.isArray(opts.musicLibrary.tracks) ? opts.musicLibrary.tracks : [];
      const incomingSignature = [
        opts.musicLibrary.sourceMode,
        opts.musicLibrary.builtInTrack,
        opts.musicLibrary.activeCustomTrackId ?? '',
        opts.musicLibrary.loop ? '1' : '0',
        opts.musicLibrary.shuffle ? '1' : '0',
        opts.musicLibrary.cycleMenuMusic ? '1' : '0',
        incomingTracks.map((t) => `${t.id}:${t.filePath}`).join('|'),
      ].join('::');

      if (incomingSignature !== this.lastConfiguredMusicSignature) {
        this.lastConfiguredMusicSignature = incomingSignature;
        incomingMusicChanged = true;
        this.musicLibrary = {
          ...DEFAULT_MUSIC_LIBRARY_SETTINGS,
          ...opts.musicLibrary,
          tracks: incomingTracks,
        };
      }
    }

    const volumeChanged = Math.abs(prevVolume - this.volume) > 0.0005;
    if (volumeChanged && this.masterGain && this.ctx) {
      const targetVol = this.volume <= 0.001 ? 0.0001 : this.volume;
      this.masterGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.035);
    }

    const trackChanged =
      incomingMusicChanged &&
      (prevLib.sourceMode !== this.musicLibrary.sourceMode ||
        prevLib.builtInTrack !== this.musicLibrary.builtInTrack ||
        prevLib.activeCustomTrackId !== this.musicLibrary.activeCustomTrackId);
    const cycleChanged = incomingMusicChanged && prevLib.cycleMenuMusic !== this.musicLibrary.cycleMenuMusic;
    const ambientStateChanged =
      prevClassic !== this.classicUiMode || prevAmbient !== this.ambientEnabled;

    if (incomingMusicChanged && prevLib.builtInTrack !== this.musicLibrary.builtInTrack) {
      this.notifyBuiltInTrackChange(this.musicLibrary.builtInTrack);
    }

    if (trackChanged && this.ambientEnabled) {
      this.clearCycleTimers();
      this.retireActiveDeck(this.getCrossfadeOutSec());
      if (this.musicLibrary.sourceMode !== 'custom-library') {
        this.stopCustomAudio(false);
      }
    }

    if (ambientStateChanged || trackChanged || (incomingMusicChanged && this.ambientEnabled)) {
      this.syncMusicPlayback();
    } else if (volumeChanged && this.musicLibrary.sourceMode === 'custom-library') {
      this.syncCustomAudioGain();
    }

    if (cycleChanged || trackChanged || ambientStateChanged) {
      if (this.ambientEnabled && !this.classicUiMode && this.musicLibrary.cycleMenuMusic) {
        this.scheduleMusicCycle();
      } else {
        this.clearCycleTimers();
      }
    }
  }

  getActiveMood(): AmbientMood {
    return this.mood;
  }

  getActiveCustomTrackId(): string | null {
    return this.customLoadedTrackId ?? this.musicLibrary.activeCustomTrackId;
  }

  getStatus(): {
    ambientRunning: boolean;
    ambientEnabled: boolean;
    uiSoundsEnabled: boolean;
    ducked: boolean;
    classicUiMuted: boolean;
    mood: AmbientMood;
    volume: number;
    sourceMode: MusicLibrarySettings['sourceMode'];
    builtInTrack: BuiltInMusicTrackId;
  } {
    return {
      ambientRunning:
        this.songRunning ||
        this.sanctuaryRunning ||
        Boolean(this.customAudioEl && !this.customAudioEl.paused),
      ambientEnabled: this.ambientEnabled,
      uiSoundsEnabled: this.uiSoundsEnabled,
      ducked: this.isDucked(),
      classicUiMuted: this.classicUiMode,
      mood: this.mood,
      volume: this.volume,
      sourceMode: this.musicLibrary.sourceMode,
      builtInTrack: this.activeBuiltInTrackId,
    };
  }

  /** Context-aware mood shift tied to active console screen (applies to 432Hz Sanctuary mode). */
  setMood(tab: NavTab): void {
    const nextMood: AmbientMood =
      tab === 'setup'
        ? 'settings'
        : tab === 'games' || tab === 'mobile'
        ? 'vault'
        : (tab as AmbientMood);
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    this.chordIndex = 0;

    if (this.sanctuaryRunning && this.ctx) {
      this.applyCurrentChord(1.25);
      this.pulseAmbientSwell(110);
    }
  }

  /** Auditions a 432Hz sanctuary mood in Settings. */
  previewMood(tab: NavTab): AmbientMood {
    const nextMood: AmbientMood =
      tab === 'setup'
        ? 'settings'
        : tab === 'games' || tab === 'mobile'
        ? 'vault'
        : (tab as AmbientMood);
    const sameMood = this.mood === nextMood;
    this.mood = nextMood;
    if (sameMood) {
      const count = MOOD_PRESETS[this.mood].chordsMidi.length;
      this.chordIndex = (this.chordIndex + 1) % count;
    } else {
      this.chordIndex = 0;
    }

    if (!this.classicUiMode) {
      this.ambientEnabled = true;
      this.musicLibrary = {
        ...this.musicLibrary,
        sourceMode: 'built-in',
        builtInTrack: 'pure-432-sanctuary',
      };
      this.stopCustomAudio(false);
      if (this.activeDeck?.kind !== 'sanctuary') {
        this.retireActiveDeck(this.getCrossfadeOutSec());
        this.startSanctuarySynth();
      } else {
        this.syncAmbientGain();
        this.applyCurrentChord(0.95);
        this.pulseAmbientSwell(145);
        this.triggerCrystallineShimmer();
      }
    }
    return this.mood;
  }

  /** Immediately auditions one of the built-in multi-instrument songs with seamless crossfade. */
  previewBuiltInTrack(trackId: BuiltInMusicTrackId): void {
    if (this.classicUiMode) return;
    this.ambientEnabled = true;
    this.musicLibrary = {
      ...this.musicLibrary,
      sourceMode: 'built-in',
      builtInTrack: trackId,
    };
    this.notifyBuiltInTrackChange(trackId);
    this.stopCustomAudio(false);
    this.retireActiveDeck(this.getCrossfadeOutSec());
    this.syncMusicPlayback();
    this.scheduleMusicCycle();
  }

  /** Advances or rewinds inside the Open-Source / Custom Music Library. */
  stepCustomTrack(delta: 1 | -1): MusicTrackItem | null {
    const tracks = this.musicLibrary.tracks;
    if (tracks.length === 0) return null;
    const currentId = this.customLoadedTrackId ?? this.musicLibrary.activeCustomTrackId;
    const curIdx = Math.max(
      0,
      tracks.findIndex((t) => t.id === currentId)
    );
    let nextIdx: number;
    if (this.musicLibrary.shuffle && tracks.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * tracks.length);
      } while (nextIdx === curIdx);
    } else {
      nextIdx = (curIdx + delta + tracks.length) % tracks.length;
    }
    const next = tracks[nextIdx];
    this.musicLibrary = {
      ...this.musicLibrary,
      sourceMode: 'custom-library',
      activeCustomTrackId: next.id,
    };
    this.notifyCustomTrackChange(next.id);
    if (this.ambientEnabled) {
      this.playCustomTrack(next);
    }
    return next;
  }

  /**
   * Multi-source automatic ducking (e.g. 'media', 'media-web', 'game', 'stream', 'browser-games').
   * Music smoothly fades to 0% whenever any playback reason is active, and fades back in once all clear.
   */
  setDuckReason(reason: string, active: boolean): void {
    const alreadyActive = this.duckReasons.has(reason);
    if (active === alreadyActive) return;
    if (active) {
      this.duckReasons.add(reason);
    } else {
      this.duckReasons.delete(reason);
    }
    this.syncAmbientGain();
    this.syncCustomAudioGain();
  }

  setDucked(ducked: boolean): void {
    this.setDuckReason('default', ducked);
  }

  private retireActiveDeck(fadeOutSec = 1.6): void {
    const deck = this.activeDeck;
    if (!deck) return;
    this.activeDeck = null;

    if (deck.kind === 'song') {
      this.songRunning = false;
      if (this.songStepTimer !== null) {
        window.clearInterval(this.songStepTimer);
        this.songStepTimer = null;
      }
    } else {
      this.sanctuaryRunning = false;
    }

    this.retiringDecks.add(deck);
    const ctx = this.ctx;
    if (ctx) {
      const now = ctx.currentTime;
      const startGain = Math.max(0.0001, deck.gainNode.gain.value);
      deck.gainNode.gain.cancelScheduledValues(now);
      deck.gainNode.gain.setValueAtTime(startGain, now);
      deck.gainNode.gain.setTargetAtTime(0.0001, now, Math.max(0.18, fadeOutSec / 3.2));
    }

    window.setTimeout(() => {
      this.retiringDecks.delete(deck);
      deck.cleanup();
      try {
        deck.gainNode.disconnect();
      } catch {
        // ignore
      }
    }, Math.round((fadeOutSec + 0.35) * 1000));
  }

  private syncMusicPlayback(): void {
    if (!this.ambientEnabled || this.classicUiMode) {
      this.clearCycleTimers();
      this.retireActiveDeck(1.1);
      this.stopCustomAudio(false);
      return;
    }

    const useCustom =
      this.musicLibrary.sourceMode === 'custom-library' && this.musicLibrary.tracks.length > 0;

    if (useCustom) {
      this.retireActiveDeck(this.getCrossfadeOutSec());
      const tracks = this.musicLibrary.tracks;
      const target =
        tracks.find((t) => t.id === this.musicLibrary.activeCustomTrackId) ?? tracks[0];
      if (target) {
        if (!this.customAudioEl || this.customLoadedTrackId !== target.id) {
          this.playCustomTrack(target);
        } else {
          if (this.customAudioEl.paused && !this.isDucked()) {
            this.customAudioEl.play().catch(() => undefined);
          }
          this.syncCustomAudioGain();
        }
      }
      if (this.musicLibrary.cycleMenuMusic && this.cycleTimer === null) {
        this.scheduleMusicCycle();
      }
      return;
    }

    this.stopCustomAudio(false);

    if (this.musicLibrary.builtInTrack === 'pure-432-sanctuary') {
      if (this.activeDeck?.kind !== 'sanctuary') {
        this.retireActiveDeck(this.getCrossfadeOutSec());
        this.startSanctuarySynth();
      } else {
        this.syncAmbientGain();
      }
    } else {
      if (
        this.activeDeck?.kind !== 'song' ||
        this.activeDeck.trackId !== this.musicLibrary.builtInTrack
      ) {
        this.retireActiveDeck(this.getCrossfadeOutSec());
        this.startMultiInstrumentSong(this.musicLibrary.builtInTrack);
      } else {
        this.syncAmbientGain();
      }
    }

    if (this.musicLibrary.cycleMenuMusic && this.cycleTimer === null) {
      this.scheduleMusicCycle();
    }
  }

  private syncAmbientGain(): void {
    if (!this.ambientEnabled) return;
    if (!this.ctx || !this.musicBusGain) return;
    const now = this.ctx.currentTime;
    const activeTarget = this.sanctuaryRunning
      ? this.SANCTUARY_TARGET_GAIN
      : this.SONG_TARGET_GAIN;
    if (this.isDucked()) {
      const mediaPlaying = this.duckReasons.has('media') || this.duckReasons.has('media-web');
      this.musicBusGain.gain.setTargetAtTime(
        0.0001,
        now,
        mediaPlaying ? 0.08 : this.DUCK_OUT_TIME_CONSTANT
      );
    } else {
      this.musicBusGain.gain.setTargetAtTime(activeTarget, now, this.getFadeInTimeConstant());
    }
  }

  // =========================================================================
  // OPEN-SOURCE / CUSTOM MUSIC LIBRARY (<audio> via local-media:// + DUCKING)
  // =========================================================================

  private playCustomTrack(track: MusicTrackItem): void {
    if (typeof window === 'undefined') return;
    if (!this.customAudioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        if (!this.ambientEnabled || this.musicLibrary.sourceMode !== 'custom-library') return;
        if (this.musicLibrary.cycleMenuMusic) {
          this.advanceCycleTrack();
          return;
        }
        if (this.musicLibrary.tracks.length === 1) {
          if (this.musicLibrary.loop) {
            el.currentTime = 0;
            el.play().catch(() => undefined);
          }
          return;
        }
        const tracks = this.musicLibrary.tracks;
        const curIdx = tracks.findIndex((t) => t.id === this.customLoadedTrackId);
        if (!this.musicLibrary.loop && !this.musicLibrary.shuffle && curIdx === tracks.length - 1) {
          return;
        }
        this.stepCustomTrack(1);
      });
      this.customAudioEl = el;
    }

    const url = `local-media://file?path=${encodeURIComponent(track.filePath)}`;
    if (this.customLoadedTrackId !== track.id || this.customAudioEl.src !== url) {
      this.customAudioEl.src = url;
      this.customLoadedTrackId = track.id;
      this.customCurrentGain = 0;
      this.customAudioEl.volume = 0;
      this.notifyCustomTrackChange(track.id);
    }

    this.customAudioEl.play().catch(() => undefined);
    this.syncCustomAudioGain();
  }

  private syncCustomAudioGain(): void {
    const el = this.customAudioEl;
    if (!el) return;
    const target =
      !this.ambientEnabled || this.classicUiMode || this.isDucked()
        ? 0
        : Math.max(0, Math.min(1, this.volume * 0.52));

    if (this.customFadeRaf !== null) {
      cancelAnimationFrame(this.customFadeRaf);
      this.customFadeRaf = null;
    }

    this.customLastFadeTs = performance.now();

    const stepFade = (now: number) => {
      if (!this.customAudioEl) return;
      const dt = Math.min(0.08, Math.max(0.008, (now - this.customLastFadeTs) / 1000));
      this.customLastFadeTs = now;
      const diff = target - this.customCurrentGain;
      if (Math.abs(diff) < 0.004) {
        this.customCurrentGain = target;
        this.customAudioEl.volume = target;
        if (
          target === 0 &&
          (!this.ambientEnabled ||
            this.isDucked() ||
            this.musicLibrary.sourceMode !== 'custom-library')
        ) {
          this.customAudioEl.pause();
        }
        this.customFadeRaf = null;
        return;
      }
      // Configurable smooth fade-in vs crisp fade-out when movies or games start
      const mediaPlaying = this.duckReasons.has('media') || this.duckReasons.has('media-web');
      const rate =
        diff > 0
          ? 4.6 / Math.max(1.0, this.musicFadeDurationSec)
          : mediaPlaying
          ? 12.5
          : this.isDucked()
          ? 6.2
          : 3.4 / Math.max(1.0, this.musicFadeDurationSec);
      this.customCurrentGain += diff * Math.min(1, dt * rate);
      this.customAudioEl.volume = Math.max(0, Math.min(1, this.customCurrentGain));
      this.customFadeRaf = requestAnimationFrame(stepFade);
    };

    if (target > 0 && el.paused && this.ambientEnabled) {
      el.play().catch(() => undefined);
    }
    this.customFadeRaf = requestAnimationFrame(stepFade);
  }

  private stopCustomAudio(immediate: boolean): void {
    if (!this.customAudioEl) return;
    if (immediate) {
      if (this.customFadeRaf !== null) {
        cancelAnimationFrame(this.customFadeRaf);
        this.customFadeRaf = null;
      }
      this.customCurrentGain = 0;
      this.customAudioEl.volume = 0;
      this.customAudioEl.pause();
      return;
    }
    this.syncCustomAudioGain();
  }

  // =========================================================================
  // CALM, HAPPY, PEACEFUL MULTI-INSTRUMENT SONG ENGINE (ALL 432Hz TUNED)
  // =========================================================================

  private playRhodesNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    durationSec: number,
    peakGain: number,
    panVal: number
  ): void {
    const freq = midiTo432Hz(midi);
    const osc1 = ctx.createOscillator();
    const oscTine = ctx.createOscillator();
    const tineGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    oscTine.type = 'triangle';
    oscTine.frequency.setValueAtTime(freq * 2, time); // Gentle Rhodes bell tine 2x harmonic

    tineGain.gain.setValueAtTime(0.24, time);
    tineGain.gain.exponentialRampToValueAtTime(0.015, time + Math.min(0.45, durationSec * 0.4));

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, time);
    filter.frequency.exponentialRampToValueAtTime(680, time + durationSec);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.018);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.42, time + durationSec * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    osc1.connect(filter);
    oscTine.connect(tineGain);
    tineGain.connect(filter);
    filter.connect(env);

    if (pan) {
      pan.pan.value = panVal;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }

    osc1.start(time);
    oscTine.start(time);
    osc1.stop(time + durationSec + 0.04);
    oscTine.stop(time + durationSec + 0.04);
  }

  /** Warm, intimate Minecraft-inspired felt piano voice (pure 432Hz tuning + singing room decay). */
  private playFeltPianoNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    durationSec: number,
    peakGain: number,
    panVal: number
  ): void {
    const freq = midiTo432Hz(midi);
    const oscFund = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    oscFund.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, time);

    g2.gain.setValueAtTime(0.24, time);
    g2.gain.exponentialRampToValueAtTime(0.012, time + Math.min(0.65, durationSec * 0.45));
    g3.gain.setValueAtTime(0.065, time);
    g3.gain.exponentialRampToValueAtTime(0.003, time + 0.12);

    // Muffled felt hammer warmth
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1420, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + durationSec);
    filter.Q.value = 0.6;

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.016);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.48, time + durationSec * 0.28);
    env.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    oscFund.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(env);

    if (pan) {
      pan.pan.value = panVal;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }

    oscFund.start(time);
    osc2.start(time);
    osc3.start(time);
    oscFund.stop(time + durationSec + 0.06);
    osc2.stop(time + durationSec + 0.06);
    osc3.stop(time + durationSec + 0.06);
  }

  /** Lush analog poly-synth voice (pure 432Hz harmonic blend with warm filter sweep). */
  private playPolySynthNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    durationSec: number,
    peakGain: number,
    panVal: number,
    isLead = false
  ): void {
    const freq = midiTo432Hz(midi);
    const oscSaw = ctx.createOscillator();
    const oscTri = ctx.createOscillator();
    const triGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    oscSaw.type = 'sawtooth';
    oscSaw.frequency.setValueAtTime(freq, time);
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(isLead ? freq * 2 : freq, time);
    triGain.gain.value = isLead ? 0.24 : 0.62;

    filter.type = 'lowpass';
    filter.Q.value = isLead ? 1.4 : 0.85;
    filter.frequency.setValueAtTime(isLead ? 720 : 440, time);
    filter.frequency.exponentialRampToValueAtTime(isLead ? 2150 : 1280, time + Math.min(0.28, durationSec * 0.3));
    filter.frequency.exponentialRampToValueAtTime(isLead ? 880 : 540, time + durationSec);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + (isLead ? 0.04 : 0.14));
    env.gain.exponentialRampToValueAtTime(peakGain * 0.58, time + durationSec * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    oscSaw.connect(filter);
    oscTri.connect(triGain);
    triGain.connect(filter);
    filter.connect(env);

    if (pan) {
      pan.pan.value = panVal;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }

    oscSaw.start(time);
    oscTri.start(time);
    oscSaw.stop(time + durationSec + 0.05);
    oscTri.stop(time + durationSec + 0.05);
  }

  /** Dreamy crystalline melodic glass-synth lead voice (pure 432Hz). */
  private playGlassLeadNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    peakGain: number,
    panVal: number
  ): void {
    const freq = midiTo432Hz(midi);
    const dur = 1.45;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc4 = ctx.createOscillator();
    const g2 = ctx.createGain();
    const g4 = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);
    osc4.type = 'sine';
    osc4.frequency.setValueAtTime(freq * 4, time);

    g2.gain.setValueAtTime(0.22, time);
    g2.gain.exponentialRampToValueAtTime(0.02, time + 0.52);
    g4.gain.setValueAtTime(0.09, time);
    g4.gain.exponentialRampToValueAtTime(0.003, time + 0.24);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2900, time);
    filter.frequency.exponentialRampToValueAtTime(1050, time + dur);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.024);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.44, time + 0.42);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc4.connect(g4);
    g4.connect(filter);
    filter.connect(env);

    if (pan) {
      pan.pan.value = panVal;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }

    osc1.start(time);
    osc2.start(time);
    osc4.start(time);
    osc1.stop(time + dur + 0.05);
    osc2.stop(time + dur + 0.05);
    osc4.stop(time + dur + 0.05);
  }

  private playPluckNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    style: 'harp' | 'marimba' | 'guitar' | 'felt-piano' | 'poly-arp',
    peakGain: number,
    panVal: number
  ): void {
    if (style === 'felt-piano') {
      this.playFeltPianoNote(ctx, dest, delay, midi, time, 2.2, peakGain * 1.05, panVal);
      return;
    }
    if (style === 'poly-arp') {
      this.playPolySynthNote(ctx, dest, delay, midi, time, 0.72, peakGain * 0.72, panVal, true);
      return;
    }
    const freq = midiTo432Hz(midi);
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    const dur = style === 'harp' ? 1.45 : style === 'guitar' ? 1.1 : 0.48;
    osc.type = style === 'guitar' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, time);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(style === 'marimba' ? freq * 4 : freq * 2, time);

    harmGain.gain.setValueAtTime(style === 'marimba' ? 0.14 : 0.22, time);
    harmGain.gain.exponentialRampToValueAtTime(0.004, time + (style === 'marimba' ? 0.09 : 0.32));

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'harp' ? 2800 : style === 'guitar' ? 2200 : 1650, time);
    filter.frequency.exponentialRampToValueAtTime(640, time + dur);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);

    if (pan) {
      pan.pan.value = panVal;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }

    osc.start(time);
    harm.start(time);
    osc.stop(time + dur + 0.04);
    harm.stop(time + dur + 0.04);
  }

  private playLeadNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    style: 'bell' | 'kalimba' | 'strings' | 'felt-piano' | 'poly-synth' | 'glass-lead',
    peakGain: number,
    panVal: number
  ): void {
    if (style === 'felt-piano') {
      this.playFeltPianoNote(ctx, dest, delay, midi, time, 2.9, peakGain * 1.15, panVal);
      return;
    }
    if (style === 'poly-synth') {
      this.playPolySynthNote(ctx, dest, delay, midi, time, 1.35, peakGain * 0.88, panVal, true);
      return;
    }
    if (style === 'glass-lead') {
      this.playGlassLeadNote(ctx, dest, delay, midi, time, peakGain * 1.02, panVal);
      return;
    }
    const freq = midiTo432Hz(midi);
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    if (style === 'strings') {
      const dur = 1.65;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, time);
      osc2Gain.gain.value = 0.14;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, time);
      filter.frequency.linearRampToValueAtTime(1700, time + 0.45);
      filter.frequency.exponentialRampToValueAtTime(900, time + dur);

      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(peakGain, time + 0.28);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(env);
      if (pan) {
        pan.pan.value = panVal;
        env.connect(pan);
        pan.connect(dest);
        pan.connect(delay);
      } else {
        env.connect(dest);
        env.connect(delay);
      }
      osc.start(time);
      osc2.start(time);
      osc.stop(time + dur + 0.05);
      osc2.stop(time + dur + 0.05);
      return;
    }

    // Bell or Kalimba
    const dur = style === 'kalimba' ? 0.68 : 1.18;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(style === 'kalimba' ? freq * 3 : freq * 2, time);
    osc2Gain.gain.setValueAtTime(style === 'kalimba' ? 0.16 : 0.2, time);
    osc2Gain.gain.exponentialRampToValueAtTime(0.004, time + 0.14);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(880, time + dur);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    if (pan) {
      pan.pan.value = panVal;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }
    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.04);
    osc2.stop(time + dur + 0.04);
  }

  private playCelloNote(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    midi: number,
    time: number,
    durationSec: number,
    peakGain: number
  ): void {
    const freq = midiTo432Hz(midi);
    const oscFund = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    oscFund.type = 'triangle';
    oscFund.frequency.setValueAtTime(freq, time);
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, time);
    harmGain.gain.value = 0.22;

    // Gentle bow warmth sweeping smoothly across the phrase
    filter.type = 'lowpass';
    filter.Q.value = 0.75;
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.linearRampToValueAtTime(760, time + durationSec * 0.42);
    filter.frequency.exponentialRampToValueAtTime(480, time + durationSec);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + Math.min(0.45, durationSec * 0.28));
    env.gain.exponentialRampToValueAtTime(peakGain * 0.65, time + durationSec * 0.68);
    env.gain.exponentialRampToValueAtTime(0.0001, time + durationSec * 1.05);

    oscFund.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);

    if (pan) {
      pan.pan.value = -0.18;
      env.connect(pan);
      pan.connect(dest);
      pan.connect(delay);
    } else {
      env.connect(dest);
      env.connect(delay);
    }

    oscFund.start(time);
    oscHarm.start(time);
    oscFund.stop(time + durationSec * 1.08);
    oscHarm.stop(time + durationSec * 1.08);
  }

  private playWarmPadSwell(
    ctx: AudioContext,
    dest: AudioNode,
    delay: DelayNode,
    chordMidi: number[],
    bassMidi: number,
    time: number,
    barDurationSec: number,
    useCelloBass = false
  ): void {
    if (useCelloBass) {
      this.playCelloNote(ctx, dest, delay, bassMidi, time, barDurationSec * 0.96, 0.145);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, time);
    filter.connect(dest);

    const notes = [bassMidi, ...chordMidi.slice(0, 3)];
    notes.forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), time);

      const peak = idx === 0 ? (useCelloBass ? 0.085 : 0.13) : 0.05;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(peak, time + barDurationSec * 0.3);
      env.gain.exponentialRampToValueAtTime(0.0001, time + barDurationSec * 1.08);

      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + barDurationSec * 1.12);
    });
  }

  private createCrossfadeDeckGain(
    ctx: AudioContext,
    bus: GainNode,
    reverbSend: GainNode,
    delayLeft: DelayNode
  ): GainNode {
    const now = ctx.currentTime;
    const deckGain = ctx.createGain();
    deckGain.gain.setValueAtTime(0.0001, now);
    deckGain.gain.setTargetAtTime(1.0, now + 0.02, this.getCrossfadeInSec() / 3.0);
    deckGain.connect(bus);
    deckGain.connect(reverbSend);
    deckGain.connect(delayLeft);
    return deckGain;
  }

  private startMultiInstrumentSong(
    trackId: Exclude<BuiltInMusicTrackId, 'pure-432-sanctuary'>
  ): void {
    const audioBus = this.ensureMusicBus();
    if (!audioBus) return;
    const { ctx, bus, reverbSend, delayLeft } = audioBus;

    if (this.activeDeck?.kind === 'song' && this.activeDeck.trackId === trackId && this.songRunning) {
      this.syncAmbientGain();
      return;
    }

    if (this.activeDeck) {
      this.retireActiveDeck(this.getCrossfadeOutSec());
    }

    const song = MULTI_INSTRUMENT_SONGS[trackId] ?? MULTI_INSTRUMENT_SONGS['morning-horizon'];
    const deckGain = this.createCrossfadeDeckGain(ctx, bus, reverbSend, delayLeft);

    this.songRunning = true;
    this.songBarIdx = 0;
    this.songStepIdx = 0;
    this.activeBuiltInTrackId = trackId;

    // Smooth overall bus ramp if waking up from silent state / ducking
    const now = ctx.currentTime;
    if (!this.isDucked()) {
      bus.gain.setTargetAtTime(this.SONG_TARGET_GAIN, now + 0.02, this.getFadeInTimeConstant());
    }

    const eighthNoteSec = 60 / song.bpm / 2;
    const barDurationSec = eighthNoteSec * 8;
    const rubatoOffsetMaxSec = (song.rubatoMs ?? 0) / 1000;

    let stepTimer: number | null = null;

    const deck: ActiveDeckHandle = {
      kind: 'song',
      trackId,
      gainNode: deckGain,
      cleanup: () => {
        if (stepTimer !== null) {
          window.clearInterval(stepTimer);
          stepTimer = null;
        }
      },
    };
    this.activeDeck = deck;

    const playStep = () => {
      if (this.activeDeck !== deck || !this.songRunning || !this.ctx) return;
      if (this.ctx.state !== 'running' || this.isDucked()) {
        // Keep advancing musical bar position silently while ducked so fade-in feels seamless
        this.songStepIdx = (this.songStepIdx + 1) % 8;
        if (this.songStepIdx === 0) {
          this.songBarIdx = (this.songBarIdx + 1) % song.bars.length;
        }
        return;
      }

      const rubatoSec = rubatoOffsetMaxSec > 0 ? Math.random() * rubatoOffsetMaxSec : 0;
      const t = this.ctx.currentTime + 0.028 + rubatoSec;
      const bar = song.bars[this.songBarIdx % song.bars.length];
      const step = this.songStepIdx;

      // Downbeat warm string/cello pad + Chord voicing
      if (step === 0) {
        this.playWarmPadSwell(
          this.ctx,
          deckGain,
          delayLeft,
          bar.chord,
          bar.bass,
          t,
          barDurationSec,
          Boolean(song.useCelloBass)
        );
        bar.chord.slice(0, 4).forEach((m, i) => {
          const strum = i * (song.chordInstrument === 'felt-piano' ? 0.05 : 0.028);
          const pan = -0.35 + i * 0.22;
          if (song.chordInstrument === 'rhodes') {
            this.playRhodesNote(
              this.ctx!,
              deckGain,
              delayLeft,
              m,
              t + strum,
              barDurationSec * 0.76,
              0.085,
              pan
            );
          } else if (song.chordInstrument === 'felt-piano') {
            this.playFeltPianoNote(
              this.ctx!,
              deckGain,
              delayLeft,
              m,
              t + strum,
              barDurationSec * 0.96,
              0.092,
              pan
            );
          } else if (song.chordInstrument === 'poly-synth') {
            this.playPolySynthNote(
              this.ctx!,
              deckGain,
              delayLeft,
              m,
              t + strum,
              barDurationSec * 0.88,
              0.054,
              pan,
              false
            );
          } else {
            this.playPluckNote(
              this.ctx!,
              deckGain,
              delayLeft,
              m,
              t + strum,
              'guitar',
              0.092,
              pan
            );
          }
        });
      }

      // Gentle mid-bar Rhodes/Poly comp on beat 3 (step 4) for warm breathing momentum
      if (step === 4 && !song.sparsePad && song.chordInstrument === 'rhodes') {
        bar.chord.slice(1, 4).forEach((m, i) => {
          this.playRhodesNote(
            this.ctx!,
            deckGain,
            delayLeft,
            m,
            t + i * 0.022,
            barDurationSec * 0.48,
            0.054,
            -0.18 + i * 0.2
          );
        });
      }

      // Plucked accompaniment (Harp / Marimba / Fingerpicked Guitar / Felt Piano)
      const arpNote = bar.arp[step];
      if (arpNote !== null && arpNote !== undefined) {
        const pan = ((step % 4) - 1.5) * 0.24;
        this.playPluckNote(
          this.ctx,
          deckGain,
          delayLeft,
          arpNote,
          t + (rubatoOffsetMaxSec > 0 ? Math.random() * (rubatoOffsetMaxSec * 0.6) : 0),
          song.pluckInstrument,
          0.08,
          pan
        );
      }

      // Uplifting calm melody voice (Felt Piano / Bell / Kalimba / Strings / Glass Synth)
      const melNote = bar.melody[step];
      if (melNote !== null && melNote !== undefined) {
        this.playLeadNote(
          this.ctx,
          deckGain,
          delayLeft,
          melNote,
          t,
          song.leadInstrument,
          song.leadInstrument === 'strings' ? 0.092 : 0.108,
          0.16
        );
      }

      this.songStepIdx = (this.songStepIdx + 1) % 8;
      if (this.songStepIdx === 0) {
        this.songBarIdx = (this.songBarIdx + 1) % song.bars.length;
      }
    };

    playStep();
    stepTimer = window.setInterval(playStep, Math.round(eighthNoteSec * 1000));
    this.songStepTimer = stepTimer;
  }

  // =========================================================================
  // PURE 432Hz SANCTUARY AMBIENT SYNTH
  // =========================================================================

  private pulseAmbientSwell(boostHz = 140): void {
    if (!this.sanctuaryRunning || this.isDucked() || !this.ctx || !this.padFilter) return;
    const preset = MOOD_PRESETS[this.mood];
    const now = this.ctx.currentTime;
    try {
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setTargetAtTime(preset.filterHz + boostHz, now, 0.24);
      this.padFilter.frequency.setTargetAtTime(preset.filterHz, now + 0.52, 1.05);
    } catch {
      // ignore
    }
  }

  private applyCurrentChord(glideSec = 1.6): void {
    if (!this.ctx || !this.sanctuaryRunning) return;
    const preset = MOOD_PRESETS[this.mood];
    const chordMidi = preset.chordsMidi[this.chordIndex % preset.chordsMidi.length];
    const now = this.ctx.currentTime;

    if (this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(preset.filterHz, now, 0.8);
    }
    if (this.subOsc && chordMidi[0] !== undefined) {
      this.subOsc.frequency.setTargetAtTime(midiTo432Hz(chordMidi[0] - 12), now, glideSec);
    }
    this.padVoices.forEach((voice, i) => {
      const midi = chordMidi[i % chordMidi.length];
      if (midi === undefined) return;
      voice.oscFundamental.frequency.setTargetAtTime(midiTo432Hz(midi), now, glideSec);
      voice.oscOctave.frequency.setTargetAtTime(midiTo432Hz(midi + 12), now, glideSec);
    });
  }

  private triggerCrystallineShimmer(): void {
    if (!this.sanctuaryRunning || this.isDucked() || !this.ambientEnabled) return;
    const ctx = this.ctx;
    const dest = this.activeDeck?.kind === 'sanctuary' ? this.activeDeck.gainNode : this.musicBusGain;
    if (!ctx || !dest || ctx.state !== 'running') return;

    const preset = MOOD_PRESETS[this.mood];
    const pool = preset.shimmerMidiPool;
    const midi = pool[Math.floor(Math.random() * pool.length)];
    if (midi === undefined) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiTo432Hz(midi), now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(midiTo432Hz(midi + 12), now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.frequency.exponentialRampToValueAtTime(720, now + 2.4);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.75);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.18;

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);

    if (pan) {
      pan.pan.value = (Math.random() - 0.5) * 0.68;
      gain.connect(pan);
      pan.connect(dest);
    } else {
      gain.connect(dest);
    }

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.9);
    harmonic.stop(now + 2.9);
  }

  private scheduleNextShimmer(): void {
    if (this.shimmerTimer) {
      window.clearTimeout(this.shimmerTimer);
      this.shimmerTimer = null;
    }
    if (!this.sanctuaryRunning) return;
    const delayMs = 4400 + Math.round(Math.random() * 4400);
    this.shimmerTimer = window.setTimeout(() => {
      if (!this.sanctuaryRunning) return;
      this.triggerCrystallineShimmer();
      this.scheduleNextShimmer();
    }, delayMs);
  }

  private startSanctuarySynth(): void {
    if (this.activeDeck?.kind === 'sanctuary' && this.sanctuaryRunning) {
      this.syncAmbientGain();
      return;
    }
    const audioBus = this.ensureMusicBus();
    if (!audioBus) return;
    const { ctx, bus, reverbSend, delayLeft } = audioBus;

    if (this.activeDeck) {
      this.retireActiveDeck(this.getCrossfadeOutSec());
    }

    const deckGain = this.createCrossfadeDeckGain(ctx, bus, reverbSend, delayLeft);

    this.sanctuaryRunning = true;
    this.activeBuiltInTrackId = 'pure-432-sanctuary';
    const now = ctx.currentTime;
    const preset = MOOD_PRESETS[this.mood];
    const initialChordMidi = preset.chordsMidi[this.chordIndex % preset.chordsMidi.length];

    if (!this.isDucked()) {
      bus.gain.setTargetAtTime(
        this.SANCTUARY_TARGET_GAIN,
        now + 0.02,
        this.getFadeInTimeConstant()
      );
    }

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(preset.filterHz, now);
    padFilter.Q.value = 0.7;
    padFilter.connect(deckGain);
    this.padFilter = padFilter;

    const lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.062;
    lfoGain.gain.value = 90;
    lfoOsc.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfoOsc.start(now);

    const subOsc = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(midiTo432Hz(initialChordMidi[0] - 12), now);
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 148;
    subGain.gain.value = 0.34;
    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(deckGain);
    subOsc.start(now);
    this.subOsc = subOsc;

    const panPositions = [-0.44, 0.38, -0.24, 0.46];
    const voices = initialChordMidi.map((midi, idx) => {
      const oscFundamental = ctx.createOscillator();
      const oscOctave = ctx.createOscillator();
      const octaveGain = ctx.createGain();
      const voiceGain = ctx.createGain();
      const panner =
        typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      oscFundamental.type = 'sine';
      oscOctave.type = 'sine';
      oscFundamental.frequency.setValueAtTime(midiTo432Hz(midi), now);
      oscOctave.frequency.setValueAtTime(midiTo432Hz(midi + 12), now);

      octaveGain.gain.value = idx === 0 ? 0.18 : 0.14;
      voiceGain.gain.value = idx === 0 ? 0.28 : idx === 1 ? 0.23 : 0.18;

      oscFundamental.connect(voiceGain);
      oscOctave.connect(octaveGain);
      octaveGain.connect(voiceGain);

      if (panner) {
        panner.pan.value = panPositions[idx % panPositions.length];
        voiceGain.connect(panner);
        panner.connect(padFilter);
      } else {
        voiceGain.connect(padFilter);
      }

      oscFundamental.start(now);
      oscOctave.start(now);
      return { oscFundamental, oscOctave, octaveGain, gain: voiceGain, panner };
    });

    this.padVoices = voices;
    const deckNodes: AudioNode[] = [padFilter, lfoGain, subFilter, subGain];

    this.chordTimer = window.setInterval(() => {
      if (!this.sanctuaryRunning) return;
      const count = MOOD_PRESETS[this.mood].chordsMidi.length;
      this.chordIndex = (this.chordIndex + 1) % count;
      this.applyCurrentChord(1.8);
    }, 7800);

    this.scheduleNextShimmer();

    const deck: ActiveDeckHandle = {
      kind: 'sanctuary',
      trackId: 'pure-432-sanctuary',
      gainNode: deckGain,
      cleanup: () => {
        if (this.activeDeck === null && !this.sanctuaryRunning) {
          if (this.chordTimer) {
            window.clearInterval(this.chordTimer);
            this.chordTimer = null;
          }
          if (this.shimmerTimer) {
            window.clearTimeout(this.shimmerTimer);
            this.shimmerTimer = null;
          }
        }
        voices.forEach((v) => {
          try {
            v.oscFundamental.stop();
            v.oscOctave.stop();
            v.oscFundamental.disconnect();
            v.oscOctave.disconnect();
            v.octaveGain.disconnect();
            v.gain.disconnect();
            v.panner?.disconnect();
          } catch {
            // ignore
          }
        });
        try {
          subOsc.stop();
          subOsc.disconnect();
        } catch {
          // ignore
        }
        try {
          lfoOsc.stop();
          lfoOsc.disconnect();
        } catch {
          // ignore
        }
        deckNodes.forEach((n) => {
          try {
            n.disconnect();
          } catch {
            // ignore
          }
        });
      },
    };
    this.activeDeck = deck;
  }

  // Keep lint happy if musicFxNodes / retiringDecks are inspected
  getFxNodeCount(): number {
    return this.musicFxNodes.length + this.retiringDecks.size;
  }

  // =========================================================================
  // MODERN, CLASSY PS5 / XBOX SERIES X INSPIRED UI FOLEY (432Hz-HARMONIZED)
  // =========================================================================

  /**
   * Cinematic Xbox Series X / PlayStation 5 console startup boot chime (~2.45s).
   * Multi-layered sub-bass bloom + airy sweep + warm Maj9 swell + 432Hz glass harmonic shimmer.
   */
  playStartupSplashSound(): void {
    if (!this.uiSoundsEnabled || this.classicUiMode) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + 0.02;

    // Layer 1: Deep resonant sub-bass foundation swell (C2 + C3 in 432Hz)
    [36, 48].forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.65);
      filter.frequency.exponentialRampToValueAtTime(150, now + 2.35);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.14, now + 0.34);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 2.45);
    });

    // Layer 2: Soft cinematic air-whoosh bloom sweeping open with the logo reveal
    const air = ctx.createBufferSource();
    air.buffer = this.getNoiseBuffer(ctx);
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.Q.value = 1.6;
    airFilter.frequency.setValueAtTime(300, now + 0.02);
    airFilter.frequency.exponentialRampToValueAtTime(1850, now + 0.55);
    airFilter.frequency.exponentialRampToValueAtTime(720, now + 1.25);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0001, now + 0.02);
    airGain.gain.linearRampToValueAtTime(0.036, now + 0.38);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.28);

    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.masterGain);
    air.start(now + 0.02);
    air.stop(now + 1.32);

    // Layer 3: Lush warm console Maj9 chord bloom (C4 · G4 · B4 · D5 · E5 in 432Hz)
    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.Q.value = 0.85;
    chordFilter.frequency.setValueAtTime(480, now + 0.18);
    chordFilter.frequency.exponentialRampToValueAtTime(2450, now + 0.82);
    chordFilter.frequency.exponentialRampToValueAtTime(860, now + 2.35);
    chordFilter.connect(this.masterGain);

    const chordNotes: Array<{ midi: number; delay: number; peak: number; pan: number }> = [
      { midi: 60, delay: 0.18, peak: 0.095, pan: -0.32 },
      { midi: 67, delay: 0.24, peak: 0.088, pan: 0.28 },
      { midi: 71, delay: 0.31, peak: 0.072, pan: -0.18 },
      { midi: 74, delay: 0.38, peak: 0.068, pan: 0.38 },
      { midi: 76, delay: 0.44, peak: 0.076, pan: 0 },
    ];

    chordNotes.forEach(({ midi, delay, peak, pan }) => {
      const t = now + delay;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const bGain = ctx.createGain();
      const env = ctx.createGain();
      const panner =
        typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(midiTo432Hz(midi), t);
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(midiTo432Hz(midi), t);
      bGain.gain.value = 0.28;

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.22);
      env.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.95);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.98);

      oscA.connect(env);
      oscB.connect(bGain);
      bGain.connect(env);

      if (panner) {
        panner.pan.value = pan;
        env.connect(panner);
        panner.connect(chordFilter);
      } else {
        env.connect(chordFilter);
      }

      oscA.start(t);
      oscB.start(t);
      oscA.stop(t + 2.04);
      oscB.stop(t + 2.04);
    });

    // Layer 4: Crystalline 432Hz glass harmonic shimmer tail (G5 -> D6 -> E6)
    const shimmers: Array<{ midi: number; delay: number; peak: number; pan: number }> = [
      { midi: 79, delay: 0.56, peak: 0.056, pan: -0.35 },
      { midi: 86, delay: 0.72, peak: 0.044, pan: 0.35 },
      { midi: 88, delay: 0.88, peak: 0.038, pan: 0.08 },
    ];

    shimmers.forEach(({ midi, delay, peak, pan }) => {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const panner =
        typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.48);

      osc.connect(env);
      if (panner) {
        panner.pan.value = pan;
        env.connect(panner);
        panner.connect(this.masterGain!);
      } else {
        env.connect(this.masterGain!);
      }

      osc.start(t);
      osc.stop(t + 1.54);
    });
  }

  /** Crisp, soft woody/glassy micro-tick for horizontal left/right focus moves. */
  playNavHorizontal(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('nav-h', 58)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const peak = this.reserveFoleyScale(0.072, 65);
    const body = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(midiTo432Hz(84), now);
    body.frequency.exponentialRampToValueAtTime(midiTo432Hz(76), now + 0.024);

    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(1950, now);

    bodyGain.gain.setValueAtTime(0.0005, now);
    bodyGain.gain.linearRampToValueAtTime(peak, now + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    body.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    body.start(now);
    body.stop(now + 0.055);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(2100, now);
    nFilter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0004, now);
    nGain.gain.linearRampToValueAtTime(peak * 0.25, now + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.02);
  }

  /** Soft, slightly deeper cushioned woody-glass tick for vertical up/down moves. */
  playNavVertical(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('nav-v', 62)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const peak = this.reserveFoleyScale(0.078, 75);
    const wood = ctx.createOscillator();
    const woodFilter = ctx.createBiquadFilter();
    const woodGain = ctx.createGain();

    wood.type = 'sine';
    wood.frequency.setValueAtTime(midiTo432Hz(74), now);
    wood.frequency.exponentialRampToValueAtTime(midiTo432Hz(64), now + 0.034);

    woodFilter.type = 'lowpass';
    woodFilter.frequency.setValueAtTime(1350, now);

    woodGain.gain.setValueAtTime(0.0005, now);
    woodGain.gain.linearRampToValueAtTime(peak, now + 0.006);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

    wood.connect(woodFilter);
    woodFilter.connect(woodGain);
    woodGain.connect(this.masterGain);
    wood.start(now);
    wood.stop(now + 0.068);

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(midiTo432Hz(57), now);
    sub.frequency.exponentialRampToValueAtTime(midiTo432Hz(50), now + 0.048);

    subGain.gain.setValueAtTime(0.0005, now);
    subGain.gain.linearRampToValueAtTime(peak * 0.56, now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.078);
  }

  /** Warm, velvety two-tone harmonic confirm/select chime. */
  playConfirm(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('confirm', 65)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 220);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2050, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.28);
    filter.connect(this.masterGain);

    const tones: Array<{ midi: number; offset: number; peak: number; dur: number }> = [
      { midi: 69, offset: 0, peak: 0.064 * headroom, dur: 0.22 },
      { midi: 76, offset: 0.032, peak: 0.058 * headroom, dur: 0.28 },
      { midi: 81, offset: 0.044, peak: 0.025 * headroom, dur: 0.31 },
    ];

    tones.forEach(({ midi, offset, peak, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + offset;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  /** Smooth, understated descending glassy whoosh for Back / Cancel / Closing overlay. */
  playBack(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('back', 70)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 150);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiTo432Hz(71), now);
    osc.frequency.exponentialRampToValueAtTime(midiTo432Hz(64), now + 0.105);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1120, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.14);

    gain.gain.setValueAtTime(0.0006, now);
    gain.gain.linearRampToValueAtTime(0.062 * headroom, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.175);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1550, now);
    nFilter.frequency.exponentialRampToValueAtTime(540, now + 0.13);
    nFilter.Q.value = 1.3;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0004, now);
    nGain.gain.linearRampToValueAtTime(0.016 * headroom, now + 0.022);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.155);
  }

  /** Refined airy glass glide for LB/RB top-bar tab transitions & mode switches. */
  playTabSwitch(): void {
    this.pulseAmbientSwell(125);
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('tab', 85)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 180);
    [62, 69].forEach((midi, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const t = now + i * 0.018;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);
      osc.frequency.exponentialRampToValueAtTime(midiTo432Hz(midi + 5), t + 0.13);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime((i === 0 ? 0.045 : 0.03) * headroom, t + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.195);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.21);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(880, now);
    nFilter.frequency.exponentialRampToValueAtTime(1850, now + 0.13);
    nFilter.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0004, now);
    nGain.gain.linearRampToValueAtTime(0.013 * headroom, now + 0.036);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.17);
  }

  /** Polished, lush velvet swell for opening Xbox Guide & Control Center overlays. */
  playMenuOpen(): void {
    this.pulseAmbientSwell(160);
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('menu', 110)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 260);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.34);
    filter.connect(this.masterGain);

    [62, 69, 74].forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.024;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime((idx === 2 ? 0.032 : 0.044) * headroom, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(t + 0.35);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(750, now);
    nFilter.frequency.exponentialRampToValueAtTime(1750, now + 0.18);
    nFilter.Q.value = 1.25;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0004, now);
    nGain.gain.linearRampToValueAtTime(0.012 * headroom, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.21);
  }

  /** Clean, uplifting pure-432Hz ascending triad chime for completed settings/actions. */
  playSuccess(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('success', 120)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 300);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.36);
    filter.connect(this.masterGain);

    // Pure 432Hz ascending A major 9 harmonic arpeggio (A4 -> C#5 -> E5 -> A5)
    const notes: Array<{ midi: number; delay: number; peak: number; dur: number }> = [
      { midi: 69, delay: 0, peak: 0.056 * headroom, dur: 0.24 },
      { midi: 73, delay: 0.045, peak: 0.052 * headroom, dur: 0.27 },
      { midi: 76, delay: 0.09, peak: 0.056 * headroom, dur: 0.32 },
      { midi: 81, delay: 0.135, peak: 0.036 * headroom, dur: 0.38 },
    ];

    notes.forEach(({ midi, delay, peak, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + delay;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0004, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.025);
    });
  }

  /** Clean, understated crystalline dual-note chime for info toasts. */
  playToast(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('toast', 140)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 200);
    [76, 83].forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.062;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(0.038 * headroom, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  /** Soft, muted woody double-tap warning tone for errors. */
  playError(): void {
    if (!this.uiSoundsEnabled || !this.canTriggerFoley('error', 140)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const headroom = this.reserveFoleyScale(1, 190);
    [0, 0.11].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const t = now + offset;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(idx === 0 ? 55 : 52), t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(460, t);

      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(0.068 * headroom, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.098);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.108);
    });
  }

  // Backwards-compatible aliases
  playMove(): void {
    this.playNavHorizontal();
  }

  playSelect(): void {
    this.playConfirm();
  }

  playLaunch(): void {
    this.playConfirm();
  }

  playWhoosh(): void {
    this.playTabSwitch();
  }

  playTabSwoosh(): void {
    this.playTabSwitch();
  }
}

export const uiAudio = new UiAudioEngine();
