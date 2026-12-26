import { shakeFor } from "./Games/Toon.ts";
import { pitchOf, songs } from "./Songs.ts";

type Tone = [frequency: number, seconds: number, slide?: number, wave?: OscillatorType];

const tones: { [name: string]: Tone | Tone[] | undefined } = {
    hit: [660, 0.08],
    miss: [180, 0.12],
    tag: [520, 0.15],
    bank: [880, 0.12],
    crash: [110, 0.4],
    splash: [400, 0.2],
    finish: [
        [783.99, 0.1],
        [987.77, 0.25],
    ],
    win: [
        [523.25, 0.12],
        [659.25, 0.12],
        [783.99, 0.12],
        [1046.5, 0.4],
    ],
    count: [440, 0.15],
    go: [880, 0.35],
    coin: [988, 0.1, 1976],
    boom: [120, 0.35, 50, "triangle"],
    out: [330, 0.3, 165],
    seat: [660, 0.12, 990],
    signal: [1046, 0.25],
    drop: [400, 0.3, 100],
    tick: [1200, 0.03],
    dash: [900, 0.12, 300],
    bounce: [360, 0.1, 620, "triangle"],
    bump: [150, 0.18, 70, "triangle"],
    ready: [784, 0.08],
    award: [
        [659.25, 0.1],
        [987.77, 0.2],
    ],
    roll: [
        [420, 0.05],
        [520, 0.05],
        [620, 0.05],
        [720, 0.08],
    ],
    gem: [
        [987.77, 0.08],
        [1318.5, 0.08],
        [1975.5, 0.2],
    ],
    emote: [520, 0.09, 1040, "triangle"],
    cheer: [
        [523.25, 0.1],
        [659.25, 0.1],
        [783.99, 0.1],
        [1046.5, 0.3],
    ],

    leave: [
        [523.25, 0.1],
        [392, 0.1],
        [311.13, 0.22],
    ],
    join: [
        [392, 0.09],
        [523.25, 0.09],
        [783.99, 0.2],
    ],
    turn: [
        [659.25, 0.09],
        [880, 0.16],
    ],
    step: [300, 0.05, 210, "triangle"],
    land: [
        [190, 0.07, 120, "triangle"],
        [160, 0.1, 90, "triangle"],
    ],
    spawn: [
        [1568, 0.07],
        [2093, 0.07],
        [2637, 0.18],
    ],
    lucky: [
        [880, 0.08],
        [1108.7, 0.08],
        [1318.5, 0.18],
    ],
    gift: [
        [698.46, 0.08],
        [880, 0.08],
        [1046.5, 0.08],
        [1396.9, 0.16],
    ],
    again: [
        [523.25, 0.08],
        [783.99, 0.08],
        [523.25, 0.08],
        [783.99, 0.16],
    ],
    heal: [
        [587.33, 0.12],
        [739.99, 0.12],
        [880, 0.24],
    ],
    portal: [
        [300, 0.18, 1200],
        [1200, 0.2, 500],
    ],
    trap: [
        [520, 0.06, 260, "triangle"],
        [880, 0.05],
    ],
    snap: [
        [1400, 0.03, 400, "square"],
        [160, 0.2, 80, "triangle"],
    ],
    shield: [
        [1046.5, 0.06],
        [1568, 0.22],
    ],
    sling: [340, 0.22, 1100],
    rocket: [130, 0.7, 900, "sawtooth"],
    thunder: [
        [90, 0.12, 40, "sawtooth"],
        [140, 0.1, 50, "triangle"],
        [70, 0.5, 30, "sawtooth"],
    ],
    slow: [
        [700, 0.2, 350],
        [350, 0.35, 120],
    ],
    steal: [
        [900, 0.07, 1300],
        [1300, 0.12, 700],
    ],
    shop: [
        [1318.5, 0.08],
        [1046.5, 0.16],
    ],
    buy: [
        [1975.5, 0.05],
        [2637, 0.2],
    ],
    ghost: [
        [420, 0.35, 620],
        [620, 0.45, 300],
    ],
    star: [
        [1174.7, 0.07],
        [1480, 0.07],
        [1760, 0.07],
        [2349.3, 0.22],
    ],
    turbo: [
        [220, 0.22, 880, "sawtooth"],
        [880, 0.16, 1320],
    ],
    splat: [
        [240, 0.06, 90, "triangle"],
        [500, 0.08, 140],
    ],
    ding: [
        [1568, 0.06],
        [2093, 0.28],
    ],
    flip: [700, 0.05, 1000, "triangle"],
    match: [
        [880, 0.07],
        [1174.7, 0.16],
    ],
    perfect: [
        [1046.5, 0.06],
        [1568, 0.2],
    ],
    stack: [200, 0.09, 120, "triangle"],
    glide: [300, 0.4, 900],
    shot: [1400, 0.1, 160, "triangle"],
    cut: [
        [1800, 0.05, 900],
        [900, 0.1, 500],
    ],
    dig: [260, 0.07, 140, "triangle"],
    goal: [
        [392, 0.1],
        [523.25, 0.1],
        [659.25, 0.1],
        [783.99, 0.36],
    ],
    whistle: [
        [2093, 0.12, 2217],
        [2217, 0.22, 2093],
    ],
    bleat: [
        [520, 0.08, 480, "triangle"],
        [500, 0.16, 420, "triangle"],
    ],
    swish: [
        [2400, 0.08, 1200, "triangle"],
        [1174.7, 0.14],
    ],
    cash: [
        [1318.5, 0.05],
        [1760, 0.16],
    ],
    twice: [
        [420, 0.06],
        [560, 0.06],
        [420, 0.06],
        [700, 0.12],
    ],
    triple: [
        [420, 0.05],
        [560, 0.05],
        [420, 0.05],
        [560, 0.05],
        [840, 0.14],
    ],
    boots: [
        [300, 0.05, 420, "triangle"],
        [380, 0.05, 520, "triangle"],
        [460, 0.05, 640, "triangle"],
        [560, 0.1, 900, "triangle"],
    ],
    stars: [
        [1318.5, 0.06],
        [1760, 0.06],
        [1568, 0.06],
        [2093, 0.06],
        [2637, 0.2],
    ],
    gold: [
        [784, 0.08, 1568],
        [1568, 0.1],
        [2093, 0.24],
    ],
    magnet: [
        [110, 0.3, 330, "triangle"],
        [330, 0.18, 660],
    ],
    map: [
        [900, 0.04, 1300, "triangle"],
        [1100, 0.04, 1500, "triangle"],
        [1568, 0.08],
        [2093, 0.18],
    ],
    balloon: [
        [260, 0.88, 900],
        [900, 0.12, 1100],
    ],
    mirror: [
        [2093, 0.05],
        [2637, 0.05],
        [3136, 0.2],
    ],
    mine: [
        [180, 0.08, 120, "triangle"],
        [1400, 0.04],
        [1400, 0.04],
    ],
    slots: [
        [320, 0.1, 160, "triangle"],
        [1200, 0.06],
        [1500, 0.06],
        [1200, 0.06],
        [1500, 0.06],
        [1200, 0.06],
        [1000, 0.1],
        [1500, 0.06],
        [1200, 0.06],
        [1200, 0.1],
        [1500, 0.08],
        [1500, 0.1],
    ],
    box: [
        [220, 0.08, 150, "triangle"],
        [270, 0.08, 180, "triangle"],
        [330, 0.08, 220, "triangle"],
        [270, 0.08, 180, "triangle"],
        [330, 0.08, 220, "triangle"],
        [400, 0.08, 270, "triangle"],
        [500, 0.4, 1400],
    ],
    cannon: [
        [2600, 0.15, 2000, "triangle"],
        [2000, 0.15, 2800, "triangle"],
        [2800, 0.15, 2200, "triangle"],
        [160, 0.45, 45, "triangle"],
    ],
    twister: [
        [180, 0.35, 720, "triangle"],
        [720, 0.2, 340, "triangle"],
        [340, 0.25, 960, "triangle"],
        [960, 0.25, 300, "triangle"],
    ],
    quake: [
        [95, 0.12, 50, "sawtooth"],
        [70, 0.12, 40, "sawtooth"],
        [110, 0.12, 55, "sawtooth"],
        [80, 0.4, 32, "sawtooth"],
    ],
    ufo: [
        [620, 0.11, 930],
        [930, 0.11, 620],
        [620, 0.11, 930],
        [930, 0.11, 620],
        [620, 0.2, 1240],
    ],
    beam: [
        [500, 0.3, 1500],
        [1500, 0.2, 1100],
        [1100, 0.4, 400],
    ],
    bowl: [
        [150, 0.1, 110, "triangle"],
        [140, 0.1, 105, "triangle"],
        [160, 0.1, 115, "triangle"],
        [150, 0.1, 110, "triangle"],
        [170, 0.2, 120, "triangle"],
    ],
    pins: [
        [1500, 0.04, 700, "triangle"],
        [1900, 0.04, 850, "triangle"],
        [1250, 0.04, 550, "triangle"],
        [1700, 0.1, 600, "triangle"],
    ],
    banana: [
        [420, 0.16, 940, "triangle"],
        [240, 0.09, 120, "triangle"],
    ],
    slip: [
        [600, 0.1, 1400],
        [1400, 0.35, 260],
        [150, 0.14, 70, "triangle"],
    ],
    fireworks: [
        [500, 0.2, 1500],
        [600, 0.2, 1800],
        [700, 0.25, 2100],
    ],
    burst: [
        [220, 0.06, 80, "triangle"],
        [2637, 0.04],
        [2093, 0.04],
        [3136, 0.14],
    ],
    trade: [
        [587.33, 0.16, 880],
        [880, 0.16, 587.33],
        [587.33, 0.16, 880],
        [880, 0.17, 1174.7],
    ],
    bell: [
        [2349.3, 0.03, 0, "triangle"],
        [1174.7, 0.7],
    ],
    puff: [240, 0.1, 420, "triangle"],
    creak: [
        [900, 0.12, 1250, "triangle"],
        [1250, 0.16, 980, "triangle"],
    ],
    pop: [
        [900, 0.04, 120, "square"],
        [90, 0.25, 45, "triangle"],
    ],
    skid: [
        [1300, 0.2, 980, "triangle"],
        [980, 0.18, 760, "triangle"],
    ],
    fall: [1500, 0.6, 320],
    whirl: [
        [980, 0.11, 700],
        [840, 0.11, 590],
        [710, 0.12, 480],
        [590, 0.2, 330],
    ],
    cogs: [
        [1900, 0.04, 1300, "triangle"],
        [1250, 0.06, 820, "triangle"],
        [1900, 0.04, 1300, "triangle"],
        [1250, 0.08, 820, "triangle"],
    ],
    pad0: [261.63, 0.35],
    pad1: [293.66, 0.35],
    pad2: [329.63, 0.35],
    pad3: [392, 0.35],
    pad4: [440, 0.35],
    pad5: [523.25, 0.35],
    flap: [280, 0.09, 520],
    kick: [140, 0.16, 45],
    hat: [7000, 0.025, 5000, "triangle"],
    root0: [130.81, 0.4, 0, "triangle"],
    root1: [110, 0.4, 0, "triangle"],
    root2: [87.31, 0.4, 0, "triangle"],
    root3: [98, 0.4, 0, "triangle"],
};

const isRun = (sound: Tone | Tone[]): sound is Tone[] => Array.isArray(sound[0]);

const latest = 250;

let audio: AudioContext | undefined;
export const openSound = (): void => void (audio ??= new AudioContext());

const volumes = () => window.letsPlaySound ?? { effects: 0.6, music: 0.3 };

const note = (context: AudioContext, output: AudioNode, frequency: number, startAt: number, seconds: number, level: number, wave: OscillatorType = "sine", slide?: number) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(slide, startAt + seconds);
    gain.gain.setValueAtTime(level, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + seconds);
    oscillator.connect(gain).connect(output);
    oscillator.start(startAt);
    oscillator.stop(startAt + seconds);
};

const climbing = new Set(["coin", "hit", "gem", "bank", "finish", "tag", "lucky", "match", "perfect", "swish", "bleat", "ding", "puff"]);
const climbWithin = 1600;
const climbSteps = [0, 2, 4, 7, 9, 12, 14, 16];
const climbs = new Map<string, { at: number; step: number }>();

const climbOf = (name: string, at: number): number => {
    if (!climbing.has(name)) return 1;
    const last = climbs.get(name);
    const step = last && at - last.at < climbWithin ? Math.min(last.step + 1, climbSteps.length - 1) : 0;
    climbs.set(name, { at, step });
    return 2 ** (climbSteps[step] / 12);
};

export const play = (name: string, delay = 0): void => {
    shakeFor(name, delay);
    const sound = tones[name];
    const level = volumes().effects * 0.2;
    if (!sound || level <= 0 || delay < -latest) return;
    audio ??= new AudioContext();
    let startAt = audio.currentTime + Math.max(0, delay) / 1000;
    const climb = climbOf(name, startAt * 1000);
    for (const [frequency, seconds, slide, wave] of isRun(sound) ? sound : [sound]) {
        note(audio, audio.destination, frequency * climb, startAt, seconds, level, wave, slide && slide * climb);
        startAt += seconds;
    }
};

interface Track {
    step: number;
    wave: OscillatorType;
    chords: number[][];
    pattern: number[];
    bass: number[];
    tune: ({ pitch: number; steps: number } | null)[];
    kick: number[];
    hat: number[];
}

const trackOf = (name: string): Track | undefined => {
    const song = songs[name];
    if (!song) return undefined;
    const { tune = [], kick = [], hat = [], chords, ...rest } = song;
    const names = tune.join(" ").split(" ").filter(Boolean);
    const held = (from: number) => names.slice(from + 1).findIndex((other) => other !== "-");
    return {
        ...rest,
        kick,
        hat,
        chords: chords.map((chord) => chord.split(" ").map(pitchOf)),
        tune: names.map((each, place) => (each === "-" || each === "." ? null : { pitch: pitchOf(each), steps: 1 + (held(place) < 0 ? names.length - place - 1 : held(place)) })),
    };
};

const loudness: { [wave in OscillatorType]?: number } = { square: 0.3 };

export const trackNames = Object.keys(songs);

let bus: GainNode | null = null;
let playing: string | null = null;
let track: Track | undefined;
let nextAt = 0;
let step = 0;
let timer: ReturnType<typeof setInterval> | undefined;

const schedule = () => {
    if (!audio || !bus || !track) return;
    const level = volumes().music * 0.1;
    const { chords, pattern, bass, wave, tune, kick, hat } = track;
    const lead = level * (loudness[wave] ?? 1);
    while (nextAt < audio.currentTime + 0.3) {
        const chord = chords[Math.floor(step / pattern.length) % chords.length];
        const beat = step % pattern.length;
        const tone = pattern[beat];
        if (level > 0) {
            const sung = tune[step % tune.length];
            if (sung) note(audio, bus, sung.pitch, nextAt, track.step * (sung.steps + 0.4), lead, wave);
            if (tone >= 0) note(audio, bus, chord[tone] * (tune.length ? 1 : 2), nextAt, track.step * 0.9, tune.length ? level * 0.45 : lead, tune.length ? "triangle" : wave);
            const bassAt = bass.indexOf(beat);
            if (bassAt >= 0) note(audio, bus, chord[0] / 2, nextAt, track.step * ((bass[bassAt + 1] ?? pattern.length) - beat), level * 0.8);
            if (kick.includes(beat)) note(audio, bus, 130, nextAt, 0.14, level * 1.1, "sine", 45);
            if (hat.includes(beat)) note(audio, bus, 7000, nextAt, 0.025, level * 0.3, "triangle", 5000);
        }
        nextAt += track.step;
        step++;
    }
};

export const music = (name: string | null): void => {
    const wanted = name && songs[name] ? name : null;
    if (wanted === playing) return;
    playing = wanted;
    clearInterval(timer);
    if (bus) {
        const fading = bus;
        fading.gain.setTargetAtTime(0, audio!.currentTime, 0.03);
        setTimeout(() => fading.disconnect(), 500);
        bus = null;
    }
    track = wanted ? trackOf(wanted) : undefined;
    if (!track) return;
    audio ??= new AudioContext();
    bus = audio.createGain();
    bus.connect(audio.destination);
    nextAt = audio.currentTime + 0.05;
    step = 0;
    timer = setInterval(schedule, 100);
    schedule();
};
