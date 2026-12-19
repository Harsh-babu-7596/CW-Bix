// Draws the home page landscape (scene.glsl) into client/src/components/scene/*.webp.
// Run it only after changing scene.glsl:   node client/scripts/scene/render.mjs [--draft]
// Needs the browser tests' packages (npm ci in e2e/) and Chrome. Takes a few minutes; visitors only get the finished images.
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, '../../../e2e/package.json'))('@playwright/test');
const draft = process.argv.includes('--draft');
const out = process.env.SCENE_OUT || path.join(here, '../../src/components/scene');
const deg = Math.PI / 180;

/** Image height for a pitch range, so that nothing looks stretched. */
const view = (width, hfov, top, bottom, yaw) => ({ width, hfov: hfov * deg, top: top * deg, yaw: yaw * deg, height: Math.round(width * (top - bottom) * deg / (2 * Math.tan(hfov * deg / 2))) });
const wide = view(1920, 60, 24, -82, 0), tall = view(1000, 30, 24, -80, -7);
const jobs = [
  // The background stops a little below the horizon: the foreground always covers the rest.
  { name: 'wide-back', ...wide, crop: 0.46, layer: 0, quality: 0.8 },
  { name: 'wide-front', ...wide, crop: 1, layer: 1, quality: 0.7 },
  { name: 'tall-back', ...tall, crop: 0.46, layer: 0, quality: 0.8 },
  { name: 'tall-front', ...tall, crop: 1, layer: 1, quality: 0.66 },
].map((j) => (draft ? { ...j, width: j.width / 2, height: Math.round(j.height / 2) } : j));

// Vulkan compiles this shader in seconds; Chrome's usual Direct3D path needs several minutes.
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage();
await page.setContent('<canvas></canvas>');
const glsl = await fs.readFile(path.join(here, 'scene.glsl'), 'utf8');
await fs.mkdir(out, { recursive: true });

for (const job of jobs) {
  const started = Date.now();
  const data = await page.evaluate(async ({ glsl, job, aa }) => {
    const height = Math.round(job.height * job.crop);
    const canvas = Object.assign(document.createElement('canvas'), { width: job.width, height });
    const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0, 1); }'], [gl.FRAGMENT_SHADER, glsl]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(program, n);
    gl.uniform2f(u('uSize'), job.width, height);
    gl.uniform1f(u('uHfov'), job.hfov); gl.uniform1f(u('uTop'), job.top); gl.uniform1f(u('uYaw'), job.yaw);
    gl.uniform1i(u('uLayer'), job.layer); gl.uniform1i(u('uAA'), aa);
    // Small tiles, so that no single draw call is long enough for the graphics driver to give up.
    gl.viewport(0, 0, job.width, height); gl.enable(gl.SCISSOR_TEST);
    const size = 96, px = new Uint8Array(4);
    for (let y = 0; y < height; y += size) for (let x = 0; x < job.width; x += size) {
      gl.scissor(x, y, size, size); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }
    if (gl.getError() || gl.isContextLost()) throw new Error('Rendering failed');
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', job.quality));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { base64: btoa(s), height };
  }, { glsl, job, aa: draft ? 1 : 3 });
  const file = Buffer.from(data.base64, 'base64');
  await fs.writeFile(path.join(out, `${job.name}.webp`), file);
  console.log(`${job.name}.webp  ${job.width}x${data.height}  ${Math.round(file.length / 1024)} KB  ${Math.round((Date.now() - started) / 1000)} s`);
}
await browser.close();
