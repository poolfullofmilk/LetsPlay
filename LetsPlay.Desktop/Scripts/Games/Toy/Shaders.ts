export const castsAtOnce = 6;
export const keysAtOnce = 3;
export const windowHigh = 240;
export const lampsAtOnce = 24;
export const touchesAtOnce = 3;
export const reliefBy = 4;
const mirrorRays = 8;
export const wetBy = 2;
export const reliefDeep = 150;
export const reliefPale = 0.25;

const start = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
precision highp sampler3D;
precision highp sampler2DArray;
precision highp sampler2DArrayShadow;
`;

const shared = `
uvec2 halves(vec3 n) {
    n /= abs(n.x) + abs(n.y) + abs(n.z);
    vec2 p = n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.);
    return uvec2(clamp(p * .5 + .5, 0., 1.) * 65535. + .5);
}
uint bytes(vec4 c) {
    uvec4 b = uvec4(clamp(c, 0., 1.) * 255. + .5);
    return b.x | b.y << 8 | b.z << 16 | b.w << 24;
}
vec4 spread(uint b) {
    return vec4(b & 255u, b >> 8 & 255u, b >> 16 & 255u, b >> 24) / 255.;
}
vec3 facing(uint b) {
    vec2 e = vec2(b & 65535u, b >> 16) / 65535. * 2. - 1.;
    vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
    if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.);
    return normalize(n);
}
vec3 linear(vec3 c) {
    return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c));
}
`;

const noises = `
uniform sampler3D noise;
vec4 n3(vec3 p) {
    return textureLod(noise, p / 32., 0.) * vec4(2., 2., 2., 1.) - vec4(1., 1., 1., .5);
}
`;

export const solidVertex = `${start}
layout(location = 0) in vec3 aSpot;
layout(location = 1) in vec4 aOut;
layout(location = 2) in vec4 aTone;
layout(location = 3) in uvec4 aKind;
layout(location = 4) in vec4 iAcross;
layout(location = 5) in vec4 iDown;
layout(location = 6) in vec4 iUp;
layout(location = 7) in vec4 iTint;
layout(location = 8) in vec4 iOther;
layout(location = 9) in float iSeed;
uniform mat4 view;
uniform vec3 calm;
out vec3 vAt;
out vec3 vOut;
out vec3 vOwn;
out vec3 vSpot;
out vec3 vTone;
flat out uvec4 vKind;
flat out mat3 vTurn;
void main() {
    vec4 own = vec4(aSpot, 1.);
    vSpot = vec3(dot(iAcross, own), dot(iDown, own), dot(iUp, own));
    mat3 turn = transpose(mat3(iAcross.xyz, iDown.xyz, iUp.xyz));
    vec3 wide = vec3(length(turn[0]), length(turn[1]), length(turn[2]));
    vTurn = mat3(turn[0] / wide.x, turn[1] / wide.y, turn[2] / wide.z);
    vOut = turn * (aOut.xyz / (wide * wide));
    vOwn = aOut.xyz;
    vAt = aSpot * wide + iSeed * vec3(13.7, 7.3, 3.1);
    int slot = int(aTone.a * 255. + .5);
    vTone = aTone.rgb * (slot == 1 ? iTint.rgb : slot == 2 ? iOther.rgb : vec3(1.));
    vKind = aKind;
    gl_Position = view * vec4(vSpot, 1.);
    if (aKind.x == 18u) gl_Position.xy -= calm.xy * (gl_Position.w - calm.z);
}`;

export const solidFragment = `${start}${shared}${noises}
in vec3 vAt;
in vec3 vOut;
in vec3 vOwn;
in vec3 vSpot;
in vec3 vTone;
flat in uvec4 vKind;
flat in mat3 vTurn;
uniform vec4 eye;
uniform sampler2D paint;
uniform vec4 painted;
uniform float wet;
uniform vec4 clear;
layout(location = 0) out uvec4 gate;
void main() {
    int kind = int(vKind.x);
    int along = int(vKind.y);
    vec3 at = along == 1 ? vAt.yxz : along == 2 ? vAt.zyx : vAt;
    float bent = float(vKind.w) * .01227185;
    mat2 grain = mat2(cos(bent), -sin(bent), sin(bent), cos(bent));
    at.xy = grain * at.xy;
    vec3 tone = vTone;
    vec3 dent = vec3(0.);
    float rough = .7;
    float coat = 0.;
    vec3 own = normalize(vOwn);
    if (kind == 0) {
        vec4 wide = n3(at * .055);
        dent = .2 * wide.xyz + .11 * n3(at * .17).xyz + .05 * n3(at * .7).xyz;
        tone *= 1. + .1 * wide.w + .05 * n3(at * .5).w;
        rough = .66 - .2 * smoothstep(.12, .4, n3(at * .04 + 9.).w);
    } else if (kind == 1) {
        dent = .035 * n3(at * .05).xyz;
        rough = .4;
        coat = 1.;
    } else if (kind == 2 || kind == 3) {
        float sway = n3(vec3(at.x * .005, at.y * .018, at.z * .018)).w;
        float ring = fract((at.y + at.z * .7) * .13 + sway * 4. + .9 * n3(vec3(at.x * .011, at.y * .06, at.z * .06 + 5.)).w);
        float line = smoothstep(0., .75, ring) * (1. - smoothstep(.8, 1., ring));
        vec4 pore = n3(vec3(at.x * .05, at.y * 1.1, at.z * 1.1));
        dent = .2 * vec3(0., pore.y, pore.z);
        rough = .5;
        coat = .3;
        if (kind == 2) {
            tone *= mix(1.06, .86, line) * (1. + .16 * pore.w) * (1. + .2 * sway);
        } else {
            dent *= .35;
            coat = .45;
            rough = .48;
            vec3 flatness = abs(own);
            float worn = smoothstep(.14, .4, 1. - max(flatness.x, max(flatness.y, flatness.z))) * smoothstep(-.05, .3, n3(at * .11).w);
            tone = mix(tone, tone * .6 + .36, worn * .5) * (1. + .05 * pore.w);
        }
    } else if (kind == 4) {
        vec4 nap = n3(at * .6);
        dent = .34 * nap.xyz + .34 * n3(at * 1.4 + 3.).xyz;
        tone *= 1. + .2 * nap.w + .12 * n3(at * .021).w;
        rough = 1.;
    } else if (kind == 5) {
        dent = .05 * n3(at * .3).xyz;
        rough = .3;
    } else if (kind == 6) {
        vec2 drawn = vSpot.xy * vec2(1., 1.5);
        vec4 swell = n3(vec3(drawn * .017, 2.));
        vec4 chop = n3(vec3(drawn * .05 + swell.xy * .8, 6.));
        float net = pow(clamp(1. - abs(chop.w * 2. + .4 * swell.w) * 2.8, 0., 1.), 3.);
        dent = vec3(.12 * swell.xy + .16 * chop.xy, 0.);
        tone = mix(tone * (1. + .08 * swell.w), tone * .72 + .28, net * .34);
        rough = .12;
        coat = 1.;
    } else if (kind == 7) {
        dent = .07 * n3(at * .9).xyz + .05 * n3(at * .1).xyz;
        tone *= 1. + .06 * n3(at * .6).w;
        rough = .9;
    } else if (kind == 8) {
        dent = .2 * n3(at * .1).xyz + .16 * n3(at * .3).xyz + .13 * n3(at * .9).xyz;
        tone *= 1. + .06 * n3(at * .3).w;
        rough = 1.;
    } else if (kind == 9) {
        vec4 corn = n3(at * 1.1);
        dent = .5 * corn.xyz + .22 * n3(at * .3).xyz + .1 * n3(at * .06).xyz;
        tone *= 1. + .28 * corn.w + .1 * n3(at * .05).w;
        rough = .95;
    } else if (kind == 11) {
        vec2 thread = sin(at.xy * 1.9);
        dent = vec3(.12 * thread.x, .12 * thread.y, 0.) + .16 * n3(at * .08).xyz;
        tone *= 1. + .05 * thread.x * thread.y + .06 * n3(at * .4).w;
        rough = .95;
    } else if (kind == 12) {
        vec4 nap = n3(at * .45);
        dent = .3 * nap.xyz + .3 * n3(at * 1.2 + 3.).xyz;
        tone *= .94 + .16 * nap.w + .2 * n3(vec3(at.xy * .011, 1.)).w + .12 * n3(vec3(at.yx * .04, 4.)).w;
        tone = mix(tone, tone * vec3(1.05, 1., .95), smoothstep(-.12, .34, n3(vec3(at.xy * .0065, 7.)).w));
        rough = 1.;
    } else if (kind == 13) {
        rough = .1;
        coat = 1.;
    } else if (kind == 14) {
        vec4 tuft = n3(at * .3);
        dent = .55 * tuft.xyz + .5 * n3(at * .8 + 5.).xyz;
        tone *= 1. + .4 * tuft.w + .3 * n3(at * .9).w;
        rough = 1.;
    } else if (kind == 15 || kind == 17) {
        float worn = kind == 17 ? .3 : 1.;
        dent = worn * (.24 * n3(at * .1).xyz + .22 * n3(at * .3).xyz) + .16 * n3(at * 1.1).xyz;
        tone *= 1. + worn * .22 * n3(at * .09).w + .2 * n3(at * 1.3).w;
        rough = .85;
    } else if (kind == 16) {
        vec4 swell = n3(vec3(vSpot.xy * vec2(.012, .024), 2.));
        vec2 drawn = vSpot.xy * vec2(.03, .056) + swell.xy * .7;
        vec4 chop = n3(vec3(drawn, 6.));
        float net = pow(clamp(1. - abs(chop.w * 2. + .5 * swell.w) * 2.4, 0., 1.), 3.);
        float light = dot(tone, vec3(.3, .5, .2));
        dent = vec3(.26 * swell.xy + .2 * chop.xy, 0.);
        tone = mix(tone * (1. + .16 * swell.w), tone * .7 + vec3(.3, .34, .32), net * mix(.1, .42, smoothstep(.3, .7, light)));
        rough = .14;
        coat = 1.;
    } else if (kind == 19) {
        float across = (vSpot.x + vSpot.y * .5) / 90. + 2. * n3(vec3(vSpot.xy * .0024, 5.)).w;
        dent = .05 * n3(at * .035).xyz + .03 * n3(at * .16).xyz;
        tone = mix(tone, vec3(.9, .97, 1.), .3 * pow(.5 + .5 * sin(across), 5.) + .16 * pow(.5 + .5 * sin(across * 2.6 + 1.), 7.));
        rough = .4;
        coat = 1.;
    }
    dent.xy = dent.xy * grain;
    dent = along == 1 ? dent.yxz : along == 2 ? dent.zyx : dent;
    vec3 n = normalize(vOut);
    vec3 look = normalize(eye.w > 0. ? eye.xyz - vSpot : eye.xyz);
    vec3 face = cross(dFdx(vSpot), dFdy(vSpot));
    if (dot(n, look) < 0. && dot(n, face) * sign(dot(face, look)) < .2 * length(face)) n = -n;
    n += look * max(0., .02 - dot(n, look));
    if (painted.w > 0.) {
        float level = smoothstep(-.1, .3, n.z);
        vec4 over = textureLod(paint, (vSpot.xy - vec2(0., vSpot.z * painted.w) - 8. * (1. - level) * n.xy) * painted.xy, 0.);
        tone = mix(tone, over.a > 0. ? over.rgb / over.a : tone, over.a);
    }
    if (wet > 0. && kind != 6 && kind != 10 && kind != 13 && kind != 16 && kind < 18 && (kind != 7 || vSpot.z < 10.)) {
        float up = smoothstep(.3, .9, n.z) * wet;
        bool isGround = kind == 0 || kind == 7 || kind == 9 || kind > 14;
        vec2 out2 = max(max(clear.xy - vSpot.xy, vSpot.xy - clear.zw), 0.);
        vec2 turned = vSpot.xy * .8 + vSpot.yx * vec2(.6, -.6);
        float soak = up * (1. + .5 * n3(vec3(turned * .006, 7.)).w + .4 * n3(vec3(turned * .021, 3.)).w);
        vec3 cell = vec3(turned * .008, 3.) - .5;
        float pit = n3(floor(cell) + smoothstep(0., 1., fract(cell)) + .5).w + .16 * n3(vec3(turned * .03, 9.)).w;
        float pond = isGround ? up * (kind == 9 ? 1. - smoothstep(-.03, .04, tone.g - tone.r) : 1.) * smoothstep(.17, .22, pit - .4 * (1. - smoothstep(0., 60., out2.x + out2.y))) : 0.;
        tone = mix(tone * (1. - (kind == 9 || kind == 12 ? mix(.34, .2, smoothstep(-.12, .1, tone.g - tone.r)) : isGround ? .34 : .2) * soak), vec3(.42, .48, .54), pond * .5);
        rough = mix(rough, .34, up * (isGround ? .8 : .4));
        coat = max(coat, up * (isGround ? .7 : .3));
        dent *= 1. - pond;
        if (pond > .5) kind = 6;
    }
    n = normalize(n - vTurn * dent);
    uvec2 way = halves(n);
    gate = uvec4(bytes(vec4(tone, float(kind) / 255.)), way.x | way.y << 16, floatBitsToUint(gl_FragCoord.z), bytes(vec4(rough, coat, float(vKind.z) / 255., 1.)));
}`;

export const bladeVertex = `${start}${shared}${noises}
uniform mat4 view;
uniform usampler2D plan;
uniform vec4 land;
uniform vec4 field;
uniform vec4 blade;
flat out vec3 vTone;
out vec4 vOut;
float luck(uint v) {
    v = v * 747796405u + 2891336453u;
    v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u;
    return float(((v >> 22u) ^ v) >> 8u) / 16777216.;
}
void main() {
    int columns = int(field.x);
    ivec2 cell = ivec2(field.yz) + ivec2(gl_InstanceID % columns, gl_InstanceID / columns);
    uint id = uint(cell.x + 2048) + uint(cell.y + 2048) * 4096u;
    vec2 spot = (vec2(cell) + vec2(luck(id * 5u), luck(id * 5u + 1u))) * field.w;
    ivec2 pixel = ivec2((spot - land.xy) / land.zw * vec2(textureSize(plan, 0)));
    uvec4 g = texelFetch(plan, clamp(pixel, ivec2(0), textureSize(plan, 0) - 1), 0);
    vec4 tone = spread(g.x);
    float high = (1. - uintBitsToFloat(g.z)) * blade.z - blade.w;
    float wide = n3(vec3(spot * .013, 3.)).w;
    float tall = blade.x * (.55 + .7 * luck(id * 5u + 2u)) * (1. + 1.1 * wide);
    if (int(tone.a * 255. + .5) != 12 || spread(g.w).a < .5) tall = 0.;
    float turn = (n3(vec3(spot * .02, 9.)).w * 3. + luck(id * 5u + 3u) * 2.6) * 3.14159;
    vec2 lean = vec2(cos(turn), sin(turn));
    int corner = gl_VertexID;
    float up = corner == 0 || corner == 1 ? 0. : corner == 2 || corner == 3 ? .55 : 1.;
    float side = corner == 4 ? 0. : corner % 2 == 0 ? -1. : 1.;
    vec3 at = vec3(spot, high) + vec3(side * blade.y * (1. - .35 * up) * vec2(1., 0.), 0.) + vec3(lean * tall * .55 * up * up, tall * up);
    if (tall <= 0.) at = vec3(-1e5);
    vTone = tone.rgb * (.97 + .15 * luck(id * 5u + 4u)) + vec3(.03, .02, 0.) * luck(id * 7u + 4u);
    vOut = vec4(normalize(vec3(lean * .3 + vec2(side * .25, 0.), 1.)), up);
    gl_Position = view * vec4(at, 1.);
}`;

export const bladeFragment = `${start}${shared}
flat in vec3 vTone;
in vec4 vOut;
layout(location = 0) out uvec4 gate;
void main() {
    uvec2 way = halves(normalize(vOut.xyz));
    gate = uvec4(bytes(vec4(vTone * mix(.9, 1.06, vOut.w), 12. / 255.)), way.x | way.y << 16, floatBitsToUint(gl_FragCoord.z), bytes(vec4(1., 0., 0., 1.)));
}`;

export const castVertex = `${start}
layout(location = 0) in vec3 aSpot;
layout(location = 2) in vec4 aTone;
layout(location = 4) in vec4 iAcross;
layout(location = 5) in vec4 iDown;
layout(location = 6) in vec4 iUp;
layout(location = 7) in vec4 iTint;
layout(location = 8) in vec4 iOther;
uniform mat4 view;
flat out vec3 vTone;
void main() {
    vec4 own = vec4(aSpot, 1.);
    int slot = int(aTone.a * 255. + .5);
    vTone = aTone.rgb * (slot == 1 ? iTint.rgb : slot == 2 ? iOther.rgb : vec3(1.));
    gl_Position = view * vec4(dot(iAcross, own), dot(iDown, own), dot(iUp, own), 1.);
}`;

export const castFragment = `${start}
flat in vec3 vTone;
layout(location = 0) out vec4 tone;
void main() {
    tone = vec4(vTone * vTone, 1.);
}`;

export const wholeVertex = `${start}
out vec2 vAt;
void main() {
    vAt = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
    gl_Position = vec4(vAt * 2. - 1., 0., 1.);
}`;

export const groundFragment = `${start}${shared}
in vec2 vAt;
uniform usampler2D plan;
layout(location = 0) out vec4 tone;
void main() {
    uvec4 g = texelFetch(plan, ivec2(gl_FragCoord.xy), 0);
    tone = vec4(linear(spread(g.x).rgb), (1. - uintBitsToFloat(g.z)) * spread(g.w).a);
}`;

const neutral = `vec3 neutral(vec3 c) {
    float peak = max(c.r, max(c.g, c.b));
    if (peak < .72) return c;
    float fit = 1. - .0784 / (peak + .28 - .72);
    c *= fit / peak;
    return mix(c, vec3(fit), 1. - 1. / (.2 * (peak - fit) + 1.));
}
`;

export const lightFragment = `${start}${shared}${neutral}${noises}
#define CASTS ${castsAtOnce}
#define KEYS ${keysAtOnce}
#define LAMPS ${lampsAtOnce}
#define TOUCHES ${touchesAtOnce}
#define WINDOW ${windowHigh}.
#define TOUCHED 1.5
uniform usampler2D gate;
uniform sampler2DArrayShadow casts;
uniform sampler2DArrayShadow shades;
uniform sampler2DArray tones;
uniform sampler2D ground;
uniform mat4 back;
uniform vec4 eye;
uniform vec4 land;
uniform vec2 heap;
uniform vec4 pool;
uniform vec4 pale;
uniform vec4 veil;
uniform vec4 clear;
uniform float thick;
uniform vec4 window;
uniform vec3 panes;
uniform vec2 size;
uniform float exposure;
uniform float share[CASTS];
uniform mat4 thrown[CASTS];
uniform vec4 way[CASTS];
uniform vec4 shine[CASTS];
uniform vec4 lamp[LAMPS];
uniform vec4 glow[LAMPS];
uniform vec4 touch[TOUCHES];
uniform float fine;
layout(location = 0) out vec4 lit;
vec3 studio(vec3 r, float rough) {
    float blur = .1 + rough;
    vec3 c = mix(vec3(.2, .165, .14), vec3(.36, .37, .4), smoothstep(-.35 - blur, .25 + blur, r.z));
    c = mix(c, vec3(.5, .54, .62), smoothstep(.55 - blur, .95 + blur * .5, r.z));
    c += vec3(1.5, 1.7, 2.1) * smoothstep(.93 - blur * .5, .97 + blur * .4, dot(r, normalize(vec3(.92, -.1, .42)))) * .55;
    c += vec3(1.9, 1.75, 1.55) * smoothstep(.9 - blur * .5, .95 + blur * .4, dot(r, normalize(vec3(-.42, .8, .5)))) * .5;
    return c;
}
float bright(vec3 n, vec3 h, float rough, float nl, float nv) {
    float a = rough * rough;
    a *= a;
    float nh = max(dot(n, h), 0.);
    float d = nh * nh * (a - 1.) + 1.;
    float k = (rough + 1.) * (rough + 1.) / 8.;
    return a / (3.14159 * d * d) / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k));
}
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    uvec4 g = texelFetch(gate, p, 0);
    vec4 at = back * vec4(gl_FragCoord.xy / size * 2. - 1., uintBitsToFloat(g.z) * 2. - 1., 1.);
    vec3 spot = at.xyz / at.w;
    vec3 face = cross(dFdx(spot), dFdy(spot));
    vec4 more = spread(g.w);
    if (more.a < .5) discard;
    vec4 tone = spread(g.x);
    vec3 own = linear(tone.rgb);
    int kind = int(tone.a * 255. + .5);
    float moon = kind == 6 || kind == 16 ? 0. : pale.a;
    if (moon < pale.a) own *= mix(vec3(1.), vec3(.05, .24, .4), pale.a);
    vec3 n = facing(g.y);
    vec3 look = normalize(eye.w > 0. ? eye.xyz - spot : eye.xyz);
    float nv = clamp(dot(n, look), .02, 1.);
    float wrap = kind == 8 ? .55 : kind == 14 ? .3 : kind == 12 ? .25 : kind == 0 ? .18 : kind == 4 || kind == 11 ? .15 : 0.;
    float metal = kind == 5 ? 1. : 0.;
    float rough = max(more.x, .05);
    float coat = metal > 0. ? 0. : more.y;
    vec3 sum = vec3(0.);
    vec3 sharp = vec3(0.);
    vec3 glossy = vec3(0.);
    float open = 0.;
    float whole = 0.;
    float bare = 0.;
    for (int i = 0; i < CASTS; i++) {
        float nl = dot(n, way[i].xyz);
        float soft = max(0., (nl + wrap) / (1. + wrap));
        float far = dot(vec4(thrown[i][0].w, thrown[i][1].w, thrown[i][2].w, thrown[i][3].w), vec4(spot, 1.));
        vec4 c = thrown[i] * vec4(spot + n * way[i].w * far * (.5 + .5 * far), 1.);
        vec3 s = c.xyz / c.w * .5 + .5;
        float seen = i < KEYS ? texture(casts, vec4(s.xy * share[i], float(i), s.z)) : texture(shades, vec4(s.xy * share[i], float(i - KEYS), s.z));
        if (i < KEYS && window.z > 0.) {
            vec2 q = spot.xy + way[i].xy / way[i].z * (WINDOW - spot.z) - window.xy;
            q.x += q.y * .4;
            vec2 wide = 2. * window.zw / panes.xy;
            vec2 bar = abs(q + window.zw - wide * clamp(floor((q + window.zw) / wide + .5), vec2(1.), max(panes.xy - 1., 1.))) + 99. * step(panes.xy, vec2(1.));
            vec2 pane = smoothstep(window.zw + 26., window.zw - 26., abs(q)) * smoothstep(12., 48., bar);
            seen *= mix(panes.z, 1.16, pane.x * pane.y);
        }
        if (kind == 16) seen = mix(seen, 1., .42);
        bare += soft * dot(shine[i].rgb, vec3(.3333));
        if (i < KEYS) {
            sum += shine[i].rgb * soft * seen;
            if (nl > 0.) {
                vec3 h = normalize(way[i].xyz + look);
                float f = .04 + .96 * pow(1. - max(dot(h, look), 0.), 5.);
                sharp += shine[i].rgb * seen * nl * bright(n, h, rough, nl, nv);
                if (coat > 0.) glossy += shine[i].rgb * seen * nl * f * bright(n, h, .13, nl, nv);
            }
        } else {
            vec3 near = textureLod(tones, vec3(s.xy * share[i], float(i - KEYS)), 0.).rgb;
            sum += soft * mix(near * shine[i].w, shine[i].rgb, seen);
            open += max(nl, 0.) * seen * shine[i].w;
            whole += max(nl, 0.) * shine[i].w;
        }
    }
    float free = whole > .01 ? open / whole : .5;
    vec2 before = (spot.xy + n.xy * clamp(spot.z, 4., 90.) - land.xy) / land.zw;
    float blur = clamp(log2(max(spot.z, 2.)) - .5, 0., 6.);
    vec4 under = textureLod(ground, before, blur);
    under = mix(under, textureLod(ground, before, blur + 3.), smoothstep(12., 48., under.a * heap.x - heap.y - spot.z));
    vec3 fill = pale.a > 0. ? pale.rgb : vec3(1.);
    sum += under.rgb * fill * (.5 - .5 * n.z) * .62 * mix(.35, 1., free);
    sum += vec3(.38, .355, .32) * fill * max(0., dot(n, vec3(-.31, .92, .24))) * mix(.3, 1., free);
    vec3 warm = vec3(0.);
    for (int i = 0; i < LAMPS; i++) {
        if (lamp[i].w <= 0.) break;
        vec3 to = lamp[i].xyz - spot;
        float far = length(to);
        float fall = max(0., 1. - far / lamp[i].w);
        warm += glow[i].rgb * fall * fall * max(0., (dot(n, to / far) + .3) / 1.3);
    }
    face *= sign(dot(face, look)) / max(length(face), .000001);
    vec3 level = normalize(mix(n, face, smoothstep(.5, .95, dot(face, n))));
    float turn = (float((p.x ^ p.y) & 1) * .5 + float(p.y & 1) * .25 - .375) * .3;
    float grain = 1. / (fine * at.w);
    float close = 0.;
    for (int i = 0; i < TOUCHES; i++) {
        float reach = max(touch[i].z, 1.5 * grain);
        ivec2 q = clamp(ivec2(floor((touch[i].xy + turn * vec2(-touch[i].y, touch[i].x)) * reach / grain + .5)), -p, ivec2(size) - 1 - p);
        float z = uintBitsToFloat(texelFetch(gate, p + q, 0).z);
        if (z <= 0.) continue;
        vec4 b = at + 2. * (back[0] * float(q.x) / size.x + back[1] * float(q.y) / size.y + back[2] * (z - uintBitsToFloat(g.z)));
        vec3 v = b.xyz / b.w - spot;
        float away = max(length(v), .001);
        close += touch[i].w * max(0., dot(v, level) / away - .15) * (1. - smoothstep(1.6, 3.2, away / reach));
    }
    float shut = max(0., 1. - TOUCHED * close / float(TOUCHES));
    sum *= shut;
    warm *= shut;
    if (kind == 255) {
        lit = vec4(0., 0., 0., clamp(1. - dot(sum + warm, vec3(.3333)) / bare, 0., .98));
        return;
    }
    vec3 r = reflect(-look, n);
    float f5 = pow(1. - nv, 5.);
    float dim = 1. - pool.w * smoothstep(.25, 1.15, length((spot.xy - pool.xy) / pool.z));
    float plain = dot(own, vec3(.3, .5, .2));
    vec3 all = mix(own, vec3(plain), moon) * mix(sum, vec3(dot(sum, vec3(.25, .5, .25))), moon * plain) * dim + own * warm * mix(dim, 1., pale.a);
    vec3 result = all * (1. - metal);
    if (metal > 0.) result += own * (sharp * .9 + studio(r, rough) * mix(.25, 1., free) * 1.5);
    else result += sharp * .04 * (1. - rough * .5);
    if (coat > 0.) result = mix(result, result * .97, coat) + coat * (glossy + studio(r, .06) * (.035 + .6 * f5) * mix(.15, 1., free));
    if (kind == 4 || kind == 11 || kind == 12) result += all * .5 * pow(1. - nv, 3.);
    if (kind == 6 || kind == 16) result = result * 1.08 + studio(r, .1) * .1 * free;
    result = min(result + own * more.z * 3.5, vec3(6.));
    if (veil.a > 0.) {
        float away = length(max(max(clear.xy - spot.xy, spot.xy - clear.zw), 0.)) / thick;
        float drift = n3(vec3((spot.xy * .8 + spot.yx * vec2(.6, -.6)) * (eye.w > 0. ? .001 : .0045), 5.)).w;
        away *= 1. + 1.8 * drift;
        float mist = 1. - exp(-away * away);
        result = mix(result, veil.rgb, veil.a * (eye.w > 0. ? mist : max(.78 * mist, .16 * smoothstep(-.05, .4, drift))));
    }
    lit = more.z > .25 ? vec4(neutral(result * exposure) / exposure, 66560.) : vec4(result, 1024.);
}`;

export const mirrorFragment = `${start}${shared}
uniform usampler2D gate;
uniform sampler2D sum;
uniform mat4 view;
uniform mat4 back;
uniform vec4 eye;
uniform vec3 size;
layout(location = 0) out vec4 mirror;
vec3 spotAt(ivec2 p, uint deep) {
    vec4 at = back * vec4((vec2(p) + .5) / size.xy * 2. - 1., uintBitsToFloat(deep) * 2. - 1., 1.);
    return at.xyz / at.w;
}
void main() {
    mirror = vec4(0.);
    for (int ray = 0; ray < ${mirrorRays}; ray++) {
        ivec2 p = ivec2(gl_FragCoord.xy) * 2 + ivec2(ray & 1, ray >> 1 & 1);
        uvec4 g = texelFetch(gate, p, 0);
        int kind = int(g.x >> 24);
        vec3 n = facing(g.y);
        if (g.w == 0u || kind != 6 && kind != 16 && kind != 19 || n.z < .6) continue;
        vec3 spot = spotAt(p, g.z);
        vec3 look = normalize(eye.w > 0. ? eye.xyz - spot : eye.xyz);
        float nv = max(look.z, .02);
        float part = (float(ray) + .5) / ${mirrorRays}.;
        vec2 loose = vec2(cos(float(ray) * 2.4), sin(float(ray) * 2.4)) * sqrt(part);
        n = normalize(vec3(kind == 19 ? n.xy * .05 + loose * .07 : n.xy * .3 * nv + loose * .012, 1.));
        vec4 from = view * vec4(spot, 1.);
        vec3 r = reflect(-look, n);
        if (eye.w == 0.) r.z *= .6;
        vec4 way = view * vec4(r, 0.);
        float row = from.y / from.w;
        float stride = 2.4 * size.z / size.y;
        float far = 0.;
        row += stride * (part - .5);
        for (int step = 0; step < 48; step++) {
            row += stride;
            stride *= 1.07;
            float next = (row * from.w - from.y) / (way.y - row * way.w);
            if (next <= far || row > 1.) break;
            vec4 to = from + way * next;
            vec2 at = to.xy / to.w;
            if (abs(at.x) > 1.) break;
            ivec2 q = ivec2((at * .5 + .5) * size.xy);
            uvec4 h = texelFetch(gate, q, 0);
            float behind = h.w == 0u || int(h.x >> 24) == 255 ? -1. : dot(spotAt(q, h.z) - spot - r * next, look);
            if (behind > .5 && behind < 24. + 2. * (next - far)) {
                vec4 all = texelFetch(sum, q, 0);
                vec3 c = all.rgb / max(floor(mod(all.a, 65536.) / 1024. + .0005), 1.);
                vec3 own = linear(spread(g.x).rgb);
                float share = (kind == 19 ? .34 : mix(.5, .92, pow(1. - nv, 1.6))) * smoothstep(1., .9, row);
                c *= mix(vec3(1.05), own / max(max(own.r, max(own.g, own.b)), .05), .06) * (1. + 3. * spread(h.w).z);
                mirror += vec4(c, 1.) * share / ${mirrorRays}.;
                break;
            }
            far = next;
        }
    }
}`;

export const washFragment = `${start}
uniform sampler2D mirror;
uniform float rounds;
layout(location = 0) out vec4 sum;
void main() {
    sum = textureLod(mirror, gl_FragCoord.xy * .5 / vec2(textureSize(mirror, 0)), 0.) * vec4(vec3(rounds), 1.);
}`;

export const wetFragment = `${start}${shared}
uniform usampler2D gate;
layout(location = 0) out vec4 wet;
void main() {
    wet = vec4(0.);
    for (int i = 0; i < ${wetBy * wetBy}; i++) {
        uvec4 g = texelFetch(gate, ivec2(gl_FragCoord.xy) * ${wetBy} + ivec2(i % ${wetBy}, i / ${wetBy}), 0);
        int kind = int(g.x >> 24);
        if (g.w != 0u && facing(g.y).z > .6) wet += kind == 6 || kind == 16 ? 1. : kind == 19 ? .6 : 0.;
    }
    wet /= ${wetBy * wetBy}.;
}`;

export const reliefFragment = `${start}${shared}
uniform usampler2D gate;
uniform sampler2D sum;
uniform float exposure;
uniform mat4 back;
uniform vec4 eye;
uniform ivec2 size;
layout(location = 0) out vec4 relief;
void main() {
    relief = vec4(0.);
    float bright = 0.;
    for (int i = 0; i < ${reliefBy * reliefBy}; i++) {
        ivec2 p = ivec2(gl_FragCoord.xy) * ${reliefBy} + ivec2(i % ${reliefBy}, i / ${reliefBy});
        uvec4 g = texelFetch(gate, p, 0);
        int kind = int(g.x >> 24);
        if (p.x >= size.x || p.y >= size.y || g.w == 0u || kind == 255) continue;
        vec4 at = back * vec4((vec2(p) + .5) / vec2(size) * 2. - 1., uintBitsToFloat(g.z) * 2. - 1., 1.);
        vec3 n = facing(g.y);
        float high = (eye.w > 0. ? at.y : at.z) / at.w;
        if (kind == 10 || kind == 18) high = -1e5;
        relief += vec4((eye.w > 0. ? vec2(n.x, -n.z) : n.xy) * .5 + .5, .5 + .5 * high / (abs(high) + ${reliefDeep}.), 1.);
        vec4 all = texelFetch(sum, p, 0);
        bright += pow(min(1., max(all.r, max(all.g, all.b)) / max(floor(mod(all.a, 65536.) / 1024. + .0005), 1.) * exposure), .45);
    }
    relief *= (1. - ${reliefPale} * bright / max(relief.a, 1.)) / ${reliefBy * reliefBy}.;
}`;

export const endFragment = `${start}
in vec2 vAt;
uniform sampler2D sum;
uniform usampler2D gate;
uniform float rounds;
uniform vec4 grade;
uniform vec2 focus;
uniform vec4 part;
uniform vec4 sharp;
uniform ivec2 size;
layout(location = 0) out vec4 shown;
float reachAt(ivec2 at) {
    uvec4 g = texelFetch(gate, at, 0);
    bool isSky = g.x >> 24 == 18u;
    float share = 1.;
    if (focus.x > 0.) share = g.w == 0u ? 1. : min(1., focus.x * abs(uintBitsToFloat(g.z) * 2. - 1. - focus.y));
    else if (!isSky) {
        vec2 spot = part.xy + (vec2(at) + .5) * part.zw;
        vec2 rim = mix(sharp.xy, vec2(1920., 1080.) - sharp.zw, step(sharp.zw, spot));
        share = smoothstep(0., 1., length(max(max(sharp.xy - spot, spot - sharp.zw), 0.) / max(rim, 1.)));
    }
    return grade.w * share * (isSky ? .3 : 1.);
}
uint H(uint v) {
    v = v * 747796405u + 2891336453u;
    v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u;
    return (v >> 22u) ^ v;
}
${neutral}void main() {
    ivec2 at = ivec2(gl_FragCoord.xy);
    float reach = reachAt(at) * (focus.x > 0. ? .8 : 1.);
    vec3 c = vec3(0.);
    vec3 parts = vec3(0.);
    float count = 0.;
    for (float tap = 0.; tap < (reach > .4 ? 40. : 1.); tap++) {
        float far = sqrt(tap / 39.) * reach;
        ivec2 to = clamp(at + ivec2(round(vec2(cos(tap * 2.39996), sin(tap * 2.39996)) * far)), ivec2(0), size - 1);
        if (focus.x > 0. && tap > 0. && reachAt(to) < far) continue;
        vec4 one = texelFetch(sum, to, 0);
        float bright = floor(one.a / 65536.);
        one.a -= bright * 65536.;
        float solid = floor(one.a / 1024. + .0005);
        parts += vec3(bright, solid, max(0., one.a - solid * 1024.));
        c += one.rgb;
        count += rounds;
    }
    float solid = parts.y / count;
    float shade = parts.z / count;
    c *= grade.x / max(parts.y, .001);
    c = mix(neutral(c), c, parts.x / max(parts.y, 1.));
    c = pow(max(c, 0.), vec3(grade.y));
    float y = dot(c, vec3(.2126, .7152, .0722));
    c = max(mix(vec3(y), c, grade.z), 0.);
    c = mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
    uvec2 q = uvec2(gl_FragCoord.xy);
    uint h = H(q.x + H(q.y));
    c += (float(h & 65535u) + float(h >> 16) - 65535.) / 65535. / 255. * step(.99, solid);
    float dark = max(0., 1. - pow(1. - shade, 1. / 2.2) - .05) * 1.05;
    float a = min(1., solid + dark);
    shown = vec4(clamp(c, 0., 1.) * solid + vec3(.03, .035, .07) * dark, a);
}`;
