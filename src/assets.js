// Production-grade hero assets with nested mechanical pivots:
// 1. steelOrigami: 10-ton solid forged steel cube -> precision origami ship hull with
//    internal ribs, 4 watertight compartments, sliding bulkhead seal door, cutaway mode & Plimsoll mark.
// 2. gantryCrane: maritime brass-and-steel shipyard crane with rolling trolley, rotating winch drum & magnet.
// 3. archimedesScale: precision equal-arm laboratory brass scale with plumb counter-rotated pans & beaker.
// 4. cargoContainers: 3 corrugated risograph intermodal containers locking cleanly into hull bays.
// 5. densityPedestal: S6 fold-up reference plinth showing solid 10-ton steel block beside hollow cutaway hull.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LAYOUT, PALETTE, clamp, easeInOutCubic, easeOutCubic, lerp, mulberry32, smoothstep } from "./palette.js";

function addInkEdges(mesh, opacity = 0.35, threshold = 24) {
  const geo = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const mat = new THREE.LineBasicMaterial({
    color: PALETTE.ink,
    transparent: true,
    opacity,
  });
  const segs = new THREE.LineSegments(geo, mat);
  mesh.add(segs);
  return segs;
}

// ===========================================================================
// 1. HERO ASSET: STEEL ORIGAMI (10-Ton Forged Cube <-> Hollow Ribbed Ship Hull)
// ===========================================================================
export function createSteelOrigami(tex) {
  const group = new THREE.Group();
  const rng = mulberry32(99104);

  const steelMat = new THREE.MeshStandardMaterial({
    map: tex.steelMap,
    roughnessMap: tex.steelRough,
    bumpMap: tex.steelBump,
    bumpScale: 0.024,
    roughness: 0.44,
    metalness: 0.40,
  });
  const innerSteelMat = new THREE.MeshStandardMaterial({
    color: "#6A8299",
    bumpMap: tex.steelBump,
    bumpScale: 0.012,
    roughness: 0.56,
    metalness: 0.32,
  });
  const frontWallMat = new THREE.MeshStandardMaterial({
    map: tex.steelMap,
    roughnessMap: tex.steelRough,
    bumpMap: tex.steelBump,
    bumpScale: 0.024,
    roughness: 0.44,
    metalness: 0.40,
    transparent: true,
    opacity: 1.0,
  });
  const brassSeamMat = new THREE.MeshStandardMaterial({
    map: tex.brassMap,
    emissive: "#F2B632",
    emissiveIntensity: 0.0,
    roughness: 0.32,
    metalness: 0.72,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: PALETTE.coral,
    roughness: 0.55,
    metalness: 0.20,
  });

  // --- PART A: SOLID FORGED 10-TON CUBE CORE (folds seamlessly away during origami morph!) ---
  const cubeGroup = new THREE.Group();
  group.add(cubeGroup);

  const CS = LAYOUT.CUBE_SIZE; // 1.50
  const cubeCore = new THREE.Mesh(new RoundedBoxGeometry(CS, CS, CS, 4, 0.06), steelMat);
  cubeCore.castShadow = true;
  cubeCore.receiveShadow = true;
  addInkEdges(cubeCore, 0.42, 32);
  cubeGroup.add(cubeCore);

  // Brass fold seam inlays crossing all 3 axes of the solid cube (glow right before origami unfold!)
  const seamStripX = new THREE.Mesh(new THREE.BoxGeometry(CS + 0.03, 0.055, CS + 0.03), brassSeamMat);
  const seamStripY = new THREE.Mesh(new THREE.BoxGeometry(0.055, CS + 0.03, CS + 0.03), brassSeamMat);
  const seamStripZ = new THREE.Mesh(new THREE.BoxGeometry(CS + 0.03, CS + 0.03, 0.055), brassSeamMat);
  cubeGroup.add(seamStripX, seamStripY, seamStripZ);

  // Top forged lifting lug (where electromagnetic crane attaches cleanly)
  const lug = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.048, 10, 20, Math.PI), brassSeamMat);
  lug.position.y = CS * 0.5 + 0.01;
  lug.castShadow = true;
  cubeGroup.add(lug);

  // Corner brass rivets on cube faces for tactile industrial detail
  const rivetGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10);
  rivetGeo.rotateX(Math.PI / 2);
  for (const rx of [-0.52, 0.52]) {
    for (const ry of [-0.52, 0.52]) {
      const rF = new THREE.Mesh(rivetGeo, brassSeamMat);
      rF.position.set(rx, ry, CS * 0.5 + 0.008);
      cubeGroup.add(rF);
    }
  }

  // --- PART B: ORIGAMI HOLLOW SHIP HULL ASSEMBLY (nested mechanical fold pivots!) ---
  const hullGroup = new THREE.Group();
  group.add(hullGroup);

  const HL = LAYOUT.HULL_LEN; // 5.10 (inner main body spans [-2.25, +1.85], pointed bow [+1.85, +2.65])
  const HW = LAYOUT.HULL_W;   // 2.26
  const HH = LAYOUT.HULL_H;   // 1.56
  const WALL_T = 0.11;
  const keelY = -HH * 0.5;    // -0.78

  // 1. Keel / Bottom Steel Plate (scales smoothly out from cube base)
  const keelPlate = new THREE.Mesh(
    new RoundedBoxGeometry(4.25, 0.14, HW - 0.16, 2, 0.025),
    innerSteelMat
  );
  keelPlate.position.set(-0.22, keelY + 0.09, 0);
  keelPlate.castShadow = true;
  keelPlate.receiveShadow = true;
  addInkEdges(keelPlate, 0.34);
  hullGroup.add(keelPlate);

  // Red anti-fouling lower hull accent stripe strictly underneath keel (zero bleed into cargo bay!)
  const keelStripe = new THREE.Mesh(
    new THREE.BoxGeometry(4.30, 0.12, HW - 0.04),
    coralMat
  );
  keelStripe.position.set(-0.22, keelY + 0.03, 0);
  hullGroup.add(keelStripe);

  // 2. Back (Port) Hull Wall — hinged along bottom rear keel edge!
  const portPivot = new THREE.Group();
  portPivot.position.set(-0.22, keelY + 0.12, -(HW * 0.5 - 0.08));
  hullGroup.add(portPivot);

  const portWall = new THREE.Mesh(
    new RoundedBoxGeometry(4.25, HH - 0.14, WALL_T, 2, 0.02),
    steelMat
  );
  portWall.position.set(0, (HH - 0.14) * 0.5, 0);
  portWall.castShadow = true;
  portWall.receiveShadow = true;
  addInkEdges(portWall, 0.36);
  portPivot.add(portWall);

  // Top brass gunwale handrail on port side
  const portRail = new THREE.Mesh(new THREE.BoxGeometry(4.30, 0.08, 0.16), brassSeamMat);
  portRail.position.set(0, HH - 0.14, 0);
  portPivot.add(portRail);

  // 3. Front (Starboard) Hull Wall — hinged along front keel edge + supports CUTAWAY opacity in S6 & S8!
  const starboardPivot = new THREE.Group();
  starboardPivot.position.set(-0.22, keelY + 0.12, HW * 0.5 - 0.08);
  hullGroup.add(starboardPivot);

  const starboardWall = new THREE.Mesh(
    new RoundedBoxGeometry(4.25, HH - 0.14, WALL_T, 2, 0.02),
    frontWallMat
  );
  starboardWall.position.set(0, (HH - 0.14) * 0.5, 0);
  starboardWall.castShadow = true;
  starboardWall.receiveShadow = true;
  const starboardEdges = addInkEdges(starboardWall, 0.36);
  starboardPivot.add(starboardWall);

  const starboardRail = new THREE.Mesh(new THREE.BoxGeometry(4.30, 0.08, 0.16), brassSeamMat);
  starboardRail.position.set(0, HH - 0.14, 0);
  starboardPivot.add(starboardRail);

  // Plimsoll Load Line Plaque mounted cleanly proud (+0.072) on outer starboard hull face!
  const plimsollMat = new THREE.MeshBasicMaterial({
    map: tex.plimsollMap,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const plimsollPlaque = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.58), plimsollMat);
  plimsollPlaque.position.set(0.65, (HH - 0.14) * 0.65, WALL_T * 0.5 + 0.015);
  plimsollPlaque.renderOrder = 6;
  starboardPivot.add(plimsollPlaque);

  // 4. Transom Stern Wall (-x) — hinged at stern keel!
  const sternPivot = new THREE.Group();
  sternPivot.position.set(-2.34, keelY + 0.12, 0);
  hullGroup.add(sternPivot);

  const sternWall = new THREE.Mesh(
    new RoundedBoxGeometry(WALL_T, HH - 0.14, HW - 0.04, 2, 0.02),
    steelMat
  );
  sternWall.position.set(0, (HH - 0.14) * 0.5, 0);
  sternWall.castShadow = true;
  sternWall.receiveShadow = true;
  addInkEdges(sternWall, 0.36);
  sternPivot.add(sternWall);

  // Compact stylized ship bridge / wheelhouse perched cleanly on aft deck!
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0.24, HH - 0.12, 0);
  const bridgeBody = new THREE.Mesh(
    new RoundedBoxGeometry(0.58, 0.56, HW - 0.44, 2, 0.03),
    new THREE.MeshStandardMaterial({
      map: tex.paperMap,
      roughness: 0.72,
    })
  );
  bridgeBody.position.y = 0.28;
  bridgeBody.castShadow = true;
  addInkEdges(bridgeBody, 0.36);
  bridgeGroup.add(bridgeBody);

  const bridgeWindows = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.16, HW - 0.64),
    new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.2, metalness: 0.4 })
  );
  bridgeWindows.position.set(0.28, 0.38, 0);
  bridgeGroup.add(bridgeWindows);

  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.38, 12),
    coralMat
  );
  funnel.position.set(-0.08, 0.72, 0);
  funnel.castShadow = true;
  addInkEdges(funnel, 0.32);
  bridgeGroup.add(funnel);
  sternPivot.add(bridgeGroup);

  // 5. Tapered Pointed Bow Wedge (+x) — hinged at forward keel!
  const bowPivot = new THREE.Group();
  bowPivot.position.set(1.90, keelY + 0.12, 0);
  hullGroup.add(bowPivot);

  // Build crisp hollow-looking V-bow from 2 angled side cheek plates + floor triangle!
  const bowFloorShape = new THREE.Shape();
  bowFloorShape.moveTo(0, -(HW * 0.5 - 0.08));
  bowFloorShape.lineTo(0.88, 0);
  bowFloorShape.lineTo(0, HW * 0.5 - 0.08);
  bowFloorShape.closePath();
  const bowFloorGeo = new THREE.ExtrudeGeometry(bowFloorShape, { depth: 0.14, bevelEnabled: false });
  bowFloorGeo.rotateX(Math.PI / 2);
  const bowFloor = new THREE.Mesh(bowFloorGeo, innerSteelMat);
  bowFloor.position.y = 0.04;
  bowFloor.castShadow = true;
  bowPivot.add(bowFloor);

  const bowCoralStripe = new THREE.Mesh(bowFloorGeo, coralMat);
  bowCoralStripe.scale.set(1.03, 0.85, 1.04);
  bowCoralStripe.position.y = -0.04;
  bowPivot.add(bowCoralStripe);

  const bowCheekLen = Math.hypot(0.92, HW * 0.5 - 0.06);
  const bowCheekAng = Math.atan2(HW * 0.5 - 0.06, 0.92);
  const bowPortCheek = new THREE.Mesh(new THREE.BoxGeometry(bowCheekLen, HH - 0.14, WALL_T), steelMat);
  bowPortCheek.position.set(0.45, (HH - 0.14) * 0.5, -(HW * 0.25 - 0.02));
  bowPortCheek.rotation.y = -bowCheekAng;
  bowPortCheek.castShadow = true;
  addInkEdges(bowPortCheek, 0.34);
  bowPivot.add(bowPortCheek);

  const bowStbdCheek = new THREE.Mesh(new THREE.BoxGeometry(bowCheekLen, HH - 0.14, WALL_T), frontWallMat);
  bowStbdCheek.position.set(0.45, (HH - 0.14) * 0.5, HW * 0.25 - 0.02);
  bowStbdCheek.rotation.y = bowCheekAng;
  bowStbdCheek.castShadow = true;
  addInkEdges(bowStbdCheek, 0.34);
  bowPivot.add(bowStbdCheek);

  // 6. Internal Structural Steel Ribs + 3 Transverse Watertight Bulkheads!
  // Exact parametric clearance with cargo slots (-1.44, -0.40, +0.64):
  // Bulkhead A: -0.92, Bulkhead B: +0.12, Hero Sealed Bulkhead C: +1.18!
  const internalsGroup = new THREE.Group();
  hullGroup.add(internalsGroup);

  const bulkheadXs = [-0.92, 0.12, 1.18];
  const bulkheadMeshes = [];
  for (let i = 0; i < bulkheadXs.length; i++) {
    const isHeroSeal = i === 2;
    const bh = new THREE.Mesh(
      new THREE.BoxGeometry(isHeroSeal ? 0.09 : 0.065, HH - 0.24, HW - 0.24),
      isHeroSeal ? brassSeamMat : innerSteelMat
    );
    bh.position.set(bulkheadXs[i], keelY + 0.14 + (HH - 0.24) * 0.5, 0);
    bh.castShadow = true;
    addInkEdges(bh, 0.36);
    internalsGroup.add(bh);
    bulkheadMeshes.push(bh);
  }

  // Animated watertight sliding door frame on Hero Bulkhead C (x = +1.18) for S8!
  const sealDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.78, 0.88),
    coralMat
  );
  sealDoorFrame.position.set(1.18, keelY + 0.62, 0);
  internalsGroup.add(sealDoorFrame);

  const sealDoorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.66, 0.74),
    brassSeamMat
  );
  sealDoorPlate.position.set(1.18, keelY + 1.24, 0); // slides DOWN to keelY + 0.62 when sealed!
  internalsGroup.add(sealDoorPlate);

  // Subtle floor ribs along keel
  for (let rx = -1.9; rx <= 1.8; rx += 0.46) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, HW - 0.26), innerSteelMat);
    rib.position.set(rx, keelY + 0.16, 0);
    internalsGroup.add(rib);
  }

  // 7. Enclosed Warm Ivory Air Cavity Glow Volumes (4 compartments: 3 cargo bays + bow bay)
  const airMatMain = new THREE.MeshBasicMaterial({
    color: PALETTE.airIvory,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const airMatBow = new THREE.MeshBasicMaterial({
    color: PALETTE.airIvory,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const airMain = new THREE.Mesh(new THREE.BoxGeometry(3.38, HH - 0.36, HW - 0.34), airMatMain);
  airMain.position.set(-0.56, keelY + 0.18 + (HH - 0.36) * 0.5, 0);
  airMain.renderOrder = 3;
  hullGroup.add(airMain);

  const airBow = new THREE.Mesh(new THREE.BoxGeometry(0.76, HH - 0.36, HW - 0.48), airMatBow);
  airBow.position.set(1.62, keelY + 0.18 + (HH - 0.36) * 0.5, 0);
  airBow.renderOrder = 3;
  hullGroup.add(airBow);

  // Circulating airy motes inside the hollow hull cavity (visible in S4, S6, S8!)
  const AIR_MOTE_N = 24;
  const airMotes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.048, 8, 6),
    new THREE.MeshBasicMaterial({ color: "#FFFDF5", transparent: true, opacity: 0.85 }),
    AIR_MOTE_N
  );
  hullGroup.add(airMotes);
  const airSeeds = Array.from({ length: AIR_MOTE_N }, () => ({
    x: lerp(-2.0, 1.0, rng()),
    y: lerp(-0.45, 0.45, rng()),
    z: lerp(-0.75, 0.75, rng()),
    ph: rng() * Math.PI * 2,
    sp: 1.4 + rng() * 1.4,
  }));

  // 8. S8 Forward Compartment Floodwater & Breach Glow Ring (x in [+1.23, +2.45])
  const bowFloodMat = new THREE.MeshStandardMaterial({
    color: PALETTE.waterBody,
    emissive: PALETTE.waterDeep,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.82,
    roughness: 0.18,
  });
  const bowFlood = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.0, HW - 0.36), bowFloodMat);
  bowFlood.position.set(1.66, keelY + 0.16, 0);
  bowFlood.visible = false;
  hullGroup.add(bowFlood);

  const breachGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.045, 10, 20),
    new THREE.MeshStandardMaterial({
      color: PALETTE.coral,
      emissive: PALETTE.coral,
      emissiveIntensity: 1.1,
      roughness: 0.3,
    })
  );
  breachGlow.position.set(1.85, keelY + 0.45, HW * 0.5 - 0.04);
  breachGlow.visible = false;
  hullGroup.add(breachGlow);

  // 9. Container Mount Point inside hull (so landed cargo rides hull heave/pitch with zero drift!)
  const cargoMount = new THREE.Group();
  cargoMount.position.set(0, keelY + 0.18, 0); // local floor top = keelY + 0.18 (-0.60)
  hullGroup.add(cargoMount);

  const dummy = new THREE.Object3D();

  function applyMorph(m, seamGlow = 0, cutaway = 0, airGlow = 0, bay1Flood = 0, bulkheadDoorClosed = 0, breachActive = 0, t = 0) {
    const morph = clamp(m, 0, 1);

    // Brass fold-seam glow peaks during S4 origami ignition & unfolding
    brassSeamMat.emissiveIntensity = seamGlow * 1.35;

    // Smooth cross-transition: solid cube expands slightly and hands off to unfolding hull plates!
    const cubeVis = morph < 0.42;
    cubeGroup.visible = cubeVis;
    if (cubeVis) {
      const splitU = smoothstep(0.0, 0.42, morph);
      cubeGroup.scale.set(lerp(1.0, 1.45, splitU), lerp(1.0, 0.32, splitU), lerp(1.0, 1.25, splitU));
      cubeGroup.position.y = lerp(0, keelY + 0.25, splitU);
    }

    const hullVis = morph > 0.08;
    hullGroup.visible = hullVis;
    if (hullVis) {
      const hScale = easeOutCubic(smoothstep(0.08, 0.55, morph));
      const wallFold = easeInOutCubic(smoothstep(0.28, 0.82, morph));
      const endFold = easeInOutCubic(smoothstep(0.50, 0.96, morph));
      const innerPop = easeOutCubic(smoothstep(0.62, 1.0, morph));

      // Expand keel cleanly from cube width to full hull footprint
      keelPlate.scale.set(lerp(0.35, 1.0, hScale), 1, lerp(0.66, 1.0, hScale));
      keelStripe.scale.copy(keelPlate.scale);

      // Hinge side walls UP from flat horizontal (-90°/+90°) to upright vertical (0°)!
      portPivot.rotation.x = lerp(-Math.PI * 0.48, 0, wallFold);
      portPivot.scale.set(lerp(0.35, 1.0, hScale), lerp(0.45, 1.0, wallFold), 1);

      starboardPivot.rotation.x = lerp(Math.PI * 0.48, 0, wallFold);
      starboardPivot.scale.set(lerp(0.35, 1.0, hScale), lerp(0.45, 1.0, wallFold), 1);

      // Hinge stern & pointed bow UP into locked ship shape
      sternPivot.rotation.z = lerp(Math.PI * 0.48, 0, endFold);
      sternPivot.visible = morph > 0.44;
      bridgeGroup.scale.setScalar(clamp(smoothstep(0.75, 1.0, morph), 0.01, 1));

      bowPivot.rotation.z = lerp(-Math.PI * 0.48, 0, endFold);
      bowPivot.visible = morph > 0.44;

      // Internal ribs & watertight bulkheads unfold upright from keel floor!
      internalsGroup.scale.set(1, Math.max(0.01, innerPop), 1);
      internalsGroup.visible = morph > 0.55;

      // Cutaway mode: smoothly turns front starboard wall semi-transparent so ribs/air/bulkheads shine!
      frontWallMat.opacity = lerp(1.0, 0.14, cutaway);
      frontWallMat.depthWrite = cutaway < 0.25;
      starboardEdges.material.opacity = lerp(0.36, 0.18, cutaway);
      // Fade Plimsoll plaque during deep cutaway so interior bulkheads are completely unobstructed
      plimsollPlaque.visible = morph > 0.85 && cutaway < 0.75;
      plimsollMat.opacity = lerp(1.0, 0.15, cutaway);

      // Enclosed warm ivory air cavity glow
      airMatMain.opacity = airGlow * 0.34;
      airMatBow.opacity = airGlow * 0.34 * (1 - bay1Flood);

      // Circulating air motes inside hull
      const showMotes = airGlow > 0.35;
      airMotes.visible = showMotes;
      if (showMotes) {
        for (let i = 0; i < AIR_MOTE_N; i++) {
          const s = airSeeds[i];
          dummy.position.set(
            s.x + Math.sin(t * s.sp + s.ph) * 0.28,
            s.y + Math.cos(t * s.sp * 0.9 + s.ph) * 0.18,
            s.z + Math.sin(t * s.sp * 0.7 - s.ph) * 0.20
          );
          dummy.scale.setScalar(clamp(airGlow, 0.2, 1.0));
          dummy.updateMatrix();
          airMotes.setMatrixAt(i, dummy.matrix);
        }
        airMotes.instanceMatrix.needsUpdate = true;
      }

      // S8 Watertight bulkhead sliding door & forward bay floodwater!
      sealDoorPlate.position.y = lerp(keelY + 1.24, keelY + 0.62, bulkheadDoorClosed);
      sealDoorFrame.visible = morph > 0.85;
      sealDoorPlate.visible = morph > 0.85;

      bowFlood.visible = bay1Flood > 0.02;
      if (bowFlood.visible) {
        const fh = Math.max(0.05, bay1Flood * (HH - 0.36));
        bowFlood.scale.set(1, fh, 1);
        bowFlood.position.y = keelY + 0.16 + fh * 0.5;
      }
      breachGlow.visible = breachActive > 0.05;
      if (breachGlow.visible) {
        const pulse = 0.9 + 0.22 * Math.sin(t * 10.0);
        breachGlow.scale.setScalar(pulse * breachActive);
      }
    }
  }

  return {
    group,
    cargoMount,
    applyMorph,
  };
}

// ===========================================================================
// 2. HERO PROP: SHIPYARD GANTRY CRANE
// ===========================================================================
export function createGantryCrane(tex) {
  const group = new THREE.Group();
  group.position.set(LAYOUT.CRANE_X, 0, LAYOUT.CRANE_Z);

  const brassMat = new THREE.MeshStandardMaterial({
    map: tex.brassMap,
    roughness: 0.35,
    metalness: 0.66,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    map: tex.steelMap,
    roughness: 0.48,
    metalness: 0.56,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brassLight,
    emissive: PALETTE.brass,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  // Grounded crane plinth base (y = 0.004 .. 0.344)
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.34, 2.3, 3, 0.03), darkSteelMat);
  base.position.y = 0.174;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 0.36);
  group.add(base);

  // Twin A-frame lattice tower columns rising to boom height (y = 6.95)
  const H = LAYOUT.CRANE_BOOM_Y;
  const colGeo = new THREE.BoxGeometry(0.18, H - 0.3, 0.18);
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.68, 0.68]) {
      const col = new THREE.Mesh(colGeo, brassMat);
      col.position.set(sx, 0.32 + (H - 0.3) * 0.5, sz);
      col.castShadow = true;
      addInkEdges(col, 0.28);
      group.add(col);
    }
  }
  // Horizontal & diagonal cross-braces on tower
  for (let y = 1.3; y < H - 0.4; y += 1.35) {
    const braceX = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 0.11), brassMat);
    braceX.position.set(0, y, 0.68);
    group.add(braceX);
    const braceXB = braceX.clone();
    braceXB.position.z = -0.68;
    group.add(braceXB);

    const diag = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.08), darkSteelMat);
    diag.position.set(0, y + 0.65, 0.68);
    diag.rotation.z = 0.72;
    group.add(diag);
  }

  // Counterweight box at left rear of boom
  const counterweight = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.85, 1.35, 3, 0.04), darkSteelMat);
  counterweight.position.set(-1.35, H - 0.15, 0);
  counterweight.castShadow = true;
  addInkEdges(counterweight, 0.38);
  group.add(counterweight);

  // Horizontal cantilever double-girder boom extending cleanly over the entire physics tank
  const boomLen = 9.8;
  for (const sz of [-0.36, 0.36]) {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(boomLen, 0.26, 0.14), brassMat);
    girder.position.set(boomLen * 0.5 - 1.65, H, sz);
    girder.castShadow = true;
    addInkEdges(girder, 0.28);
    group.add(girder);
  }
  // Top king-post & tension tie rod bracing the boom
  const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.85), brassMat);
  kingPost.position.set(0, H + 0.65, 0);
  kingPost.castShadow = true;
  group.add(kingPost);

  const tieLen = Math.hypot(6.8, 1.15);
  const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, tieLen, 8), darkSteelMat);
  tieRod.position.set(3.4, H + 0.62, 0);
  tieRod.rotation.z = Math.PI / 2 - Math.atan2(1.15, 6.8);
  group.add(tieRod);

  // Rolling overhead trolley (moves horizontally along boom X, aligned to tank Z = 0!)
  const trolley = new THREE.Group();
  trolley.position.set(LAYOUT.TANK_X - LAYOUT.CRANE_X, H - 0.16, -LAYOUT.CRANE_Z);
  group.add(trolley);

  const trolleyBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.34, 1.05, 2, 0.03), darkSteelMat);
  trolleyBody.castShadow = true;
  addInkEdges(trolleyBody, 0.35);
  trolley.add(trolleyBody);

  // Rotating grooved winch drum driven directly from cable length (angle = len / radius!)
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 16), brassMat);
  winchDrum.rotation.x = Math.PI / 2;
  winchDrum.position.set(0, -0.10, 0);
  trolley.add(winchDrum);

  // Vertical steel cable (scaled Y between trolley and grapple)
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.0, 8),
    new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.5, metalness: 0.6 })
  );
  trolley.add(cable);

  // Electromagnetic grapple hook assembly
  const magnetGroup = new THREE.Group();
  trolley.add(magnetGroup);

  const magDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.24, 20), darkSteelMat);
  magDisc.castShadow = true;
  addInkEdges(magDisc, 0.35);
  magnetGroup.add(magDisc);

  const magRing = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 10, 20), ledMat);
  magRing.rotation.x = Math.PI / 2;
  magRing.position.y = -0.08;
  magnetGroup.add(magRing);

  function update(st) {
    const localX = st.craneTrolleyX - LAYOUT.CRANE_X;
    trolley.position.x = localX;

    const topY = LAYOUT.CRANE_BOOM_Y - 0.24;
    const endY = clamp(st.cableEndY, 0.8, topY - 0.25);
    const cableLen = Math.max(0.25, topY - endY);

    cable.scale.set(1, cableLen, 1);
    cable.position.y = -cableLen * 0.5;
    magnetGroup.position.y = -cableLen;

    // Physically locked winch drum rotation (zero sliding/slipping!)
    winchDrum.rotation.z = cableLen / 0.24;

    // Electromagnetic beacon color: glowing warm brass when gripping, coral pulse on release
    if (st.magnetOn) {
      ledMat.color.set(PALETTE.brassLight);
      ledMat.emissive.set(PALETTE.brass);
      ledMat.emissiveIntensity = 0.85;
    } else {
      ledMat.color.set(PALETTE.coral);
      ledMat.emissive.set(PALETTE.coral);
      ledMat.emissiveIntensity = 0.45;
    }
  }

  return { group, update };
}

// ===========================================================================
// 3. HERO PROP: ARCHIMEDES BRASS LABORATORY BALANCE SCALE
// ===========================================================================
export function createArchimedesScale(tex) {
  const group = new THREE.Group();
  group.position.set(LAYOUT.SCALE_X, 0, LAYOUT.SCALE_Z);

  const brassMat = new THREE.MeshStandardMaterial({
    map: tex.brassMap,
    roughness: 0.34,
    metalness: 0.70,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    map: tex.steelMap,
    roughness: 0.50,
    metalness: 0.52,
  });

  // Stepped architectural plinth base (grounded at y = 0.004)
  const base1 = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.22, 1.85, 3, 0.03), darkMat);
  base1.position.y = 0.114;
  base1.castShadow = true;
  base1.receiveShadow = true;
  addInkEdges(base1, 0.34);
  group.add(base1);

  const base2 = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.18, 1.45, 2, 0.025), brassMat);
  base2.position.y = 0.314;
  base2.castShadow = true;
  group.add(base2);

  // Fluted vertical brass column rising to fulcrum height (y = 3.35)
  const colH = LAYOUT.SCALE_FULCRUM_Y - 0.40;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, colH, 16), brassMat);
  pillar.position.y = 0.40 + colH * 0.5;
  pillar.castShadow = true;
  group.add(pillar);

  // Cream engraved Archimedes equilibrium dial plaque mounted in FRONT of pillar so text & needle are 100% clear!
  const dialBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.82, 0.06),
    [
      brassMat, brassMat, brassMat, brassMat,
      new THREE.MeshBasicMaterial({ map: tex.scaleDialMap }),
      brassMat,
    ]
  );
  dialBoard.position.set(0, LAYOUT.SCALE_FULCRUM_Y - 0.64, 0.16);
  addInkEdges(dialBoard, 0.34);
  group.add(dialBoard);

  // Pivoting balance beam at fulcrum top
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, LAYOUT.SCALE_FULCRUM_Y, 0);
  group.add(beamPivot);

  const armHalf = LAYOUT.SCALE_ARM_HALF; // 1.18
  const beam = new THREE.Mesh(new RoundedBoxGeometry(armHalf * 2 + 0.30, 0.14, 0.18, 2, 0.02), brassMat);
  beam.castShadow = true;
  addInkEdges(beam, 0.34);
  beamPivot.add(beam);

  const fulcrumPin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 16), darkMat);
  fulcrumPin.rotation.x = Math.PI / 2;
  fulcrumPin.position.z = 0.07;
  beamPivot.add(fulcrumPin);

  // Coral needle pointer extending cleanly in front of the dial face!
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.66, 8), new THREE.MeshStandardMaterial({ color: PALETTE.coral, roughness: 0.4 }));
  needle.rotation.z = Math.PI;
  needle.position.set(0, -0.38, 0.24);
  beamPivot.add(needle);

  // Helper to build a plumb counter-rotated hanging pan
  function makeHangingPan(sideSign) {
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * armHalf, 0, 0);
    beamPivot.add(pivot);

    // 3 thin brass hanger chains
    const hangLen = 1.48;
    for (const ang of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, hangLen, 6), brassMat);
      rod.position.set(Math.cos(ang) * 0.24, -hangLen * 0.5, Math.sin(ang) * 0.24);
      rod.rotation.z = Math.cos(ang) * 0.28;
      rod.rotation.x = -Math.sin(ang) * 0.28;
      pivot.add(rod);
    }

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 0.09, 24), brassMat);
    plate.position.y = -hangLen;
    plate.castShadow = true;
    plate.receiveShadow = true;
    addInkEdges(plate, 0.30);
    pivot.add(plate);

    return { pivot, plateY: -hangLen + 0.045 };
  }

  // Left Pan (closest to tank spout, world x = 4.57): Graduated acrylic beaker catching displaced overflow water!
  const leftPan = makeHangingPan(-1);
  const beakerH = 1.02;
  const beakerGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.40, beakerH, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: PALETTE.acrylic,
      transparent: true,
      opacity: 0.32,
      roughness: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beakerGlass.position.y = leftPan.plateY + beakerH * 0.5;
  leftPan.pivot.add(beakerGlass);

  const beakerRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 24), brassMat);
  beakerRim.rotation.x = Math.PI / 2;
  beakerRim.position.y = leftPan.plateY + beakerH;
  leftPan.pivot.add(beakerRim);

  const beakerWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.37, 1.0, 20),
    new THREE.MeshStandardMaterial({
      color: PALETTE.waterBody,
      emissive: PALETTE.waterBright,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.80,
      roughness: 0.16,
    })
  );
  beakerWater.visible = false;
  leftPan.pivot.add(beakerWater);

  // Right Pan: Miniature forged 10-ton steel reference counterweight
  const rightPan = makeHangingPan(1);
  const refWeight = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.56, 0.56, 3, 0.03), darkMat);
  refWeight.position.y = rightPan.plateY + 0.28;
  refWeight.castShadow = true;
  addInkEdges(refWeight, 0.40);
  rightPan.pivot.add(refWeight);

  function update(st) {
    // scaleTilt < 0 means BAJA (right pan) is heavier -> beam drops right (negative Z rotation)!
    // scaleTilt == 0 means horizontal equilibrium!
    const zRot = st.scaleTilt;
    beamPivot.rotation.z = zRot;
    // Counter-rotate pans so they stay 100% plumb vertically!
    leftPan.pivot.rotation.z = -zRot;
    rightPan.pivot.rotation.z = -zRot;

    // Fill left beaker proportionally to displaced overflow water (0..16 tons)
    const fillFrac = clamp(st.overflowWaterTons / 16.0, 0, 0.94);
    beakerWater.visible = fillFrac > 0.015;
    if (beakerWater.visible) {
      const h = Math.max(0.04, fillFrac * (beakerH - 0.08));
      beakerWater.scale.set(1, h, 1);
      beakerWater.position.y = leftPan.plateY + 0.02 + h * 0.5;
    }
  }

  return { group, update };
}

// ===========================================================================
// 4. SECONDARY PROPS: 3 CORRUGATED RISOGRAPH CARGO CONTAINERS
// ===========================================================================
export function createCargoContainers(tex, worldParent, hullCargoMount) {
  const specs = [
    { map: tex.cargoCoral, slotX: -1.44 },
    { map: tex.cargoOchre, slotX: -0.40 },
    { map: tex.cargoSlate, slotX: 0.64 },
  ];

  const items = specs.map((sp) => {
    const mat = new THREE.MeshStandardMaterial({
      map: sp.map,
      roughness: 0.62,
      metalness: 0.18,
    });
    // Two-tier marine container stack (0.86 L x 1.54 H x 1.24 W) so bright cargo proudly crowns above the gunwale!
    const boxGroup = new THREE.Group();
    const lower = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.76, 1.26, 2, 0.025), mat);
    lower.position.y = 0.38;
    lower.castShadow = true;
    lower.receiveShadow = true;
    addInkEdges(lower, 0.36);

    const upper = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.72, 1.26, 2, 0.025), mat);
    upper.position.y = 0.76 + 0.36;
    upper.castShadow = true;
    upper.receiveShadow = true;
    addInkEdges(upper, 0.36);

    boxGroup.add(lower, upper);
    boxGroup.visible = false;
    worldParent.add(boxGroup);
    return { mesh: boxGroup, slotX: sp.slotX, mounted: false };
  });

  function update(st) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const cs = st.cargoStates[i];
      if (!cs.visible) {
        it.mesh.visible = false;
        continue;
      }
      it.mesh.visible = true;
      if (cs.landed) {
        // Nest inside hullCargoMount so cargo heaves & pitches cleanly with the hull!
        if (!it.mounted) {
          hullCargoMount.add(it.mesh);
          it.mounted = true;
        }
        // Rest container stack bottom flush on cargoMount floor (local y = 0)
        it.mesh.position.set(it.slotX, 0.0, 0);
        it.mesh.rotation.set(0, 0, 0);
      } else {
        // Descending from crane magnet above the hull bay
        if (it.mounted) {
          worldParent.add(it.mesh);
          it.mounted = false;
        }
        const targetY = st.heroY - LAYOUT.HULL_H * 0.5 + 0.18;
        it.mesh.position.set(
          LAYOUT.TANK_X + it.slotX,
          lerp(LAYOUT.CRANE_BOOM_Y - 1.95, targetY, cs.dropU),
          LAYOUT.TANK_Z
        );
        it.mesh.rotation.set(0, 0, Math.sin(st.t * 4.5 + i) * 0.03 * (1 - cs.dropU));
      }
    }
  }

  return { items, update };
}

// ===========================================================================
// 5. S6 COMPARISON POP-UP PEDESTAL (Solid 10-ton Reference Block)
// ===========================================================================
export function createDensityPedestal(tex) {
  const group = new THREE.Group();
  group.position.set(LAYOUT.PEDESTAL_X, 0, LAYOUT.PEDESTAL_Z);

  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(2.35, 0.36, 2.35, 3, 0.03),
    new THREE.MeshStandardMaterial({
      map: tex.paperMap,
      bumpMap: tex.paperBump,
      bumpScale: 0.015,
      roughness: 0.86,
    })
  );
  plinth.position.y = 0.184;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addInkEdges(plinth, 0.32);
  group.add(plinth);

  const coralTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.39, 0.07, 2.39),
    new THREE.MeshStandardMaterial({ color: PALETTE.coral, roughness: 0.6 })
  );
  coralTrim.position.y = 0.35;
  group.add(coralTrim);

  // Solid 10-ton forged reference steel cube sitting squarely on plinth top (y = 0.385 + 0.75 = 1.135)
  const refCube = new THREE.Mesh(
    new RoundedBoxGeometry(LAYOUT.CUBE_SIZE, LAYOUT.CUBE_SIZE, LAYOUT.CUBE_SIZE, 4, 0.06),
    new THREE.MeshStandardMaterial({
      map: tex.steelMap,
      roughnessMap: tex.steelRough,
      bumpMap: tex.steelBump,
      bumpScale: 0.022,
      roughness: 0.48,
      metalness: 0.56,
    })
  );
  refCube.position.y = 0.385 + LAYOUT.CUBE_SIZE * 0.5;
  refCube.castShadow = true;
  refCube.receiveShadow = true;
  addInkEdges(refCube, 0.40, 32);
  group.add(refCube);

  group.visible = false;

  function update(st) {
    const p = clamp(st.pedestalPop, 0, 1.05);
    group.visible = p > 0.02;
    if (group.visible) {
      group.scale.set(1, Math.max(0.01, p), 1);
      refCube.rotation.y = Math.sin(st.t * 0.9) * 0.14;
    }
  }

  return { group, update };
}
