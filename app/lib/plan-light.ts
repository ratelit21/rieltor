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

// Approximate solar direction: NOAA General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function solarDirection(date: string, minutes: number, north: number, location: PlanLightModel["location"]) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(minutes) || minutes < 0 || minutes >= 1440 || !Number.isFinite(north)) return null;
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

export function pointInPolygon(x: number, y: number, polygon: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/** Trace from a point on the floor towards the sun, through window/door apertures. */
export function receivesSun(model: PlanLightModel, x: number, y: number, sun: SolarPosition) {
  if (!sun.aboveHorizon) return false;
  const rise = Math.tan(sun.elevation) / model.pixelsPerMeter;
  const roofDistance = model.ceiling / rise;
  let exteriorCrossings = 0;
  for (const wall of model.walls) {
    const wx = wall.b[0] - wall.a[0], wy = wall.b[1] - wall.a[1];
    const denominator = sun.x * wy - sun.y * wx;
    if (Math.abs(denominator) < 1e-9) continue;
    const ax = wall.a[0] - x, ay = wall.a[1] - y;
    const distance = (ax * wy - ay * wx) / denominator;
    const along = (ax * sun.y - ay * sun.x) / denominator;
    if (distance < .001 || distance >= roofDistance || along < 0 || along > 1) continue;
    const height = distance * rise;
    const length = Math.hypot(wx, wy);
    const aperture = wall.openings.some(opening => {
      if (along <= opening.from || along >= opening.to || height <= opening.sill || height >= opening.head) return false;
      if (opening.kind === "door") return !wall.exterior;
      if (opening.frame) {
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
  const totals = model.regions.map(() => 0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = model.regions.findIndex(region => pointInPolygon((x + .5) / scale, (y + .5) / scale, region.polygon));
    if (index >= 0) { room[y * width + x] = index; totals[index]++; }
  }
  return { width, height, scale, room, totals };
}

export function renderLightField(model: PlanLightModel, floor: ReturnType<typeof prepareFloor>, sun: SolarPosition) {
  const { width, height, scale, room } = floor;
  const mask = new Uint8Array(width * height);
  const lit = model.regions.map(() => 0);
  for (let i = 0; i < room.length; i++) {
    if (room[i] < 0) continue;
    if (receivesSun(model, (i % width + .5) / scale, (Math.floor(i / width) + .5) / scale, sun)) { mask[i] = 1; lit[room[i]]++; }
  }
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x;
    if (room[index] < 0) continue;
    let light = 0, samples = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < width && yy >= 0 && yy < height && room[yy * width + xx] === room[index]) { light += mask[yy * width + xx]; samples++; }
    }
    const blend = light / samples;
    const p = index * 4;
    pixels[p] = 92 + blend * 163;
    pixels[p + 1] = 71 + blend * 147;
    pixels[p + 2] = 77 + blend * 59;
    pixels[p + 3] = (sun.aboveHorizon ? 54 : 72) + blend * 58;
  }
  return { width, height, pixels, lit };
}
