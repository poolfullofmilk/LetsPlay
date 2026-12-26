import { clamp } from "../Geometry.ts";
import { quality } from "../Quality.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import type { Rect } from "./Diorama.ts";
import type { Vec } from "./Mould.ts";
import { rgbaOf } from "./Mould.ts";
import { reliefBy, reliefDeep, reliefPale } from "./Shaders.ts";
import type { Mood } from "./Stage.ts";
import { mood } from "./Stage.ts";
import type { Patch, Still } from "./Toys.ts";
import { hasToys } from "./Toys.ts";
import { turnWater } from "./Water.ts";

type Paint = CanvasRenderingContext2D;

export interface Relief {
    part?: Rect;
    style?: Partial<Mood>;
    isFront?: boolean;
    cast?: WebGLTexture;
}

const most = 32;
const sameSpot = 12;
const steps = 12;
const boldest = 36;
const litUpTo = 16;
const uncut = 0.6;

const wholeVertex = `#version 300 es
uniform vec4 box;
out vec2 at;
void main() {
    at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    gl_Position = vec4((box.xy + at * box.zw) * 2. - 1., 0., 1.);
}`;
const reliefFragment = `#version 300 es
precision highp float;
in vec2 at;
uniform sampler2D relief;
uniform float dome;
uniform float strong;
uniform float under;
layout(location = 0) out vec4 shown;
layout(location = 1) out vec4 pale;
void main() {
    vec2 p = at * 2. - 1.;
    float far = dot(p, p);
    float high = dome * sqrt(max(0., 1. - far));
    vec4 found = texture(relief, at);
    float over = dome > 0. ? smoothstep(1., .75, far) : dome < -3. ? smoothstep(1., .7, dot(p * p, p * p)) : dome < 0. ? smoothstep(.7, .2, far) : min(1., found.a / ${0.99 - reliefPale});
    over *= strong;
    shown = dome < 0. ? vec4(0.) : vec4(dome > 0. ? vec3(p * .5 + .5, .5 + .5 * high / (high + ${reliefDeep}.)) : found.rgb / max(found.a, .01), 1.) * over;
    pale = vec4((dome > 0. ? .85 : dome < 0. ? 1. : found.a < ${0.99 - reliefPale} ? .5 : (1. - found.a) / ${reliefPale}), under, 0., 1.) * over;
}`;
const lightFragment = `#version 300 es
precision highp float;
uniform sampler2D relief;
uniform sampler2D pale;
uniform vec2 size;
uniform vec3 dim;
uniform vec3 dusk;
uniform vec2 bold;
uniform ivec2 count;
uniform vec4 spots[${most}];
uniform vec3 tones[${most}];
uniform vec3 ways[${most}];
out vec4 shown;
const vec2 board = vec2(1920., 1080.);
vec4 reliefAt(vec2 spot) {
    vec4 found = textureLod(relief, spot / board, 0.) * 2. - 1.;
    float high = clamp(found.b, -.98, .98);
    return vec4(found.xy, sqrt(max(0., 1. - dot(found.xy, found.xy))), ${reliefDeep}. * high / (1. - abs(high)));
}
void main() {
    vec2 spot = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * board;
    vec4 own = reliefAt(spot);
    vec3 sum = vec3(0.);
    for (int i = 0; i < count.x; i++) {
        vec3 to = vec3(spots[i].xy, max(spots[i].z, reliefAt(spots[i].xy).w + 24.)) - vec3(spot, own.w);
        float away = length(to);
        float fall = max(0., 1. - away / spots[i].w);
        if (fall <= 0.) continue;
        fall *= fall * max(0., (dot(own.xyz, to / away) + .4) / 1.4);
        float level = max(length(to.xy), 1.);
        fall *= smoothstep(0., max(.4 - .4 * ways[i].z, 12. * sqrt(max(0., 1. - ways[i].z * ways[i].z)) / level), dot(ways[i].xy, -to.xy) / level - ways[i].z);
        float shade = 0.;
        float far = min(1., 300. / away);
        for (int step = 0; step < count.y; step++) {
            float share = (float(step) + .6) / float(count.y) * far;
            float over = reliefAt(spot + to.xy * share).w - own.w - to.z * share;
            shade = max(shade, (over - 4.) / (10. + 40. * share));
        }
        sum += tones[i] * fall * (1. - min(shade, 1.));
    }
    sum *= smoothstep(40., 110., min(spot.y, board.y - spot.y)) / (dim * dim);
    vec3 gain = pow(1. + sum / (1. + mix(sum, vec3(max(sum.r, max(sum.g, sum.b))), bold.y) / bold.x), vec3(1. / 2.2));
    vec2 held = textureLod(pale, spot / board, 0.).rg;
    vec3 before = held.r * mix(vec3(1.), dusk, held.g);
    shown = vec4(1. - (1. + pow(before, vec3(3. - bold.y)) * (gain - 1.)) / gain, 1.);
}`;

export const openCard = (fragments: readonly string[], alpha: boolean, onLost: () => void) => {
    const canvas = new OffscreenCanvas(1, 1);
    const gl = canvas.getContext("webgl2", { alpha, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    canvas.addEventListener("webglcontextlost", onLost);
    const apart: { COMPLETION_STATUS_KHR: number } | null = gl.getExtension("KHR_parallel_shader_compile");
    const programs = fragments.map((fragment) => {
        const program = gl.createProgram();
        for (const [kind, source] of [[gl.VERTEX_SHADER, wholeVertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
            const shader = gl.createShader(kind)!;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        return { program, at: (name: string) => gl.getUniformLocation(program, name) };
    });
    const texture = () => {
        const made = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, made);
        for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
        return made;
    };
    gl.bindVertexArray(gl.createVertexArray());
    let areLinked = !apart;
    return { canvas, gl, programs, texture, isLinked: () => (areLinked ||= programs.every(({ program }) => gl.getProgramParameter(program, apart!.COMPLETION_STATUS_KHR))) };
};
const open = () => {
    const card = openCard([reliefFragment, lightFragment], false, () => (lamp = null));
    if (!card) return null;
    const { gl, texture, programs: [relief, light] } = card;
    const frame = gl.createFramebuffer();
    const heaps = [1, 2].map((unit) => (gl.activeTexture(gl.TEXTURE0 + unit), texture()));
    gl.activeTexture(gl.TEXTURE0);
    gl.clearColor(0.5, 0.5, 0.5, 1);
    gl.enable(gl.SCISSOR_TEST);
    return { ...card, relief, light, heaps, frame };
};
let lamp: ReturnType<typeof open> | undefined;
export const openLight = (): typeof lamp => (lamp === undefined && quality().light !== "none" ? (lamp = open()) : lamp);

let onto: Paint | null = null;
export const isShown = (context: Paint): boolean => context === onto;
let isWarm = false;
let dusk: readonly number[] = [1, 1, 1];
let veil = 1;
interface Light {
    spot: number[];
    tone: number[];
    way: number[];
    strength: number;
}
const lights: Light[] = [];
const laid: { layer?: Relief; x: number; y: number; wide: number; tall: number; dome: number; strong: number; under: number }[] = [];

export const noteLayer = (context: Paint, layer: Relief): void => {
    if (context !== onto) return;
    const { e: x, f: y } = context.getTransform();
    laid.push({ layer, x, y, wide: 0, tall: 0, dome: 0, strong: context.globalAlpha, under: 0 });
};
export const castRelief = (cast: WebGLTexture | undefined, pictures: readonly Pick<Patch, "relief" | "left" | "top">[]): WebGLTexture | undefined => {
    for (const { relief, left, top } of pictures) {
        const own = relief && openLight();
        if (own && cast) {
            own.gl.bindTexture(own.gl.TEXTURE_2D, cast);
            own.gl.texSubImage2D(own.gl.TEXTURE_2D, 0, left / reliefBy, top / reliefBy, own.gl.RGBA, own.gl.UNSIGNED_BYTE, relief);
        } else if (own) {
            cast = own.texture();
            own.gl.texImage2D(own.gl.TEXTURE_2D, 0, own.gl.RGBA8, own.gl.RGBA, own.gl.UNSIGNED_BYTE, relief);
        }
        relief?.close();
    }
    return cast;
};
export const dropRelief = ({ cast }: Relief): void => {
    if (cast) lamp?.gl.deleteTexture(cast);
};

const placed = (context: Paint, x: number, y: number) => {
    const { a, b, c, d, e, f } = context.getTransform();
    const share = boardWidth / context.canvas.width;
    return { x: (a * x + c * y + e) * share, y: (b * x + d * y + f) * share, grown: Math.hypot(a, b) * share, turn: Math.atan2(b, a) };
};
export const noteThing = (context: Paint, x: number, y: number, wide: number, tall: number, dome = -1, fades = false): void => {
    if (context !== onto || !(isWarm || lights.length)) return;
    const [at, last] = [placed(context, x, y), laid.at(-1)];
    if (dome < 0 && last && last.dome > 0 && Math.hypot(last.x - at.x, last.y - at.y) < last.wide) return;
    const strong = context.globalAlpha * (fades ? clamp((Math.max(wide, tall) * at.grown) / litUpTo - 1, 0, 1) : 1);
    if (strong) laid.push({ x: at.x, y: at.y, wide: wide * at.grown, tall: tall * at.grown, dome: dome * at.grown, strong, under: 0 });
};
export const noteStill = (context: Paint, { sheet, left, top, wide, tall, burns }: Still & { burns?: boolean }, x: number, y: number, across: number, down: number): void => {
    const [half, high] = [(sheet.width / 2 / wide) * across, (sheet.height / 2 / tall) * down];
    const body = burns || sheet.width < wide || sheet.height < tall ? 1 : uncut;
    noteThing(context, x + half - (left / wide) * across, y + high - (top / tall) * down, half * body, high * body, -1, !burns);
};
export const lightUp = (context: Paint, [x, y, z]: Vec, reach: number, colour: string, power: number, [turn, half]: readonly [turn: number, half: number] = [0, 0]): void => {
    const strength = power * context.globalAlpha;
    if (context !== onto || strength < 0.01 || quality().light === "none" || !hasToys() || !openLight()) return;
    const at = placed(context, x, y);
    lights.push({ strength, spot: [at.x, at.y, z * at.grown, reach * at.grown], tone: rgbaOf(colour).slice(0, 3).map((part) => part ** 2.2 * strength), way: half ? [Math.cos(at.turn + turn), Math.sin(at.turn + turn), Math.cos(half)] : [0, 0, -2] });
};
export const noteDark = (context: Paint, left: readonly number[] | number): void => {
    if (context !== onto) return;
    if (typeof left === "number") veil = left;
    else dusk = left;
    for (const one of laid) one.under = 1;
};
export const flicker = (seed: number): number => 1 + 0.07 * Math.sin(performance.now() / 310 + seed) + 0.04 * Math.sin(performance.now() / 170 + seed * 2.3);

const lay = (context: Paint) => {
    if (!lamp?.isLinked()) return;
    lights.sort((one, other) => other.strength - one.strength);
    const burning = lights.filter(({ spot: [x, y] }, place) => lights.findIndex(({ spot }) => Math.hypot(spot[0] - x, spot[1] - y) < sameSpot) === place).slice(0, most);
    const { canvas, gl, relief, light, heaps, frame } = lamp;
    const { width, height } = context.canvas;
    const [wide, high] = [Math.ceil(width / reliefBy), Math.ceil(height / reliefBy)];
    const grown = width / boardWidth;
    const sideOf = (axis: 0 | 1, way: 1 | -1, end: number) => Math.max(0, Math.min(end, Math.round((Math.max(...burning.map(({ spot }) => way * spot[axis] + spot[3])) * way * grown) / reliefBy) + way));
    const [left, top, right, bottom] = [sideOf(0, -1, wide), sideOf(1, -1, high), sideOf(0, 1, wide), sideOf(1, 1, high)];
    if (left >= right || top >= bottom) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    if (canvas.width !== wide || canvas.height !== high) {
        Object.assign(canvas, { width: wide, height: high });
        gl.viewport(0, 0, wide, high);
        for (const [place, heap] of heaps.entries()) {
            gl.activeTexture(gl.TEXTURE1 + place);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + place, gl.TEXTURE_2D, heap, 0);
        }
        gl.activeTexture(gl.TEXTURE0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    }
    gl.scissor(left, top, right - left, bottom - top);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(relief.program);
    const put = ({ dome, strong, under }: (typeof laid)[number], left: number, top: number, across: number, down: number) => {
        gl.uniform1f(relief.at("dome"), dome);
        gl.uniform1f(relief.at("strong"), strong);
        gl.uniform1f(relief.at("under"), under);
        gl.uniform4f(relief.at("box"), left / width, top / height, across / width, down / height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (const one of laid) {
        const { layer, x, y, wide, tall } = one;
        if (!layer && burning.some(({ spot }) => Math.hypot(spot[0] - x, spot[1] - y) < spot[3] + wide)) put(one, (x - wide) * grown, (y - tall) * grown, wide * 2 * grown, tall * 2 * grown);
        if (!layer?.cast) continue;
        const [west, north, east, south] = layer.part ?? [0, 0, boardWidth, boardHeight];
        gl.bindTexture(gl.TEXTURE_2D, layer.cast);
        put(one, Math.round(x + west * grown), Math.round(y + north * grown), (east - west) * grown, (south - north) * grown);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.scissor(left - 1, high - bottom - 1, right - left + 2, bottom - top + 2);
    gl.useProgram(light.program);
    gl.uniform1i(light.at("relief"), 1);
    gl.uniform1i(light.at("pale"), 2);
    gl.uniform4f(light.at("box"), 0, 0, 1, 1);
    gl.uniform2f(light.at("size"), wide, high);
    const { tint, dome, front } = { ...mood, ...laid.find(({ layer }) => layer?.style)?.layer?.style };
    const isFront = laid.some(({ layer }) => layer?.isFront);
    const own = tint.map((part, place) => (part * front + dome[place]) / (isFront ? 2.3 : 4.3));
    const dim = own.map((part, place) => part * dusk[place]);
    const bold = burning[0].strength / Math.min(...dim) ** 2 / boldest;
    gl.uniform3fv(light.at("dim"), dim);
    gl.uniform3fv(light.at("dusk"), own.map((part, place) => (part / Math.max(...own)) ** (1 / 2.2) * dusk[place] * veil));
    gl.uniform2f(light.at("bold"), 4 * Math.max(1, bold), clamp(bold - 1, 0, 1));
    gl.uniform2i(light.at("count"), burning.length, quality().light === "shaded" ? steps : 0);
    gl.uniform4fv(light.at("spots"), burning.flatMap(({ spot: [x, y, z, reach] }) => [x, y, isFront && z < 0 ? -1e5 : Math.abs(z), reach]));
    gl.uniform3fv(light.at("tones"), burning.flatMap(({ tone }) => tone));
    gl.uniform3fv(light.at("ways"), burning.flatMap(({ way }) => way));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    context.save();
    context.resetTransform();
    Object.assign(context, { globalAlpha: 1, globalCompositeOperation: "color-dodge", imageSmoothingQuality: "low" });
    const [growX, growY] = [width / wide, height / high];
    const cover = () => context.drawImage(canvas, left, top, right - left, bottom - top, left * growX, top * growY, (right - left) * growX, (bottom - top) * growY);
    cover();
    if (bold > 1) {
        Object.assign(context, { globalAlpha: Math.min(0.12, (bold - 1) * 0.1), globalCompositeOperation: "lighter" });
        cover();
    }
    context.restore();
};

export const withLight = (context: Paint | null, draw: () => void): void => {
    const was = onto;
    onto = context;
    if (context) {
        lights.length = laid.length = 0;
        dusk = [1, 1, 1];
        veil = 1;
        if (was) isWarm = true;
        else turnWater();
    }
    draw();
    onto = was;
    if (!context) return;
    isWarm = lights.length > 0;
    if (isWarm) lay(context);
    if (was) lights.length = laid.length = 0;
};
