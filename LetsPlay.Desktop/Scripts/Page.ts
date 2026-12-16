// A plain script, since Blazor calls it before any module has loaded: no import here
window.letsPlayVolume = (effects, music) => {
    const share = (value: number) => Math.min(1, Math.max(0, Number(value) || 0));
    window.letsPlaySound = { effects: share(effects), music: share(music) };
};

const partyLoaded = new Promise<void>((resolve) => (window.letsPlayLoaded = resolve));
window.letsPlayStart = async (...details) => {
    await partyLoaded;
    window.letsPlay.start(...details);
};
