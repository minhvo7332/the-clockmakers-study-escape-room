// scene.js — one job: build the Three.js clockmaker's study and animate it.
// Room: 6m x 5m, camera near the door side, drag-to-look. All textures are
// canvas-drawn at runtime (no image files, no network). Hotspots are meshes
// with userData.hotspot set; interact.js raycasts them.

import * as THREE from 'three';
import { woodTexture, wallpaperTexture, clockFaceTexture, paintingTexture, watchFaceTexture, rugTexture, blueprintTexture } from './textures.js';

export function buildScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1416);
  scene.fog = new THREE.Fog(0x0a1416, 8, 16);

  const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 40);
  const camBase = new THREE.Vector3(0, 1.55, 2.25);
  camera.position.copy(camBase);

  // ---- lights: warm chandelier, cool moon, desk lamp ----
  scene.add(new THREE.AmbientLight(0x334455, 0.85));
  const chand = new THREE.PointLight(0xffc873, 22, 12, 1.6);
  chand.position.set(0, 2.75, -0.6);
  chand.castShadow = true;
  chand.shadow.mapSize.set(1024, 1024);
  scene.add(chand);
  const moon = new THREE.DirectionalLight(0x8fb4ff, 1.6);
  moon.position.set(5, 3.4, -0.5);
  moon.target.position.set(-1, 1, -1);
  scene.add(moon, moon.target);
  const lamp = new THREE.PointLight(0xffb45e, 6, 4, 1.8);
  lamp.position.set(-1.9, 1.25, -1.55);
  scene.add(lamp);

  const mat = {
    floor: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75 }),
    wall: new THREE.MeshStandardMaterial({ map: wallpaperTexture(), roughness: 0.9 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x4a2f16, roughness: 0.7 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.65 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.85, roughness: 0.3 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x2c2c30, metalness: 0.7, roughness: 0.45 }),
    door: new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: 0.6 }),
    rug: new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 0.95 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x9fc4e8, emissive: 0x33507a, emissiveIntensity: 0.7, roughness: 0.1, metalness: 0.2 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xf2e6c9, roughness: 0.9 }),
  };

  const room = new THREE.Group();
  scene.add(room);
  const box = (w, h, d, m, x, y, z, parent = room) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ---- shell: floor, ceiling, four walls ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), mat.floor);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({ color: 0x2a1f14, roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2; room.add(ceil);
  const wallTex = mat.wall;
  const mkWall = (w, h, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallTex);
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; room.add(m); return m;
  };
  mkWall(6, 3.2, 0, 1.6, -2.5, 0);            // back
  mkWall(6, 3.2, 0, 1.6, 2.5, Math.PI);       // behind camera
  mkWall(5, 3.2, -3, 1.6, 0, Math.PI / 2);    // left
  mkWall(5, 3.2, 3, 1.6, 0, -Math.PI / 2);    // right
  // wainscot strip on back wall
  box(6, 0.9, 0.04, mat.darkWood, 0, 0.45, -2.48);

  // ---- rug, gears, chandelier ----
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), mat.rug);
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, -0.3); rug.receiveShadow = true; room.add(rug);
  const gearMat = mat.brass;
  const gearPositions = [[0.7, -0.9, 0.16], [0.95, -0.7, 0.12], [-0.5, 0.5, 0.2]];
  for (const [gx, gz, r] of gearPositions) {
    const gear = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 20), gearMat);
    disc.castShadow = true; gear.add(disc);
    for (let i = 0; i < 8; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.03), gearMat);
      const a = (i / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      tooth.rotation.y = -a; gear.add(tooth);
    }
    gear.position.set(gx, 0.03, gz);
    gear.rotation.y = Math.random() * 3;
    room.add(gear);
  }
  const chandGroup = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 10, 28), mat.brass);
  ring.rotation.x = Math.PI / 2; ring.castShadow = false; chandGroup.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xf2e6c9, emissive: 0xffc873, emissiveIntensity: 1.4 }));
    candle.position.set(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3);
    chandGroup.add(candle);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), mat.iron);
  stem.position.y = 0.35; chandGroup.add(stem);
  chandGroup.position.set(0, 2.78, -0.8);
  room.add(chandGroup);

  // ---- door (hinged group) + keypad + keyhole ----
  const doorGroup = new THREE.Group();
  doorGroup.position.set(1.05, 0, -2.47);
  room.add(doorGroup);
  const doorMesh = box(1.0, 2.1, 0.08, mat.door, 0.5, 1.05, 0, doorGroup);
  const panel1 = box(0.72, 0.7, 0.02, mat.darkWood, 0.5, 1.55, 0.05, doorGroup);
  const panel2 = box(0.72, 0.7, 0.02, mat.darkWood, 0.5, 0.6, 0.05, doorGroup);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mat.brass);
  knob.position.set(0.88, 1.05, 0.07); doorGroup.add(knob);
  const keyhole = box(0.07, 0.12, 0.02, mat.iron, 0.88, 0.92, 0.06, doorGroup);
  const bolt = box(0.16, 0.05, 0.04, mat.iron, 0.08, 1.35, 0.06, doorGroup);
  bolt.name = 'doorBolt';
  // frame
  box(0.08, 2.2, 0.1, mat.darkWood, 1.0, 1.1, -2.47);
  box(0.08, 2.2, 0.1, mat.darkWood, 2.1, 1.1, -2.47);
  box(1.18, 0.08, 0.1, mat.darkWood, 1.55, 2.2, -2.47);
  // light spilling from behind the door (revealed when open)
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  doorGlow.position.set(1.55, 1.05, -2.56);
  doorGlow.visible = false;
  room.add(doorGlow);
  // keypad beside the door
  const keypadMesh = box(0.22, 0.3, 0.05, mat.iron, 0.85, 1.5, -2.44);
  const keypadScreen = box(0.16, 0.07, 0.01, new THREE.MeshStandardMaterial({ color: 0x0a2a1a, emissive: 0x2aff8a, emissiveIntensity: 0.8 }), 0.85, 1.6, -2.41);
  keypadScreen.name = 'keypadScreen';

  // ---- wall clock (stopped at 4:15) ----
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 2.3, -2.46);
  room.add(clockGroup);
  const clockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 40), mat.darkWood);
  clockBody.rotation.x = Math.PI / 2; clockBody.castShadow = true; clockGroup.add(clockBody);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 40),
    new THREE.MeshStandardMaterial({ map: clockFaceTexture(), roughness: 0.6 }));
  face.position.z = 0.045; clockGroup.add(face);
  const pendulum = box(0.03, 0.3, 0.02, mat.brass, 0, 1.85, -2.44);
  pendulum.name = 'pendulum';

  // ---- painting (hinged, hides the safe) ----
  const paintGroup = new THREE.Group();
  paintGroup.position.set(-2.25, 1.8, -2.46);
  room.add(paintGroup);
  const frame = box(1.14, 0.84, 0.05, new THREE.MeshStandardMaterial({ color: 0x8a6d1f, metalness: 0.6, roughness: 0.4 }), 0.55, 0, 0, paintGroup);
  const paintCanvas = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.72),
    new THREE.MeshStandardMaterial({ map: paintingTexture(), roughness: 0.85 }));
  paintCanvas.position.set(0.55, 0, 0.035); paintGroup.add(paintCanvas);
  // safe behind the painting
  const safeGroup = new THREE.Group();
  safeGroup.position.set(-1.7, 1.35, -2.47);
  room.add(safeGroup);
  box(0.62, 0.62, 0.1, mat.iron, 0, 0, 0, safeGroup);
  const safeDoor = new THREE.Group();
  safeDoor.position.set(-0.28, 0, 0.06);
  safeGroup.add(safeDoor);
  box(0.56, 0.56, 0.04, new THREE.MeshStandardMaterial({ color: 0x3a3f45, metalness: 0.6, roughness: 0.4 }), 0.28, 0, 0, safeDoor);
  const dialMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 24), mat.brass);
  dialMesh.rotation.x = Math.PI / 2; dialMesh.position.set(0.28, 0, 0.03); safeDoor.add(dialMesh);
  const safeKey = new THREE.Group();
  const keyBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), mat.brass);
  keyBar.rotation.z = Math.PI / 2; safeKey.add(keyBar);
  const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 16), mat.brass);
  keyBow.position.x = -0.14; safeKey.add(keyBow);
  safeKey.position.set(0, -0.1, 0.09);
  safeGroup.add(safeKey);
  safeGroup.visible = false; // revealed when the painting swings aside

  // ---- bookshelf (left wall) with one pulled-out book ----
  const shelf = new THREE.Group();
  shelf.position.set(-2.92, 0, -0.8);
  shelf.rotation.y = Math.PI / 2;
  room.add(shelf);
  // Carcass: thin backing at the rear, sides/top/bottom; books sit on the
  // shelves IN FRONT of the backing so their spines stay visible.
  box(1.9, 2.4, 0.06, mat.darkWood, 0, 1.2, -0.13, shelf);
  box(0.06, 2.4, 0.3, mat.darkWood, -0.92, 1.2, 0, shelf);
  box(0.06, 2.4, 0.3, mat.darkWood, 0.92, 1.2, 0, shelf);
  box(1.9, 0.06, 0.3, mat.darkWood, 0, 2.37, 0, shelf);
  box(1.9, 0.06, 0.3, mat.darkWood, 0, 0.03, 0, shelf);
  const bookColors = [0x7a2d1d, 0x2d4a22, 0x274060, 0x6b4a26, 0x8a6d1f, 0x4a2d5e, 0x1d4a44];
  for (let s = 0; s < 4; s++) {
    const y = 0.35 + s * 0.55;
    box(1.8, 0.04, 0.28, mat.wood, 0, y, 0.02, shelf);
    let x = -0.85;
    while (x < 0.8) {
      const bw = 0.06 + Math.random() * 0.05;
      const bh = 0.34 + Math.random() * 0.1;
      const book = box(bw, bh, 0.2, new THREE.MeshStandardMaterial({ color: bookColors[(Math.random() * 7) | 0], roughness: 0.85 }), x + bw / 2, y + 0.04 + bh / 2, 0.04, shelf);
      x += bw + 0.008;
    }
  }
  // the pulled-out book that hides the torn note
  const looseBook = box(0.09, 0.4, 0.22, new THREE.MeshStandardMaterial({ color: 0x7a2d1d, roughness: 0.85 }), 0.35, 1.62, 0.16, shelf);
  looseBook.rotation.z = -0.22; looseBook.rotation.x = 0.1;
  const noteMesh = box(0.14, 0.18, 0.005, mat.paper, 0.35, 1.35, 0.1, shelf);
  noteMesh.name = 'noteMesh';

  // ---- desk with three pocket watches + lamp ----
  const desk = new THREE.Group();
  desk.position.set(-1.9, 0, -1.6);
  room.add(desk);
  box(1.5, 0.07, 0.8, mat.wood, 0, 0.76, 0, desk);
  box(0.07, 0.76, 0.7, mat.darkWood, -0.68, 0.38, 0, desk);
  box(0.07, 0.76, 0.7, mat.darkWood, 0.68, 0.38, 0, desk);
  box(1.3, 0.3, 0.06, mat.darkWood, 0, 0.55, 0.36, desk); // drawer front
  const drawerKnob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), mat.brass);
  drawerKnob.position.set(0, 0.55, 0.4); desk.add(drawerKnob);
  // three pocket watches, stopped on 7, 2, 9
  const watchNums = [7, 2, 9];
  const watchMeshes = [];
  watchNums.forEach((n, i) => {
    const wg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 24), mat.brass);
    body.rotation.x = Math.PI / 2; wg.add(body);
    const wface = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24),
      new THREE.MeshStandardMaterial({ map: watchFaceTexture(n), roughness: 0.5 }));
    wface.position.z = 0.015; wg.add(wface);
    wg.position.set(-0.45 + i * 0.45, 0.815, -0.1 + (i % 2) * 0.18);
    wg.rotation.x = -Math.PI / 2 + 0.5;
    wg.rotation.z = (i - 1) * 0.4;
    desk.add(wg);
    watchMeshes.push(wg);
  });
  // desk lamp
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.03, 16), mat.brass);
  lampBase.position.set(0.55, 0.81, -0.22); desk.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), mat.brass);
  lampStem.position.set(0.55, 0.96, -0.22); desk.add(lampStem);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2d6a4a, emissive: 0xffb45e, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  shade.position.set(0.55, 1.12, -0.22); desk.add(shade);
  // scattered papers + gears on the desk
  const paper1 = box(0.22, 0.005, 0.3, mat.paper, -0.1, 0.8, 0.15, desk);
  paper1.rotation.y = 0.4;
  const paper2 = box(0.2, 0.005, 0.28, mat.paper, 0.25, 0.8, 0.2, desk);
  paper2.rotation.y = -0.3;

  // ---- window (right wall) with moon ----
  const winGroup = new THREE.Group();
  winGroup.position.set(2.97, 1.7, -0.5);
  winGroup.rotation.y = -Math.PI / 2;
  room.add(winGroup);
  box(1.3, 1.5, 0.06, mat.darkWood, 0, 0, 0, winGroup);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), mat.glass);
  glass.position.z = 0.04; winGroup.add(glass);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24),
    new THREE.MeshBasicMaterial({ color: 0xf2e6c9 }));
  moonDisc.position.set(0.28, 0.35, 0.05); winGroup.add(moonDisc);
  box(0.05, 1.3, 0.02, mat.darkWood, 0, 0, 0.06, winGroup);
  box(1.1, 0.05, 0.02, mat.darkWood, 0, 0, 0.06, winGroup);
  const sill = box(1.4, 0.06, 0.16, mat.darkWood, 0, -0.78, 0.05, winGroup);

  // ---- chair ----
  const chair = new THREE.Group();
  chair.position.set(-1.9, 0, -0.75);
  chair.rotation.y = Math.PI;
  room.add(chair);
  box(0.45, 0.05, 0.45, mat.darkWood, 0, 0.46, 0, chair);
  box(0.45, 0.6, 0.05, mat.darkWood, 0, 0.78, -0.21, chair);
  [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([x, z]) => box(0.05, 0.46, 0.05, mat.darkWood, x, 0.23, z, chair));

  // ---- clockmaker's blueprint poster + wall sconce (left wall) ----
  const poster = new THREE.Group();
  poster.position.set(-2.96, 1.7, 0.6);
  poster.rotation.y = Math.PI / 2;
  room.add(poster);
  box(0.72, 0.96, 0.04, new THREE.MeshStandardMaterial({ color: 0x8a6d1f, metalness: 0.6, roughness: 0.4 }), 0, 0, 0, poster);
  const posterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.86),
    new THREE.MeshStandardMaterial({ map: blueprintTexture(), roughness: 0.85 }));
  posterFace.position.z = 0.025; poster.add(posterFace);
  const sconce = new THREE.Group();
  sconce.position.set(-2.95, 2.1, -1.9);
  sconce.rotation.y = Math.PI / 2;
  room.add(sconce);
  const sconceArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), mat.brass);
  sconceArm.rotation.x = Math.PI / 2; sconceArm.position.z = 0.1; sconce.add(sconceArm);
  const sconceCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0xf2e6c9, emissive: 0xffc873, emissiveIntensity: 1.6 }));
  sconceCandle.position.set(0, 0.08, 0.2); sconce.add(sconceCandle);

  // ---- hotspot registration ----
  // Each hotspot gets a generous invisible hit-box as well as its visible
  // meshes: a click on a hotspot's label must land on the prop even when the
  // label anchor floats a little above the prop's surface (e.g. the desk).
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  function hitBox(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
    m.position.set(x, y, z);
    room.add(m);
    return m;
  }
  const hotspots = [];
  function hotspot(id, label, meshes, anchor, action) {
    const list = Array.isArray(meshes) ? meshes : [meshes];
    for (const m of list) { m.userData.hotspot = id; }
    hotspots.push({ id, label, meshes: list, anchor, action });
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  hotspot('clock', 'Wall Clock', [clockBody, face, hitBox(1.0, 1.0, 0.2, 0, 2.3, -2.45)], V3(0, 2.3, -2.4), 'clock');
  hotspot('painting', 'Painting', [frame, paintCanvas, hitBox(1.2, 0.9, 0.15, -1.7, 1.8, -2.45)], V3(-1.7, 1.8, -2.4), 'painting');
  hotspot('safe', 'Wall Safe', [safeDoor, hitBox(0.7, 0.7, 0.2, -1.7, 1.35, -2.45)], V3(-1.7, 1.35, -2.4), 'safe');
  hotspot('keypad', 'Door Keypad', [keypadMesh, keypadScreen, hitBox(0.4, 0.5, 0.15, 0.85, 1.5, -2.44)], V3(0.85, 1.5, -2.4), 'keypad');
  hotspot('door', 'Oak Door', [doorMesh, knob, keyhole, hitBox(1.1, 2.2, 0.15, 1.55, 1.05, -2.45)], V3(1.55, 1.1, -2.4), 'door');
  hotspot('bookshelf', 'Bookshelf', [shelf, hitBox(0.5, 2.5, 2.0, -2.9, 1.25, -0.8)], V3(-2.9, 1.4, -0.8), 'bookshelf');
  hotspot('desk', 'Desk & Watches', [desk, hitBox(1.7, 1.3, 1.1, -1.9, 0.7, -1.6)], V3(-1.9, 0.95, -1.6), 'desk');
  hotspot('blueprint', 'Clock Blueprint', [poster, sconce], V3(-2.95, 1.7, 0.6), 'blueprint');
  hotspot('window', 'Moonlit Window', [winGroup, hitBox(0.3, 1.6, 1.5, 2.95, 1.7, -0.5)], V3(2.95, 1.7, -0.5), 'window');
  hotspot('rug', 'Worn Rug', [rug, hitBox(2.6, 0.2, 1.7, 0, 0.1, -0.3)], V3(0, 0.1, -0.3), 'rug');

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const look = { yaw: 0, pitch: 0 };
  function applyLook() {
    camera.position.copy(camBase);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = look.yaw;
    camera.rotation.x = look.pitch;
    camera.lookAt(new THREE.Vector3(
      camBase.x - Math.sin(look.yaw) * 3,
      camBase.y + Math.tan(look.pitch) * 3,
      camBase.z - Math.cos(look.yaw) * 3,
    ));
    camera.rotation.order = 'YXZ';
  }

  let paintT = 0, doorT = 0, safeT = 0;
  let paintTarget = 0, doorTarget = 0, safeTarget = 0;
  const clock = { now: 0 };

  return {
    renderer, scene, camera, hotspots, look, clock,
    resize,
    applyLook,
    setPaintingOpen(open) { paintTarget = open ? 1 : 0; safeGroup.visible = true; },
    setDoorOpen(open) { doorTarget = open ? 1 : 0; doorGlow.visible = open; },
    setSafeOpen(open) { safeTarget = open ? 1 : 0; },
    takeSafeKey() { safeKey.visible = false; },
    setKeypadSolved() {
      keypadScreen.material = new THREE.MeshStandardMaterial({ color: 0x0a2a1a, emissive: 0x2aff8a, emissiveIntensity: 1.6 });
    },
    setBoltReleased() { bolt.visible = false; },
    project(v3) {
      const v = v3.clone().project(camera);
      return { x: (v.x * 0.5 + 0.5) * renderer.domElement.clientWidth, y: (-v.y * 0.5 + 0.5) * renderer.domElement.clientHeight, behind: v.z > 1 };
    },
    tick(dt) {
      clock.now += dt;
      // gentle chandelier sway + pendulum swing + candle flicker
      chandGroup.rotation.z = Math.sin(clock.now * 0.5) * 0.02;
      pendulum.rotation.z = Math.sin(clock.now * 1.1) * 0.12;
      chand.intensity = 22 + Math.sin(clock.now * 7.3) * 0.7 + Math.sin(clock.now * 13.1) * 0.4;
      // ease hinged props toward their targets
      paintT += (paintTarget - paintT) * Math.min(1, dt * 3);
      paintGroup.rotation.y = -paintT * 1.9;
      doorT += (doorTarget - doorT) * Math.min(1, dt * 2.2);
      doorGroup.rotation.y = -doorT * 1.85;
      safeT += (safeTarget - safeT) * Math.min(1, dt * 3);
      safeDoor.rotation.y = -safeT * 1.7;
      renderer.render(scene, camera);
    },
  };
}
