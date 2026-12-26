import type { Air } from "./Toon.ts";

export type Random = () => number;

export interface Point {
    x: number;
    y: number;
}

export type BySlot = { [slot: number]: number };

export type SomeSlots = { [slot: number]: number | undefined };

export interface Position extends Point {
    dashing?: boolean;
    from?: Point;
}

export type Positions = { [slot: number]: Position | undefined };

export type Lags = { [slot: number]: number | undefined; host?: number };

export interface Rectangle extends Point {
    width: number;
    height: number;
    radius?: undefined;
}

export interface Pillar extends Point {
    radius: number;
}

export type Wall = Rectangle | Pillar;

export interface Seat {
    slot: number;
    name: string;
    away?: boolean;
    returning?: boolean;
    watching?: boolean;
    bot?: boolean;
}

export interface SnapEffect extends Point {
    kind: "snap";
    slot: number;
    correction?: boolean;
    number?: number;
}

export interface PushEffect extends Point {
    kind: "push";
    slot: number;
}

export interface StunEffect {
    kind: "stun";
    slot: number;
    until: number;
}

export interface SoundEffect {
    kind: "sound";
    name: string;
    slot?: number;
    at?: number;
}

interface NoteEffect {
    kind: "note";
    text: string;
    slot?: undefined;
}

export type Tally = { [game: string]: number | undefined };

export type Likes = { [game: string]: [likes: number, dislikes: number] | undefined };

interface TallyEffect {
    kind: "tally";
    tally: Tally;
    slot?: undefined;
}

export type Effect = SnapEffect | PushEffect | StunEffect | SoundEffect | NoteEffect | TallyEffect;

export interface Control {
    mode: "none" | "point" | "run";
    faceless?: boolean;
    walls?: Wall[];
    speed?: number;
    at?: Point;
    frozen?: boolean;
    holds?: (Point & { radius: number })[];
    capture?: boolean;
    steer?: { turn: number; heading: number };
    dash?: { factor: number; cooldown: number };
    reversed?: boolean;
    slippery?: boolean;
    click?: string;
    drag?: number;
}

export interface Mark {
    ghost?: boolean;
    it?: boolean;
    frozen?: boolean;
    stunned?: boolean;
    knocked?: boolean;
    hidden?: boolean;
    out?: boolean;
    tiny?: boolean;
    unnamed?: boolean;
    ring?: string;
}

export type Marks = { [slot: number]: Mark | undefined };

export interface GameMessage {
    kind?: unknown;
    [field: string]: unknown;
}

export interface Click extends GameMessage, Point {
    kind: "click";
    lag: number;
}

export const pointing: Control = { mode: "point" };

export const isClick = (message: GameMessage): message is Click => message.kind === "click" && typeof message.x === "number" && typeof message.y === "number" && typeof message.lag === "number";

interface PanelItem {
    id: string;
    place?: string;
    label: string;
    detail?: string | null;
    slot?: number;
    state?: "on" | "off" | "red" | "orange" | "win";
    message?: GameMessage;
    picture?: string;
    cells?: string[];
}

export interface Panel {
    title: string;
    slot?: number;
    mine?: boolean;
    lines?: string[];
    items?: PanelItem[];
    action?: { label: string; message: GameMessage } | null;
    endsAt?: number | null;
    columns?: string[];
    likes?: string;
}

export interface DrawPage {
    now: number;
    positions?: Positions;
    you?: number;
    slot?: number;
    players?: Seat[];
    secret?: unknown;
    clickedAt?: number;
    clickedOn?: Point;
    pointer?: Point;
    scores?: Point | null;
    pictureOf?: (name: string) => CanvasImageSource | null;
    records?: Records | null;
}

export interface Records {
    game: string;
    names: string[];
}

export interface BotPage {
    slot: number;
    now: number;
    at: Point;
    positions: Positions;
    luck(key: string | number): number;
    noticed?: Map<string, unknown>;
    secret?: unknown;
}

export interface BotMove extends Partial<Point> {
    click?: boolean;
    dash?: boolean;
    message?: GameMessage;
}

export interface ScorePill {
    slot: number;
    name?: string;
    value: string | number;
    note?: string;
    active?: boolean;
    out?: boolean;
    tint?: string;
}

export interface Choice {
    id: string;
    title: string;
    about: string;
    most?: number;
}

interface StartOptions {
    seed: number;
    now: number;
    length?: string;
    map?: string;
    skip?: readonly string[];
    only?: string;
    surprises?: boolean;
    tally?: Tally;
    likes?: Likes;
    kept?: unknown;
}

export interface GameModule<State extends { effects: Effect[] }, View, Secret> {
    id: string;
    title: string;
    fewest: number;
    most: number;
    lengths?: Choice[];
    maps?: Choice[];
    mapFor?(players: number, picked: string | null): string;
    lastsFor?(length: string, players: number): string;
    start(players: Seat[], options: StartOptions): State;
    input(state: State, slot: number, message: GameMessage, now: number): State;
    tick(state: State, now: number, positions?: Positions, lags?: Lags): State;
    view(state: State, now: number): View;
    secret(state: State, slot: number, now: number): Secret | null;
    control(view: View, secret: Secret | null, slot: number, now: number): Control;
    panel(view: View, secret: Secret | null, slot: number, now?: number): Panel | null;
    draw(context: CanvasRenderingContext2D, view: View, secret: Secret | null, page: DrawPage): void;
    drawOver?(context: CanvasRenderingContext2D, view: View, page: DrawPage): void;
    join(state: State, player: Seat, now?: number): State;
    leave(state: State, slot: number, now: number): State;
    away(state: State, slot: number, away: boolean, now: number, lost?: boolean): State;
    bot?(view: View, secret: Secret | null, page: BotPage): BotMove | null;
    over(state: State): boolean;
    keep?(state: State): object | null | undefined;
    force?(state: State, what: "pause" | "end", now: number): void;
}

export interface Standing {
    slot: number;
    score: number;
}

export interface AwardEntry {
    slot: number;
    value: number;
    weight?: number;
    text: string;
}

export interface Award {
    title: string;
    lines: string[];
    lowest: boolean;
    entries: AwardEntry[];
}

export interface MiniGameState {
    slots: number[];
    starts?: { [slot: number]: Point };
    away?: Set<number>;
}

export interface MiniGame<Game extends MiniGameState, View extends { endsAt: number | null; music?: boolean }> {
    id: string;
    title: string;
    rules: string[];
    blurb: string;
    track: string;
    mouse: "run" | "point";
    air?: Air;
    twists?: "all" | "dark";
    golden?: "points" | "held";
    teamed?: boolean;
    snowless?: boolean;
    dust?: string;
    noticeTop?: number;
    level?: boolean;
    start(slots: number[], random: Random, goAt: number, spots: { [slot: number]: Point }, away?: Set<number>): Game;
    tick(game: Game, now: number, positions: Positions, lags: Lags, effects: Effect[]): void;
    click?(game: Game, slot: number, message: GameMessage, now: number, effects: Effect[]): void;
    view(game: Game, now: number): View;
    secret?(game: Game, slot: number, now: number): unknown;
    marks?(game: Game, now: number): Marks;
    control(view: View, slot: number, now: number): Control;
    bot?(view: View, page: BotPage): BotMove | null;
    draw(context: CanvasRenderingContext2D, view: View, page: DrawPage): void;
    scoreOf(view: View, slot: number, now: number): string;
    outs?(view: View, now: number): number[];
    done(game: Game, now: number): boolean;
    standings(game: Game): Standing[];
    resultOf(game: Game, slot: number): string;
    award(game: Game): Award | null;
    bonus?(game: Game): number;
    luckySpots?(game: Game, now: number): Point[];
}
