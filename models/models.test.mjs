import test from 'node:test';
import assert from 'node:assert/strict';
import './mesh.js';
import './props.js';
import './clues.js';
import './furniture.js';
import './shadows.js';
import './render.js';

const { Layer, model, props, clues, furniture } = globalThis.Hotel3D;
const creatures = [['entity'], ...[1,2,3,4,5].map(k => ['shadow',k])];

test('every mesh has a nonzero footprint, finite vertices, valid faces and normals', () => {
  const fixtures = Object.keys({...props, ...clues, ...furniture}).map(type => [type]);
  for (const args of [...fixtures, ...creatures, ['panel','on'], ['note','maintenance'], ['elevator','01']]) {
    const mesh = model(...args);
    assert.ok(mesh.radius > 0 && mesh.parts.length, args.join(' '));
    assert.equal(model(...args), mesh);
    for (const p of mesh.parts) {
      assert.ok(p.positions.every(Number.isFinite));
      assert.ok(p.pivot.every(Number.isFinite));
      assert.ok(p.indices.every(i => 3*i+2 < p.positions.length));
      assert.equal(p.indices.length, p.colors.length*3);
      assert.equal(p.normals.length, p.indices.length);
      assert.ok(p.glow.every(g => g>=0 && g<=1));
      for (let i=0; i<p.normals.length; i+=3) {
        const length = Math.hypot(...p.normals.subarray(i,i+3));
        assert.ok(Math.abs(length-1)<.00001);
      }
    }
  }
});

// Only the ImageData buffer is needed to exercise the real rasterizer.
const width=224, height=152;
function render(objects, {wall=20, time=0, calm=false}={}) {
  const layer = new Layer({getContext:()=>({
    createImageData: (w,h) => ({data:new Uint8ClampedArray(4*w*h)})
  })});
  const distances = new Float32Array(width).fill(wall);
  layer.begin({canvas:{width,height}}, {x:0,y:0,angle:0}, 174, 76, .68, distances,
    {fog:[24,21,18],range:12}, 1, time, calm);
  for (const o of objects) layer.draw(o);
  assert.ok(layer.depth.every(d=>Number.isFinite(d) && d>=0 && d<=1/.045+.0001));
  return layer.pixels;
}

test('wall and model depth hide geometry independently of draw order', () => {
  const closet = {type:'closet', x:2, y:0, yaw:Math.PI};
  const key = {type:'key', x:3, y:0, base:.68, yaw:Math.PI};
  const front=render([closet]);
  assert.ok(front.some(Boolean));
  assert.ok(render([key]).some(Boolean));
  assert.deepEqual(render([key,closet]), front);
  assert.deepEqual(render([closet,key]), front);
  assert.ok(render([closet], {wall:1}).every(v=>v===0));
  const side=render([{...closet,yaw:Math.PI/2}]);
  assert.ok(side.filter(Boolean).length < front.filter(Boolean).length);
});

test('near clipping and partial wall occlusion retain the visible part only', () => {
  const close = {type:'closet',x:.1,y:.14,yaw:Math.PI/2};
  assert.ok(render([close]).some(Boolean));
  const desk = {type:'table',x:2,y:0,yaw:Math.PI*.78};
  const full = render([desk]).filter(Boolean).length;
  const partial = render([desk], {wall:2}).filter(Boolean).length;
  assert.ok(partial>0 && partial<full);
});

test('all six creatures animate and hold still with reduced motion', () => {
  for (const [type,variant] of creatures) {
    const objects = [{type,variant,x:2,y:0,yaw:Math.PI,moving:true,scale:1.35}];
    assert.notDeepEqual(render(objects),render(objects,{time:.7}),type+variant);
    assert.deepEqual(render(objects,{calm:true}),render(objects,{time:.7,calm:true}));
  }
});

test('floor numbers and the two fuse panel states are visibly distinct', () => {
  const front = (type,variant) => render([{type,variant,x:1.4,y:0,yaw:Math.PI,scale:type==='door'?.55:1}]);
  assert.notDeepEqual(front('door','001'),front('door','100'));
  assert.notDeepEqual(front('panel',''),front('panel','on'));
});
