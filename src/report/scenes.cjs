const fs = require('node:fs');
const path = require('node:path');

// Emit the same Three.js runtime and scene factory for both playback surfaces.
function sceneScript() {
  const runtime = path.resolve(__dirname, '../../assets/runtime');
  const three = path.join(runtime, 'three.cjs');
  const license = fs.readFileSync(path.join(runtime, 'three-MIT.txt'), 'utf8');
  const sources = [
    'studio',
    'passage',
    'atlas',
    'signal',
    'yearbook',
    'constellations',
    'covers',
    'shore',
    'swell',
  ]
    .map((name) => fs.readFileSync(path.join(__dirname, '../../scripts/cosmos', name + '.js'), 'utf8'))
    .join('\n');
  return `/* ${license} */
  {const THREE={};(function(exports){${fs.readFileSync(three, 'utf8')}})(THREE);
  window.liveScene=function(page,variant){${sources}
    try{
      const fn=({loft,shore,bloom,bloomFlux,bloomFluxDawn,bloomDawn,bloomIce,porthole,tide,swell,dawnGate,galaxy,relay,polarity,likeness,particleDawn,clearTheatre,silicon,swarm,faders,compass,checklist,neural,well})[variant];
      if(['shore','loft','swell'].includes(variant))fn();else draw(fn);
      return renderer;
    }catch(err){renderer.dispose();renderer.forceContextLoss();throw err;}
  }}`;
}
module.exports = { sceneScript };
