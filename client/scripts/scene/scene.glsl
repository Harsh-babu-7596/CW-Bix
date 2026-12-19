#version 300 es
// The home page landscape: a circuit board shaped into a mountain, a plain and a lake.
// Rendered once by render.mjs into the images the website uses. Never sent to visitors.
precision highp float;
precision highp int;
out vec4 outColor;

uniform vec2 uSize;      // full image size in pixels
uniform float uHfov;     // horizontal field of view, radians
uniform float uTop;      // camera pitch at the top edge of the image, radians
uniform float uYaw;      // camera turn, radians
uniform int uLayer;      // 0 = background (sky, far range, plain), 1 = foreground (mountain, plain, lake) with alpha
uniform int uAA;         // samples per pixel = uAA * uAA

const float CAM_Y = 3.0;
const float WATER = 0.0;
const vec3 SUN = normalize(vec3(0.80, 0.46, 0.22));

// ---------- noise ----------
// Whole-number arithmetic: a float version rounds differently from one call to the next and leaves hairline seams.
const highp uint SEED = 7919u;
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p * 16. + .5)) + 65536) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y ^ SEED) * 1597334673u; n = (n ^ (n >> 15)) * 2246822519u; n ^= n >> 13;
  return float(n >> 8) / 16777216.;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * noise(p); p = ROT * p * 2.03; a *= .5; } return s; }
float ridged(vec2 p) { float a = .55, s = 0., w = 1.; for (int i = 0; i < 6; i++) { float n = 1. - abs(noise(p) * 2. - 1.); n *= n * w; w = clamp(n * 1.6, 0., 1.); s += a * n; p = ROT * p * 2.07; a *= .48; } return s; }

// ---------- landscape ----------
float lakeDist(vec2 p) { // below 0: water
  vec2 q = (p - vec2(0.6, 8.6)) / vec2(5.2, 2.7);
  return length(q) - 1. + (fbm(p * .55 + 3.) - .5) * .75;
}
float nearHill(vec2 p) {
  float a = max(0., 1. - length((p - vec2(-5.6, 23.)) / vec2(13.5, 11.)));
  float b = max(0., 1. - length((p - vec2(-15.5, 21.)) / vec2(10., 9.)));
  float r = ridged(p * .17 + vec2(4.1, 1.7));
  return pow(a, 1.35) * 10.5 * (.62 + .62 * r) + pow(b, 1.3) * 6.2 * (.6 + .6 * r);
}
float farRange(vec2 p) {
  float band = smoothstep(44., 62., p.y) * (1. - smoothstep(80., 100., p.y));
  return band * (2.5 + 15. * ridged(p * .045 + vec2(7.3, 2.2)) * (.65 + .35 * smoothstep(-40., 30., p.x)));
}

struct Part { float h; int id; vec2 uv; float r; }; // id 1 chip, 2 pin, 3 small part, 4 its metal end

Part parts(vec2 p, float lake, float hill) {
  Part o = Part(0., 0, vec2(0), 0.);
  if (lake < .16 || hill > .12) return o;
  // Chips
  float S = 2.5; vec2 c = floor(p / S), f = p - (c + .5) * S; float r = hash(c + 11.7);
  if (r < .40 && p.y > 1.4) {
    vec2 half2 = vec2(.42 + .38 * hash(c + 3.), .34 + .30 * hash(c + 5.));
    vec2 ctr = (c + .5) * S;
    // Only where the whole chip stands on dry, flat board
    bool ok = true;
    for (int i = 0; i < 4; i++) { vec2 k = ctr + half2 * 1.25 * vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.); if (lakeDist(k) < .18 || nearHill(k) > .1) ok = false; }
    if (ok) {
      float tall = .12 + .10 * hash(c + 8.) + smoothstep(13., 24., p.y) * .85 * pow(hash(c + 9.), 2.);
      vec2 d = abs(f) - half2;
      if (max(d.x, d.y) < 0.) return Part(tall, 1, f / half2, r);
      float pin = .13;
      bool along = fract(f.y / pin) < .5 && abs(f.y) < half2.y - .04 && d.x > 0. && d.x < .12;
      bool across = fract(f.x / pin) < .5 && abs(f.x) < half2.x - .04 && d.y > 0. && d.y < .12;
      if (along || across) return Part(.05, 2, f, r);
      if (max(d.x, d.y) < .3) return o;
    }
  }
  // Resistors and capacitors
  S = .62; c = floor(p / S); f = p - (c + .5) * S; r = hash(c + 31.3);
  if (r < .13) {
    if (hash(c + 2.) > .5) f = f.yx;
    vec2 d = abs(f) - vec2(.13, .065);
    if (max(d.x, d.y) < 0.) return Part(.06, abs(f.x) > .085 ? 4 : 3, f, hash(c + 7.));
  }
  return o;
}

float ground(vec2 p, bool withHill) {
  float lake = lakeDist(p);
  float h = mix(-.35, .10, smoothstep(-.22, .10, lake)) + .05 * smoothstep(.1, .6, lake) * fbm(p * .7);
  if (withHill) {
    float m = nearHill(p);
    // Shallow steps, like the layers of a board
    float k = 2.6, s = m * k, t = (floor(s) + smoothstep(.55, 1., fract(s))) / k;
    h += mix(m, t, .42 * smoothstep(.15, .8, m));
  }
  return h + farRange(p);
}
float heightAt(vec2 p, bool withHill) {
  return ground(p, withHill) + (p.y < 34. ? parts(p, lakeDist(p), withHill ? nearHill(p) : 0.).h : 0.);
}

// ---------- copper traces ----------
// Square tiles whose lines always meet at the edges: 45-degree bends, straight runs, and round pads.
vec2 traces(vec2 p, float w) { // x: line, y: pad
  vec2 c = floor(p), f = fract(p) - .5; float r = hash(c + 1.3), line = 0., pad = 0.;
  float aa = w;
  for (int i = -1; i <= 1; i++) {
    float o = float(i) * .17, d;
    if (r < .36) { d = min(abs(f.y - f.x - .5 - o), abs(f.y - f.x + .5 - o)) * .7071; }
    else if (r < .72) { d = min(abs(f.y + f.x - .5 - o), abs(f.y + f.x + .5 - o)) * .7071; }
    else if (r < .86) {
      d = abs(f.y - o);
      for (int s = -1; s <= 1; s += 2) { vec2 e = vec2(o, float(s) * .43); float q = length(f - e); if (f.y * float(s) > .43) d = min(d, abs(f.x - o)); pad = max(pad, smoothstep(.062 + aa, .062, q) * smoothstep(.026 - aa, .026, q)); }
    } else {
      d = abs(f.x - o);
      for (int s = -1; s <= 1; s += 2) { vec2 e = vec2(float(s) * .43, o); float q = length(f - e); if (f.x * float(s) > .43) d = min(d, abs(f.y - o)); pad = max(pad, smoothstep(.062 + aa, .062, q) * smoothstep(.026 - aa, .026, q)); }
    }
    line = max(line, smoothstep(.013 + aa, .013, d));
  }
  return vec2(line, pad);
}

// ---------- light ----------
vec3 sky(vec3 d) {
  float y = max(d.y, 0.);
  vec3 c = mix(vec3(.50, .62, .66), vec3(.115, .27, .40), smoothstep(0., .30, y));
  c = mix(c, vec3(.045, .135, .24), smoothstep(.20, .42, y));
  float s = max(dot(normalize(d * vec3(1, .9, 1)), normalize(vec3(.62, .13, .78))), 0.);
  c += vec3(1., .86, .62) * (pow(s, 7.) * .34 + pow(s, 60.) * .5);
  float cl = fbm(vec2(atan(d.x, d.z) * 3.2, d.y * 11.) + 2.);
  c = mix(c, vec3(.72, .74, .72), smoothstep(.48, .80, cl) * .5 * smoothstep(.01, .08, y) * (1. - smoothstep(.22, .42, y)));
  return c;
}
float march(vec3 ro, vec3 rd, float tmax, bool hill) {
  float t = .02, last = 0.;
  for (int i = 0; i < 900; i++) {
    vec3 p = ro + rd * t; float g = p.y - heightAt(p.xz, hill);
    if (g < 0.) { float a = last, b = t; for (int j = 0; j < 14; j++) { float m = .5 * (a + b); vec3 q = ro + rd * m; if (q.y < heightAt(q.xz, hill)) b = m; else a = m; } return b; }
    last = t; t += clamp(g * .32, .012 + t * .0012, 1.2);
    if (t > tmax || (rd.y > 0. && p.y > 22.)) break;
  }
  return -1.;
}
float shadow(vec3 p, bool hill) {
  float t = .04, s = 1.;
  for (int i = 0; i < 90; i++) { vec3 q = p + SUN * t; float g = q.y - heightAt(q.xz, hill); s = min(s, 14. * g / t); if (s < .01 || q.y > 18.) break; t += clamp(g * .5, .025, .9); }
  return clamp(s, 0., 1.);
}

vec3 surface(vec3 p, float t, vec3 rd, bool hill) {
  float e = max(.004, t * .0011); vec2 x = p.xz;
  vec3 n = normalize(vec3(heightAt(x - vec2(e, 0), hill) - heightAt(x + vec2(e, 0), hill), 2. * e, heightAt(x - vec2(0, e), hill) - heightAt(x + vec2(0, e), hill)));
  float lake = lakeDist(x), hl = hill ? nearHill(x) : 0.;
  Part k = Part(0., 0, vec2(0), 0.); if (p.z < 34.) k = parts(x, lake, hl);
  float far = smoothstep(40., 50., p.z);

  // Board: solder-mask green with slow colour changes, warmer on the plain
  float v = fbm(x * .33 + 9.);
  vec3 board = mix(vec3(.022, .095, .050), vec3(.078, .130, .026), smoothstep(.30, .70, v));
  board = mix(board, vec3(.035, .130, .060), smoothstep(.5, 4., hl) * .5);
  board *= .82 + .36 * noise(x * 14.) * (1. - smoothstep(8., 30., t));
  vec3 gold = vec3(.80, .56, .22), pale = vec3(.25, .36, .11);

  float px = t * .0009; // blur lines that would be thinner than a pixel
  vec2 big = traces(x * 1.05, .010 + px * 1.6), fine = traces(x * 3.1 + 7., .02 + px * 5.);
  float fadeFine = 1. - smoothstep(5., 15., t), fadeBig = 1. - smoothstep(26., 60., t) * .8;
  vec3 c = board;
  c = mix(c, pale * .7, fine.x * .28 * fadeFine);
  c = mix(c, gold * .5, fine.y * .45 * fadeFine);
  float high = smoothstep(2., 6.5, hl);
  c = mix(c, mix(pale, vec3(.80, .74, .52), high), big.x * mix(.62, .80, high) * fadeBig);
  c = mix(c, gold, big.y * .95 * fadeBig);
  // Bare copper along the steps of the mountain
  if (hill) { float s = fract(hl * 2.6); c = mix(c, vec3(.62, .62, .40), smoothstep(.86, .96, s) * (1. - smoothstep(.96, 1., s)) * .35 * smoothstep(.4, 1.2, hl)); }
  c = mix(c, vec3(.16, .23, .17), far);
  c = mix(c, vec3(.34, .27, .12), smoothstep(.16, .10, lake) * smoothstep(-.05, .06, lake) * .75); // copper shore

  float spec = .10;
  if (k.id == 1) { c = vec3(.030, .036, .042); spec = .5; float b = max(abs(k.uv.x), abs(k.uv.y)); c += .035 * smoothstep(.90, .95, b); c += .10 * smoothstep(.09, .07, length(k.uv - vec2(-.74, .72))); if (k.r < .12) { c = mix(c, vec3(.50, .53, .55), smoothstep(.72, .70, b)); spec = .9; } }
  if (k.id == 2 || k.id == 4) { c = vec3(.62, .63, .62); spec = .8; }
  if (k.id == 3) c = k.r < .5 ? vec3(.42, .30, .17) : vec3(.05, .055, .06);

  float dif = max(dot(n, SUN), 0.), sh = dif > 0. ? shadow(p + n * .02, hill) : 0.;
  float amb = .5 + .5 * n.y;
  vec3 lit = c * (vec3(1., .88, .66) * 1.75 * dif * sh + vec3(.34, .52, .70) * .42 * amb + vec3(.30, .32, .14) * .12);
  lit += vec3(1., .92, .76) * spec * pow(max(dot(n, normalize(SUN - rd)), 0.), 42.) * sh;
  return lit;
}
vec3 fog(vec3 c, float t, vec3 rd) {
  float a = 1. - exp(-pow(t * .0135, 1.7));
  vec3 f = mix(vec3(.36, .50, .58), vec3(.80, .70, .50), pow(max(dot(rd, normalize(vec3(.62, .05, .78))), 0.), 5.) * .75);
  return mix(c, f, clamp(a, 0., .93));
}

vec4 shade(vec3 ro, vec3 rd) {
  bool hill = uLayer == 1;
  float t = march(ro, rd, 130., hill);
  float tw = rd.y < 0. ? (WATER - ro.y) / rd.y : -1.;
  bool water = tw > 0. && (t < 0. || tw < t) && lakeDist((ro + rd * tw).xz) < .05;
  if (water) {
    vec3 p = ro + rd * tw; vec2 q = p.xz;
    float amp = .020;
    vec3 n = normalize(vec3((noise(q * vec2(2.5, 9.)) - .5) * amp, 1., (noise(q * vec2(2.5, 9.) + 20.) - .5) * amp * 2.));
    vec3 r = reflect(rd, n); r.y = abs(r.y);
    float tr = march(p + vec3(0, .02, 0), r, 60., true);
    vec3 ref = tr > 0. ? fog(surface(p + r * tr, tr + tw, r, true), tr + tw, r) : sky(r);
    float fr = .10 + .90 * pow(1. - max(dot(-rd, n), 0.), 3.2);
    vec2 bed = traces(q * 1.05, .02);
    vec3 deep = mix(vec3(.008, .060, .075), vec3(.02, .13, .11), smoothstep(-.5, .05, lakeDist(q))) + vec3(.015, .045, .03) * bed.x;
    return vec4(fog(mix(deep, ref, clamp(fr, 0., 1.)), tw, rd), 1.);
  }
  if (t < 0.) return vec4(sky(rd), hill ? 0. : 1.);
  vec3 p = ro + rd * t;
  vec3 c = fog(surface(p, t, rd, hill), t, rd);
  float a = 1.;
  if (hill) a = max(1. - smoothstep(27., 37., p.z), smoothstep(.03, .5, nearHill(p.xz))) * (1. - smoothstep(38., 40., p.z));
  return vec4(c, a);
}

void main() {
  vec4 sum = vec4(0);
  for (int i = 0; i < uAA; i++) for (int j = 0; j < uAA; j++) {
    vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) + (vec2(i, j) + .5) / float(uAA) - .5;
    float u = (px.x / uSize.x * 2. - 1.) * tan(uHfov * .5);
    // Height in the image is the camera pitch: the top looks at the sky, the bottom looks straight down at the board.
    float pitch = uTop - px.y / uSize.x * 2. * tan(uHfov * .5);
    float cp = cos(pitch), sp = sin(pitch);
    vec3 d = normalize(vec3(u, sp, cp));
    d.xz = mat2(cos(uYaw), -sin(uYaw), sin(uYaw), cos(uYaw)) * d.xz;
    vec4 c = shade(vec3(0, CAM_Y, 0), d);
    c.rgb = c.rgb * 1.02; c.rgb = (c.rgb * (2.51 * c.rgb + .03)) / (c.rgb * (2.43 * c.rgb + .59) + .14); // filmic tone curve
    c.rgb = pow(clamp(c.rgb, 0., 1.), vec3(1. / 2.2));
    sum += vec4(c.rgb * c.a, c.a);
  }
  sum /= float(uAA * uAA);
  outColor = vec4(sum.a > 0. ? sum.rgb / sum.a : vec3(0), uLayer == 1 ? sum.a : 1.);
  if (uLayer == 0) { /* background has no holes */ outColor.a = 1.; }
}
