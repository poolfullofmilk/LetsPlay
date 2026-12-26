import type { Point } from "../Contract.ts";
import type { Board, Kinds, SpaceKind } from "../TreasureTrail/Map.ts";
import type { Diorama } from "./Diorama.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { model } from "./Models.ts";
import { walk } from "./Isle.ts";

const cream: Skin = { kind: "enamel", colour: "#fff6e2" };
const star = (reach: number, inner: number): Flat[] => Array.from({ length: 10 }, (_, side): Flat => [Math.sin((side / 5) * Math.PI) * (side % 2 ? inner : reach), -Math.cos((side / 5) * Math.PI) * (side % 2 ? inner : reach)]);
export const heart = (size: number): Flat[] => Array.from({ length: 36 }, (_, step): Flat => {
    const turn = (step / 36) * Math.PI * 2;
    return [size * Math.sin(turn) ** 3, (-size / 16) * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) - size * 0.05];
});
export const block = (wide: number, high: number, x = 0, y = 0): Flat[] => [[x - wide / 2, y - high / 2], [x + wide / 2, y - high / 2], [x + wide / 2, y + high / 2], [x - wide / 2, y + high / 2]];
const spiral = (reach: number, turn: number): Vec[] => Array.from({ length: 13 }, (_, step): Vec => {
    const share = step / 12;
    return [Math.cos(turn + share * 3.9) * reach * (0.1 + 0.9 * share), Math.sin(turn + share * 3.9) * reach * (0.1 + 0.9 * share), 1.4];
});

const pictures: Record<SpaceKind | "portal" | "start", (mould: Mould) => void> = {
    lucky: (mould) => mould.slab(cream, [star(17.5, 8.2)], 0, 5, 3.2),
    again: (mould) => {
        mould.tube(cream, Array.from({ length: 19 }, (_, step): Vec => [Math.cos(-0.5 - (step / 18) * 4.7) * 11.5, Math.sin(-0.5 - (step / 18) * 4.7) * 11.5, 1.6]), 2.7);
        mould.slab(cream, [[[5.6, -9.6], [18.4, -11.4], [13.6, 0.6]]], 0, 4.6, 1.8);
    },
    gift: (mould) => {
        mould.slab(cream, [block(25, 14.5, 0, 6)], 0, 4, 2);
        mould.slab(cream, [block(29, 7, 0, -4)], 0, 5.4, 2);
        for (const side of [-1, 1]) mould.tube(cream, [[0, -8, 3], [side * 8, -15, 3.4], [side * 10.5, -10, 3.2], [0, -8, 3]], 1.9);
        mould.box({ kind: "enamel", colour: "#1d4fd0" }, 0, 3, 0, 5, 21, 5.9, 0.8);
    },
    heal: (mould) => mould.slab(cream, [heart(15.5)], 0, 5.4, 4.4),
    shop: (mould) => {
        for (let strip = 0; strip < 5; strip++) {
            const x = -12.4 + strip * 6.2;
            mould.slab({ kind: "enamel", colour: strip % 2 ? "#ffd38a" : "#fff6e2" }, [[[x * 0.82 - 2.6, -14], [x * 0.82 + 2.6, -14], [x + 3, -3], [x + 1.8, 0.6], [x - 1.8, 0.6], [x - 3, -3]]], 0, 5, 1.4);
        }
        for (const side of [-1, 1]) mould.slab(cream, [block(3, 17, side * 11.4, 6)], 0, 3, 1);
        mould.slab(cream, [block(26, 6, 0, 11.5)], 0, 4.4, 1.6);
    },
    portal: (mould) => {
        for (const arm of [0, 1, 2]) mould.tube({ kind: "enamel", colour: "#f3ecff", glow: 0.12 }, spiral(19, (arm / 3) * Math.PI * 2), (share) => 1.3 + 2 * Math.sin(Math.PI * Math.min(1, share * 0.9 + 0.1)));
    },
    start: (mould) => {
        mould.tube(cream, [[-8, 15, 1.6], [-8, -15, 1.6]], 1.8);
        mould.sheet(cream, 12, 4, (across, down) => [-7 + across * 20, -14 + down * 14 + Math.sin(across * 5) * 1.6, 3 + Math.sin(across * 5) * 1.4]);
    },
};

const stone = (variant: number): Mould =>
    model(`trail stone ${variant}`, (mould) => {
        const uneven = (skin: Skin, ridges: readonly (readonly number[])[], rough: number) => {
            mould.wear(skin);
            mould.weave(48, ridges.length, (side, ring) => {
                const turn = (side / 48) * Math.PI * 2;
                const [reach, up, outward, upward] = ridges[ring];
                const swell = 1 + rough * lumps(Math.cos(turn) * 1.8 + variant * 3.7, Math.sin(turn) * 1.8, 1.5);
                mould.corner(Math.cos(turn) * reach * swell, Math.sin(turn) * reach * swell, up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
            }, true);
        };
        uneven({ kind: "stone", colour: "#ffffff", tint: 2 }, eased([[29.6, -4], [29.6, 3.4], [23, 4.4], [0, 4.4]], [0, 3, 1, 0]), 0.09);
        uneven({ kind: "stone", colour: "#ffffff", tint: 1 }, eased([[23.6, 3], [23.8, 7.4], [20.4, 7.4], [19.4, 6.6], [0, 6.9]], [0, 1.8, 0.6, 1, 0]), 0.05);
    });
const lid = (variant: number): Mould =>
    model(`trail lid ${variant}`, (mould) => {
        mould.lathe({ kind: "painted", colour: "#ffffff", tint: 2 }, 0, 0, 0, eased([[29.4, -4], [29.4, 6.4], [26.2, 7.8], [24.6, 6.6], [24.4, 2]], [0, 2, 1.2, 0.8, 0]), 48);
        const cuts = [-25, -13.4 + (variant % 3), -1.4 + (variant % 2) * 2.4, 11.2 - (variant % 3), 25];
        for (let board = 0; board < 4; board++) {
            const [from, to] = [cuts[board] + 0.6, cuts[board + 1] - 0.6];
            const loop: Flat[] = [];
            for (let step = 0; step <= 8; step++) loop.push([Math.sqrt(Math.max(1, 24.6 ** 2 - (from + ((to - from) * step) / 8) ** 2)), from + ((to - from) * step) / 8]);
            mould.within(moved(board * 37, 0), () => mould.slab({ kind: "wood", colour: "#ffffff", tint: 1 }, [[...loop, ...loop.map(([x, y]): Flat => [-x, y]).toReversed()].map(([x, y]): Flat => [x - board * 37, y])], 1, 5.6 + ((board * 7 + variant) % 3) * 0.3, 1.4));
        }
        for (const [x, y] of [[-17, -7], [17, 6], [-15, 17], [14, -18]]) mould.ball({ kind: "metal", colour: "#5c5148" }, x, y, 6.6, 1.5, 1.5, 0.9);
    });
const pad = (): Mould =>
    model("trail pad", (mould) => {
        mould.lathe(cream, 0, 0, 0, eased([[29.8, -4], [29.8, 5.6], [27, 8], [24.8, 7]], [0, 2.4, 1.8, 0]), 56);
        mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[25.4, 4], [25.2, 6.6], [23, 7.6], [0, 8.2]], [0, 1, 2, 0]), 56);
    });
const hole = (): Mould =>
    model("trail lair", (mould) => {
        mould.lathe({ kind: "stone", colour: "#6d6877" }, 0, 0, 0, eased([[30.4, -4], [30, 5], [25, 7.6], [20.4, 5], [19.6, 0]], [0, 3, 2.6, 2, 0]), 48);
        mould.lathe({ kind: "clay", colour: "#1c1826" }, 0, 0, 0, eased([[20.6, 2], [12, 0.6], [0, 0.2]], 1), 36);
        for (let bone = 0; bone < 9; bone++) {
            const turn = (bone / 9) * Math.PI * 2 + 0.2;
            mould.blob({ kind: "stone", colour: "#8a8595" }, Math.cos(turn) * 25.4, Math.sin(turn) * 25.4, 6, 6.4, 5, 3.2, 0.3, bone * 3.3);
        }
    });

const stones = ["#f1e8d6", "#dcd6ca", "#eee0c2", "#e2ddd6", "#f4e6cc", "#e9dfcf", "#e4dcc6"];
const timbers = ["#e3b271", "#d79f5d", "#eabf83", "#cf9a5e"];
const kindColours: Record<SpaceKind, string> = { lucky: "#0c9a52", again: "#e8348c", gift: "#2a62ea", heal: "#d8283b", shop: "#ec7414" };

export const laySpaces = (toys: Diorama, board: Board, kinds: Kinds, isIn: (space: number) => boolean): void => {
    const onBridge = new Set(board.trails.filter(({ bridge }) => bridge).flatMap(({ spaces }) => spaces.slice(1, -1)));
    toys.pieces.push({ mark: "ground", spot: [0, 0, 1920, 1080], high: 0, build: ({ loose }) => loose.box({ kind: "shadow", colour: "#ffffff" }, 960, 540, -34, 2080, 1240, 31, 0) });
    toys.top = 24;
    board.spaces.forEach(({ x, y }, space) => {
        if (!isIn(space)) return;
        const kind = kinds[space] ?? (board.portals.flat().includes(space) ? "portal" : space === board.start ? "start" : null);
        const isLair = space === board.lair;
        toys.pieces.push({
            mark: `${space} ${kind}`,
            spot: [x - 32, y - 38, x + 32, y + 32],
            high: 10,
            build: (into) => {
                const turn = lumps(x * 0.13, y * 0.13, 4.5) * 0.7;
                if (isLair) into.put(hole(), x, y, { z: 0 });
                else if (kind) {
                    into.put(pad(), x, y, { z: 0, tint: kind === "portal" ? "#7c5cf0" : kind === "start" ? "#17a58c" : kindColours[kind] });
                    into.copy(model(`trail ${kind}`, pictures[kind]), placed(moved(x, y - 0.5, 7), spun(turn * 0.12)));
                } else if (onBridge.has(space) && !board.spec.toy?.step) into.put(lid(space % 4), x, y, { z: 0, turn, tint: timbers[(space * 7) % timbers.length], other: "#8a5a33" });
                else into.put(((onBridge.has(space) ? board.spec.toy?.step : board.spec.toy?.space) ?? stone)(space % 5, x, y), x, y, { z: 0, turn: turn * 9, tint: stones[(space * 3) % stones.length], other: "#9a8d7c" });
            },
        });
    });
    board.lane.forEach((space, index) => {
        if (!isIn(space)) return;
        const [from, to] = [board.spaces[space], board.spaces[board.lane[index + 1] ?? board.ways[space].find((next) => !board.lane.includes(next))!]];
        const [x, y, turn] = [(from.x + to.x) / 2, (from.y + to.y) / 2, Math.atan2(to.y - from.y, to.x - from.x)];
        toys.pieces.push({
            mark: `lane ${space}`,
            spot: [x - 14, y - 14, x + 14, y + 14],
            high: 4,
            build: ({ loose }) =>
                loose.within(placed(moved(x, y, -0.6), spun(turn)), () => {
                    for (const along of [-7, 5]) loose.slab(cream, [[[along - 6.6, -10], [along - 1.6, -10], [along + 6, 0], [along - 1.6, 10], [along - 6.6, 10], [along + 0.8, 0]]], 0, 4, 1.4);
                }),
        });
    });
};

export const layBridge = (toys: Diorama, points: readonly Point[], from: number, to: number, planks: readonly string[], wide = 1): void => {
    const { loose } = toys;
    const spots: { x: number; y: number; turn: number }[] = [];
    walk(points, 2, (x, y, turn) => spots.push({ x, y, turn }));
    const used = spots.slice(Math.round(from / 2), spots.length - Math.round(to / 2));
    if (used.length < 8) return;
    const plank = (variant: number) => model(`trail plank ${variant}`, (mould) => mould.within(moved(0, variant * 31), () => mould.box({ kind: "wood", colour: "#ffffff", tint: 1, along: 1 }, 0, -variant * 31, 0, 8.6, 48, 3.6, 1.3)));
    const aside = ({ x, y, turn }: (typeof spots)[number], out: number, z: number): Vec => [x - Math.sin(turn) * out, y + Math.cos(turn) * out, z];
    for (const out of [-17 * wide, 17 * wide]) loose.tube({ kind: "wood", colour: "#7a4f2c", along: 0 }, used.filter((_, place) => place % 8 === 0 || place === used.length - 1).map((spot) => aside(spot, out, -6)), 2.8, 7);
    for (let place = 0; place < used.length; place += 5) {
        const { x, y, turn } = used[place];
        const [skew, long] = [lumps(x * 0.21, y * 0.21, 1.5) * 0.14, 1 + lumps(x * 0.17, y * 0.17, 7.5) * 0.16];
        toys.copy(plank(place % 3), placed(moved(x, y, -4.2 + lumps(x * 0.3, y * 0.3, 5.5) * 0.8), sized(1, 1, 0.8), spun(turn + skew), sized(1, long * wide, 1)), planks[Math.floor((lumps(x * 0.41, y * 0.41, 3.5) + 0.5) * planks.length * 0.999)]);
    }
    const gap = (used.length - 7) / Math.max(1, Math.round((used.length - 7) / 25));
    const posts = Array.from({ length: Math.round((used.length - 7) / gap) + 1 }, (_, place) => used[Math.round(3 + place * gap)]);
    for (const out of [-25 * wide, 25 * wide]) {
        for (const spot of posts) {
            const [x, y] = aside(spot, out, 0);
            loose.post({ kind: "wood", colour: "#8a5a33" }, x, y, -22, 3.3, 34, 1.4, 2.9);
            loose.lathe({ kind: "cloth", colour: "#efdcb0" }, x, y, 8, eased([[3.4, -1.6], [4.5, 0], [3.4, 1.6]], 1), 10);
        }
        posts.slice(1).forEach((spot, index) => {
            const [one, other] = [aside(posts[index], out, 8.6), aside(spot, out, 8.6)];
            loose.tube({ kind: "cloth", colour: "#e6cf9c" }, Array.from({ length: 7 }, (_, step): Vec => {
                const share = step / 6;
                return [one[0] + (other[0] - one[0]) * share, one[1] + (other[1] - one[1]) * share, 8.6 - 5 * 4 * share * (1 - share)];
            }), 1.25, 6);
        });
    }
};
