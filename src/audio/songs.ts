import type { Song } from './engine';

// An original tune: two banjos trade licks, faster and faster, until they play together.

/** The duel theme at an easy, front-porch pace. */
export const MENU_SONG: Song = {
  bar: 2.4,
  swing: 0.3,
  chords: [
    'G', 'G', 'C', 'G', 'G', 'Em', 'A7', 'D',
    'C', 'G', 'F', 'C', 'G', 'Em', 'D7', 'G'
  ],
  duel: [
    'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right',
    'left', 'right', 'left', 'right', 'both', 'both', 'both', 'both'
  ],
  lead: [
    'G4 - . D4 E4 G4 B4 -',
    'G5 - . D5 E5 G5 - .',
    'E5 - C5 G4 A4 C5 - .',
    'D5 - B4 G5 E5 D5 - .',
    'A4 Bb4 B4 - G4 - E4 -',
    'G5 F#5 G5 - E5 - B4 -',
    'C#5 - E5 A4 C#5 E5 G5 -',
    'F#5 - D5 A5 F#5 D5 - .',
    'C5 E5 G5 E5 C5 A4 G4 -',
    'B5 - G5 D5 E5 G5 - .',
    'A4 C5 F4 A4 C5 - A4 -',
    'G5 - E5 C5 A5 G5 - .',
    'G5 D5 B4 D5 G5 - B5 -',
    'G5 E5 B4 E5 G5 - E5 -',
    'F#5 D5 A4 C5 F#5 A5 F#5 D5',
    'G5 - D5 E5 G5 - . .'
  ],
  bass: ['1 - . . 5 - . .'],
  chime: ['. . 1 . . . 2 .'],
  drums: ['k . h . . . h .']
};

/** The duel. */
export const MATCH_SONG: Song = {
  bar: 1.72,
  chords: [
    'G', 'G', 'G', 'G', 'C', 'C', 'D', 'D',
    'G', 'G', 'F', 'F', 'C', 'C', 'D7', 'D7',
    'G', 'G', 'C', 'G', 'G', 'Em', 'A7', 'D7',
    'G', 'F', 'C', 'G', 'Em', 'C', 'D7', 'G'
  ],
  duel: [
    'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right',
    'left', 'right', 'left', 'right', 'left', 'right', 'left', 'right',
    'both', 'both', 'both', 'both', 'right', 'right', 'left', 'left',
    'both', 'right', 'left', 'both', 'left', 'right', 'both', 'both'
  ],
  lead: [
    // A lick and its answer
    'G4 - . D4 E4 G4 - .',
    'G5 - . D5 E5 G5 - .',
    'A4 Bb4 B4 - G4 - E4 -',
    'A5 Bb5 B5 - G5 - E5 -',
    'C5 E5 G5 E5 C5 A4 G4 -',
    'E5 G5 C6 G5 E5 C5 A5 -',
    'D5 - C5 A4 F#4 A4 D4 -',
    'F#5 - D5 C6 A5 F#5 D5 -',
    // Showing off
    'G4 B4 D5 G4 B4 D5 G4 B4 D5 - B4 - G4 - . .',
    'G5 B5 D6 G5 B5 D6 G5 B5 D6 - B5 - G5 - . .',
    'F4 A4 C5 F4 A4 C5 F4 A4 C5 - D5 - C5 - A4 -',
    'F5 A5 C6 F5 A5 C6 F5 A5 D6 - C6 - A5 - F5 -',
    'E4 G4 C5 G4 E5 C5 G4 C5 E5 D5 C5 A4 G4 - . .',
    'E5 G5 C6 G5 E6 C6 G5 C6 E6 D6 C6 A5 G5 - . .',
    'D4 F#4 A4 D5 F#4 A4 D5 F#5 A4 D5 F#5 A5 D5 - . .',
    'A5 F#5 D5 A5 F#5 D5 A5 F#5 E5 F#5 G5 A5 B5 C6 C#6 D6',
    // Both at full speed
    'G5 D5 B4 G5 D5 B4 G5 D5 E5 G5 E5 D5 B4 D5 B4 A4',
    'G4 B4 D5 G5 B4 D5 G5 B5 A5 G5 E5 D5 E5 - D5 -',
    'E5 C5 G4 E5 C5 G4 E5 C5 G5 E5 C5 E5 A5 G5 E5 C5',
    'D5 B4 G4 D5 B4 G4 D5 B4 A4 Bb4 B4 D5 G5 - . .',
    'B5 G5 D5 B5 G5 D5 B5 G5 A5 B5 D6 B5 A5 G5 E5 G5',
    'G5 E5 B4 G5 E5 B4 G5 E5 F#5 G5 A5 G5 E5 D5 B4 D5',
    'C#5 A4 E4 C#5 A4 E4 C#5 E5 A4 C#5 E5 G5 E5 C#5 B4 A4',
    'D5 A4 F#4 D5 A4 F#4 D5 F#5 A5 F#5 E5 D5 C5 B4 A4 F#4',
    'G5 D5 B4 G5 D5 B4 G5 D5 B5 A5 G5 E5 D5 E5 G5 A5',
    'C6 A5 F5 C6 A5 F5 C6 A5 G5 A5 C6 A5 G5 F5 D5 F5',
    'E5 C5 G4 E5 C5 G4 E5 G5 A5 G5 E5 C5 D5 Eb5 E5 C5',
    'D5 B4 G4 B4 D5 G5 D5 B4 A4 Bb4 B4 G4 E4 G4 D4 -',
    'E4 G4 B4 E5 G4 B4 E5 G5 F#5 E5 D5 B4 G4 A4 B4 D5',
    'E5 G5 C6 E5 G5 C6 E5 G5 A5 C6 A5 G5 E5 G5 E5 C5',
    'D5 F#5 A5 D5 F#5 A5 D5 F#5 G5 A5 G5 F#5 E5 D5 C5 A4',
    'G5 - D5 D5 E5 - D5 - . . F#5 - G5 - . .'
  ],
  // The band stays out of the way at first, then joins in.
  bass: [
    ...Array<string>(8).fill('1 - . . . . . .'),
    ...Array<string>(8).fill('1 - . . 5 - . .'),
    ...Array<string>(15).fill('1 - 1 - 5 - 3 -'),
    '1 - . . . . . . . . 5 - 1 - . .'
  ],
  chime: [
    ...Array<string>(8).fill('.'),
    ...Array<string>(8).fill('. . 1 . . . 2 .'),
    ...Array<string>(15).fill('. 1 . 2 . 1 . 2'),
    '.'
  ],
  drums: [
    ...Array<string>(8).fill('k . . . k . . .'),
    ...Array<string>(8).fill('k . h . s . h .'),
    ...Array<string>(15).fill('k . h h s . h . k . h h s . h h'),
    'k . . . s . . . . . ks . ks . . .'
  ]
};
