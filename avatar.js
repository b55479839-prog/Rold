// Avatar colours, shared by the home page preview and the game
export const PARTS = [['head','Head',0xf5cd30],['torso','Torso',0x0d69ac],['larm','Left arm',0xf5cd30],['rarm','Right arm',0xf5cd30],['lleg','Left leg',0xa4bd47],['rleg','Right leg',0xa4bd47]];
const NAMES = [/^Head/, /^Torso/, /^Left.?Arm/, /^Right.?Arm/, /^Left.?Leg/, /^Right.?Leg/];
const valid = v => Number.isInteger(v) && v >= 0 && v <= 0xffffff;
export const cleanColors = list => PARTS.map((p, i) => valid(list?.[i]) ? list[i] : p[2]);
export function loadColors() { try { return cleanColors(JSON.parse(localStorage.getItem('rold-colors'))); } catch { return cleanColors(); } }
export const saveColors = c => localStorage.setItem('rold-colors', JSON.stringify(c));
let face = null;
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
    if (!mesh.userData.painted) {
      mesh.userData.source = mesh.userData.source || mesh.material.map;
      mesh.geometry = mesh.geometry.clone(); mesh.material = mesh.material.clone();
      mesh.material.map = faceTexture(THREE, mesh.userData.source); mesh.material.vertexColors = true; mesh.material.needsUpdate = true;
      mesh.userData.painted = true;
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
