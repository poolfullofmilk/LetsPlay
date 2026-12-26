import type { Frame, Rgba, Vec } from "./Mould.ts";
import { Mould, packed, rgbaOf, still } from "./Mould.ts";
import { landDeep, rimDeep } from "./Focus.ts";
import { bladeFragment, bladeVertex, castFragment, castsAtOnce, castVertex, endFragment, groundFragment, keysAtOnce, lampsAtOnce, lightFragment, mirrorFragment, reliefBy, reliefFragment, solidFragment, solidVertex, touchesAtOnce, washFragment, wetBy, wetFragment, wholeVertex, windowHigh } from "./Shaders.ts";

type Matrix = readonly number[];

export interface Lamp {
    spot: Vec;
    reach: number;
    colour: string;
    power: number;
}

export interface Copy {
    frame: Frame;
    tint: string;
    other: string;
    seed: number;
}

export interface Scene {
    loose: Mould;
    copies: Map<Mould, Copy[]>;
    lamps: Lamp[];
    low: Vec;
    high: Vec;
    blades: number;
    paint: OffscreenCanvas | null;
    dense: number;
    printed: number;
}

export interface Camera {
    matrix: Matrix;
    eye: readonly [x: number, y: number, z: number, near: number];
    focus?: number;
}

export interface Mood {
    lamp: Vec;
    spread: number;
    dome: Vec;
    tint: Vec;
    front: number;
    exposure: number;
    contrast: number;
    richness: number;
    pool: Rgba;
    window: Rgba;
    wet: number;
    flame: number;
    pale: number;
    veil: Rgba;
    panes: Vec;
}

export const mood: Mood = { lamp: [-0.58, -0.26, 0.77], spread: 0.13, dome: [0.36, 0.4, 0.48], tint: [1, 1, 1], front: 3, exposure: 1.08, contrast: 1.08, richness: 1.02, pool: [820, 420, 1250, 0.3], window: [0, 0, 0, 0], panes: [2, 2, 0.44], wet: 0, flame: 1, pale: 0, veil: [0, 0, 0, 0] };

export const rise = 0.75;
export const lean = Math.cos(Math.atan(rise));
const tilt = Math.sin(Math.atan(rise));

export const boardCamera = (left: number, top: number, wide: number, high: number, low: Vec, far: Vec): Camera => {
    const least = (low[1] - 20) * tilt + low[2] * lean;
    const most = (far[1] + 20) * tilt + far[2] * lean;
    const deep = most - least;
    return {
        matrix: [2 / wide, 0, 0, (-2 * left) / wide - 1, 0, -2 / high, (2 * rise) / high, 1 + (2 * top) / high, 0, (-2 * tilt) / deep, (-2 * lean) / deep, 1 + (2 * least) / deep, 0, 0, 0, 1],
        eye: [0, tilt, lean, 0],
    };
};

export const frontCamera = (eye: Vec, middle: Vec, wide: number, high: number, far: number, near: number, deep: number): Camera => {
    const minus = (one: Vec, other: Vec): Vec => [one[0] - other[0], one[1] - other[1], one[2] - other[2]];
    const unit = (way: Vec): Vec => {
        const long = Math.hypot(...way);
        return [way[0] / long, way[1] / long, way[2] / long];
    };
    const dot = (one: Vec, other: Vec) => one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
    const back = unit(minus(eye, middle));
    const right = unit([back[1], -back[0], 0]);
    const up: Vec = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
    const upward: Vec = up[2] < 0 ? [-up[0], -up[1], -up[2]] : up;
    const [scaleX, scaleY] = [(2 * far) / wide, (2 * far) / high];
    const [a, b] = [(deep + near) / (deep - near), (-2 * deep * near) / (deep - near)];
    return {
        matrix: [scaleX * right[0], scaleX * right[1], scaleX * right[2], -scaleX * dot(right, eye), scaleY * upward[0], scaleY * upward[1], scaleY * upward[2], -scaleY * dot(upward, eye), -a * back[0], -a * back[1], -a * back[2], a * dot(back, eye) + b, -back[0], -back[1], -back[2], dot(back, eye)],
        eye: [...eye, 1],
    };
};

const inverse = (m: Matrix): number[] => {
    const wide = Array.from({ length: 4 }, (_, row) => [...m.slice(row * 4, row * 4 + 4), ...[0, 1, 2, 3].map((column) => Number(column === row))]);
    for (let column = 0; column < 4; column++) {
        let best = column;
        for (let row = column; row < 4; row++) if (Math.abs(wide[row][column]) > Math.abs(wide[best][column])) best = row;
        [wide[column], wide[best]] = [wide[best], wide[column]];
        const lead = wide[column][column];
        wide[column] = wide[column].map((value) => value / lead);
        for (let row = 0; row < 4; row++) {
            if (row === column) continue;
            const share = wide[row][column];
            wide[row] = wide[row].map((value, place) => value - share * wide[column][place]);
        }
    }
    return wide.flatMap((row) => row.slice(4));
};

export type Shot = readonly [scene: Scene, camera: Camera, wide: number, high: number, rounds: number, style: Mood, part?: Rgba, sharp?: Rgba | null];

interface Pass {
    name: string;
    weights: readonly number[];
    draw?: (from: number, to: number) => void;
    each?: number;
    develop?: () => ImageBitmap;
}

const blur = 4.5;
const lensGrown = 1.6;
const skyClear = 0.7;
const castSize = 2048;
const domeSize = castSize / 2;
const domesAtOnce = castsAtOnce - keysAtOnce;
const smallest = 700000;
const copyFloats = 15;
const cornersHeld = 3e5;
const load = 1 << 20;
const roomAside = 340;
const loadEach = 0.8;
const callEnds = 90000;
const callWeight = 2000;
const strip = 16;
const sliceMost = 3;
const draftFrom = 5;
const draftAfter = 250;
const hopeless = 1500;
export const unfit = "This card is not fit for toys";

interface Program {
    program: WebGLProgram;
    at: (name: string) => WebGLUniformLocation | null;
}

interface Held {
    corners: WebGLVertexArrayObject;
    ends: number;
    copies: WebGLBuffer;
    buffers: WebGLBuffer[];
}

const openStage = () => {
    if (typeof OffscreenCanvas === "undefined") return null;
    const canvas = new OffscreenCanvas(16, 16);
    const context = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    if (!context?.getExtension("EXT_color_buffer_float") || !context.getExtension("EXT_float_blend")) return null;
    const gl: WebGL2RenderingContext = context;
    const named = gl.getExtension("WEBGL_debug_renderer_info");
    const card = named ? String(gl.getParameter(named.UNMASKED_RENDERER_WEBGL)) : "";
    if (/SwiftShader|Basic Render/.test(card)) return null;
    canvas.addEventListener("webglcontextlost", () => (opened = undefined));
    const timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    const apart: { COMPLETION_STATUS_KHR: number } | null = gl.getExtension("KHR_parallel_shader_compile");

    const sources = { solid: [solidVertex, solidFragment], blade: [bladeVertex, bladeFragment], cast: [castVertex, castFragment], ground: [wholeVertex, groundFragment], light: [wholeVertex, lightFragment], mirror: [wholeVertex, mirrorFragment], wash: [wholeVertex, washFragment], wet: [wholeVertex, wetFragment], relief: [wholeVertex, reliefFragment], end: [wholeVertex, endFragment] } as const;
    const shaders = Object.entries(sources).map(([name, [vertex, fragment]]) => {
        const program = gl.createProgram();
        for (const [kind, source] of [
            [gl.VERTEX_SHADER, vertex],
            [gl.FRAGMENT_SHADER, fragment],
        ] as const) {
            const shader = gl.createShader(kind)!;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        return [name, program] as const;
    });
    let areLinked = !apart;
    const isLinked = () => (areLinked ||= shaders.every(([, program]) => gl.getProgramParameter(program, apart!.COMPLETION_STATUS_KHR)));
    const check = () => {
        for (const [name, program] of shaders) if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`${unfit}: ${name} ${gl.getProgramInfoLog(program)} ${gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader)).join(" ")}`);
    };
    const programs = Object.fromEntries(
        shaders.map(([name, program]): [string, Program] => {
            const places = new Map<string, WebGLUniformLocation | null>();
            return [name, { program, at: (place) => (places.has(place) ? places.get(place)! : (places.set(place, gl.getUniformLocation(program, place)), places.get(place)!)) }];
        }),
    ) as { [name in keyof typeof sources]: Program };

    const texture = (unit: number, target: number, filter: number, wrap: number = gl.CLAMP_TO_EDGE) => {
        const made = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(target, made);
        for (const [name, value] of [
            [gl.TEXTURE_MIN_FILTER, filter],
            [gl.TEXTURE_MAG_FILTER, filter],
            [gl.TEXTURE_WRAP_S, wrap],
            [gl.TEXTURE_WRAP_T, wrap],
            [gl.TEXTURE_WRAP_R, wrap],
        ]) gl.texParameteri(target, name, value);
        return made;
    };
    const frameOf = (colour: WebGLTexture | null, depth: WebGLTexture | WebGLRenderbuffer | null, layer = -1) => {
        const made = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, made);
        if (layer >= 0) {
            if (colour) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, colour, 0, layer);
            gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, depth as WebGLTexture, 0, layer);
        } else {
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
            if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth as WebGLRenderbuffer);
        }
        return made;
    };
    const units = { noise: 0, gate: 1, casts: 2, tones: 3, ground: 4, plan: 5, sum: 6, paint: 7, shades: 8, mirror: 9 };

    texture(units.noise, gl.TEXTURE_3D, gl.LINEAR, gl.REPEAT);
    const cells = 32;
    let chance = 7;
    const values = Float32Array.from({ length: cells ** 3 }, () => (chance = (Math.imul(chance, 1664525) + 1013904223) >>> 0) / 4294967296);
    const valueAt = (x: number, y: number, z: number) => values[((z & 31) * 32 + (y & 31)) * 32 + (x & 31)];
    const slopes = new Uint8Array(cells ** 3 * 4);
    for (let z = 0, at = 0; z < cells; z++)
        for (let y = 0; y < cells; y++)
            for (let x = 0; x < cells; x++) {
                slopes[at++] = (valueAt(x + 1, y, z) - valueAt(x - 1, y, z) + 1) * 127.5;
                slopes[at++] = (valueAt(x, y + 1, z) - valueAt(x, y - 1, z) + 1) * 127.5;
                slopes[at++] = (valueAt(x, y, z + 1) - valueAt(x, y, z - 1) + 1) * 127.5;
                slopes[at++] = valueAt(x, y, z) * 255;
            }
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, cells, cells, cells, 0, gl.RGBA, gl.UNSIGNED_BYTE, slopes);

    const depthsOf = (unit: number, size: number, count: number) => {
        const made = texture(unit, gl.TEXTURE_2D_ARRAY, gl.LINEAR);
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, size, size, count);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
        return made;
    };
    let castMaps: WebGLTexture[] = [];
    let castFrames: WebGLFramebuffer[] = [];
    const layCasts = () => {
        const [casts, shades] = [depthsOf(units.casts, castSize, keysAtOnce), depthsOf(units.shades, domeSize, domesAtOnce)];
        const tones = texture(units.tones, gl.TEXTURE_2D_ARRAY, gl.LINEAR);
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, domeSize, domeSize, domesAtOnce);
        castMaps = [casts, shades, tones];
        castFrames = Array.from({ length: castsAtOnce }, (_, layer) => (layer < keysAtOnce ? frameOf(null, casts, layer) : frameOf(tones, shades, layer - keysAtOnce)));
    };

    interface Target {
        wide: number;
        high: number;
        frame: WebGLFramebuffer;
        texture: WebGLTexture;
        depth: WebGLRenderbuffer | null;
    }
    const targetOf = (unit: number, wide: number, high: number, format: number, deep: boolean, filter: number = gl.NEAREST, levels = 1): Target => {
        const made = texture(unit, gl.TEXTURE_2D, filter);
        if (levels > 1) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texStorage2D(gl.TEXTURE_2D, levels, format, wide, high);
        const depth = deep ? gl.createRenderbuffer() : null;
        if (depth) {
            gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
            gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, wide, high);
        }
        return { wide, high, frame: frameOf(made, depth), texture: made, depth };
    };
    const drop = (target: Target | null) => {
        if (!target) return;
        gl.deleteFramebuffer(target.frame);
        gl.deleteTexture(target.texture);
        gl.deleteRenderbuffer(target.depth);
    };
    let gate: Target | null = null;
    let sum: Target | null = null;
    let mirror: Target | null = null;
    let relief: () => ImageBitmap;
    let wet: () => ImageBitmap;
    const belows = new Map<number, { plan: Target; ground: Target }>();
    let paintMap: WebGLTexture | null = null;
    const rest = () => {
        for (const target of [gate, sum, mirror, ...[...belows.values()].flatMap(({ plan, ground }) => [plan, ground])]) drop(target);
        gate = sum = mirror = null;
        belows.clear();
        castFrames.forEach((frame) => gl.deleteFramebuffer(frame));
        [...castMaps, paintMap].forEach((map) => gl.deleteTexture(map));
        castFrames = [];
        castMaps = [];
        paintMap = null;
        for (const mould of held.keys()) release(mould);
        Object.assign(canvas, { width: 1, height: 1 });
        gl.flush();
    };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const held = new Map<Mould, Held>();
    const fill = (buffer: WebGLBuffer, words: Float32Array | Uint32Array) =>
        Array.from({ length: Math.ceil(words.byteLength / load) }, (_, part) => () => {
            gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer);
            gl.bufferSubData(gl.COPY_WRITE_BUFFER, part * load, words, (part * load) / 4, Math.min(load / 4, words.length - (part * load) / 4));
        });
    const hold = (mould: Mould): (() => void)[] => {
        if (held.has(mould)) return [];
        const corners = gl.createVertexArray();
        gl.bindVertexArray(corners);
        const [spots, faces, copies] = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()];
        const [floats, ends] = [mould.floats.subarray(0, mould.corners * 6), mould.faces.subarray(0, mould.ends)];
        gl.bindBuffer(gl.ARRAY_BUFFER, spots);
        gl.bufferData(gl.ARRAY_BUFFER, floats.byteLength, gl.STATIC_DRAW);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16);
        gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 24, 20);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ends.byteLength, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, copies);
        const wide = copyFloats * 4;
        for (let row = 0; row < 3; row++) gl.vertexAttribPointer(4 + row, 4, gl.FLOAT, false, wide, row * 16);
        gl.vertexAttribPointer(7, 4, gl.UNSIGNED_BYTE, true, wide, 48);
        gl.vertexAttribPointer(8, 4, gl.UNSIGNED_BYTE, true, wide, 52);
        gl.vertexAttribPointer(9, 1, gl.FLOAT, false, wide, 56);
        for (let place = 0; place < 10; place++) gl.enableVertexAttribArray(place);
        for (let place = 4; place < 10; place++) gl.vertexAttribDivisor(place, 1);
        gl.bindVertexArray(null);
        held.set(mould, { corners, ends: mould.ends, copies, buffers: [spots, faces, copies] });
        return [...fill(spots, floats), ...fill(faces, ends)];
    };
    const release = (mould: Mould) => {
        const known = held.get(mould);
        if (!known) return;
        for (const buffer of known.buffers) gl.deleteBuffer(buffer);
        gl.deleteVertexArray(known.corners);
        held.delete(mould);
    };
    const makeRoom = (needed: ReadonlySet<Mould>) => {
        let size = [...held.keys()].reduce((sum, { corners }) => sum + corners, 0);
        for (const mould of held.keys()) {
            if (size <= cornersHeld) break;
            if (needed.has(mould)) continue;
            size -= mould.corners;
            release(mould);
        }
    };
    const nothing = gl.createVertexArray();

    const use = ({ program }: Program) => gl.useProgram(program);
    const whole = () => {
        gl.bindVertexArray(nothing);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const lightsOf = (rounds: number, { lamp, spread, dome, tint, front }: Mood) => {
        const unit = ([x, y, z]: Vec): Vec => {
            const far = Math.hypot(x, y, z);
            return [x / far, y / far, z / far];
        };
        const [keys, domes] = [keysAtOnce, domesAtOnce];
        const [keyCount, domeCount] = [keys * rounds, domes * rounds];
        const golden = 2.39996323;
        const round = (way: Vec): readonly [aside: Vec, above: Vec] => {
            const aside = unit([way[1], -way[0], 0]);
            return [aside, [aside[1] * way[2], -aside[0] * way[2], aside[0] * way[1] - aside[1] * way[0]]];
        };
        const towards = (way: Vec, along: number, across: number, up: number): Vec => {
            const [aside, above] = round(way);
            return [0, 1, 2].map((axis) => way[axis] * along + aside[axis] * across + above[axis] * up) as unknown as Vec;
        };
        const main = unit(lamp);
        const keyWays = Array.from({ length: keyCount }, (_, index): Vec => {
            const [reach, turn] = [Math.sqrt((index + 0.5) / keyCount) * spread, index * golden];
            return unit(towards(main, 1, Math.cos(turn) * reach, Math.sin(turn) * reach));
        });
        const window = unit([-0.5, 0.75, 0.42]);
        const facingOf = (x: number, y: number, z: number) => Math.max(0, x * window[0] + y * window[1] + z * window[2]) ** 3;
        const evens = domeCount >> 1;
        const domeWays = Array.from({ length: domeCount }, (_, index) => {
            const isEven = index < evens;
            const [share, turn] = [isEven ? (index + 0.5) / evens : (index - evens + 0.5) / (domeCount - evens), index * golden];
            const near = isEven ? 0.05 + 0.95 * share : share ** 0.25;
            const flat = Math.sqrt(1 - near * near);
            const [across, over] = [Math.cos(turn) * flat, Math.sin(turn) * flat];
            const [x, y, z] = isEven ? [across, over, near] : towards(window, near, across, over);
            const up = Math.max(0.05, Math.abs(z));
            const way: Vec = [x, y, up];
            const facing = facingOf(x, y, up) * front;
            const weight = 1 / (1 + 4 * (facingOf(x, y, up) + facingOf(x, y, -up)));
            const high = up * up * (3 - 2 * up);
            const shine: Vec = [(0.8 + 0.1 * high + facing * 1.08) * weight, (0.78 + 0.22 * high + facing) * weight, (0.78 + 0.46 * high + facing * 0.88) * weight];
            return { way, shine, weight };
        });
        const got = domeWays.reduce((total, { way, shine }) => total.map((part, channel) => part + shine[channel] * way[2]), [0, 0, 0]);
        const upness = domeWays.reduce((total, { way, weight }) => total + way[2] * weight, 0);
        const stride = [5, 7, 3, 1].find((step) => rounds % step)!;
        return Array.from({ length: rounds }, (_, turn) => {
            const round = (turn * stride) % rounds;
            const ways: Vec[] = [];
            const shines: number[] = [];
            for (let key = 0; key < keys; key++) {
                const way = keyWays[round * keys + key];
                ways.push(way);
                shines.push(...dome.map((part, channel) => ((1 - part) / main[2] / keys) * tint[channel]), 0);
            }
            for (let place = 0; place < domes; place++) {
                const { way, shine, weight } = domeWays[round + place * rounds];
                ways.push(way);
                shines.push(...shine.map((part, channel) => (part * dome[channel] * tint[channel] * rounds) / got[channel]), ((0.5 * 0.4 * rounds) / upness) * 1.6 * weight);
            }
            const touches = Array.from({ length: touchesAtOnce }, (_, place) => {
                const index = round + place * rounds;
                const share = (index + 0.5) / (rounds * touchesAtOnce);
                return [Math.cos(index * golden), Math.sin(index * golden), 0.8 + 30 * share, 1.5 * (1 - share * share)];
            });
            return { ways, shines, touches: touches.flat() };
        });
    };

    const castOf = (way: Vec, low: Vec, high: Vec, across: number, eye: Camera["eye"]) => {
        const dot = (one: Vec, other: Vec) => one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
        const lead = eye[3] ? -way[1] : way[1];
        const long = Math.sqrt(1 - lead * lead);
        const v: Vec = [(-lead * way[0]) / long, ((eye[3] ? -1 : 1) - lead * way[1]) / long, (-lead * way[2]) / long];
        const u: Vec = [v[1] * way[2] - v[2] * way[1], v[2] * way[0] - v[0] * way[2], v[0] * way[1] - v[1] * way[0]];
        const small = eye[3] ? (eye[1] - high[1]) / (eye[1] - low[1]) : 1;
        const spots = Array.from({ length: 8 }, (_, corner): Vec => {
            const [x, isNear] = [(corner & 1 ? high : low)[0], corner & 2];
            return [eye[3] && isNear ? eye[0] + (x - eye[0]) * small + (corner & 1 ? 1 : -1) * roomAside : x, (isNear ? high : low)[1], (corner & 4 ? high : low)[2]];
        });
        const ranged = (values: readonly number[]) => [(Math.min(...values) + Math.max(...values)) / 2, (Math.max(...values) - Math.min(...values)) / 2 + 1];
        const [middleV, halfV] = ranged(spots.map((spot) => dot(v, spot)));
        const [middleZ, halfZ] = ranged(spots.map((spot) => dot(way, spot)));
        const grown = eye[3] ? Math.min(2.6, 1 / small) : 1;
        const farAt = (spot: Vec) => 1 + (grown - 1) * ((dot(v, spot) - middleV) / halfV / 2 + 0.5);
        const [middleU, halfU] = ranged(spots.map((spot) => dot(u, spot) / farAt(spot)));
        const far = [...v.map((part) => ((grown - 1) * part) / halfV / 2), 1 + (grown - 1) * (0.5 - middleV / halfV / 2)];
        const acrossRow = [...u, 0].map((part, place) => (part - middleU * far[place]) / halfU);
        const downRow = [...v.map((part) => ((grown + 1) * part) / halfV / 2), (grown + 1) * (0.5 - middleV / halfV / 2) - 1];
        return { matrix: [...acrossRow, ...downRow, ...way.map((part) => -part / halfZ), middleZ / halfZ, ...far], texel: (halfU + halfV / grown) / across };
    };

    function* passesOf([scene, camera, wide, high, rounds, style, [left, top, right, bottom] = [0, 0, 1, 1], sharp]: Shot): Generator<Pass, () => ImageBitmap> {
        const m = camera.matrix;
        const [focus, soft] = [camera.focus ?? m[15], sharp ? ((camera.eye[3] ? lensGrown : 1) * blur * wide) / (right - left) : 0];
        const isBig = wide * high > smallest;
        if (!castFrames.length) layCasts();
        if (canvas.width !== wide || canvas.height !== high) Object.assign(canvas, { width: wide, height: high });
        if (!gate || gate.wide < wide || gate.high < high) {
            const [roomy, tallest] = [Math.max(wide, gate?.wide ?? 0), Math.max(high, gate?.high ?? 0)];
            [gate, sum, mirror].forEach(drop);
            mirror = null;
            gate = targetOf(units.gate, roomy, tallest, gl.RGBA32UI, true);
            sum = targetOf(units.sum, roomy, tallest, gl.RGBA32F, false);
        }
        const [planned, tall] = isBig ? [1024, 576] : [256, 256];
        let below = belows.get(planned);
        if (!below) belows.set(planned, (below = { plan: targetOf(units.plan, planned, tall, gl.RGBA32UI, true), ground: targetOf(units.ground, planned, tall, gl.RGBA8, false, gl.LINEAR, Math.log2(planned) - 3) }));
        const { plan, ground } = below;
        for (const [unit, target] of [
            [units.gate, gate],
            [units.sum, sum!],
            [units.plan, plan],
            [units.ground, ground],
        ] as const) {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, target.texture);
        }

        const groups = [{ mould: scene.loose, copies: [{ frame: still, tint: "#ffffff", other: "#ffffff", seed: 0 }] as Copy[] }, ...[...scene.copies].map(([mould, copies]) => ({ mould, copies }))].filter(({ mould, copies }) => mould.ends && copies.length);
        makeRoom(new Set(groups.map(({ mould }) => mould)));
        const loads = groups.flatMap(({ mould }) => hold(mould));
        yield { name: "load", weights: loads.map(() => 1), each: loadEach, draw: (from, to) => loads.slice(from, to).forEach((send) => send()) };
        const calls = groups.flatMap(({ mould, copies }) => {
            const floats = new Float32Array(copies.length * copyFloats);
            const words = new Uint32Array(floats.buffer);
            copies.forEach(({ frame, tint, other, seed }, index) => {
                const at = index * copyFloats;
                floats.set(frame, at);
                words[at + 12] = packed(rgbaOf(tint), 255);
                words[at + 13] = packed(rgbaOf(other), 255);
                floats[at + 14] = seed;
            });
            const { copies: buffer, corners, ends } = held.get(mould)!;
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STATIC_DRAW);
            const most = Math.max(300, Math.floor(callEnds / copies.length / 3) * 3);
            const printed = mould === scene.loose ? scene.printed : 0;
            return [[0, printed], [printed, ends]].flatMap(([from, to]) => Array.from({ length: Math.ceil((to - from) / most) }, (_, part) => ({ corners, first: from + part * most, ends: Math.min(most, to - from - part * most), count: copies.length, isPainted: to === printed })));
        });
        const all = (name: string, painted: WebGLUniformLocation | null = null): Pass => ({
            name,
            weights: calls.map(({ ends, count }) => (ends * count) / 3 + callWeight),
            draw: (from, to) => {
                for (const { corners, first, ends, count, isPainted } of calls.slice(from, to)) {
                    if (painted) gl.uniform4f(painted, scene.dense / (scene.paint?.width ?? 1), scene.dense / (scene.paint?.height ?? 1), 0, isPainted ? rise : 0);
                    gl.bindVertexArray(corners);
                    gl.drawElementsInstanced(gl.TRIANGLES, ends, gl.UNSIGNED_INT, first * 4, count);
                }
            },
        });
        const aim = ({ frame, wide: across, high: down }: Pick<Target, "frame" | "wide" | "high">) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
            gl.viewport(0, 0, across, down);
            gl.scissor(0, 0, across, down);
        };
        const [seen, added] = [gate, sum!].map(({ frame }) => ({ frame, wide, high }));
        const isWet = groups.some(({ mould }) => mould.isWet);
        let view = camera.matrix;
        const { low, high: far } = scene;
        const land = [low[0], low[1], far[0] - low[0], far[1] - low[1]] as const;
        const { solid, blade, cast, light, end } = programs;
        const develop = (count: number) => () => {
            gl.disable(gl.BLEND);
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.SCISSOR_TEST);
            use(end);
            const endless = m[9] / m[13];
            const steep = (m[11] - endless * m[15]) / focus;
            gl.uniform1i(end.at("sum"), units.sum);
            gl.uniform1i(end.at("gate"), units.gate);
            gl.uniform1f(end.at("rounds"), count);
            gl.uniform4f(end.at("grade"), style.exposure, style.contrast, style.richness, soft);
            gl.uniform2f(end.at("focus"), camera.eye[3] ? Math.abs(1 / steep) : 0, endless + steep);
            gl.uniform4f(end.at("part"), left, bottom, (right - left) / wide, (top - bottom) / high);
            if (sharp) gl.uniform4fv(end.at("sharp"), sharp);
            gl.uniform2i(end.at("size"), wide, high);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, wide, high);
            whole();
            return canvas.transferToImageBitmap();
        };
        relief = () => {
            const own = programs.relief;
            Object.assign(canvas, { width: Math.ceil(wide / reliefBy), height: Math.ceil(high / reliefBy) });
            for (const state of [gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST]) gl.disable(state);
            use(own);
            gl.uniform1i(own.at("gate"), units.gate);
            gl.uniform1i(own.at("sum"), units.sum);
            gl.uniform1f(own.at("exposure"), style.exposure);
            gl.uniformMatrix4fv(own.at("back"), true, inverse(camera.matrix));
            gl.uniform4fv(own.at("eye"), camera.eye);
            gl.uniform2i(own.at("size"), wide, high);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            whole();
            return canvas.transferToImageBitmap();
        };
        wet = () => {
            Object.assign(canvas, { width: Math.ceil(wide / wetBy), height: Math.ceil(high / wetBy) });
            for (const state of [gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST]) gl.disable(state);
            use(programs.wet);
            gl.uniform1i(programs.wet.at("gate"), units.gate);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            whole();
            return canvas.transferToImageBitmap();
        };

        gl.enable(gl.SCISSOR_TEST);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        use(solid);
        gl.uniform1i(solid.at("noise"), units.noise);
        const clear = camera.eye[3] ? [-1e5, 0, 1e5, 1e5] : (sharp ?? [-1e5, -1e5, 1e5, 1e5]);
        gl.uniform1f(solid.at("wet"), style.wet);
        gl.uniform4fv(solid.at("clear"), clear);
        gl.uniform1i(solid.at("paint"), units.paint);
        const { paint } = scene;
        if (paint)
            yield {
                name: "paint",
                weights: [1],
                each: sliceMost,
                draw: () => {
                    paintMap ??= texture(units.paint, gl.TEXTURE_2D, gl.LINEAR);
                    gl.activeTexture(gl.TEXTURE0 + units.paint);
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paint);
                },
            };
        gl.uniform4f(solid.at("eye"), 0, 0, 1, 0);
        gl.uniform3f(solid.at("calm"), 0, 0, 0);
        const deep = far[2] - low[2] + 20;
        const over = [2 / land[2], 0, 0, (-2 * land[0]) / land[2] - 1, 0, 2 / land[3], 0, (-2 * land[1]) / land[3] - 1, 0, 0, -2 / deep, 1 + (2 * (low[2] - 10)) / deep, 0, 0, 0, 1];
        gl.uniformMatrix4fv(solid.at("view"), true, over);
        aim(plan);
        gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0]);
        gl.clearBufferfv(gl.DEPTH, 0, [1]);
        yield all("plan", solid.at("painted"));
        gl.disable(gl.DEPTH_TEST);
        use(programs.ground);
        gl.uniform1i(programs.ground.at("plan"), units.plan);
        aim(ground);
        whole();
        gl.activeTexture(gl.TEXTURE0 + units.ground);
        gl.generateMipmap(gl.TEXTURE_2D);

        use(solid);
        gl.uniform4fv(solid.at("eye"), camera.eye);
        const cell = scene.blades * 0.87;
        const columns = Math.ceil(land[2] / cell) + 1;
        const blades = scene.blades ? columns * (Math.ceil(land[3] / cell) + 1) : 0;
        if (blades) {
            use(blade);
            gl.uniform1i(blade.at("noise"), units.noise);
            gl.uniform1i(blade.at("plan"), units.plan);
            gl.uniform4fv(blade.at("land"), land);
            gl.uniform4f(blade.at("field"), columns, Math.floor(land[0] / cell), Math.floor(land[1] / cell), cell);
            gl.uniform4f(blade.at("blade"), scene.blades, scene.blades * 0.25, deep, 10 - low[2]);
        }
        use(light);
        for (const name of ["gate", "casts", "shades", "tones", "ground"] as const) gl.uniform1i(light.at(name), units[name]);
        gl.uniform4fv(light.at("eye"), camera.eye);
        gl.uniform4fv(light.at("land"), land);
        gl.uniform2f(light.at("heap"), deep, 10 - low[2]);
        gl.uniform4fv(light.at("pool"), style.pool);
        gl.uniform4f(light.at("pale"), ...style.tint, style.pale);
        gl.uniform4fv(light.at("veil"), style.veil);
        gl.uniform4fv(light.at("clear"), clear);
        gl.uniform1f(light.at("thick"), camera.eye[3] ? landDeep : rimDeep);
        gl.uniform1i(light.at("noise"), units.noise);
        const [paneX, paneY, paneWide, paneHigh] = style.window;
        gl.uniform4f(light.at("window"), paneX + (style.lamp[0] / style.lamp[2]) * windowHigh, paneY + (style.lamp[1] / style.lamp[2]) * windowHigh, paneWide, paneHigh);
        gl.uniform3fv(light.at("panes"), style.panes);
        gl.uniform2f(light.at("size"), wide, high);
        gl.uniform1f(light.at("fine"), (camera.matrix[0] * wide) / 2);
        gl.uniform1f(light.at("exposure"), style.exposure);
        const span = Math.hypot(far[0] - low[0], far[1] - low[1]);
        const thrown = Math.min(castSize, Math.max(256, Math.ceil((span * wide) / (camera.eye[3] ? castSize : 2 / camera.matrix[0]) / 256) * 256));
        const across = Array.from({ length: castsAtOnce }, (_, layer) => (layer < keysAtOnce ? thrown : Math.max(256, thrown / 2)));
        gl.uniform1fv(light.at("share"), across.map((one, layer) => one / (layer < keysAtOnce ? castSize : domeSize)));
        const lamps = scene.lamps.slice(0, lampsAtOnce);
        const empty = Array.from({ length: lampsAtOnce - lamps.length }, () => [0, 0, 0, 0]).flat();
        gl.uniform4fv(light.at("lamp"), [...lamps.flatMap(({ spot, reach }) => [...spot, reach]), ...empty]);
        gl.uniform4fv(light.at("glow"), [...lamps.flatMap(({ colour, power }) => [...rgbaOf(colour).slice(0, 3).map((part) => part ** 2.2 * power * style.flame), 0]), ...empty]);

        aim(added);
        gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
        for (const [round, { ways, shines, touches }] of lightsOf(rounds, style).entries()) {
            const [shiftX, shiftY] = [(((0.5 + (round + 1) * 0.7548776662) % 1) * 1.1 - 0.55) * (2 / wide), (((0.5 + (round + 1) * 0.569840291) % 1) * 1.1 - 0.55) * (2 / high)];
            const lens = 1.2 * soft * Math.sqrt((round + 0.5) / rounds);
            const [lensX, lensY] = [(Math.cos(round * 2.4) * lens) / wide, (Math.sin(round * 2.4) * lens) / high];
            const leant = m.map((part, place) => (place < 4 ? part + (shiftX + lensX) * m[12 + place] : place < 8 ? part + (shiftY + lensY) * m[8 + place] : part));
            leant[3] -= lensX * focus;
            leant[7] -= lensY * focus;
            view = leant;
            gl.enable(gl.SCISSOR_TEST);
            gl.enable(gl.DEPTH_TEST);
            gl.disable(gl.BLEND);
            aim(seen);
            gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0]);
            gl.clearBufferfv(gl.DEPTH, 0, [1]);
            use(solid);
            gl.uniformMatrix4fv(solid.at("view"), true, view);
            gl.uniform3f(solid.at("calm"), lensX * skyClear, lensY * skyClear, focus);
            yield all("gate", solid.at("painted"));
            if (blades) {
                use(blade);
                gl.uniformMatrix4fv(blade.at("view"), true, view);
                gl.bindVertexArray(nothing);
                yield { name: "blades", weights: [blades], draw: () => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, blades) };
            }
            const found = ways.map((way, layer) => castOf(way, low, far, across[layer], camera.eye));
            use(cast);
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(1, 1);
            for (const [layer, { matrix }] of found.entries()) {
                aim({ frame: castFrames[layer], wide: across[layer], high: across[layer] });
                if (layer >= keysAtOnce) gl.clearBufferfv(gl.COLOR, 0, [0.3, 0.3, 0.3, 1]);
                gl.clearBufferfv(gl.DEPTH, 0, [1]);
                gl.uniformMatrix4fv(cast.at("view"), true, matrix);
                yield all(layer < keysAtOnce ? "key" : "dome");
            }
            gl.disable(gl.POLYGON_OFFSET_FILL);
            gl.disable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE);
            use(light);
            gl.uniformMatrix4fv(light.at("back"), true, inverse(view));
            gl.uniformMatrix4fv(light.at("thrown"), true, found.flatMap(({ matrix }) => matrix));
            gl.uniform4fv(light.at("way"), found.flatMap(({ texel }, index) => [...ways[index], texel]));
            gl.uniform4fv(light.at("shine"), shines);
            gl.uniform4fv(light.at("touch"), touches);
            aim(added);
            yield {
                name: "light",
                weights: Array.from({ length: Math.ceil(high / strip) }, (_, part) => wide * Math.min(strip, high - part * strip)),
                draw: (from, to) => {
                    gl.scissor(0, from * strip, wide, (to - from) * strip);
                    whole();
                },
            };
            yield { name: "round", weights: [], develop: develop(round + 1) };
        }
        if (isWet) {
            mirror ??= targetOf(units.mirror, (gate.wide >> 1) + 1, (gate.high >> 1) + 1, gl.RGBA16F, false, gl.LINEAR);
            gl.activeTexture(gl.TEXTURE0 + units.mirror);
            gl.bindTexture(gl.TEXTURE_2D, mirror.texture);
            const [own, wash, across, down] = [programs.mirror, programs.wash, Math.ceil(wide / 2), Math.ceil(high / 2)];
            gl.enable(gl.SCISSOR_TEST);
            gl.disable(gl.BLEND);
            aim({ frame: mirror.frame, wide: across, high: down });
            use(own);
            gl.uniform1i(own.at("gate"), units.gate);
            gl.uniform1i(own.at("sum"), units.sum);
            gl.uniformMatrix4fv(own.at("view"), true, view);
            gl.uniformMatrix4fv(own.at("back"), true, inverse(view));
            gl.uniform4fv(own.at("eye"), camera.eye);
            gl.uniform3f(own.at("size"), wide, high, scene.dense);
            yield {
                name: "mirror",
                weights: Array.from({ length: Math.ceil(down / strip) }, (_, part) => across * Math.min(strip, down - part * strip)),
                draw: (from, to) => {
                    gl.scissor(0, from * strip, across, (to - from) * strip);
                    whole();
                },
            };
            gl.enable(gl.BLEND);
            gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
            aim(added);
            use(wash);
            gl.uniform1i(wash.at("mirror"), units.mirror);
            gl.uniform1f(wash.at("rounds"), rounds);
            whole();
        }
        release(scene.loose);
        return develop(rounds);
    }

    const take = (shot: Shot): ImageBitmap => {
        check();
        const passes = passesOf(shot);
        for (let step = passes.next(); ; step = passes.next()) {
            if (step.done) return step.value();
            step.value.draw?.(0, step.value.weights.length);
        }
    };

    const costs = new Map<string, number>();
    const settled = async (timed: { query: WebGLQuery | null; name: string; weight: number }[]): Promise<number> => {
        const started = performance.now();
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        do await new Promise((resolve) => setTimeout(resolve, 0));
        while (fence && !gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED);
        if (!fence || gl.isContextLost()) throw new Error("The card let go");
        gl.deleteSync(fence);
        const isOdd = timer !== null && gl.getParameter(timer.GPU_DISJOINT_EXT);
        let spent = 0;
        for (const { query, name, weight } of timed.splice(0)) {
            if (query) while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) && !gl.isContextLost()) await new Promise((resolve) => setTimeout(resolve, 0));
            const own = query ? Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6 : performance.now() - started;
            gl.deleteQuery(query);
            if (isOdd) continue;
            spent += own;
            costs.set(name, (own / weight + (costs.get(name) ?? own / weight)) / 2);
        }
        return spent;
    };
    const slowly = async (shot: Shot, draft?: (picture: ImageBitmap) => void): Promise<ImageBitmap> => {
        const passes = passesOf(shot);
        const timed: { query: WebGLQuery | null; name: string; weight: number }[] = [];
        let [due, spent, before, rounds, isDrafted] = [0, 0, 0, 0, false];
        const settle = async () => {
            spent += await settled(timed);
            due = 0;
        };
        for (let step = passes.next(); ; step = passes.next()) {
            if (step.done) {
                await settle();
                return step.value();
            }
            const { name, weights, draw, each, develop } = step.value;
            if (develop) {
                rounds++;
                if (rounds === 1) {
                    await settle();
                    if (shot[2] * shot[3] > smallest && (spent - before) * shot[4] > hopeless * Math.max(1, (shot[2] * shot[3]) / (2560 * 1440))) throw new Error(unfit);
                }
                if (draft && !isDrafted && rounds === draftFrom && (spent / rounds) * (shot[4] - rounds) > draftAfter) {
                    isDrafted = true;
                    draft(develop());
                }
                continue;
            }
            if (rounds === 0 && name === "gate") before = spent;
            for (let from = 0; from < weights.length; ) {
                const per = each ?? costs.get(name);
                let [to, weight] = [from + 1, weights[from]];
                while (per !== undefined && to < weights.length && due + (weight + weights[to]) * per < sliceMost) weight += weights[to++];
                const query = timer && !each ? gl.createQuery() : null;
                if (query) gl.beginQuery(timer!.TIME_ELAPSED_EXT, query);
                draw!(from, to);
                if (query) gl.endQuery(timer!.TIME_ELAPSED_EXT);
                if (!each) timed.push({ query, name, weight });
                due += per === undefined ? sliceMost : weight * per;
                from = to;
                if (due >= sliceMost * 0.8) await settle();
            }
        }
    };
    return { take, slowly, relief: () => relief(), wet: () => wet(), rest, check, isLinked, card, gl };
};

let opened: ReturnType<typeof openStage> | undefined;
export const stage = (): ReturnType<typeof openStage> => (opened === undefined ? (opened = openStage()) : opened);
