import type { Pillar, Point, Rectangle, Wall, Zone } from "./Contract.ts";
import { colours, strokes } from "./Theme.ts";

export const landmarkRadius = 48;

const mud = (x: number, y: number, width: number, height: number): Zone => ({ x, y, width, height, factor: 0.5 });
const pool = (x: number, y: number, radius: number): Pillar => ({ x, y, radius });
const strip = (x: number, y: number, width: number, height: number): Rectangle => ({ x, y, width, height });

// A Lava Stream As Pools Along A Line
const stream = (points: [number, number][], radius: number, spacing = radius * 0.7): Pillar[] => {
    const pools: Pillar[] = [];
    for (let index = 1; index < points.length; index++) {
        const [fromX, fromY] = points[index - 1];
        const [toX, toY] = points[index];
        const steps = Math.max(1, Math.round(Math.hypot(toX - fromX, toY - fromY) / spacing));
        for (let step = index === 1 ? 0 : 1; step <= steps; step++) pools.push(pool(fromX + ((toX - fromX) * step) / steps, fromY + ((toY - fromY) * step) / steps, radius));
    }
    return pools;
};

// An Oval Spiral Growing Outward Clockwise, As Points
const spiral = (centreX: number, centreY: number, stretch: number, start: number, growth: number, turns: number): [number, number][] => {
    const points: [number, number][] = [];
    for (let step = 0; step <= turns * 20; step++) {
        const angle = (step * Math.PI) / 10;
        const reach = start + growth * angle;
        points.push([Math.round(centreX + Math.cos(angle) * reach * stretch), Math.round(centreY + Math.sin(angle) * reach)]);
    }
    return points;
};

const line = (context: CanvasRenderingContext2D, ...points: number[]): void => {
    context.beginPath();
    context.moveTo(points[0], points[1]);
    for (let index = 2; index < points.length; index += 2) context.lineTo(points[index], points[index + 1]);
    context.stroke();
};

const ring = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, from = 0, to = Math.PI * 2): void => {
    context.beginPath();
    context.arc(x, y, radius, from, to);
    context.stroke();
};

const dot = (context: CanvasRenderingContext2D, x: number, y: number, radius: number): void => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
};

// Icons As Strokes Around The Centre, About 56 Px Across
const icons = {
    gate: (context) => {
        line(context, -22, 24, -22, -6);
        line(context, 22, 24, 22, -6);
        ring(context, 0, -6, 22, Math.PI, 0);
        line(context, -10, 24, -10, 2);
        line(context, 10, 24, 10, 2);
    },
    bandstand: (context) => {
        line(context, -28, -4, 0, -24, 28, -4, -28, -4);
        line(context, -20, -4, -20, 20);
        line(context, 20, -4, 20, 20);
        line(context, -26, 20, 26, 20);
    },
    swing: (context) => {
        line(context, -26, 24, -14, -20, 14, -20, 26, 24);
        line(context, -4, -20, -4, 10);
        line(context, 10, -20, 10, 10);
        line(context, -8, 10, 14, 10);
    },
    fountain: (context) => {
        line(context, -26, 8, 26, 8);
        ring(context, 0, 8, 26, 0, Math.PI);
        line(context, 0, 8, 0, -18);
        ring(context, -12, -6, 12, Math.PI * 1.05, Math.PI * 1.95);
        ring(context, 12, -6, 12, Math.PI * 1.05, Math.PI * 1.95);
    },
    tree: (context) => {
        ring(context, 0, -8, 18);
        ring(context, -12, 2, 12, Math.PI * 0.5, Math.PI * 1.5);
        line(context, 0, 10, 0, 26);
        line(context, -10, 26, 10, 26);
    },
    duck: (context) => {
        line(context, -24, 4, 16, 4);
        ring(context, -4, 4, 20, 0, Math.PI);
        ring(context, 12, -12, 9);
        line(context, 20, -12, 28, -9);
    },
    statue: (context) => {
        ring(context, 0, -18, 7);
        line(context, 0, -11, 0, 8);
        line(context, -10, -4, 10, -4);
        line(context, -16, 14, 16, 14, 16, 24, -16, 24, -16, 14);
    },
    lighthouse: (context) => {
        line(context, -10, 26, -6, -12, 6, -12, 10, 26, -10, 26);
        line(context, -9, -12, -9, -22, 9, -22, 9, -12);
        line(context, -18, -24, -26, -28);
        line(context, 18, -24, 26, -28);
        line(context, -8, 8, 8, 8);
    },
    crane: (context) => {
        line(context, -14, 26, -14, -22, 26, -22);
        line(context, -24, -22, -14, -22);
        line(context, -14, -8, 0, -22);
        line(context, 18, -22, 18, 4);
        ring(context, 14, 8, 5, -Math.PI / 2, Math.PI * 0.9);
        line(context, -24, 26, -4, 26);
    },
    anchor: (context) => {
        ring(context, 0, -20, 6);
        line(context, 0, -14, 0, 24);
        line(context, -12, -6, 12, -6);
        ring(context, 0, 2, 22, Math.PI * 0.15, Math.PI * 0.85);
    },
    ship: (context) => {
        line(context, -28, 8, 28, 8, 18, 22, -18, 22, -28, 8);
        line(context, 0, 8, 0, -26);
        line(context, 2, -24, 20, 2, 2, 2);
    },
    buoy: (context) => {
        line(context, -14, 16, -8, -16, 8, -16, 14, 16, -14, 16);
        line(context, -11, 0, 11, 0);
        line(context, 0, -16, 0, -26);
        line(context, -24, 24, -12, 20, 0, 24, 12, 20, 24, 24);
    },
    fish: (context) => {
        ring(context, -2, 16, 26, Math.PI * 1.2, Math.PI * 1.8);
        ring(context, -2, -16, 26, Math.PI * 0.2, Math.PI * 0.8);
        line(context, 18, 0, 28, -10, 28, 10, 18, 0);
        context.fillStyle = context.strokeStyle;
        dot(context, -14, -3, 3);
    },
    warehouse: (context) => {
        line(context, -26, 24, -26, -6, 0, -24, 26, -6, 26, 24, -26, 24);
        line(context, -10, 24, -10, 6, 10, 6, 10, 24);
    },
    tent: (context) => {
        line(context, -28, 22, 0, -24, 28, 22, -28, 22);
        line(context, 0, -24, 0, 22);
        line(context, -8, 22, 0, 6, 8, 22);
    },
    dome: (context) => {
        ring(context, 0, 6, 24, Math.PI, 0);
        line(context, -28, 6, 28, 6);
        line(context, -20, 6, -20, 22, 20, 22, 20, 6);
        line(context, 2, -16, 14, -26);
    },
    spring: (context) => {
        line(context, -26, 18, 26, 18);
        ring(context, 0, 18, 26, Math.PI, 0);
        line(context, -10, 2, -14, -8, -8, -16, -12, -26);
        line(context, 6, 2, 2, -8, 8, -16, 4, -26);
    },
    bridge: (context) => {
        line(context, -28, -4, 28, -4);
        ring(context, 0, 24, 24, Math.PI, 0);
        line(context, -28, -4, -28, 24);
        line(context, 28, -4, 28, 24);
        line(context, -28, -16, 28, -16);
    },
    crystal: (context) => {
        line(context, 0, -26, 16, -6, 0, 26, -16, -6, 0, -26);
        line(context, -16, -6, 16, -6);
        line(context, 0, -26, 0, 26);
    },
    watchtower: (context) => {
        line(context, -16, -10, 16, -10, 16, -24, -16, -24, -16, -10);
        line(context, -14, -10, -20, 26);
        line(context, 14, -10, 20, 26);
        line(context, -17, 8, 17, 8);
    },
    skull: (context) => {
        ring(context, 0, -4, 20, Math.PI * 0.8, Math.PI * 2.2);
        line(context, -12, 10, -10, 22, 10, 22, 12, 10);
        context.fillStyle = context.strokeStyle;
        dot(context, -8, -4, 5);
        dot(context, 8, -4, 5);
    },
    clock: (context) => {
        line(context, -18, 26, -18, -14, 0, -28, 18, -14, 18, 26);
        ring(context, 0, 2, 11);
        line(context, 0, 2, 0, -5);
        line(context, 0, 2, 6, 5);
    },
    bus: (context) => {
        line(context, -26, 14, -26, -18, 26, -18, 26, 14, -26, 14);
        line(context, -26, -4, 26, -4);
        line(context, -6, -18, -6, -4);
        ring(context, -14, 18, 5);
        ring(context, 14, 18, 5);
    },
    cup: (context) => {
        line(context, -20, -6, -16, 22, 12, 22, 16, -6, -20, -6);
        ring(context, 18, 6, 8, -Math.PI / 2, Math.PI / 2);
        line(context, -6, -14, -2, -20, -6, -26);
        line(context, 4, -14, 8, -20, 4, -26);
    },
    cross: (context) => {
        line(context, -8, -24, 8, -24, 8, -8, 24, -8, 24, 8, 8, 8, 8, 24, -8, 24, -8, 8, -24, 8, -24, -8, -8, -8, -8, -24);
    },
    film: (context) => {
        line(context, -26, -4, 26, -4, 26, 24, -26, 24, -26, -4);
        line(context, -26, -10, 22, -24);
        line(context, -12, -14, -4, -6);
        line(context, 4, -18, 12, -10);
    },
    bank: (context) => {
        line(context, -28, -10, 0, -26, 28, -10, -28, -10);
        line(context, -18, -6, -18, 18);
        line(context, -6, -6, -6, 18);
        line(context, 6, -6, 6, 18);
        line(context, 18, -6, 18, 18);
        line(context, -28, 24, 28, 24);
    },
    lights: (context) => {
        line(context, -12, -28, 12, -28, 12, 18, -12, 18, -12, -28);
        line(context, 0, 18, 0, 28);
        ring(context, 0, -17, 6);
        ring(context, 0, -5, 6);
        ring(context, 0, 7, 6);
    },
} satisfies { [name: string]: (context: CanvasRenderingContext2D) => void };

export type IconName = keyof typeof icons;

export const drawIcon = (context: CanvasRenderingContext2D, icon: IconName, x: number, y: number, colour: string): void => {
    context.save();
    context.translate(x, y);
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = colour;
    icons[icon](context);
    context.restore();
};

// Scenery Helpers, Faint So Lava, Mud And Landmarks Stand Out
const faint = (context: CanvasRenderingContext2D, colour: string, alpha: number, width: number): void => {
    context.strokeStyle = colour;
    context.fillStyle = colour;
    context.globalAlpha = alpha;
    context.lineWidth = width;
    context.lineCap = "round";
    context.lineJoin = "round";
};

const trees = (context: CanvasRenderingContext2D, spots: [number, number, number][]): void => {
    for (const [x, y, radius] of spots) dot(context, x, y, radius);
};

const blocks = (context: CanvasRenderingContext2D, rectangles: [number, number, number, number][]): void => {
    for (const [x, y, width, height] of rectangles) {
        context.beginPath();
        context.roundRect(x, y, width, height, 10);
        context.fill();
    }
};

const waves = (context: CanvasRenderingContext2D, top: number, bottom: number, left: number, right: number): void => {
    for (let y = top; y < bottom; y += 44) {
        for (let x = left + ((y / 44) % 2) * 40; x < right; x += 90) line(context, x, y, x + 14, y - 6, x + 28, y);
    }
};

export interface Landmark extends Point {
    name: string;
    icon: IconName;
}

// A Hand Made Board: Lava Pools And Strips, Mud Slows
export interface Board {
    name: string;
    landmarks: Landmark[];
    mud: Zone[];
    lava: Wall[];
    scenery: (context: CanvasRenderingContext2D) => void;
}

export const boards: Board[] = [
    {
        name: "Park",
        landmarks: [
            { name: "Gate", icon: "gate", x: 220, y: 300 },
            { name: "Playground", icon: "swing", x: 230, y: 820 },
            { name: "Bandstand", icon: "bandstand", x: 720, y: 560 },
            { name: "Fountain", icon: "fountain", x: 1200, y: 330 },
            { name: "Duck Pond", icon: "duck", x: 1200, y: 800 },
            { name: "Big Oak", icon: "tree", x: 1700, y: 280 },
            { name: "Statue", icon: "statue", x: 1700, y: 800 },
        ],
        mud: [mud(380, 900, 200, 180), mud(850, 72, 220, 150), mud(1350, 900, 220, 180), mud(560, 380, 300, 100), mud(1040, 600, 320, 100), mud(1560, 420, 300, 100), mud(40, 640, 360, 90)],
        // Three Creeks Fordable At Alternate Ends, Ponds Between
        lava: [
            ...stream([[470, 72], [500, 300], [450, 560], [480, 920]], 30),
            ...stream([[960, 1080], [930, 800], [980, 520], [950, 200]], 30),
            ...stream([[1440, 72], [1470, 320], [1420, 600], [1460, 920]], 30),
            pool(220, 560, 56),
            pool(720, 820, 50),
            pool(1200, 560, 56),
            pool(1700, 560, 56),
        ],
        scenery: (context) => {
            context.save();
            faint(context, colours.good, 0.1, 0);
            trees(context, [[80, 130, 34], [360, 150, 28], [640, 140, 30], [1290, 150, 28], [1600, 140, 30], [1860, 160, 34], [70, 1010, 30], [290, 1030, 24], [1640, 1020, 26], [1860, 1000, 34]]);
            context.restore();
        },
    },
    {
        name: "Harbour",
        landmarks: [
            { name: "Fish Market", icon: "fish", x: 240, y: 230 },
            { name: "Warehouse", icon: "warehouse", x: 860, y: 220 },
            { name: "Crane", icon: "crane", x: 1480, y: 230 },
            { name: "Anchor", icon: "anchor", x: 640, y: 555 },
            { name: "Buoy", icon: "buoy", x: 320, y: 890 },
            { name: "Ship", icon: "ship", x: 1000, y: 890 },
            { name: "Lighthouse", icon: "lighthouse", x: 1680, y: 880 },
        ],
        mud: [mud(1720, 200, 180, 160), mud(1500, 450, 220, 200), mud(20, 750, 180, 160), mud(980, 450, 260, 200), mud(1220, 760, 220, 120), mud(500, 760, 220, 120)],
        lava: [
            strip(0, 380, 1720, 40),
            strip(200, 690, 1720, 40),
            pool(1180, 230, 34),
            pool(560, 230, 34),
            pool(1320, 890, 34),
            pool(660, 890, 34),
        ],
        scenery: (context) => {
            context.save();
            faint(context, colours.accent, 0.07, 0);
            context.fillRect(0, 940, 1920, 140);
            faint(context, colours.accent, 0.12, strokes.thin);
            waves(context, 980, 1080, 20, 1900);
            faint(context, colours.text, 0.05, 0);
            blocks(context, [[110, 900, 70, 180], [600, 900, 70, 180], [1100, 900, 70, 180], [1700, 900, 70, 180], [40, 100, 280, 70], [1560, 100, 300, 50]]);
            faint(context, colours.text, 0.06, strokes.thin);
            for (let x = 40; x < 1920; x += 160) line(context, x, 930, x + 60, 930);
            context.restore();
        },
    },
    {
        name: "Volcano",
        landmarks: [
            { name: "Skull Rock", icon: "skull", x: 960, y: 576 },
            { name: "Old Bridge", icon: "bridge", x: 409, y: 576 },
            { name: "Camp", icon: "tent", x: 1302, y: 576 },
            { name: "Observatory", icon: "dome", x: 200, y: 190 },
            { name: "Hot Spring", icon: "spring", x: 1720, y: 576 },
            { name: "Crystal Cave", icon: "crystal", x: 1770, y: 190 },
            { name: "Watchtower", icon: "watchtower", x: 180, y: 860 },
        ],
        mud: [mud(560, 960, 300, 110), mud(1560, 700, 220, 140), mud(820, 330, 280, 90), mud(20, 380, 160, 160)],
        // A Lava River Spiralling Out Of The Crater
        lava: stream(spiral(960, 576, 1.9, 70, 35, 1.8), 24),
        scenery: (context) => {
            context.save();
            faint(context, colours.text, 0.05, 0);
            context.beginPath();
            context.ellipse(960, 576, 120, 76, 0, 0, Math.PI * 2);
            context.fill();
            faint(context, colours.text, 0.07, 0);
            trees(context, [[90, 120, 18], [420, 110, 14], [1880, 330, 16], [1860, 1000, 22], [1620, 1030, 16], [90, 1000, 20], [330, 990, 14]]);
            context.restore();
        },
    },
    {
        name: "City",
        landmarks: [
            { name: "Bus Stop", icon: "bus", x: 150, y: 300 },
            { name: "Clock Tower", icon: "clock", x: 965, y: 330 },
            { name: "Cafe", icon: "cup", x: 1760, y: 300 },
            { name: "Bank", icon: "bank", x: 1720, y: 820 },
            { name: "Lights", icon: "lights", x: 1115, y: 800 },
            { name: "Cinema", icon: "film", x: 575, y: 820 },
            { name: "Hospital", icon: "cross", x: 210, y: 820 },
        ],
        mud: [mud(310, 380, 230, 110), mud(1120, 190, 230, 110), mud(1270, 620, 230, 110), mud(460, 950, 230, 110), mud(1640, 600, 260, 100)],
        // A Crack Across The Middle, Streets Zigzag Between Its Branches
        lava: [
            strip(0, 556, 1720, 40),
            ...[270, 810, 1350].map((x) => strip(x, 72, 40, 330)),
            ...[540, 1080, 1620].map((x) => strip(x, 226, 40, 330)),
            ...[1500, 960, 420].map((x) => strip(x, 596, 40, 330)),
            ...[1230, 690].map((x) => strip(x, 750, 40, 330)),
        ],
        scenery: (context) => {
            context.save();
            // Lane Markings Down Every Street
            faint(context, colours.text, 0.06, strokes.thin);
            for (const x of [135, 425, 695, 965, 1235, 1505, 1790]) for (let y = 96; y < 540; y += 72) line(context, x, y, x, y + 32);
            for (const x of [210, 575, 845, 1115, 1385, 1730]) for (let y = 612; y < 1060; y += 72) line(context, x, y, x, y + 32);
            context.restore();
        },
    },
];

// Seconds From Landmark To Landmark On Each Board, Made By The Search In Tests/Games/WhosDriving.ts
export const hopSeconds: number[][][] = [
    // Park
    [
        [0, 0.8937810756881793, 2.157421561344451, 3.766355800550394, 4.432322405563451, 6.302965158330687, 5.580192121906457],
        [0.89378107568818, 0, 1.414900844218998, 3.0238350834249426, 3.689801688437991, 5.560444441205223, 4.837671404780993],
        [2.1574215613444507, 1.4149008442189985, 0, 1.566245309214647, 2.2322119142277015, 4.102854666994917, 3.380081630570699],
        [3.766355800550392, 3.0238350834249434, 1.566245309214648, 0, 0.8323801270935457, 2.527057512778824, 1.804284476354605],
        [4.432322405563454, 3.689801688437998, 2.232211914227702, 0.8323801270935453, 0, 1.8862453092146483, 1.1634722727904268],
        [6.302965158330687, 5.560444441205226, 4.102854666994923, 2.527057512778824, 1.8862453092146487, 0, 0.874172747087744],
        [5.580192121906456, 4.837671404780995, 3.3800816305706993, 1.8042844763546046, 1.1634722727904268, 0.8741727470877442, 0],
    ],
    // Harbour
    [
        [0, 0.8519884556939815, 1.7339492885540269, 3.9228282820920857, 5.14467614775417, 6.175684187018143, 7.158541329875297],
        [0.8519884556939815, 0, 0.8748455985511244, 3.06372459208919, 4.285572457751259, 5.316580497015232, 6.299437639872386],
        [1.7339492885540269, 0.8748455985511244, 0, 2.162828282092096, 3.3846761477541625, 4.415684187018124, 5.398541329875279],
        [3.922828282092084, 3.0637245920891893, 2.1628282820920965, 0, 1.1389907228049303, 2.169998762068888, 3.152855904926025],
        [5.144676147754172, 4.285572457751261, 3.3846761477541625, 1.1389907228049312, 0, 0.9528847656910809, 1.9357419085482261],
        [6.175684187018139, 5.316580497015228, 4.415684187018118, 2.1699987620688885, 0.9528847656910809, 0, 0.9757419085482238],
        [7.1585413298752965, 6.2994376398723855, 5.398541329875275, 3.1528559049260285, 1.9357419085482261, 0.9757419085482238, 0],
    ],
    // Volcano
    [
        [0, 1.5977579870761422, 0.4539492885540245, 6.975290039756354, 3.4896334755721443, 3.4540597798897643, 5.904786639089924],
        [1.5977579870761422, 0, 1.4054331056504714, 5.617923724079773, 2.1322671598955756, 2.0966934642131982, 4.547420323413343],
        [0.4539492885540245, 1.4054331056504714, 0, 6.782965158330683, 3.2973085941464757, 3.261734898464094, 5.7124617576642525],
        [6.975290039756373, 5.6179237240797795, 6.7829651583307, 0, 3.6992694270065196, 4.258933001274832, 1.121540300695432],
        [3.489633475572146, 2.132267159895576, 3.2973085941464766, 3.699269427006521, 0, 0.5169746442770121, 2.6287660263400983],
        [3.454059779889768, 2.096693464213198, 3.2617348984640984, 4.258933001274835, 0.5169746442770121, 0, 3.1884296006084067],
        [5.904786639089934, 4.547420323413341, 5.712461757664261, 1.1215403006954316, 2.628766026340101, 3.188429600608408, 0],
    ],
    // City
    [
        [0, 1.6570010291798387, 3.5340020583596736, 4.457755511213914, 5.627670166849894, 6.746324463923148, 7.486547922456876],
        [1.6570010291798387, 0, 1.7941438863226962, 2.7178973391769365, 3.887811994812901, 5.006466291886155, 5.746689750419883],
        [3.534002058359674, 1.7941438863226962, 0, 0.8598317871341551, 2.0297464427701213, 3.148400739843358, 3.8886241983770757],
        [4.457755511213921, 2.7178973391769388, 0.859831787134156, 0, 1.1138363213560538, 2.232490618429293, 2.9727140769630105],
        [5.627670166849899, 3.8878119948128997, 2.029746442770122, 1.1138363213560538, 0, 1.0491865585047124, 1.7894100170384317],
        [6.746324463923145, 5.006466291886145, 3.1484007398433587, 2.2324906184292934, 1.0491865585047124, 0, 0.6573663156765764],
        [7.486547922456874, 5.746689750419875, 3.888624198377076, 2.972714076963011, 1.7894100170384322, 0.6573663156765767, 0],
    ],
];
