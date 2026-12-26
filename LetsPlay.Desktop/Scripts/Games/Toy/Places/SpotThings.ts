import * as beasts from "../Beasts.ts";
import { cat, dog, duck, fish, hen, horse } from "../Beasts.ts";
import { knight } from "../CourtLand.ts";
import { camel } from "../DesertLand.ts";
import type { Place, Spot } from "../Front.ts";
import { bench, sunflower } from "../GardenLand.ts";
import { bareTree, bat, grave } from "../HauntLand.ts";
import * as indoors from "../Indoors.ts";
import { barrel, covePalm, crate, lighthouse, pumpkin, sheep, well } from "../IsleModels.ts";
import { cake } from "../Kitchen.ts";
import { ringToy } from "../LagoonLand.ts";
import { ghostIn } from "../Pieces.ts";
import { boat, house, model, mushroom, pine, rock, tree } from "../Models.ts";
import { alien, astronaut, rover } from "../MoonModels.ts";
import type { Mould, Vec } from "../Mould.ts";
import { moved, placed, sized, spun } from "../Mould.ts";
import { barn, bale, bigTop, car, flagpole, hydrant, letterBox, longBoat, marketStall, streetLamp, tractor, trafficLight } from "../Outdoors.ts";
import { facade, luck } from "../Props.ts";
import { kelp, seaGrass } from "../SeaLand.ts";
import { bucket, chair as deckChair, crab, parasol, sandCastle, starfish } from "../Seaside.ts";
import { anchor, chest } from "../Shores.ts";
import { cone, cupcake, doughnut } from "../Sweets.ts";
import * as toys from "../ToyChest.ts";
import { dressed } from "../ToyChest.ts";
import * as shelf from "../ToyShelf.ts";
import { bicycle, bus } from "../Wheels.ts";
import { igloo, penguin, snowMan } from "../WinterLand.ts";
import { litTent } from "../WoodLand.ts";

export interface Thing {
    what: string;
    x: number;
    y: number;
    wide: number;
    high: number;
    tone: number;
    turned: boolean;
}
interface Shown {
    mould: Mould;
    tint?: string;
    other?: string;
    turn?: number;
    tip?: number;
    foot?: number;
}
const five = ["#cf4b39", "#3f7fc6", "#e6ac38", "#5aa34c", "#9166b8"];
const cream = "#f1e4ca";
const [wood, green, pink, orange] = ["#a56f3f", "#62a24c", "#e98aa8", "#e88a3a"];

const as = (mould: Mould, turn = 0, tint?: string, other?: string, tip = 0): Shown => ({ mould, turn, tint, other, tip });
const lying = -1.25;
const batToy = (): Mould => model("spot bat", (mould) => facade(mould, 0, 0, 12, () => bat(0.14)(mould)));
const ghostToy = (): Mould => model("spot ghost", (mould) => facade(mould, 0, 0, 33, () => ghostIn(mould, "awake")));

const shownAs: { [what: string]: (tone: number, look: number) => Shown } = {
    cloud: (_, look) => as(toys.puff(look)),
    gull: (_, look) => as(toys.flying(look), 0.5),
    sailboat: (tone) => ({ ...as(boat(true), 0.25, wood, five[tone]), foot: 0 }),
    tug: (tone) => as(toys.tug(), 0.2, five[tone]),
    lighthouse: (tone) => as(dressed("light", lighthouse(), "#e23a35", five[tone])),
    crate: () => as(crate(), 0.3),
    barrel: () => as(barrel()),
    anchor: () => as(anchor()),
    buoy: (tone) => as(shelf.seaBuoy(), 0, five[tone]),
    crab: () => as(crab()),
    lifebuoy: () => as(ringToy(0), 0, five[0], cream, lying),
    barn: (tone) => as(barn(), 0.3, [five[0], five[1], five[2], "#7f9a4e"][tone], "#5d6474"),
    tree: (tone, look) => as(tree(look % 4), 0, ["#6cb350", "#ddb03a", "#eb9ab6", "#e38a44"][tone]),
    sunflower: (_, look) => as(sunflower(look % 4)),
    cow: () => as(beasts.cow(0), 0.35),
    sheep: (_, look) => as(sheep(look % 4), 0.35),
    hen: (tone) => as(hen([1, 2, 0][tone]), 0.3),
    hay: () => as(bale(0), 0.2),
    tractor: (tone) => as(tractor(), 0.25, five[tone], "#e9bd4a"),
    pumpkin: (_, look) => as(pumpkin(look % 4)),
    sofa: (tone, look) => as(indoors.sofa(look % 2), 0, wood, five[tone]),
    floorlamp: (tone) => as(indoors.lamp(2), 0, "#d8a63e", five[tone]),
    clock: () => as(indoors.clock(0)),
    painting: (tone, look) => as(indoors.picture(look % 4), 0, five[tone]),
    plant: (tone, look) => as(indoors.houseplant([0, 2, 5][look % 3]), 0, five[tone]),
    cat: (tone) => as(cat([0, 1, 3][tone]), 0.9),
    tv: () => as(indoors.television(), 0, wood),
    bookcase: (_, look) => as(indoors.bookcase(look), 0, wood),
    vase: (tone) => as(shelf.flowerVase(), 0, five[tone]),
    ball: (tone) => as(shelf.beachBall(), 0, five[tone]),
    stall: (tone, look) => as(marketStall(look), 0, five[tone], cream),
    basket: (tone) => as(indoors.basket(0), 0, [five[0], five[2], five[3], orange, five[4]][tone]),
    balloons: () => as(shelf.threeBalloons()),
    dog: (tone) => as(dog([0, 1, 4][tone]), 0.45),
    bicycle: (tone) => as(bicycle(0), 0.1, five[tone], cream),
    melon: () => as(indoors.fruit(6)),
    tent: (tone) => as(litTent(0), 0.35, five[tone], cream),
    fire: () => as(shelf.campFire()),
    canoe: (tone) => ({ ...as(longBoat(0), 0.12, five[tone], cream), foot: 0 }),
    pine: (_, look) => as(pine(look % 4), 0, ["#4e8f58", "#5c9c55", "#47845c"][look % 3]),
    rock: (_, look) => ({ ...as(rock(look % 4), 0, "#a19a94"), foot: 0 }),
    backpack: (tone) => as(shelf.backpack(), 0.2, five[tone]),
    lantern: (tone) => as(indoors.lamp(3), 0, five[tone], "#d8a63e"),
    duck: (tone) => as(tone === 1 ? dressed("duck", duck(0, true), "#fdf7ea", "#efc53f", 0.2) : duck([0, 1, 2][tone], true), 0.3),
    owl: (_, look) => as(beasts.owl(look)),
    guitar: (tone) => as(dressed("guitar", indoors.instrument(0), "#d09a55", [orange, five[1], five[2], five[3]][tone], 0.012)),
    log: () => as(shelf.layLog(), 0.2),
    fish: (tone) => as(fish([0, 1, 4, 2, 3][tone]), 0.2),
    turtle: (tone) => as(toys.turtleToy(), 0.3, [five[3], five[2], five[0]][tone]),
    octopus: (tone) => as(toys.octopusToy(), 0, five[tone]),
    jellyfish: (tone) => as(toys.jelly(), 0, [pink, five[1], five[2], five[4]][tone]),
    starfish: (tone, look) => as(starfish(look % 4), 0, five[tone], undefined, lying),
    shell: (tone) => as(shelf.scallop(), 0, [pink, "#e9c98c", "#a9bccb"][tone]),
    chest: () => as(chest(), 0.2),
    coral: (tone) => as(shelf.branchCoral(), 0, [pink, orange, five[2], five[4]][tone]),
    seaweed: (_, look) => as(look % 2 ? kelp(look) : seaGrass(look), 0, ["#4f9a58", "#6fae4a", "#3f8a62"][look % 3]),
    submarine: (tone) => as(toys.submarine(), 0.15, five[tone]),
    whale: () => as(toys.whaleToy(), 0.25),
    rocket: (tone) => as(toys.rocketToy(), 0, five[tone]),
    ufo: (tone) => as(toys.saucerToy(), 0, five[tone]),
    alien: (tone, look) => as(dressed(`alien${look % 3}`, alien([0, 1, 3][look % 3]), "#8fcf5a", [green, pink, five[1], five[2]][tone], 0.09)),
    astronaut: (tone) => as(dressed("astronaut", astronaut("wave", five[tone]), "#a5a2ba", five[tone], 0.12)),
    planet: (tone) => as(toys.planet(), 0, five[tone]),
    star: (tone) => as(toys.starToy(), 0, [five[2], cream, pink][tone]),
    rover: (tone) => as(dressed("rover", rover(), "#ea8637", five[tone]), 0.2),
    flagpole: (tone) => as(flagpole(1), 0, five[tone], cream),
    satellite: () => as(shelf.satelliteToy()),
    snowman: (tone) => as(dressed("snowman", snowMan(0), "#3f7fb3", five[tone], 0.08)),
    sled: (tone) => as(shelf.woodSled(), 0.12, five[tone]),
    snowpine: (_, look) => as(pine(look % 4, true), 0, "#4f8f63"),
    gift: (tone, look) => as(indoors.present(look % 4), 0.15, five[tone], tone === 2 ? five[0] : "#efc25a"),
    penguin: (_, look) => as(penguin([0, 1, 3][look % 3])),
    igloo: () => ({ ...as(igloo()), foot: -2 }),
    fox: () => as(toys.foxToy(), 0.4),
    cabin: (tone, look) => as(house(look % 4), 0.25, "#c08a55", five[tone]),
    cake: (tone) => as(dressed("cake", cake(), "#d98a92", five[tone], 0.05)),
    cupcake: (tone, look) => as(cupcake(look % 4), 0, "#b98a5a", [pink, five[1], five[2], five[3]][tone]),
    partyhat: (tone) => as(shelf.partyHat(), 0, five[tone]),
    teapot: (tone) => as(indoors.cup(6), 0, five[tone], cream),
    mug: (tone) => as(indoors.cup(0), 0, five[tone], cream),
    icecream: (tone, look) => as(cone(look % 4), 0, [pink, cream, "#9fca72", five[1]][tone], [five[0], pink, cream, cream][tone]),
    donut: (tone) => as(doughnut(0), 0, [pink, "#7a4a30", five[1], five[2]][tone], cream, lying),
    chair: (tone, look) => as(indoors.chair(look % 3), -0.5, five[tone], cream),
    elephant: () => as(toys.elephant(), 0.3),
    giraffe: () => as(toys.giraffe(), 0.25),
    lion: () => as(toys.lionToy(), 0.2),
    horse: (tone) => as(horse([0, 1, 3][tone]), 0.3),
    parrot: (tone) => as(toys.parrotToy(), 0.5, [five[0], five[3], five[1]][tone]),
    snake: (tone) => as(toys.snakeToy(), 0.1, [green, orange, five[4]][tone]),
    flamingo: () => as(toys.flamingoBird(), 0.15),
    monkey: () => as(toys.monkey()),
    palmtree: (_, look) => as(covePalm(look % 3), 0, ["#6aa84a", "#5b9a56", "#7fb94f"][look % 3]),
    cactus: (tone) => as(shelf.cactusBloom(), 0, [pink, five[2], orange][tone]),
    camel: () => as(camel(), 0.2),
    pyramid: () => as(shelf.pyramid(), 0.5),
    knight: (tone) => as(dressed("knight", knight(), "#a02c33", five[tone], 0.05)),
    dragon: (tone) => as(toys.dragon(), 0.3, [five[3], five[0], five[4], five[1]][tone]),
    tower: (tone) => as(shelf.castleTower(), 0, five[tone]),
    banner: (tone) => as(shelf.cloth(true), 0, five[tone]),
    cauldron: (tone) => as(shelf.cauldron(), 0, ["#7cc24a", pink, "#a274cf"][tone]),
    witchhat: (tone) => as(shelf.witchHat(), 0, [five[4], green, orange][tone]),
    well: (tone) => as(dressed("well", well(), "#3f7fc4", five[tone], 0.05)),
    car: (tone, look) => as(car(look % 5), 0.12, five[tone], cream),
    bus: (tone, look) => as(bus(look % 3), 0.08, five[tone], cream),
    trafficlight: (_, look) => as(trafficLight(look % 3)),
    streetlamp: () => as(streetLamp(0), 0, "#46625c"),
    hydrant: (tone) => as(hydrant(), 0, [five[0], five[2], five[1]][tone]),
    bench: () => as(bench(0), 0, "#a9713f"),
    mailbox: (tone, look) => as(letterBox(look % 2), 0, [five[0], five[1], five[2]][tone]),
    scooter: (tone) => as(shelf.scooter(), 0.2, five[tone]),
    parasol: (tone, look) => as(parasol(look), 0, five[tone]),
    sandcastle: (tone, look) => as(sandCastle(look % 4), 0, "#e8c987", five[tone]),
    deckchair: (tone) => as(deckChair(), -0.9, five[tone], cream),
    surfboard: (tone) => as(shelf.surfBoard(), 0, five[tone]),
    bucket: (tone, look) => as(bucket(look), 0, five[tone], five[(tone + 2) % 5]),
    fridge: (tone) => as(indoors.kitchen(4), 0, ["#c9d3da", five[0], five[3], five[2]][tone], cream),
    oven: (tone) => as(indoors.kitchen(1), 0, ["#c9d3da", five[0], five[1], five[2]][tone], cream),
    pot: (tone) => as(indoors.pan(1), 0, five[tone]),
    toaster: (tone) => as(shelf.toaster(), 0.12, five[tone]),
    pendant: (tone) => as(indoors.hangingLamp(0), 0, five[tone], "#d8a63e"),
    stool: (tone) => as(indoors.stool(1), 0, five[tone]),
    ferriswheel: () => as(shelf.wheelBig(), 0.12),
    circus: (tone, look) => as(bigTop(look), 0, five[tone], "#e9bd4a"),
    popcorn: (tone) => as(shelf.popcornTub(), 0, [five[0], five[1], five[3]][tone]),
    hotairballoon: (tone) => as(shelf.airBalloon(), 0.13, five[tone]),
    pinwheel: (tone) => as(shelf.pinwheel(), 0, five[tone]),
    teddy: (tone) => as(shelf.teddy(), 0, ["#b98452", pink, "#b9c4cc"][tone]),
    robot: (tone) => as(shelf.robotToy(), 0, five[tone]),
    toytrain: (tone) => as(shelf.toyTrain(), 0.08, five[tone]),
    blocks: () => as(shelf.letterBlocks()),
    drum: (tone) => as(shelf.toyDrum(), 0, five[tone]),
    kite: (tone) => as(shelf.kiteToy(), 0, five[tone]),
    ghost: () => as(ghostToy()),
    bat: () => as(batToy()),
    gravestone: (_, look) => as(grave([0, 1, 4][look % 3]), 0, "#a7a3a0"),
    manor: () => as(shelf.crookedManor(), 0.16),
    spider: () => as(shelf.spiderToy()),
    deadtree: (_, look) => as(bareTree(look)),
    mushroom: (tone, look) => as(mushroom(look % 4), 0, [five[0], five[4], five[2], five[1]][tone]),
    speaker: (_, look) => as(indoors.speaker(look % 2), 0, "#54505c"),
    piano: (tone) => as(indoors.piano(0), 0, ["#7c5236", five[0], five[1], five[4]][tone]),
    mic: (tone) => as(shelf.stageMic(), 0, five[tone]),
    note: (tone) => as(shelf.noteToy(), 0.15, five[tone]),
    plane: (tone) => as(shelf.plane(), 0.35, five[tone]),
    helicopter: (tone) => as(shelf.helicopter(), 0.3, five[tone]),
    parachute: (tone) => as(shelf.parachute(), 0.15, five[tone]),
};

const slope = 0.34;
const most = 1.16;
const bounds = new WeakMap<Mould, Map<string, readonly number[]>>();
const boundsOf = (mould: Mould, turn: number, tip: number, low = -1e9): readonly number[] => {
    const known = bounds.get(mould) ?? new Map<string, readonly number[]>();
    bounds.set(mould, known);
    const key = `${turn} ${tip} ${low}`;
    const found = known.get(key);
    if (found) return found;
    const frame = placed(spun(tip, 0), spun(turn));
    let [left, right, front, foot, top, back, hookY, hookZ] = [1e9, -1e9, -1e9, 1e9, -1e9, 1e9, 0, -1e9];
    for (const round of [0, 1])
        for (let at = 0; at < mould.corners * 6; at += 6) {
            const [a, b, c] = [mould.floats[at], mould.floats[at + 1], mould.floats[at + 2]];
            const x = frame[0] * a + frame[1] * b + frame[2] * c;
            const y = frame[4] * a + frame[5] * b + frame[6] * c;
            const z = frame[8] * a + frame[9] * b + frame[10] * c;
            if (round) {
                top = Math.max(top, z - foot + (front - y) * slope);
                if (z > hookZ && Math.abs(2 * x - left - right) < (right - left) * 0.12) [hookY, hookZ] = [y, z];
            } else if (z >= low - 1) [left, right, front, foot, back] = [Math.min(left, x), Math.max(right, x), Math.max(front, y), Math.min(foot, z), Math.min(back, y)];
        }
    const own = [left, right, front, foot, top, back, hookY, hookZ] as const;
    known.set(key, own);
    return own;
};

export const layThing = ({ toys: ground }: Place, { what, x, y, wide, high, tone, turned }: Thing, { x: atX, y: atY, z: atZ, grown }: Spot, isFlush: boolean, room = Infinity): Vec => {
    const { mould, tint = "#ffffff", other = tint, turn = 0, tip = 0, foot: low } = shownAs[what](tone, Math.floor(luck(x, y) * 1200) % 12);
    const [left, right, front, foot, top, back, hookY, hookZ] = boundsOf(mould, turn, tip, low);
    const aside = (atX - 960) * ((front - back) * 0.4) / 2600;
    const [across, up] = [(wide * grown) / (right - left), (high * grown) / top];
    const [scaleX, scaleZ] = [Math.min(across, up * most), Math.min(up, across * most)];
    const [middle, scaleY, edge] = [atX + aside * scaleX, Math.min(scaleX, scaleZ, room / (front - back)), isFlush ? back : front];
    ground.copy(mould, placed(moved(middle, atY, atZ), sized(turned ? -scaleX : scaleX, scaleY, scaleZ), moved(-(left + right) / 2, -edge, -foot), spun(tip, 0), spun(turn)), tint, other, (x * 0.37 + y * 0.73) % 29);
    return [middle, atY + (hookY - edge) * scaleY, atZ + (hookZ - foot) * scaleZ - 0.6];
};
