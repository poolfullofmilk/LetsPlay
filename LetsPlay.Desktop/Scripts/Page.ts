// The App Bar's Volumes, Read By Every Sound
window.letsPlayVolume = (effects, music) => {
    const share = (value: number) => Math.min(1, Math.max(0, Number(value) || 0));
    window.letsPlaySound = { effects: share(effects), music: share(music) };
};

// A Start Waits For Party.js, A Module That Loads Late
const partyLoaded = new Promise<void>((resolve) => (window.letsPlayLoaded = resolve));
window.letsPlayStart = async (...details) => {
    await partyLoaded;
    window.letsPlay.start(...details);
};
