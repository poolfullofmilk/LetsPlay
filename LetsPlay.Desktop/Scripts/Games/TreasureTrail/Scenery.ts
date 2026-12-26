import type { Point } from "../Contract.ts";
import { apart, clamp, mix } from "../Geometry.ts";
import { disc, vignette, flood, glint } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, castShadows, colours, drawGlow, drawLayer, ease, gradedBy, softLines, strokes } from "../Theme.ts";
import { focusOn, isNight } from "../Toy/Focus.ts";
import { noteDark, noteThing } from "../Toy/Light.ts";
import { isRecording, layLand } from "../Toy/Record.ts";
import { gull } from "../Toy/IsleModels.ts";
import { sized } from "../Toy/Mould.ts";
import type { Wanted } from "../Toy/Toys.ts";
import { drawGrove, drawToy, drawToyLayer, groveOf, hasToys, inWeather, keepToys } from "../Toy/Toys.ts";
import { drawStill } from "../Toy/TrailProps.ts";
import { steady } from "../Toon.ts";
import type { Stir } from "./Boards/Board.ts";
import { bird, gustAt, woodenBridge } from "./Boards/Pieces.ts";
import { boards, offLine, within } from "./Map.ts";
import type { Board } from "./Map.ts";
import { tokenFor } from "./Motions.ts";
import { landingOf, stepFor } from "./Turn.ts";
import type { Treasure, Turn } from "./Turn.ts";

const cornerBlur = 24;
const softener = (context: Paint) => {
    const canvas = document.createElement("canvas");
    const still = context.getTransform();
    const blur = cornerBlur * still.a;
    const rim = Math.ceil(blur * 3);
    Object.assign(canvas, { width: context.canvas.width + rim * 2, height: context.canvas.height + rim * 2 });
    const mask = canvas.getContext("2d")!;
    return (colour: string, draw: (mask: Paint) => void) => {
        const cover = (tone: string, how: GlobalCompositeOperation) => {
            mask.globalCompositeOperation = how;
            mask.fillStyle = tone;
            mask.fillRect(0, 0, canvas.width, canvas.height);
        };
        mask.resetTransform();
        cover("#000000", "source-over");
        mask.save();
        mask.setTransform(still.a, still.b, still.c, still.d, rim, rim);
        softLines(mask);
        mask.fillStyle = mask.strokeStyle = "#ffffff";
        draw(mask);
        mask.restore();
        mask.save();
        mask.globalCompositeOperation = "copy";
        mask.filter = `blur(${blur}px) contrast(${blur * 2.5})`;
        mask.drawImage(canvas, 0, 0);
        mask.restore();
        context.save();
        context.resetTransform();
        context.globalCompositeOperation = "multiply";
        context.filter = "invert(1)";
        context.drawImage(canvas, -rim, -rim);
        context.filter = "none";
        cover(colour, "multiply");
        context.globalCompositeOperation = "lighter";
        context.drawImage(canvas, -rim, -rim);
        context.restore();
    };
};

const paintStill = (context: Paint, board: Board) => {
    const { spec } = board;
    const { ground } = spec;
    const land = board.trails.filter((trail) => !trail.bridge);
    castShadows(context, 0);
    flood(context, ground.open);
    if (!spec.sea) drawSpecks(context, board.specks, ground.speck);
    spec.under(context);
    const trace = (onto: Paint, corners: readonly Point[]) => corners.forEach((point, index) => (index ? onto.lineTo(point.x, point.y) : onto.moveTo(point.x, point.y)));
    const flat = (corners: readonly Point[]) => corners.map(({ x, y }) => [x, y] as const);
    const isLaid = layLand(context, ground.bands, [...land.map((trail) => flat(trail.points)), ...board.islets.map((islet) => flat([board.spaces[islet], board.spaces[islet]]))], board.scraps.map(flat), board.fills.map(flat));
    const soft = isLaid ? null : softener(context);
    for (const { colour, width, drop = 0 } of ground.bands) {
        soft?.(colour, (mask) => {
            mask.translate(0, drop);
            mask.lineWidth = width;
            mask.beginPath();
            for (const trail of land) trace(mask, trail.points);
            for (const scrap of board.scraps) {
                trace(mask, scrap);
                mask.closePath();
            }
            for (const islet of board.islets) trace(mask, [board.spaces[islet], { x: board.spaces[islet].x + 0.1, y: board.spaces[islet].y }]);
            mask.stroke();
            for (const filled of [...board.scraps, ...board.fills]) {
                mask.beginPath();
                trace(mask, filled);
                mask.fill();
            }
        });
    }
    board.patches.forEach((patch, index) => disc(context, ground.patch, patch.x, patch.y, 20 + (index % 7) * 3, 11 + (index % 5) * 2));
    context.strokeStyle = ground.tuft;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const tuft of board.tufts) {
        context.moveTo(tuft.x - 5, tuft.y);
        context.lineTo(tuft.x - 2, tuft.y - 7);
        context.moveTo(tuft.x + 1, tuft.y);
        context.lineTo(tuft.x + 4, tuft.y - 6);
    }
    context.stroke();
    castShadows(context);
    spec.detail(context);
    for (const trail of board.trails) if (trail.bridge) (spec.bridge ?? woodenBridge)(context, trail.points[0], trail.points.at(-1)!);
    const spots = land.map((trail) => trail.spaces.map((space) => board.spaces[space]));
    for (const [colour, width, dash] of [
        [alpha(ground.trail, 0.55), 26, []],
        [colours.textSoft, strokes.bold, [1, 15]],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.lineCap = "round";
        context.setLineDash([...dash]);
        context.beginPath();
        for (const trail of spots) trace(context, trail);
        context.stroke();
    }
    context.setLineDash([]);
    const standing = [...board.props.filter((prop) => isRecording(context) || !loose.get(board.id)!.includes(prop)).map((prop) => ({ y: prop.y, paint: () => (prop.kind === 0 ? spec.grow.tree : spec.grow.stone)(context, prop.x, prop.y, prop.size) })), ...spec.landmarks.map((landmark) => ({ y: landmark.y, paint: () => landmark.paint(context, landmark.x, landmark.y) }))];
    for (const thing of standing.sort((first, second) => first.y - second.y)) thing.paint();
    castShadows(context, 0);
    paintLight(context);
};

const paintLight = (context: Paint) => {
    const light = context.createRadialGradient(boardWidth * 0.2, boardHeight * 0.1, 0, boardWidth * 0.2, boardHeight * 0.1, boardWidth);
    light.addColorStop(0, "rgba(255, 226, 170, 0.20)");
    light.addColorStop(0.45, "rgba(255, 226, 170, 0.04)");
    light.addColorStop(1, "rgba(4, 10, 30, 0.30)");
    flood(context, light);
    vignette(context, 0.3);
};

const drawSpecks = (context: Paint, specks: readonly Point[], colour: string, now = 0) => {
    context.strokeStyle = colour;
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    specks.forEach(({ x, y }, index) => {
        const [across, high] = [now && Math.sin(now / 2300 + index) * 7, now ? 5 + 5 * Math.sin(now / 1300 + index * 2) : 8];
        context.moveTo(x + across - 14, y);
        context.quadraticCurveTo(x + across, y - high, x + across + 14, y);
    });
    context.stroke();
};

const loose = new Map(boards.map(({ id, props, spec }) => [id, props.filter(({ kind, x, y }) => kind === 0 && spec.landmarks.every((each) => each.y < y || each.y - y > 120 || Math.abs(each.x - x) > each.room + 30))]));

const tree = { wide: 116, tall: 132, foot: 114, row: 16 };
const woods: { key: string; canvas: HTMLCanvasElement } = { key: "", canvas: null! };

const paintWoods = (board: Board, scale: number) => {
    const canvas = document.createElement("canvas");
    canvas.addEventListener?.("contextlost", () => (woods.key = ""));
    const trees = loose.get(board.id)!;
    const [wide, tall] = [Math.ceil(tree.wide * scale), Math.ceil(tree.tall * scale)];
    Object.assign(canvas, { width: wide * tree.row, height: tall * Math.ceil(trees.length / tree.row) });
    const own = canvas.getContext("2d")!;
    softLines(own);
    trees.forEach(({ x, y, size }, index) => {
        own.save();
        own.setTransform(scale, 0, 0, scale, wide * (index % tree.row), tall * Math.floor(index / tree.row));
        own.beginPath();
        own.rect(0, 0, tree.wide, tree.tall);
        own.clip();
        own.translate(tree.wide / 2 - x, tree.foot - y);
        castShadows(own);
        board.spec.grow.tree(own, x, y, size);
        castShadows(own, 0);
        own.globalCompositeOperation = "source-atop";
        paintLight(own);
        own.restore();
    });
    own.globalCompositeOperation = "copy";
    own.filter = gradedBy();
    own.drawImage(canvas, 0, 0);
    return canvas;
};

const leanOf = (now: number, stir: Stir) => (x: number, y: number) => Math.sin(now / 900 + x / 60 + y) * 0.02 + gustAt(now, x) * (0.15 + Math.sin(now / 170 + x) * 0.05) + stir.lean(x, y);

const drawWoods = (context: Paint, board: Board, now: number, stir: Stir) => {
    const { a, e, f } = context.getTransform();
    const key = `${board.id} ${a}`;
    if (woods.key !== key) Object.assign(woods, { key, canvas: paintWoods(board, a) });
    const [wide, tall] = [Math.ceil(tree.wide * a), Math.ceil(tree.tall * a)];
    const [middle, foot] = [Math.round((tree.wide / 2) * a), Math.round(tree.foot * a)];
    const lean = leanOf(now, stir);
    context.save();
    loose.get(board.id)!.forEach(({ x, y }, index) => {
        context.setTransform(1, 0, -lean(x, y), 1, Math.round(a * x + e), Math.round(a * y + f));
        context.drawImage(woods.canvas, wide * (index % tree.row), tall * Math.floor(index / tree.row), wide, tall, -middle, -foot, wide, tall);
    });
    context.restore();
};

interface Shore extends Point {
    outX: number;
    outY: number;
    beat: number;
    crests: [number, number];
}

const shoreAt = 80;
const mesh = 20;
const rollsFrom = 28;
const smallHole = 40000;

const traceShore = (board: Board): { marks: Point[]; lines: Shore[][] } => {
    const land = [...board.trails.filter((trail) => !trail.bridge).map((trail) => trail.points), ...board.scraps.map((ring) => [...ring, ring[0]]), ...board.islets.map((space) => [board.spaces[space], board.spaces[space]])];
    const filled = [...board.fills, ...board.scraps];
    const bridges = board.trails.filter((trail) => trail.bridge);
    const offShore = (spot: Point) => (filled.some((ring) => within(spot, ring)) ? 0 : Math.min(...land.map((edge) => offLine(spot, edge)))) - shoreAt;
    const out = Array.from({ length: Math.ceil(boardHeight / mesh) + 5 }, (_, row) => {
        let off = 0;
        return Array.from({ length: Math.ceil(boardWidth / mesh) + 5 }, (_, column) => (off = Math.abs(off) > mesh * 2 ? off - Math.sign(off) * mesh : offShore({ x: (column - 2) * mesh, y: (row - 2) * mesh })));
    });
    const [next, spots] = [new Map<string, string>(), new Map<string, Point>()];
    for (let row = 1; row < out.length; row++) for (let column = 1; column < out[0].length; column++) {
        const corners = [[column - 1, row - 1], [column, row - 1], [column, row], [column - 1, row]];
        const crossings = corners.flatMap(([x, y], corner) => {
            const [toX, toY] = corners[(corner + 1) % 4];
            const [one, other] = [out[y][x], out[toY][toX]];
            if (one > 0 === other > 0) return [];
            const [name, share] = [`${Math.min(x, toX)} ${Math.min(y, toY)} ${x === toX}`, one / (one - other)];
            spots.set(name, { x: (x + (toX - x) * share - 2) * mesh, y: (y + (toY - y) * share - 2) * mesh });
            return [{ name, leaves: one <= 0 }];
        });
        crossings.forEach(({ name, leaves }, index) => leaves && next.set(name, crossings[(index + 1) % crossings.length].name));
    }
    const follow = (from: string) => {
        const line: Point[] = [];
        for (let at: string | undefined = from; at !== undefined; ) {
            line.push(spots.get(at)!);
            const on = next.get(at);
            next.delete(at);
            at = on;
        }
        return line;
    };
    const entered = new Set(next.values());
    const lines = [...next.keys()].filter((name) => !entered.has(name)).map(follow);
    while (next.size) lines.push(follow(next.keys().next().value!));
    const drop = Math.max(...board.spec.ground.bands.map((band) => band.drop ?? 0));
    const clear = [...board.spec.bare, ...board.spec.landmarks.map(({ x, y, room }) => [x, y, room] as const)];
    const marks = board.specks.filter((speck) => offShore({ x: speck.x, y: speck.y - drop }) > 20 && clear.every(([x, y, reach]) => apart({ x, y }, speck) > reach + 14));
    const holeOf = (line: Point[]) => line.reduce((sum, { x, y }, index) => sum + (line[(index + 1) % line.length].x * y - x * line[(index + 1) % line.length].y) / 2, 0);
    const shore: Shore[][] = lines.filter((line) => holeOf(line) < 0 || holeOf(line) > smallHole).map((line) => {
        const near = (index: number) => [line[Math.max(0, index - 1)], line[index], line[Math.min(line.length - 1, index + 1)]];
        for (let pass = 0; pass < 4; pass++) line = line.map((_, index) => ({ x: near(index).reduce((sum, { x }) => sum + x / 3, 0), y: near(index).reduce((sum, { y }) => sum + y / 3, 0) }));
        let along = 0;
        return line.map(({ x, y }, index) => {
            const [before, , after] = near(index);
            const length = apart(after, before) || 1;
            const [outX, outY] = [(after.y - before.y) / length, (before.x - after.x) / length];
            const foot = y + drop * clamp(outY * 3, 0, 1);
            const wet = (off: number) => [0, drop].every((up) => offShore({ x: x + outX * off, y: foot + outY * off - up }) > off - 8);
            const free = wet(0) && wet(rollsFrom * 2) && bridges.every((bridge) => offLine({ x, y }, bridge.points) > 52) && board.spec.landmarks.every((each) => apart(each, { x, y }) > each.room + rollsFrom + 14);
            along += apart({ x, y }, before);
            const crest = (turn: number) => (free ? clamp(Math.sin(along / 48 + turn) * 1.4, 0, 1) : 0);
            return { x, y: foot, outX, outY, beat: (x + y * 1.7) / 1500 + 0.3 * Math.sin(x / 130) * Math.cos(y / 110), crests: [crest(0), crest(Math.PI)] };
        });
    });
    return { marks, lines: shore };
};

const shores = new Map(boards.filter(({ spec }) => spec.sea).map((board) => [board.id, traceShore(board)]));

type Crest = [x: number, y: number, wideX: number, wideY: number][];

const drawCrest = (context: Paint, crest: Crest) => {
    if (crest.length < 3) return;
    crest.forEach(([x, y, wideX, wideY], index) => (index ? context.lineTo(x + wideX, y + wideY) : context.moveTo(x + wideX, y + wideY)));
    for (const [x, y, wideX, wideY] of crest.toReversed()) context.lineTo(x - wideX, y - wideY);
};

const drawSurf = (context: Paint, lines: readonly Shore[][], colour: string, now: number) => {
    context.fillStyle = colour;
    context.beginPath();
    for (const wave of [0, 1]) for (const line of lines) {
        let crest: Crest = [];
        let before = 0;
        for (const { x, y, outX, outY, beat, crests } of line) {
            const share = (now / 6200 + beat + wave / 2) % 1;
            const [off, wide] = [rollsFrom * (1 - share) ** 1.6, 3.6 * Math.sin(share * Math.PI) * crests[wave]];
            if (Math.abs(share - before) > 0.5) crest = [];
            before = share;
            crest.push([x + outX * off, y + outY * off, outX * wide, outY * wide]);
            if (crests[wave]) continue;
            drawCrest(context, crest);
            crest = crest.slice(-1);
        }
    }
    context.fill();
};

const drawSea = (context: Paint, board: Board, now: number) => {
    const { marks, lines } = shores.get(board.id)!;
    drawSpecks(context, marks, board.spec.ground.speck, now);
    drawSurf(context, lines, board.spec.sea!, now);
    marks.forEach(({ x, y }, index) => {
        const lit = Math.sin(Math.PI * Math.min(1, ((now / 7000 + steady(index)) % 1) * 9));
        if (lit > 0.02) glint(context, alpha("#ffffff", 0.9 * lit), x + 4, y - 9, 8 * lit);
    });
};

const evening = [130, 137, 215];
const sunset = [255, 192, 200];
const lightOf = (dark: number, red: number) => evening.map((each, channel) => Math.round((mix(255, each, dark) * mix(255, sunset[channel], red)) / 255));

export const drawEvening = (context: Paint, { spec }: Board, now: number, round: number): void => {
    const isDark = spec.night || isNight();
    const dusk = isDark ? round * 0.3 : round;
    const [dark, red] = isDark ? [dusk, 0] : [dusk ** 2, Math.sin(Math.PI * dusk)];
    noteDark(context, lightOf(dark, red * 0.7).map((part) => part / 255));
    if (dusk <= 0) return;
    const light = context.createLinearGradient(0, boardHeight, boardWidth, 0);
    light.addColorStop(0, `rgb(${lightOf(dark, red * 0.4)})`);
    light.addColorStop(1, `rgb(${lightOf(dark, red)})`);
    context.save();
    context.globalCompositeOperation = "multiply";
    flood(context, light);
    context.globalCompositeOperation = "lighter";
    const toy = hasToys() ? spec.toy : undefined;
    context.globalAlpha *= clamp((toy ? round : dusk) * 2 - 0.6, 0, 1);
    for (const [x, y, radius, colour = colours.warning] of (toy ?? spec).lamps) {
        for (const share of toy ? [1, 0.5] : [1]) drawGlow(context, x, y, radius * share * (0.95 + 0.05 * Math.sin(now / 170 + x) * Math.sin(now / 610 + y)), colour);
        noteThing(context, x, y, radius * 0.6, radius * 0.6);
    }
    context.restore();
};

export const stepsOf = ({ moves, jumps }: Turn): { space: number; at: number }[] => [...moves.flatMap((move) => move.path.map((space, step) => ({ space, at: move.at + move.ride + (step + 1) * stepFor }))), ...jumps.map((jump) => ({ space: jump.to, at: jump.at + jump.takes }))];

interface Knock extends Point {
    at: number;
    reach: number;
    force: number;
}

const calm: Stir & { knocks: Knock[] } = { lean: () => 0, joy: () => 0, since: () => Infinity, look: null, knocks: [] };
const swingFor = 1200;
const joyFor = 2600;
const partyFor = 5200;
const waveOver = 1.2;

const stirOf = ({ spaces }: Board, { turn, pawns, event, round }: Treasure, now: number): Stir & { knocks: Knock[] } => {
    const near = (space: number, at: number, reach: number, force: number): Knock => ({ ...spaces[space], at, reach, force });
    const steps = turn ? stepsOf(turn).sort((one, other) => one.at - other.at) : [];
    const knocks = turn ? [...steps.map(({ space, at }) => near(space, at, 130, 0.8)), ...turn.uses.flatMap((use) => [...(use.item === "quake" ? [near(use.from, use.at + tokenFor, 700, 1)] : []), ...use.struck.filter(({ guard, hurt }) => guard || (hurt?.hearts ?? 0) > 0).map(({ space, at }) => near(space, at, 300, 1))])].filter(({ at }) => now > at && now < at + swingFor) : [];
    const cheers = turn ? [...turn.moves.flatMap((move) => move.took.map(({ gem, at }) => near(gem, at, 380, joyFor))), ...(event?.round === round ? [near(0, turn.openedAt, Infinity, partyFor)] : [])].filter(({ at, force }) => now > at && now < at + force) : [];
    const looked = turn?.go ? pawns[turn.go.slot] : undefined;
    return {
        knocks,
        lean: (x, y) =>
            knocks.reduce((sum, knock) => {
                const off = apart(knock, { x, y });
                const since = now - knock.at - off / waveOver;
                return off < knock.reach && since > 0 ? sum + (x < knock.x ? -1 : 1) * knock.force * (1 - off / knock.reach) * Math.exp(-since / 280) * Math.sin(since / 62) : sum;
            }, 0),
        joy: (x, y) => cheers.reduce((most, cheer) => (apart(cheer, { x, y }) < cheer.reach ? Math.max(most, 1 - (now - cheer.at) / cheer.force) : most), 0),
        since: (x, y) => now - (steps.find(({ space, at }) => at <= now && apart(spaces[space], { x, y }) < 140)?.at ?? -Infinity),
        look: looked === undefined ? null : spaces[looked],
    };
};

const drawShed = (context: Paint, board: Board, trees: readonly Point[], knocks: readonly Knock[], now: number) => {
    for (const knock of knocks) for (const [index, spot] of trees.entries()) {
        const off = apart(knock, spot);
        const share = (now - knock.at - off / waveOver) / 900;
        if (off > knock.reach * 0.7 || share <= 0 || share >= 1) continue;
        for (let flake = 0; flake < 3; flake++) {
            context.save();
            context.globalAlpha *= Math.min(1, share * 8, (1 - share) * 3);
            context.translate(spot.x + (steady(index + flake * 7) - 0.5) * 44 + Math.sin(share * 7 + flake) * 6, spot.y - 34 * (1 - share) - flake * 7);
            context.rotate(share * 5 + flake);
            context.scale(0.32, 0.18);
            drawStill(context, `prop drop ${board.spec.sheds}`, [0, 0, 32, 32], (still) => disc(still, board.spec.sheds, 0, 0, 12));
            context.restore();
        }
    }
};

const flightFor = 1500;
const wings = [-0.5, 0.3, 1];
const flights = new Map<string, Wanted[]>();
const flightOf = (colour: string): Wanted[] => {
    const kept = flights.get(colour) ?? wings.map((lift, wing): Wanted => ({ key: `trail bird ${colour} ${wing}`, box: [44, 40], floats: true, build: (toys) => toys.loose.within(sized(1.05), () => gull(toys.loose, lift, colour)) }));
    flights.set(colour, kept);
    return kept;
};

const drawBirds = (context: Paint, board: Board, trees: readonly Point[], { turn }: Treasure, now: number) => {
    keepToys(context, [...new Set(board.spec.birds)].flatMap(flightOf), 1, true);
    for (const move of turn?.moves ?? []) {
        const share = (now - landingOf(move)) / flightFor;
        if (share < 0 || share > 1) continue;
        const spot = board.spaces[move.path.at(-1) ?? move.from];
        const perch = trees.filter((each) => apart(each, spot) < 130).sort((one, other) => apart(one, spot) - apart(other, spot))[0];
        if (!perch) continue;
        for (let each = 0; each < 5; each++) {
            const flown = clamp(share * 1.3 - each * 0.07, 0, 1);
            const at = (flown: number): [x: number, y: number] => [perch.x + (each - 2) * 11 + (perch.x < spot.x ? -1 : 1) * (10 + each * 26) * ease(flown), perch.y - 34 - (each % 2) * 9 - (90 + steady(each + perch.x) * 90) * flown ** 0.8];
            const [[x, y], [toX, toY]] = [at(flown), at(flown + 0.02)];
            const seen = Math.min(1, (1 - flown) * 3, flown * 12, ...board.spaces.map((space) => (apart(space, { x, y }) - 36) / 16));
            if (seen <= 0) continue;
            context.save();
            context.globalAlpha *= seen;
            context.translate(x, y);
            const [colour, beat] = [board.spec.birds[each % board.spec.birds.length], Math.sin(now / 42 + each * 2)];
            const { key, box, build } = flightOf(colour)[Math.round(beat + 1)];
            context.save();
            context.rotate(Math.atan2(toY - y, toX - x));
            const isDrawn = drawToy(context, key, 0, 0, box, build, { floats: true, steady: true, size: 0.8 });
            context.restore();
            if (!isDrawn) bird(context, colour, 0, 0, beat * 8);
            context.restore();
        }
    }
};

export const drawScenery = (context: Paint, board: Board, now: number, treasure?: Treasure): void => {
    const { toy } = board.spec;
    focusOn(board.id, treasure?.weather);
    const stir = treasure ? stirOf(board, treasure, now) : calm;
    const isToy = toy !== undefined && drawToyLayer(context, "scenery", board.id, (toys) => toy.land(toys, board), toy.mood);
    if (isToy) drawGrove(context, "scenery", leanOf(now, stir));
    else {
        drawLayer(context, "scenery", board.id, (still) => paintStill(still, board));
        if (board.spec.sea) drawSea(context, board, now);
        if (!hasToys()) drawWoods(context, board, now, stir);
    }
    const trees = isToy ? groveOf("scenery") : loose.get(board.id)!;
    inWeather(toy?.mood ?? {}, () => {
        (isToy ? toy.life : board.spec.moving)(context, now, stir);
        drawShed(context, board, trees, stir.knocks, now);
        if (treasure) drawBirds(context, board, trees, treasure, now);
    }, true);
    board.spec.weather?.(context, now);
};
