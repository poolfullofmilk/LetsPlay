import { seeded } from "./Games/Random.ts";
import { tickFor } from "./Games/Rounds.ts";
import { apart, clamp } from "./Games/Geometry.ts";
import { newRunner, shove, startDash, step as stepRunner } from "./Games/Runner.ts";
import { boardHeight, boardWidth } from "./Games/Theme.ts";
import type { BotMove, BotPage, Control, Effect, GameMessage, Point, Positions } from "./Games/Contract.ts";
import type { Runner } from "./Games/Runner.ts";

export interface Bot {
    aim: Point;
    step(ask: (page: BotPage) => BotMove | null, control: Control, positions: Positions, time: number): void;
    effect(effect: Effect, time: number): void;
}

const glideShare = 0.15;
const glideLeast = 2;
const glideMost = 45;
const arrived = 8;
const clickEvery = 160;
const messageEvery = 500;

const hashOf = (text: string) => [...text].reduce((hash, letter) => Math.imul(hash ^ letter.codePointAt(0)!, 16777619) >>> 0, 2166136261);

export const botOf = (slot: number, seed: number, send: (message: GameMessage) => void): Bot => {
    const aim = { x: boardWidth / 2, y: boardHeight / 2 };
    const luck = (key: string | number) => seeded(hashOf(`${seed} ${slot} ${key}`))();
    const noticed = new Map<string, unknown>();
    let runner: Runner | null = null;
    let snap = 0;
    let clickAt = -Infinity;
    let messageAt = -Infinity;
    return {
        aim,
        step: (ask, control, positions, time) => {
            runner = control.mode === "run" ? (runner ?? newRunner(control.at ?? aim)) : null;
            const at = runner ?? aim;
            const move = ask({ slot, now: time, at: { x: at.x, y: at.y }, positions, luck, noticed }) ?? {};
            if (move.message && time >= messageAt) {
                messageAt = time + messageEvery;
                send(move.message);
            }
            const target = { x: move.x ?? at.x, y: move.y ?? at.y };
            if (runner) {
                Object.assign(aim, target);
                const dash = move.dash === true && !control.frozen && startDash(runner, time, control.dash?.cooldown);
                stepRunner(runner, target, tickFor, time, control);
                send({ kind: "run", x: runner.x, y: runner.y, dash, snap, at: time });
            } else if (control.mode === "point") {
                const distance = apart(target, aim);
                const share = distance > 0 ? clamp(Math.min(glideMost, distance * glideShare), glideLeast, distance) / distance : 0;
                aim.x += (target.x - aim.x) * share;
                aim.y += (target.y - aim.y) * share;
                send({ kind: "point", x: aim.x, y: aim.y, at: time });
                if (!move.click || distance > arrived || time < clickAt) return;
                clickAt = time + clickEvery;
                send({ kind: "click", x: aim.x, y: aim.y });
            }
        },

        effect: (effect, time) => {
            if (effect.kind === "snap" && effect.number !== undefined) snap = effect.number;
            if (!runner) return;
            if (effect.kind === "snap") {
                Object.assign(runner, { x: effect.x, y: effect.y });
                delete runner.heading;
                if (!effect.correction) delete runner.slide;
            } else if (effect.kind === "push") shove(runner, effect.x, effect.y, time);
            else if (effect.kind === "stun") runner.stunUntil = effect.until;
        },
    };
};
