// Short Tones And A Quiet Music Loop, No Sound Files

// Pitch, Seconds, Then An Optional Slide And Wave
type Tone = [frequency: number, seconds: number, slide?: number, wave?: OscillatorType];

const tones: { [name: string]: Tone | undefined } = {
    hit: [660, 0.08],
    miss: [180, 0.12],
    tag: [520, 0.15],
    bank: [880, 0.12],
    crash: [110, 0.4],
    splash: [400, 0.2],
    finish: [990, 0.3],
    win: [784, 0.5],
    count: [440, 0.15],
    go: [880, 0.35],
    coin: [988, 0.1, 1976],
    boom: [120, 0.35, 50, "triangle"],
    out: [330, 0.3, 165],
    seat: [660, 0.12, 990],
    signal: [1046, 0.25],
    drop: [400, 0.3, 100],
    tick: [1200, 0.03],
    pad0: [261.63, 0.35],
    pad1: [293.66, 0.35],
    pad2: [329.63, 0.35],
    pad3: [392, 0.35],
    pad4: [440, 0.35],
    pad5: [523.25, 0.35],
};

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
    const tone = tones[name];
    const level = volumes().effects * 0.2;
    if (!tone || level <= 0 || delay < -latest) return;
    audio ??= new AudioContext();
    const [frequency, seconds, slide, wave] = tone;
    note(audio, audio.destination, frequency, audio.currentTime + Math.max(0, delay) / 1000, seconds, level, wave, slide);
};

// Four Soft Chords In Eighth Notes, 120 Beats A Minute
const chords = [
    [261.63, 329.63, 392],
    [196, 246.94, 293.66],
    [220, 261.63, 329.63],
    [174.61, 220, 261.63],
];
const pattern = [0, 1, 2, 1, 0, 2, 1, 2];
const noteSeconds = 0.25;
let bus: GainNode | null = null;
let nextAt = 0;
let step = 0;
let timer: ReturnType<typeof setInterval> | undefined;

const schedule = () => {
    if (!audio || !bus) return;
    const level = volumes().music * 0.1;
    // Notes Booked 0.3 S Ahead, So Timers Never Gap
    while (nextAt < audio.currentTime + 0.3) {
        const chord = chords[Math.floor(step / pattern.length) % chords.length];
        if (level > 0) {
            note(audio, bus, chord[pattern[step % pattern.length]] * 2, nextAt, noteSeconds * 0.9, level, "triangle");
            if (step % pattern.length === 0) note(audio, bus, chord[0] / 2, nextAt, noteSeconds * pattern.length, level * 0.8);
        }
        nextAt += noteSeconds;
        step++;
    }
};

// Loops While A Game Wants It, Stops At Once
export const music = (on: boolean): void => {
    if (on === Boolean(bus)) return;
    clearInterval(timer);
    if (bus) {
        const fading = bus;
        fading.gain.setTargetAtTime(0, audio!.currentTime, 0.03);
        setTimeout(() => fading.disconnect(), 500);
        bus = null;
    }
    if (!on) return;
    audio ??= new AudioContext();
    bus = audio.createGain();
    bus.connect(audio.destination);
    nextAt = audio.currentTime + 0.05;
    step = 0;
    timer = setInterval(schedule, 100);
    schedule();
};
