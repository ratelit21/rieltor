import * as T from 'three';
import { solarDirection } from './plan-light.mjs';
import { buildOpticalShell } from './optical.mjs';
import { counts as EXPECTED, atlases as OPAQUE_ATLASES, checkSource } from './contract.mjs';
import { hull, sourceVertices } from './support.mjs';

export const date = '2026-06-21';
export const IBL_INTENSITY = .15;
export const SUN_INTENSITY = 5.1;
export const LOOK_Y = 1.15;
export const SUN_TARGET = [0, 1.12, 0];
export const SOFA_NODES = [
  'living_sofa__Sofa.004',
  'living_sofa__Sofa.002',
  'living_sofa__Pillows',
  'living_sofa__Sofa',
  'living_sofa__Sofa.005',
  'living_sofa__Sofa.001',
  'living_sofa__Sofa.003',
];
const rad = Math.PI / 180;
const up = new T.Vector3(0, 1, 0);
const clamp = T.MathUtils.clamp;

export function lambertLightMapGain(encodingScale) {
  if (!Number.isFinite(encodingScale) || encodingScale <= 0)
    throw Error('encoding_scale должна быть конечным числом > 0');
  return Math.PI * encodingScale;
}
export function dayMinute(from, elapsedMs) {
  return Math.min(1439, from + Math.max(0, elapsedMs) * 1439 / 55000);
}
export function hhmm(minute) {
  const m = Math.round(minute), two = n => String(n).padStart(2, '0');
  return two(Math.floor(m / 60)) + ':' + two(m % 60);
}
export function blenderTargetToGltf(target) {
  if (!Array.isArray(target) || target.length !== 3) throw Error('Цель камеры должна быть [x,y,z] Blender');
  return [target[0], target[2], -target[1]];
}

export function assertFullManifest(manifest) {
  checkSource(manifest);
  const roles = new Map();
  const counts = { shell: 0, contents: 0, sofa: 0, glass: 0, minor_ibl: 0 };
  const sofaNames = new Set(SOFA_NODES);
  let primitives = 0, triangles = 0, uv1Nodes = 0, cast = 0, receive = 0;
  for (const role of manifest.mesh_roles) {
    if (!role?.name || roles.has(role.name)) throw Error('Повтор или пустое имя роли: ' + role?.name);
    if (![...OPAQUE_ATLASES, 'glass', 'minor_ibl'].includes(role.atlas))
      throw Error('Неизвестный atlas у ' + role.name + ': ' + role.atlas);
    if (sofaNames.has(role.name) && role.atlas !== 'sofa')
      throw Error(role.name + ' должен быть atlas=sofa');
    if (role.atlas === 'sofa' && !sofaNames.has(role.name))
      throw Error('Неожиданный sofa-узел: ' + role.name);
    if (typeof role.cast_dynamic_sun !== 'boolean' || typeof role.receive_dynamic_sun !== 'boolean')
      throw Error('Нет cast/receive у ' + role.name);
    if (!Array.isArray(role.primitives) || !role.primitives.length) throw Error('Нет primitives у ' + role.name);
    const nodeUv1 = role.primitives.every(prim => prim.has_uv1 === true);
    const nodeNoUv1 = role.primitives.every(prim => prim.has_uv1 === false);
    if (!nodeUv1 && !nodeNoUv1) throw Error('Смешанный UV1 у узла ' + role.name);
    if (OPAQUE_ATLASES.includes(role.atlas) && !nodeUv1)
      throw Error('Opaque receiver без UV1: ' + role.name);
    if ((role.atlas === 'glass' || role.atlas === 'minor_ibl') && !nodeNoUv1)
      throw Error('Glass/minor_ibl не должен иметь UV1: ' + role.name);
    for (const prim of role.primitives) {
      if (!Number.isInteger(prim.primitive) || prim.primitive < 0) throw Error('Плохой primitive у ' + role.name);
      if (!Number.isInteger(prim.triangles) || prim.triangles < 0) throw Error('Нет triangles у ' + role.name);
      if (prim.has_uv1 && !(prim.attributes || []).includes('TEXCOORD_1'))
        throw Error('has_uv1 без TEXCOORD_1: ' + role.name);
      if (!prim.has_uv1 && (prim.attributes || []).includes('TEXCOORD_1'))
        throw Error('TEXCOORD_1 при has_uv1=false: ' + role.name);
      triangles += prim.triangles;
    }
    primitives += role.primitives.length;
    counts[role.atlas]++;
    if (nodeUv1) uv1Nodes++;
    if (role.cast_dynamic_sun) cast++;
    if (role.receive_dynamic_sun) receive++;
    roles.set(role.name, role);
  }
  if (roles.size !== EXPECTED.meshNodes) throw Error('Ролей ' + roles.size + ', ожидалось ' + EXPECTED.meshNodes);
  if (primitives !== EXPECTED.primitives) throw Error('Примитивов ' + primitives + ', ожидалось ' + EXPECTED.primitives);
  if (triangles !== EXPECTED.triangles) throw Error('Треугольников ' + triangles + ', ожидалось ' + EXPECTED.triangles);
  if (counts.shell !== EXPECTED.shell) throw Error('shell nodes=' + counts.shell);
  if (counts.contents !== EXPECTED.contents) throw Error('contents nodes=' + counts.contents);
  if (counts.sofa !== EXPECTED.sofa) throw Error('sofa nodes=' + counts.sofa);
  if (counts.glass !== EXPECTED.glass) throw Error('glass nodes=' + counts.glass);
  if (counts.minor_ibl !== EXPECTED.minor_ibl) throw Error('minor_ibl nodes=' + counts.minor_ibl);
  if (uv1Nodes !== EXPECTED.opaque) throw Error('UV1 nodes=' + uv1Nodes + ', ожидалось ' + EXPECTED.opaque);
  return { roles, counts, primitives, triangles, uv1Nodes, cast, receive };
}

function originalNodeName(obj, roles, parser) {
  let cur = obj;
  while (cur && cur.name !== 'master') {
    const assoc = parser?.associations?.get(cur);
    const raw = cur.userData?.name;
    if (assoc && Number.isInteger(assoc.nodes) && typeof raw === 'string' && roles.has(raw))
      return raw;
    cur = cur.parent;
  }
  cur = obj;
  while (cur && cur.name !== 'master') {
    const raw = cur.userData?.name;
    if (typeof raw === 'string' && raw && roles.has(raw)) return raw;
    cur = cur.parent;
  }
  return null;
}

function triangleCount(geometry) {
  const pos = geometry?.attributes?.position;
  if (!pos) return 0;
  return geometry.index ? geometry.index.count / 3 : pos.count / 3;
}

function cloneMeshMaterials(mesh) {
  if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(mat => mat ? mat.clone() : mat);
  else if (mesh.material) mesh.material = mesh.material.clone();
}

function materialsOf(mesh) {
  return (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).filter(Boolean);
}

export function prepareLightmap(texture) {
  texture.channel = 1;
  texture.flipY = false;
  texture.colorSpace = T.NoColorSpace;
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function assertBounds(bounds, [min, max]) {
  const EXPECTED_BOUNDS = { min, max };
  const tol = .00001;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(bounds.min.getComponent(i) - EXPECTED_BOUNDS.min[i]) > tol)
      throw Error('bounds min[' + i + ']=' + bounds.min.getComponent(i) + ', ожидалось ' + EXPECTED_BOUNDS.min[i]);
    if (Math.abs(bounds.max.getComponent(i) - EXPECTED_BOUNDS.max[i]) > tol)
      throw Error('bounds max[' + i + ']=' + bounds.max.getComponent(i) + ', ожидалось ' + EXPECTED_BOUNDS.max[i]);
  }
}

export function applyMasterRoles(root, manifest, parser, maps, envMap, iblIntensity) {
  const catalog = assertFullManifest(manifest);
  if (!maps?.shell?.texture || !maps?.contents?.texture || !maps?.sofa?.texture)
    throw Error('Нужны три карты irradiance: shell, contents, sofa');
  const matchedNodes = new Set();
  const uv1ByMap = { shell: 0, contents: 0, sofa: 0 };
  const atlasNodes = { shell: [], contents: [], sofa: [], glass: [], minor_ibl: [] };
  const roleMap = {};
  const lightMats = [];
  const iblMats = [];
  let primitives = 0, triangles = 0, casters = 0, receivers = 0, glass = 0, minor = 0;
  const unknown = [];

  root.updateMatrixWorld(true);
  root.traverse(obj => {
    if (!obj.isMesh) return;
    const name = originalNodeName(obj, catalog.roles, parser);
    if (!name) {
      unknown.push(obj.userData?.name || obj.name || obj.uuid);
      return;
    }
    const role = catalog.roles.get(name);
    const assoc = parser?.associations?.get(obj) || {};
    const primIndex = Number.isInteger(assoc.primitives) ? assoc.primitives : 0;
    const prim = role.primitives.find(item => item.primitive === primIndex);
    if (!prim) throw Error('Нет primitive ' + primIndex + ' у ' + name);
    const tris = triangleCount(obj.geometry);
    if (tris !== prim.triangles)
      throw Error(name + ' primitive ' + primIndex + ' triangles=' + tris + ', манифест ' + prim.triangles);
    const hasUv1 = !!obj.geometry?.attributes?.uv1;
    if (prim.has_uv1 && !hasUv1) throw Error('Нет фактического UV1 у ' + name + ' #' + primIndex);
    if (!prim.has_uv1 && hasUv1) throw Error('Лишний UV1 у ' + name + ' #' + primIndex);
    if (prim.has_uv1 && (role.atlas === 'glass' || role.atlas === 'minor_ibl'))
      throw Error('Запрещён UV1 у не-opaque ' + name);
    const materials = materialsOf(obj);
    if (!materials.length) throw Error('Нет материала у ' + name);
    for (const material of materials) {
      if (material.name !== prim.material || parser.json.meshes[assoc.meshes]?.primitives[primIndex]?.material !== prim.material_index)
        throw Error('Материал ' + material.name + ' != ' + prim.material + ' у ' + name);
    }

    cloneMeshMaterials(obj);
    obj.castShadow = !!role.cast_dynamic_sun;
    obj.receiveShadow = !!role.receive_dynamic_sun;
    if (obj.castShadow) casters++;
    if (obj.receiveShadow) receivers++;
    primitives++;
    triangles += tris;
    if (!matchedNodes.has(name)) {
      matchedNodes.add(name);
      atlasNodes[role.atlas].push(name);
      roleMap[name] = role.atlas;
    }

    if (OPAQUE_ATLASES.includes(role.atlas)) {
      uv1ByMap[role.atlas]++;
      const lightMap = maps[role.atlas].texture;
      const intensity = maps[role.atlas].gain;
      for (const material of materialsOf(obj)) {
        if (!material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial)
          throw Error('Opaque receiver без PBR: ' + name);
        material.lightMap = lightMap;
        material.lightMapIntensity = intensity;
        material.envMap = null;
        material.envMapIntensity = 0;
        material.needsUpdate = true;
        lightMats.push({ material, atlas: role.atlas, base: intensity });
      }
      return;
    }

    if (role.atlas === 'glass') glass++;
    else minor++;
    for (const material of materialsOf(obj)) {
      if (!material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial)
        throw Error('IBL leaf без PBR: ' + name);
      material.lightMap = null;
      material.envMap = envMap;
      material.envMapIntensity = iblIntensity;
      material.needsUpdate = true;
      iblMats.push(material);
    }
  });

  if (unknown.length) throw Error('Неизвестные mesh-имена: ' + unknown.slice(0, 8).join(', '));
  if (matchedNodes.size !== EXPECTED.meshNodes)
    throw Error('Совпало узлов ' + matchedNodes.size + ', ожидалось ' + EXPECTED.meshNodes);
  if (primitives !== EXPECTED.primitives)
    throw Error('Совпало примитивов ' + primitives + ', ожидалось ' + EXPECTED.primitives);
  if (triangles !== EXPECTED.triangles)
    throw Error('Совпало треугольников ' + triangles + ', ожидалось ' + EXPECTED.triangles);
  for (const key of ['shell', 'contents', 'sofa', 'glass', 'minor_ibl']) {
    if (atlasNodes[key].length !== EXPECTED[key])
      throw Error('atlas ' + key + '=' + atlasNodes[key].length);
  }
  for (const name of SOFA_NODES) {
    if (roleMap[name] !== 'sofa') throw Error(name + ' не назначен atlas=sofa');
  }
  if (uv1ByMap.shell + uv1ByMap.contents + uv1ByMap.sofa < EXPECTED.opaque)
    throw Error('UV1 primitives меньше числа непрозрачных узлов');

  const bounds = new T.Box3().setFromObject(root, true);
  assertBounds(bounds, manifest.bounds_gltf_m);
  const center = bounds.getCenter(new T.Vector3());
  if (Math.abs(center.x) > .005 || Math.abs(center.z) > .005)
    throw Error('Смещён центр полной квартиры');

  return {
    meshNodes: matchedNodes.size,
    primitives,
    triangles,
    casters,
    receivers,
    glass,
    minor,
    uv1ByMap,
    uv1Nodes: catalog.uv1Nodes,
    bounds,
    center,
    atlasNodes,
    roleMap,
    roleCounts: {
      nodes: matchedNodes.size,
      primitives,
      triangles,
      shell: atlasNodes.shell.length,
      contents: atlasNodes.contents.length,
      sofa: atlasNodes.sofa.length,
      opaque: atlasNodes.shell.length + atlasNodes.contents.length + atlasNodes.sofa.length,
      glass: atlasNodes.glass.length,
      minor_ibl: atlasNodes.minor_ibl.length,
      cast: catalog.cast,
      receive: catalog.receive,
      uv1ByMap,
    },
    lightMats,
    iblMats,
    catalog,
  };
}

function placeCamera(camera, yawDeg, pitchDeg, center) {
  const elevation = clamp(pitchDeg, 14, 87) * rad;
  const yaw = yawDeg * rad;
  const r = 18 * Math.cos(elevation);
  camera.position.set(r * Math.sin(yaw), 18 * Math.sin(elevation), r * Math.cos(yaw)).add(center);
  camera.up.copy(up);
  camera.lookAt(center);
  camera.updateMatrixWorld();
}

function projectVertexExtents(camera, vertices, yawDeg, pitchDeg, center) {
  placeCamera(camera, yawDeg, pitchDeg, center);
  const inv = camera.matrixWorldInverse;
  const point = new T.Vector3();
  let maxX = 0, maxY = 0;
  for (const sample of vertices) {
    point.copy(sample).applyMatrix4(inv);
    maxX = Math.max(maxX, Math.abs(point.x));
    maxY = Math.max(maxY, Math.abs(point.y));
  }
  return { maxX, maxY };
}

function skyFactor(elevation) {
  return .32 + .68 * T.MathUtils.smoothstep(elevation, -.22, .32);
}

export function authoringShot(receipt, proof) {
  const files = {
    whole: 'full-final-exact08-1440x900.png', east: 'full-final-east.png', top: 'full-final-top.png',
    whole14: 'full-final-exact14-1440x900.png', whole18: 'full-final-exact18-1440x900.png',
  };
  const file = files[proof];
  // Historical sofa witness camera only. No living closeup in this DCC package.
  const render = proof === 'living' ? {
    target: [-3.0999999046325684, -0.18000000715255737, 0.9200000166893005],
    viewport: [1200, 820], ortho_scale: 4.349999904632568, yaw_elev: [-17, 28], time: '08',
  } : receipt.renders.find(item => item.file === file);
  if (!render) throw Error('Нет камеры ' + proof);
  const gltfTarget = blenderTargetToGltf(render.target);
  return {
    proof,
    file: file ?? null,
    matchedPose: Boolean(file),
    viewport: render.viewport,
    orthoScale: render.ortho_scale,
    blenderTarget: render.target,
    gltfTarget,
    yaw: render.yaw_elev[0], pitch: render.yaw_elev[1], minute: Number(render.time) * 60,
    screenshotLabel: proof + ' · ' + render.viewport.join('x') + ' · ' + render.yaw_elev.join('°/'),
  };
}

export function buildWorld({
  model, master, parser, manifest, maps, envMap, compact,
  iblIntensity = IBL_INTENSITY, sunIntensity = SUN_INTENSITY, diagnostic = null,
}) {
  if (!Number.isFinite(sunIntensity) || sunIntensity < 0) throw Error('sun intensity должна быть конечным числом ≥ 0');
  const optical = buildOpticalShell(model);
  if (optical.wallCount !== 25) throw Error('optical walls=' + optical.wallCount + ', ожидалось 25');
  if (optical.openingCount !== EXPECTED.openings) throw Error('optical openings=' + optical.openingCount + ', ожидалось ' + EXPECTED.openings);
  const stats = applyMasterRoles(master, manifest, parser, maps, envMap, iblIntensity);
  const scene = new T.Scene();
  scene.environment = null;
  const camera = new T.OrthographicCamera(-7, 7, 5, -5, .1, 80);
  camera.layers.set(0);

  const sun = new T.DirectionalLight(0xfff7ee, sunIntensity);
  sun.castShadow = true;
  const look = diagnostic
    ? new T.Vector3().fromArray(diagnostic.gltfTarget)
    : new T.Vector3(stats.center.x, LOOK_Y, stats.center.z);
  if (!diagnostic && Math.abs(look.y - 1.15) > 1e-6) throw Error('look.y должен быть 1.15');
  sun.target.position.fromArray(SUN_TARGET);
  const shadow = sun.shadow;
  const res = compact ? 1024 : 2048;
  const span = Math.max(6.25, optical.halfX + 1.15, optical.halfZ + 1.15);
  shadow.mapSize.set(res, res);
  Object.assign(shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 11, far: 25 });
  shadow.camera.layers.enable(1);
  shadow.camera.updateProjectionMatrix();
  shadow.radius = compact ? 3.5 : 7;
  shadow.bias = -.00012;
  shadow.normalBias = .007;
  shadow.autoUpdate = false;

  scene.add(sun, sun.target, optical.shell, master);

  // All camera projections here are affine. Their extrema lie on the exact
  // rigid hull verified at build time against every GLB vertex.
  const vertices = hull.map(p => new T.Vector3().fromArray(p));
  const envelopes = { hero: null, inspect: null };
  let lighting = {
    shellGain: maps.shell.gain,
    contentsGain: maps.contents.gain,
    sofaGain: maps.sofa.gain,
    shellEncodingScale: maps.shell.encodingScale,
    contentsEncodingScale: maps.contents.encodingScale,
    sofaEncodingScale: maps.sofa.encodingScale,
    lambertPi: Math.PI,
    iblIntensity,
    sky: 1,
    sunBase: sunIntensity,
    sunIntensity: sun.intensity,
  };

  function applySky(elevation) {
    const sky = skyFactor(elevation);
    lighting = {
      ...lighting,
      sky,
      iblIntensity: iblIntensity * sky,
      sunBase: sunIntensity,
      sunIntensity: sun.intensity,
    };
    for (const item of stats.lightMats) item.material.lightMapIntensity = item.base * sky;
    for (const material of stats.iblMats) material.envMapIntensity = lighting.iblIntensity;
  }

  function measureEnvelope(aspect, inspect, canvas, viewportW) {
    const probe = camera.clone();
    const pitches = inspect ? [14, 22, 28, 40, 55, 70, 87] : [28];
    let maxX = 0, maxY = 0;
    for (let i = 0; i < 72; i++) {
      const yaw = i * 5;
      for (const pitch of pitches) {
        const ext = projectVertexExtents(probe, vertices, yaw, pitch, look);
        maxX = Math.max(maxX, ext.maxX);
        maxY = Math.max(maxY, ext.maxY);
      }
    }
    const clipHalfH = Math.max(maxY, maxX / aspect) * 1.03;
    const home = projectVertexExtents(probe, vertices, -17, 28, look);
    const mobile = viewportW <= 760;
    const minFrac = mobile ? .88 : .65;
    const maxFrac = mobile ? .95 : .73;
    const targetFrac = mobile ? .915 : .69;
    const canvasW = canvas.clientWidth || 1;
    const canvasH = canvas.clientHeight || 1;
    const homeWidth = home.maxX * 2;
    const homeHeight = home.maxY * 2;
    const vh = Math.max(2 * clipHalfH, homeWidth * canvasW / (aspect * viewportW * targetFrac));
    const widthAt = height => homeWidth * canvasW / (aspect * height);
    const heightAt = height => homeHeight * canvasH / height;
    const widthPx = widthAt(vh);
    const heightPx = heightAt(vh);
    return {
      halfH: vh / 2, maxX, maxY, clipHalfH, homeMaxX: home.maxX, homeMaxY: home.maxY,
      widthPx, heightPx, widthFrac: widthPx / viewportW, targetFrac, minFrac, maxFrac,
      inspect: !!inspect, aspect, canvasW, canvasH, pitches, yawSamples: 72, pitchMode: inspect ? '14-87' : '28-strict',
    };
  }

  function time(minutes) {
    const solar = solarDirection(date, minutes, model.north, model.location);
    if (!solar) throw Error('Солнечный solver отказал для минуты ' + minutes);
    const e = solar.elevation, c = Math.cos(e);
    const dir = new T.Vector3(solar.x * c, Math.sin(e), solar.y * c);
    sun.position.copy(sun.target.position).addScaledVector(dir, 18);
    sun.intensity = sunIntensity * T.MathUtils.smoothstep(e, 0, .31);
    sun.color.set(0xffe6ca).lerp(new T.Color(0xfff9f0), T.MathUtils.smoothstep(e, 0, .77));
    applySky(e);
    shadow.needsUpdate = true;
    return { minutes, solar, vector: dir.toArray(), lighting: { ...lighting } };
  }

  function applyDiagnosticCamera() {
    if (!diagnostic) return;
    placeCamera(camera, diagnostic.yaw, diagnostic.pitch, look);
    const aspect = diagnostic.viewport[0] / diagnostic.viewport[1];
    const halfW = diagnostic.orthoScale * Math.min(aspect, 1) / 2;
    const halfH = halfW / aspect;
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH, zoom: 1 });
    camera.updateProjectionMatrix();
  }

  function orbit(yawDeg, aspect, pitchDeg = 28, zoom = 1, inspect = 0, canvas, viewportW) {
    if (diagnostic) {
      applyDiagnosticCamera();
      return {
        diagnostic: true,
        orthoScale: diagnostic.orthoScale,
        viewport: diagnostic.viewport,
        look: look.toArray(),
      };
    }
    const width = canvas.clientWidth;
    for (const key of ['hero', 'inspect']) {
      const prev = envelopes[key];
      if (!prev || prev.aspect !== aspect || prev.canvasW !== width || prev.viewportW !== viewportW)
        envelopes[key] = { ...measureEnvelope(aspect, key === 'inspect', canvas, viewportW), viewportW };
    }
    // Ease between the two fixed framing modes. A late drag during the
    // transition must not push the silhouette through the viewport boundary.
    const blend = clamp(inspect, 0, 1);
    placeCamera(camera, yawDeg, 28 + (clamp(pitchDeg, 14, 87) - 28) * blend * blend, look);
    const half = T.MathUtils.lerp(envelopes.hero.halfH, envelopes.inspect.halfH, 1 - (1 - blend) ** 2);
    const vh = 2 * half / clamp(zoom, .78, 1.18);
    Object.assign(camera, { left: -aspect * vh / 2, right: aspect * vh / 2, top: vh / 2, bottom: -vh / 2 });
    camera.updateProjectionMatrix();
    return { ...envelopes[blend === 0 ? 'hero' : 'inspect'], halfH: half };
  }

  function silhouette(canvas, viewportW) {
    const canvasW = canvas?.clientWidth || 1;
    const canvasH = canvas?.clientHeight || 1;
    const viewW = viewportW || canvasW;
    const point = new T.Vector3();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, clipped = false;
    camera.updateMatrixWorld();
    for (const sample of vertices) {
      point.copy(sample).project(camera);
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
      if (Math.abs(point.x) > 1.001 || Math.abs(point.y) > 1.001 || point.z < -1 || point.z > 1) clipped = true;
    }
    const widthPx = (maxX - minX) * .5 * canvasW;
    const heightPx = (maxY - minY) * .5 * canvasH;
    return {
      minX, maxX, minY, maxY, widthPx, heightPx,
      widthFracViewport: widthPx / viewW,
      widthFracCanvas: widthPx / canvasW,
      heightFracCanvas: heightPx / canvasH,
      clipped, canvasW, canvasH, viewportW: viewW,
    };
  }

  function extent() {
    const sil = silhouette({ clientWidth: 1, clientHeight: 1 }, 1);
    return Math.max(Math.abs(sil.minX), Math.abs(sil.maxX), Math.abs(sil.minY), Math.abs(sil.maxY));
  }

  if (diagnostic) applyDiagnosticCamera();

  return {
    scene, camera, sun, time, orbit, extent, silhouette, optical, stats, look, vertices: sourceVertices,
    iblIntensity, sunIntensity, diagnostic,
    report() {
      return {
        vertices: sourceVertices, supportVertices: vertices.length,
        walls: optical.wallCount,
        openings: optical.openingCount,
        opticalMeshes: 1,
        visibleMeshes: stats.primitives,
        meshNodes: stats.meshNodes,
        primitives: stats.primitives,
        triangles: stats.triangles,
        uv1Nodes: stats.uv1Nodes,
        uv1ByMap: stats.uv1ByMap,
        casters: stats.casters,
        receivers: stats.receivers,
        glass: stats.glass,
        minor: stats.minor,
        roleCounts: stats.roleCounts,
        matchedNames: stats.atlasNodes,
        roleMap: stats.roleMap,
        bounds: {
          min: stats.bounds.min.toArray(),
          max: stats.bounds.max.toArray(),
          center: stats.center.toArray(),
        },
        look: look.toArray(),
        sunTarget: sun.target.position.toArray(),
        shadow: {
          span, near: shadow.camera.near, far: shadow.camera.far,
          mapSize: [shadow.mapSize.x, shadow.mapSize.y],
        },
        envelopes,
        lighting: { ...lighting, envMapAssigned: true, sceneEnvironment: scene.environment },
        lightMaps: {
          shell: {
            channel: maps.shell.texture.channel,
            flipY: maps.shell.texture.flipY,
            colorSpace: maps.shell.texture.colorSpace,
            encodingScale: maps.shell.encodingScale,
            gain: maps.shell.gain,
          },
          contents: {
            channel: maps.contents.texture.channel,
            flipY: maps.contents.texture.flipY,
            colorSpace: maps.contents.texture.colorSpace,
            encodingScale: maps.contents.encodingScale,
            gain: maps.contents.gain,
          },
          sofa: {
            channel: maps.sofa.texture.channel,
            flipY: maps.sofa.texture.flipY,
            colorSpace: maps.sofa.texture.colorSpace,
            encodingScale: maps.sofa.encodingScale,
            gain: maps.sofa.gain,
          },
        },
        sun: {
          base: sunIntensity,
          intensity: sun.intensity,
          direction: sun.position.clone().sub(sun.target.position).normalize().toArray(),
        },
        ibl: {
          source: 'RoomEnvironment-PMREM',
          intensity: lighting.iblIntensity,
          perMaterial: true,
          sceneEnvironment: null,
          receivers: ['glass', 'minor_ibl'],
        },
        diagnostic: diagnostic ? { ...diagnostic } : null,
      };
    },
  };
}
