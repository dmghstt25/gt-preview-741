'use strict';
(() => {
  const params = new URLSearchParams(location.search);
  const ON = params.get('fx') !== '0';
  window.__FX = { on: ON, items: [] };
  if (!ON) return;
  const mark = (name) => window.__FX.items.push(name);

  function canvasOf(tex) {
    const img = tex && tex.image;
    if (!img || !img.getContext) return null;
    return img;
  }
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function texFromCanvas(c) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  }
  function heightAt(data, w, h, x, y) {
    x = (x + w) % w; y = (y + h) % h;
    return data[(y * w + x) * 4] / 255;
  }
  function normalFromBump(bump, strength) {
    const src = canvasOf(bump);
    if (!src) return null;
    const w = src.width, h = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const out = makeCanvas(w, h), ctx = out.getContext('2d'), od = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = heightAt(sd, w, h, x + 1, y) - heightAt(sd, w, h, x - 1, y);
      const dy = heightAt(sd, w, h, x, y + 1) - heightAt(sd, w, h, x, y - 1);
      let nx = -dx * strength, ny = -dy * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      od.data[i] = (nx * 0.5 + 0.5) * 255;
      od.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      od.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      od.data[i + 3] = 255;
    }
    ctx.putImageData(od, 0, 0);
    return texFromCanvas(out);
  }
  function aoFromBump(bump) {
    const src = canvasOf(bump);
    if (!src) return null;
    const w = src.width, h = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const out = makeCanvas(w, h), ctx = out.getContext('2d'), od = ctx.createImageData(w, h);
    const rad = 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = heightAt(sd, w, h, x, y);
      let occ = 0, n = 0;
      for (let oy = -rad; oy <= rad; oy++) for (let ox = -rad; ox <= rad; ox++) {
        if (!ox && !oy) continue;
        occ += Math.max(0, heightAt(sd, w, h, x + ox, y + oy) - c);
        n++;
      }
      const ao = Math.max(0.32, 1 - (occ / n) * 2.6);
      const i = (y * w + x) * 4;
      const v = ao * 255;
      od.data[i] = od.data[i + 1] = od.data[i + 2] = v;
      od.data[i + 3] = 255;
    }
    ctx.putImageData(od, 0, 0);
    return texFromCanvas(out);
  }
  function punchRoughness(rough) {
    const src = canvasOf(rough);
    if (!src) return rough;
    const w = src.width, h = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, w, h);
    const out = makeCanvas(w, h), ctx = out.getContext('2d'), od = ctx.createImageData(w, h);
    for (let i = 0; i < sd.data.length; i += 4) {
      let v = sd.data[i] / 255;
      v = Math.min(1, Math.max(0, (v - 0.5) * 1.65 + 0.46));
      const b = v * 255;
      od.data[i] = od.data[i + 1] = od.data[i + 2] = b;
      od.data[i + 3] = 255;
    }
    ctx.putImageData(od, 0, 0);
    return texFromCanvas(out);
  }
  function ensureUv2(geo) {
    if (!geo || !geo.attributes || !geo.attributes.uv || geo.attributes.uv2) return;
    geo.setAttribute('uv2', geo.attributes.uv);
  }

  const seenMat = new Set();
  function upgradeMaterial(m) {
    if (!m || seenMat.has(m) || !m.isMeshStandardMaterial) return;
    seenMat.add(m);
    if (m.bumpMap && !m.normalMap) {
      const n = normalFromBump(m.bumpMap, m === MAT.mud ? 4.6 : 3.0);
      if (n) {
        n.wrapS = m.bumpMap.wrapS; n.wrapT = m.bumpMap.wrapT;
        m.normalMap = n;
        const s = m === MAT.mud ? 1.25 : 0.9;
        m.normalScale = new THREE.Vector2(s, s);
      }
    }
    if (m.roughnessMap) m.roughnessMap = punchRoughness(m.roughnessMap);
    if (m.bumpMap && !m.aoMap) {
      const ao = aoFromBump(m.bumpMap);
      if (ao) { ao.wrapS = m.bumpMap.wrapS; ao.wrapT = m.bumpMap.wrapT; m.aoMap = ao; m.aoMapIntensity = m === MAT.mud ? 0.95 : 0.7; }
    }
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (shader, rndr) => {
      if (prev) prev(shader, rndr);
      const uvdecl = '#ifdef USE_MAP\nvec2 fxuv = vMapUv;\n#else\nvec2 fxuv = gl_FragCoord.xy * 0.012;\n#endif\n';
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', uvdecl + '#include <roughnessmap_fragment>\nfloat fxn = fract(sin(dot(fxuv * 90.0, vec2(12.9898, 78.233))) * 43758.5453);\nroughnessFactor = clamp(roughnessFactor * (0.86 + fxn * 0.28), 0.04, 1.0);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat fxg = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);\ndiffuseColor.rgb *= 0.90 + fxg * 0.18;');
    };
    m.needsUpdate = true;
  }

  scene.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      ensureUv2(o.geometry);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(upgradeMaterial);
    }
  });
  mark('ruido procedural');
  mark('mapa de normais');
  mark('mapa de rugosidade');
  mark('oclusao de ambiente');

  function buildHDRI() {
    const w = 512, h = 256;
    const data = new Float32Array(w * h * 4);
    const sunD = sun.position.clone().normalize();
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const theta = v * Math.PI;
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const phi = u * Math.PI * 2;
        const dx = Math.sin(theta) * Math.cos(phi);
        const dy = Math.cos(theta);
        const dz = Math.sin(theta) * Math.sin(phi);
        let r, g, b;
        if (dy > 0) {
          const t = Math.pow(dy, 0.55);
          r = 0.55 * (1 - t) + 0.16 * t;
          g = 0.68 * (1 - t) + 0.36 * t;
          b = 0.80 * (1 - t) + 0.88 * t;
        } else {
          const t = Math.min(1, -dy * 2.2);
          r = 0.40 * (1 - t) + 0.15 * t;
          g = 0.34 * (1 - t) + 0.12 * t;
          b = 0.26 * (1 - t) + 0.09 * t;
        }
        const sd = Math.max(0, dx * sunD.x + dy * sunD.y + dz * sunD.z);
        const disk = Math.pow(sd, 800) * 32;
        const glow = Math.pow(sd, 10) * 1.8;
        r += disk + glow;
        g += disk * 0.9 + glow * 0.76;
        b += disk * 0.7 + glow * 0.45;
        const cloud = Math.sin(phi * 6.0 + dy * 8.0) * Math.sin(phi * 13.0 - dy * 3.0);
        if (dy > 0.05 && cloud > 0.35) {
          const k = Math.min(0.42, (cloud - 0.35) * 0.7);
          r = r * (1 - k) + 0.92 * k;
          g = g * (1 - k) + 0.93 * k;
          b = b * (1 - k) + 0.95 * k;
        }
        const i = (y * w + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 1;
      }
    }
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(tex).texture;
    pm.dispose();
    tex.dispose();
    return env;
  }
  const hdri = buildHDRI();
  scene.environment = hdri;
  scene.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => {
      if (m && m.isMeshStandardMaterial) {
        m.envMap = hdri;
        m.envMapIntensity = m.metalness > 0.3 ? 0.85 : 0.28;
        m.needsUpdate = true;
      }
    });
  });
  mark('ceu HDRI');
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 16;
  mark('sombras suaves');

  const PN = 480;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PN * 3);
  const pCol = new Float32Array(PN * 3);
  const pVel = [];
  for (let i = 0; i < PN; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 46;
    pPos[i * 3 + 1] = Math.random() * 14;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
    const ember = Math.random() < 0.24;
    if (ember) { pCol[i * 3] = 1.0; pCol[i * 3 + 1] = 0.48 + Math.random() * 0.28; pCol[i * 3 + 2] = 0.1; }
    else { const g = 0.62 + Math.random() * 0.28; pCol[i * 3] = g; pCol[i * 3 + 1] = g * 0.94; pCol[i * 3 + 2] = g * 0.82; }
    pVel.push({ x: 0.18 + Math.random() * 0.4, y: ember ? 0.4 + Math.random() * 0.55 : -0.1 - Math.random() * 0.2, z: (Math.random() - 0.5) * 0.28, ph: Math.random() * 6.28 });
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false }));
  particles.frustumCulled = false;
  scene.add(particles);
  mark('particulas');

  const beams = [];
  function makeBeam(color) {
    const geo = new THREE.ConeGeometry(1.15, 26, 24, 1, true);
    geo.translate(0, -11, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0.10 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vY = position.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.35); float along = smoothstep(-24.0, -1.0, vY); float a = uOpacity * (0.28 + fres) * along; gl_FragColor = vec4(uColor, a); }'
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    scene.add(mesh);
    beams.push(mesh);
    return mesh;
  }
  const beamA = makeBeam(0xffe2a8);
  const beamB = makeBeam(0xc5ddff);
  beamA.position.set(-18, 20, -12);
  beamB.position.set(18, 20, -10);
  mark('luz volumetrica');

  const reflRT = new THREE.WebGLRenderTarget(384, 384, { type: THREE.HalfFloatType });
  const reflCam = new THREE.PerspectiveCamera();
  const puddleFxMat = new THREE.ShaderMaterial({
    uniforms: {
      tReflect: { value: reflRT.texture },
      tAlpha: { value: puddleMat.alphaMap },
      uTexMatrix: { value: new THREE.Matrix4() },
      uTime: { value: 0 },
      uNight: { value: 0 }
    },
    vertexShader: 'uniform mat4 uTexMatrix; varying vec4 vRef; varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vRef = uTexMatrix * wp; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform sampler2D tReflect; uniform sampler2D tAlpha; uniform float uTime; uniform float uNight; varying vec4 vRef; varying vec2 vUv; varying vec3 vW; void main(){ float a = texture2D(tAlpha, vUv).r; if (a < 0.08) discard; vec2 uv = vRef.xy / max(vRef.w, 0.0001); uv += vec2(sin(vW.x * 3.0 + uTime * 1.3), cos(vW.z * 2.6 + uTime)) * 0.006; vec3 refl = texture2D(tReflect, uv).rgb; vec3 mud = vec3(0.045, 0.04, 0.03); vec3 col = mix(mud, refl, 0.82); col *= mix(1.0, 0.55, uNight); gl_FragColor = vec4(col, a * 0.94); }',
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3
  });
  puddles.forEach((p) => { p.material = puddleFxMat; });
  mark('reflexo planar');

  const textureMatrix = new THREE.Matrix4();
  function updateReflection() {
    reflCam.near = camera.near; reflCam.far = camera.far; reflCam.fov = camera.fov; reflCam.aspect = camera.aspect;
    reflCam.updateProjectionMatrix();
    reflCam.position.copy(camera.position); reflCam.position.y *= -1;
    const look = new THREE.Vector3();
    camera.getWorldDirection(look);
    const target = camera.position.clone().add(look);
    target.y *= -1;
    reflCam.up.set(0, -1, 0);
    reflCam.lookAt(target);
    reflCam.updateMatrixWorld();
    textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    textureMatrix.multiply(reflCam.projectionMatrix);
    textureMatrix.multiply(reflCam.matrixWorldInverse);
    puddleFxMat.uniforms.uTexMatrix.value.copy(textureMatrix);
    const vis = puddles.map((p) => p.visible);
    puddles.forEach((p) => { p.visible = false; });
    particles.visible = false;
    beams.forEach((b) => { b.visible = false; });
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(reflRT);
    renderer.clear();
    renderer.render(scene, reflCam);
    renderer.setRenderTarget(prevTarget);
    puddles.forEach((p, i) => { p.visible = vis[i]; });
    particles.visible = true;
    beams.forEach((b) => { b.visible = true; });
  }

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quadScene.add(quad);
  // Color comes from the ORIGINAL direct render to the screen (tone mapping, sRGB output and
  // blending exactly as the approved no-fx look). The offscreen target only provides depth.
  let sceneRT = null, screenTex = null;
  const copyPos = new THREE.Vector2(0, 0);
  function ensureTargets() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (sceneRT && sceneRT.width === s.x && sceneRT.height === s.y) return;
    if (sceneRT) sceneRT.dispose();
    if (screenTex) screenTex.dispose();
    // v15: depth only, at half resolution (it only feeds the light shafts and motion blur)
    const hx = Math.max(1, s.x >> 1), hy = Math.max(1, s.y >> 1);
    sceneRT = new THREE.WebGLRenderTarget(hx, hy, { depthBuffer: true });
    sceneRT.depthTexture = new THREE.DepthTexture(hx, hy);
    screenTex = new THREE.FramebufferTexture(s.x, s.y);
    screenTex.minFilter = THREE.LinearFilter;
    screenTex.magFilter = THREE.LinearFilter;
  }

  // v15 bloom: bright-pass at 1/4 resolution + separable blur; only highlights (sun, muzzle flashes, explosions, floodlights) glow
  let bA = null, bB = null;
  function ensureBloom() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(1, s.x >> 2), h = Math.max(1, s.y >> 2);
    if (bA && bA.width === w && bA.height === h) return;
    if (bA) { bA.dispose(); bB.dispose(); }
    bA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); bB = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  }
  const brightMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 0.72 } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uThr; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for(int x=-1;x<=1;x+=2) for(int y=-1;y<=1;y+=2) c += texture2D(tDiffuse, vUv + vec2(float(x), float(y)) * uTexel).rgb; c *= .25; float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThr, 1.0, l); gl_FragColor = vec4(c, 1.0); }' });
  const blurMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * .227; c += (texture2D(tDiffuse, vUv + uDir * 1.385).rgb + texture2D(tDiffuse, vUv - uDir * 1.385).rgb) * .316; c += (texture2D(tDiffuse, vUv + uDir * 3.23).rgb + texture2D(tDiffuse, vUv - uDir * 3.23).rgb) * .07; gl_FragColor = vec4(c, 1.0); }' });
  const postMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      uInvVP: { value: new THREE.Matrix4() },
      uPrevVP: { value: new THREE.Matrix4() },
      uSun: { value: new THREE.Vector2(0.72, 0.78) },
      uSunVis: { value: 1 },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uBlur: { value: 0 },
      uNeutral: { value: 0 },
      uTexel: { value: new THREE.Vector2(1 / 1080, 1 / 1920) },
      uSharp: { value: 0.42 },
      tBloom: { value: null },
      uBloom: { value: 0.55 }
    },
    depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse;',
      'uniform sampler2D tDepth;',
      'uniform mat4 uInvVP;',
      'uniform mat4 uPrevVP;',
      'uniform vec2 uSun;',
      'uniform float uSunVis;',
      'uniform float uTime;',
      'uniform float uNight;',
      'uniform float uBlur;',
      'uniform float uNeutral;',
      'uniform vec2 uTexel;',
      'uniform float uSharp;',
      'uniform sampler2D tBloom;',
      'uniform float uBloom;',
      'varying vec2 vUv;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'vec3 worldFromDepth(vec2 uv, float depth){',
      '  vec4 clip = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);',
      '  vec4 w = uInvVP * clip;',
      '  return w.xyz / w.w;',
      '}',
      'void main(){',
      '  vec2 uv = vUv;',
      '  float depth = texture2D(tDepth, uv).x;',
      // tDiffuse holds the display-referred (already tone mapped + sRGB) original frame
      '  vec3 col = texture2D(tDiffuse, uv).rgb;',
      '  if (uNeutral > 0.5) { gl_FragColor = vec4(col, 1.0); return; }',
      // v15 nitidez: light unsharp mask on the final frame, so textures, faces and HUD-adjacent edges stay crisp (counters the soft look)
      '  vec3 nb = texture2D(tDiffuse, uv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, uv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, uv - vec2(0.0, uTexel.y)).rgb;',
      '  col = clamp(col + (col - nb * 0.25) * uSharp, 0.0, 1.0);',
      // desfoque de movimento: camera reprojection, only while the camera really moves, small cap
      '  if (depth < 0.9999 && uBlur > 0.0005) {',
      '    vec3 wp = worldFromDepth(uv, depth);',
      '    vec4 prev = uPrevVP * vec4(wp, 1.0);',
      '    vec2 prevUv = prev.xy / prev.w * 0.5 + 0.5;',
      '    vec2 vel = (uv - prevUv) * uBlur;',
      '    float vlen = length(vel);',
      '    if (vlen > 0.006) {',
      '      vel *= min(1.0, 0.0025 / vlen);',
      '      vec3 acc = col;',
      '      for (int i = 1; i <= 5; i++) {',
      '        float t = float(i) / 5.0;',
      '        acc += texture2D(tDiffuse, uv - vel * t).rgb;',
      '      }',
      '      col = mix(col, acc / 6.0, 0.3);',
      '    }',
      '  }',
      // luz volumetrica (screen-space shafts): only sky pixels brighter than the haze contribute
      '  vec2 delta = (uSun - uv) / 28.0;',
      '  vec2 suv = uv;',
      '  float illum = 1.0;',
      '  float shafts = 0.0;',
      '  for (int i = 0; i < 28; i++) {',
      '    suv += delta;',
      '    vec3 s = texture2D(tDiffuse, suv).rgb;',
      '    float d = texture2D(tDepth, suv).x;',
      '    float sky = step(0.9995, d);',
      '    float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));',
      '    shafts += sky * smoothstep(0.80, 0.97, lum) * illum;',
      '    illum *= 0.94;',
      '  }',
      '  shafts /= 28.0;',
      '  col += shafts * (0.35 * uSunVis) * vec3(1.0, 0.90, 0.70);',
      // dispersao de luz: warm glow around the sun
      '  float sunDist = distance(uv * vec2(0.5625, 1.0), uSun * vec2(0.5625, 1.0));',
      '  float scatter = exp(-sunDist * 3.2) * 0.07 * uSunVis;',
      '  col += vec3(1.0, 0.78, 0.50) * scatter;',
      // correcao de cor: sunny warm grade, more contrast and saturation, blue sky kept blue
      '  col += texture2D(tBloom, uv).rgb * uBloom;',
      '  col = (col - 0.5) * 1.09 + 0.5;',
      '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
      '  col = mix(vec3(luma), col, 1.22);',
      '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);',
      '  col *= mix(vec3(1.035, 1.005, 0.955), vec3(0.88, 0.93, 1.08), uNight);',
      '  col = clamp(col, 0.0, 1.0);',
      '  vec2 vc = uv - 0.5;',
      '  float vig = smoothstep(1.05, 0.40, dot(vc, vc) * 1.5);',
      '  col *= mix(0.92, 1.0, vig);',
      '  float g = hash(uv * vec2(1080.0, 1920.0) + fract(uTime) * 91.7) - 0.5;',
      '  col += g * 0.016;',
      '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n')
  });

  const depthOnlyMat = new THREE.MeshDepthMaterial();
  const prevVP = new THREE.Matrix4();
  const currVP = new THREE.Matrix4();
  let lastT = performance.now();
  let frameN = 0;
  function sunScreen() {
    const dir = sun.position.clone().normalize();
    const p = camera.position.clone().add(dir.multiplyScalar(180));
    p.project(camera);
    return { x: p.x * 0.5 + 0.5, y: p.y * 0.5 + 0.5, vis: p.z < 1 ? 1 : 0 };
  }

  const origRender = renderer.render.bind(renderer);
  let inside = false;
  renderer.render = function (sc, cam) {
    if (inside || sc !== scene || cam !== camera) return origRender(sc, cam);
    inside = true;
    try {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      frameN++;
      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < PN; i++) {
        const v = pVel[i];
        arr[i * 3] += (v.x + Math.sin(now * 0.001 + v.ph) * 0.15) * dt;
        arr[i * 3 + 1] += v.y * dt;
        arr[i * 3 + 2] += v.z * dt;
        if (arr[i * 3] > 24) arr[i * 3] = -24;
        if (arr[i * 3 + 1] > 15) arr[i * 3 + 1] = 0.2;
        if (arr[i * 3 + 1] < 0.05) arr[i * 3 + 1] = 12;
      }
      pGeo.attributes.position.needsUpdate = true;
      const t = now * 0.00025;
      beamA.rotation.z = 0.18 + Math.sin(t) * 0.12;
      beamA.rotation.x = 0.12 + Math.cos(t * 0.8) * 0.08;
      beamB.rotation.z = -0.16 + Math.cos(t * 0.9) * 0.12;
      beamB.rotation.x = 0.1 + Math.sin(t * 0.7) * 0.08;
      const night = (typeof Sky !== 'undefined' && Sky.night) ? Sky.night : 0;
      beamA.material.uniforms.uOpacity.value = 0.018 + night * 0.16;
      beamB.material.uniforms.uOpacity.value = 0.015 + night * 0.16;
      // v15 perf: the shadow map is rendered once per frame (it used to be redrawn for every one of the 3 scene passes)
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      if (frameN % 3 === 0) updateReflection();
      puddleFxMat.uniforms.uTime.value = now * 0.001;
      puddleFxMat.uniforms.uNight.value = night;

      ensureTargets();
      // depth only (cheap override material, no shading)
      renderer.setRenderTarget(sceneRT);
      renderer.clear();
      const ovr = scene.overrideMaterial;
      scene.overrideMaterial = depthOnlyMat;
      origRender(scene, camera);
      scene.overrideMaterial = ovr;
      // original color pipeline, straight to the screen
      renderer.setRenderTarget(null);
      origRender(scene, camera);
      renderer.copyFramebufferToTexture(copyPos, screenTex);

      camera.updateMatrixWorld();
      currVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const inv = currVP.clone().invert();
      const sp = sunScreen();
      ensureBloom();
      quad.material = brightMat; brightMat.uniforms.tDiffuse.value = screenTex; brightMat.uniforms.uTexel.value.set(1.5 / screenTex.image.width, 1.5 / screenTex.image.height);
      brightMat.uniforms.uThr.value = 0.86 - night * 0.22;
      renderer.setRenderTarget(bA); renderer.render(quadScene, quadCam);
      quad.material = blurMat; blurMat.uniforms.tDiffuse.value = bA.texture; blurMat.uniforms.uDir.value.set(1.4 / bA.width, 0); renderer.setRenderTarget(bB); renderer.render(quadScene, quadCam);
      blurMat.uniforms.tDiffuse.value = bB.texture; blurMat.uniforms.uDir.value.set(0, 1.4 / bA.height); renderer.setRenderTarget(bA); renderer.render(quadScene, quadCam);
      postMat.uniforms.tBloom.value = bA.texture;
      postMat.uniforms.uBloom.value = 0.45 + night * 0.35;
      postMat.uniforms.tDiffuse.value = screenTex;
      postMat.uniforms.tDepth.value = sceneRT.depthTexture;
      postMat.uniforms.uInvVP.value.copy(inv);
      postMat.uniforms.uPrevVP.value.copy(prevVP);
      postMat.uniforms.uSun.value.set(sp.x, sp.y);
      postMat.uniforms.uSunVis.value = sp.vis * (1 - night * 0.65);
      postMat.uniforms.uTime.value = now * 0.001;
      postMat.uniforms.uTexel.value.set(1 / screenTex.image.width, 1 / screenTex.image.height);
      postMat.uniforms.uNight.value = night;
      postMat.uniforms.uBlur.value = frameN > 2 ? 0.6 : 0;
      postMat.uniforms.uNeutral.value = params.get('neutral') === '1' ? 1 : 0;
      quad.material = postMat;
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCam);
      prevVP.copy(currVP);
    } catch (e) {
      console.warn('fx', e);
      renderer.setRenderTarget(null);
      origRender(scene, camera);
    } finally {
      inside = false;
    }
  };
  mark('dispersao de luz');
  mark('desfoque de movimento');
  mark('correcao de cor');
  window.__FX.ready = true;
})();
