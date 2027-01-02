// Runtime bodies and immutable DCC inputs are separate identities.
export const pins = {
  originalPlan: '6b121ca704cf75752d786151d05ce67652ae9669bfba4e7b4966340700ba5a33',
  dccPlan: '9228332e8d5482779345f90ebf0a07582a93599a8bde9909f8cd11f7520f47d9',
  dccManifest: 'a12636b3fae94baa89878e21c9b319603c94d6566ea3d7da97342a252a370683',
  dccAttribution: '4e5baa09e6aaf8a8a6e278095cf673ff2d3e71ae5c0284c369b737a7d8283958',
  plan: '876442e6bed3d5001d1173e25e07973a63d0339643f14f0ce974d80578fe6e01',
  image: 'bdae6f0b5d707aa9566389712dd910eee863ad13d6588b449ea003b88e2a4e01',
  revision: '7aabcb24c1d0e686e54a8170eded04cea6c571fac315772991b9e1c4015c5ff4',
  solver: '1a3db6f5fa25f8163b44e799996c9439bebb19081f745f3d624f71541567b1c0',
  motion: 'f5e6c0dfe0b759b3c814a55d05eaabbd2568cb1ec3b68f33d2a81a5e9dfced51',
  manifest: '0f4875297a0293a5e93ae7a0c4a25fb51f3c054ca24eaa413f08d463679101af',
  attribution: '14ca654fe5705fe5115cee77053406fe05b2c2182d4cd9d0518a62ce2b734877',
  receipt: 'c829c8c5f7b1a823409e2e399ab3b1088f61159f822a14da479d626b760cc60b',
  master: '3a8a20e25ff106766a6effd490270b0d721ddb6ccddda74f5dad294a083dbb92',
  shell: 'bb121b884e3136d417446688919bb927d7bb9539fe1c23bfebaeff97804d9d00',
  contents: '9f9e9974eaf78dbcff6ded00c23474a468dad5fac7baec2b30407debe4e48529',
  sofa: '81d0c87bfa2c9787ddfde95e1a358bcf589609280ebc7696c3dc4cb90291b509',
};
export const atlases = ['shell','contents','sofa'];
export const counts = {
  meshNodes:376, primitives:388, triangles:176737, opaque:367,
  shell:104, contents:256, sofa:7, glass:6, minor_ibl:3, walls:25, openings:8, regions:4,
};
const bounds=[[-5.004003524780273,-0.20999999344348907,-2.754183530807495],
  [5.004003524780273,2.700000047683716,2.7498183250427246]];
export function checkPlan(pack,receipt,attribution) {
  const m=pack.model;
  if(m.walls.length!==counts.walls || m.regions.length!==counts.regions ||
    m.walls.reduce((n,w)=>n+w.openings.length,0)!==counts.openings ||
    m.assetHash!==pins.image || m.revision!==pins.revision ||
    pack.lineage.dcc_plan_sha256!==pins.dccPlan || pack.lineage.original_source_sha256!==pins.originalPlan ||
    receipt.source_plan_sha256!==pins.dccPlan || receipt.source_sun_intensity!==5.1 ||
    attribution.source_plan.sha256!==pins.dccPlan || attribution.original_source_plan.sha256!==pins.originalPlan ||
    attribution.runtime_plan.sha256!==pins.plan || attribution.original_attribution_sha256!==pins.dccAttribution)
    throw Error('Неверная версия плана или источника');
}
export function checkSource(m) {
  if (m?.source_plan_sha256!==pins.dccPlan || m.source_plan.sha256!==pins.dccPlan ||
      m.source_plan.original_source_sha256!==pins.originalPlan || m.dcc_manifest_sha256!==pins.dccManifest ||
      m.runtime_plan_sha256!==pins.plan || m.runtime_plan.sha256!==pins.plan ||
      m.runtime_plan.assetHash!==pins.image || m.runtime_plan.revision!==pins.revision ||
      m.runtime_attribution_sha256!==pins.attribution || m.source_plan.walls!==counts.walls ||
      m.source_plan.regions!==counts.regions || m.source_plan.apertures!==counts.openings ||
      m.source_plan.nominal_gross_m2!==55 || JSON.stringify(m.bounds_gltf_m)!==JSON.stringify(bounds) ||
      m.master?.sha256!==pins.master || m.master.file!=='assets/master.glb' || m.master.bytes!==11248736 ||
      m.master.mesh_nodes!==counts.meshNodes || m.master.triangles!==counts.triangles ||
      m.master.primitives!==counts.primitives || m.mesh_roles?.length!==counts.meshNodes)
    throw Error('Неверная версия модели или плана');
  for (const key of [...atlases,'glass','minor_ibl'])
    if (m.role_counts[key]!==counts[key]) throw Error('Неверное число ролей '+key);
  for (const key of atlases) {
    const map = m.lightmaps[key];
    if (map.path !== 'assets/irradiance-' + key + '.png' || map.receivers !== counts[key] ||
        map.sha256!==pins[key] || map.bytes!==({shell:1125341,contents:1169785,sofa:1687441})[key] ||
        map.encoding_scale !== 1 || map.samples !== 96 || map.resolution.join('x') !== '2048x2048' ||
        !map.encoding.startsWith('RGB8 linear NoColorSpace flipY=false channel1'))
      throw Error('Неверная карта ' + key);
  }
  for (const role of m.mesh_roles) {
    if (!role.receive_dynamic_sun || (role.atlas === 'glass' && role.cast_dynamic_sun) ||
        (role.atlas === 'shell' && role.cast_dynamic_sun && !/^(bed_)?door_(real_|hinge_|handle_)/.test(role.name)))
      throw Error('Конфликт оптической оболочки и роли ' + role.name);
  }
}
