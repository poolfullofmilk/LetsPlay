const qualities = {
    Low: { sharpness: [0.8, 0.65], widest: 1600, light: "none", water: "still", airs: false },
    Medium: { sharpness: [1, 0.8, 0.65], widest: 2560, light: "plain", water: "mirrors", airs: true },
    Maximum: { sharpness: [1, 0.8, 0.65], widest: Infinity, light: "shaded", water: "ripples", airs: true },
};
const names = Object.keys(qualities) as QualityName[];

export type QualityName = keyof typeof qualities;

declare global {
    var letsPlayQuality: { name: QualityName; most?: QualityName } | undefined;
}

export const qualityName = (): QualityName => globalThis.letsPlayQuality?.name ?? "Medium";
export const quality = (): (typeof qualities)[QualityName] => qualities[qualityName()];

export const stepPick = (by: 1 | -1): boolean => {
    const picked = globalThis.letsPlayQuality;
    if (!picked?.most) return false;
    const place = names.indexOf(picked.name) + by;
    if (place < 0 || place > names.indexOf(picked.most)) return false;
    picked.name = names[place];
    localStorage.setItem("letsPlayPick", picked.name);
    return true;
};
