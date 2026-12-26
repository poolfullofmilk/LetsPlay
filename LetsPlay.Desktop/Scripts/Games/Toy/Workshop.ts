import cursorParty from "../CursorParty/CursorParty.ts";
import type { DrawPage } from "../Contract.ts";
import type { Look } from "../Players.ts";
import { claimed, drawLook, looks } from "../Players.ts";
import treasureTrail from "../TreasureTrail/TreasureTrail.ts";
import { Diorama } from "./Diorama.ts";
import type { MoverRecipe } from "./Movers.ts";
import { moverOf } from "./Movers.ts";
import { flat, noteStops } from "./Record.ts";
import { stage, unfit } from "./Stage.ts";
import type { Ask, Grove, Hello, LaidLayer, Made, Patch, Recipes, Wanted } from "./Toys.ts";
import { layLayer, laySheet, markOf, sizeOf, startFinding } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
type Job = () => Promise<void>;

const restAfter = 3000;
const lossesMost = 3;

const later: Job[] = [];
const urgent: Job[] = [];
const laid = new Map<string, LaidLayer>();
const sentAt = new Map<string, number>();
const toldFlat = new Set<string>();
let sent = 0;
let losses = 0;
let slowTries = 0;
let isBusy = true;
let resting: ReturnType<typeof setTimeout> | undefined;

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const tell = (made: Made, transfer: Transferable[] = []) => {
    sent++;
    postMessage(made, { transfer });
};

const slowly = async <Result>(work: Generator<Parameters<NonNullable<ReturnType<typeof stage>>["slowly"]>[0], Result, ImageBitmap>, draft?: (picture: ImageBitmap) => void): Promise<Result> => {
    let step = work.next();
    while (!step.done) step = work.next(await stage()!.slowly(step.value, draft));
    return step.value;
};

const work = async () => {
    if (isBusy) return;
    isBusy = true;
    clearTimeout(resting);
    for (let job = urgent.shift() ?? later.shift(); job; job = urgent.shift() ?? later.shift()) {
        const own = stage();
        if (!own) return tell({ off: "" });
        while (!own.isLinked()) await pause(15);
        try {
            await job();
            slowTries = 0;
        } catch (error) {
            const isLost = own.gl.isContextLost() || own !== stage();
            const isSlow = String(error).endsWith(unfit);
            if (String(error).includes(`${unfit}:`) || (isSlow && ++slowTries >= lossesMost) || (isLost && ++losses >= lossesMost)) return tell({ off: own.card });
            console.warn(error);
            if (!isLost && !isSlow) continue;
            urgent.unshift(job);
            await pause(1000);
        }
    }
    isBusy = false;
    resting = setTimeout(() => stage()?.rest(), restAfter);
};

const sheetJob = (wanted: readonly Wanted[], scale: number, isNeeded: (want: Wanted) => boolean, queue: Job[]): Job => async () => {
    const missing = wanted.filter(isNeeded);
    if (!missing.length) return;
    const { cells, rest } = await slowly(laySheet(missing, scale));
    for (const { sized } of cells) sentAt.set(sized, sent + 1);
    const news = [...flat].filter((key) => !toldFlat.has(key));
    for (const key of news) toldFlat.add(key);
    tell({ sheet: { cells, flat: news, isAhead: queue === later } }, cells.map(({ sheet }) => sheet));
    if (rest.length) queue.unshift(sheetJob(rest, scale, isNeeded, queue));
};

const draws: { [what: string]: (context: Paint, args: never) => void } = {
    look: (context, { look, x, y, size }: { look: Look; x: number; y: number; size: number }) => drawLook(context, look, x, y, size),
};
for (const module of [cursorParty, treasureTrail])
    draws[module.id] = (context, { view, secret, page, worn }: { view: Parameters<typeof module.draw>[1]; secret: never; page: DrawPage; worn: Map<number, Look> }) => {
        claimed.clear();
        for (const [slot, look] of worn) claimed.set(slot, look);
        module.draw(context, view, secret, page);
        drawLook(context, looks[0], 0, 0, 20);
        module.drawOver?.(context, view, page);
    };

const plan = ({ id, what, args, quality, size: [width, height], turned, isAhead, kept, heard }: Ask) => {
    globalThis.letsPlayQuality = { name: quality };
    const context = new OffscreenCanvas(1, 1).getContext("2d")! as unknown as Paint;
    Object.defineProperty(context, "canvas", { value: { width, height } });
    const { createLinearGradient, createRadialGradient } = context;
    context.createLinearGradient = (...rest) => noteStops(createLinearGradient.apply(context, rest), false);
    context.createRadialGradient = (...rest) => noteStops(createRadialGradient.apply(context, rest), true);
    context.setTransform(...turned);
    const found = startFinding();
    try {
        draws[what]?.(context, args as never);
    } catch (error) {
        console.warn(what, error);
    }
    const known = new Set(kept);
    const isHere = (mark: string) => known.has(mark) || (sentAt.get(mark) ?? 0) > heard;
    const queue = isAhead ? later : urgent;
    for (const isLaid of [false, true]) {
        for (const [role, want] of found.layers) {
            if (want.isLaid !== isLaid) continue;
            const size = sizeOf(context, want.camera.dense);
            const mark = markOf(role, want.key, size);
            if (!isHere(mark))
                queue.push(async () => {
                    if (isHere(mark)) return;
                    globalThis.letsPlayQuality = { name: quality };
                    const before = laid.get(role);
                    let grove: Grove | null | undefined = null;
                    const send = (whole?: Patch, patches?: Patch[]) => {
                        sentAt.set(mark, sent + 1);
                        tell({ layer: { role, key: want.key, size, whole, patches, grove: grove ?? undefined } }, [...new Set([...(whole ? [whole] : patches!).flatMap(({ picture, relief, wet }) => [picture, relief, wet?.picture].filter((part) => part !== undefined)), ...(grove?.stills.map(({ sheet }) => sheet) ?? [])])]);
                        grove = undefined;
                    };
                    const { laid: now, whole, patches } = await slowly(layLayer(want, size, before && isHere(markOf(role, before.key, before.size)) ? before : undefined, (made) => (grove = made)), (draft) => (grove === null ? draft.close() : send({ picture: draft, left: 0, top: 0 })));
                    laid.set(role, now);
                    send(whole, patches);
                });
        }
        const scales = new Map<number, Wanted[]>();
        for (const [sized, { wanted, scale, ...want }] of found.stills) if (want.isLaid === isLaid && !isHere(sized)) scales.set(scale, [...(scales.get(scale) ?? []), wanted]);
        for (const [scale, wanted] of scales) queue.push(sheetJob(wanted, scale, ({ key }) => !isHere(`${key} ${scale.toFixed(2)}`), queue));
    }
    queue.push(async () => tell({ done: id }));
};

const open = async ({ slow, faces }: Hello) => {
    const own = stage();
    if (!own || own.card === slow) return tell({ off: own?.card ?? "" });
    for (const { family, source, weight, range } of faces) {
        const face = new FontFace(family, source, { weight, unicodeRange: range });
        (globalThis as unknown as FontFaceSource).fonts.add(face);
        void face.load();
    }
    const first = new Diorama();
    Object.assign(first, { blades: 9, extent: [8, 8] });
    first.print();
    first.loose.box({ kind: "clay", colour: "#ffffff" }, 900, 500, 0, 400, 300, 40, 6);
    first.copy(first.loose, first.loose.frame);
    urgent.unshift(async () => {
        stage()!.check();
        (await stage()!.slowly(first.shot(64, 36, 1))).close();
    });
    isBusy = false;
    void work();
};

onmessage = ({ data }: MessageEvent<Ask | Recipes | Hello>) => {
    if ("faces" in data) return void open(data);
    if ("recipes" in data) {
        const scales = Map.groupBy(data.recipes, ({ scale }) => scale);
        for (const [scale, recipes] of scales) later.unshift(sheetJob(recipes.map((recipe) => ({ ...recipe, build: moverOf(recipe.recipe as MoverRecipe) })), scale, () => true, later));
    } else plan(data);
    void work();
};
