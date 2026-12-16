import type { Control, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { pick } from "../Random.ts";
import { dashFactor, runnerSpeed } from "../Runner.ts";

export type Twist = "double" | "speed" | "tiny" | "dark" | "dash" | "mirror" | "ice" | "teams";

export const twistTexts: { [twist in Twist]: { title: string; about: string } } = {
    double: { title: "Double Stars", about: "This round counts double" },
    speed: { title: "Turbo", about: "Everyone runs much faster" },
    tiny: { title: "Tiny Players", about: "Everyone shrinks" },
    dark: { title: "Lights Out", about: "You only see what is near you" },
    dash: { title: "Dash Frenzy", about: "Dashes are ready again in no time" },
    mirror: { title: "Mirror Mouse", about: "Your mouse steers the other way" },
    ice: { title: "Ice Skates", about: "Everyone slides on" },
    teams: { title: "Team Battle", about: "The better team on average wins" },
};

const twistChance = 0.35;
const turbo = 1.6;
const frenzyCooldown = 900;
const fewestInTeams = 4;

export const twistFor = (surprises: Random, { twists, teamed }: Pick<MiniGame<MiniGameState, { endsAt: number | null }>, "twists" | "teamed">, players: number): Twist | null => {
    if (surprises() >= twistChance) return null;
    const run: Twist[] = ["speed", "tiny", "dark", "dash", "mirror", "ice"];
    return pick(surprises, ["double", ...(twists === "all" ? run : twists === "dark" ? ["dark" as const] : []), ...(!teamed && players >= fewestInTeams ? ["teams" as const] : [])]);
};

export const twisted = (plain: Control, twist: Twist | null): Control => ({
    ...plain,
    ...(twist === "speed" && { speed: (plain.speed ?? runnerSpeed) * turbo }),
    ...(twist === "dash" && { dash: { factor: plain.dash?.factor ?? dashFactor, cooldown: frenzyCooldown } }),
    ...(twist === "mirror" && { reversed: true }),
    ...(twist === "ice" && { slippery: true }),
});
