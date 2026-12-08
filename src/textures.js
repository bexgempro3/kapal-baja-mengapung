// Seeded procedural offscreen <canvas> textures created once at init.
// Delivers tactile cotton cardstock, risograph ink grain, brushed forged steel,
// satin brass, corrugated containers, graduated acrylic scales, and Plimsoll markings.

import * as THREE from "three";
import { PALETTE, mulberry32 } from "./palette.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { colorSpace = THREE.SRGBColorSpace, repeatX = 1, repeatY = 1, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures() {
  const rng = mulberry32(40219);

  // 1. Drafting Desk Surface (warm architectural mat with fine 1cm grid & subtle grain)
  const deskCanvas = makeCanvas(1024, 1024);
  const dCtx = deskCanvas.getContext("2d");
  const deskGrad = dCtx.createRadialGradient(512, 480, 120, 512, 512, 740);
  deskGrad.addColorStop(0, "#F3EDE0");
  deskGrad.addColorStop(0.65, "#E8DFCE");
  deskGrad.addColorStop(1, "#D6C9B2");
  dCtx.fillStyle = deskGrad;
  dCtx.fillRect(0, 0, 1024, 1024);

  // Subtle wood/mat tooth fibers
  for (let i = 0; i < 4500; i++) {
    const x = rng() * 1024;
    const y = rng() * 1024;
    const len = 8 + rng() * 36;
    dCtx.fillStyle = rng() > 0.5 ? "rgba(120, 98, 72, 0.035)" : "rgba(255, 252, 244, 0.05)";
    dCtx.fillRect(x, y, len, 1.2);
  }
  // Fine architectural drafting grid
  dCtx.strokeStyle = "rgba(22, 37, 51, 0.048)";
  dCtx.lineWidth = 1;
  for (let p = 0; p <= 1024; p += 32) {
    dCtx.beginPath();
    dCtx.moveTo(p, 0);
    dCtx.lineTo(p, 1024);
    dCtx.stroke();
    dCtx.beginPath();
    dCtx.moveTo(0, p);
    dCtx.lineTo(1024, p);
    dCtx.stroke();
  }
  dCtx.strokeStyle = "rgba(22, 37, 51, 0.09)";
  for (let p = 0; p <= 1024; p += 128) {
    dCtx.beginPath();
    dCtx.moveTo(p, 0);
    dCtx.lineTo(p, 1024);
    dCtx.stroke();
    dCtx.beginPath();
    dCtx.moveTo(0, p);
    dCtx.lineTo(1024, p);
    dCtx.stroke();
  }

  // 2. Uncoated Cotton Cardstock Page Texture (Albedo + Bump)
  const paperCanvas = makeCanvas(1024, 1024);
  const pCtx = paperCanvas.getContext("2d");
  pCtx.fillStyle = PALETTE.paperLight;
  pCtx.fillRect(0, 0, 1024, 1024);

  const paperBumpCanvas = makeCanvas(512, 512);
  const pbCtx = paperBumpCanvas.getContext("2d");
  pbCtx.fillStyle = "#808080";
  pbCtx.fillRect(0, 0, 512, 512);

  // Cotton paper speckles & organic fibers
  for (let i = 0; i < 9000; i++) {
    const x = rng() * 1024;
    const y = rng() * 1024;
    const a = 0.025 + rng() * 0.04;
    pCtx.fillStyle = rng() > 0.45 ? `rgba(140, 118, 86, ${a})` : `rgba(255, 255, 252, ${a * 1.4})`;
    pCtx.fillRect(x, y, 1.5 + rng() * 3.5, 1.2 + rng() * 2.2);
  }
  for (let i = 0; i < 6500; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = Math.floor(108 + rng() * 44);
    pbCtx.fillStyle = `rgb(${v},${v},${v})`;
    pbCtx.fillRect(x, y, 1 + rng() * 2.5, 1 + rng() * 2.5);
  }

  // Editorial book page framing lines & subtle risograph corner ticks
  pCtx.strokeStyle = "rgba(22, 37, 51, 0.16)";
  pCtx.lineWidth = 2;
  pCtx.strokeRect(36, 36, 952, 952);
  pCtx.strokeStyle = "rgba(27, 140, 166, 0.14)";
  pCtx.lineWidth = 1;
  pCtx.strokeRect(48, 48, 928, 928);

  // Subtle center-gutter shadow gradient along left/right crease edge
  const gutterL = pCtx.createLinearGradient(0, 0, 90, 0);
  gutterL.addColorStop(0, "rgba(22, 37, 51, 0.13)");
  gutterL.addColorStop(1, "rgba(22, 37, 51, 0)");
  pCtx.fillStyle = gutterL;
  pCtx.fillRect(0, 0, 90, 1024);

  // Faint compass rose & editorial plate caption watermark in page corner
  pCtx.save();
  pCtx.translate(126, 898);
  pCtx.strokeStyle = "rgba(22, 37, 51, 0.22)";
  pCtx.lineWidth = 1.6;
  pCtx.beginPath();
  pCtx.arc(0, 0, 36, 0, Math.PI * 2);
  pCtx.stroke();
  pCtx.beginPath();
  pCtx.arc(0, 0, 26, 0, Math.PI * 2);
  pCtx.stroke();
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4;
    pCtx.beginPath();
    pCtx.moveTo(0, 0);
    pCtx.lineTo(Math.cos(ang) * (k % 2 === 0 ? 36 : 20), Math.sin(ang) * (k % 2 === 0 ? 36 : 20));
    pCtx.stroke();
  }
  pCtx.restore();

  pCtx.fillStyle = "rgba(22, 37, 51, 0.34)";
  pCtx.font = "700 16px monospace";
  pCtx.fillText("PLAT IV · LABORATORIUM DAYA APUNG", 66, 82);
  pCtx.fillText("SKALA MODEL 1:100  ·  ARCHIMEDES", 66, 974);
  // Subtle blueprint measurement ticks along bottom margin
  pCtx.strokeStyle = "rgba(22, 37, 51, 0.22)";
  pCtx.lineWidth = 1.4;
  for (let tx = 440; tx <= 940; tx += 20) {
    const th = tx % 100 === 0 ? 16 : 8;
    pCtx.beginPath();
    pCtx.moveTo(tx, 976);
    pCtx.lineTo(tx, 976 - th);
    pCtx.stroke();
  }

  // 3. Hardcover Book Cloth Texture
  const coverCanvas = makeCanvas(512, 512);
  const cCtx = coverCanvas.getContext("2d");
  cCtx.fillStyle = "#162533";
  cCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    cCtx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
    cCtx.fillRect(0, y, 512, 1.5);
  }
  for (let x = 0; x < 512; x += 3) {
    cCtx.fillStyle = x % 6 === 0 ? "rgba(255,255,255,0.028)" : "rgba(0,0,0,0.045)";
    cCtx.fillRect(x, 0, 1.5, 512);
  }
  // Gold-foil embossed double frame
  cCtx.strokeStyle = "#D99B26";
  cCtx.lineWidth = 4;
  cCtx.strokeRect(24, 24, 464, 464);
  cCtx.lineWidth = 1.5;
  cCtx.strokeRect(36, 36, 440, 440);

  // 4. Forged Brushed Dark Steel (Albedo, Roughness, Bump) — lifted value so rivets & grain read clearly!
  const steelCanvas = makeCanvas(512, 512);
  const sCtx = steelCanvas.getContext("2d");
  const sGrad = sCtx.createLinearGradient(0, 0, 512, 512);
  sGrad.addColorStop(0, "#66809A");
  sGrad.addColorStop(0.5, "#516A82");
  sGrad.addColorStop(1, "#3E546B");
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 512, 512);

  const steelRoughCanvas = makeCanvas(512, 512);
  const srCtx = steelRoughCanvas.getContext("2d");
  srCtx.fillStyle = "#7B7B7B";
  srCtx.fillRect(0, 0, 512, 512);

  const steelBumpCanvas = makeCanvas(512, 512);
  const sbCtx = steelBumpCanvas.getContext("2d");
  sbCtx.fillStyle = "#808080";
  sbCtx.fillRect(0, 0, 512, 512);

  // Directional brushed metal streaks
  for (let i = 0; i < 2400; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const len = 18 + rng() * 90;
    const bright = rng() > 0.5;
    sCtx.fillStyle = bright ? "rgba(210, 230, 248, 0.055)" : "rgba(12, 22, 34, 0.075)";
    sCtx.fillRect(x, y, len, 1.2);
    srCtx.fillStyle = bright ? "rgba(95,95,95,0.22)" : "rgba(165,165,165,0.22)";
    srCtx.fillRect(x, y, len, 1.4);
    sbCtx.fillStyle = bright ? "rgba(155,155,155,0.18)" : "rgba(105,105,105,0.18)";
    sbCtx.fillRect(x, y, len, 1.2);
  }
  // Welded structural plate grid & perimeter rivets
  sCtx.strokeStyle = "rgba(16, 26, 36, 0.45)";
  sCtx.lineWidth = 3;
  sCtx.strokeRect(10, 10, 492, 492);
  sCtx.beginPath();
  sCtx.moveTo(256, 10);
  sCtx.lineTo(256, 502);
  sCtx.moveTo(10, 256);
  sCtx.lineTo(502, 256);
  sCtx.stroke();

  sbCtx.strokeStyle = "#484848";
  sbCtx.lineWidth = 4;
  sbCtx.strokeRect(10, 10, 492, 492);
  sbCtx.beginPath();
  sbCtx.moveTo(256, 10);
  sbCtx.lineTo(256, 502);
  sbCtx.moveTo(10, 256);
  sbCtx.lineTo(502, 256);
  sbCtx.stroke();

  for (let k = 32; k <= 480; k += 48) {
    for (const [rx, ry] of [[k, 24], [k, 488], [24, k], [488, k]]) {
      sCtx.fillStyle = "rgba(185, 208, 228, 0.35)";
      sCtx.beginPath();
      sCtx.arc(rx, ry, 4.2, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.strokeStyle = "rgba(14, 24, 34, 0.5)";
      sCtx.lineWidth = 1.2;
      sCtx.stroke();

      sbCtx.fillStyle = "#DCDCDC";
      sbCtx.beginPath();
      sbCtx.arc(rx, ry, 4.2, 0, Math.PI * 2);
      sbCtx.fill();
    }
  }

  // 5. Satin Machined Brass Texture
  const brassCanvas = makeCanvas(512, 512);
  const bCtx = brassCanvas.getContext("2d");
  const bGrad = bCtx.createLinearGradient(0, 0, 512, 512);
  bGrad.addColorStop(0, "#E9B74B");
  bGrad.addColorStop(0.5, "#D99B26");
  bGrad.addColorStop(1, "#BA7D18");
  bCtx.fillStyle = bGrad;
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    bCtx.fillStyle = rng() > 0.5 ? "rgba(255, 245, 200, 0.08)" : "rgba(95, 58, 8, 0.07)";
    bCtx.fillRect(x, y, 24 + rng() * 72, 1.3);
  }

  // 6. Corrugated Cargo Container Textures (3 risograph colors)
  function makeCargoTex(baseHex, darkHex, label) {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 256);

    // Corrugation ribs
    for (let x = 22; x < 490; x += 26) {
      const g = ctx.createLinearGradient(x, 0, x + 22, 0);
      g.addColorStop(0, "rgba(255,255,255,0.16)");
      g.addColorStop(0.45, "rgba(255,255,255,0.02)");
      g.addColorStop(0.65, "rgba(18,28,38,0.22)");
      g.addColorStop(1, "rgba(18,28,38,0.03)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 22, 22, 212);
    }
    // Steel corner frame border
    ctx.strokeStyle = darkHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);

    // Cream stencil plaque
    ctx.fillStyle = "rgba(250, 246, 238, 0.92)";
    ctx.fillRect(34, 42, 136, 52);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(34, 42, 136, 52);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "700 24px monospace";
    ctx.fillText(label, 52, 76);

    // Subtle risograph tooth
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(rng() * 512, rng() * 256, 2.5, 2);
    }
    return toTexture(c);
  }

  // 7. Graduated Acrylic Tank Scale Plaque — calibrated pixel-exact to world Y bounds [0.39 .. 4.49]!
  const scaleCanvas = makeCanvas(256, 768);
  const scCtx = scaleCanvas.getContext("2d");
  scCtx.clearRect(0, 0, 256, 768);
  // Subtle translucent backing strip
  scCtx.fillStyle = "rgba(250, 246, 238, 0.78)";
  scCtx.fillRect(10, 6, 158, 756);
  scCtx.strokeStyle = "rgba(22, 37, 51, 0.38)";
  scCtx.lineWidth = 2;
  scCtx.strokeRect(10, 6, 158, 756);

  // Header
  scCtx.fillStyle = PALETTE.ink;
  scCtx.font = "700 18px sans-serif";
  scCtx.fillText("SKALA m³", 24, 34);

  // Exact world Y mapping: plaque mesh height = 4.10 centered at y = 2.44 -> yMin = 0.39, yMax = 4.49
  // UV v=0 is canvas y=768 (world 0.39), UV v=1 is canvas y=0 (world 4.49)
  const yMin = 0.39;
  const ySpan = 4.10;
  for (let m3 = -6; m3 <= 22; m3 += 1) {
    const worldY = 2.38 + m3 * 0.074;
    const vNorm = (worldY - yMin) / ySpan;
    if (vNorm < 0.04 || vNorm > 0.91) continue;
    const py = (1.0 - vNorm) * 768;
    const isMajor = m3 % 5 === 0 || m3 === 0 || m3 === 16;
    scCtx.strokeStyle = m3 === 0 ? PALETTE.coral : m3 === 16 ? PALETTE.mint : PALETTE.ink;
    scCtx.lineWidth = m3 === 0 ? 4 : isMajor ? 3 : 1.5;
    scCtx.beginPath();
    scCtx.moveTo(14, py);
    scCtx.lineTo(isMajor ? 66 : 42, py);
    scCtx.stroke();

    if ((m3 % 5 === 0 || m3 === 0) && m3 >= 0) {
      scCtx.fillStyle = m3 === 0 ? PALETTE.coral : PALETTE.ink;
      scCtx.font = "700 22px monospace";
      scCtx.fillText(m3 === 0 ? "0" : `+${m3}`, 74, py + 7);
    }
  }

  // 8. Authentic Plimsoll Load Line Marking (for Starboard Hull)
  const plimCanvas = makeCanvas(512, 256);
  const plCtx = plimCanvas.getContext("2d");
  plCtx.clearRect(0, 0, 512, 256);

  // Crisp coral-red safe load band & white marine stencil
  plCtx.fillStyle = "#FAF6EE";
  plCtx.strokeStyle = "#FAF6EE";
  plCtx.lineWidth = 10;

  // Plimsoll circle (left)
  plCtx.beginPath();
  plCtx.arc(140, 128, 56, 0, Math.PI * 2);
  plCtx.stroke();
  // Horizontal deck-load bar crossing circle
  plCtx.fillStyle = PALETTE.coral;
  plCtx.fillRect(46, 118, 188, 20);
  // Letters "A" "R" (Archimedes Reference)
  plCtx.fillStyle = "#FAF6EE";
  plCtx.font = "700 34px monospace";
  plCtx.fillText("L", 54, 108);
  plCtx.fillText("R", 198, 108);

  // Load line ladder on right
  plCtx.fillStyle = "#FAF6EE";
  plCtx.fillRect(285, 42, 12, 172);
  const marks = [
    { y: 54, label: "TF", color: "#FAF6EE" },
    { y: 88, label: "F", color: "#FAF6EE" },
    { y: 122, label: "S · AMAN", color: PALETTE.coral },
    { y: 158, label: "W", color: "#FAF6EE" },
    { y: 194, label: "WNA", color: "#FAF6EE" },
  ];
  for (const m of marks) {
    plCtx.fillStyle = m.color;
    plCtx.fillRect(285, m.y, 44, m.label.includes("AMAN") ? 14 : 9);
    plCtx.font = m.label.includes("AMAN") ? "700 26px monospace" : "700 22px monospace";
    plCtx.fillText(m.label, 338, m.y + 13);
  }

  // 9. Archimedes Balance Dial Arc
  const dialCanvas = makeCanvas(512, 256);
  const dlCtx = dialCanvas.getContext("2d");
  dlCtx.fillStyle = PALETTE.paperWarm;
  dlCtx.fillRect(0, 0, 512, 256);
  dlCtx.strokeStyle = PALETTE.ink;
  dlCtx.lineWidth = 6;
  dlCtx.strokeRect(8, 8, 496, 240);

  // Mint equilibrium zone at top center
  dlCtx.fillStyle = "rgba(47, 168, 138, 0.28)";
  dlCtx.beginPath();
  dlCtx.moveTo(256, 236);
  dlCtx.arc(256, 236, 188, -Math.PI * 0.58, -Math.PI * 0.42);
  dlCtx.closePath();
  dlCtx.fill();

  // Graduated arc ticks
  for (let i = -8; i <= 8; i++) {
    const a = -Math.PI * 0.5 + i * 0.085;
    const r0 = i === 0 ? 132 : i % 4 === 0 ? 148 : 162;
    const r1 = 186;
    dlCtx.strokeStyle = i === 0 ? PALETTE.mint : PALETTE.ink;
    dlCtx.lineWidth = i === 0 ? 6 : 3;
    dlCtx.beginPath();
    dlCtx.moveTo(256 + Math.cos(a) * r0, 236 + Math.sin(a) * r0);
    dlCtx.lineTo(256 + Math.cos(a) * r1, 236 + Math.sin(a) * r1);
    dlCtx.stroke();
  }
  dlCtx.fillStyle = PALETTE.ink;
  dlCtx.font = "700 22px monospace";
  dlCtx.textAlign = "center";
  dlCtx.fillText("SEIMBANG", 256, 44);
  dlCtx.font = "700 20px monospace";
  dlCtx.fillStyle = PALETTE.waterBody;
  dlCtx.fillText("AIR", 86, 122);
  dlCtx.fillStyle = PALETTE.coral;
  dlCtx.fillText("BAJA", 426, 122);

  return {
    deskMap: toTexture(deskCanvas),
    paperMap: toTexture(paperCanvas),
    paperBump: toTexture(paperBumpCanvas, { colorSpace: THREE.NoColorSpace }),
    coverMap: toTexture(coverCanvas),
    steelMap: toTexture(steelCanvas),
    steelRough: toTexture(steelRoughCanvas, { colorSpace: THREE.NoColorSpace }),
    steelBump: toTexture(steelBumpCanvas, { colorSpace: THREE.NoColorSpace }),
    brassMap: toTexture(brassCanvas),
    cargoCoral: makeCargoTex(PALETTE.coral, PALETTE.coralDark, "2.0 T"),
    cargoOchre: makeCargoTex("#DC9E2A", "#9E6B12", "2.0 T"),
    cargoSlate: makeCargoTex(PALETTE.slateCargo, "#1B465A", "2.0 T"),
    tankScaleMap: toTexture(scaleCanvas),
    plimsollMap: toTexture(plimCanvas),
    scaleDialMap: toTexture(dialCanvas),
  };
}
