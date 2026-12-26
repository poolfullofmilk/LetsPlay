import { quality } from "../Quality.ts";
import { boardWidth, hudHeight } from "../Theme.ts";
import { isShown, openCard } from "./Light.ts";
import type { Flat } from "./Mould.ts";
import type { Box, Shown, Still } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
export interface Wet {
    wet?: Shown;
    pool?: WebGLTexture;
    foot?: number;
    from?: number;
}
type Spot = readonly [left: number, top: number, wide: number, tall: number];
interface Float {
    still: Still;
    spot: Spot;
    share: number;
    turned: readonly [a: number, b: number, c: number, d: number, e: number, f: number];
    middle: Flat;
    reach: number;
    seen: number;
}

const faint = 0.42;
const sinks = 24;
const widest = 220;
const waterBy = 3;
const openAt = 150;

const waterFragment = `#version 300 es
precision highp float;
in vec2 at;
uniform sampler2D pool;
uniform sampler2D above;
uniform float faint;
uniform float time;
uniform vec4 size;
uniform float squeeze;
uniform float runs;
uniform float broad;
out vec4 shown;
vec2 ripples(vec2 p, float tight) {
    vec2 sum = vec2(0.);
    float share = 1.4;
    p += 20. * sin(p.yx * vec2(.015, .018) + time * vec2(.4, .3));
    for (int each = 0; each < 7; each++) {
        float turn = 1.25 + 1.2 * sin(float(each) * 2.4 + .6);
        vec2 way = vec2(cos(turn), sin(turn));
        float x = dot(p, way) * tight + time * 5. * sqrt(tight) + float(each) * 1.7;
        vec2 steep = way * exp(sin(x) - 1.) * cos(x);
        sum += steep * share;
        p -= steep * .6 / tight;
        tight *= 1.3;
        share *= .86;
    }
    return sum;
}
void main() {
    vec2 spot = vec2(at.x, 1. - at.y);
    vec4 still = textureLod(pool, spot, 0.);
    if (still.a < .05) discard;
    vec2 p = (size.xy + spot * size.zw) * vec2(1., squeeze);
    float a = dot(p, vec2(.034, .062)) + time * 1.3 + 1.6 * sin(dot(p, vec2(.013, -.019)) + time * .31);
    float b = dot(p, vec2(-.058, .041)) + time * 1.1 + 1.6 * sin(dot(p, vec2(-.017, -.011)) - time * .27);
    bool front = squeeze > 2.;
    float near = front ? smoothstep(-.05, .45, spot.y) : 1.;
    float wide = smoothstep(.5, .95, textureLod(pool, spot, broad).a);
    vec2 slope = near * smoothstep(.7, .95, still.a) * (front ? vec2(.48, .88) * cos(a) + vec2(-.82, .58) * cos(b) : mix(ripples(p, .09), ripples(p, .055), wide));
    vec2 aside = slope * (front ? vec2(3.4, 2.) : mix(vec2(1.8, 1.2), vec2(2.6, 1.6), wide)) / size.zw;
    vec4 found = textureLod(pool, spot + aside * runs, 0.);
    vec4 upon = textureLod(above, (spot + aside) * vec2(textureSize(pool, 0)) / vec2(textureSize(above, 0)), 0.) * faint;
    vec3 base = still.rgb / still.a;
    vec3 tone = mix(base, found.rgb / max(found.a, .01), smoothstep(.7, .95, found.a)) * (1. + runs * (front ? .05 : mix(.055, .045, wide)) * (slope.x + slope.y));
    tone = clamp(tone * (1. - upon.a) + upon.rgb, 0., 1.);
    vec3 shares = max((tone - base) / max(1. - base, .004), (base - tone) / max(base, .004));
    float share = min(1., max(shares.r, max(shares.g, shares.b)));
    shown = vec4(clamp(tone - base + share * base, 0., share), share) * still.a;
}`;

const open = () => {
    const card = openCard([waterFragment], true, () => (water = null));
    return card && { ...card, above: card.texture() };
};
let water: ReturnType<typeof open> | undefined;
let glass: OffscreenCanvas | undefined;
let floats: Float[] = [];
let fresh: Float[] = [];
let floor: number | null = null;
let lastWide = 0;

export const turnWater = (): void => {
    [floats, fresh] = [floor === null ? [] : fresh, []];
    floor = null;
};
export const noteFloat = (context: Paint, still: Still, spot: Spot, [, tall, up = 0]: Box, x: number, y: number): void => {
    if (floor === null || !isShown(context) || context.globalAlpha < 0.05) return;
    const { a, b, c, d, e, f } = context.getTransform();
    const unit = context.canvas.width / boardWidth;
    const grown = Math.hypot(c, d);
    const flat = up > tall / 4 ? 0 : Math.min(spot[2], spot[3]) * grown;
    const foot = b * x + d * y + f + 0.4 * flat;
    if (foot < hudHeight * unit || flat > widest * unit) return;
    const isSunk = !floor && flat > 0;
    const way = isSunk ? 1 : -1;
    const down = isSunk ? f + Math.min(0.3 * flat, sinks * unit) : 2 * Math.max(flat && floor, foot) - f;
    const [middleX, middleY] = [spot[0] + spot[2] / 2, spot[1] + spot[3] / 2];
    fresh.push({
        still,
        spot,
        share: flat ? 1 : Math.min(1, (y - spot[1]) / spot[3]),
        turned: [a, way * b, c, way * d, e, down],
        middle: [a * middleX + c * middleY + e, way * (b * middleX + d * middleY) + down],
        reach: (Math.hypot(spot[2], spot[3]) / 2) * grown,
        seen: context.globalAlpha,
    });
};
const lay = ({ gl }: NonNullable<typeof water>, picture: Shown["picture"]): void => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
};
export const keepPool = (pool: WebGLTexture | undefined, wet: Shown | undefined): WebGLTexture | undefined => {
    if (!wet) return pool;
    water ??= water === undefined ? open() : water;
    if (!water) return undefined;
    if (pool) water.gl.bindTexture(water.gl.TEXTURE_2D, pool);
    else pool = water.texture();
    const { gl } = water;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    lay(water, wet.picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    return pool;
};
export const dropPool = ({ wet, pool }: Wet): void => {
    if (wet?.picture instanceof ImageBitmap) wet.picture.close();
    if (pool) water?.gl.deleteTexture(pool);
};

const grownTo = (canvas: OffscreenCanvas, wide: number, tall: number): void => {
    if (canvas.width < wide || canvas.height < tall) Object.assign(canvas, { width: Math.max(canvas.width, wide), height: Math.max(canvas.height, tall) });
};
const mirrored = (above: readonly Float[], { width, height }: Shown["picture"], west: number, north: number, by: number): OffscreenCanvas => {
    glass ??= new OffscreenCanvas(1, 1);
    grownTo(glass, width, height);
    const own = glass.getContext("2d")!;
    own.resetTransform();
    own.clearRect(0, 0, glass.width, glass.height);
    for (const { still, spot: [left, top, wide, tall], share, turned, seen } of above) {
        if (!still.sheet.width) continue;
        own.globalAlpha = seen;
        own.setTransform(by, 0, 0, by, -west * by, -north * by);
        own.transform(...turned);
        own.drawImage(still.sheet, still.left, still.top, still.wide, still.tall * share, left, top, wide, tall * share);
    }
    return glass;
};
export const flow = (context: Paint, layer: Wet, x: number, y: number, grown: number): void => {
    const { wet, pool, foot, from = 0 } = layer;
    if (!wet || !isShown(context)) return;
    const unit = context.canvas.width / boardWidth;
    const grew = context.canvas.width / lastWide;
    if (grew !== 1) for (const float of floats) Object.assign(float, { turned: float.turned.map((part) => part * grew), middle: float.middle.map((part) => part * grew), reach: float.reach * grew });
    lastWide = context.canvas.width;
    void Promise.resolve(fresh.length).then((next) => (layer.from = next));
    floor = (foot ?? 0) * unit;
    if (!pool || !water?.isLinked()) return;
    const { picture, left, top } = wet;
    const [west, north, wide, tall] = [x + left * grown, y + top * grown, picture.width * grown, picture.height * grown];
    const above = floats.slice(from).filter(({ middle: [atX, atY], reach }) => atX + reach > west && atX - reach < west + wide && atY + reach > north && atY - reach < north + tall);
    const runs = quality().water === "ripples";
    if (!runs && !above.length) return;
    const { canvas, gl, programs: [{ program, at }] } = water;
    const [across, down] = [Math.ceil(wide / waterBy), Math.ceil(tall / waterBy)];
    grownTo(canvas, across, down);
    gl.viewport(0, 0, across, down);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, water.above);
    if (above.length) lay(water, mirrored(above, picture, west, north, 1 / grown));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pool);
    gl.uniform1i(at("above"), 1);
    gl.uniform1f(at("faint"), above.length ? faint : 0);
    gl.uniform4f(at("box"), 0, 0, 1, 1);
    gl.uniform1f(at("time"), performance.now() / 1000);
    gl.uniform4f(at("size"), (left * grown) / unit, (top * grown) / unit, wide / unit, tall / unit);
    gl.uniform1f(at("squeeze"), foot === undefined ? 1.25 : 3);
    gl.uniform1f(at("runs"), Number(runs));
    gl.uniform1f(at("broad"), Math.log2((openAt * unit) / grown));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    context.save();
    context.resetTransform();
    context.imageSmoothingQuality = "low";
    context.drawImage(canvas, 0, canvas.height - down, across, down, west, north, wide, tall);
    context.restore();
};
