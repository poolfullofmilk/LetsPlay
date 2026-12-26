interface Song {
    step: number;
    wave: OscillatorType;
    chords: string[];
    pattern: number[];
    bass: number[];
    tune?: string[];
    kick?: number[];
    hat?: number[];
}

const [C, G, Am, F, Em] = ["C4 E4 G4", "G3 B3 D4", "A3 C4 E4", "F3 A3 C4", "E3 G3 B3"];
const [Dm, Bb, Gm, A, D, Bm] = ["D4 F4 A4", "Bb3 D4 F4", "G3 Bb3 D4", "A3 C#4 E4", "D4 F#4 A4", "B3 D4 F#4"];

export const songs: { [name: string]: Song | undefined } = {
    party: { step: 0.25, wave: "triangle", chords: [C, G, Am, F], pattern: [0, 1, 2, 1, 0, 2, 1, 2], bass: [0] },
    chase: { step: 0.1875, wave: "triangle", chords: [Am, F, C, G], pattern: [0, 2, 1, 2, 0, 2, 1, 2], bass: [0, 4] },
    tense: { step: 0.375, wave: "sine", chords: [Dm, Bb, Gm, A], pattern: [0, -1, 2, -1, 1, -1, 2, -1], bass: [0] },
    think: { step: 0.3, wave: "sine", chords: [F, Dm, Bb, C], pattern: [0, 2, 1, -1, 0, 1, 2, -1], bass: [] },
    dance: { step: 0.2, wave: "triangle", chords: [C, Am, F, G], pattern: [0, 1, 2, 1, 2, 1, 0, 1], bass: [0, 2, 4, 6] },
    podium: { step: 0.25, wave: "triangle", chords: [C, F, G, C], pattern: [0, 1, 2, 2, 1, 2, 0, 2], bass: [0, 4] },

    shanty: {
        step: 0.2,
        wave: "triangle",
        chords: [Dm, Dm, C, C, Dm, F, C, Dm],
        pattern: [-1, 1, 2, -1, 1, 2],
        bass: [0, 3],
        tune: ["D5 - F5 A5 - F5", "A5 - F5 D5 - .", "C5 - E5 G5 - E5", "G5 - E5 C5 - .", "D5 - F5 A5 - C6", "A5 - G5 F5 - A5", "G5 E5 C5 E5 - C5", "D5 - - D5 - ."],
        kick: [0],
        hat: [2, 3, 5],
    },
    frost: {
        step: 0.21,
        wave: "sine",
        chords: [G, Em, C, D, G, Bm, C, D],
        pattern: [0, -1, 1, -1, 2, -1],
        bass: [0],
        tune: ["D6 - B5 - G5 -", "B5 - - G5 E5 -", "E5 G5 C6 - G5 -", "A5 - - F#5 D5 -", "G5 - B5 - D6 -", "D6 - B5 - F#5 -", "E5 - G5 - C6 B5", "A5 - F#5 - D5 -"],
    },
    jungle: {
        step: 0.18,
        wave: "triangle",
        chords: [Am, Am, G, Am, Am, C, Em, Am],
        pattern: [0, -1, -1, 0, -1, -1, 2, -1],
        bass: [0, 3, 6],
        tune: ["A4 . C5 . D5 C5 . A4", ". E5 . D5 C5 . A4 .", "G4 . B4 . D5 B4 . G4", ". A4 . C5 A4 . . .", "A4 . C5 . E5 D5 . C5", ". G5 . E5 D5 C5 . .", "E5 . D5 B4 . G4 B4 .", "A4 . . A4 . E4 A4 ."],
        kick: [0, 3, 6],
        hat: [2, 4, 7],
    },
    circus: {
        step: 0.16,
        wave: "triangle",
        chords: [C, C, G, C, F, C, G, C],
        pattern: [-1, -1, 1, -1, -1, -1, 2, -1],
        bass: [0, 4],
        tune: ["E5 - D#5 E5 G5 - E5 -", "C5 - B4 C5 E5 - . .", "D5 - C#5 D5 F5 - D5 -", "E5 - C5 - G4 - . .", "A5 - G#5 A5 C6 - A5 -", "G5 - F#5 G5 E5 - . .", "G5 F5 E5 D5 B4 - D5 -", "C5 - G4 - C5 - . ."],
        kick: [0, 4],
        hat: [2, 6],
    },
    race: {
        step: 0.14,
        wave: "triangle",
        chords: [Em, Em, C, D, Em, G, C, D],
        pattern: [0, 1, 2, 1, 0, 1, 2, 1],
        bass: [0, 2, 4, 6],
        tune: ["E5 . E5 G5 . E5 B5 -", "G5 A5 . G5 E5 . D5 .", "C5 . E5 G5 . E5 C6 -", "A5 B5 . A5 F#5 . D5 .", "E5 . G5 B5 . G5 E6 -", "D6 B5 . G5 D5 . G5 .", "C6 . B5 A5 G5 . E5 .", "F#5 . A5 . D6 - . ."],
        kick: [0, 4],
        hat: [2, 6, 7],
    },
    arcade: {
        step: 0.14,
        wave: "square",
        chords: [F, C, Dm, Bb, F, C, Bb, C],
        pattern: [0, -1, 2, -1, 1, -1, 2, -1],
        bass: [0, 3, 6],
        tune: ["F5 . A5 C6 . A5 F5 .", "E5 . G5 C6 . G5 E5 .", "D5 . F5 A5 . D6 A5 .", "D6 - C6 Bb5 . F5 D5 .", "C6 . A5 F5 A5 C6 F6 .", "E6 - C6 G5 . E5 G5 .", "F5 G5 Bb5 D6 - Bb5 . .", "C6 . G5 . E5 . G5 ."],
        kick: [0, 4],
        hat: [2, 6],
    },
    club: {
        step: 0.125,
        wave: "triangle",
        chords: [Am, Am, F, F, C, C, G, G],
        pattern: [0, -1, 1, 2, -1, 1, -1, 2],
        bass: [0, 3, 6],
        tune: ["A4 . . C5 . . E5 .", ". . D5 . C5 . . .", "A4 . . C5 . . F5 .", ". . E5 . C5 . . .", "G4 . . C5 . . E5 .", ". . G5 . E5 . . .", "B4 . . D5 . . G5 .", ". F5 . D5 . B4 . ."],
        kick: [0, 4],
        hat: [2, 6],
    },
    sneak: {
        step: 0.22,
        wave: "triangle",
        chords: [Dm, Dm, Gm, A, Dm, Gm, A, Dm],
        pattern: [-1, -1, 1, -1, -1, -1, 2, -1],
        bass: [0, 4],
        tune: ["D5 . F5 . A5 . G#5 .", "A5 . . . F5 . D5 .", "G5 . Bb5 . A5 . G5 .", "E5 . C#5 . A4 . . .", "D5 . F5 . A5 . D6 .", "Bb5 . A5 . G5 . D5 .", "E5 . G5 . F5 E5 C#5 .", "D5 . . A4 D5 . . ."],
        hat: [4],
    },
    space: {
        step: 0.2,
        wave: "sine",
        chords: [D, A, Bm, G, D, A, G, A],
        pattern: [0, 1, 2, 1, 2, 1, 0, 1],
        bass: [0],
        tune: ["F#5 - - A5 - - D6 -", "C#6 - - A5 - - E5 -", "D5 - - F#5 - - B5 -", "G5 - - B5 - - D5 -", "F#5 - A5 - D6 - F#6 -", "E6 - - C#6 - - A5 -", "B5 - D6 - B5 - G5 -", "A5 - - - E5 - C#5 -"],
        kick: [0],
    },
    ember: {
        step: 0.19,
        wave: "triangle",
        chords: [Em, Em, D, Em, G, D, C, Bm],
        pattern: [0, -1, 2, 0, -1, 2, 1, -1],
        bass: [0, 3, 5],
        tune: ["E5 - . E5 G5 - A5 .", "B5 - A5 G5 . E5 . .", "D5 - . D5 F#5 - A5 .", "G5 - E5 . . . E5 .", "B5 - . B5 D6 - B5 .", "A5 - F#5 D5 . F#5 . .", "G5 - E5 . C5 - E5 .", "F#5 - D5 . B4 - . ."],
        kick: [0, 2, 3, 5],
        hat: [1, 4, 6, 7],
    },
    neon: {
        step: 0.15,
        wave: "square",
        chords: [Am, F, C, G, Am, F, Dm, Em],
        pattern: [0, 2, 1, 2, 0, 2, 1, 2],
        bass: [0, 1, 2, 3, 4, 5, 6, 7],
        tune: ["E5 - - C5 . A4 C5 E5", "A5 - - G5 F5 - C5 .", "G5 - - E5 . C5 E5 G5", "B5 - A5 G5 D5 - . .", "C6 - - B5 . A5 E5 A5", "A5 - G5 F5 . C5 F5 A5", "F5 - - A5 . D6 - A5", "G5 - B5 - E5 - . ."],
        kick: [0, 4],
        hat: [2, 6],
    },
    breeze: {
        step: 0.17,
        wave: "triangle",
        chords: [F, Am, Bb, C, Dm, Am, Gm, C],
        pattern: [0, -1, 1, 2, -1, 1, 2, -1],
        bass: [0, 4],
        tune: ["C6 - A5 F5 . A5 C6 .", "E6 - C6 . A5 . . .", "D6 - Bb5 F5 . Bb5 D6 .", "C6 - G5 . E5 . G5 .", "A5 - D6 . F6 . E6 D6", "C6 - A5 . E5 . A5 .", "Bb5 - A5 G5 . A5 Bb5 D6", "C6 . E6 . C6 - . ."],
        hat: [2, 6],
    },
    western: {
        step: 0.17,
        wave: "triangle",
        chords: [Em, Em, G, D, Em, C, D, Em],
        pattern: [0, -1, 2, 1, -1, 2, 1, 2],
        bass: [0, 4],
        tune: ["E5 - . B5 - . A5 B5", "G5 - - E5 - . . .", "D5 - . G5 - . B5 A5", "F#5 - - D5 - . . .", "E5 - . B5 - . D6 B5", "C6 - B5 A5 G5 - E5 .", "F#5 - G5 A5 - F#5 D5 .", "E5 - - - . . B4 ."],
        kick: [0, 3, 4],
        hat: [2, 6, 7],
    },
    kitchen: {
        step: 0.16,
        wave: "triangle",
        chords: [F, F, Bb, C, F, Dm, Bb, C],
        pattern: [0, -1, 1, 2, -1, 1],
        bass: [0, 3],
        tune: ["F5 - A5 C6 - A5", "F5 - A5 G5 F5 .", "D5 - F5 Bb5 - F5", "E5 - G5 C5 - .", "A5 - C6 F6 - C6", "A5 - F5 D5 - .", "Bb5 A5 G5 F5 - D5", "E5 - G5 C5 - ."],
        kick: [0, 3],
        hat: [2, 5],
    },
    puzzle: {
        step: 0.21,
        wave: "triangle",
        chords: [C, Am, Dm, G, Em, Am, F, G],
        pattern: [0, -1, 2, -1, 1, -1, 2, -1],
        bass: [0, 4],
        tune: ["C5 . E5 . G5 . . .", "A5 . E5 . C5 . . .", "D5 . F5 . A5 . F5 .", "G5 . D5 . B4 . . .", "E5 . G5 . B5 . G5 .", "A5 . C6 . E5 . . .", "F5 . A5 . C6 . A5 .", "B5 . G5 . D5 . . ."],
        hat: [2, 6],
    },
    mystery: {
        step: 0.24,
        wave: "sine",
        chords: [Am, Am, F, Em, Am, Dm, Em, Am],
        pattern: [0, 1, 2, 1, 0, 1, 2, 1],
        bass: [0],
        tune: ["A4 - - . C5 - B4 .", "A4 - - . G#4 - A4 .", "F5 - - . E5 - C5 .", "B4 - - . G4 - . .", "C5 - - . E5 - D#5 .", "D5 - - . F5 - A5 .", "G5 - E5 . D#5 - B4 .", "A4 - - - . . . ."],
        hat: [4],
    },
    clockwork: {
        step: 0.18,
        wave: "triangle",
        chords: [Dm, C, Bb, A, Dm, Gm, A, Dm],
        pattern: [0, 2, 1, 2, 0, 2, 1, 2],
        bass: [0, 2, 4, 6],
        tune: ["D5 . . A5 . . F5 .", "E5 . . G5 . . C5 .", "D5 . . F5 . . Bb5 .", "A5 . . E5 . . C#5 .", "D6 . A5 . F5 . D5 .", "G5 . Bb5 . D6 . Bb5 .", "A5 . C#5 . E5 . G5 .", "F5 . E5 . D5 . . ."],
        hat: [0, 2, 4, 6],
    },
    stadium: {
        step: 0.16,
        wave: "square",
        chords: [G, G, C, D, Em, C, D, G],
        pattern: [0, -1, 2, -1, 0, -1, 1, -1],
        bass: [0, 2, 4, 6],
        tune: ["G5 - . G5 B5 - D6 -", "D6 - B5 - G5 . . .", "E5 - . E5 G5 - C6 -", "A5 - F#5 - D5 . . .", "B5 - . B5 E6 - D6 -", "C6 - G5 - E5 . G5 .", "A5 - . A5 D6 - F#5 -", "G5 - . G5 G5 - . ."],
        kick: [0, 2, 3],
        hat: [4, 7],
    },
};

const halfTones: { [letter: string]: number | undefined } = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const pitchOf = (name: string): number => {
    const bent = name.includes("#") ? 1 : name.includes("b") ? -1 : 0;
    return 440 * 2 ** ((halfTones[name[0]]! + bent - 9) / 12 + Number(name.at(-1)) - 4);
};
