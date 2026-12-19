// The story supplies cell centres. Put each solid object on its support, and
// use the same positions for drawing, line of sight and interaction prompts.
const west = Math.PI, south = Math.PI/2, north = -south;
const fixtures = {
  tv:          { yaw:west+.25, shadow:[.90,.57] },
  bag:         { yaw:west+.38, scale:1.39, shadow:[.52,.46] },
  bin:         { yaw:west-.35, shadow:[.6,.50] },
  plant:       { shadow:[.37,.36] },
  lamp:        { shadow:[.38,.38] },
  bed:         { y:1.93, yaw:south, shadow:[1.44,1.37] },
  table:       { yaw:south, shadow:[1,.62] },
  door:        { x:15.976, yaw:west, variant:'041' },
  sigil:       { x:15.967, y:6.72, yaw:west, base:1.17 },
  note1:       { y:6.024, yaw:south, base:1.19 },
  lift:        { x:13.976, yaw:west, variant:'01' },
  elevator:    { x:1.024, yaw:0, variant:'41' },
  panel:       { y:1.024, yaw:south, base:1.01 },
  fuse:        { y:5.935, yaw:north, base:1.12 },
  photo:       { x:15.36, y:11.39, yaw:.27, base:.89 },
  hotelmark:   { x:5.024, yaw:0, base:1.13 },
  note2:       { y:1.024, yaw:south, base:1.18 },
  note3:       { y:5.024, yaw:south, base:1.10 },
  note4:       { y:11.976, yaw:north, base:1.14 },
  maintenance: { x:17.976, yaw:west, base:1.09, variant:'maintenance' },
};

export function stage(world, flags) {
  const objects = world.objects.map(o => {
    const model = {...o, ...fixtures[o.id]};
    if (o.id === 'panel' && flags.power) model.variant = 'on';
    if (o.id === 'table' && world.theme === 'hotel') Object.assign(model,{x:14.89, y:11.37});
    if (o.id === 'door' && world.theme === 'landing') Object.assign(model,{x:1.024, yaw:0});
    return model;
  });
  return {...world, objects};
}
