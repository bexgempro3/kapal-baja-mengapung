// Shared color tokens, parametric spatial layout constants, and deterministic math helpers.

export const DUR = 97.5;
export const LEAD_IN = 0.85;

export const PALETTE = {
  deskBg: "#EFE8DA",
  deskWarm: "#DDD3BE",
  paperLight: "#F7F2E7",
  paperEdge: "#E5DAC4",
  paperWarm: "#FAF6EE",
  ink: "#162533",
  inkSoft: "#2A3E52",
  steelDark: "#3A4E63",
  steelMid: "#556E87",
  steelLight: "#7F99B2",
  waterDeep: "#146F87",
  waterBody: "#1B8CA6",
  waterBright: "#5BC6D8",
  waterFoam: "#DDF7FB",
  coral: "#E25A3B",
  coralDark: "#B93D22",
  brass: "#D99B26",
  brassLight: "#F2C75C",
  airIvory: "#FFF9EC",
  mint: "#2FA88A",
  mintLight: "#76D7BC",
  slateCargo: "#2C6E8A",
  acrylic: "#D8F2F7",
};

// Shared spatial coordinates (1 unit = 1m diorama scale).
// Every object rests mathematically on these shared datums to eliminate floating or clipping.
export const LAYOUT = {
  BOOK_TOP_Y: 0.0,
  DESK_Y: -0.36,
  BOOK_HALF_W: 9.4,
  BOOK_D: 11.4,
  BOOK_BOARD_H: 0.16,
  BOOK_PAGE_H: 0.18,

  TANK_X: -0.35,
  TANK_Z: 0.0,
  TANK_W: 7.4,
  TANK_H: 4.2,
  TANK_D: 3.4,
  TANK_PLINTH_H: 0.34,
  TANK_FLOOR_Y: 0.38,
  WATER_BASE_Y: 2.38,
  WATER_MAX_Y: 3.72,

  CUBE_SIZE: 1.50,
  HULL_LEN: 5.10,
  HULL_W: 2.26,
  HULL_H: 1.56,

  CRANE_X: -5.65,
  CRANE_Z: -0.55,
  CRANE_BOOM_Y: 6.95,

  SCALE_X: 5.75,
  SCALE_Z: 0.15,
  SCALE_FULCRUM_Y: 3.35,
  SCALE_ARM_HALF: 1.18,

  PEDESTAL_X: -5.65,
  PEDESTAL_Z: -3.55,
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(x, lo = 0, hi = 1) {
  return x < lo ? lo : x > hi ? hi : x;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function remap(t, t0, t1, a = 0, b = 1) {
  if (t1 <= t0) return t >= t1 ? b : a;
  return lerp(a, b, clamp((t - t0) / (t1 - t0), 0, 1));
}

export function smoothstep(edge0, edge1, x) {
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

export function easeOutCubic(u) {
  const x = clamp(u, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(u) {
  const x = clamp(u, 0, 1);
  return x * x * x;
}

export function easeInOutCubic(u) {
  const x = clamp(u, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeInOutQuart(u) {
  const x = clamp(u, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export function easeOutBack(u, s = 1.45) {
  const x = clamp(u, 0, 1) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

/**
 * Critically/underdamped spring oscillation for physical heave, splash settle, and pop-up snaps.
 * Returns displacement starting at 0, peaking around omega^-1, decaying to 0.
 */
export function dampedImpulse(dt, omega = 6.5, zeta = 0.28) {
  if (dt <= 0) return 0;
  const decay = Math.exp(-zeta * omega * dt);
  if (decay < 0.0005) return 0;
  const wd = omega * Math.sqrt(Math.max(0.01, 1 - zeta * zeta));
  return decay * Math.sin(wd * dt);
}

/**
 * Smooth step with gentle physical overshoot (0 -> 1).
 */
export function dampedStep(dt, omega = 5.2, zeta = 0.42) {
  if (dt <= 0) return 0;
  const decay = Math.exp(-zeta * omega * dt);
  if (decay < 0.0004) return 1;
  const wd = omega * Math.sqrt(Math.max(0.01, 1 - zeta * zeta));
  return 1 - decay * (Math.cos(wd * dt) + (zeta / Math.sqrt(Math.max(0.01, 1 - zeta * zeta))) * Math.sin(wd * dt));
}
