import * as T from 'three';

const box = new T.BoxGeometry();

class Batch {
  pos = [];
  norm = [];
  idx = [];
  add(x, y, z, w, h, d) {
    const base = this.pos.length / 3;
    const p = box.attributes.position, n = box.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(x + p.getX(i) * w, y + p.getY(i) * h, z + p.getZ(i) * d);
      this.norm.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    for (const i of box.index.array) this.idx.push(base + i);
  }
  mesh(name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3));
    g.setIndex(this.idx);
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide }));
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    return mesh;
  }
}

export function assertPlan(pack) {
  const model = pack?.model ?? pack;
  if (!model || model.version !== 1) throw Error('live-model.json: нет model.version=1');
  if (!Array.isArray(model.walls) || model.walls.length < 20) throw Error('План обрезан: walls=' + (model.walls?.length ?? 0));
  if (!Array.isArray(model.regions) || model.regions.length !== 4) throw Error('Ожидались 4 комнаты исходного плана');
  if (!(model.pixelsPerMeter > 0) || !(model.ceiling > 0)) throw Error('Нет масштаба или высоты потолка');
  if (model.location?.latitude !== 54.7 || model.location?.longitude !== 56 || model.location?.utcOffset !== 5)
    throw Error('Ожидалась Уфа 54.7/56 UTC+5');
  if (model.north !== 160) throw Error('Ожидался north=160 исходного плана');
  for (const wall of model.walls) {
    if (!Array.isArray(wall.a) || !Array.isArray(wall.b) || !Array.isArray(wall.openings))
      throw Error('Повреждён сегмент стены');
    if (wall.a[0] !== wall.b[0] && wall.a[1] !== wall.b[1]) throw Error('Стена не осевая');
  }
  return model;
}

// Hidden full-height optical shell from the adapted 55 m² plan: roof + walls with true apertures.
export function buildOpticalShell(model) {
  const { width, height, pixelsPerMeter: s, ceiling, walls } = model;
  const X = x => (x - width / 2) / s, Z = y => (y - height / 2) / s;
  const halfX = Math.max(...walls.flatMap(w => [X(w.a[0]), X(w.b[0])]));
  const halfZ = Math.max(...walls.flatMap(w => [Z(w.a[1]), Z(w.b[1])]));
  const hidden = new Batch();
  hidden.add(0, ceiling + .009, 0, 2 * halfX + .012, .018, 2 * halfZ + .012);
  let openings = 0;
  for (const source of walls) {
    const { a, b, exterior, openings: holes } = source;
    const alongX = a[1] === b[1];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) / s;
    function segment(start, end, lo, hi) {
      if (end <= start || hi <= lo) return;
      const mid = (start + end) / 2, size = (end - start) * length + .012;
      hidden.add(
        X(a[0] + (b[0] - a[0]) * mid), (lo + hi) / 2, Z(a[1] + (b[1] - a[1]) * mid),
        alongX ? size : .012, hi - lo, alongX ? .012 : size,
      );
    }
    let prev = 0;
    for (const hole of holes) {
      const { from, to, kind, sill, head } = hole;
      segment(prev, from, 0, ceiling);
      prev = to;
      openings++;
      if (kind === 'door') {
        segment(from, to, exterior ? 0 : head, ceiling);
        continue;
      }
      if (kind !== 'window') throw Error('Неизвестный проём ' + kind);
      segment(from, to, 0, sill);
      segment(from, to, head, ceiling);
    }
    segment(prev, 1, 0, ceiling);
  }
  const shell = hidden.mesh('optical-source-shell');
  shell.layers.set(1);
  return { shell, halfX, halfZ, wallCount: walls.length, openingCount: openings };
}
