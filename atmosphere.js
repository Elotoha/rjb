import { renderBudget, shadowSize } from "./quality.js";
import * as T from "three";

const V = T.Vector3;
const random = Math.random;
const up = new V(0, 1, 0);

// Champ de bruit périodique pour les voiles de brume et les matériaux.
function noiseMap() {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const j = i * 4;
    data[j] = 255 * random();
    data[j + 1] = 255 * random();
    data[j + 2] = 255 * random();
    data[j + 3] = 255;
  }
  const tex = new T.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
const grain = noiseMap();
export function surface(blocks) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0x15191b,
    shininess: 27,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain };
    shader.uniforms.blocks = { value: blocks };
    shader.vertexShader =
      "attribute float stonework; varying float masonry; attribute vec3 bakedLight; varying vec3 fixedLight; varying vec3 worldPos; varying vec3 faceAxis;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmasonry=stonework;worldPos=position;faceAxis=abs(normal);fixedLight=bakedLight;",
      );
    shader.fragmentShader =
      "uniform sampler2D blocks; varying float masonry; uniform sampler2D grain; varying vec3 fixedLight; varying vec3 worldPos; varying vec3 faceAxis;\n" +
      shader.fragmentShader
        .replace(
          "#include <lights_fragment_maps>",
          "#include <lights_fragment_maps>\nirradiance += fixedLight;",
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
    vec2 p=faceAxis.y>.5?worldPos.xz:vec2(faceAxis.x>.5?worldPos.z:worldPos.x,worldPos.y);
    vec3 n=texture2D(grain,p*.52).rgb-.5;
    float m=texture2D(grain,p*.026).r-.5;
    bool plant=diffuseColor.g>diffuseColor.r*1.6 && diffuseColor.g>diffuseColor.b*1.15;
    float grainScale=plant?.91:.26;
    float detail=n.x*grainScale+m*(plant?.51:.13);
    if(faceAxis.y>.5 && worldPos.y<.09 && worldPos.z<1.){
       detail+=.19*(texture2D(grain,p*vec2(.014,.54)).y-.5);
    }
    if(masonry>.5 && faceAxis.y<.1) {
      // Mortar courses continue over panel seams in world space.
      diffuseColor.rgb*=mix(vec3(1.),texture2D(blocks,p*.27).rgb*1.22,.84);
    }
    diffuseColor.rgb*=max(.15,1.+detail);
    if(faceAxis.y<.1)diffuseColor.rgb*=.5+.5*smoothstep(0.,.67,worldPos.y);
   `,
        );
  };
  return mat;
}

// Intégration de la densité le long du rayon dans un cône de lumière.
export function shaft(parent, tint) {
  const mesh = new T.Mesh(
    new T.CylinderGeometry(1, 0.025, 1, 24, 1, true).translate(0, 0.5, 0),
    new T.ShaderMaterial({
      uniforms: {
        tint: { value: new T.Color(tint) },
        eye: { value: new V() },
        strength: { value: 0.19 },
      },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 tint;uniform vec3 eye;uniform float strength;varying vec3 v;
    void main(){
      vec3 ray=eye-v;
      float dist=length(ray);
      vec3 stepDir=normalize(ray)*min(.132,dist/12.);
      vec3 samplePos=v+stepDir*.5;
      float light=0.;
      for(int i=0;i<12;i++){
        float y=clamp(samplePos.y,0.,1.);
        float d=length(samplePos.xz)/(.025+y);
        light+=(1.-smoothstep(.15,1.,d))*(1.-smoothstep(.62,1.,y))*smoothstep(.0,.08,y)/(.25+y);
        samplePos+=stepDir;
      }
      gl_FragColor=vec4(tint,clamp(strength*light*length(stepDir),0.,.48));
      #include <colorspace_fragment>
    }`,
    }),
  );
  parent.add(mesh);
  const direction = new V();
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.worldToLocal(mesh.material.uniforms.eye.value.copy(camera.position));
  };
  return (origin, end, radius, strength) => {
    const distance = direction.subVectors(end, origin).length();
    mesh.visible = distance > 0.2;
    mesh.position.copy(origin);
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    mesh.scale.set(radius, distance, radius);
    mesh.material.uniforms.strength.value = strength;
  };
}

export function atmosphere(scene, renderer, moon, resize) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  moon.castShadow = true;
  moon.position.set(-7, 15, -9);
  Object.assign(moon.shadow.camera, {
    left: -21,
    right: 21,
    top: 21,
    bottom: -21,
    near: 1,
    far: 48,
  });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.bias = -0.00032;
  moon.shadow.normalBias = 0.036;
  moon.shadow.autoUpdate = false;
  const sky = new T.Mesh(
    new T.SphereGeometry(66, 40, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { horizon: { value: new T.Color() } },
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform vec3 horizon;
   void main(){
    vec3 d=normalize(dir);
    float m=distance(d,normalize(vec3(.39,.55,-1.)));
    vec3 c=mix(horizon,vec3(.001,.006,.02),smoothstep(.0,.78,d.y));
    c+=vec3(.45,.7,1.)*(.44*exp(-m*8.)+.98*(1.-smoothstep(.044,.046,m)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);
  const fog = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        clock: { value: 0 },
        amount: { value: 0.25 },
        grain: { value: grain },
      },
      vertexShader: `varying vec2 v;varying float offset;void main(){
    v=uv;offset=instanceMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
      fragmentShader: `varying vec2 v;varying float offset;uniform float clock;uniform float amount;uniform sampler2D grain;
   void main(){
     vec2 st=v*vec2(.06,.022)+vec2(offset*.1-clock*.002,clock*.0005);
     float n=texture2D(grain,st).r*.58+texture2D(grain,st*3.).g*.3+texture2D(grain,st*8.).b*.12;
     float a=1.-smoothstep(.0,.51,length(v-.5));
     gl_FragColor=vec4(.54,.71,.79,a*amount*n*n);
   }`,
    }),
    12,
  );
  const obj = new T.Object3D();
  for (let i = 0; i < 12; i++) {
    obj.position.set(
      ((i % 3) - 1) * 8 + random() * 2,
      0.58 + random() * 0.5,
      2.4 + 3.9 * Math.floor(i / 3),
    );
    obj.rotation.y = random() * 0.48 - 0.24;
    obj.scale.set(15, 2.5 + random(), 1);
    obj.updateMatrix();
    fog.setMatrixAt(i, obj.matrix);
  }
  scene.add(fog);
  const particles = (count, color, size, opacity) => {
    const geo = new T.BufferGeometry();
    const coords = new T.BufferAttribute(new Float32Array(count * 3), 3);
    geo.setAttribute("position", coords);
    const p = new T.Points(
      geo,
      new T.PointsMaterial({
        color,
        size,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    p.frustumCulled = false;
    scene.add(p);
    return p;
  };
  const motes = particles(420, 0xffdb94, 0.023, 0.55),
    splash = particles(260, 0xace1ff, 0.027, 0.69),
    sparks = particles(64, 0xffb565, 0.056, 0.96);
  const dust = motes.geometry.attributes.position,
    water = splash.geometry.attributes.position,
    embers = sparks.geometry.attributes.position;
  const spawn = Array.from({ length: dust.count }, () => [
    random() * 24 - 12,
    random() * 4,
    random() * 30 - 15,
  ]);
  const sparksData = Array.from({ length: 64 }, () => ({
    pos: new V(),
    vel: new V(),
    ttl: 0,
  }));
  let head = 0,
    level = 0,
    quality = 2,
    lastScale = 1,
    counter = 0;
  const budget = renderBudget();
  const flash = new T.PointLight(0xffa754, 0, 4.7);
  scene.add(flash);
  return {
    get quality() {
      return quality;
    },
    configure(i, color) {
      level = i;
      sky.material.uniforms.horizon.value.setHex(color);
      moon.intensity = [2.1, 2.65, 1.4][level];
      moon.shadow.needsUpdate = true;
      scene.fog = new T.FogExp2(color, [0.04, 0.023, 0.084][level]);
      fog.material.uniforms.amount.value = [0.36, 0.1, 0.76][level];
      splash.visible = level === 0;
      flash.intensity = 0;
      for (const s of sparksData) s.ttl = 0;
    },
    flash(p, power) {
      flash.position.copy(p);
      flash.intensity = power;
    },
    burst(p) {
      for (let j = 0; j < 13; j++) {
        const s = sparksData[head++ % sparksData.length];
        s.ttl = 0.09 + random() * 0.29;
        s.pos.copy(p);
        s.vel.set(random() * 4 - 2, random() * 3.8, random() * 4 - 2);
      }
    },
    update(dt, t, elapsed, camera, playing, preset = -1, below = false) {
      budget.sample(preset, playing, elapsed);
      quality = budget.level;
      if (lastScale !== budget.scale) resize((lastScale = budget.scale));
      if (below) return 0;
      const extent = [12, 16, 20, 23][quality];
      const shadow = moon.shadow;
      shadowSize(moon, [512, 768, 1024, 1536][quality]);
      if (shadow.camera.right !== extent) {
        Object.assign(shadow.camera, {
          left: -extent,
          right: extent,
          top: extent,
          bottom: -extent,
        });
        shadow.camera.updateProjectionMatrix();
        shadow.needsUpdate = true;
      }
      if (++counter % [6, 3, 2, 1][quality] === 0)
        moon.shadow.needsUpdate = true;
      flash.intensity *= Math.exp(-dt * 33);
      sky.position.copy(camera.position);
      fog.material.uniforms.clock.value = t;
      fog.count = quality === 0 ? 6 : 12;
      const count = [135, 260, 390, 420][quality];
      motes.geometry.setDrawRange(0, count);
      for (let i = 0; i < count; i++) {
        const [x, y, z] = spawn[i];
        dust.setXYZ(
          i,
          x + Math.sin(t * 0.32 + i) * 0.37,
          y + 0.26 * Math.cos(i + t * 0.42),
          z,
        );
      }
      dust.needsUpdate = true;
      if (splash.visible) {
        const n = [80, 160, 235, 260][quality];
        splash.geometry.setDrawRange(0, n);
        for (let i = 0; i < n; i++) {
          const a = (t * 2.7 + i * 0.618) % 1;
          if (a < dt * 2.7 || !water.getZ(i))
            water.setXYZ(i, random() * 24 - 12, 0.02, random() * 13 + 1.6);
          water.setY(i, a < 0.37 ? 0.04 + 0.4 * a * (1 - a / 0.37) : -2);
        }
        water.needsUpdate = true;
      }
      let alive = 0;
      for (const s of sparksData) {
        if ((s.ttl -= dt) <= 0) continue;
        s.vel.y -= 9.81 * dt;
        s.pos.addScaledVector(s.vel, dt);
        embers.setXYZ(alive++, s.pos.x, s.pos.y, s.pos.z);
      }
      sparks.geometry.setDrawRange(0, alive);
      embers.needsUpdate = true;
      return level === 0 ? [320, 540, 810, 860][quality] : 0;
    },
  };
}

// Un seul maillage pour le feuillage du jardin.
export function garden(parent, mission) {
  const positions = [],
    colors = [];
  const green = new T.Color();
  function leaf(x, y, z, radius, dy, shade) {
    const angle = random() * 6.283,
      s = Math.sin(angle),
      c = Math.cos(angle);
    const w = radius * 0.43;
    positions.push(
      x - c * w,
      y,
      z - s * w,
      x + c * w,
      y,
      z + s * w,
      x + s * radius,
      y + dy,
      z - c * radius,
    );
    green.setHex(shade).multiplyScalar(0.4 + random() * 0.6);
    for (let j = 0; j < 3; j++) colors.push(green.r, green.g, green.b);
  }
  for (const [x, z, w, d] of mission.hedges) {
    for (let k = 0; k < w * 210; k++) {
      const a = random(),
        h = random() * 1.87;
      const xx = (random() - 0.5) * w,
        zz = (random() - 0.5) * d;
      const col = h > 1.3 ? 0x489451 : 0x296040;
      if (a < 0.29)
        leaf(
          x + xx,
          1.81 + random() * 0.1,
          z + zz,
          0.12,
          0.04 + random() * 0.14,
          0x457947,
        );
      else if (a < 0.85)
        leaf(x + xx, h, z + Math.sign(zz) * d * 0.51, 0.135, 0.11, col);
      else leaf(x + Math.sign(xx) * w * 0.51, h, z + zz, 0.126, 0.14, col);
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 4 + i * 4.55,
        x = s * 10.88;
      for (let k = 0; k < 1100; k++) {
        const a = random() * 6.283,
          y = 2.06 + random() * 5.4;
        const r = (7.85 - y) * (0.22 + random() * 0.13);
        leaf(
          x + r * Math.sin(a),
          y,
          z + r * Math.cos(a),
          0.38,
          -0.2 - random() * 0.26,
          0x2d5945,
        );
      }
    }
    for (let i = 0; i < 1850; i++) {
      const x = mission.entry + s * (1.3 + random() * 8.6),
        z = 1.5 + random() * 13.2;
      if (Math.abs(x) < 11.95)
        leaf(x, 0.013, z, 0.05, 0.04 + random() * 0.14, 0x4f8859);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const hedge = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  hedge.receiveShadow = true;
  parent.add(hedge);
}
