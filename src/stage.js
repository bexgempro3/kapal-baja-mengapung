// Pop-up monograph book, drafting desk, cutaway acrylic physics tank with dynamic 2.5D water,
// instanced bubbles & splash droplets, overflow spout, S1 sample bolt tube, S3 pressure field,
// and layered risograph ocean waves + origami seabirds.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LAYOUT, PALETTE, clamp, lerp, mulberry32, smoothstep } from "./palette.js";

function addInkEdges(mesh, opacity = 0.32, threshold = 24) {
  const geo = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const mat = new THREE.LineBasicMaterial({
    color: PALETTE.ink,
    transparent: true,
    opacity,
  });
  const lines = new THREE.LineSegments(geo, mat);
  mesh.add(lines);
  return lines;
}

export function createStage(tex) {
  const root = new THREE.Group();
  const rng = mulberry32(8831);

  // =========================================================================
  // 1. ARCHITECTURAL DRAFTING DESK
  // =========================================================================
  const deskGeo = new THREE.PlaneGeometry(66, 46);
  const deskMat = new THREE.MeshStandardMaterial({
    map: tex.deskMap,
    roughness: 0.90,
    metalness: 0.0,
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = LAYOUT.DESK_Y;
  desk.receiveShadow = true;
  root.add(desk);

  // Subtle brass drafting ruler resting on outer desk edge for tactile framing
  const rulerMat = new THREE.MeshStandardMaterial({
    map: tex.brassMap,
    roughness: 0.36,
    metalness: 0.65,
  });
  const deskRuler = new THREE.Mesh(new RoundedBoxGeometry(10.5, 0.06, 0.55, 2, 0.015), rulerMat);
  deskRuler.position.set(-4.5, LAYOUT.DESK_Y + 0.035, 6.85);
  deskRuler.rotation.y = 0.035;
  deskRuler.castShadow = true;
  deskRuler.receiveShadow = true;
  addInkEdges(deskRuler, 0.25);
  root.add(deskRuler);

  // =========================================================================
  // 2. POP-UP MONOGRAPH BOOK (Hinged Left Cover + Right Base + Layered Pages)
  // =========================================================================
  const bookGroup = new THREE.Group();
  root.add(bookGroup);

  const coverMat = new THREE.MeshStandardMaterial({
    map: tex.coverMap,
    roughness: 0.82,
    metalness: 0.06,
  });
  const pageTopMat = new THREE.MeshStandardMaterial({
    map: tex.paperMap,
    bumpMap: tex.paperBump,
    bumpScale: 0.018,
    roughness: 0.88,
    metalness: 0.0,
  });
  const pageSideMat = new THREE.MeshStandardMaterial({
    color: PALETTE.paperEdge,
    roughness: 0.90,
    metalness: 0.0,
  });

  const halfW = LAYOUT.BOOK_HALF_W;
  const bookD = LAYOUT.BOOK_D;
  const boardH = LAYOUT.BOOK_BOARD_H;
  const pageH = LAYOUT.BOOK_PAGE_H;

  // Spine cylinder at x = 0, sitting flush on desk
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, bookD + 0.2, 20),
    coverMat
  );
  spine.rotation.x = Math.PI / 2;
  spine.position.set(0, LAYOUT.DESK_Y + 0.20, 0);
  spine.castShadow = true;
  spine.receiveShadow = true;
  bookGroup.add(spine);

  // Right hardcover board & page block (stationary base)
  const rightBoard = new THREE.Mesh(
    new RoundedBoxGeometry(halfW + 0.35, boardH, bookD + 0.4, 3, 0.03),
    coverMat
  );
  rightBoard.position.set(halfW * 0.5 + 0.14, LAYOUT.DESK_Y + boardH * 0.5 + 0.01, 0);
  rightBoard.castShadow = true;
  rightBoard.receiveShadow = true;
  bookGroup.add(rightBoard);

  const rightPages = new THREE.Mesh(
    new RoundedBoxGeometry(halfW - 0.06, pageH, bookD - 0.16, 2, 0.015),
    [pageSideMat, pageSideMat, pageTopMat, pageSideMat, pageSideMat, pageSideMat]
  );
  rightPages.position.set(halfW * 0.5, LAYOUT.BOOK_TOP_Y - pageH * 0.5, 0);
  rightPages.castShadow = true;
  rightPages.receiveShadow = true;
  addInkEdges(rightPages, 0.18, 40);
  bookGroup.add(rightPages);

  // Left hardcover board & page block (hinged around spine x = 0!)
  const leftCoverPivot = new THREE.Group();
  leftCoverPivot.position.set(0, LAYOUT.DESK_Y + boardH + 0.02, 0);
  bookGroup.add(leftCoverPivot);

  const leftBoard = new THREE.Mesh(
    new RoundedBoxGeometry(halfW + 0.35, boardH, bookD + 0.4, 3, 0.03),
    coverMat
  );
  leftBoard.position.set(-(halfW * 0.5 + 0.14), -boardH * 0.5 - 0.01, 0);
  leftBoard.castShadow = true;
  leftBoard.receiveShadow = true;
  leftCoverPivot.add(leftBoard);

  const leftPages = new THREE.Mesh(
    new RoundedBoxGeometry(halfW - 0.06, pageH, bookD - 0.16, 2, 0.015),
    [pageSideMat, pageSideMat, pageTopMat, pageSideMat, pageSideMat, pageSideMat]
  );
  leftPages.position.set(-halfW * 0.5, pageH * 0.5, 0);
  leftPages.castShadow = true;
  leftPages.receiveShadow = true;
  addInkEdges(leftPages, 0.18, 40);
  leftCoverPivot.add(leftPages);

  // Decorative V-fold cardstock tabs along center gutter & book rear (pop-up craft authenticity!)
  const cardCreamMat = new THREE.MeshStandardMaterial({
    map: tex.paperMap,
    bumpMap: tex.paperBump,
    bumpScale: 0.012,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const cardTealMat = new THREE.MeshStandardMaterial({
    color: "#226F84",
    bumpMap: tex.paperBump,
    bumpScale: 0.015,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const cardLightTealMat = new THREE.MeshStandardMaterial({
    color: "#43A8BC",
    bumpMap: tex.paperBump,
    bumpScale: 0.015,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const cardSeafoamMat = new THREE.MeshStandardMaterial({
    color: "#8BD6E2",
    bumpMap: tex.paperBump,
    bumpScale: 0.014,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  // Pop-up assembly group that unfolds cleanly from book top (y = 0)
  const popupGroup = new THREE.Group();
  popupGroup.position.y = LAYOUT.BOOK_TOP_Y;
  root.add(popupGroup);

  // Cardstock triangular V-fold tabs bracing tank & crane
  const tabGeo = new THREE.BoxGeometry(0.9, 0.52, 0.06);
  const tabPositions = [
    [-4.35, 0.26, 0.9, 0.35],
    [-4.35, 0.26, -1.1, -0.35],
    [3.85, 0.26, 1.0, -0.35],
    [3.85, 0.26, -1.0, 0.35],
  ];
  for (const [tx, ty, tz, ry] of tabPositions) {
    const tab = new THREE.Mesh(tabGeo, cardCreamMat);
    tab.position.set(tx, ty, tz);
    tab.rotation.y = ry;
    tab.castShadow = true;
    tab.receiveShadow = true;
    addInkEdges(tab, 0.26);
    popupGroup.add(tab);
  }

  // Rear architectural pop-up coastal backdrop (layered cardstock silhouette at z = -4.85)
  const backdropGroup = new THREE.Group();
  backdropGroup.position.set(0, 0, -4.85);
  popupGroup.add(backdropGroup);

  function createSilhouetteCard(points2d, mat, zOff, depth = 0.05) {
    const shape = new THREE.Shape();
    points2d.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = zOff;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addInkEdges(mesh, 0.24, 30);
    return mesh;
  }

  const hillMat = new THREE.MeshStandardMaterial({
    color: "#E4D7BE",
    bumpMap: tex.paperBump,
    bumpScale: 0.015,
    roughness: 0.88,
  });
  const hillBack = createSilhouetteCard(
    [[-8.4, 0], [-8.4, 1.4], [-6.0, 2.7], [-3.0, 1.8], [0.5, 2.5], [3.6, 1.9], [6.4, 2.9], [8.4, 1.6], [8.4, 0]],
    hillMat,
    -0.35
  );
  backdropGroup.add(hillBack);

  // Midground risograph sea-horizon cardstock strip + stylized paper clouds for richer 2.5D layering
  const horizonBand = createSilhouetteCard(
    [[-8.4, 0], [-8.4, 0.95], [8.4, 0.95], [8.4, 0]],
    new THREE.MeshStandardMaterial({ color: "#D6CBB3", bumpMap: tex.paperBump, bumpScale: 0.012, roughness: 0.88 }),
    -0.18
  );
  backdropGroup.add(horizonBand);

  const cloudCardMat = new THREE.MeshStandardMaterial({
    color: "#FAF6EE",
    bumpMap: tex.paperBump,
    bumpScale: 0.01,
    roughness: 0.88,
  });
  for (const [cx, cy, cz, sc] of [[-4.8, 4.4, -0.30, 0.85], [3.8, 4.8, -0.25, 0.95], [6.8, 4.1, -0.20, 0.65]]) {
    const cloud = createSilhouetteCard(
      [[-1.1, 0], [1.1, 0], [1.1, 0.28], [0.75, 0.45], [0.35, 0.65], [-0.25, 0.58], [-0.65, 0.42], [-1.1, 0.25]],
      cloudCardMat,
      cz,
      0.04
    );
    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(sc);
    backdropGroup.add(cloud);
  }

  // Miniature cardstock lighthouse on far right cliff (coastal maritime touch!)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(6.55, 2.52, -0.10);
  const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.15, 12), cardCreamMat);
  lhTower.position.y = 0.57;
  lhTower.castShadow = true;
  addInkEdges(lhTower, 0.30);
  lhGroup.add(lhTower);
  const lhBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.20, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: PALETTE.coral, roughness: 0.8 })
  );
  lhBand.position.y = 0.62;
  lhGroup.add(lhBand);
  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.75 })
  );
  lhCap.position.y = 1.28;
  lhGroup.add(lhCap);
  backdropGroup.add(lhGroup);

  // =========================================================================
  // 3. S1 MINI SAMPLE GLASS TUBE + SINKING STEEL BOLT (front-left margin)
  // =========================================================================
  const boltTubeGroup = new THREE.Group();
  boltTubeGroup.position.set(-6.9, 0.0, 2.95);
  popupGroup.add(boltTubeGroup);

  const tubeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.70, 0.16, 24),
    new THREE.MeshStandardMaterial({ map: tex.brassMap, roughness: 0.38, metalness: 0.65 })
  );
  tubeBase.position.y = 0.08;
  tubeBase.castShadow = true;
  tubeBase.receiveShadow = true;
  boltTubeGroup.add(tubeBase);

  const tubeWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.47, 0.47, 1.45, 24),
    new THREE.MeshStandardMaterial({
      color: PALETTE.waterBody,
      transparent: true,
      opacity: 0.58,
      roughness: 0.22,
    })
  );
  tubeWater.position.y = 0.89;
  boltTubeGroup.add(tubeWater);

  const tubeGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 1.88, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: PALETTE.acrylic,
      transparent: true,
      opacity: 0.26,
      roughness: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  tubeGlass.position.y = 1.10;
  boltTubeGroup.add(tubeGlass);

  const tubeRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.035, 10, 24),
    rulerMat
  );
  tubeRim.rotation.x = Math.PI / 2;
  tubeRim.position.y = 2.04;
  boltTubeGroup.add(tubeRim);

  // Hex steel bolt mesh that drops cleanly inside the glass tube at t = 5.3s!
  const boltMesh = new THREE.Group();
  const boltMat = new THREE.MeshStandardMaterial({
    map: tex.steelMap,
    roughness: 0.40,
    metalness: 0.68,
  });
  const boltHead = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.10, 6), boltMat);
  boltHead.position.y = 0.14;
  const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 12), boltMat);
  boltShaft.position.y = -0.02;
  boltMesh.add(boltHead, boltShaft);
  boltMesh.rotation.z = 0.24;
  boltMesh.position.y = 2.45;
  boltTubeGroup.add(boltMesh);

  // =========================================================================
  // 4. S1 PAPER CARGO SHIP SILHOUETTE + S9 LAYERED RISOGRAPH WAVES & BIRDS
  // =========================================================================
  const s1ShipGroup = new THREE.Group();
  s1ShipGroup.position.set(-7.5, 0.05, -3.55);
  popupGroup.add(s1ShipGroup);

  const paperShipHull = createSilhouetteCard(
    [[-1.8, 0.55], [-1.45, 0.0], [1.45, 0.0], [1.95, 0.65], [1.05, 0.65], [0.95, 1.15], [-1.25, 1.15], [-1.4, 0.55]],
    new THREE.MeshStandardMaterial({ color: PALETTE.steelDark, roughness: 0.82 }),
    0,
    0.09
  );
  s1ShipGroup.add(paperShipHull);
  const paperShipBridge = createSilhouetteCard(
    [[-1.15, 1.15], [-0.45, 1.15], [-0.45, 1.85], [-1.05, 1.85]],
    cardCreamMat,
    0.02,
    0.08
  );
  s1ShipGroup.add(paperShipBridge);
  const paperShipCargo = createSilhouetteCard(
    [[-0.3, 0.72], [1.15, 0.72], [1.15, 1.38], [-0.3, 1.38]],
    new THREE.MeshStandardMaterial({ color: PALETTE.coral, roughness: 0.82 }),
    0.03,
    0.09
  );
  s1ShipGroup.add(paperShipCargo);

  // Layered accordion paper ocean waves (unfold for S1 & grand finale S9)
  const waveRibbonsGroup = new THREE.Group();
  popupGroup.add(waveRibbonsGroup);

  const waveRibbons = [];
  const waveSpecs = [
    { z: -4.15, amp: 0.28, baseH: 0.95, freq: 1.05, mat: cardTealMat },
    { z: -3.20, amp: 0.24, baseH: 0.72, freq: 1.25, mat: cardLightTealMat },
    { z: 3.10, amp: 0.20, baseH: 0.58, freq: 1.40, mat: cardLightTealMat },
    { z: 4.15, amp: 0.18, baseH: 0.44, freq: 1.55, mat: cardSeafoamMat },
  ];
  for (let wi = 0; wi < waveSpecs.length; wi++) {
    const sp = waveSpecs[wi];
    const pts = [];
    const segs = 36;
    const span = 16.4;
    pts.push([-span * 0.5, 0]);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = -span * 0.5 + u * span;
      const y = sp.baseH + Math.sin(u * Math.PI * 5 * sp.freq + wi * 1.4) * sp.amp;
      pts.push([x, y]);
    }
    pts.push([span * 0.5, 0]);
    const mesh = createSilhouetteCard(pts, sp.mat, 0, 0.05);
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.02, sp.z);
    pivot.add(mesh);
    waveRibbonsGroup.add(pivot);
    waveRibbons.push({ pivot, baseZ: sp.z, idx: wi });
  }

  // 3 Origami Paper Seabirds (glide calmly in S9)
  const birds = [];
  for (let b = 0; b < 3; b++) {
    const bird = new THREE.Group();
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.42, 0.16, 0.08, 0.14, 0, -0.18]), 3)
    );
    wingGeo.computeVertexNormals();
    const wL = new THREE.Mesh(wingGeo, cardCreamMat);
    const wR = new THREE.Mesh(wingGeo, cardCreamMat);
    wR.scale.x = -1;
    bird.add(wL, wR);
    bird.visible = false;
    popupGroup.add(bird);
    birds.push({ group: bird, wL, wR, phase: b * 2.1, offset: [b * 1.6 - 1.4, 5.1 + b * 0.45, -2.5 - b * 0.8] });
  }

  // =========================================================================
  // 5. CUTAWAY ACRYLIC PHYSICS TANK (Parametric Dynamic 2.5D Water)
  // =========================================================================
  const tankGroup = new THREE.Group();
  tankGroup.position.set(LAYOUT.TANK_X, 0, LAYOUT.TANK_Z);
  popupGroup.add(tankGroup);

  const TW = LAYOUT.TANK_W;
  const TH = LAYOUT.TANK_H;
  const TD = LAYOUT.TANK_D;
  const PH = LAYOUT.TANK_PLINTH_H;

  const steelPlinthMat = new THREE.MeshStandardMaterial({
    map: tex.steelMap,
    roughnessMap: tex.steelRough,
    roughness: 0.56,
    metalness: 0.45,
  });
  const brassFrameMat = new THREE.MeshStandardMaterial({
    map: tex.brassMap,
    roughness: 0.34,
    metalness: 0.68,
  });

  // Grounded plinth base (y = 0.004 .. 0.344 -> no Z-fight with book page y = 0!)
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(TW + 0.44, PH, TD + 0.44, 3, 0.03),
    steelPlinthMat
  );
  plinth.position.y = PH * 0.5 + 0.004;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addInkEdges(plinth, 0.36);
  tankGroup.add(plinth);

  // Inner pale waterproof floor pad (top exactly at TANK_FLOOR_Y = 0.38!)
  const innerFloor = new THREE.Mesh(
    new THREE.BoxGeometry(TW - 0.06, 0.04, TD - 0.06),
    new THREE.MeshStandardMaterial({ color: "#CFDCE2", roughness: 0.72 })
  );
  innerFloor.position.y = LAYOUT.TANK_FLOOR_Y - 0.02;
  innerFloor.receiveShadow = true;
  tankGroup.add(innerFloor);

  // Four vertical brass corner stanchions & upper/lower frame rails
  const postGeo = new THREE.BoxGeometry(0.11, TH + 0.08, 0.11);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, brassFrameMat);
      post.position.set(sx * (TW * 0.5), PH + TH * 0.5, sz * (TD * 0.5));
      post.castShadow = true;
      addInkEdges(post, 0.28);
      tankGroup.add(post);
    }
  }
  const railXGeo = new THREE.BoxGeometry(TW + 0.12, 0.09, 0.11);
  const railZGeo = new THREE.BoxGeometry(0.11, 0.09, TD + 0.12);
  for (const ry of [PH + 0.04, PH + TH + 0.03]) {
    for (const sz of [-1, 1]) {
      const rx = new THREE.Mesh(railXGeo, brassFrameMat);
      rx.position.set(0, ry, sz * (TD * 0.5));
      rx.castShadow = true;
      tankGroup.add(rx);
    }
    for (const sx of [-1, 1]) {
      const rz = new THREE.Mesh(railZGeo, brassFrameMat);
      rz.position.set(sx * (TW * 0.5), ry, 0);
      rz.castShadow = true;
      tankGroup.add(rz);
    }
  }

  // Translucent acrylic walls (back, left, right, and controllable front cutaway pane)
  const glassBackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.acrylic,
    transparent: true,
    opacity: 0.20,
    roughness: 0.14,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassFrontMat = new THREE.MeshStandardMaterial({
    color: "#E8F9FC",
    transparent: true,
    opacity: 0.10,
    roughness: 0.10,
    metalness: 0.05,
    depthWrite: false,
  });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.06, TH - 0.04), glassBackMat);
  backWall.position.set(0, PH + TH * 0.5, -TD * 0.5 + 0.02);
  tankGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(TD - 0.06, TH - 0.04), glassBackMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-TW * 0.5 + 0.02, PH + TH * 0.5, 0);
  tankGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(TD - 0.06, TH - 0.04), glassBackMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(TW * 0.5 - 0.02, PH + TH * 0.5, 0);
  tankGroup.add(rightWall);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.06, TH - 0.04), glassFrontMat);
  frontWall.position.set(0, PH + TH * 0.5, TD * 0.5 - 0.01);
  tankGroup.add(frontWall);

  // Graduated measurement scale plaque mounted crisp on front-right acrylic face (zero Z-fighting)
  const scalePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, TH - 0.10),
    new THREE.MeshBasicMaterial({
      map: tex.tankScaleMap,
      transparent: true,
      depthWrite: false,
    })
  );
  scalePlaque.position.set(TW * 0.5 - 0.65, PH + TH * 0.5, TD * 0.5 + 0.025);
  scalePlaque.renderOrder = 6;
  tankGroup.add(scalePlaque);

  // --- DYNAMIC 2.5D WATER VOLUME ---
  const waterW = TW - 0.14;
  const waterD = TD - 0.14;
  const waterBodyMat = new THREE.MeshStandardMaterial({
    color: PALETTE.waterBody,
    transparent: true,
    opacity: 0.54,
    roughness: 0.18,
    metalness: 0.05,
    depthWrite: false,
  });
  const waterBody = new THREE.Mesh(new THREE.BoxGeometry(waterW, 1.0, waterD), waterBodyMat);
  waterBody.renderOrder = 2;
  tankGroup.add(waterBody);

  // Dynamic subdivided wave surface mesh (top of water volume, mutated in-place!)
  const waveSegX = 44;
  const waveSegZ = 10;
  const waterTopGeo = new THREE.PlaneGeometry(waterW, waterD, waveSegX, waveSegZ);
  waterTopGeo.rotateX(-Math.PI / 2);
  const waterTopBasePos = new Float32Array(waterTopGeo.attributes.position.array);
  const waterTopMat = new THREE.MeshStandardMaterial({
    color: PALETTE.waterBright,
    emissive: "#0D556A",
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.78,
    roughness: 0.14,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const waterTop = new THREE.Mesh(waterTopGeo, waterTopMat);
  waterTop.renderOrder = 3;
  tankGroup.add(waterTop);

  // Bright front meniscus line tracing the exact front water edge!
  const meniscusPts = new Float32Array((waveSegX + 1) * 3);
  const meniscusGeo = new THREE.BufferGeometry();
  meniscusGeo.setAttribute("position", new THREE.BufferAttribute(meniscusPts, 3));
  const meniscusLine = new THREE.Line(
    meniscusGeo,
    new THREE.LineBasicMaterial({ color: PALETTE.waterFoam, transparent: true, opacity: 0.92 })
  );
  meniscusLine.renderOrder = 5;
  tankGroup.add(meniscusLine);

  // Baseline reference line (dashed coral marker at WATER_BASE_Y = 0 m³ displaced)
  const baseLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-waterW * 0.5, LAYOUT.WATER_BASE_Y, TD * 0.5 + 0.02),
    new THREE.Vector3(waterW * 0.5, LAYOUT.WATER_BASE_Y, TD * 0.5 + 0.02),
  ]);
  const baseLine = new THREE.Line(
    baseLineGeo,
    new THREE.LineDashedMaterial({ color: PALETTE.coral, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.75 })
  );
  baseLine.computeLineDistances();
  baseLine.renderOrder = 5;
  tankGroup.add(baseLine);

  // Displaced Water Slice Highlight Band ([WATER_BASE_Y .. currentWaterY])
  const displacedBandMat = new THREE.MeshBasicMaterial({
    color: "#7CE6F7",
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const displacedBand = new THREE.Mesh(new THREE.PlaneGeometry(waterW - 0.04, 1.0), displacedBandMat);
  displacedBand.position.z = TD * 0.5 - 0.03;
  displacedBand.renderOrder = 4;
  tankGroup.add(displacedBand);

  // --- BRASS OVERFLOW SPOUT & STREAM INTO ARCHIMEDES SCALE LEFT CATCH BEAKER ---
  // Positioned cleanly at y = 3.68 so spout stays well clear above the rising beaker rim!
  const spoutGroup = new THREE.Group();
  spoutGroup.position.set(TW * 0.5 + 0.02, 3.68, 0.15);
  tankGroup.add(spoutGroup);

  const spoutPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.115, 0.86, 14),
    brassFrameMat
  );
  spoutPipe.rotation.z = Math.PI / 2 + 0.18;
  spoutPipe.position.set(0.41, -0.07, 0);
  spoutPipe.castShadow = true;
  spoutGroup.add(spoutPipe);

  const spoutFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16),
    brassFrameMat
  );
  spoutFlange.rotation.z = Math.PI / 2;
  spoutGroup.add(spoutFlange);

  // Curved animated water pour stream dropping vertically into the center of scale left catch beaker
  const pourCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.82, -0.15, 0),
    new THREE.Vector3(1.06, -0.34, 0),
    new THREE.Vector3(1.18, -0.92, 0),
    new THREE.Vector3(1.20, -1.68, 0),
  ]);
  const pourStream = new THREE.Mesh(
    new THREE.TubeGeometry(pourCurve, 20, 0.075, 10, false),
    new THREE.MeshStandardMaterial({
      color: PALETTE.waterBright,
      emissive: PALETTE.waterBody,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
      roughness: 0.12,
    })
  );
  pourStream.visible = false;
  spoutGroup.add(pourStream);

  // =========================================================================
  // 6. INSTANCED BUBBLES, SPLASH DROPLETS, & AMBIENT STUDIO DUST MOTES
  // =========================================================================
  const BUBBLE_COUNT = 64;
  const bubbleGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: "#E8FBFF",
    emissive: "#8BE7F6",
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
  });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
  bubbles.renderOrder = 4;
  tankGroup.add(bubbles);

  const bubbleSeeds = Array.from({ length: BUBBLE_COUNT }, () => ({
    x: (rng() - 0.5) * 2.2,
    z: (rng() - 0.5) * 1.4,
    speed: 0.55 + rng() * 0.95,
    phase: rng() * 10,
    scale: 0.45 + rng() * 0.95,
    wobble: 0.08 + rng() * 0.14,
  }));

  const SPLASH_COUNT = 28;
  const splashMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 8, 6),
    new THREE.MeshStandardMaterial({
      color: PALETTE.waterFoam,
      emissive: PALETTE.waterBright,
      emissiveIntensity: 0.25,
      roughness: 0.15,
    }),
    SPLASH_COUNT
  );
  tankGroup.add(splashMesh);

  const splashSeeds = Array.from({ length: SPLASH_COUNT }, (_, i) => {
    const ang = (i / SPLASH_COUNT) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const radial = 0.7 + rng() * 1.45;
    return {
      vx: Math.cos(ang) * radial,
      vz: Math.sin(ang) * radial * 0.55,
      vy: 2.4 + rng() * 2.1,
      scale: 0.55 + rng() * 0.85,
    };
  });

  // Warm sunlit dust motes floating continuously across studio air
  const DUST_COUNT = 28;
  const dustMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.032, 6, 5),
    new THREE.MeshBasicMaterial({ color: "#FFF7E2", transparent: true, opacity: 0.55 }),
    DUST_COUNT
  );
  root.add(dustMesh);

  const dustSeeds = Array.from({ length: DUST_COUNT }, () => ({
    x: (rng() - 0.5) * 18,
    y: 0.8 + rng() * 6.8,
    z: (rng() - 0.5) * 9,
    sp: 0.22 + rng() * 0.4,
    ph: rng() * Math.PI * 2,
  }));

  // =========================================================================
  // 7. S3 HYDROSTATIC PRESSURE ARROWS (Around Submerged Block)
  // =========================================================================
  const pressureGroup = new THREE.Group();
  tankGroup.add(pressureGroup);
  const pArrowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brassLight,
    emissive: PALETTE.brass,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  function makeMiniArrow(length) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, length, 8), pArrowMat);
    shaft.position.y = length * 0.5;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 10), pArrowMat);
    head.position.y = length + 0.11;
    g.add(shaft, head);
    return g;
  }

  // Upward strong pressure arrows underneath cube + shorter lateral inward pressure arrows
  const pArrows = [];
  for (const bx of [-0.45, 0, 0.45]) {
    const a = makeMiniArrow(0.46);
    a.position.set(bx, LAYOUT.TANK_FLOOR_Y + 0.02, 0.86);
    pressureGroup.add(a);
    pArrows.push({ mesh: a, baseY: LAYOUT.TANK_FLOOR_Y + 0.02, dir: "up", phase: bx * 2 });
  }
  for (const side of [-1, 1]) {
    for (const [dy, len] of [[0.45, 0.28], [1.05, 0.18]]) {
      const a = makeMiniArrow(len);
      a.rotation.z = side * Math.PI * 0.5;
      a.position.set(side * 1.18, LAYOUT.TANK_FLOOR_Y + dy, 0.86);
      pressureGroup.add(a);
      pArrows.push({ mesh: a, baseX: side * 1.18, side, dir: "side", phase: dy * 3 });
    }
  }
  pressureGroup.visible = false;

  // Scratch matrix/vector objects (zero per-frame allocations!)
  const dummy = new THREE.Object3D();

  function update(st) {
    const { t, bookOpen, popupLift, boltY, boltVis, s1ShipVis, s1ShipX, wavesOut } = st;

    // 1. Pop-up book opening hinge (PI closed -> 0 flat open)
    leftCoverPivot.rotation.z = lerp(-Math.PI + 0.04, 0, bookOpen);
    // Scale Y of pop-up structures smoothly from flat paper (0.01) to upright (1.0)
    const liftY = clamp(popupLift, 0.008, 1.05);
    popupGroup.scale.set(1, liftY, 1);

    // 2. S1 sample bolt glass tube
    boltTubeGroup.visible = boltVis > 0.02;
    boltTubeGroup.scale.setScalar(clamp(boltVis, 0.01, 1));
    boltMesh.position.y = boltY;
    boltMesh.rotation.y = t * 0.9;

    // 3. Rear paper cargo ship silhouette cruising clearly along right sea horizon (S1)
    s1ShipGroup.visible = s1ShipVis > 0.01;
    s1ShipGroup.position.x = s1ShipX;
    s1ShipGroup.position.y = 1.48 + Math.sin(t * 2.4) * 0.06;
    s1ShipGroup.position.z = -3.75;
    s1ShipGroup.rotation.z = Math.cos(t * 2.0) * 0.035;
    s1ShipGroup.scale.setScalar(clamp(s1ShipVis * 1.18, 0.01, 1.18));

    // 4. Layered risograph paper ocean waves (S1 background & S9 grand pop-up waves)
    waveRibbonsGroup.visible = wavesOut > 0.01;
    for (const w of waveRibbons) {
      // Rear waves pop up in both S1 and S9; front waves unfold specifically for S9 grand spread!
      const isFront = w.baseZ > 0;
      const amt = isFront ? smoothstep(88.8, 91.2, t) : wavesOut;
      w.pivot.visible = amt > 0.01;
      w.pivot.rotation.x = lerp(-Math.PI * 0.48, 0, clamp(amt, 0, 1));
      w.pivot.position.x = Math.sin(t * (1.2 + w.idx * 0.25) + w.idx) * 0.26;
      w.pivot.position.y = 0.02 + Math.cos(t * 1.6 + w.idx) * 0.04 * amt;
    }

    // 5. Origami seabirds (S9)
    const birdVis = smoothstep(89.5, 91.0, t);
    for (const b of birds) {
      b.group.visible = birdVis > 0.02;
      if (b.group.visible) {
        const u = t - 89.5;
        b.group.position.set(
          b.offset[0] + u * 0.55 - 1.5,
          b.offset[1] + Math.sin(u * 1.4 + b.phase) * 0.22,
          b.offset[2] + Math.cos(u * 0.9 + b.phase) * 0.35
        );
        const flap = Math.sin(t * 5.8 + b.phase) * 0.42;
        b.wL.rotation.z = flap;
        b.wR.rotation.z = -flap;
        b.group.scale.setScalar(birdVis);
      }
    }

    // 6. Tank front glass clarity & water volume geometry
    glassFrontMat.opacity = st.frontGlassAlpha;
    const wy = st.waterSurfaceY;
    const waterH = Math.max(0.2, wy - LAYOUT.TANK_FLOOR_Y);
    waterBody.scale.set(1, waterH, 1);
    waterBody.position.y = LAYOUT.TANK_FLOOR_Y + waterH * 0.5;

    // Deform top wave surface & meniscus deterministically (zero allocations!)
    const posAttr = waterTopGeo.attributes.position;
    const arr = posAttr.array;
    const dtSplash = t - st.splashTime;
    const splashEnv = dtSplash > 0 && dtSplash < 4.5 ? Math.exp(-dtSplash * 1.35) * st.splashStrength : 0;

    let frontIdx = 0;
    for (let i = 0; i < posAttr.count; i++) {
      const ix = i * 3;
      const bx = waterTopBasePos[ix];
      const bz = waterTopBasePos[ix + 2];
      // Ambient 2.5D sinusoidal ripples + radial splash wave rings
      let dy = Math.sin(bx * 1.65 + t * 2.4) * 0.028 + Math.cos(bx * 2.9 - t * 3.1 + bz) * 0.015;
      if (splashEnv > 0.002) {
        const dist = Math.hypot(bx, bz);
        dy += Math.sin(dist * 4.8 - dtSplash * 13.0) * Math.exp(-dist * 0.35) * splashEnv * 0.16;
      }
      arr[ix + 1] = wy + dy;

      // Capture front-most row of vertices (z closest to +waterD/2) for meniscus highlight line
      if (bz > waterD * 0.5 - 0.05 && frontIdx <= waveSegX) {
        meniscusPts[frontIdx * 3] = bx;
        meniscusPts[frontIdx * 3 + 1] = wy + dy + 0.012;
        meniscusPts[frontIdx * 3 + 2] = TD * 0.5 - 0.02;
        frontIdx++;
      }
    }
    posAttr.needsUpdate = true;
    waterTopGeo.computeVertexNormals();
    meniscusGeo.attributes.position.needsUpdate = true;

    // Displaced water highlight band ([WATER_BASE_Y .. wy])
    const rise = Math.max(0, wy - LAYOUT.WATER_BASE_Y);
    const bandVis = rise > 0.03 && st.shot !== 1 && st.shot !== 9;
    displacedBand.visible = bandVis;
    if (bandVis) {
      displacedBand.scale.set(1, rise, 1);
      displacedBand.position.y = LAYOUT.WATER_BASE_Y + rise * 0.5;
      displacedBandMat.opacity = 0.24 + 0.08 * Math.sin(t * 3.2);
    }

    // Overflow water pour stream
    pourStream.visible = st.overflowStream > 0.04;
    if (pourStream.visible) {
      const pulse = 0.85 + 0.20 * Math.sin(t * 16.0);
      pourStream.scale.set(1, st.overflowStream, pulse);
    }

    // 7. Instanced bubbles inside tank
    const bBurstS2 = smoothstep(17.4, 17.8, t) * (1 - smoothstep(24.5, 27.0, t));
    const bBurstS5 = smoothstep(49.1, 49.5, t) * (1 - smoothstep(53.5, 55.5, t)) * 0.7;
    const bBurstS8 = st.breachActive;
    const bubbleEnergy = Math.max(0.16, bBurstS2, bBurstS5, bBurstS8);

    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const s = bubbleSeeds[i];
      const activeRatio = i / BUBBLE_COUNT;
      if (activeRatio > bubbleEnergy) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -10, 0);
      } else {
        const cycle = ((t * s.speed + s.phase) % 1.0);
        // In S8, cluster breach bubbles around forward bow compartment (x ~ +1.7)
        const cx = bBurstS8 > 0.3 && i % 2 === 0 ? 1.72 + s.x * 0.32 : s.x * (st.origamiMorph > 0.5 ? 1.85 : 0.72);
        const minY = bBurstS8 > 0.3 && i % 2 === 0 ? wy - 0.75 : LAYOUT.TANK_FLOOR_Y + 0.12;
        const py = lerp(minY, wy - 0.06, cycle);
        const px = cx + Math.sin(t * 4.0 + s.phase) * s.wobble;
        const sc = s.scale * Math.sin(cycle * Math.PI);
        dummy.position.set(px, py, s.z * 0.82);
        dummy.scale.setScalar(Math.max(0.001, sc));
      }
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;

    // 8. Splash droplets ballistic arcs
    const spDt = t - st.splashTime;
    const spActive = spDt >= 0 && spDt < 0.95 && st.splashStrength > 0.1;
    splashMesh.visible = spActive;
    if (spActive) {
      const grav = 9.4;
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const s = splashSeeds[i];
        const px = s.vx * spDt * (0.75 + st.origamiMorph * 0.65);
        const pz = s.vz * spDt;
        const py = wy + s.vy * spDt * st.splashStrength - 0.5 * grav * spDt * spDt;
        const fadeOut = clamp(1 - spDt / 0.92, 0, 1);
        const sc = py >= wy - 0.1 ? s.scale * fadeOut : 0.0001;
        dummy.position.set(px, Math.max(wy - 0.15, py), pz);
        dummy.scale.setScalar(Math.max(0.0001, sc));
        dummy.updateMatrix();
        splashMesh.setMatrixAt(i, dummy.matrix);
      }
      splashMesh.instanceMatrix.needsUpdate = true;
    }

    // 9. S3 Hydrostatic pressure arrows around submerged block
    pressureGroup.visible = st.pressureVis > 0.02;
    if (pressureGroup.visible) {
      for (const p of pArrows) {
        const pulse = Math.sin(t * 4.5 + p.phase) * 0.06;
        if (p.dir === "up") {
          p.mesh.position.y = p.baseY + pulse;
        } else {
          p.mesh.position.x = p.baseX - p.side * pulse;
        }
        p.mesh.scale.setScalar(st.pressureVis);
      }
    }

    // 10. Ambient sunlit tabletop dust motes
    for (let i = 0; i < DUST_COUNT; i++) {
      const d = dustSeeds[i];
      dummy.position.set(
        d.x + Math.sin(t * d.sp + d.ph) * 0.55,
        d.y + Math.cos(t * d.sp * 0.8 + d.ph) * 0.30,
        d.z + Math.sin(t * d.sp * 0.6 - d.ph) * 0.40
      );
      dummy.scale.setScalar(0.75 + 0.35 * Math.sin(t * 1.4 + d.ph));
      dummy.updateMatrix();
      dustMesh.setMatrixAt(i, dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
  }

  return {
    root,
    popupGroup,
    tankGroup,
    update,
  };
}
