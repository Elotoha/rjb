import * as T from "three";
import { hamlets } from "./village.js";
import { centers } from "./sim.js";

// Fade the rendered surface after fog, so distant walls and unlit props
// cannot be read from silhouettes in the fog. Keep the HUD on its own pass.
const uniforms = {
  northRooms: {
    value: hamlets[0].dark.map(
      (h) => new T.Vector4(h.x, h.z, h.w / 2, h.d / 2),
    ),
  },
  entrances: { value: hamlets[0].dark.map(() => new T.Vector4()) },
  sectorZ: { value: 0 },
  lampAxis: { value: new T.Vector3() },
  lampRange: { value: 0 },
};
const fragment = `
varying vec3 nightPoint;
uniform vec4 northRooms[3], entrances[3];
uniform float sectorZ, lampRange;
uniform vec3 lampAxis;
float spill(float across,float depth,float height){
  float spread=1.02+.32*depth;
  return (1.-smoothstep(spread*.68,spread,abs(across)))*
    (1.-smoothstep(0.,5.4,depth))*(1.-smoothstep(1.7,2.52,height+.28*depth));
}
float environmentLight(vec3 world){
  if(sectorZ!=0.){
    vec2 delta=abs(world.xz-vec2(6.5,sectorZ));
    return smoothstep(5.1,7.8,max(delta.y,delta.x*1.48));
  }
  if(world.z> -45.)return 1.;
  for(int i=0;i<3;i++){
    vec4 room=northRooms[i];
    vec2 p=world.xz-room.xy;
    vec2 edge=room.zw-abs(p);
    if(min(edge.x,edge.y)<-.16||world.y>(i==0?8.:4.7))continue;
    // A closed leaf should still receive moonlight on its outer face.
    if(min(edge.x,edge.y)<.13&&any(greaterThan((cameraPosition.xz-room.xy)*sign(p),room.zw)))return 1.;
    vec4 openDoor=entrances[i];
    return max(spill(p.x,edge.y,world.y)*(p.y<0.?openDoor.x:openDoor.z),
               spill(p.y,edge.x,world.y)*(p.x<0.?openDoor.y:openDoor.w));
  }
  return 1.;
}
`;
const mask = `
#ifdef USE_FOG
 if(sectorZ != -1.){
   float light=environmentLight(nightPoint);
   if(light<1. && lampRange>0.){
     vec3 offset=nightPoint-cameraPosition;
     float d=max(.001,length(offset));
     float spot=smoothstep(.88,.97,dot(lampAxis,offset)/d);
     light=max(light,spot*(1.-smoothstep(.42*lampRange,lampRange,d)));
   }
   gl_FragColor.rgb*=light;
 }
#endif
`;
const installed = new WeakSet();
function prepare(node) {
  const m = node.material;
  if (
    !m ||
    installed.has(m) ||
    m.isShaderMaterial ||
    m.userData.beacon ||
    !m.fog
  )
    return;
  installed.add(m);
  const original = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + "-blackout";
  m.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "varying vec3 nightPoint;\n" +
      shader.vertexShader.replace(
        "#include <fog_vertex>",
        "#include <fog_vertex>\nnightPoint=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;",
      );
    shader.fragmentShader =
      fragment +
      shader.fragmentShader.replace(
        "#include <fog_fragment>",
        "#include <fog_fragment>\n" + mask,
      );
  };
  m.needsUpdate = true;
}
export function darkness(root, state, p, camera, lit) {
  const f = p.f;
  uniforms.sectorZ.value = f ? ([3, 6, 7].includes(f) ? centers[f] : -1) : 0;
  const town = hamlets[state.level];
  town.dark.forEach((h, i) => {
    const start = town.leaves.length - 4 * (town.dark.length - i);
    uniforms.entrances.value[i].fromArray(state.doors, start);
  });
  camera.getWorldDirection(uniforms.lampAxis.value);
  uniforms.lampRange.value = lit ? (p.tiny ? 6 : 15) : 0;
  root.traverseVisible(prepare);
}
