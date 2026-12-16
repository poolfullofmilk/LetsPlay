// The Game Contract As Types, Docs/Games.md Says It In Words

// A Seeded Source Of Numbers From 0 Up To 1
export type Random = () => number;

export interface Point {
    x: number;
    y: number;
}

// Where The Host Accepted A Runner Or Pointer
export interface Position extends Point {
    dashing?: boolean;

    // Where It Stood The Tick Before, So A Dash's Whole Path Counts; Never On The Wire
    from?: Point;
}

// By Slot
export type Positions = { [slot: number]: Position | undefined };

// What Each Player Sees Behind The Host, In Milliseconds
export type Lags = { [slot: number]: number | undefined };

// A Wall Is A Rectangle Or A Round Pillar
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

    // Away And Not Ready When The Game Starts
    away?: boolean;

    // The Same Install Back In The Seat It Left
    returning?: boolean;

    // Sees The Running Mini Game Out Before They Play
    watching?: boolean;

    // Nobody Sits Here, The Host's Page Plays It
    bot?: boolean;
}

// What A Game Pushes To state.effects, Emptied Each Tick
export interface SnapEffect extends Point {
    kind: "snap";
    slot: number;
    correction?: boolean;

    // Set By The Board, So Older Reports Are Dropped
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

    // Host Time To Play It, So Every Page Plays Together
    at?: number;
}

// A Host Log Line, Never A Secret Not Yet Shown
export interface NoteEffect {
    kind: "note";
    text: string;
    slot?: undefined;
}

// Times Each Mini Game Was Offered Or Played Here
export type Tally = { [game: string]: number | undefined };

// Tally Changed, The Host's Page Keeps It For Next Party
export interface TallyEffect {
    kind: "tally";
    tally: Tally;
    slot?: undefined;
}

export type Effect = SnapEffect | PushEffect | StunEffect | SoundEffect | NoteEffect | TallyEffect;

// How A Page's Mouse Works Right Now
export interface Control {
    mode: "none" | "point" | "run";
    walls?: Wall[];
    speed?: number;
    at?: Point;
    frozen?: boolean;

    // Round Spots That Catch A Runner Touching One At Once
    holds?: (Point & { radius: number })[];

    // A Left Click Also Captures The Mouse, As In run Mode
    capture?: boolean;

    // The Runner Always Moves Along Its Heading, Turning Toward The Pointer At Most turn Rad/s; heading Is Where It Faces Until First Steered
    steer?: { turn: number; heading: number };

    // Right Click Speed factor (1 Only Signals), Ready After cooldown
    dash?: { factor: number; cooldown: number };
}

// How The Board Draws One Player
export interface Mark {
    ghost?: boolean;
    it?: boolean;
    frozen?: boolean;
    stunned?: boolean;
    knocked?: boolean;
    hidden?: boolean;

    // Out Of The Mini Game Or Round, Crossed In Red
    out?: boolean;

    // Half As Big In A Surprise Round
    tiny?: boolean;

    // A Pointer Without Its Name, Where Pawns Wear Them
    unnamed?: boolean;
}

export type Marks = { [slot: number]: Mark | undefined };

// Any Object Under 2000 Characters From A Page, Unchecked
export interface GameMessage {
    kind?: unknown;
    [field: string]: unknown;
}

// A Click As Board.ts Passes It: On The Board, lag 0 To 150 Ms
export interface Click extends GameMessage, Point {
    kind: "click";
    lag: number;
}

// Board.ts Checked The Click, This Only Tells The Types
export const isClick = (message: GameMessage): message is Click => message.kind === "click" && typeof message.x === "number" && typeof message.y === "number" && typeof message.lag === "number";

export interface PanelItem {
    id: string;
    label: string;
    detail?: string | null;
    slot?: number;
    state?: "on" | "off" | "red" | "orange" | "win";
    message?: GameMessage;

    // A Table Row's Cells, Under The Panel's columns
    cells?: string[];
}

export interface Panel {
    title: string;
    text?: string | null;
    items?: PanelItem[];
    action?: { label: string; message: GameMessage } | null;
    endsAt?: number | null;

    // Headers Of A Table: One Column Of Rows, Each Row's cells Right Aligned Under Them
    columns?: string[];
}

// What draw Gets Beside The View
export interface DrawPage {
    now: number;
    positions?: Positions;
    you?: number;
    slot?: number;

    // Cursor Party Hands Its Players To A Mini Game's Draw
    players?: Seat[];

    // The Mini Game's Secret For This Page's Player
    secret?: unknown;

    // This Page's Last Left Click, On The Host's Clock
    clickedAt?: number;

    // Where This Page's Mouse Is, Whatever The Mode
    pointer?: Point;

    // Tab Is Held, So The Scoreboard Shows
    scores?: boolean;
}

// Bot Inputs: Own Spot, Everyone's, Luck Stable Per Key
export interface BotPage {
    slot: number;
    now: number;
    at: Point;
    positions: Positions;
    luck(key: string | number): number;

    // Bot Memory Of This Party, Owned By The Game
    noticed?: Map<string, unknown>;
    secret?: unknown;
}

// Bot Output: Mouse Spot, Click There, Dash, Panel Message
export interface BotMove extends Partial<Point> {
    click?: boolean;
    dash?: boolean;
    message?: GameMessage;
}

// A Row Of The Score Pills
export interface ScorePill {
    slot: number;
    name?: string;
    value: string | number;
    away?: boolean;
    out?: boolean;
}

// One Host Lobby Pick With Its Line
export interface Choice {
    id: string;
    title: string;
    about: string;
}

// The Seed, The Clock And What The Host Picked
export interface StartOptions {
    seed: number;
    now: number;
    length?: string;
    map?: string;

    // Mini Games The Host Switched Off
    skip?: readonly string[];

    // Practice: This Mini Game Alone, Then It Is Over
    only?: string;

    // Some Rounds Come With A Twist
    surprises?: boolean;

    // Mini Games Seen Least Come First
    tally?: Tally;
}

// One Of The Two Games Board.ts Runs
export interface GameModule<State extends { effects: Effect[] }, View, Secret> {
    id: string;
    title: string;
    fewest: number;
    most: number;

    // Lengths And Boards The Host May Pick, First Default
    lengths?: Choice[];
    maps?: Choice[];

    // About How Long A Length Takes With So Many Players
    lastsFor?(length: string, players: number): string;
    start(players: Seat[], options: StartOptions): State;
    input(state: State, slot: number, message: GameMessage, now: number): State;
    tick(state: State, now: number, positions?: Positions, lags?: Lags): State;
    view(state: State, now: number): View;
    secret(state: State, slot: number, now: number): Secret | null;
    control(view: View, secret: Secret | null, slot: number, now: number): Control;
    panel(view: View, secret: Secret | null, slot: number, now?: number): Panel | null;
    draw(context: CanvasRenderingContext2D, view: View, secret: Secret | null, page: DrawPage): void;
    join(state: State, player: Seat, now?: number): State;
    leave(state: State, slot: number, now: number): State;
    away(state: State, slot: number, away: boolean, now: number): State;

    // Bot Decides From The View And Secret Alone
    bot?(view: View, secret: Secret | null, page: BotPage): BotMove | null;
    over(state: State): boolean;

    // The Owner's Word, Checked By Party.ts
    force?(state: State, what: "pause" | "end", now: number): void;
}

export interface Standing {
    slot: number;
    score: number;
}

// One Award Goes To The Best Entry, Lowest Or Highest
export interface AwardEntry {
    slot: number;
    value: number;
    weight?: number;
    text: string;
}

export interface Award {
    title: string;

    // Two Funny Lines, One Drawn By The Seed When It Is Won
    lines: string[];
    lowest: boolean;
    entries: AwardEntry[];
}

// What Cursor Party Sets On Every Running Mini Game
export interface MiniGameState {
    slots: number[];

    // Where Each Runner Starts, For The Games That Have Runners
    starts?: { [slot: number]: Point };

    // Players Sitting Out Now, Set By Cursor Party Each Tick
    away?: Set<number>;
}

// One Of Cursor Party's Mini Games, music False In Its View Silences Its Loop
export interface MiniGame<Game extends MiniGameState, View extends { endsAt: number | null; music?: boolean }> {
    id: string;
    title: string;
    rule: string;
    blurb: string;

    // The Music Loop It Plays, A Name Sound.ts Knows
    track: string;

    // How The Mouse Works In It, Said On The Ready Screen
    mouse: "run" | "point";

    // Where A Notice Sits When Something Is Under The Hud
    noticeTop?: number;

    // Every Runner Judged As Old As The Slowest Friend's, For Games Of Contact
    level?: boolean;

    // Who Is Away As It Starts, Their Slots Too
    start(slots: number[], random: Random, goAt: number, spots: { [slot: number]: Point }, away?: Set<number>): Game;
    tick(game: Game, now: number, positions: Positions, lags: Lags, effects: Effect[]): void;
    click?(game: Game, slot: number, message: GameMessage, now: number, effects: Effect[]): void;
    view(game: Game, now: number): View;

    // What Only That Player May See, Their draw Gets It
    secret?(game: Game, slot: number, now: number): unknown;
    marks?(game: Game, now: number): Marks;
    control(view: View, slot: number, now: number): Control;

    // Good But Beatable Bot; Null Waits, Missing Wanders
    bot?(view: View, page: BotPage): BotMove | null;
    draw(context: CanvasRenderingContext2D, view: View, page: DrawPage): void;
    scoreOf(view: View, slot: number, now: number): string;

    // Who Is Out Now, Shown Alike In Every Game
    outs?(view: View, now: number): number[];
    done(game: Game, now: number): boolean;
    standings(game: Game): Standing[];

    // What That Player Did, Said Whole For The Results Table: 34 Points, 12.3s As It
    resultOf(game: Game, slot: number): string;
    award(game: Game): Award | null;
}
