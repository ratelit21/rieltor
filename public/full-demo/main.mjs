import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { KTX2Loader } from './vendor/loaders/KTX2Loader.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';
import { assertPlan } from './optical.mjs';
import {
  buildWorld, dayMinute, hhmm, prepareLightmap, lambertLightMapGain,
  IBL_INTENSITY, SUN_INTENSITY, authoringShot, assertFullManifest,
} from './scene.mjs';
import { pins, atlases, checkPlan } from './contract.mjs';
import { motion } from './motion.mjs';

const $ = id => document.getElementById(id);
const canvas = $('scene'), slider = $('time'), status = $('status');
const query = new URLSearchParams(location.search);
const proof = query.get('proof');
const diagnosticMode = ['whole','east','living','top','whole14','whole18'].includes(proof);
if (diagnosticMode) document.body.classList.add('diagnostic');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const controller = motion(reduced.matches, query.has('still') || diagnosticMode, query.has('inspect') && !diagnosticMode);
const { view, goal } = controller;
for (const [key, min, max] of [['yaw', -180, 360], ['pitch', 14, 87], ['zoom', .78, 1.18]]) {
  const n = Number(query.get(key));
  if (!diagnosticMode && query.has(key) && n >= min && n <= max) view[key] = goal[key] = n;
}
if (query.has('minute')) slider.value = query.get('minute');
if (goal.detail !== 1) view.pitch = goal.pitch = 28;
const DEFAULT_EXPOSURE = 2;
const iblIntensity = query.has('ibl') ? Number(query.get('ibl')) : IBL_INTENSITY;
const toneName = !query.has('tone') ? 'aces' : query.get('tone');
const exposure = query.has('exposure') ? Number(query.get('exposure')) : DEFAULT_EXPOSURE;
const sunBase = query.has('sun') ? Number(query.get('sun')) : SUN_INTENSITY;
const bootStarted = performance.now();

let frame = 0, raf = 0, previous, inView = true, hidden = false, failed = false, ready = false;
let playing = false, seek, minute = slider.valueAsNumber, state, world, renderer, aspect;
let dayStart, elapsed = 0, loadError = null, assets = null, readyMs = null, lastSilhouette = null;
let diagnostic = null;
const intervals = [];

const compact = canvas.clientWidth < 760 || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
const visible = () => !hidden && inView && !document.hidden;
const show = text => { status.hidden = !text; status.textContent = text; };

async function sha256(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function snapshot() {
  const cam = world?.camera;
  const info = renderer?.info?.render;
  const report = world ? world.report() : null;
  return {
    ready: canvas.dataset.ready || 'loading',
    readyMs,
    intervals: [...intervals],
    dpr: renderer?.getPixelRatio(),
    frame,
    visible: visible(),
    reduced: reduced.matches,
    minute,
    auto: controller.auto,
    playing,
    inspect: goal.detail === 1,
    pitchBound: goal.detail === 1 ? [14, 87] : [28, 28],
    view: { ...view },
    error: loadError,
    camera: cam ? {
      projection: cam.projectionMatrix.toArray(),
      matrixWorld: cam.matrixWorld.toArray(),
      left: cam.left, right: cam.right, top: cam.top, bottom: cam.bottom,
      zoom: cam.zoom,
      look: world.look.toArray(),
    } : null,
    silhouette: lastSilhouette,
    renderer: info ? { calls: info.calls, triangles: info.triangles, frame: info.frame } : null,
    model: report,
    assets,
    extent: world ? world.extent() : null,
    vector: state?.vector ?? null,
    lighting: state?.lighting ?? null,
    encodingScale: assets?.lightmaps ?? null,
    gain: {
      shell: assets?.lightmaps?.shell?.gain ?? null,
      contents: assets?.lightmaps?.contents?.gain ?? null,
      sofa: assets?.lightmaps?.sofa?.gain ?? null,
    },
    tone: renderer ? {
      mapping: renderer.toneMapping,
      name: toneName,
      exposure: renderer.toneMappingExposure,
    } : null,
    sun: world ? {
      base: world.sunIntensity,
      intensity: world.sun.intensity,
      direction: state?.vector ?? null,
      target: world.sun.target.position.toArray(),
    } : null,
    roleCounts: report?.roleCounts ?? null,
    roleMap: report?.roleMap ?? null,
    uv1ByMap: report?.uv1ByMap ?? null,
    sourceSun: state?.vector ?? null,
    diagnostic: diagnostic ? {
      ...diagnostic,
      screenshotLabel: diagnostic.screenshotLabel,
      poster: false,
      sameGlbAndRuntimeMaterials: true,
    } : null,
    mapSha: assets?.lightmaps ?? null,
  };
}
window.g2Snapshot = window.sliceSnapshot = snapshot;
window.hybridSnapshot = snapshot;

function fail(error) {
  failed = true;
  loadError = error?.message || String(error);
  cancelAnimationFrame(raf);
  console.error(error);
  canvas.dataset.ready = 'error';
  show('Не удалось показать 3D. ' + loadError);
  for (const el of document.querySelectorAll('button,input')) el.disabled = true;
}
function request() {
  if (!failed && world && !raf && visible()) raf = requestAnimationFrame(draw);
}
function resize() {
  if (!renderer || failed) return;
  if (diagnostic) {
    const [w, h] = diagnostic.viewport;
    aspect = w / h;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    request();
    return;
  }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.5 : 2, Math.sqrt((compact ? 540000 : 1800000) / (w * h))));
  renderer.setSize(w, h, false);
  request();
}
function updateLabels() {
  if (diagnostic) return;
  $('play').setAttribute('aria-pressed', String(controller.auto));
  $('play').querySelector('span').textContent = controller.auto ? 'Пауза' : 'Вращать';
  $('play').setAttribute('aria-label', controller.auto ? 'Пауза вращения' : 'Вращать квартиру');
  const inspecting = goal.detail === 1;
  $('inspect').setAttribute('aria-pressed', String(inspecting));
  $('inspect').setAttribute('aria-label', inspecting ? 'Вернуться к обычному ракурсу с фиксированным наклоном 28°' : 'Включить полный наклон камеры от 14° до 87°');
  $('inspect').textContent = inspecting ? 'Наклон 28°' : 'Наклон';
  $('day').setAttribute('aria-pressed', String(playing));
  $('day').querySelector('span').textContent = playing ? 'Пауза дня' : 'Проиграть день';
}
function light(next, track = true) {
  minute = next;
  state = world.time(minute);
  if (track) slider.value = String(Math.round(minute));
  $('clock').value = hhmm(minute);
  slider.setAttribute('aria-valuetext', hhmm(slider.valueAsNumber) + ', время в Уфе');
}
function pauseDay() {
  playing = false;
  seek = null;
  if (world) light(minute);
  updateLabels();
  request();
}
function controls() {
  if (diagnostic) return;
  const action = fn => () => { fn(); updateLabels(); request(); };
  $('play').onclick = action(controller.toggle);
  $('reset').onclick = action(controller.reset);
  $('inspect').onclick = action(controller.detail);
  $('in').onclick = action(() => controller.manual(0, 0, 1.1));
  $('out').onclick = action(() => controller.manual(0, 0, 1 / 1.1));
  $('day').onclick = action(() => {
    if (playing) { pauseDay(); return; }
    seek = null;
    dayStart = minute >= 1439 ? 0 : minute;
    elapsed = 0; playing = true; previous = undefined;
    light(dayStart);
  });
  slider.onpointerdown = pauseDay;
  slider.oninput = () => {
    playing = false;
    const to = slider.valueAsNumber;
    if (reduced.matches || Math.abs(minute - to) <= 1) { seek = null; light(to); }
    else seek = { from: minute, to, elapsed: 0, duration: Math.min(165, 90 + .15 * Math.abs(to - minute)) };
    updateLabels(); request();
  };
  controller.bind(canvas, () => { updateLabels(); request(); });
}
function visibility() {
  previous = undefined;
  if (visible()) { request(); return; }
  cancelAnimationFrame(raf); raf = 0;
  controller.suspend();
  if (ready) pauseDay();
}
function draw(now) {
  raf = 0;
  if (!visible() || failed) return;
  try {
    const delta = previous === undefined ? 0 : Math.max(0, now - previous);
    previous = now;
    if (!diagnostic && playing) {
      elapsed += delta;
      light(dayMinute(dayStart, elapsed));
      if (minute === 1439) { playing = false; updateLabels(); }
    } else if (!diagnostic && seek) {
      seek.elapsed += delta;
      const t = Math.min(1, seek.elapsed / seek.duration);
      light(t === 1 ? seek.to : seek.from + (seek.to - seek.from) * t, false);
      if (t === 1) seek = null;
    }
    if (!diagnostic) controller.step(Math.min(delta, 64) / 1000);
    world.orbit(view.yaw, aspect, view.pitch, view.zoom, view.detail, canvas, innerWidth);
    renderer.info.reset();
    renderer.render(world.scene, world.camera);
    lastSilhouette = world.silhouette(canvas, diagnostic ? diagnostic.viewport[0] : innerWidth);
    frame++;
    if (delta > 0) {
      intervals.push(delta);
      if (intervals.length > 600) intervals.shift();
    }
    if (!ready) {
      const gl = renderer.getContext();
      if (!renderer.info.render.calls || !world.sun.shadow.map || gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
        throw Error('WebGL не отрисовал первый кадр.');
      if (!diagnostic && Math.abs(view.zoom - 1) < 1e-6 && lastSilhouette.clipped)
        throw Error('Силуэт модели обрезан при zoom=1');
      controls();
      for (const el of document.querySelectorAll('button,input')) el.disabled = false;
      ready = true;
      readyMs = performance.now() - bootStarted;
      performance.mark('g2-ready');
      canvas.dataset.ready = 'true';
      show('');
      updateLabels();
    }
    if (!diagnostic && (controller.active || playing || seek)) request();
    else previous = undefined;
  } catch (error) { fail(error); }
}

async function mustFetch(path, kind) {
  const response = await fetch(path);
  if (!response.ok) throw Error(path + ' недоступен (' + response.status + ')');
  if (kind === 'buffer') return response.arrayBuffer();
  return response.blob();
}

function makeLocalEnv(rendererRef) {
  const room = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(rendererRef);
  const target = pmrem.fromScene(room, .04);
  room.dispose();
  pmrem.dispose();
  return target.texture;
}

async function loadLightmap(path, expected) {
  const blob = await mustFetch(path, 'blob');
  const buffer = await blob.arrayBuffer();
  const digest = await sha256(buffer);
  if (digest !== expected.sha256) throw Error(path + ' SHA не совпал');
  if (buffer.byteLength !== expected.bytes) throw Error(path + ' bytes не совпали');
  const url = URL.createObjectURL(new Blob([buffer], { type: 'image/png' }));
  let texture;
  try { texture = prepareLightmap(await new T.TextureLoader().loadAsync(url)); }
  finally { URL.revokeObjectURL(url); }
  if (texture.image?.width !== expected.resolution[0] || texture.image?.height !== expected.resolution[1])
    throw Error(path + ' размер не совпал с манифестом');
  if (texture.channel !== 1 || texture.flipY !== false || texture.colorSpace !== T.NoColorSpace)
    throw Error(path + ' channel/flipY/colorSpace неверны');
  const encodingScale = expected.encoding_scale;
  return {
    texture,
    sha256: digest,
    bytes: buffer.byteLength,
    encodingScale,
    gain: lambertLightMapGain(encodingScale),
    path,
  };
}

async function boot() {
  if (query.has('proof') && !diagnosticMode) throw Error('Неизвестная контрольная камера');
  const tones = new Map([['aces', T.ACESFilmicToneMapping], ['agx', T.AgXToneMapping], ['neutral', T.NeutralToneMapping]]);
  if (!tones.has(toneName)) throw Error('tone должен быть aces, agx или neutral');
  if (!Number.isFinite(exposure) || exposure <= 0) throw Error('exposure должна быть конечным числом > 0');
  if (!Number.isFinite(sunBase) || sunBase < 0) throw Error('sun должна быть конечным числом ≥ 0');
  if (!Number.isFinite(iblIntensity) || iblIntensity < 0 || iblIntensity > 1.2)
    throw Error('IBL intensity должна быть в диапазоне 0–1.2');
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); fail(Error('Потерян контекст WebGL.')); });
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) throw Error('Для просмотра нужен WebGL 2.');
  renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.debug.onShaderError = (gl, p) => { throw Error(gl.getProgramInfoLog(p) || 'Shader error'); };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = tones.get(toneName);
  renderer.toneMappingExposure = exposure;
  renderer.setClearColor(0x000000, 0);
  renderer.info.autoReset = false;

  async function verifiedJSON(name, digest) {
    const bytes = await mustFetch('./assets/' + name + '.json', 'buffer');
    if (await sha256(bytes) !== digest) throw Error('SHA не совпал: ' + name);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const [pack, manifest, attribution, receipt, glb] = await Promise.all([
    verifiedJSON('live-model', pins.plan), verifiedJSON('full-manifest', pins.manifest),
    verifiedJSON('attribution', pins.attribution), verifiedJSON('full-authoring-proof-receipt', pins.receipt),
    mustFetch('./assets/master.glb', 'buffer'),
  ]);
  const model = assertPlan(pack);
  const openings = model.walls.reduce((n, wall) => n + wall.openings.length, 0);
  checkPlan(pack,receipt,attribution);
  const catalog = assertFullManifest(manifest);
  const masterSha = await sha256(glb);
  if (masterSha !== manifest.master.sha256 || glb.byteLength !== manifest.master.bytes)
    throw Error('Неверная версия master.glb');
  const maps = Object.fromEntries(await Promise.all(atlases.map(async key => {
    const spec = manifest.lightmaps[key];
    return [key, await loadLightmap('./' + spec.path, spec)];
  })));
  if (diagnosticMode) {
    diagnostic = authoringShot(receipt, proof);
    if (!query.has('minute')) minute = diagnostic.minute;
  }

  assets = {
    model: { path: 'assets/master.glb', source: 'master.glb', bytes: glb.byteLength, sha256: masterSha, magic: String.fromCharCode(...new Uint8Array(glb.slice(0, 4))) },
    lightmaps: Object.fromEntries(atlases.map(key => {
      const {path, bytes, sha256, encodingScale, gain, texture} = maps[key];
      return [key, {path, bytes, sha256, encodingScale, gain, channel: texture.channel,
        flipY: texture.flipY, colorSpace: 'NoColorSpace', receivers: manifest.lightmaps[key].receivers}];
    })),
    manifest: { path: 'assets/full-manifest.json', sha256: pins.manifest, roleCounts: catalog.counts, nodes: catalog.roles.size, primitives: catalog.primitives, triangles: catalog.triangles, uv1Nodes: catalog.uv1Nodes, cast: catalog.cast, receive: catalog.receive },
    receipt: { path: 'assets/full-authoring-proof-receipt.json', sha256: pins.receipt },
    attribution: { path: 'assets/attribution.json', keys: Object.keys(attribution), sha256: pins.attribution },
    plan: { walls: model.walls.length, openings, regions: model.regions.length, hash: model.assetHash, sha256: pins.plan, dccPlan: pins.dccPlan, originalPlan: pins.originalPlan },
    solver: { sha256: pins.solver },
  };
  if (assets.model.magic !== 'glTF') throw Error('master.glb не является GLB');

  const ktx = new KTX2Loader().setTranscoderPath('./vendor/libs/basis/').setWorkerLimit(2).detectSupport(renderer);
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
  const loaded = await gltf.parseAsync(glb, './assets/');
  const master = loaded.scene;
  master.name = 'master';
  const envMap = makeLocalEnv(renderer);
  world = buildWorld({
    model, master, parser: loaded.parser, manifest, maps, envMap, compact,
    iblIntensity, sunIntensity: sunBase, diagnostic,
  });
  world.scene.environment = null;
  light(minute);

  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', e => {
    hidden = true; visibility();
    if (!e.persisted) { ktx.dispose(); renderer.dispose(); }
  });
  window.addEventListener('pageshow', () => { hidden = false; visibility(); });
  new IntersectionObserver(([entry]) => {
    if (inView !== entry.isIntersecting) { inView = entry.isIntersecting; visibility(); }
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  const rect = canvas.getBoundingClientRect();
  inView = rect.top < innerHeight && rect.bottom > 0;
  resize();
}
reduced.onchange = () => {
  controller.reduce(reduced.matches);
  if (ready && !diagnostic) pauseDay();
};
boot().catch(fail);
