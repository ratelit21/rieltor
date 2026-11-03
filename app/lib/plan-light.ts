export type Point = readonly [number, number];
export type PlanOpening = { from: number; to: number; sill: number; head: number; kind: "window" | "door"; frame?: number };
export type PlanWall = { a: Point; b: Point; exterior: boolean; openings: readonly PlanOpening[] };
export type PlanRegion = { id: string; label: string; polygon: readonly Point[] };
export type PlanLightModel = {
  version: 1;
  assetHash: string;
  revision: string;
  width: number;
  height: number;
  pixelsPerMeter: number;
  ceiling: number;
  north: number;
  demonstration: boolean;
  location: { latitude: number; longitude: number; utcOffset: number };
  regions: readonly PlanRegion[];
  walls: readonly PlanWall[];
};

export function matchingLightModel(asset: { planHash: string; planWidth: number; planHeight: number; lightModel?: PlanLightModel }) {
  const model = asset.lightModel;
  return model?.version === 1 && model.assetHash === asset.planHash && model.width === asset.planWidth && model.height === asset.planHeight
    && Number.isFinite(model.north) && model.north >= 0 && model.north < 360
    && Number.isFinite(model.location?.latitude) && Math.abs(model.location.latitude) <= 90
    && Number.isFinite(model.location?.longitude) && Math.abs(model.location.longitude) <= 180
    && Number.isFinite(model.location?.utcOffset) && Math.abs(model.location.utcOffset) <= 14
    && Number.isFinite(model.pixelsPerMeter) && model.pixelsPerMeter > 0 && Number.isFinite(model.ceiling) && model.ceiling > 0
    && Array.isArray(model.regions) && model.regions.length > 0 && Array.isArray(model.walls) && model.walls.length >= 4 ? model : undefined;
}

// Approximate solar direction: NOAA General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function solarDirection(date: string, minutes: number, north: number, location: PlanLightModel["location"]) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(minutes) || minutes < 0 || minutes >= 1440 || !Number.isFinite(north)
    || !Number.isFinite(location.latitude) || Math.abs(location.latitude) > 90 || !Number.isFinite(location.longitude) || Math.abs(location.longitude) > 180
    || !Number.isFinite(location.utcOffset) || Math.abs(location.utcOffset) > 14) return null;
  const stamp = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date) return null;
  const year = new Date(stamp).getUTCFullYear();
  const daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const day = Math.floor((stamp - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const radians = Math.PI / 180;
  const latitude = location.latitude * radians;
  const gamma = 2 * Math.PI / daysInYear * (day - 1 + (minutes / 60 - 12) / 24);
  const equation = 229.18 * (.000075 + .001868 * Math.cos(gamma) - .032077 * Math.sin(gamma) - .014615 * Math.cos(2 * gamma) - .040849 * Math.sin(2 * gamma));
  const declination = .006918 - .399912 * Math.cos(gamma) + .070257 * Math.sin(gamma) - .006758 * Math.cos(2 * gamma) + .000907 * Math.sin(2 * gamma) - .002697 * Math.cos(3 * gamma) + .00148 * Math.sin(3 * gamma);
  const hour = ((minutes + equation + 4 * location.longitude - 60 * location.utcOffset) / 4 - 180) * radians;
  const sine = Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hour);
  const elevation = Math.asin(Math.max(-1, Math.min(1, sine)));
  const azimuth = Math.atan2(Math.sin(hour), Math.cos(hour) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude)) + Math.PI;
  const angle = azimuth + north * radians;
  return { aboveHorizon: elevation > 0, elevation, azimuth, x: Math.sin(angle), y: -Math.cos(angle) };
}

export type SolarPosition = NonNullable<ReturnType<typeof solarDirection>>;

export function validSolarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
}

export function todayAtLocation(location: PlanLightModel["location"], stamp = Date.now()) {
  return new Date(stamp + location.utcOffset * 3600000).toISOString().slice(0, 10);
}

/** Civil-day rise/set, including the standard apparent-horizon correction. */
export function solarDay(date: string, location: PlanLightModel["location"]) {
  const elevation = (minute: number) => solarDirection(date, minute, 0, location)?.elevation;
  const first = elevation(0);
  if (first === undefined || !Number.isFinite(first)) return null;
  const horizon = -.833 * Math.PI / 180;
  let previous = first;
  let sunrise: number | null = null, sunset: number | null = null;
  let peak = first, noon = 0;
  const crossing = (from: number, to: number, rising: boolean) => {
    for (let i = 0; i < 12; i++) {
      const middle = (from + to) / 2;
      if (((elevation(middle) ?? -Math.PI) > horizon) === rising) to = middle; else from = middle;
    }
    return (from + to) / 2;
  };
  for (let minute = 5; minute <= 1440; minute += 5) {
    const end = Math.min(minute, 1439.99);
    const current = elevation(end);
    if (current === undefined || !Number.isFinite(current)) return null;
    if (current > peak) { peak = current; noon = end; }
    if (previous <= horizon && current > horizon) sunrise = crossing(minute - 5, end, true);
    if (previous > horizon && current <= horizon) sunset = crossing(minute - 5, end, false);
    previous = current;
  }
  if (peak <= horizon) return { kind: "night" as const, start: 0, end: 1439, noon: 720, sunrise: null, sunset: null };
  const start = sunrise ?? 0, end = sunset ?? 1439;
  return { kind: sunrise === null && sunset === null ? "day" as const : "normal" as const, start, end: Math.max(start + 1, end), noon, sunrise, sunset };
}

export function pointInPolygon(x: number, y: number, polygon: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/** Trace from a point on the floor towards the sun, through window/door apertures. */
export function receivesSun(model: PlanLightModel, x: number, y: number, sun: SolarPosition, sampleHeight = 0, includeFrames = true) {
  if (!sun.aboveHorizon) return false;
  const rise = Math.tan(sun.elevation) / model.pixelsPerMeter;
  const roofDistance = (model.ceiling - sampleHeight) / rise;
  let exteriorCrossings = 0;
  for (const wall of model.walls) {
    const wx = wall.b[0] - wall.a[0], wy = wall.b[1] - wall.a[1];
    const denominator = sun.x * wy - sun.y * wx;
    if (Math.abs(denominator) < 1e-9) continue;
    const ax = wall.a[0] - x, ay = wall.a[1] - y;
    const distance = (ax * wy - ay * wx) / denominator;
    const along = (ax * sun.y - ay * sun.x) / denominator;
    if (distance < .001 || distance >= roofDistance || along < 0 || along > 1) continue;
    const height = sampleHeight + distance * rise;
    const length = Math.hypot(wx, wy);
    const aperture = wall.openings.some(opening => {
      if (along <= opening.from || along >= opening.to || height <= opening.sill || height >= opening.head) return false;
      if (opening.kind === "door") return !wall.exterior;
      if (includeFrames && opening.frame) {
        if (Math.abs(along - (opening.from + opening.to) / 2) * length < opening.frame * model.pixelsPerMeter / 2) return false;
        if (Math.abs(height - (opening.sill + opening.head) / 2) < opening.frame / 2) return false;
      }
      return true;
    });
    if (!aperture) return false;
    if (wall.exterior) exteriorCrossings++;
  }
  // At ceiling height the ray must be outside the building, including re-entrant wings.
  return exteriorCrossings % 2 === 1;
}

export function prepareFloor(model: PlanLightModel, maxEdge = 560) {
  const scale = Math.min(1, maxEdge / Math.max(model.width, model.height));
  const width = Math.max(1, Math.round(model.width * scale));
  const height = Math.max(1, Math.round(model.height * scale));
  const room = new Int16Array(width * height).fill(-1);
  const barrier = new Uint8Array(width * height);
  for (const wall of model.walls) {
    const dx = (wall.b[0] - wall.a[0]) * scale, dy = (wall.b[1] - wall.a[1]) * scale;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      if (wall.openings.some(opening => opening.kind === "door" && t > opening.from && t < opening.to)) continue;
      const x = Math.floor(wall.a[0] * scale + dx * t), y = Math.floor(wall.a[1] * scale + dy * t);
      if (x >= 0 && x < width && y >= 0 && y < height) barrier[y * width + x] = 1;
    }
  }
  const totals = model.regions.map(() => 0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = model.regions.findIndex(region => pointInPolygon((x + .5) / scale, (y + .5) / scale, region.polygon));
    if (index >= 0) { room[y * width + x] = index; totals[index]++; }
  }
  return { width, height, scale, room, barrier, totals };
}

/** Smooth only along uninterrupted runs of the same room, never through a wall. */
function softenRooms(input: Float32Array, room: Int16Array, barrier: Uint8Array, width: number, height: number, radius: number, vertical: boolean) {
  const output = new Float32Array(input.length);
  const lines = vertical ? width : height, length = vertical ? height : width;
  const at = (line: number, offset: number) => vertical ? offset * width + line : line * width + offset;
  for (let line = 0; line < lines; line++) {
    let start = 0;
    while (start < length) {
      const id = room[at(line, start)];
      if (id < 0 || barrier[at(line, start)]) { start++; continue; }
      let end = start + 1;
      while (end < length && room[at(line, end)] === id && !barrier[at(line, end)]) end++;
      let sum = 0, left = start, right = start;
      for (let position = start; position < end; position++) {
        const nextRight = Math.min(end, position + radius + 1);
        while (right < nextRight) sum += input[at(line, right++)];
        const nextLeft = Math.max(start, position - radius);
        while (left < nextLeft) sum -= input[at(line, left++)];
        output[at(line, position)] = sum / (right - left);
      }
      start = end;
    }
  }
  return output;
}

export function renderLightField(model: PlanLightModel, floor: ReturnType<typeof prepareFloor>, sun: SolarPosition) {
  const { width, height, scale, room, barrier } = floor;
  let wash = new Float32Array(width * height);
  const lit = model.regions.map(() => 0);
  const exposure = model.regions.map(() => 0);
  if (sun.aboveHorizon) {
    for (let i = 0; i < room.length; i++) {
      if (room[i] < 0) continue;
      const x = (i % width + .5) / scale, y = (Math.floor(i / width) + .5) / scale;
      const onFloor = receivesSun(model, x, y, sun);
      if (onFloor) lit[room[i]]++;
      // A plan represents a room, not only its floor: low winter rays can reach higher surfaces.
      const strength = onFloor ? 1 : receivesSun(model, x, y, sun, model.ceiling * .42, false) ? .82
        : receivesSun(model, x, y, sun, model.ceiling * .7, false) ? .58 : 0;
      wash[i] = strength;
      if (strength > 0) exposure[room[i]]++;
    }
    const radius = Math.max(3, Math.round(model.pixelsPerMeter * scale * .38));
    for (let pass = 0; pass < 3; pass++) {
      wash = softenRooms(wash, room, barrier, width, height, radius, false);
      wash = softenRooms(wash, room, barrier, width, height, radius, true);
    }
  }
  const pixels = new Uint8ClampedArray(width * height * 4);
  const daylight = Math.max(0, Math.min(1, (sun.elevation * 180 / Math.PI + 6) / 16));
  for (let i = 0; i < room.length; i++) {
    if (room[i] < 0) continue;
    let strength = wash[i];
    // Restore the thin barrier's display pixels without diffusing energy through it.
    if (barrier[i]) {
      let sum = 0, count = 0;
      const x = i % width, y = Math.floor(i / width);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy, neighbor = yy * width + xx;
        if (xx >= 0 && xx < width && yy >= 0 && yy < height && room[neighbor] === room[i] && !barrier[neighbor]) { sum += wash[neighbor]; count++; }
      }
      strength = count ? sum / count : 0;
    }
    const warmth = Math.sqrt(Math.max(0, Math.min(1, strength))) * Math.min(1, daylight * 1.5);
    const p = i * 4;
    const shadeAlpha = (46 - daylight * 15) * (1 - warmth);
    const sunAlpha = 180 * warmth;
    const alpha = shadeAlpha + sunAlpha;
    // Blend premultiplied colours so soft edges stay golden rather than muddy grey.
    pixels[p] = (135 * shadeAlpha + 255 * sunAlpha) / alpha;
    pixels[p + 1] = (119 * shadeAlpha + 205 * sunAlpha) / alpha;
    pixels[p + 2] = (135 * shadeAlpha + 88 * sunAlpha) / alpha;
    pixels[p + 3] = alpha;
  }
  return { width, height, pixels, lit, exposure };
}
