import type { Song } from './engine';

/** A tavern waltz. */
export const MENU_SONG: Song = {
  bar: 1.5,
  chords: [
    'G', 'C', 'G', 'D', 'G', 'C', 'D', 'G',
    'Em', 'C', 'G', 'D', 'C', 'G', 'D', 'G'
  ],
  lead: [
    'G4 - B4 - D5 -',
    'E5 - D5 - C5 -',
    'B4 - D5 - G5 -',
    'F#5 - - - D5 -',
    'G5 - F#5 - D5 -',
    'E5 - G5 - E5 -',
    'D5 - C5 - A4 -',
    'G4 - - - - .',
    'E5 - G5 - B5 -',
    'A5 - G5 - E5 -',
    'D5 - B4 - G4 -',
    'A4 - - - D5 -',
    'E5 - C5 E5 G5 -',
    'D5 - B4 D5 G5 -',
    'F#5 - E5 - D5 -',
    'G5 - - - - .'
  ],
  bass: ['1 - . . . .', '5 - . . . .'],
  chime: ['. . 1 . 2 .'],
  drums: ['k . h . h .']
};

/** A lively jig. */
export const MATCH_SONG: Song = {
  bar: 0.96,
  chords: [
    'D', 'D', 'C', 'G', 'D', 'D', 'C', 'D',
    'G', 'D', 'Em', 'A', 'G', 'D', 'A', 'D'
  ],
  lead: [
    'D5 E5 F#5 A5 F#5 D5',
    'A5 B5 A5 F#5 E5 D5',
    'E5 G5 E5 C5 E5 G5',
    'B5 A5 G5 D5 - G5',
    'F#5 - D5 A4 D5 F#5',
    'A5 - A5 B5 A5 F#5',
    'G5 E5 C5 G5 E5 C5',
    'D5 - - D5 - .',
    'B5 G5 D5 B5 G5 D5',
    'A5 F#5 D5 A5 F#5 D5',
    'G5 F#5 E5 B4 E5 G5',
    'A5 G5 E5 C#5 E5 A5',
    'B5 - G5 D5 G5 B5',
    'A5 - F#5 D5 F#5 A5',
    'G5 E5 C#5 A4 C#5 E5',
    'D5 - - D5 . .'
  ],
  bass: ['1 - . 5 - .'],
  chime: ['. 1 2 . 1 2'],
  drums: ['k . . . h . s . h . h .']
};
