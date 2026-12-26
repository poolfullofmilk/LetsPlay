import { beam, block, bulbs, shares, disc, house, lamp, line, oak, pool, shadow, shape, tuft, vignette, wash } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { seeded } from "../Random.ts";
import { alpha, boardHeight, boardWidth, colours, depths, domed, drawGlow, drawLayer, drawShadows, radii, terrain } from "../Theme.ts";
import { slipAt } from "../Toon.ts";
import { focusOn } from "../Toy/Focus.ts";
import { balloonToy, bulbSpots, carded, cloudToy, gardenMood, gardenView, layGarden, laySky, podiumStep, sunDisc, sunRays } from "../Toy/PartyGarden.ts";
import { drawToy, drawToyLayer, hasToys } from "../Toy/Toys.ts";

const lawnTop = 560;
const stage = { x: boardWidth / 2, y: 960, radiusX: 900, radiusY: 250 };

const sky = ["#2a5f8f", "#4a86ab", "#7c9a92"];
const hill = { far: "#3f6c78", near: "#42704f" };
const lawn = ["#47763f", "#305f35"];
const wood = { floor: "#86623d", edge: "#5d3f24", seam: "rgba(0, 0, 0, 0.18)", lit: "rgba(255, 255, 255, 0.04)" };

const cloths = ["#f0476b", "#f5a524", "#2fbf71", "#2f9bea", "#9b5de5"];

const posts: Spot[] = [[70, 250], [1850, 250]];

const table = (context: Paint, x: number, y: number, width: number) => {
    shadow(context, x + width / 2, y + 74, width * 0.55);
    block(context, terrain.plaster, x, y, width, 18, 4);
    block(context, "#8f8673", x, y + 14, width, 56, 4);
    for (let fold = x + 22; fold < x + width - 8; fold += 34) block(context, terrain.shadow, fold, y + 18, 6, 50, 3);
};

const present = (context: Paint, x: number, y: number, size: number, colour: string) => {
    shadow(context, x, y, size * 0.8);
    block(context, colour, x - size / 2, y - size * 0.8, size, size * 0.8, 3);
    block(context, terrain.shadow, x + size * 0.18, y - size * 0.8, size * 0.32, size * 0.8, 3);
    block(context, terrain.thatch, x - size * 0.08, y - size * 0.8, size * 0.16, size * 0.8, 0);
    for (const side of [-1, 1]) disc(context, terrain.thatch, x + side * size * 0.14, y - size * 0.88, size * 0.15, size * 0.09, side * 0.5);
};

const cake = (context: Paint, x: number, y: number) => {
    for (const [width, up] of [
        [86, 0],
        [60, 26],
        [36, 50],
    ]) {
        block(context, terrain.sail, x - width / 2, y - up - 28, width, 28, 5);
        block(context, "#a2606c", x - width / 2, y - up - 28, width, 9, 4);
        block(context, terrain.shadow, x + width * 0.2, y - up - 28, width * 0.3, 28, 5);
    }
    for (const side of [-10, 0, 10]) block(context, terrain.plaster, x + side - 1.5, y - 94, 3, 16, 1);
};

const bunting = (context: Paint, from: Spot, to: Spot, sag: number, count: number) => {
    const at = (share: number): Spot => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share + Math.sin(share * Math.PI) * sag];
    line(context, colours.chrome, 2, shares.map(at));
    for (let flag = 1; flag < count; flag++) {
        const [x, y] = at(flag / count);
        shape(context, cloths[flag % cloths.length], [
            [x - 13, y],
            [x + 13, y],
            [x, y + 27],
        ]);
    }
};

const paintSky = (context: Paint) => wash(context, sky, 0, 0, boardWidth, lawnTop + 40);

const drawSky = (context: Paint, now: number) => {
    drawGlow(context, 1560, 190, 420, "#fff3b0");
    context.save();
    context.translate(1560, 190);
    context.rotate(now / 9000);
    for (let ray = 0; ray < 12; ray++) {
        context.rotate(Math.PI / 6);
        shape(context, "rgba(255, 236, 150, 0.35)", [[-14, 84], [14, 84], [0, 158 + Math.sin(now / 500 + ray) * 12]], 10);
    }
    context.restore();
    disc(context, "#ffd84d", 1560, 190, 70, 70);
    disc(context, "#ffe88a", 1560, 190, 54, 54);
    for (const [home, y, size, pace] of [[100, 130, 1.1, 0.011], [760, 230, 0.8, 0.016], [1240, 110, 1.3, 0.009], [1800, 300, 0.7, 0.02]]) {
        const x = ((home + now * pace) % 2300) - 190;
        for (const [side, up, wide] of [[-70, 8, 48], [-24, -14, 60], [34, -8, 54], [80, 10, 42]]) disc(context, "rgba(255, 255, 255, 0.92)", x + side * size, y + up * size, wide * size, wide * 0.72 * size);
        disc(context, "rgba(214, 234, 248, 0.9)", x, y + 24 * size, 112 * size, 18 * size);
    }
};

const paintStill = (context: Paint) => {
    pool(context, hill.far, [[-200, 640], [60, 430], [420, 500], [760, 400], [1180, 510], [1540, 410], [2120, 480], [2120, 760], [-200, 760]]);
    pool(context, hill.near, [[-200, 680], [200, 520], [640, 560], [1000, 500], [1420, 560], [1800, 490], [2120, 560], [2120, 800], [-200, 800]]);
    for (const [x, y, size] of [[300, 526, 0.62], [352, 530, 0.5], [1480, 532, 0.62], [1540, 528, 0.5], [1004, 512, 0.46]]) house(context, x, y, size, terrain.slate, terrain.shade, true);
    const random = seeded(21);
    for (let x = -20; x < boardWidth + 60; x += 46) disc(context, random() < 0.5 ? "#2d5d37" : "#366d40", x, lawnTop + 4, 40 + random() * 16, 30 + random() * 16);

    wash(context, lawn, 0, lawnTop + 8, boardWidth, boardHeight - lawnTop);
    for (let blades = 0; blades < 170; blades++) {
        const y = lawnTop + 26 + random() * 480;
        tuft(context, alpha(terrain.tuft, 0.4), random() * boardWidth, y, 0.5 + (y - lawnTop) / 800);
    }

    disc(context, terrain.shadow, stage.x, stage.y + 22, stage.radiusX + 16, stage.radiusY + 12);
    disc(context, wood.edge, stage.x, stage.y + 12, stage.radiusX, stage.radiusY);
    disc(context, wood.floor, stage.x, stage.y, stage.radiusX, stage.radiusY);
    context.save();
    context.beginPath();
    context.ellipse(stage.x, stage.y, stage.radiusX, stage.radiusY, 0, 0, Math.PI * 2);
    context.clip();
    for (let plank = 0; plank < 26; plank++) {
        const y = stage.y - stage.radiusY + plank * 20;
        if (plank % 2) block(context, wood.lit, 0, y, boardWidth, 20, 0);
        block(context, wood.seam, 0, y, boardWidth, 2, 0);
        for (let x = random() * 300; x < boardWidth; x += 260 + random() * 120) block(context, wood.seam, x, y, 2, 20, 0);
    }
    context.restore();

    for (const [x, y, size] of [[-6, 640, 2.1], [1934, 632, 2.2], [214, 586, 1.2], [1716, 588, 1.3], [1370, 572, 0.9], [548, 574, 0.9]]) oak(context, x, y, size);
    table(context, 96, 668, 330);
    cake(context, 206, 670);
    present(context, 306, 670, 40, cloths[3]);
    present(context, 356, 670, 30, cloths[0]);
    table(context, 1500, 668, 330);
    for (const [index, x] of [1540, 1576, 1612].entries()) {
        block(context, terrain.glaze, x, 636, 18, 34, 4);
        disc(context, cloths[index + 1], x + 9, 648, 7, 5);
    }
    disc(context, terrain.slab, 1700, 664, 52, 9);
    for (const [x, tone] of [[1672, 0], [1692, 1], [1712, 2], [1730, 4]]) disc(context, cloths[tone], x, 654, 11, 10);
    for (const [x, y, size, tone] of [[78, 812, 58, 4], [140, 830, 44, 1], [1800, 820, 54, 0], [1862, 842, 40, 2]]) present(context, x, y, size, cloths[tone]);

    for (const [x, y] of posts) {
        lamp(context, x, 640, 640 - y, false);
        disc(context, colours.warning, x, y - 8, 6, 7);
        drawGlow(context, x, y - 8, 110, colours.warning);
    }
    bunting(context, [posts[0][0], posts[0][1] + 40], [posts[1][0], posts[1][1] + 40], 190, 44);
    vignette(context, 0.12);
};

const balloon = (context: Paint, x: number, y: number, size: number, colour: string, knot: Spot) => {
    line(context, terrain.wave, 1.5, [
        [x, y + size],
        [(x + knot[0]) / 2 + 8, (y + knot[1]) / 2],
        knot,
    ]);
    shape(context, colour, [
        [x - 5, y + size * 1.3],
        [x + 5, y + size * 1.3],
        [x, y + size],
    ]);
    disc(context, colour, x, y, size, size * 1.15);
    disc(context, terrain.shadow, x + size * 0.22, y + size * 0.2, size * 0.72, size * 0.86);
    disc(context, colour, x - size * 0.06, y, size * 0.8, size * 0.95);
    disc(context, "rgba(255, 255, 255, 0.28)", x - size * 0.36, y - size * 0.46, size * 0.2, size * 0.3, 0.5);
};

const bunches = [
    { x: 470, y: 690, tones: [0, 3, 1] },
    { x: 1452, y: 690, tones: [4, 2, 3] },
    { x: 30, y: 760, tones: [1, 2] },
    { x: 1892, y: 760, tones: [0, 4] },
];

const drawBunches = (context: Paint, now: number) => {
    for (const [index, bunch] of bunches.entries())
        bunch.tones.forEach((tone, place) => {
            const sway = Math.sin(now / 1700 + index * 2 + place) * 9;
            const spread = (place - (bunch.tones.length - 1) / 2) * 42;
            balloon(context, bunch.x + spread + sway, bunch.y - 150 - (place % 2) * 34, 27, cloths[tone], [bunch.x, bunch.y]);
        });
};

const drawToyParty = (context: Paint, now: number) => {
    focusOn(null);
    drawToyLayer(context, "partySky", "", laySky, { pool: [900, 420, 1500, 0.22] });
    const turn = (now / 9000) % (Math.PI / 3);
    for (const [rest, strength] of [[turn, 1], [turn - Math.PI / 3, turn / (Math.PI / 3)]]) {
        if (strength < 0.01) continue;
        context.save();
        context.globalAlpha = strength;
        context.translate(1560, 190);
        context.rotate(rest);
        drawToy(context, "sun rays", 0, 0, [380, 380], carded(sunRays, [380, 380]), { finer: 0.3, floats: true });
        context.restore();
    }
    drawToy(context, "sun", 1560, 190, [260, 260], carded(sunDisc, [260, 260]), { finer: 0.3, floats: true });
    for (const [place, [home, y, size, pace]] of ([[100, 150, 1.1, 0.011], [760, 230, 0.8, 0.016], [1240, 130, 1.3, 0.009], [1800, 300, 0.7, 0.02]] as const).entries()) drawToy(context, `cloud ${place % 2}`, ((home + now * pace) % 2300) - 190, y, [400, 330, -34, 16], carded(cloudToy(place), [400, 330, -34, 16]), { size, finer: 0.3, floats: true });
    drawToyLayer(context, "party", "", (toys) => layGarden(toys, seeded(21), bunches), gardenMood, gardenView);
    for (const [bulb, [x, y]] of bulbSpots().entries()) {
        context.globalAlpha = 0.6 + 0.4 * Math.sin(now / 600 + bulb * 2.1);
        drawGlow(context, x, y, 34, "#ffd98a");
    }
    context.globalAlpha = 1;
    for (const [index, bunch] of bunches.entries())
        bunch.tones.forEach((tone, place) => {
            const x = bunch.x + (place - (bunch.tones.length - 1) / 2) * 46 + Math.sin(now / 1700 + index * 2 + place) * 9;
            const y = bunch.y - 158 - (place % 2) * 40;
            line(context, "#f3ead9", 1.8, [[x, y + 16], [(x + bunch.x) / 2 + 8, (y + bunch.y) / 2 + 20], [bunch.x, bunch.y]]);
            drawToy(context, `balloon ${tone}`, x, y, [96, 116], balloonToy(cloths[tone]), { floats: true, finer: 1.25 });
        });
};

export const drawParty = (context: Paint, now: number): void => {
    if (hasToys()) return drawToyParty(context, now);
    drawLayer(context, "partySky", "", paintSky);
    drawSky(context, now);
    drawLayer(context, "party", "", paintStill);
    bulbs(context, posts[0], posts[1], 190, 32, now);
    drawBunches(context, now);
};

export const drawCelebration = (context: Paint, now: number): void => {
    for (const side of [-1, 1]) {
        const sweep = side * 120 + Math.sin(now / 1500 + side) * 60;
        beam(context, terrain.cap, 0.2, [boardWidth / 2 + side * 760, 60], [boardWidth / 2 + sweep, 1000], 24, 420);
    }
    const random = seeded(9);
    for (let paper = 0; paper < 90; paper++) {
        const [home, pace, turn] = [random() * boardWidth, 0.07 + random() * 0.07, random() * 6];
        const y = ((now * pace + random() * 1200) % 1200) - 60;
        slipAt(context, [...cloths, colours.warning, terrain.cap][paper % 7], home + Math.sin(now / 700 + turn) * 24, y, 0.64, now / 260 + turn, now / 600 + turn);
    }
};

const medals = [colours.warning, terrain.capShade, "#a8714c"];

export const drawStep = (context: Paint, x: number, top: number, width: number, height: number, place: number): void => {
    if (hasToys()) drawShadows(context, [{ x: x - 6, y: top + height - 40, width: width + 12, height: 40, radius: radii.inner }], depths.panel);
    if (drawToy(context, `step ${width} ${height} ${place}`, x + width / 2, top + height, [width + 60, height + 120, height / 2 + 30], podiumStep(width, height, place), { floats: true })) return;
    const front = context.createLinearGradient(x, top, x + width, top + height);
    front.addColorStop(0, "#7565d6");
    front.addColorStop(1, "#43368c");
    drawShadows(context, [{ x, y: top, width, height, radius: radii.inner }], depths.panel);
    context.fillStyle = front;
    context.beginPath();
    context.roundRect(x, top, width, height, radii.inner);
    context.fill();
    const lid = { x: x - 8, y: top - 10, width: width + 16, height: 24, radius: radii.inner };
    drawShadows(context, [lid]);
    context.fillStyle = domed(context, medals[place], x + width / 2, top, width * 0.6);
    context.beginPath();
    context.roundRect(lid.x, lid.y, lid.width, lid.height, lid.radius);
    context.fill();
};
