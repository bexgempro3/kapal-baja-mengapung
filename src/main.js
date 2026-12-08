// Main orchestrator exposing the Cinecode page contract:
// window.DUR, window.EV, window.render(t), window.renderAsset(asset, view), window.READY = true.

import * as THREE from "three";
import { DUR, LAYOUT, PALETTE } from "./palette.js";
import { createProceduralTextures } from "./textures.js";
import { EV, evaluateTimeline } from "./timeline.js";
import { createStage } from "./stage.js";
import {
  createArchimedesScale,
  createCargoContainers,
  createDensityPedestal,
  createGantryCrane,
  createSteelOrigami,
} from "./assets.js";
import { createOverlay, parseVtt } from "./overlay.js";

const WIDTH = 1280;
const HEIGHT = 720;
const ASPECT = WIDTH / HEIGHT;
const FRUSTUM_HALF_H = 5.4;

async function init() {
  // 1. Wait for self-hosted typography & load VTT subtitle cues
  await document.fonts.ready;
  let cues = [];
  try {
    const res = await fetch("./audio/subtitles.vtt");
    if (res.ok) cues = parseVtt(await res.text());
  } catch (err) {
    console.warn("Could not load subtitles.vtt:", err);
  }

  // 2. WebGL2 Renderer
  const glCanvas = document.getElementById("gl-canvas");
  const hudCanvas = document.getElementById("hud-canvas");

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // 3. Film Scene & Isometric Orthographic Camera
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.deskBg);

  const camera = new THREE.OrthographicCamera(
    -FRUSTUM_HALF_H * ASPECT,
    FRUSTUM_HALF_H * ASPECT,
    FRUSTUM_HALF_H,
    -FRUSTUM_HALF_H,
    0.5,
    95
  );

  // Warm tabletop key + luminous cool sky fill + crisp cyan rim (matching STYLE.md §4)
  const hemiLight = new THREE.HemisphereLight(0xd4eaf7, 0xd4c2a3, 0.98);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4de, 2.15);
  keyLight.position.set(13, 21, 14);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 52;
  keyLight.shadow.camera.left = -13.5;
  keyLight.shadow.camera.right = 13.5;
  keyLight.shadow.camera.top = 11.5;
  keyLight.shadow.camera.bottom = -11.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa7e4f0, 0.72);
  rimLight.position.set(-14, 10, -10);
  scene.add(rimLight);

  // Subtle front sky bounce so dark forged steel rivets & Plimsoll faces read with crisp editorial tone
  const frontFill = new THREE.DirectionalLight(0xeef6fb, 0.58);
  frontFill.position.set(2, 6, 18);
  scene.add(frontFill);

  // 4. Procedural Textures, Stage, Hero Assets & Overlay (pre-allocated once at init!)
  const tex = createProceduralTextures();
  const stage = createStage(tex);
  scene.add(stage.root);

  const steelOrigami = createSteelOrigami(tex);
  stage.popupGroup.add(steelOrigami.group);

  const gantryCrane = createGantryCrane(tex);
  stage.popupGroup.add(gantryCrane.group);

  const archimedesScale = createArchimedesScale(tex);
  stage.popupGroup.add(archimedesScale.group);

  const cargoContainers = createCargoContainers(tex, stage.popupGroup, steelOrigami.cargoMount);

  const densityPedestal = createDensityPedestal(tex);
  stage.popupGroup.add(densityPedestal.group);

  const overlay = createOverlay(hudCanvas, cues);

  // 5. Neutral-Light Asset QA Studio Scene (for window.renderAsset(asset, view))
  const assetScene = new THREE.Scene();
  assetScene.background = new THREE.Color("#EAE4D7");
  assetScene.add(new THREE.HemisphereLight(0xffffff, 0xc8c0b0, 1.05));
  const studioKey = new THREE.DirectionalLight(0xffffff, 1.75);
  studioKey.position.set(9, 14, 11);
  studioKey.castShadow = true;
  studioKey.shadow.mapSize.set(1024, 1024);
  studioKey.shadow.camera.left = -6;
  studioKey.shadow.camera.right = 6;
  studioKey.shadow.camera.top = 6;
  studioKey.shadow.camera.bottom = -6;
  assetScene.add(studioKey);
  const studioRim = new THREE.DirectionalLight(0xdbeeff, 0.65);
  studioRim.position.set(-10, 7, -9);
  assetScene.add(studioRim);

  const studioFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ color: "#DFD7C6", roughness: 0.92 })
  );
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.receiveShadow = true;
  assetScene.add(studioFloor);

  const qaAssets = {
    steelOrigami: createSteelOrigami(tex),
    gantryCrane: createGantryCrane(tex),
    archimedesScale: createArchimedesScale(tex),
  };
  // Configure studio QA assets cleanly centered at origin (y >= 0)
  qaAssets.steelOrigami.applyMorph(1.0, 0.25, 0.0, 0.35, 0.0, 0.0, 0.0, 0.0);
  qaAssets.steelOrigami.group.position.set(0, LAYOUT.HULL_H * 0.5 + 0.05, 0);

  qaAssets.gantryCrane.group.position.set(-0.8, 0, 0);
  qaAssets.gantryCrane.update({
    craneTrolleyX: LAYOUT.CRANE_X + 3.8,
    cableEndY: 2.8,
    magnetOn: true,
  });

  qaAssets.archimedesScale.group.position.set(0, 0, 0);
  qaAssets.archimedesScale.update({
    scaleTilt: -0.14,
    overflowWaterTons: 7.5,
  });

  for (const a of Object.values(qaAssets)) {
    a.group.visible = false;
    assetScene.add(a.group);
  }

  // 6. Pure Deterministic Timeline Renderer (zero per-frame allocations)
  function render(t) {
    const st = evaluateTimeline(Number(t) || 0);

    stage.update(st);

    // Hero steel cube / origami hull transform
    steelOrigami.group.position.set(st.heroX, st.heroY, LAYOUT.TANK_Z);
    steelOrigami.group.rotation.set(st.heroRoll, 0, st.heroPitch);
    steelOrigami.applyMorph(
      st.origamiMorph,
      st.seamGlow,
      st.hullCutaway,
      st.airGlow,
      st.bay1Flood,
      st.bulkheadDoorClosed,
      st.breachActive,
      st.t
    );

    gantryCrane.update(st);
    archimedesScale.update(st);
    cargoContainers.update(st);
    densityPedestal.update(st);

    // Camera transform
    camera.position.set(st.cam.pos[0], st.cam.pos[1], st.cam.pos[2]);
    camera.zoom = st.cam.zoom;
    camera.lookAt(st.cam.target[0], st.cam.target[1], st.cam.target[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    renderer.render(scene, camera);
    overlay.render(st, camera);
  }

  // 7. Neutral-Light Asset QA Sheet Renderer
  function renderAsset(assetName, viewName = "three-quarter") {
    for (const [k, obj] of Object.entries(qaAssets)) {
      obj.group.visible = k === assetName;
    }
    const cfg = {
      steelOrigami: {
        targetY: 0.9,
        dist: 14,
        zoom: { front: 1.85, "three-quarter": 1.65, side: 1.85, detail: 2.55 },
        detailTarget: [0.55, 0.95, 0.3],
      },
      gantryCrane: {
        targetY: 3.6,
        dist: 18,
        zoom: { front: 0.95, "three-quarter": 0.92, side: 1.05, detail: 1.85 },
        detailTarget: [2.6, 5.6, 0.4],
      },
      archimedesScale: {
        targetY: 1.9,
        dist: 14,
        zoom: { front: 1.85, "three-quarter": 1.75, side: 1.85, detail: 2.65 },
        detailTarget: [0.0, 2.5, 0.0],
      },
    }[assetName];

    if (!cfg) throw new Error(`Unknown asset: ${assetName}`);

    // Show solid steel cube in "cube" view if requested, else hollow hull
    if (assetName === "steelOrigami") {
      if (viewName === "detail") {
        // Show cutaway interior bulkheads + ribs + Plimsoll detail!
        qaAssets.steelOrigami.applyMorph(1.0, 0.3, 0.55, 0.45, 0.4, 0.85, 0.6, 1.0);
      } else {
        qaAssets.steelOrigami.applyMorph(1.0, 0.2, 0.0, 0.25, 0.0, 0.0, 0.0, 0.0);
      }
    }

    const d = cfg.dist;
    const ty = cfg.targetY;
    const views = {
      front: { pos: [0, ty + 0.6, d], target: [0, ty, 0] },
      "three-quarter": { pos: [d * 0.72, ty + d * 0.48, d * 0.76], target: [0, ty, 0] },
      side: { pos: [d, ty + 0.6, 0], target: [0, ty, 0] },
      detail: { pos: [d * 0.45, cfg.detailTarget[1] + d * 0.24, d * 0.85], target: cfg.detailTarget },
    };
    const v = views[viewName] || views["three-quarter"];
    camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
    camera.zoom = cfg.zoom[viewName] || 1.5;
    camera.lookAt(v.target[0], v.target[1], v.target[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    renderer.render(assetScene, camera);
    overlay.renderAssetBadge(assetName, viewName);
  }

  // Expose Cinecode contract
  window.DUR = DUR;
  window.EV = EV;
  window.render = render;
  window.renderAsset = renderAsset;

  // Render frame 0 cleanly once so initial paint is populated
  render(0);
  window.READY = true;
}

init().catch((err) => {
  console.error("Init failed:", err);
  throw err;
});
