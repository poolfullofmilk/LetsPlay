// Short Tones And Seven Quiet Music Loops, No Sound Files

// Pitch, Seconds, Then An Optional Slide And Wave
type Tone = [frequency: number, seconds: number, slide?: number, wave?: OscillatorType];

// A Sound Is One Tone Or A Run Of Them, Each Booked After The One Before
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

// A Sound Later Than This Is Dropped, Not Played Late
const latest = 250;

let audio: AudioContext | undefined;

// The App Bar's Volumes, 0 To 1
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

// Plays After delay Milliseconds, So Every Page Plays Together
export const play = (name: string, delay = 0): void => {
    const sound = tones[name];
    const level = volumes().effects * 0.2;
    if (!sound || level <= 0 || delay < -latest) return;
    audio ??= new AudioContext();
    let startAt = audio.currentTime + Math.max(0, delay) / 1000;
    for (const [frequency, seconds, slide, wave] of isRun(sound) ? sound : [sound]) {
        note(audio, audio.destination, frequency, startAt, seconds, level, wave, slide);
        startAt += seconds;
    }
};

// step: Seconds A Note; pattern: Which Chord Tone Each Of 8 Steps Plays, -1 Rests; bass: The Steps That Sound The Root An Octave Down
interface Track { step: number; wave: OscillatorType; chords: number[][]; pattern: number[]; bass: number[] }
const C = [261.63, 329.63, 392], G = [196, 246.94, 293.66], Am = [220, 261.63, 329.63], F = [174.61, 220, 261.63], Em = [164.81, 196, 246.94];
const Dm = [293.66, 349.23, 440], Bb = [233.08, 293.66, 349.23], Gm = [196, 233.08, 293.66], A = [220, 277.18, 329.63];
const tracks: { [name: string]: Track | undefined } = {
    party: { step: 0.25, wave: "triangle", chords: [C, G, Am, F], pattern: [0, 1, 2, 1, 0, 2, 1, 2], bass: [0] },
    chase: { step: 0.1875, wave: "triangle", chords: [Am, F, C, G], pattern: [0, 2, 1, 2, 0, 2, 1, 2], bass: [0, 4] },
    tense: { step: 0.375, wave: "sine", chords: [Dm, Bb, Gm, A], pattern: [0, -1, 2, -1, 1, -1, 2, -1], bass: [0] },
    think: { step: 0.3, wave: "sine", chords: [F, Dm, Bb, C], pattern: [0, 2, 1, -1, 0, 1, 2, -1], bass: [] },
    dance: { step: 0.2, wave: "triangle", chords: [C, Am, F, G], pattern: [0, 1, 2, 1, 2, 1, 0, 1], bass: [0, 2, 4, 6] },
    podium: { step: 0.25, wave: "triangle", chords: [C, F, G, C], pattern: [0, 1, 2, 2, 1, 2, 0, 2], bass: [0, 4] },
    board: { step: 0.3, wave: "triangle", chords: [C, Em, F, G], pattern: [0, -1, 1, 2, -1, 1, 0, -1], bass: [0] },
};

// Every Loop A Game May Name
export const trackNames = Object.keys(tracks);

let bus: GainNode | null = null;
let playing: string | null = null;
let track: Track | undefined;
let nextAt = 0;
let step = 0;
let timer: ReturnType<typeof setInterval> | undefined;

const schedule = () => {
    if (!audio || !bus || !track) return;
    const level = volumes().music * 0.1;
    const { chords, pattern, bass, wave } = track;
    // Notes Booked 0.3 S Ahead, So Timers Never Gap
    while (nextAt < audio.currentTime + 0.3) {
        const chord = chords[Math.floor(step / pattern.length) % chords.length];
        const beat = step % pattern.length;
        const tone = pattern[beat];
        if (level > 0) {
            // The Lead An Octave Up, Each Bass Note Lasting Until The Next Bass Step
            if (tone >= 0) note(audio, bus, chord[tone] * 2, nextAt, track.step * 0.9, level, wave);
            const bassAt = bass.indexOf(beat);
            if (bassAt >= 0) note(audio, bus, chord[0] / 2, nextAt, track.step * ((bass[bassAt + 1] ?? pattern.length) - beat), level * 0.8);
        }
        nextAt += track.step;
        step++;
    }
};

// Plays The Loop A Game Names, Another Name Fades The Old One Out First, Null Stops At Once
export const music = (name: string | null): void => {
    const wanted = name && tracks[name] ? name : null;
    if (wanted === playing) return;
    playing = wanted;
    clearInterval(timer);
    if (bus) {
        const fading = bus;
        fading.gain.setTargetAtTime(0, audio!.currentTime, 0.03);
        setTimeout(() => fading.disconnect(), 500);
        bus = null;
    }
    track = wanted ? tracks[wanted] : undefined;
    if (!track) return;
    audio ??= new AudioContext();
    bus = audio.createGain();
    bus.connect(audio.destination);
    nextAt = audio.currentTime + 0.05;
    step = 0;
    timer = setInterval(schedule, 100);
    schedule();
};
