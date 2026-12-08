// Single source of truth for timeline choreography, deterministic physics states,
// camera framing, and window.EV sound cues locked to audio/subtitles.vtt (DUR = 97.5s).

import {
  DUR,
  LAYOUT,
  clamp,
  dampedImpulse,
  dampedStep,
  easeInCubic,
  easeInOutCubic,
  easeInOutQuart,
  easeOutBack,
  easeOutCubic,
  lerp,
  remap,
  smoothstep,
} from "./palette.js";

export { DUR };

// Sound-event cues exported via events.mjs for audio/mix.py.
// Every major visible physical action and shot transition is mapped here.
export const EV = [
  // S1: Pop-up book unfold & paradox hook (0.00 - 12.60)
  { t: 0.15, type: "book_open", v: 0.95, pan: 0.0 },
  { t: 0.80, type: "popup_unfold", v: 0.90, pan: -0.05 },
  { t: 5.30, type: "bolt_drop", v: 0.82, pan: -0.42 },
  { t: 8.10, type: "waves_unfold", v: 0.65, pan: 0.18 },

  // S2: Solid 10-ton block plunges & sinks (12.60 - 23.60)
  { t: 13.00, type: "crane_move", v: 0.70, pan: -0.25 },
  { t: 17.05, type: "magnet_release", v: 0.85, pan: -0.08 },
  { t: 17.45, type: "block_splash", v: 1.00, pan: -0.04 },
  { t: 18.42, type: "block_thud", v: 0.95, pan: -0.04 },
  { t: 18.60, type: "bubbles_burst", v: 0.78, pan: 0.02 },
  { t: 19.20, type: "arrow_pop", v: 0.65, pan: 0.05 },

  // S3: Archimedes principle & overflow scale (23.60 - 34.70)
  { t: 24.40, type: "pressure_tick", v: 0.62, pan: -0.10 },
  { t: 26.20, type: "water_pour", v: 0.82, pan: 0.28 },
  { t: 28.40, type: "scale_tip", v: 0.88, pan: 0.36 },
  { t: 30.80, type: "pressure_tick", v: 0.55, pan: 0.0 },

  // S4: SIGNATURE SHOT — Steel Origami Transformation (34.70 - 47.60)
  // Intentional 0.85s hush between 37.70 and 38.55 before origami ignition!
  { t: 35.00, type: "crane_winch_up", v: 0.78, pan: -0.28 },
  { t: 36.25, type: "water_drip", v: 0.72, pan: -0.05 },
  { t: 38.55, type: "origami_ignite", v: 0.92, pan: 0.0 },
  { t: 39.40, type: "origami_fold_1", v: 0.96, pan: -0.12 },
  { t: 41.10, type: "origami_fold_2", v: 0.96, pan: 0.12 },
  { t: 43.05, type: "origami_lock", v: 0.95, pan: 0.0 },

  // S5: Hollow hull floats & equilibrium (47.60 - 59.30)
  { t: 47.90, type: "crane_winch_down", v: 0.76, pan: -0.26 },
  { t: 49.15, type: "hull_touchdown", v: 0.95, pan: -0.02 },
  { t: 50.00, type: "water_surge", v: 0.88, pan: 0.18 },
  { t: 54.10, type: "scale_balance_chime", v: 0.94, pan: 0.34 },
  { t: 56.80, type: "arrow_pop", v: 0.60, pan: 0.0 },

  // S6: Average density comparison (59.30 - 68.10)
  { t: 59.40, type: "stage_flip", v: 0.80, pan: -0.22 },
  { t: 62.20, type: "chart_rise", v: 0.68, pan: -0.18 },
  { t: 66.20, type: "badge_stamp", v: 0.84, pan: 0.10 },

  // S7: Cargo container loading & Plimsoll line (68.10 - 78.70)
  { t: 68.20, type: "crane_move", v: 0.68, pan: -0.28 },
  { t: 68.70, type: "cargo_drop_1", v: 0.90, pan: -0.16 },
  { t: 70.20, type: "cargo_drop_2", v: 0.92, pan: 0.0 },
  { t: 71.70, type: "cargo_drop_3", v: 0.94, pan: 0.16 },
  { t: 74.00, type: "plimsoll_ping", v: 0.78, pan: 0.12 },

  // S8: Hull breach & watertight bulkheads (78.70 - 88.70)
  { t: 79.50, type: "hull_breach", v: 0.96, pan: 0.22 },
  { t: 80.10, type: "flood_rush", v: 0.88, pan: 0.20 },
  { t: 81.20, type: "bubbles_escape", v: 0.82, pan: 0.18 },
  { t: 84.10, type: "bulkhead_seal", v: 1.00, pan: 0.10 },

  // S9: Grand pop-up resolution (88.70 - 97.50)
  { t: 88.90, type: "waves_unfold", v: 0.84, pan: 0.0 },
  { t: 90.50, type: "harbor_swell", v: 0.76, pan: 0.0 },
  { t: 94.10, type: "outro_chime", v: 0.88, pan: 0.0 },
];

// Camera keyframe table (smoothly blended via easeInOutCubic segments)
const CAM_KEYS = [
  // S1: Book opens on desk -> gentle push to isometric establishing view
  { t: 0.0,  pos: [14.5, 16.5, 22.0], target: [-0.2, 1.5, 0.0], zoom: 0.80 },
  { t: 2.6,  pos: [15.5, 13.8, 22.5], target: [-0.1, 2.3, 0.0], zoom: 0.94 },
  { t: 12.2, pos: [14.2, 12.6, 22.0], target: [-0.4, 2.5, 0.0], zoom: 1.02 },

  // S2: Focus on tank + hanging 10t steel cube -> follow plunge to floor
  { t: 13.4, pos: [11.2, 10.2, 23.0], target: [-0.35, 3.3, 0.0], zoom: 1.24 },
  { t: 17.2, pos: [10.6, 9.6, 23.2],  target: [-0.35, 2.6, 0.0], zoom: 1.28 },
  { t: 19.2, pos: [9.8, 8.2, 23.6],   target: [-0.25, 1.9, 0.0], zoom: 1.32 },
  { t: 23.2, pos: [9.4, 8.0, 23.8],   target: [-0.15, 1.9, 0.0], zoom: 1.32 },

  // S3: Crisp front-elevation cutaway panning slightly right to include Archimedes scale
  { t: 24.8, pos: [2.2, 3.6, 26.5],   target: [1.55, 2.25, 0.0], zoom: 1.15 },
  { t: 34.3, pos: [1.8, 3.5, 26.5],   target: [1.65, 2.25, 0.0], zoom: 1.18 },

  // S4: SIGNATURE SHOT — Crane lifts cube up -> heroic 3/4 orbit around steel origami!
  { t: 35.8, pos: [9.2, 8.8, 23.8],   target: [-0.35, 4.55, 0.0], zoom: 1.30 },
  { t: 38.6, pos: [10.8, 9.8, 23.2],  target: [-0.35, 5.40, 0.0], zoom: 1.42 },
  { t: 43.2, pos: [14.8, 10.9, 21.6], target: [-0.35, 5.35, 0.0], zoom: 1.34 },
  { t: 47.2, pos: [13.2, 10.4, 22.2], target: [-0.35, 5.05, 0.0], zoom: 1.32 },

  // S5: Hull settles in water + wide enough to see Archimedes scale level out!
  { t: 49.0, pos: [11.6, 9.8, 24.0],  target: [1.35, 2.75, 0.0], zoom: 1.06 },
  { t: 54.0, pos: [9.2, 8.8, 25.0],   target: [1.60, 2.65, 0.0], zoom: 1.08 },
  { t: 58.9, pos: [8.8, 8.6, 25.2],   target: [1.50, 2.65, 0.0], zoom: 1.09 },

  // S6: Split isometric cutaway showing hollow hull + rear solid comparison cube
  { t: 60.4, pos: [12.4, 11.4, 22.4], target: [-1.45, 2.35, -1.1], zoom: 1.14 },
  { t: 67.7, pos: [11.2, 10.8, 22.8], target: [-1.35, 2.35, -1.0], zoom: 1.16 },

  // S7: Cargo drops into hull -> macro push onto Plimsoll Load Line
  { t: 68.8, pos: [10.4, 9.6, 23.6],  target: [-0.35, 3.10, 0.0], zoom: 1.24 },
  { t: 72.8, pos: [9.2, 8.2, 24.0],   target: [-0.20, 2.95, 0.0], zoom: 1.30 },
  { t: 74.4, pos: [4.8, 4.2, 24.5],   target: [0.35, 3.15, 0.9],  zoom: 2.02 },
  { t: 78.3, pos: [4.2, 4.1, 24.6],   target: [0.45, 3.15, 0.9],  zoom: 2.06 },

  // S8: Front-3/4 cutaway close-up of watertight bulkheads & bow compartment breach
  { t: 79.5, pos: [3.2, 5.2, 24.8],   target: [0.25, 2.95, 0.0],  zoom: 1.56 },
  { t: 84.3, pos: [2.4, 4.8, 25.0],   target: [0.55, 2.90, 0.0],  zoom: 1.62 },
  { t: 88.2, pos: [2.6, 5.0, 25.0],   target: [0.40, 2.95, 0.0],  zoom: 1.58 },

  // S9: Grand isometric pop-up resolution crane-out
  { t: 90.6, pos: [14.8, 13.2, 23.2], target: [0.0, 2.55, 0.0],   zoom: 0.92 },
  { t: 94.5, pos: [16.2, 14.4, 23.6], target: [0.0, 2.40, 0.0],   zoom: 0.86 },
  { t: 97.5, pos: [16.5, 14.6, 23.8], target: [0.0, 2.40, 0.0],   zoom: 0.85 },
];

function evalCamera(t) {
  if (t <= CAM_KEYS[0].t) return { ...CAM_KEYS[0] };
  const last = CAM_KEYS[CAM_KEYS.length - 1];
  if (t >= last.t) return { ...last };
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    const k0 = CAM_KEYS[i];
    const k1 = CAM_KEYS[i + 1];
    if (t >= k0.t && t <= k1.t) {
      const u = easeInOutCubic((t - k0.t) / Math.max(0.001, k1.t - k0.t));
      return {
        pos: [lerp(k0.pos[0], k1.pos[0], u), lerp(k0.pos[1], k1.pos[1], u), lerp(k0.pos[2], k1.pos[2], u)],
        target: [lerp(k0.target[0], k1.target[0], u), lerp(k0.target[1], k1.target[1], u), lerp(k0.target[2], k1.target[2], u)],
        zoom: lerp(k0.zoom, k1.zoom, u),
      };
    }
  }
  return { ...last };
}

export function evaluateTimeline(tRaw) {
  const t = clamp(tRaw, 0, DUR);

  // 1. Pop-up book unfold (0.15 -> 2.35s)
  const bookOpen = easeInOutQuart(remap(t, 0.15, 2.10));
  const popupLift = easeOutBack(remap(t, 0.65, 2.35), 1.1);

  // 2. S1 Sample bolt drop into mini test tube (5.20 -> 6.30s)
  const boltFallU = easeInCubic(remap(t, 5.25, 5.85));
  const boltInWater = remap(t, 5.42, 6.20);
  const boltY = t < 5.25 ? 2.45 : lerp(2.45, 0.36, clamp(boltFallU * 0.65 + easeOutCubic(boltInWater) * 0.35, 0, 1));

  // 3. Rear paper cargo ship silhouette glide in S1 (8.0 -> 12.6s) & grand paper waves in S9 (88.7 -> 97.5s)
  const s1ShipVis = smoothstep(7.8, 8.4, t) * (1 - smoothstep(12.0, 12.8, t));
  const s1ShipX = lerp(-0.8, 6.9, remap(t, 7.8, 12.8));
  const wavesOut = Math.max(
    s1ShipVis * 0.45,
    easeOutBack(remap(t, 88.8, 91.6), 1.0)
  );

  // 4. Hero steel block / hull transformation & vertical motion
  const tankFloorBlockY = LAYOUT.TANK_FLOOR_Y + LAYOUT.CUBE_SIZE * 0.5; // 1.13
  const hangAboveY = 5.15;
  const hullFloatEmptyY = 2.66; // waterline kisses mid-hull (draft ~0.78m)

  // Origami morph progress (0 = solid 10t cube, 1 = wide hollow ribbed hull)
  const origamiMorph = easeInOutQuart(remap(t, 38.75, 43.15));
  const seamGlow =
    smoothstep(38.45, 38.80, t) * (1 - smoothstep(43.0, 44.2, t)) * (0.7 + 0.3 * Math.sin((t - 38.5) * 14));

  // Cargo container delivery schedule (S7: 68.7, 70.2, 71.7s)
  const cargoDropTimes = [68.70, 70.20, 71.70];
  const cargoSlotX = [-1.44, -0.40, 0.64];
  const cargoStates = cargoDropTimes.map((dropT, idx) => {
    const startT = dropT - 0.72;
    const u = remap(t, startT, dropT);
    const landed = t >= dropT;
    return {
      idx,
      visible: t >= startT - 0.05,
      landed,
      // World position while descending from crane; local slot once landed
      dropU: easeInCubic(u),
      slotX: cargoSlotX[idx],
      dropT,
    };
  });

  // Total mass & displaced water calculation (physical cause-and-effect!)
  let loadedContainers = 0;
  for (const dt of cargoDropTimes) {
    loadedContainers += smoothstep(dt - 0.04, dt + 0.25, t);
  }
  const shipMassTons = 10.0 + loadedContainers * 2.0; // 10t -> 16t

  // S8 Breach & Watertight Bulkhead state (79.5s breach, 84.1s seal)
  const breachActive = smoothstep(79.4, 79.8, t) * (1 - smoothstep(88.6, 89.8, t));
  const bay1Flood = clamp(
    easeOutCubic(remap(t, 79.6, 84.2)) * 0.92,
    0,
    0.92
  ) * (1 - smoothstep(88.7, 90.2, t));
  const bulkheadDoorClosed = easeOutCubic(remap(t, 83.95, 84.35));

  // Vertical Y position of hero (cube or hull) across entire timeline
  let heroY = hangAboveY;
  let heroX = LAYOUT.TANK_X;
  let heroPitch = 0;
  let heroRoll = 0;
  let craneCableAttach = true;
  let magnetOn = true;
  let displacedTons = 0;
  let splashTime = -10;
  let splashStrength = 0;
  let craneTrolleyX = LAYOUT.TANK_X;

  if (t < 17.05) {
    // S1 & early S2: Hanging cleanly from crane with tiny pendulum sway
    heroY = lerp(3.4, hangAboveY, popupLift) + Math.sin(t * 1.6) * 0.035;
    heroRoll = Math.sin(t * 1.45) * 0.025 * (1 - smoothstep(15.5, 16.9, t));
    craneCableAttach = true;
    magnetOn = true;
    displacedTons = 0;
  } else if (t < 35.00) {
    // S2 & S3: Dropped into tank -> splash at 17.45s -> hits tank floor at 18.42s -> sits grounded
    craneCableAttach = false;
    magnetOn = false;
    if (t < 18.42) {
      const uDrop = (t - 17.05) / (18.42 - 17.05);
      // Gravity acceleration until water entry (17.45), slight hydrodynamic drag afterward
      const yFree = uDrop < 0.30
        ? lerp(hangAboveY, LAYOUT.WATER_BASE_Y + 0.72, easeInCubic(uDrop / 0.30))
        : lerp(LAYOUT.WATER_BASE_Y + 0.72, tankFloorBlockY, smoothstep(0.30, 1.0, uDrop));
      heroY = yFree;
    } else {
      // Micro metallic settle bounce on tank floor (never clips below tankFloorBlockY!)
      const settle = Math.abs(dampedImpulse(t - 18.42, 22, 0.45)) * 0.04;
      heroY = tankFloorBlockY + settle;
    }
    const submergeU = smoothstep(17.35, 18.05, t);
    displacedTons = 1.3 * submergeU;
    splashTime = 17.45;
    splashStrength = 1.0;
  } else if (t < 47.90) {
    // S4: Crane descends briefly to grab block -> lifts it out -> Origami transformation mid-air!
    if (t < 35.45) {
      // Quick magnetic re-attachment right at start of S4
      heroY = tankFloorBlockY;
      craneCableAttach = true;
      magnetOn = true;
      displacedTons = 1.3;
    } else if (t < 37.55) {
      const liftU = easeInOutCubic(remap(t, 35.45, 37.55));
      heroY = lerp(tankFloorBlockY, hangAboveY + 0.42, liftU);
      displacedTons = 1.3 * (1 - smoothstep(35.85, 36.75, t));
      craneCableAttach = true;
      magnetOn = true;
    } else {
      // Hovering cleanly above tank rim (y ~ 5.57, zero rim clipping during flat origami unfold!)
      heroY = hangAboveY + 0.42 + Math.sin((t - 37.55) * 1.5) * 0.035;
      heroRoll = Math.sin((t - 38.6) * 1.2) * 0.02 * (1 - origamiMorph * 0.4);
      displacedTons = 0;
      craneCableAttach = true;
      magnetOn = true;
    }
  } else if (t < 88.70) {
    // S5, S6, S7, S8: Hull lowers onto water -> floats -> loads cargo -> breach test!
    if (t < 49.15) {
      const lowerU = easeInOutCubic(remap(t, 47.90, 49.15));
      heroY = lerp(hangAboveY + 0.42, hullFloatEmptyY + 0.25, lowerU);
      craneCableAttach = true;
      magnetOn = true;
      displacedTons = lerp(0, 4.5, smoothstep(48.75, 49.15, t));
    } else {
      craneCableAttach = false;
      magnetOn = false;
      // Base waterline height rises as displaced water increases, while hull draft deepens with cargo!
      const hullTouchSpring = dampedImpulse(t - 49.15, 5.0, 0.30) * -0.44;
      let cargoImpulse = 0;
      for (const dt of cargoDropTimes) {
        if (t >= dt) cargoImpulse += dampedImpulse(t - dt, 6.2, 0.34) * -0.17;
      }
      // Subtle continuous buoyancy bobbing so Freeze-Camera Test always sees alive water motion
      const gentleBob = Math.sin(t * 2.15) * 0.026 + Math.cos(t * 1.35) * 0.012;
      const draftExtra = loadedContainers * 0.068 + bay1Flood * 0.14;
      // Note: water rises MORE than draft sinks when tank is confined -> net hull Y rises slightly with water level minus extra draft
      const targetDisplaced = shipMassTons + bay1Flood * 1.8;
      displacedTons = lerp(4.5, targetDisplaced, dampedStep(t - 49.15, 4.6, 0.55));
      const waterRise = displacedTons * 0.074;
      // Keep hull keel properly submerged at physical waterline!
      heroY = LAYOUT.WATER_BASE_Y + waterRise + 0.18 - draftExtra + hullTouchSpring + cargoImpulse + gentleBob;

      // Subtle rolling + forward pitch trim during S8 bow compartment flooding!
      heroRoll = Math.sin(t * 1.7) * 0.018 + dampedImpulse(t - 49.15, 4.2, 0.32) * 0.03;
      heroPitch = -bay1Flood * 0.085 + dampedImpulse(t - 79.6, 5.5, 0.38) * -0.028;

      if (t < 55.0) {
        splashTime = 49.15;
        splashStrength = 0.72;
      } else if (t >= 68.65 && t < 75.5) {
        // Most recent container drop drives surface ripple
        const latestDrop = t >= 71.70 ? 71.70 : t >= 70.20 ? 70.20 : 68.70;
        splashTime = latestDrop;
        splashStrength = 0.38;
      }
    }
  } else {
    // S9: Grand pop-up resolution — ship glides serenely within tank clearance bounds (bow stays well clear of right glass wall!)
    craneCableAttach = false;
    magnetOn = false;
    displacedTons = 16.0;
    const glideU = easeInOutCubic(remap(t, 89.2, 97.5));
    heroX = LAYOUT.TANK_X + lerp(-0.18, 0.36, glideU);
    const waterRise = 16.0 * 0.074;
    heroY = LAYOUT.WATER_BASE_Y + waterRise + 0.18 - 3 * 0.068 + Math.sin(t * 2.1) * 0.032;
    heroRoll = Math.sin(t * 1.6) * 0.025;
    heroPitch = Math.cos(t * 1.25) * 0.015;
  }

  // Crane trolley motion & cable length
  if (t >= 67.8 && t <= 73.2) {
    // Move trolley smoothly over each cargo bay slot during S7
    if (t < 69.2) craneTrolleyX = lerp(LAYOUT.TANK_X, LAYOUT.TANK_X + cargoSlotX[0], smoothstep(67.8, 68.5, t));
    else if (t < 70.7) craneTrolleyX = lerp(LAYOUT.TANK_X + cargoSlotX[0], LAYOUT.TANK_X + cargoSlotX[1], smoothstep(69.3, 70.0, t));
    else if (t < 72.3) craneTrolleyX = lerp(LAYOUT.TANK_X + cargoSlotX[1], LAYOUT.TANK_X + cargoSlotX[2], smoothstep(70.8, 71.5, t));
    else craneTrolleyX = lerp(LAYOUT.TANK_X + cargoSlotX[2], -2.6, smoothstep(72.3, 73.2, t));
  } else if (t > 73.2) {
    craneTrolleyX = -2.6;
  } else if (t >= 51.0 && t < 67.8) {
    // Retract trolley slightly left out of the way while floating & comparing
    craneTrolleyX = lerp(LAYOUT.TANK_X, -2.5, smoothstep(51.0, 52.8, t) * (1 - smoothstep(66.6, 67.8, t)));
  }

  let cableEndY = LAYOUT.CRANE_BOOM_Y - 1.05;
  if (craneCableAttach) {
    const lugOffset = lerp(LAYOUT.CUBE_SIZE * 0.5 + 0.18, LAYOUT.HULL_H * 0.5 + 0.12, origamiMorph);
    cableEndY = heroY + lugOffset;
  } else if (t >= 67.9 && t <= 72.4) {
    // Lower briefly for each container drop
    const activeDrop = cargoDropTimes.find((dt) => Math.abs(t - dt) < 0.75);
    if (activeDrop !== undefined) {
      const dip = 1 - Math.abs(t - (activeDrop - 0.18)) / 0.72;
      cableEndY = lerp(LAYOUT.CRANE_BOOM_Y - 0.85, heroY + 1.58, clamp(dip, 0, 1));
    }
  } else if (t >= 17.05 && t < 35.0) {
    // Retract cleanly after dropping solid cube
    cableEndY = lerp(hangAboveY + 0.9, LAYOUT.CRANE_BOOM_Y - 1.0, smoothstep(17.1, 18.6, t));
  }

  // Water surface height inside cutaway tank
  const waterSurfaceY = LAYOUT.WATER_BASE_Y + displacedTons * 0.074;

  // Overflow spout pouring & Archimedes balance scale
  const s3Pour = smoothstep(26.0, 26.5, t) * (1 - smoothstep(32.5, 33.4, t));
  const s5Pour = smoothstep(49.8, 50.4, t) * (1 - smoothstep(54.2, 55.2, t));
  const overflowStream = Math.max(s3Pour, s5Pour);

  let overflowWaterTons = 0;
  if (t >= 26.1 && t < 36.2) {
    overflowWaterTons = 1.3 * easeOutCubic(remap(t, 26.1, 29.0)) * (1 - smoothstep(35.3, 36.2, t));
  } else if (t >= 49.9) {
    const fillU = easeOutCubic(remap(t, 49.9, 54.1));
    const extraCargo = loadedContainers * 2.0 * smoothstep(68.7, 72.5, t);
    overflowWaterTons = lerp(0, 10.0, fillU) + extraCargo;
  }

  // Scale beam tilt: negative = left (10t steel) heavier (tips down left), 0 = balanced!
  // During S3: 10t left vs 1.3t right -> tilts strongly toward steel (-0.28 rad)
  // During S5: 10t left vs 10.0t right -> levels cleanly to 0.0 rad with damped settle!
  let scaleTilt = -0.26;
  if (t < 24.0) {
    scaleTilt = -0.28 * popupLift;
  } else if (t < 35.5) {
    const tipBump = dampedImpulse(t - 28.4, 5.2, 0.32) * 0.07;
    scaleTilt = -0.28 + (overflowWaterTons / 10.0) * 0.28 + tipBump;
  } else if (t < 49.8) {
    scaleTilt = lerp(-0.24, -0.28, smoothstep(35.5, 37.0, t));
  } else {
    const balanceU = clamp(overflowWaterTons / shipMassTons, 0, 1);
    const chimeSettle = dampedImpulse(t - 54.1, 5.4, 0.34) * 0.055;
    scaleTilt = lerp(-0.28, 0.0, easeOutCubic(balanceU)) + chimeSettle;
  }

  // Cutaway mode for front hull wall (S6 comparison + S8 watertight bulkheads)
  const hullCutaway = Math.max(
    smoothstep(59.5, 60.8, t) * (1 - smoothstep(67.3, 68.2, t)),
    smoothstep(78.8, 79.8, t) * (1 - smoothstep(88.6, 89.6, t))
  );

  // S6 secondary solid comparison pedestal fold-up
  const pedestalPop = easeOutBack(remap(t, 59.3, 60.5), 1.0) * (1 - smoothstep(67.5, 68.3, t));

  // Hydrostatic pressure arrows visibility (S3)
  const pressureVis = smoothstep(24.8, 25.8, t) * (1 - smoothstep(33.8, 34.6, t));

  // Tank front acrylic wall fades extra clear on cutaway shots (S3, S8) and S9 ocean reveal
  const frontGlassAlpha = lerp(0.11, 0.025, Math.max(pressureVis, hullCutaway, wavesOut * 0.85));

  // Enclosed warm air glow inside hollow hull
  const airGlow =
    origamiMorph *
    clamp(
      smoothstep(41.5, 43.2, t) * (1 - smoothstep(48.0, 49.2, t)) * 0.95 +
      hullCutaway * 0.88 +
      0.22,
      0,
      1
    );

  // Compute active shot index (1..9)
  let shot = 1;
  if (t >= 88.7) shot = 9;
  else if (t >= 78.7) shot = 8;
  else if (t >= 68.1) shot = 7;
  else if (t >= 59.3) shot = 6;
  else if (t >= 47.6) shot = 5;
  else if (t >= 34.7) shot = 4;
  else if (t >= 23.6) shot = 3;
  else if (t >= 12.6) shot = 2;

  // Live volume metric for HUD (1.3 m³ solid -> 22.0 m³ hollow hull)
  const enclosedVolumeM3 = lerp(1.3, 22.0, origamiMorph);
  const avgDensity = shipMassTons / enclosedVolumeM3; // 7.85 solid -> ~0.45 empty -> ~0.73 loaded

  // Force arrow overlay visibility & magnitudes
  const showForces =
    smoothstep(18.8, 19.5, t) * (1 - smoothstep(34.3, 35.0, t)) +
    smoothstep(50.2, 51.2, t) * (1 - smoothstep(59.0, 59.6, t)) +
    smoothstep(68.8, 69.4, t) * (1 - smoothstep(73.4, 74.0, t));

  const cam = evalCamera(t);

  return {
    t,
    shot,
    bookOpen,
    popupLift,
    boltY,
    boltVis: popupLift * (1 - smoothstep(12.2, 13.0, t)),
    s1ShipVis,
    s1ShipX,
    wavesOut,
    heroX,
    heroY,
    heroPitch,
    heroRoll,
    origamiMorph,
    seamGlow,
    hullCutaway,
    airGlow,
    craneTrolleyX,
    cableEndY,
    craneCableAttach,
    magnetOn,
    displacedTons,
    waterSurfaceY,
    splashTime,
    splashStrength,
    overflowStream,
    overflowWaterTons,
    scaleTilt,
    pressureVis,
    frontGlassAlpha,
    pedestalPop,
    cargoStates,
    loadedContainers,
    shipMassTons,
    enclosedVolumeM3,
    avgDensity,
    breachActive,
    bay1Flood,
    bulkheadDoorClosed,
    showForces: clamp(showForces, 0, 1),
    cam,
  };
}
