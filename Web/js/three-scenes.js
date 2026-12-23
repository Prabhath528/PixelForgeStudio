/* THE STUDIO — Pixel Forge Studio 2.0
   One fixed WebGL stage behind the whole page. A stylised programmer's studio (glTF) is built by a
   scan-line, then the camera orbits it, flies inside past the three "desks" of work, settles on the
   screens, and finally pulls back out. Camera path = keyframes anchored to real section positions.
   Nothing in the page depends on WebGL — a rendered poster is the fallback.
   Model: "Programmer Desk Setup – Stylized 3D Room" by Saad Hesham, CC BY 4.0 (optimised for web). */
(function (root) {
  "use strict";
  var PFS = (root.PFS = root.PFS || {});
  var stage = (PFS.stage = PFS.stage || { ready: false, intro: 0, roomReady: false });

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var easeIO = function (t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* Room measurements, in the model's own units (verified from the glTF):
     interior x[-1.7,2.53] y[0.43,3.76] z[-2.17,1.97]; screens on the back wall (z≈1.2–1.7); open front faces −Z, no ceiling.
     We centre the room on ROOM_C and yaw it by π so the open front faces the camera (+Z). */
  var ROOM_C = [0.4, 2.1, -0.1];

  /* ---------- procedural studio lighting for reflections ---------- */
  function makeEnv(THREE, renderer) {
    if (!renderer || !THREE.PMREMGenerator) return null;
    var pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.background = new THREE.Color(0x02030a);
    var add = function (w, h, col, pos) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    add(16, 3, new THREE.Color(5, 5, 5.5), [0, 9, 2]);
    add(3, 14, new THREE.Color(0.3, 0.9, 3.6), [-10, 0, 3]);
    add(3, 10, new THREE.Color(1.8, 2.1, 3.0), [10, 2, -4]);
    add(14, 2, new THREE.Color(1.0, 0.45, 0.2), [0, -7, 6]);
    var rt = pm.fromScene(es, 0.03); pm.dispose();
    es.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return rt.texture;
  }

  /* ---------- world ---------- */
  function createWorld(o) {
    var THREE = o.THREE, T = o.tier;
    var scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x050608, 0.02);
    var camera = new THREE.PerspectiveCamera(40, o.aspect || 1.6, 0.05, 240);
    var env = makeEnv(THREE, o.renderer); if (env) scene.environment = env;

    var rig = new THREE.Group(); scene.add(rig);        /* positions the studio */
    var pivot = new THREE.Group(); rig.add(pivot);      /* yaw */
    var holder = new THREE.Group(); pivot.add(holder);  /* recentres the model */

    /* build-up: a clipping plane sweeps up the room, a glowing scan outline rides on it */
    var clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
    var scanGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3.2, 0, -3.2), new THREE.Vector3(3.2, 0, -3.2), new THREE.Vector3(3.2, 0, 3.2), new THREE.Vector3(-3.2, 0, 3.2)]);
    var scan = new THREE.LineLoop(scanGeo, new THREE.LineBasicMaterial({ color: 0x6f97ff, transparent: true, opacity: 0 })); scene.add(scan);
    var scan2 = new THREE.LineLoop(scanGeo, new THREE.LineBasicMaterial({ color: 0x2f6bff, transparent: true, opacity: 0 })); scene.add(scan2);

    var room = { loaded: false, mixer: null, mats: [], height: 3.4, base: -1.7 };

    function setRoom(gltf) {
      var model = gltf.scene;
      model.position.set(-ROOM_C[0], -ROOM_C[1], -ROOM_C[2]);
      holder.add(model); pivot.rotation.y = Math.PI;
      model.traverse(function (n) {
        if (!n.isMesh) return;
        n.frustumCulled = true; n.castShadow = !!T.shadows; n.receiveShadow = !!T.shadows;
        var ms = Array.isArray(n.material) ? n.material : [n.material];
        ms.forEach(function (m) {
          m.clippingPlanes = [clip]; m.clipShadows = true; m.envMapIntensity = 0.9;
          if (m.emissiveMap || (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.02)) { m.userData.e0 = m.emissiveIntensity == null ? 1 : m.emissiveIntensity; room.mats.push(m); }
        });
      });
      if (gltf.animations && gltf.animations.length) {
        room.mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach(function (c) { var a = room.mixer.clipAction(c); a.play(); });
      }
      room.loaded = true; stage.roomReady = true;
    }

    /* lights */
    scene.add(new THREE.HemisphereLight(0x3a4f8a, 0x080a12, 0.9));
    var key = new THREE.PointLight(0x4a7dff, 34, 0, 2); key.position.set(-3.5, 2.6, 6); rig.add(key);
    var fill = new THREE.PointLight(0xff7ad9, 10, 0, 2); fill.position.set(3.8, 0.8, 3.2); rig.add(fill);
    var rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(3, 6, -6); rig.add(rim); rig.add(rim.target);
    var inner = new THREE.PointLight(0x9bb6ff, 0, 0, 2); inner.position.set(0, 0.9, 0.3); rig.add(inner); /* lamp for the fly-through */
    var sun = null;
    if (T.shadows) {
      sun = new THREE.DirectionalLight(0xcad8ff, 1.1); sun.position.set(2, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      var sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 24; sun.shadow.bias = -0.0005; rig.add(sun); rig.add(sun.target);
    }

    /* halo behind the studio */
    var N = 64, d = new Uint8Array(N * N * 4);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var r = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2), a = Math.pow(clamp(1 - r, 0, 1), 2.2), k = (y * N + x) * 4; d[k] = 70; d[k + 1] = 130; d[k + 2] = 255; d[k + 3] = Math.round(a * 255); }
    var tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); tex.needsUpdate = true;
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }));
    halo.scale.setScalar(15); halo.position.set(0, 0, -3.2); rig.add(halo);

    /* floor + grid (the studio floats above a reflective ground) */
    var FLOOR_Y = -2.15;
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ color: 0x05070b, metalness: 0.92, roughness: 0.34, envMapIntensity: 0.6 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = !!T.shadows; scene.add(floor);
    var grid = new THREE.GridHelper(220, 110, 0x2f6bff, 0x1a2a58); grid.material.transparent = true; grid.material.opacity = 0.18; grid.material.depthWrite = false; scene.add(grid);

    /* dust */
    var DN = T.dust, dp = new Float32Array(DN * 3), ds = new Float32Array(DN * 3), rnd = mulberry32(77);
    for (var i = 0; i < DN; i++) { dp[i * 3] = (rnd() - 0.5) * 40; dp[i * 3 + 1] = -2 + rnd() * 12; dp[i * 3 + 2] = -22 + rnd() * 40; ds[i * 3] = rnd(); ds[i * 3 + 1] = rnd(); ds[i * 3 + 2] = rnd(); }
    var dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3)); dg.setAttribute("aSeed", new THREE.BufferAttribute(ds, 3));
    var dm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 60 }, uOpacity: { value: 0.9 }, uA: { value: new THREE.Color(0x9ab6ff) }, uB: { value: new THREE.Color(0x2f6bff) } },
      vertexShader: "attribute vec3 aSeed;uniform float uTime;uniform float uPx;varying float vA;varying float vM;void main(){vec3 p=position;p.x+=sin(uTime*.12+aSeed.x*6.283)*.6;p.y+=cos(uTime*.10+aSeed.y*6.283)*.5;p.z+=sin(uTime*.09+aSeed.z*6.283)*.5;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float dd=-mv.z;gl_PointSize=uPx*(.35+aSeed.x*.9)/max(dd,.5);vA=smoothstep(60.,5.,dd)*smoothstep(.6,2.5,dd);vM=aSeed.y;}",
      fragmentShader: "uniform vec3 uA;uniform vec3 uB;uniform float uOpacity;varying float vA;varying float vM;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,r);gl_FragColor=vec4(mix(uA,uB,vM),a*vA*uOpacity);}"
    });
    var dust = new THREE.Points(dg, dm); dust.frustumCulled = false; scene.add(dust);

    function update(S, time, dt, ptr) {
      var rv = clamp(S.reveal, 0, 1);
      /* scan-line build: sweep the clip plane from below the base to above the walls */
      var yTop = lerp(-2.0, 3.1, easeIO(rv)); clip.constant = rv >= 1 ? 99 : yTop + S.gy;
      var vis = rv > 0.001 && rv < 0.999;
      scan.visible = scan2.visible = vis; scan.position.y = scan2.position.y = yTop + S.gy; scan.position.x = scan2.position.x = S.gx; scan.position.z = scan2.position.z = S.gz;
      scan.material.opacity = 0.9 * Math.sin(rv * Math.PI); scan2.scale.setScalar(1.12 + Math.sin(time * 3) * 0.02); scan2.material.opacity = 0.35 * Math.sin(rv * Math.PI);
      scan.rotation.y = scan2.rotation.y = S.yaw;

      if (room.mixer) room.mixer.update(dt);
      var eI = 0.55 + S.glow * 1.5;
      for (var m = 0; m < room.mats.length; m++) room.mats[m].emissiveIntensity = room.mats[m].userData.e0 * eI;

      rig.position.set(S.gx, S.gy, S.gz); pivot.rotation.y = Math.PI + S.yaw + Math.sin(time * 0.3) * 0.015 * S.sway;
      halo.material.opacity = clamp(0.18 + S.glow * 0.45, 0, 1) * 0.55 * rv;
      key.intensity = 22 + 36 * S.glow; inner.intensity = S.inner * 10;

      var px = ptr.x * 0.4 * S.sway, py = ptr.y * 0.22 * S.sway;
      camera.position.set(S.camX + px, S.camY + py, S.camZ);
      camera.lookAt(S.lookX + px * 0.2, S.lookY, S.lookZ);
      if (camera.fov !== S.fov) { camera.fov = S.fov; camera.updateProjectionMatrix(); }
      grid.position.set(Math.round(camera.position.x / 2) * 2, FLOOR_Y + S.gy + 0.01, Math.round(camera.position.z / 2) * 2);
      floor.position.set(camera.position.x, FLOOR_Y + S.gy, camera.position.z);
      dm.uniforms.uTime.value = time;
    }

    function resize(w, h, dpr) { camera.aspect = w / h; camera.updateProjectionMatrix(); dm.uniforms.uPx.value = 62 * dpr * (h / 900); }
    function dispose() { [dg, floor.geometry, grid.geometry, scanGeo].forEach(function (g) { g.dispose(); }); [dm, floor.material, grid.material, halo.material, scan.material, scan2.material].forEach(function (m) { m.dispose(); }); tex.dispose(); if (env) env.dispose(); }
    return { scene: scene, camera: camera, update: update, resize: resize, dispose: dispose, setRoom: setRoom, room: room, rig: rig, pivot: pivot, clip: clip, light: { key: key, inner: inner } };
  }

  /* ---------- scroll keyframes (world units; studio centred on the origin, front faces +Z) ----------
     Back-wall screens sit near world (x -0.75…1.07, y -0.6…1.1, z ≈ -1.7). */
  function device(aspect) {
    return aspect < 0.85 ? { gx: 0, gy: 2.6, lookX: 0, lookY: 0.2, fov: 58, inner: 1.5, R: 15 }
      : aspect < 1.25 ? { gx: 2.0, gy: 0.5, lookX: 0, lookY: 0, fov: 46, inner: 1.15, R: 12 }
      : { gx: 3.9, gy: 0.35, lookX: 0, lookY: 0.1, fov: 38, inner: 1.0, R: 11 };
  }
  var DEFAULTS = { reveal: 0, camX: 0, camY: 0.8, camZ: 11.5, lookX: 0, lookY: 0, lookZ: 0, fov: 38, gx: 2.9, gy: 0.1, gz: 0, yaw: 0.4, glow: 0.3, dim: 1, inner: 0, sway: 1 };

  function makeKeys(an, D) {
    var K = function (y, s) { var o = {}; for (var k in DEFAULTS) o[k] = DEFAULTS[k]; for (var k2 in s) o[k2] = s[k2]; o.fov = D.fov; return { y: y, s: o }; };
    var iz = function (z) { return -1.7 + (z + 1.7) * D.inner; }; /* pulls interior shots back on narrow screens */
    var R = D.R, hx = D.gx, hy = D.gy;
    var keys = [
      K(0, { reveal: 0, gx: hx, gy: hy, camX: 0, camY: 0.9, camZ: R, lookX: D.lookX, lookY: D.lookY, yaw: 0.45, glow: 0.3, dim: 1 }),
      K(an.heroEnd * 0.35, { reveal: 1, gx: hx, gy: hy, camX: -1.2, camY: 1.2, camZ: R - 0.4, lookX: D.lookX, lookY: D.lookY, yaw: 0.2, glow: 0.5, dim: 1 }),
      /* Transformation: orbit round the studio */
      K(an.heroEnd, { reveal: 1, gx: hx * 0.45, gy: hy, camX: -7.2, camY: 2.6, camZ: 7.6, lookX: 0, lookY: 0, yaw: -0.1, glow: 0.7, dim: 1 }),
      K(an.svcStart, { reveal: 1, gx: hx * 0.45, gy: hy, camX: -7.2, camY: 2.6, camZ: 7.6, lookX: 0, lookY: 0, yaw: -0.1, glow: 0.75, dim: 0.95 }),
      /* Engineering: fly in, three stops (software · web · web apps) */
      K(lerp(an.svcStart, an.svcEnd, 0.28), { reveal: 1, gx: 0, gy: 0, camX: -1.6, camY: 0.9, camZ: 4.6, lookX: 0, lookY: 0.1, lookZ: -1.5, yaw: 0, glow: 0.8, dim: 0.9, inner: 0.6 }),
      K(lerp(an.svcStart, an.svcEnd, 0.5), { reveal: 1, gx: 0, gy: 0, camX: -0.7, camY: 0.35, camZ: iz(0.7), lookX: -0.3, lookY: 0.25, lookZ: -1.7, yaw: 0, glow: 0.9, dim: 0.9, inner: 1 }),
      K(lerp(an.svcStart, an.svcEnd, 0.75), { reveal: 1, gx: 0, gy: 0, camX: 0.7, camY: 0.25, camZ: iz(0.6), lookX: 1.5, lookY: 0.05, lookZ: -1.5, yaw: 0, glow: 1, dim: 0.9, inner: 1 }),
      K(an.svcEnd, { reveal: 1, gx: 0, gy: 0, camX: -1.1, camY: -0.15, camZ: iz(0.9), lookX: -0.5, lookY: -0.5, lookZ: -1.2, yaw: 0, glow: 1, dim: 0.9, inner: 1 }),
      /* Creation: settle on the screens */
      K(an.creStart, { reveal: 1, gx: 0, gy: 0, camX: 0.1, camY: 0.22, camZ: iz(0.5), lookX: 0.1, lookY: 0.12, lookZ: -1.7, yaw: 0, glow: 1.1, dim: 1, inner: 1 }),
      K(an.creEnd, { reveal: 1, gx: 0, gy: 0, camX: 0.1, camY: 0.2, camZ: iz(-0.1), lookX: 0.1, lookY: 0.12, lookZ: -1.7, yaw: 0, glow: 1.3, dim: 1, inner: 1 }),
      /* Portfolio → process → about: step back and dim, studio becomes the backdrop */
      K(an.worksTop + an.vh * 0.7, { reveal: 1, gx: 0, gy: 0, camX: 1.6, camY: 1.3, camZ: 6.5, lookX: 0, lookY: 0.2, lookZ: 0, yaw: 0, glow: 0.8, dim: 0.22 }),
      K(an.contactTop - an.vh * 0.9, { reveal: 1, gx: 0, gy: 0, camX: -1.6, camY: 1.4, camZ: 7.5, lookX: 0, lookY: 0.2, lookZ: 0, yaw: 0, glow: 0.8, dim: 0.22 }),
      /* Next reality: pull out to the wide shot */
      K(an.max, { reveal: 1, gx: hx, gy: hy, camX: 0, camY: 1.1, camZ: R + 1.5, lookX: D.lookX, lookY: D.lookY, lookZ: 0, yaw: 0.35, glow: 1.2, dim: 0.8 })
    ];
    for (var i = 1; i < keys.length; i++) if (keys[i].y <= keys[i - 1].y) keys[i].y = keys[i - 1].y + 1;
    return keys;
  }
  function sample(keys, y, out) {
    var i = 0; while (i < keys.length - 2 && y > keys[i + 1].y) i++;
    var a = keys[i], b = keys[i + 1], t = smooth((y - a.y) / Math.max(1, b.y - a.y));
    if (y <= keys[0].y) t = 0; if (y >= keys[keys.length - 1].y) { a = b; t = 0; }
    for (var k in a.s) out[k] = lerp(a.s[k], b.s[k], t);
    return out;
  }

  /* ---------- page integration ---------- */
  function readAnchors() {
    var vh = root.innerHeight, sy = root.scrollY || 0, doc = document.documentElement;
    var el = function (id) { return document.getElementById(id); };
    var top = function (id) { var e = el(id); return e ? e.getBoundingClientRect().top + sy : null; };
    var hgt = function (id) { var e = el(id); return e ? e.offsetHeight : 0; };
    var max = Math.max(1, doc.scrollHeight - vh);
    var main = document.querySelector("main"); if (main) max = Math.max(1, main.getBoundingClientRect().bottom + sy - vh);
    var heroH = hgt("top"), svcT = top("services"), creT = top("creation"), wT = top("works"), cT = top("contact");
    if (svcT == null || creT == null || wT == null || cT == null) return null;
    return { vh: vh, max: max, heroEnd: Math.max(1, heroH - vh), svcStart: svcT, svcEnd: Math.max(svcT + 2, svcT + hgt("services") - vh), creStart: creT, creEnd: Math.max(creT + 2, creT + hgt("creation") - vh), worksTop: wT, contactTop: cT };
  }

  function loadRoom(THREE, tier, world, done) {
    var L = root.PFSLoader; if (!L) { done(new Error("loader missing")); return; }
    var loader = new L.GLTFLoader();
    if (L.MeshoptDecoder) loader.setMeshoptDecoder(L.MeshoptDecoder);
    var url = tier.name === "low" ? "assets/models/studio-room-lite.glb" : "assets/models/studio-room.glb";
    loader.load(url, function (g) { try { world.setRoom(g); done(null); } catch (e) { done(e); } }, function (e) { if (e && e.total) { stage.loadProgress = e.loaded / e.total; } }, function (e) { done(e || new Error("load failed")); });
  }

  function init() {
    var canvas = document.getElementById("stage-canvas"), THREE = root.THREE, html = document.documentElement;
    if (!canvas || !THREE) { html.classList.add("no-webgl"); return; }
    var T = PFS.tier(), renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: T.aa, alpha: true, powerPreference: "high-performance", stencil: false });
      if (!renderer.getContext()) throw new Error("no ctx");
    } catch (err) { html.classList.add("no-webgl"); return; }
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.setClearColor(0x000000, 0);
    renderer.localClippingEnabled = true;
    if (T.shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

    var w = canvas.clientWidth || root.innerWidth, h = canvas.clientHeight || root.innerHeight;
    var world = createWorld({ THREE: THREE, tier: T, renderer: renderer, aspect: w / h });
    var S = {}, Tg = {}, ptr = { x: 0, y: 0, tx: 0, ty: 0 }, keys = null, dev = device(w / h), dpr = 1;
    for (var k in DEFAULTS) S[k] = DEFAULTS[k];

    function size() {
      w = canvas.clientWidth || root.innerWidth; h = canvas.clientHeight || root.innerHeight;
      dpr = Math.min(root.devicePixelRatio || 1, T.dpr); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); world.resize(w, h, dpr);
      dev = device(w / h); rebuild();
    }
    function rebuild() { var an = readAnchors(); if (an) keys = makeKeys(an, dev); }
    PFS.stage.rebuild = rebuild;
    function applyTarget() {
      if (!keys) { for (var k in DEFAULTS) Tg[k] = DEFAULTS[k]; Tg.gx = dev.gx; Tg.gy = dev.gy; Tg.fov = dev.fov; return; }
      sample(keys, root.scrollY || 0, Tg);
    }

    size(); stage.ready = true;
    var canvasEl = document.getElementById("stage");
    var roomState = "loading", tReady = 0;
    loadRoom(THREE, T, world, function (err) {
      if (err) { roomState = "failed"; html.classList.add("no-webgl"); console.warn("Studio model failed to load:", err); return; }
      roomState = "ready"; tReady = performance.now(); html.classList.add("room-ready");
      if (PFS.reduced) paintStatic();
    });

    function paintStatic() {
      applyTarget(); for (var k1 in Tg) S[k1] = Tg[k1];
      S.reveal = 1; S.sway = 0; S.gx = dev.gx; S.gy = dev.gy; S.camX = 0; S.camY = 0.9; S.camZ = dev.R; S.lookX = dev.lookX; S.lookY = dev.lookY; S.lookZ = 0; S.yaw = 0.45; S.glow = 0.6; S.inner = 0;
      world.update(S, 2, 0, ptr); renderer.render(world.scene, world.camera);
    }
    html.classList.add("stage-ready");

    /* reduced motion: one calm, fully built frame. No loop, no scroll coupling. */
    if (PFS.reduced) {
      var rs; root.addEventListener("resize", function () { clearTimeout(rs); rs = setTimeout(function () { size(); if (roomState === "ready") paintStatic(); }, 150); });
      return;
    }

    if (matchMedia("(pointer:fine)").matches) root.addEventListener("pointermove", function (e) { ptr.tx = (e.clientX / root.innerWidth - 0.5) * 2; ptr.ty = -(e.clientY / root.innerHeight - 0.5) * 2; }, { passive: true });
    var rt; root.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    if ("ResizeObserver" in root) { var main = document.querySelector("main"), tm; if (main) new ResizeObserver(function () { clearTimeout(tm); tm = setTimeout(rebuild, 120); }).observe(main); }
    root.addEventListener("load", function () { rebuild(); setTimeout(rebuild, 600); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);

    var t0 = performance.now(), last = t0, acc = 0, lowFps = T.fps < 60, first = true;
    function frame() {
      var now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (document.hidden) return;
      if (lowFps) { acc += dt; if (acc < 1 / 32) return; dt = acc; acc = 0; }
      var time = (now - t0) / 1000;
      applyTarget();
      var kk = 1 - Math.pow(0.0006, dt);
      for (var key in Tg) S[key] = first ? Tg[key] : lerp(S[key], Tg[key], kk);
      first = false;
      /* intro: once the model is ready, a 2.8s scan builds the studio (scroll can only reveal as far as the intro has gone) */
      var intro = roomState === "ready" ? easeIO((now - tReady - 250) / 2800) : 0; stage.intro = intro;
      S.reveal = Math.min(S.reveal, intro);
      if (canvasEl) canvasEl.style.opacity = (0.22 + 0.78 * clamp((S.dim - 0.22) / 0.78, 0, 1)).toFixed(3);
      world.update(S, time, dt, ptr);
      ptr.x = lerp(ptr.x, ptr.tx, 0.05); ptr.y = lerp(ptr.y, ptr.ty, 0.05);
      renderer.render(world.scene, world.camera);
    }
    if (root.gsap && root.gsap.ticker) root.gsap.ticker.add(frame); else (function loop() { frame(); requestAnimationFrame(loop); })();

    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); html.classList.add("no-webgl"); });
    canvas.addEventListener("webglcontextrestored", function () { html.classList.remove("no-webgl"); });
  }

  PFS.initStage = init;
  PFS._test = { createWorld: createWorld, makeKeys: makeKeys, sample: sample, device: device, DEFAULTS: DEFAULTS };
  if (typeof document !== "undefined" && document.getElementById && document.getElementById("stage-canvas")) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }
})(typeof window !== "undefined" ? window : globalThis);
