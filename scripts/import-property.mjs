import { readFile, writeFile, mkdir, rename, copyFile, open, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const check = (condition, message) => { if (!condition) throw new Error(message); };
const finite = value => typeof value === 'number' && Number.isFinite(value);
const slug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length < 90;

export function validateModel(model, width, height) {
  if (!model) return;
  check(model.version === 1 && model.width === width && model.height === height, 'Geometry dimensions do not match the source image');
  check(finite(model.pixelsPerMeter) && model.pixelsPerMeter > 0 && model.pixelsPerMeter < 2000, 'Invalid scale');
  check(finite(model.ceiling) && model.ceiling > 1 && model.ceiling < 6, 'Invalid ceiling');
  check(finite(model.north) && model.north >= 0 && model.north < 360, 'Invalid north');
  check(model.demonstration === true, 'This importer currently accepts demonstration geometry only');
  const loc = model.location;
  check(loc && finite(loc.latitude) && Math.abs(loc.latitude) <= 90 && finite(loc.longitude) && Math.abs(loc.longitude) <= 180 && finite(loc.utcOffset) && Math.abs(loc.utcOffset) <= 14, 'Invalid location');
  const point = p => Array.isArray(p) && p.length === 2 && finite(p[0]) && finite(p[1]) && p[0] >= 0 && p[0] <= width && p[1] >= 0 && p[1] <= height;
  check(Array.isArray(model.regions) && model.regions.length > 0 && model.regions.length <= 30, 'Invalid rooms');
  const ids = new Set();
  for (const region of model.regions) {
    check(slug(region.id) && !ids.has(region.id) && typeof region.label === 'string' && region.label.length < 100, 'Invalid room identifier');
    ids.add(region.id);
    check(Array.isArray(region.polygon) && region.polygon.length >= 3 && region.polygon.length <= 100 && region.polygon.every(point), 'Invalid room polygon');
    const twiceArea = region.polygon.reduce((sum, p, i, a) => { const q = a[(i + 1) % a.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
    check(Math.abs(twiceArea) > 1, 'Empty room polygon');
  }
  check(Array.isArray(model.walls) && model.walls.length >= 4 && model.walls.length <= 150, 'Invalid walls');
  for (const wall of model.walls) {
    check(point(wall.a) && point(wall.b) && Math.hypot(wall.a[0] - wall.b[0], wall.a[1] - wall.b[1]) > .1 && typeof wall.exterior === 'boolean', 'Invalid wall');
    check(Array.isArray(wall.openings) && wall.openings.length < 30, 'Invalid apertures');
    for (const opening of wall.openings) {
      check(['window', 'door'].includes(opening.kind) && finite(opening.from) && finite(opening.to) && opening.from >= 0 && opening.to <= 1 && opening.to > opening.from, 'Invalid aperture position');
      check(finite(opening.sill) && finite(opening.head) && opening.sill >= 0 && opening.head > opening.sill && opening.head <= model.ceiling, 'Invalid aperture height');
      check(opening.frame === undefined || finite(opening.frame) && opening.frame >= 0 && opening.frame < .2, 'Invalid frame');
    }
  }
}

export async function importProperty(manifestPath, imagePath, root = process.cwd()) {
  const manifestBytes = await readFile(manifestPath);
  check(manifestBytes.length <= 200_000, 'Manifest too large');
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  const input = await readFile(imagePath);
  check(input.length > 0 && input.length <= 20_000_000, 'Image too large');
  const sourceHash = hash(input);
  check(manifest.sourceSha256 === sourceHash, 'Source changed: geometry must be checked against this exact file');
  const p = manifest.property;
  check(p && slug(p.id) && slug(p.slug) && slug(p.districtSlug) && slug(p.complexSlug), 'Invalid property identifiers');
  for (const field of ['title', 'district', 'complex', 'completion', 'floor', 'finish', 'comment']) check(typeof p[field] === 'string' && p[field].trim().length > 0 && p[field].length < 1000, `Invalid ${field}`);
  check(p.demonstration === true && Number.isSafeInteger(p.price) && p.price > 0 && p.price < 1_000_000_000 && Number.isInteger(p.rooms) && p.rooms >= 0 && p.rooms <= 10, 'Invalid property data');
  check(p.area === null || finite(p.area) && p.area > 0 && p.area < 1000, 'Invalid area');
  const metadata = await sharp(input, { limitInputPixels: 24_000_000 }).metadata();
  check(['png', 'jpeg', 'webp'].includes(metadata.format) && metadata.width >= 200 && metadata.height >= 150 && metadata.width * metadata.height <= 24_000_000 && (!metadata.pages || metadata.pages === 1), 'A single PNG/JPEG/WebP plan is required');
  check(!metadata.orientation || metadata.orientation === 1, 'Rotate the original and recheck geometry before import');
  validateModel(manifest.lightModel, metadata.width, metadata.height);
  const rgba = await sharp(input, { limitInputPixels: 24_000_000 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (manifest.removeWhiteBackground === true) {
    for (let i = 0; i < rgba.data.length; i += 4) if (rgba.data[i] === 255 && rgba.data[i + 1] === 255 && rgba.data[i + 2] === 255) rgba.data[i + 3] = 0;
  }
  const output = await sharp(rgba.data, { raw: rgba.info }).webp({ lossless: true }).toBuffer();
  const planHash = hash(output);
  const filename = `${p.id}-${planHash.slice(0, 12)}.webp`;
  const store = path.join(root, 'app/lib/catalogue.json');
  await mkdir(path.join(root, 'private/property-originals'), { recursive: true });
  const lockPath = path.join(root, 'private/property-originals/import.lock');
  const lock = await open(lockPath, 'wx');
  try {
    let catalogue = [];
    try { catalogue = JSON.parse(await readFile(store, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    check(Array.isArray(catalogue), 'Invalid existing catalogue');
    check(!catalogue.some(item => item.slug === p.slug && item.id !== p.id || item.id === p.id && item.slug !== p.slug), 'Identifier conflict');
    const record = {
      id: p.id, slug: p.slug, title: p.title, rooms: p.rooms, area: p.area, price: p.price,
      district: p.district, districtSlug: p.districtSlug, complex: p.complex, complexSlug: p.complexSlug,
      completion: p.completion, floor: p.floor, finish: p.finish, comment: p.comment, demonstration: true,
      plan: `/images/plans/${filename}`, planWidth: metadata.width, planHeight: metadata.height, planHash,
      ...(manifest.lightModel ? { lightModel: { ...manifest.lightModel, assetHash: planHash, revision: hash(Buffer.from(JSON.stringify(manifest.lightModel))) } } : {}),
      source: { filename: path.basename(imagePath), sha256: sourceHash },
    };
    await mkdir(path.join(root, 'public/images/plans'), { recursive: true });
    await mkdir(path.join(root, 'private/property-originals'), { recursive: true });
    await mkdir(path.dirname(store), { recursive: true });
    await copyFile(imagePath, path.join(root, 'private/property-originals', `${sourceHash}.${metadata.format === 'jpeg' ? 'jpg' : metadata.format}`));
    await writeFile(path.join(root, 'public/images/plans', filename), output);
    const existing = catalogue.findIndex(item => item.id === p.id);
    if (existing < 0) catalogue.push(record); else catalogue[existing] = record;
    const temporary = `${store}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(catalogue, null, 2) + '\n');
    await rename(temporary, store);
    return record;
  } finally { await lock.close(); await unlink(lockPath); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    check(process.argv.length === 4, 'Usage: node scripts/import-property.mjs manifest.json plan.png');
    const result = await importProperty(process.argv[2], process.argv[3]);
    console.log(`Imported ${result.slug}: ${result.planWidth}x${result.planHeight}, ${result.lightModel ? 'light geometry attached' : 'plan only'}`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
