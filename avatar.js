// Avatar colours, shared by the home page preview and the game
export const PARTS = [['head','Head',0xf5cd30],['torso','Torso',0x0d69ac],['larm','Left arm',0xf5cd30],['rarm','Right arm',0xf5cd30],['lleg','Left leg',0xa4bd47],['rleg','Right leg',0xa4bd47]];
const NAMES = [/^Head/, /^Torso/, /^Left.?Arm/, /^Right.?Arm/, /^Left.?Leg/, /^Right.?Leg/];
const valid = v => Number.isInteger(v) && v >= 0 && v <= 0xffffff;
export const cleanColors = list => PARTS.map((p, i) => valid(list?.[i]) ? list[i] : p[2]);
export function loadColors() { try { return cleanColors(JSON.parse(localStorage.getItem('rold-colors'))); } catch { return cleanColors(); } }
export const saveColors = c => localStorage.setItem('rold-colors', JSON.stringify(c));
let face = null;
const painted = new WeakSet(); // not userData: clones copy that and would share one set of colours
// keep only the dark face pixels of the original texture, white elsewhere, so limb colours tint it
function faceTexture(THREE, map) {
  if (face) return face;
  const c = document.createElement('canvas'); c.width = map.image.width; c.height = map.image.height;
  const g = c.getContext('2d'); g.drawImage(map.image, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) { const dark = d.data[i] + d.data[i+1] + d.data[i+2] < 150; d.data.fill(dark ? 0 : 255, i, i + 3); d.data[i+3] = 255; }
  g.putImageData(d, 0, 0);
  face = new THREE.CanvasTexture(c); face.flipY = false; face.colorSpace = THREE.SRGBColorSpace;
  return face;
}
export function applyColors(THREE, root, colors) {
  root.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    if (!painted.has(mesh)) {
      const source = mesh.material.map;
      mesh.geometry = mesh.geometry.clone(); mesh.material = mesh.material.clone();
      mesh.material.map = faceTexture(THREE, source); mesh.material.vertexColors = true; mesh.material.needsUpdate = true;
      painted.add(mesh);
    }
    const geo = mesh.geometry, joint = geo.attributes.skinIndex, weight = geo.attributes.skinWeight;
    const part = mesh.skeleton.bones.map(b => Math.max(0, NAMES.findIndex(r => r.test(b.name))));
    const palette = cleanColors(colors).map(h => new THREE.Color(h));
    const out = new Float32Array(joint.count * 3);
    for (let v = 0; v < joint.count; v++) {
      let best = 0, top = -1;
      for (let k = 0; k < 4; k++) if (weight.getComponent(v, k) > top) { top = weight.getComponent(v, k); best = joint.getComponent(v, k); }
      palette[part[best]].toArray(out, v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
  });
}
// small front view in the player's colours, for lists
export function avatarSVG(colors) {
  const [h, t, la, ra, ll, rl] = cleanColors(colors).map(c => '#' + c.toString(16).padStart(6, '0'));
  const r = (x, y, w, ht, f) => `<rect x="${x}" y="${y}" width="${w}" height="${ht}" fill="${f}" stroke="#0004" stroke-width=".5"/>`;
  return `<svg viewBox="0 0 40 46" width="36" height="42" aria-hidden="true">${r(14,2,12,11,h)}<path d="M17 6v2M23 6v2M17 10q3 2 6 0" stroke="#111" fill="none"/>${r(10,13,20,17,t)}${r(1,13,9,17,ra)}${r(30,13,9,17,la)}${r(10,30,10,15,rl)}${r(20,30,10,15,ll)}</svg>`;
}
// hat offset in studs from its normal spot, kept inside a 2.5 stud sphere
export function clampHat(p) {
  const v = [0, 1, 2].map(i => Number(p?.[i]) || 0), len = Math.hypot(...v);
  return len > 2.5 ? v.map(n => n * 2.499 / len) : v;
}
