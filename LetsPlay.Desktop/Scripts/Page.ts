window.letsPlayVolume = (effects, music) => {
    const share = (value: number) => Math.min(1, Math.max(0, Number(value) || 0));
    window.letsPlaySound = { effects: share(effects), music: share(music) };
};

const pickFor = (card: string) => {
    if (/^$|SwiftShader|Basic Render|llvmpipe|Intel(?!.*Arc)|Adreno|Radeon ?(\(TM\))? ?(R\d )?Graphics|Vega (?!56|64)\d|(?<!GTX )\b\d{3}MX?\b|\b(GT |MX)\d/i.test(card)) return "Low";
    return /RTX(?! \d050)|RX ([5-8][6-9]\d|9\d[6-9])\d/i.test(card) ? "Maximum" : "Medium";
};
window.letsPlayCard = () => {
    const graphics = document.createElement("canvas").getContext("webgl");
    const card = String(graphics?.getParameter(graphics.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? graphics.RENDERER) ?? "");
    graphics?.getExtension("WEBGL_lose_context")?.loseContext();
    if (card !== localStorage.getItem("letsPlayCard")) {
        localStorage.setItem("letsPlayCard", card);
        localStorage.removeItem("letsPlayPick");
        if (window.letsPlayQuality?.most) window.letsPlayGraphics(null);
    }
    return card;
};
const known = (name: string | null) => (name === "Low" || name === "Medium" || name === "Maximum" ? name : null);
window.letsPlayGraphics = (chosen) => {
    const picked = known(chosen);
    const best = pickFor(localStorage.getItem("letsPlayCard") ?? window.letsPlayCard!());
    const name = picked ?? known(localStorage.getItem("letsPlayPick")) ?? best;
    const most = picked ? undefined : best;
    const { letsPlayQuality: was } = window;
    if (was?.name !== name || was.most !== most) window.letsPlayQuality = { name, most };
    return name;
};

const partyLoaded = new Promise<void>((resolve) => (window.letsPlayLoaded = resolve));
window.letsPlayStart = async (...details) => {
    await partyLoaded;
    window.letsPlay.start(...details);
};
