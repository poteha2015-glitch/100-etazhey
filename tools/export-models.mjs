// node tools/export-models.mjs <output-directory>
// Export the same low-poly geometry as the game, in its unanimated rest pose.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import '../models/mesh.js';
import '../models/props.js';
import '../models/clues.js';
import '../models/furniture.js';
import '../models/shadows.js';

const catalog = [
  ...[1, 2, 3, 4, 5].map(n => ['shadow', n]), ['entity'],
  ['key'], ['closet'], ['door', '041'], ['friend'],
  ['tv'], ['bag'], ['bin'], ['lamp'], ['plant'], ['bed'], ['table'],
  ['panel'], ['panel', 'on'], ['fuse'], ['photo'], ['note'], ['note', 'maintenance'],
  ['sigil'], ['elevator', '01'], ['elevator', '41'],
];

// glTF vertex colors and emissive factors use linear RGB.
function linearRGB(rgb) {
  return [16, 8, 0].map(shift => {
    const c = ((rgb >> shift) & 255) / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
}

function exportGLB(name, model) {
  const scene = { name, nodes: [] };
  const doc = {
    asset: { version: '2.0', generator: '100 этажей' }, scene: 0, scenes: [scene],
    nodes: [], meshes: [], materials: [], buffers: [], bufferViews: [], accessors: [],
  };
  const vertices = [];
  const materials = new Map();
  for (const { name: part, pivot, positions, indices, normals, colors, glow } of model.parts) {
    const batches = new Map();
    const point = i => pivot.map((v, k) => positions[indices[i] * 3 + k] - v);
    for (let i = 0; i < indices.length; i += 3) {
      const normal = normals.subarray(i, i + 3);
      const color = linearRGB(colors[i / 3]);
      const light = glow[i / 3];
      // Only glowing surfaces need separate materials. Preserve hard edges by
      // giving each triangle its own three vertices and a shared face normal.
      const key = light ? colors[i / 3] + '/' + light : 'matte';
      if (!materials.has(key)) {
        const diffuse = 1 - light;
        materials.set(key, doc.materials.length);
        doc.materials.push({
          doubleSided: true, emissiveFactor: color.map(value => value * light),
          pbrMetallicRoughness: {
            baseColorFactor: [diffuse, diffuse, diffuse, 1], metallicFactor: 0, roughnessFactor: .85,
          },
        });
      }
      const material = materials.get(key);
      if (!batches.has(material)) batches.set(material, []);
      for (let j = i; j < i + 3; j++) batches.get(material).push(...point(j), ...normal, ...color);
    }
    if (!batches.size) continue;
    const primitives = [];
    for (const [material, data] of batches) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      const bufferView = doc.bufferViews.length;
      doc.bufferViews.push({ buffer: 0, byteOffset: vertices.length * 4, byteLength: data.length * 4,
        byteStride: 36, target: 34962 });
      for (let i = 0; i < data.length; i++) {
        const k = i % 9;
        const value = Math.fround(data[i]);
        if (k < 3) { min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value); }
        vertices.push(value);
      }
      const attributes = {};
      for (const [attr, byteOffset] of [['POSITION', 0], ['NORMAL', 12], ['COLOR_0', 24]]) {
        attributes[attr] = doc.accessors.length;
        doc.accessors.push({ bufferView, byteOffset, componentType: 5126, count: data.length / 9,
          type: 'VEC3', ...(attr === 'POSITION' ? { min, max } : {}) });
      }
      primitives.push({ attributes, material });
    }
    const label = model.parts.length === 1 ? name : name + '.' + part;
    scene.nodes.push(doc.nodes.length);
    doc.nodes.push({ name: label, mesh: doc.meshes.length, translation: [...pivot] });
    doc.meshes.push({ name: label, primitives });
  }
  if (!vertices.length || !vertices.every(Number.isFinite)) throw new Error('Invalid mesh ' + name);
  const bin = Buffer.alloc(vertices.length * 4);
  vertices.forEach((v, i) => bin.writeFloatLE(v, 4 * i));
  doc.buffers.push({ byteLength: bin.length });
  const json = Buffer.from(JSON.stringify(doc));
  const pad = Buffer.alloc((4 - json.length % 4) % 4, 0x20);
  const words = (...values) => {
    const out = Buffer.alloc(values.length * 4);
    values.forEach((v, i) => out.writeUInt32LE(v, 4 * i));
    return out;
  };
  const size = json.length + pad.length;
  return Buffer.concat([
    words(0x46546c67, 2, 28 + size + bin.length), // glTF header
    words(size, 0x4e4f534a), json, pad,          // JSON
    words(bin.length, 0x004e4942), bin,          // BIN
  ]);
}

const output = process.argv[2];
if (!output) throw new Error('Usage: node tools/export-models.mjs <output-directory>');
await mkdir(output, { recursive: true });
for (const args of catalog) {
  const name = args.join('-');
  await writeFile(join(output, name + '.glb'), exportGLB(name, globalThis.Hotel3D.model(...args)));
}
console.log('Exported %d models to %s', catalog.length, output);
