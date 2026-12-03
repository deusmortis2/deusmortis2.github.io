/**
 * The duelling ground both graphics settings share: the arena's barrier,
 * fireflies, the order everything is built in and how it all moves. Each
 * look (world.js for high detail, world-classic.js for Classic) supplies
 * its own sky, ground, pylons, scenery, tower, islands and clouds through
 * G.arena.build(look). std and mesh are the small helpers both looks use.
 */
(function () {
  'use strict';
  const G = window.G;

  function std(colour, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: colour, roughness: 0.85, metalness: 0.05 }, extra || {}));
  }
  function mesh(geo, mat, x, y, z, parent, shadow) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    parent.add(m);
    return m;
  }
  function barrier(scene) {
    const a = G.ARENA;
    const mat = new THREE.MeshBasicMaterial({
      map: G.tex.barrier,
      // Golden runes marking the arena's edge, blended normally (not added
      // as light) so they read as gold even against a bright sky.
      color: 0xffbf24,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const h = 60;
    const group = new THREE.Group();
    for (const [x, z, ry] of [
      [0, -a, 0],
      [0, a, Math.PI],
      [a, 0, -Math.PI / 2],
      [-a, 0, Math.PI / 2],
    ]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(a * 2, h), mat);
      p.position.set(x, h / 2, z);
      p.rotation.y = ry;
      group.add(p);
    }
    scene.add(group);
    return mat;
  }
  function fireflies(scene) {
    const n = 220;
    const pos = new Float32Array(n * 3);
    const seeds = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = G.rand(34, 90);
      seeds.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: G.rand(0.5, 16), p: Math.random() * 6 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffc966,
        size: 0.16,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pts.frustumCulled = false;
    scene.add(pts);
    return { geo, seeds };
  }
  // Builds the world for a look:
  //   fog          [colour, near, far]
  //   crystalY     the height the pylon crystals float at
  //   sky, lights  (scene, sunDir)
  //   ground, pylons, wizardTower, islands  (scene)
  //   scenery      (scene): what rings the arena (woods, hills, castle)
  //   clouds       (scene, sunDir): returns the cloud group, which turns
  //   useRenderer  (renderer): finishing touches that need the renderer
  function build(look) {
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(...look.fog);
    const sunDir = new THREE.Vector3(0.45, 0.62, 0.62).normalize();
    look.sky(scene, sunDir);
    look.lights(scene, sunDir);
    look.ground(scene);
    const barrierMat = barrier(scene);
    const py = look.pylons(scene);
    look.scenery(scene);
    const tower = look.wizardTower(scene);
    const isl = look.islands(scene);
    const ff = fireflies(scene);
    const cl = look.clouds(scene, sunDir);

    function update(dt, t) {
      G.tex.barrier.offset.y = (t * 0.04) % 1;
      barrierMat.opacity = 0.38 + Math.sin(t * 1.3) * 0.06;
      py.crystals.forEach((c, i) => {
        c.rotation.y = t * 0.8 + i;
        c.position.y = look.crystalY + Math.sin(t * 1.5 + i) * 0.3;
      });
      py.lights.forEach((l, i) => {
        l.intensity = 1.1 + Math.sin(t * 7 + i * 2) * 0.12 + Math.sin(t * 13 + i) * 0.06;
      });
      tower.stones.rotation.y = t * 0.4;
      tower.orb.scale.setScalar(1 + Math.sin(t * 2) * 0.08);
      for (const it of isl) {
        it.g.position.y = it.baseY + Math.sin(t * 0.4 + it.phase) * 1.6;
        it.g.rotation.y = t * 0.02 + it.phase;
      }
      const arr = ff.geo.attributes.position.array;
      ff.seeds.forEach((s, i) => {
        arr[i * 3] = s.x + Math.sin(t * 0.3 + s.p) * 2;
        arr[i * 3 + 1] = s.y + Math.sin(t * 0.8 + s.p * 2) * 0.8;
        arr[i * 3 + 2] = s.z + Math.cos(t * 0.25 + s.p) * 2;
      });
      ff.geo.attributes.position.needsUpdate = true;
      cl.rotation.y = t * 0.004;
    }

    return { scene, update, useRenderer: look.useRenderer };
  }

  G.arena = { build, mesh, std };
})();
